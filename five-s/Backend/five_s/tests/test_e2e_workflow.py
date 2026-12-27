from datetime import datetime, time
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import Audit, CapaEvent, CapaTicket
from five_s.models.master import ChecklistQuestion, ShiftAssignment, Zone
from five_s.models.schedule import ScheduleOccurrence
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes

E2E_PERSONAS = {
    'dev_coordinator': {'user_id': 1, 'role': 'coordinator', 'mfs': ['ALL'], 'shifts': ['ALL']},
    'dev_auditor': {'user_id': 3, 'role': 'auditor', 'mfs': ['ALL'], 'shifts': ['ALL']},
    'dev_tl_mf1_a': {'user_id': 4, 'role': 'team_leader', 'mfs': ['MF1'], 'shifts': ['A']},
    'dev_sup_a': {'user_id': 5, 'role': 'shift_supervisor', 'mfs': ['ALL'], 'shifts': ['A']},
    'dev_mgr_mf1': {'user_id': 6, 'role': 'mf_manager', 'mfs': ['MF1'], 'shifts': ['ALL']},
    'dev_plant_head': {'user_id': 7, 'role': 'plant_head', 'mfs': ['ALL'], 'shifts': ['ALL']},
}


class StandaloneEndToEndWorkflowTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')

        mf1 = Zone.objects.get(code='MF1')
        ShiftAssignment.objects.create(
            zone=mf1, shift='A', role='team_leader', user_id=4, username='dev_tl_mf1_a', display_name='Dev MF1 Shift A TL'
        )
        ShiftAssignment.objects.create(
            zone=None, shift='A', role='shift_supervisor', user_id=5, username='dev_sup_a', display_name='Dev Shift A Supervisor'
        )
        ShiftAssignment.objects.create(
            zone=mf1, shift='ALL', role='mf_manager', user_id=6, username='dev_mgr_mf1', display_name='Dev MF1 Manager'
        )
        ShiftAssignment.objects.create(
            zone=None, shift='ALL', role='coordinator', user_id=1, username='dev_coordinator', display_name='Dev 5S Coordinator'
        )
        ShiftAssignment.objects.create(
            zone=None, shift='ALL', role='auditor', user_id=3, username='dev_auditor', display_name='Dev Quality Auditor'
        )
        self.fake_storage = FakeStorageBackend()
        self.ist = ZoneInfo('Asia/Kolkata')

    def _login(self, username: str) -> str:
        spec = E2E_PERSONAS[username]
        return make_jwt(
            user_id=spec['user_id'],
            username=username,
            role=spec['role'],
            mfs=spec['mfs'],
            shifts=spec['shifts'],
        )

    def _upload(self, token: str, kind: str, zone: str = 'MF1', shift: str = 'A') -> str:
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            res = self.client.post(
                '/api/v1/five-s/photos/',
                {
                    'file': SimpleUploadedFile(f'{kind}.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'),
                    'kind': kind,
                    'zone': zone,
                    'shift': shift,
                },
                format='multipart',
            )
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()['id']

    def test_full_end_to_end_planned_audit_ticket_reject_escalate_signoff(self):
        coord_token = self._login('dev_coordinator')
        aud_token = self._login('dev_auditor')
        tl_token = self._login('dev_tl_mf1_a')
        sup_token = self._login('dev_sup_a')
        mgr_token = self._login('dev_mgr_mf1')
        ph_token = self._login('dev_plant_head')

        # 1. Coordinator creates a Daily planned schedule for dev_auditor (seeded by seed_five_s)
        fixed_t = datetime(2026, 12, 25, 7, 45, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        with patch('five_s.services.schedules.timezone.now', return_value=fixed_t):
            sched_res = self.client.post(
                '/api/v1/five-s/schedules/',
                {
                    'sub_line': 'MF1-L1',
                    'auditor_username': 'dev_auditor',
                    'frequency': 'Daily',
                    'shift': 'A',
                    'due_time': '08:00',
                    'start_date': '2026-12-25',
                    'active': True,
                },
                format='json',
            )
        self.assertEqual(sched_res.status_code, 201, sched_res.content)

        # Pick first generated occurrence
        occ = ScheduleOccurrence.objects.filter(schedule_id=sched_res.json()['id']).order_by('due_date').first()
        self.assertIsNotNone(occ)

        # 2. Auditor fetches checklist & submits planned audit with one score 2 deviation
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {aud_token}')
        checklist = self.client.get('/api/v1/five-s/checklist/?zone=MF1').json()
        self.assertEqual(len(checklist), 11)

        ov_photo = self._upload(aud_token, 'overview')
        before_photo = self._upload(aud_token, 'before')
        items = [
            {
                'question_id': q['id'],
                'score': 2 if idx == 2 else 5,
                **({'before_photo_id': before_photo, 'note': 'Dropped parts near station 3'} if idx == 2 else {}),
            }
            for idx, q in enumerate(checklist)
        ]

        with patch('five_s.services.audits.timezone.now', return_value=fixed_t):
            audit_res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ.id,
                    'overview_photo_id': ov_photo,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 'e2e-audit-1',
                },
                format='json',
            )
        self.assertEqual(audit_res.status_code, 201, audit_res.content)
        audit_data = audit_res.json()
        # (52 / 55) * 100 = 94.54 -> 95% GREEN
        self.assertEqual(audit_data['raw_score_pct'], 95)
        self.assertEqual(audit_data['status'], 'GREEN')
        self.assertEqual(len(audit_data['tickets']), 1)
        ticket_id = audit_data['tickets'][0]['id']

        occ.refresh_from_db()
        self.assertEqual(occ.status, 'COMPLETED')

        # 3. Team Leader submits after photo -> PENDING_VERIFICATION
        tl_after = self._upload(tl_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {tl_token}')
        res_tl = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
            {'after_photo_id': tl_after, 'closure_notes': 'Cleared dropped parts'},
            format='json',
        )
        self.assertEqual(res_tl.status_code, 200)
        self.assertEqual(res_tl.json()['status'], 'PENDING_VERIFICATION')

        # 4. Shift Supervisor rejects -> OPEN_PENDING_CLOSURE (rework 1)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {sup_token}')
        res_rej = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/reject/',
            {'reason': 'Packaging debris still behind conveyor'},
            format='json',
        )
        self.assertEqual(res_rej.status_code, 200)
        self.assertEqual(res_rej.json()['status'], 'OPEN_PENDING_CLOSURE')
        self.assertEqual(res_rej.json()['rework_count'], 1)

        # 5. Shift Supervisor escalates -> ESCALATED_TO_MANAGER
        res_esc = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/escalate/',
            {'reason': 'Escalating to MF1 Manager before handover'},
            format='json',
        )
        self.assertEqual(res_esc.status_code, 200)
        self.assertEqual(res_esc.json()['status'], 'ESCALATED_TO_MANAGER')

        # 6. Coordinator sign-off blocked before manager uploads fresh photo -> 409
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        self.assertEqual(
            self.client.post(f'/api/v1/five-s/tickets/{ticket_id}/approve/', {}, format='json').status_code,
            409,
        )

        # 7. Minifactory Manager uploads post-escalation photo
        mgr_after = self._upload(mgr_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {mgr_token}')
        res_mgr = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
            {'after_photo_id': mgr_after, 'closure_notes': 'Cleaned conveyor rear and added red bin'},
            format='json',
        )
        self.assertEqual(res_mgr.status_code, 200)
        self.assertTrue(res_mgr.json()['tat']['awaiting_coordinator_signoff'])

        # 8. Coordinator approves -> VERIFIED_CLOSED
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        res_signoff = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/approve/',
            {'note': 'Verified closure with MF1 Manager'},
            format='json',
        )
        self.assertEqual(res_signoff.status_code, 200)
        self.assertEqual(res_signoff.json()['status'], 'VERIFIED_CLOSED')

        # 9. Plant Head logs Gemba mismatch (-20 pts) -> audit drops 95 -> 75 (AMBER)
        ov_counter = self._upload(ph_token, 'override')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {ph_token}')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_t):
            g_res = self.client.post(
                '/api/v1/five-s/gemba-overrides/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'date': '2026-12-25',
                    'shift': 'A',
                    'outcome': 'MISMATCH_PENALTY',
                    'category': 'SORT',
                    'counter_photo_id': ov_counter,
                    'remarks': 'Gemba check found extra loose bin',
                    'client_request_id': 'e2e-gemba-1',
                },
                format='json',
            )
        self.assertEqual(g_res.status_code, 201, g_res.content)
        audit_obj = Audit.objects.get(pk=audit_data['id'])
        self.assertEqual(audit_obj.effective_score_pct, 75)
        self.assertEqual(audit_obj.status, 'AMBER')

        # Verify permanent event trail & CSV export
        self.assertEqual(CapaEvent.objects.filter(ticket_id=ticket_id).count(), 6)
        self.assertEqual(CapaTicket.objects.count(), 2)
        csv_res = self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-25')
        self.assertEqual(csv_res.status_code, 200)
