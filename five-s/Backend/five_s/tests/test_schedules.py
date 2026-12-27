from datetime import date, datetime, time, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from five_s.models.audit import CapaEvent, CapaTicket
from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.models.schedule import AuditSchedule, ScheduleOccurrence
from five_s.services.workflow import compute_ticket_tat
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class ScheduleAndEscalationJobTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        self.mf2 = Zone.objects.get(code='MF2')
        self.l1 = SubLine.objects.get(code='MF1-L1')
        self.l2 = SubLine.objects.get(code='MF1-L2')
        self.act1 = SubLine.objects.get(code='ACT-1')

        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='team_leader', user_id=10, username='tl_mf1_a', display_name='TL A')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=20, username='sup_a', display_name='Sup A')
        ShiftAssignment.objects.create(zone=None, shift='C', role='shift_supervisor', user_id=22, username='sup_c', display_name='Sup C')
        ShiftAssignment.objects.create(zone=self.mf1, shift='C', role='team_leader', user_id=15, username='tl_mf1_c', display_name='TL C')
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='mf_manager', user_id=30, username='mgr_mf1', display_name='Mgr MF1')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='coordinator', user_id=40, username='coord_5s', display_name='Coord 5S')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='auditor', user_id=50, username='aud_1', display_name='Auditor 1')

        self.ist = ZoneInfo('Asia/Kolkata')
        self.fake_storage = FakeStorageBackend()
        self.coord_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.aud1_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.aud2_token = make_jwt(user_id=51, username='aud_2', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.tl_token = make_jwt(user_id=10, username='tl_mf1_a', role='team_leader', mfs=['MF1'], shifts=['A'])

    def _upload_overview(self, token: str, shift: str = 'A') -> str:
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            res = self.client.post(
                '/api/v1/five-s/photos/',
                {
                    'file': SimpleUploadedFile('ov.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'),
                    'kind': 'overview',
                    'zone': 'MF1',
                    'shift': shift,
                },
                format='multipart',
            )
        self.assertEqual(res.status_code, 201)
        return res.json()['id']

    def test_generate_occurrences_across_month_end_and_idempotency(self):
        # Dec 28 2026 -> 14 days spans Dec 28..Jan 10 across year/month boundary
        AuditSchedule.objects.create(
            code='PLN-001',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Shift-Wise',
            shift='ALL',
            due_time=time(7, 30),
            start_date=date(2026, 12, 28),
            active=True,
        )
        AuditSchedule.objects.create(
            code='PLN-002',
            zone=self.mf1,
            sub_line=self.l2,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Bi-Weekly',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 28),
            active=True,
        )

        fixed_now = datetime(2026, 12, 28, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=fixed_now.isoformat())

        # 14 days * 3 shifts = 42 Shift-Wise occurrences + 1 Bi-Weekly occurrence on Dec 28 (next is Jan 11 > 14 days)
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-001').count(), 42)
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-002').count(), 1)
        self.assertTrue(
            ScheduleOccurrence.objects.filter(schedule__code='PLN-001', due_date=date(2027, 1, 1), shift='C').exists()
        )

        # Rerun changes nothing
        call_command('generate_occurrences', now=fixed_now.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.count(), 43)

        # Before 07:30 on Dec 28 -> DUE_TODAY; at 07:31 -> OVERDUE
        occ_a = ScheduleOccurrence.objects.get(schedule__code='PLN-001', due_date=date(2026, 12, 28), shift='A')
        self.assertEqual(occ_a.status, 'DUE_TODAY')

        after_due = datetime(2026, 12, 28, 7, 31, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('mark_overdue', now=after_due.isoformat())
        occ_a.refresh_from_db()
        self.assertEqual(occ_a.status, 'OVERDUE')

        # Rerun mark_overdue changes nothing
        call_command('mark_overdue', now=after_due.isoformat())
        occ_a.refresh_from_db()
        self.assertEqual(occ_a.status, 'OVERDUE')

    def test_planned_audit_completes_only_named_occurrence_assigned_to_user(self):
        sched = AuditSchedule.objects.create(
            code='PLN-010',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(9, 0),
            start_date=date(2026, 12, 25),
            active=True,
        )
        now_ist = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=now_ist.isoformat())

        occs = list(ScheduleOccurrence.objects.filter(schedule=sched).order_by('due_date'))
        target_occ = occs[0]
        next_occ = occs[1]

        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        items = [{'question_id': q.id, 'score': 5} for q in questions]

        # Wrong auditor gets 403
        ov2 = self._upload_overview(self.aud2_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud2_token}')
        res_wrong_aud = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov2,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-wrong-aud',
            },
            format='json',
        )
        self.assertEqual(res_wrong_aud.status_code, 403)

        # Missing occurrence id returns 400
        ov1 = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        res_no_occ = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'overview_photo_id': ov1,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-missing-occ',
            },
            format='json',
        )
        self.assertEqual(res_no_occ.status_code, 400)

        # Assigned auditor completes target_occ, leaving next_occ open
        res_ok = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov1,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-ok-1',
            },
            format='json',
        )
        self.assertEqual(res_ok.status_code, 201, res_ok.content)
        target_occ.refresh_from_db()
        next_occ.refresh_from_db()
        self.assertEqual(target_occ.status, 'COMPLETED')
        self.assertNotEqual(next_occ.status, 'COMPLETED')

        # Re-submitting against completed occurrence returns 409
        ov1_b = self._upload_overview(self.aud1_token, 'A')
        res_dup_occ = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'PLANNED',
                'shift': 'A',
                'timing': 'Shift-Start',
                'schedule_occurrence_id': target_occ.id,
                'overview_photo_id': ov1_b,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': 'pln-ok-2',
            },
            format='json',
        )
        self.assertEqual(res_dup_occ.status_code, 409)

    def test_escalate_overdue_across_shift_end_and_midnight(self):
        # Create ticket at 11:30 IST in Shift A (target 4h = 15:30 IST, shift A ends 14:30 IST)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('b.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_created = datetime(2026, 12, 25, 11, 30, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.audits.timezone.now', return_value=t_created):
            t_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'shift': 'A',
                    'category': 'SHINE',
                    'before_photo_id': b_res.json()['id'],
                    'description': 'Floor oil residue',
                    'target_tat_hours': 4,
                },
                format='json',
            )
        tid = t_res.json()['id']

        # At 14:40 IST (shift ended, target 15:30 NOT yet passed) -> does NOT escalate
        t_1440 = datetime(2026, 12, 25, 14, 40, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('escalate_overdue', now=t_1440.isoformat())
        self.assertEqual(CapaTicket.objects.get(pk=tid).status, 'OPEN_PENDING_CLOSURE')

        # At 15:35 IST (BOTH shift end AND target time passed) -> escalates as 'system'
        t_1535 = datetime(2026, 12, 25, 15, 35, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('escalate_overdue', now=t_1535.isoformat())
        ticket = CapaTicket.objects.get(pk=tid)
        self.assertEqual(ticket.status, 'ESCALATED_TO_MANAGER')
        self.assertEqual(ticket.escalated_by_username, 'system')
        self.assertTrue(CapaEvent.objects.filter(ticket=ticket, actor_username='system', action='SYSTEM_ESCALATE').exists())

        # Rerun changes nothing
        call_command('escalate_overdue', now=t_1535.isoformat())
        self.assertEqual(CapaEvent.objects.filter(ticket=ticket, action='SYSTEM_ESCALATE').count(), 1)

    def test_run_five_s_jobs_combines_generate_mark_and_escalate_idempotently(self):
        AuditSchedule.objects.create(
            code='PLN-JOB',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(7, 30),
            start_date=date(2026, 12, 25),
            active=True,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('job.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_created = datetime(2026, 12, 25, 11, 30, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.audits.timezone.now', return_value=t_created):
            t_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'shift': 'A',
                    'category': 'SHINE',
                    'before_photo_id': b_res.json()['id'],
                    'description': 'Combined job escalation test',
                    'target_tat_hours': 4,
                },
                format='json',
            )
        tid = t_res.json()['id']

        run_at = datetime(2026, 12, 25, 15, 40, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('run_five_s_jobs', now=run_at.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-JOB').count(), 14)
        self.assertEqual(
            ScheduleOccurrence.objects.get(schedule__code='PLN-JOB', due_date=date(2026, 12, 25)).status,
            'OVERDUE',
        )
        self.assertEqual(CapaTicket.objects.get(pk=tid).status, 'ESCALATED_TO_MANAGER')

        # Second run is completely idempotent
        call_command('run_five_s_jobs', now=run_at.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule__code='PLN-JOB').count(), 14)
        self.assertEqual(CapaEvent.objects.filter(ticket_id=tid, action='SYSTEM_ESCALATE').count(), 1)

    def test_future_planned_audit_rejected_while_today_overdue_and_shift_c_midnight_work(self):
        sched_a = AuditSchedule.objects.create(
            code='PLN-B1A',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(9, 0),
            start_date=date(2026, 12, 24),
            active=True,
        )
        sched_c = AuditSchedule.objects.create(
            code='PLN-B1C',
            zone=self.mf1,
            sub_line=self.l2,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='C',
            due_time=time(23, 0),
            start_date=date(2026, 12, 25),
            active=True,
        )
        now_dec25 = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=datetime(2026, 12, 24, 6, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC')).isoformat())

        occ_overdue = ScheduleOccurrence.objects.get(schedule=sched_a, due_date=date(2026, 12, 24))
        occ_today = ScheduleOccurrence.objects.get(schedule=sched_a, due_date=date(2026, 12, 25))
        occ_future = ScheduleOccurrence.objects.get(schedule=sched_a, due_date=date(2026, 12, 26))
        occ_c_dec25 = ScheduleOccurrence.objects.get(schedule=sched_c, due_date=date(2026, 12, 25))
        occ_c_dec26 = ScheduleOccurrence.objects.get(schedule=sched_c, due_date=date(2026, 12, 26))

        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        items = [{'question_id': q.id, 'score': 5} for q in questions]

        # Future due_date (Dec 26 submitted on Dec 25) -> 400 validation error on schedule_occurrence_id
        ov_fut = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.audits.timezone.now', return_value=now_dec25):
            res_fut = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ_future.id,
                    'overview_photo_id': ov_fut,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 'b1-future',
                },
                format='json',
            )
        self.assertEqual(res_fut.status_code, 400, res_fut.content)
        self.assertIn('schedule_occurrence_id', res_fut.json())

        # Today and Overdue succeed on Dec 25
        ov_today = self._upload_overview(self.aud1_token, 'A')
        ov_over = self._upload_overview(self.aud1_token, 'A')
        with patch('five_s.services.audits.timezone.now', return_value=now_dec25):
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF1', 'sub_line': 'MF1-L1', 'audit_type': 'PLANNED', 'shift': 'A',
                        'timing': 'Shift-Start', 'schedule_occurrence_id': occ_today.id,
                        'overview_photo_id': ov_today, 'critical_gate_passed': True,
                        'items': items, 'client_request_id': 'b1-today',
                    },
                    format='json',
                ).status_code,
                201,
            )
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF1', 'sub_line': 'MF1-L1', 'audit_type': 'PLANNED', 'shift': 'A',
                        'timing': 'Shift-Start', 'schedule_occurrence_id': occ_overdue.id,
                        'overview_photo_id': ov_over, 'critical_gate_passed': True,
                        'items': items, 'client_request_id': 'b1-overdue',
                    },
                    format='json',
                ).status_code,
                201,
            )

        # Shift C at 01:15 IST on Dec 26 counts as Dec 25: Dec 26 rejected as future, Dec 25 allowed
        after_midnight = datetime(2026, 12, 26, 1, 15, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        ov_c_fut = self._upload_overview(self.aud1_token, 'C')
        with patch('five_s.services.audits.timezone.now', return_value=after_midnight):
            res_c_fut = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1', 'sub_line': 'MF1-L2', 'audit_type': 'PLANNED', 'shift': 'C',
                    'timing': 'Shift-Start', 'schedule_occurrence_id': occ_c_dec26.id,
                    'overview_photo_id': ov_c_fut, 'critical_gate_passed': True,
                    'items': items, 'client_request_id': 'b1-c-future',
                },
                format='json',
            )
        self.assertEqual(res_c_fut.status_code, 400)
        self.assertIn('schedule_occurrence_id', res_c_fut.json())

        ov_c_ok = self._upload_overview(self.aud1_token, 'C')
        with patch('five_s.services.audits.timezone.now', return_value=after_midnight):
            res_c_ok = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1', 'sub_line': 'MF1-L2', 'audit_type': 'PLANNED', 'shift': 'C',
                    'timing': 'Shift-Start', 'schedule_occurrence_id': occ_c_dec25.id,
                    'overview_photo_id': ov_c_ok, 'critical_gate_passed': True,
                    'items': items, 'client_request_id': 'b1-c-ok',
                },
                format='json',
            )
        self.assertEqual(res_c_ok.status_code, 201, res_c_ok.content)

    def test_pending_verification_auto_escalates_after_grace_without_penalizing_tl(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('b.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_created = datetime(2026, 12, 25, 10, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.audits.timezone.now', return_value=t_created):
            t_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1', 'sub_line': 'MF1-L1', 'shift': 'A', 'category': 'SHINE',
                    'before_photo_id': b_res.json()['id'], 'description': 'Tray needs cleaning', 'target_tat_hours': 4,
                },
                format='json',
            )
        tid = t_res.json()['id']

        # TL submits after photo at 13:00 IST (3h / 4h -> 0.75 -> ON_TIME = 90 tat_mark)
        t_tl = datetime(2026, 12, 25, 13, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            a_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('a1.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'after', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        with patch('five_s.services.workflow.timezone.now', return_value=t_tl):
            sub_res = self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': a_res.json()['id'], 'closure_notes': 'Cleaned tray completely'},
                format='json',
            )
        self.assertEqual(sub_res.status_code, 200)
        self.assertEqual(sub_res.json()['tat']['tat_mark'], 90)

        # At 14:45 IST (Shift A ended 14:30, inside 2h grace period until 15:00) -> does NOT escalate
        with override_settings(FIVE_S_VERIFY_GRACE_HOURS=2):
            call_command('escalate_overdue', now=datetime(2026, 12, 25, 14, 45, tzinfo=self.ist).astimezone(ZoneInfo('UTC')).isoformat())
            self.assertEqual(CapaTicket.objects.get(pk=tid).status, 'PENDING_VERIFICATION')

            # At 15:05 IST (BOTH shift end AND 2h grace elapsed) -> escalates as system
            t_esc = datetime(2026, 12, 25, 15, 5, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
            call_command('escalate_overdue', now=t_esc.isoformat())

        ticket = CapaTicket.objects.get(pk=tid)
        self.assertEqual(ticket.status, 'ESCALATED_TO_MANAGER')
        self.assertEqual(ticket.escalated_by_username, 'system')
        self.assertIn('Supervisor', ticket.escalation_reason)
        self.assertIsNone(ticket.after_photo)

        # TL TAT mark MUST remain 90 (scored on 13:00 submission, no escalation penalty), yet Manager must still upload fresh photo
        tat = compute_ticket_tat(ticket, now=t_esc + timedelta(hours=3))
        self.assertEqual(tat['tat_mark'], 90)
        self.assertFalse(tat['awaiting_coordinator_signoff'])

        # Manager uploads fresh after photo at 17:00 -> Coordinator approves -> TL TAT still 90!
        mgr_token = make_jwt(user_id=30, username='mgr_mf1', role='mf_manager', mfs=['MF1'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {mgr_token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            m_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('a2.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'after', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        t_mgr = datetime(2026, 12, 25, 17, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        with patch('five_s.services.workflow.timezone.now', return_value=t_mgr):
            self.assertEqual(
                self.client.post(
                    f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                    {'after_photo_id': m_res.json()['id'], 'closure_notes': 'Verified clean and took fresh photo'},
                    format='json',
                ).status_code,
                200,
            )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        c_res = self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {'note': 'Signed off'}, format='json')
        self.assertEqual(c_res.status_code, 200)
        self.assertEqual(c_res.json()['tat']['tat_mark'], 90)

    def test_schedule_create_and_patch_validate_active_auditor_assignment(self):
        ShiftAssignment.objects.create(zone=self.mf2, shift='ALL', role='auditor', user_id=55, username='aud_mf2', display_name='MF2 Only Auditor')
        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='auditor', user_id=56, username='aud_sh_a', display_name='Shift A Only Auditor')

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')

        # Unknown user / wrong factory / missing shift / Shift-Wise missing B&C rejected on CREATE
        for bad_user, sub_line, freq, shift in (
            ('nobody', 'MF1-L1', 'Daily', 'A'),
            ('aud_mf2', 'MF1-L1', 'Daily', 'A'),
            ('aud_sh_a', 'MF1-L1', 'Daily', 'B'),
            ('aud_sh_a', 'MF1-L1', 'Shift-Wise', 'ALL'),
        ):
            res = self.client.post(
                '/api/v1/five-s/schedules/',
                {
                    'sub_line': sub_line,
                    'auditor_username': bad_user,
                    'auditor_display_name': 'Spoofed Display Name',
                    'frequency': freq,
                    'shift': shift,
                    'due_time': '08:00',
                    'start_date': '2026-12-26',
                },
                format='json',
            )
            self.assertEqual(res.status_code, 400, f'Expected 400 for {bad_user}/{freq}/{shift}, got {res.content}')

        # Valid create populates auditor_user_id and auditor_display_name from ShiftAssignment (ignores spoofed values)
        create_res = self.client.post(
            '/api/v1/five-s/schedules/',
            {
                'sub_line': 'MF1-L1',
                'auditor_username': 'aud_sh_a',
                'auditor_user_id': 9999,
                'auditor_display_name': 'Spoofed Name',
                'frequency': 'Daily',
                'shift': 'A',
                'due_time': '08:00',
                'start_date': '2026-12-26',
            },
            format='json',
        )
        self.assertEqual(create_res.status_code, 201, create_res.content)
        sched_id = create_res.json()['id']
        self.assertEqual(create_res.json()['auditor_user_id'], 56)
        self.assertEqual(create_res.json()['auditor_display_name'], 'Shift A Only Auditor')

        # PATCH with unknown user, wrong factory (MF2), missing shift (B), or Shift-Wise rejected
        for patch_payload in (
            {'auditor_username': 'nobody'},
            {'sub_line': 'ACT-1'},
            {'shift': 'B'},
            {'frequency': 'Shift-Wise'},
        ):
            p_res = self.client.patch(f'/api/v1/five-s/schedules/{sched_id}/', patch_payload, format='json')
            self.assertEqual(p_res.status_code, 400, f'Expected 400 for patch {patch_payload}, got {p_res.content}')

        # PATCH to valid Shift-Wise auditor succeeds and updates display_name from assignment
        ok_patch = self.client.patch(
            f'/api/v1/five-s/schedules/{sched_id}/',
            {'auditor_username': 'aud_1', 'frequency': 'Shift-Wise'},
            format='json',
        )
        self.assertEqual(ok_patch.status_code, 200, ok_patch.content)
        self.assertEqual(ok_patch.json()['auditor_user_id'], 50)
        self.assertEqual(ok_patch.json()['auditor_display_name'], 'Auditor 1')
        self.assertEqual(ok_patch.json()['shift'], 'ALL')

    def test_legacy_bad_schedule_can_be_deactivated_and_reassigned_while_invalid_edits_stay_blocked(self):
        bad_sched = AuditSchedule.objects.create(
            code='PLN-BAD1',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=999,
            auditor_username='nobody',
            auditor_display_name='Nonexistent Auditor',
            frequency='Daily',
            shift='ALL',
            due_time=time(8, 0),
            start_date=date(2026, 12, 20),
            active=True,
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')

        # Editing while keeping active & bad auditor still fails
        bad_edit = self.client.patch(
            f'/api/v1/five-s/schedules/{bad_sched.id}/',
            {'due_time': '09:00', 'shift': 'A'},
            format='json',
        )
        self.assertEqual(bad_edit.status_code, 400)

        # Deactivating bad schedule succeeds even with legacy invalid auditor/shift
        deact_res = self.client.patch(
            f'/api/v1/five-s/schedules/{bad_sched.id}/',
            {'active': False},
            format='json',
        )
        self.assertEqual(deact_res.status_code, 200, deact_res.content)
        self.assertFalse(deact_res.json()['active'])

        # Full-body deactivation without changing away from existing bad auditor also succeeds
        bad_sched.active = True
        bad_sched.save(update_fields=['active'])
        full_deact = self.client.patch(
            f'/api/v1/five-s/schedules/{bad_sched.id}/',
            {'auditor_username': 'nobody', 'due_time': '09:30', 'active': False},
            format='json',
        )
        self.assertEqual(full_deact.status_code, 200, full_deact.content)
        self.assertFalse(full_deact.json()['active'])

        # Reassigning to valid active auditor and reactivating succeeds and syncs metadata
        reassign_res = self.client.patch(
            f'/api/v1/five-s/schedules/{bad_sched.id}/',
            {'auditor_username': 'aud_1', 'shift': 'A', 'active': True},
            format='json',
        )
        self.assertEqual(reassign_res.status_code, 200, reassign_res.content)
        self.assertTrue(reassign_res.json()['active'])
        self.assertEqual(reassign_res.json()['auditor_username'], 'aud_1')
        self.assertEqual(reassign_res.json()['auditor_user_id'], 50)
        self.assertEqual(reassign_res.json()['auditor_display_name'], 'Auditor 1')

    def test_pre_migration_stale_pending_verification_ticket_auto_escalates_without_penalizing_tl(self):
        from five_s.models.photo import Photo

        photo = Photo.objects.create(
            object_key='five-s/MF1/before/2026/12/pre-0007.jpg',
            kind='before',
            uploader_user_id=50,
            uploader_username='aud_1',
            zone=self.mf1,
            shift='A',
            content_type='image/jpeg',
            size_bytes=123,
        )
        after_photo = Photo.objects.create(
            object_key='five-s/MF1/after/2026/12/pre-0007-after.jpg',
            kind='after',
            uploader_user_id=10,
            uploader_username='tl_mf1_a',
            zone=self.mf1,
            shift='A',
            content_type='image/jpeg',
            size_bytes=123,
        )
        created_dt = datetime(2026, 12, 20, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        submitted_dt = datetime(2026, 12, 20, 9, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        stale_ticket = CapaTicket.objects.create(
            code='CAPA-LEGACY-PV1',
            date=date(2026, 12, 20),
            zone=self.mf1,
            sub_line=self.l1,
            audit_type='RANDOM',
            shift='A',
            source='RANDOM_SPOT',
            category='SHINE',
            category_label='3. Shine (Seiso)',
            description='Legacy pre-0007 unverified row',
            initiator_user_id=50,
            initiator_username='aud_1',
            initiator_display_name='Auditor 1',
            assigned_owner_user_id=10,
            assigned_owner_username='tl_mf1_a',
            assigned_owner_display_name='TL A',
            verifier_user_id=20,
            verifier_username='sup_a',
            verifier_display_name='Sup A',
            mf_manager_user_id=30,
            mf_manager_username='mgr_mf1',
            mf_manager_display_name='Mgr MF1',
            coordinator_user_id=40,
            coordinator_username='coord_5s',
            coordinator_display_name='Coord 5S',
            target_tat_hours=4,
            target_closure_at=created_dt + timedelta(hours=4),
            created_at=created_dt,
            before_photo=photo,
            status='PENDING_VERIFICATION',
            after_photo=after_photo,
            after_submitted_at=submitted_dt,
            after_uploaded_by_user_id=10,
            after_uploaded_by_username='tl_mf1_a',
            after_uploaded_by_display_name='TL A',
            tl_submitted_at=None,
            escalated_unverified_by_supervisor=False,
        )

        # Pre-job TAT score with empty tl_submitted_at evaluates on after_submitted_at (1h / 4h -> EXPRESS 100)
        self.assertEqual(compute_ticket_tat(stale_ticket, now=submitted_dt + timedelta(days=5))['tat_mark'], 100)

        # First run after deployment auto-escalates stale row & backfills tl_submitted_at without TL penalty
        run_now = datetime(2026, 12, 26, 10, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('run_five_s_jobs', now=run_now.isoformat())

        stale_ticket.refresh_from_db()
        self.assertEqual(stale_ticket.status, 'ESCALATED_TO_MANAGER')
        self.assertEqual(stale_ticket.tl_submitted_at, submitted_dt)
        self.assertTrue(stale_ticket.escalated_unverified_by_supervisor)
        self.assertIsNone(stale_ticket.after_photo)
        self.assertEqual(compute_ticket_tat(stale_ticket, now=run_now)['tat_mark'], 100)

    def test_s3_inactive_schedule_blocks_submission_prunes_future_keeps_overdue_and_reactivates_from_today(self):
        sched = AuditSchedule.objects.create(
            code='PLN-S3',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 20),
            active=True,
        )
        t_dec20 = datetime(2026, 12, 20, 6, 30, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_dec20.isoformat())
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule=sched).count(), 14)

        # Complete Dec 20 occurrence
        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        items = [{'question_id': q.id, 'score': 5} for q in questions]
        occ_dec20 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 20))
        ov0 = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('django.utils.timezone.now', return_value=t_dec20):
            r0 = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ_dec20.id,
                    'overview_photo_id': ov0,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 's3-dec20',
                },
                format='json',
            )
        self.assertEqual(r0.status_code, 201, r0.content)

        # At Dec 22 10:00 IST -> mark Dec 21 and Dec 22 OVERDUE
        t_dec22 = datetime(2026, 12, 22, 10, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('mark_overdue', now=t_dec22.isoformat())

        # Deactivate schedule -> keeps Dec 20 COMPLETED + Dec 21/22 OVERDUE; deletes Dec 23..Jan 02 future uncompleted rows
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('django.utils.timezone.now', return_value=t_dec22):
            deact_res = self.client.patch(
                f'/api/v1/five-s/schedules/{sched.id}/',
                {'active': False},
                format='json',
            )
        self.assertEqual(deact_res.status_code, 200, deact_res.content)
        kept_dates = sorted(
            ScheduleOccurrence.objects.filter(schedule=sched).values_list('due_date', flat=True)
        )
        self.assertEqual(kept_dates, [date(2026, 12, 20), date(2026, 12, 21), date(2026, 12, 22)])

        # Submitting kept OVERDUE occurrence while schedule is inactive must be rejected (400)
        occ_dec22 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 22))
        self.assertEqual(occ_dec22.status, 'OVERDUE')
        ov_bad = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('django.utils.timezone.now', return_value=t_dec22):
            r_inactive = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ_dec22.id,
                    'overview_photo_id': ov_bad,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 's3-inactive-reject',
                },
                format='json',
            )
        self.assertEqual(r_inactive.status_code, 400)

        # Reactivate at Jan 10 07:00 IST -> generates Jan 10..Jan 23 only, NO backfill of inactive Dec 23..Jan 09 gap
        t_jan10 = datetime(2027, 1, 10, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('django.utils.timezone.now', return_value=t_jan10):
            react_res = self.client.patch(
                f'/api/v1/five-s/schedules/{sched.id}/',
                {'active': True},
                format='json',
            )
        self.assertEqual(react_res.status_code, 200, react_res.content)
        self.assertFalse(
            ScheduleOccurrence.objects.filter(
                schedule=sched,
                due_date__gt=date(2026, 12, 22),
                due_date__lt=date(2027, 1, 10),
            ).exists()
        )
        self.assertTrue(ScheduleOccurrence.objects.filter(schedule=sched, due_date=date(2027, 1, 10)).exists())
        self.assertEqual(
            ScheduleOccurrence.objects.filter(schedule=sched, due_date__gte=date(2027, 1, 10)).count(),
            14,
        )

        # Direct inactive check: even a DUE_TODAY occurrence linked to an inactive schedule is rejected
        sched_inact = AuditSchedule.objects.create(
            code='PLN-S3-DIRECT',
            zone=self.mf1,
            sub_line=self.l2,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(9, 0),
            start_date=date(2026, 12, 20),
            active=False,
        )
        occ_direct = ScheduleOccurrence.objects.create(
            schedule=sched_inact,
            due_date=date(2027, 1, 10),
            due_time=time(9, 0),
            due_at=datetime(2027, 1, 10, 9, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC')),
            shift='A',
            status='DUE_TODAY',
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
        )
        ov_direct = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('django.utils.timezone.now', return_value=t_jan10):
            r_direct = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L2',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ_direct.id,
                    'overview_photo_id': ov_direct,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 's3-direct-inactive',
                },
                format='json',
            )
        self.assertEqual(r_direct.status_code, 400)

    def test_s1_watermark_backfills_long_job_gap_across_months_and_handles_legacy_null_watermark(self):
        sched_daily = AuditSchedule.objects.create(
            code='PLN-S1D',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 28),
            active=True,
        )
        sched_weekly = AuditSchedule.objects.create(
            code='PLN-S1W',
            zone=self.mf1,
            sub_line=self.l2,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Weekly',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 28),
            active=True,
        )

        t_dec28 = datetime(2026, 12, 28, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_dec28.isoformat())
        sched_daily.refresh_from_db()
        sched_weekly.refresh_from_db()
        self.assertEqual(sched_daily.generated_through, date(2027, 1, 10))
        self.assertEqual(sched_weekly.generated_through, date(2027, 1, 10))
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule=sched_daily).count(), 14)
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule=sched_weekly).count(), 2)  # Dec 28, Jan 04

        # Job skips 45 days until 2027-02-25 07:00 IST -> must backfill Jan 11..Feb 24 cleanly across Jan->Feb->Mar
        t_feb25 = datetime(2027, 2, 25, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_feb25.isoformat())
        sched_daily.refresh_from_db()
        sched_weekly.refresh_from_db()
        self.assertEqual(sched_daily.generated_through, date(2027, 3, 10))
        # Dec 28..Mar 10 = 73 calendar days
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule=sched_daily).count(), 73)
        self.assertEqual(
            ScheduleOccurrence.objects.filter(
                schedule=sched_daily,
                due_date__gte=date(2027, 1, 11),
                due_date__lt=date(2027, 2, 25),
                status='OVERDUE',
            ).count(),
            45,
        )
        self.assertEqual(
            ScheduleOccurrence.objects.get(schedule=sched_daily, due_date=date(2027, 2, 25)).status,
            'DUE_TODAY',
        )
        # Weekly Dec 28 + 7k days up to Mar 10: Dec 28, Jan 4, Jan 11, Jan 18, Jan 25, Feb 1, Feb 8, Feb 15, Feb 22, Mar 1, Mar 8 = 11
        weekly_dates = list(
            ScheduleOccurrence.objects.filter(schedule=sched_weekly).order_by('due_date').values_list('due_date', flat=True)
        )
        self.assertEqual(len(weekly_dates), 11)
        self.assertEqual(ScheduleOccurrence.objects.get(schedule=sched_weekly, due_date=date(2027, 2, 1)).status, 'OVERDUE')

        # Existing/legacy row with generated_through=None and old start_date starts from current operational audit date (no historical backfill)
        legacy_sched = AuditSchedule.objects.create(
            code='PLN-S1LEG',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='C',
            due_time=time(23, 0),
            start_date=date(2026, 11, 1),
            active=True,
            generated_through=None,
        )
        # 2027-02-25 01:15 IST -> current operational audit date is 2027-02-24
        t_shift_c = datetime(2027, 2, 25, 1, 15, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_shift_c.isoformat())
        legacy_sched.refresh_from_db()
        self.assertEqual(legacy_sched.generated_through, date(2027, 3, 10))
        leg_dates = list(
            ScheduleOccurrence.objects.filter(schedule=legacy_sched).order_by('due_date').values_list('due_date', flat=True)
        )
        self.assertEqual(leg_dates[0], date(2027, 2, 24))
        self.assertEqual(leg_dates[-1], date(2027, 3, 10))

    def test_s2_reassignment_preserves_completed_auditor_history_visibility_and_updates_open_occurrences(self):
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='auditor', user_id=50, username='aud_1', display_name='Auditor 1')
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='auditor', user_id=51, username='aud_2', display_name='Auditor 2')

        sched = AuditSchedule.objects.create(
            code='PLN-S2',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 25),
            active=True,
        )
        t_dec25 = datetime(2026, 12, 25, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_dec25.isoformat(), days=3)

        occ25 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 25))
        occ26 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 26))
        occ27 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 27))
        self.assertEqual(occ25.auditor_username, 'aud_1')

        # aud_1 completes Dec 25 with a score=2 deviation -> creates Audit + CAPA ticket
        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        ov25 = self._upload_overview(self.aud1_token, 'A')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            b_res = self.client.post(
                '/api/v1/five-s/photos/',
                {'file': SimpleUploadedFile('b25.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'), 'kind': 'before', 'zone': 'MF1', 'shift': 'A'},
                format='multipart',
            )
        items_dev = [
            {
                'question_id': q.id,
                'score': 2 if idx == 0 else 5,
                **({'before_photo_id': b_res.json()['id'], 'note': 'Deviation on line 1'} if idx == 0 else {}),
            }
            for idx, q in enumerate(questions)
        ]
        with patch('django.utils.timezone.now', return_value=t_dec25):
            sub_res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ25.id,
                    'overview_photo_id': ov25,
                    'critical_gate_passed': True,
                    'items': items_dev,
                    'client_request_id': 's2-aud1-25',
                },
                format='json',
            )
        self.assertEqual(sub_res.status_code, 201, sub_res.content)
        aud25_id = sub_res.json()['id']
        ticket25_id = sub_res.json()['tickets'][0]['id']

        # Mark Dec 26 OVERDUE at Dec 26 10:00
        t_dec26 = datetime(2026, 12, 26, 10, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('mark_overdue', now=t_dec26.isoformat())

        # Reassign schedule from aud_1 to aud_2
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('django.utils.timezone.now', return_value=t_dec26):
            r_patch = self.client.patch(
                f'/api/v1/five-s/schedules/{sched.id}/',
                {'auditor_username': 'aud_2'},
                format='json',
            )
        self.assertEqual(r_patch.status_code, 200, r_patch.content)

        occ25.refresh_from_db()
        occ26.refresh_from_db()
        occ27.refresh_from_db()
        self.assertEqual(occ25.auditor_username, 'aud_1')
        self.assertEqual(occ25.auditor_display_name, 'Auditor 1')
        self.assertEqual(occ26.auditor_user_id, 51)
        self.assertEqual(occ26.auditor_username, 'aud_2')
        self.assertEqual(occ26.auditor_display_name, 'Auditor 2')
        self.assertEqual(occ27.auditor_username, 'aud_2')

        # aud_1 retains visibility of completed audit, CAPA ticket, and completed occurrence (mine=1), but NOT open occs
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{aud25_id}/').status_code, 200)
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket25_id}/').status_code, 200)
        aud1_mine = self.client.get('/api/v1/five-s/occurrences/?mine=1').json()
        self.assertEqual([o['id'] for o in aud1_mine], [occ25.id])
        self.assertEqual(aud1_mine[0]['auditor_username'], 'aud_1')
        self.assertEqual(self.client.get('/api/v1/five-s/occurrences/my-due/').json(), [])

        # Old auditor cannot submit Dec 26 anymore
        ov_old_try = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('django.utils.timezone.now', return_value=t_dec26):
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF1',
                        'sub_line': 'MF1-L1',
                        'audit_type': 'PLANNED',
                        'shift': 'A',
                        'timing': 'Shift-Start',
                        'schedule_occurrence_id': occ26.id,
                        'overview_photo_id': ov_old_try,
                        'critical_gate_passed': True,
                        'items': [{'question_id': q.id, 'score': 5} for q in questions],
                        'client_request_id': 's2-old-forbidden',
                    },
                    format='json',
                ).status_code,
                403,
            )

        # aud_2 sees open reassigned occurrences (not aud_1's completed Dec 25), cannot view Dec 25 audit/ticket, CAN submit Dec 26
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud2_token}')
        aud2_mine = self.client.get('/api/v1/five-s/occurrences/?mine=1').json()
        self.assertEqual([o['id'] for o in aud2_mine], [occ26.id, occ27.id])
        aud2_due = self.client.get('/api/v1/five-s/occurrences/my-due/').json()
        self.assertEqual([o['id'] for o in aud2_due], [occ26.id])
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{aud25_id}/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket25_id}/').status_code, 403)

        ov_new = self._upload_overview(self.aud2_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud2_token}')
        with patch('django.utils.timezone.now', return_value=t_dec26):
            r_new_ok = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ26.id,
                    'overview_photo_id': ov_new,
                    'critical_gate_passed': True,
                    'items': [{'question_id': q.id, 'score': 5} for q in questions],
                    'client_request_id': 's2-new-ok',
                },
                format='json',
            )
        self.assertEqual(r_new_ok.status_code, 201, r_new_ok.content)

    def test_s4_schedule_param_edits_prune_future_uncompleted_and_regenerate_preserving_completed_and_overdue(self):
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='auditor', user_id=50, username='aud_1', display_name='Auditor 1')
        sched = AuditSchedule.objects.create(
            code='PLN-S4',
            zone=self.mf1,
            sub_line=self.l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 20),
            active=True,
        )
        t_dec20 = datetime(2026, 12, 20, 7, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('generate_occurrences', now=t_dec20.isoformat())

        questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True))
        items_all_5 = [{'question_id': q.id, 'score': 5} for q in questions]
        occ20 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 20))
        ov20 = self._upload_overview(self.aud1_token, 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('django.utils.timezone.now', return_value=t_dec20):
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF1',
                        'sub_line': 'MF1-L1',
                        'audit_type': 'PLANNED',
                        'shift': 'A',
                        'timing': 'Shift-Start',
                        'schedule_occurrence_id': occ20.id,
                        'overview_photo_id': ov20,
                        'critical_gate_passed': True,
                        'items': items_all_5,
                        'client_request_id': 's4-dec20',
                    },
                    format='json',
                ).status_code,
                201,
            )

        # Advance to Dec 21 10:00 -> Dec 21 (08:00) becomes OVERDUE; Dec 22..Jan 02 remain UPCOMING
        t_dec21 = datetime(2026, 12, 21, 10, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        call_command('mark_overdue', now=t_dec21.isoformat())

        # Edit 1: Change frequency from Daily -> Weekly starting Dec 22 at 11:00
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('django.utils.timezone.now', return_value=t_dec21):
            edit1 = self.client.patch(
                f'/api/v1/five-s/schedules/{sched.id}/',
                {'frequency': 'Weekly', 'start_date': '2026-12-22', 'due_time': '11:00'},
                format='json',
            )
        self.assertEqual(edit1.status_code, 200, edit1.content)
        dates_after_edit1 = list(
            ScheduleOccurrence.objects.filter(schedule=sched).order_by('due_date').values_list('due_date', flat=True)
        )
        # Kept Dec 20 COMPLETED + Dec 21 OVERDUE (at 08:00), deleted Dec 23..28 Daily rows, created Weekly Dec 22, Dec 29 at 11:00
        self.assertEqual(
            dates_after_edit1,
            [date(2026, 12, 20), date(2026, 12, 21), date(2026, 12, 22), date(2026, 12, 29)],
        )
        self.assertEqual(ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 21)).status, 'OVERDUE')
        self.assertEqual(ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 21)).due_time, time(8, 0))
        self.assertEqual(ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 22)).due_time, time(11, 0))

        # Edit 2: Switch shift A -> B, due_time 16:00, sub_line MF1-L2, Daily starting Dec 21
        with patch('django.utils.timezone.now', return_value=t_dec21):
            edit2 = self.client.patch(
                f'/api/v1/five-s/schedules/{sched.id}/',
                {'frequency': 'Daily', 'shift': 'B', 'due_time': '16:00', 'sub_line': 'MF1-L2', 'start_date': '2026-12-21'},
                format='json',
            )
        self.assertEqual(edit2.status_code, 200, edit2.content)
        # Dec 20 (Sh A COMPLETED) & Dec 21 (Sh A OVERDUE) kept; Dec 22/29 Sh A deleted; Dec 21..Jan 03 Sh B created
        self.assertTrue(ScheduleOccurrence.objects.filter(schedule=sched, due_date=date(2026, 12, 21), shift='A', status='OVERDUE').exists())
        self.assertFalse(ScheduleOccurrence.objects.filter(schedule=sched, due_date=date(2026, 12, 22), shift='A').exists())
        occ_b21 = ScheduleOccurrence.objects.get(schedule=sched, due_date=date(2026, 12, 21), shift='B')
        self.assertEqual(occ_b21.status, 'DUE_TODAY')
        self.assertEqual(occ_b21.due_time, time(16, 0))
        self.assertEqual(ScheduleOccurrence.objects.filter(schedule=sched, shift='B').count(), 14)
