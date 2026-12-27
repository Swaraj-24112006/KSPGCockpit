from datetime import date, datetime, time
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.models.schedule import AuditSchedule, ScheduleOccurrence
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class RoleVisibilityAndAccessTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        self.mf2 = Zone.objects.get(code='MF2')
        self.mf1_l1 = SubLine.objects.get(code='MF1-L1')
        self.ist = ZoneInfo('Asia/Kolkata')
        self.fake_storage = FakeStorageBackend()

        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='team_leader', user_id=10, username='tl_mf1_a', display_name='TL MF1 A')
        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='team_leader', user_id=11, username='tl_mf1_a2', display_name='TL MF1 A2')
        ShiftAssignment.objects.create(zone=self.mf2, shift='A', role='team_leader', user_id=12, username='tl_mf2_a', display_name='TL MF2 A')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=20, username='sup_a', display_name='Sup A')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=21, username='sup_a_other', display_name='Sup A Other')
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='mf_manager', user_id=30, username='mgr_mf1', display_name='Mgr MF1')
        ShiftAssignment.objects.create(zone=self.mf2, shift='ALL', role='mf_manager', user_id=31, username='mgr_mf2', display_name='Mgr MF2')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='coordinator', user_id=40, username='coord_5s', display_name='Coord 5S')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='auditor', user_id=50, username='aud_1', display_name='Aud 1')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='auditor', user_id=51, username='aud_2', display_name='Aud 2')

        self.questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True).order_by('order'))

        self.aud1_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['MF1'], shifts=['A'])
        self.aud2_token = make_jwt(user_id=51, username='aud_2', role='auditor', mfs=['MF1'], shifts=['A'])
        self.tl1_token = make_jwt(user_id=10, username='tl_mf1_a', role='team_leader', mfs=['MF1'], shifts=['A'])
        self.tl2_token = make_jwt(user_id=11, username='tl_mf1_a2', role='team_leader', mfs=['MF1'], shifts=['A'])
        self.sup1_token = make_jwt(user_id=20, username='sup_a', role='shift_supervisor', mfs=['MF1'], shifts=['A'])
        self.sup2_token = make_jwt(user_id=21, username='sup_a_other', role='shift_supervisor', mfs=['MF1'], shifts=['A'])
        self.mgr1_token = make_jwt(user_id=30, username='mgr_mf1', role='mf_manager', mfs=['MF1'], shifts=['B'])
        self.mgr2_token = make_jwt(user_id=31, username='mgr_mf2', role='mf_manager', mfs=['MF2'], shifts=['B'])
        self.coord_mf2_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['MF2'], shifts=['C'])
        self.ph_mf1_token = make_jwt(user_id=60, username='plant_head', role='plant_head', mfs=['MF1'], shifts=['A'])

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

    def _submit_mf1_audit_by_aud1(self, client_request_id: str = 'vis-aud-1') -> dict:
        ov_id = self._upload(self.aud1_token, 'overview', 'MF1', 'A')
        b_id = self._upload(self.aud1_token, 'before', 'MF1', 'A')
        items = [
            {
                'question_id': q.id,
                'score': 2 if idx == 0 else 5,
                **({'before_photo_id': b_id, 'note': 'Deviation visible on station'} if idx == 0 else {}),
            }
            for idx, q in enumerate(self.questions)
        ]
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        res = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'RANDOM',
                'shift': 'A',
                'timing': 'Mid-Shift Spot',
                'overview_photo_id': ov_id,
                'critical_gate_passed': True,
                'items': items,
                'client_request_id': client_request_id,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()

    def test_scope_normalization_for_coordinator_plant_head_and_mf_manager(self):
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_mf2_token}')
        coord_me = self.client.get('/api/v1/five-s/me/').json()
        self.assertEqual(coord_me['five_s_mfs'], ['ALL'])
        self.assertEqual(coord_me['five_s_shifts'], ['ALL'])

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.ph_mf1_token}')
        ph_me = self.client.get('/api/v1/five-s/me/').json()
        self.assertEqual(ph_me['five_s_mfs'], ['ALL'])
        self.assertEqual(ph_me['five_s_shifts'], ['ALL'])

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr1_token}')
        mgr_me = self.client.get('/api/v1/five-s/me/').json()
        self.assertEqual(mgr_me['five_s_mfs'], ['MF1'])
        self.assertEqual(mgr_me['five_s_shifts'], ['ALL'])

    def test_factory_and_role_visibility_across_audits_tickets_photos_and_reports(self):
        audit_data = self._submit_mf1_audit_by_aud1()
        audit_id = audit_data['id']
        ov_photo_id = audit_data['overview_photo_id']
        ticket_data = audit_data['tickets'][0]
        ticket_id = ticket_data['id']
        before_photo_id = ticket_data['before_photo_id']

        # 1. MF1 manager sees MF1 audit & ticket across shifts; MF2 manager gets empty list and 403 on detail/photo
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr1_token}')
        self.assertEqual(len(self.client.get('/api/v1/five-s/audits/').json()['results']), 1)
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 200)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr2_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/audits/').json()['results'], [])
        self.assertEqual(self.client.get('/api/v1/five-s/tickets/').json()['results'], [])
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').status_code, 403)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 403)

        # 2. Coordinator with raw MF2 token still sees MF1 audits, tickets, and photos
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_mf2_token}')
        self.assertEqual(len(self.client.get('/api/v1/five-s/audits/').json()['results']), 1)
        self.assertEqual(len(self.client.get('/api/v1/five-s/tickets/').json()['results']), 1)
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 200)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{ov_photo_id}/').status_code, 200)

        # 3. Unassigned Team Leader (and unrelated Shift Supervisor) cannot see ticket, audit, or photos
        for outsider_token in (self.tl2_token, self.sup2_token):
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {outsider_token}')
            self.assertEqual(self.client.get('/api/v1/five-s/tickets/').json()['results'], [])
            self.assertEqual(self.client.get('/api/v1/five-s/audits/').json()['results'], [])
            self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').status_code, 403)
            self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 403)
            with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
                self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 403)
                self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{ov_photo_id}/').status_code, 403)

        # 4. Auditor #2 cannot see Auditor #1's audit, tickets, or photos
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud2_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/audits/').json()['results'], [])
        self.assertEqual(self.client.get('/api/v1/five-s/tickets/').json()['results'], [])
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 403)
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').status_code, 403)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 403)

        # 5. Assigned TL & Supervisor complete closure flow (and cannot view parent audit/overview photo, audit_id masked)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        tl_tickets = self.client.get('/api/v1/five-s/tickets/').json()['results']
        self.assertEqual(len(tl_tickets), 1)
        self.assertIsNone(tl_tickets[0]['audit_id'])
        self.assertIsNone(tl_tickets[0]['audit_code'])
        self.assertEqual(self.client.get('/api/v1/five-s/audits/').json()['results'], [])
        self.assertEqual(self.client.get(f'/api/v1/five-s/audits/{audit_id}/').status_code, 403)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{ov_photo_id}/').status_code, 403)
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 200)

        after1 = self._upload(self.tl1_token, 'after', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
                {'after_photo_id': after1, 'closure_notes': 'Fixed first pass'},
                format='json',
            ).status_code,
            200,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup1_token}')
        sup_detail = self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').json()
        self.assertIsNone(sup_detail['audit_id'])
        self.assertIsNone(sup_detail['audit_code'])
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 200)
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{after1}/').status_code, 200)
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{ov_photo_id}/').status_code, 403)
        # Reject -> after1 stays accessible via CapaEvent history
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{ticket_id}/reject/',
                {'reason': 'Missed corner behind fixture'},
                format='json',
            ).status_code,
            200,
        )
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{after1}/').status_code, 200)

        after2 = self._upload(self.tl1_token, 'after', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
                {'after_photo_id': after2, 'closure_notes': 'Cleaned rear corner completely'},
                format='json',
            ).status_code,
            200,
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup1_token}')
        app_res = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/approve/',
            {'note': 'Verified clean'},
            format='json',
        )
        self.assertEqual(app_res.status_code, 200)
        self.assertEqual(app_res.json()['status'], 'VERIFIED_CLOSED')

        # 6. Round 2 R2: TL and Supervisor get 200 on dashboard summary (403 on leaderboard & CSV); Auditor gets 403 on all three
        for dash_token in (self.tl1_token, self.sup1_token):
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {dash_token}')
            self.assertEqual(self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26').status_code, 200)
            self.assertEqual(self.client.get('/api/v1/five-s/leaderboard/?month=2026-12').status_code, 403)
            self.assertEqual(self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-26').status_code, 403)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/five-s/leaderboard/?month=2026-12').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-26').status_code, 403)

    def test_shift_limited_mf_manager_can_handle_escalated_ticket_in_own_factory_other_shift(self):
        audit_data = self._submit_mf1_audit_by_aud1('vis-b3-1')
        ticket_id = audit_data['tickets'][0]['id']
        before_photo_id = audit_data['tickets'][0]['before_photo_id']

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup1_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{ticket_id}/escalate/',
                {'reason': 'Shift A TL unavailable'},
                format='json',
            ).status_code,
            200,
        )

        # MF1 manager token says shift B, ticket is shift A -> can view, download photo, upload Shift A photo, and close
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr1_token}')
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').status_code, 200)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{before_photo_id}/').status_code, 200)
        mgr_after = self._upload(self.mgr1_token, 'after', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr1_token}')
        close_res = self.client.post(
            f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
            {'after_photo_id': mgr_after, 'closure_notes': 'Closed by MF1 Manager across shift'},
            format='json',
        )
        self.assertEqual(close_res.status_code, 200, close_res.content)
        self.assertTrue(close_res.json()['tat']['awaiting_coordinator_signoff'])

        # MF2 manager cannot touch MF1 ticket or photo
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr2_token}')
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{ticket_id}/').status_code, 403)
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{ticket_id}/submit-closure/',
                {'after_photo_id': mgr_after, 'closure_notes': 'Cross factory attempt'},
                format='json',
            ).status_code,
            403,
        )

    def test_auditor_sees_schedule_assigned_audit_and_tl_sees_only_self_submitted_audits(self):
        sched = AuditSchedule.objects.create(
            code='PLN-VIS',
            zone=self.mf1,
            sub_line=self.mf1_l1,
            auditor_user_id=50,
            auditor_username='aud_1',
            auditor_display_name='Aud 1',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 26),
            active=True,
        )
        occ = ScheduleOccurrence.objects.create(
            schedule=sched,
            due_date=date(2026, 12, 26),
            due_time=time(8, 0),
            due_at=datetime(2026, 12, 26, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC')),
            shift='A',
            status='DUE_TODAY',
        )

        # aud_1 submits planned audit (visible to aud_1, invisible to aud_2)
        ov1 = self._upload(self.aud1_token, 'overview', 'MF1', 'A')
        items_all_5 = [{'question_id': q.id, 'score': 5} for q in self.questions]
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        with patch('five_s.services.audits.timezone.now', return_value=datetime(2026, 12, 26, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))):
            pln_res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ.id,
                    'overview_photo_id': ov1,
                    'critical_gate_passed': True,
                    'items': items_all_5,
                    'client_request_id': 'vis-pln-1',
                },
                format='json',
            )
        self.assertEqual(pln_res.status_code, 201, pln_res.content)

        # TL submits their own Random audit -> TL sees ONLY their own audit, not aud_1's planned audit
        ov_tl = self._upload(self.tl1_token, 'overview', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        tl_aud = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'RANDOM',
                'shift': 'A',
                'timing': 'Mid-Shift Spot',
                'overview_photo_id': ov_tl,
                'critical_gate_passed': True,
                'items': items_all_5,
                'client_request_id': 'vis-tl-self',
            },
            format='json',
        )
        self.assertEqual(tl_aud.status_code, 201, tl_aud.content)
        tl_audits = self.client.get('/api/v1/five-s/audits/').json()['results']
        self.assertEqual([a['id'] for a in tl_audits], [tl_aud.json()['id']])
        self.assertEqual(self.client.get(f"/api/v1/five-s/audits/{pln_res.json()['id']}/").status_code, 403)

        # Shift Supervisor did not submit TL's audit -> gets 403 on TL's self-submitted audit
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup1_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/audits/').json()['results'], [])
        self.assertEqual(self.client.get(f"/api/v1/five-s/audits/{tl_aud.json()['id']}/").status_code, 403)

    def test_r1_all_six_roles_can_submit_random_audit_and_quick_ticket_and_view_own_audit(self):
        items_all_5 = [{'question_id': q.id, 'score': 5} for q in self.questions]
        role_tokens = [
            ('auditor', self.aud1_token, 'aud_1'),
            ('team_leader', self.tl1_token, 'tl_mf1_a'),
            ('shift_supervisor', self.sup1_token, 'sup_a'),
            ('mf_manager', make_jwt(user_id=30, username='mgr_mf1', role='mf_manager', mfs=['MF1'], shifts=['A']), 'mgr_mf1'),
            ('plant_head', self.ph_mf1_token, 'plant_head'),
            ('coordinator', self.coord_mf2_token, 'coord_5s'),
        ]
        for role_name, token, username in role_tokens:
            ov_id = self._upload(token, 'overview', 'MF1', 'A')
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
            res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'RANDOM',
                    'shift': 'A',
                    'timing': 'Mid-Shift Spot',
                    'overview_photo_id': ov_id,
                    'critical_gate_passed': True,
                    'items': items_all_5,
                    'client_request_id': f'r1-aud-{role_name}',
                },
                format='json',
            )
            self.assertEqual(res.status_code, 201, f'{role_name}: {res.content}')
            aud_id = res.json()['id']
            self.assertEqual(res.json()['auditor_username'], username)
            detail_res = self.client.get(f'/api/v1/five-s/audits/{aud_id}/')
            self.assertEqual(detail_res.status_code, 200, f'{role_name} own audit view failed')
            listed_ids = [a['id'] for a in self.client.get('/api/v1/five-s/audits/').json()['results']]
            self.assertIn(aud_id, listed_ids)

            b_id = self._upload(token, 'before', 'MF1', 'A')
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
            q_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'shift': 'A',
                    'category': 'SORT',
                    'before_photo_id': b_id,
                    'description': f'Quick spot from {role_name}',
                    'target_tat_hours': 4,
                    'client_request_id': f'r1-q-{role_name}',
                },
                format='json',
            )
            self.assertEqual(q_res.status_code, 201, f'{role_name} quick ticket: {q_res.content}')

        # Out-of-scope Random audits & Quick tickets still 403 for constrained tokens
        ShiftAssignment.objects.create(zone=self.mf1, shift='B', role='team_leader', user_id=14, username='tl_mf1_b', display_name='TL B')
        ShiftAssignment.objects.create(zone=None, shift='B', role='shift_supervisor', user_id=22, username='sup_b', display_name='Sup B')
        for bad_token in (self.aud1_token, self.tl1_token, self.sup1_token, self.mgr1_token):
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {bad_token}')
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF2',
                        'sub_line': 'ACT-1',
                        'audit_type': 'RANDOM',
                        'shift': 'A',
                        'timing': 'Mid-Shift Spot',
                        'overview_photo_id': '00000000-0000-0000-0000-000000000001',
                        'critical_gate_passed': True,
                        'items': items_all_5,
                        'client_request_id': 'r1-oos-aud',
                    },
                    format='json',
                ).status_code,
                403,
            )
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/tickets/quick/',
                    {
                        'zone': 'MF2',
                        'sub_line': 'ACT-1',
                        'shift': 'A',
                        'category': 'SORT',
                        'before_photo_id': '00000000-0000-0000-0000-000000000001',
                        'description': 'Out of scope zone',
                        'target_tat_hours': 4,
                    },
                    format='json',
                ).status_code,
                403,
            )
        # Shift B rejected for Shift-A TL & Shift-A Supervisor
        for sh_a_token in (self.tl1_token, self.sup1_token):
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {sh_a_token}')
            self.assertEqual(
                self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': 'MF1',
                        'sub_line': 'MF1-L1',
                        'audit_type': 'RANDOM',
                        'shift': 'B',
                        'timing': 'Mid-Shift Spot',
                        'overview_photo_id': '00000000-0000-0000-0000-000000000001',
                        'critical_gate_passed': True,
                        'items': items_all_5,
                        'client_request_id': 'r1-oos-shift',
                    },
                    format='json',
                ).status_code,
                403,
            )

        # PLANNED audits stay restricted to auditor role
        sched = AuditSchedule.objects.create(
            code='PLN-R1',
            zone=self.mf1,
            sub_line=self.mf1_l1,
            auditor_user_id=10,
            auditor_username='tl_mf1_a',
            auditor_display_name='TL MF1 A',
            frequency='Daily',
            shift='A',
            due_time=time(8, 0),
            start_date=date(2026, 12, 26),
            active=True,
        )
        occ = ScheduleOccurrence.objects.create(
            schedule=sched,
            due_date=date(2026, 12, 26),
            due_time=time(8, 0),
            due_at=datetime(2026, 12, 26, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC')),
            shift='A',
            status='DUE_TODAY',
        )
        ov_tl_pln = self._upload(self.tl1_token, 'overview', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        self.assertEqual(
            self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'PLANNED',
                    'shift': 'A',
                    'timing': 'Shift-Start',
                    'schedule_occurrence_id': occ.id,
                    'overview_photo_id': ov_tl_pln,
                    'critical_gate_passed': True,
                    'items': items_all_5,
                    'client_request_id': 'r1-pln-tl-forbidden',
                },
                format='json',
            ).status_code,
            403,
        )

    def test_r2_tl_and_supervisor_dashboard_summary_scoped_and_latest_audit_masked(self):
        ShiftAssignment.objects.create(zone=self.mf1, shift='B', role='team_leader', user_id=14, username='tl_mf1_b', display_name='TL B')
        ShiftAssignment.objects.create(zone=None, shift='B', role='shift_supervisor', user_id=22, username='sup_b', display_name='Sup B')
        aud_all_token = make_jwt(user_id=59, username='aud_all', role='auditor', mfs=['ALL'], shifts=['ALL'])
        items_all_5 = [{'question_id': q.id, 'score': 5} for q in self.questions]
        fixed_utc = datetime(2026, 12, 26, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))

        def post_aud(token, zone, sub_line, shift, req_id):
            ov = self._upload(token, 'overview', zone, shift)
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
            with patch('five_s.services.audits.timezone.now', return_value=fixed_utc):
                r = self.client.post(
                    '/api/v1/five-s/audits/',
                    {
                        'zone': zone,
                        'sub_line': sub_line,
                        'audit_type': 'RANDOM',
                        'shift': shift,
                        'timing': 'Mid-Shift Spot',
                        'overview_photo_id': ov,
                        'critical_gate_passed': True,
                        'items': items_all_5,
                        'client_request_id': req_id,
                    },
                    format='json',
                )
            self.assertEqual(r.status_code, 201, r.content)
            return r.json()['id']

        aud1_mf1_a = post_aud(self.aud1_token, 'MF1', 'MF1-L1', 'A', 'r2-a1')
        tl_mf1_a_self = post_aud(self.tl1_token, 'MF1', 'MF1-L2', 'A', 'r2-tl-self')
        post_aud(aud_all_token, 'MF1', 'MF1-L1', 'B', 'r2-mf1-b')
        post_aud(aud_all_token, 'MF2', 'ACT-1', 'A', 'r2-mf2-a')

        # Quick tickets in MF1 B and MF2 A must not leak into TL MF1-A or Sup MF1-A counts
        for zone, sl, sh, cid in (('MF1', 'MF1-L1', 'B', 'r2-tb'), ('MF2', 'ACT-1', 'A', 'r2-tm2')):
            bid = self._upload(aud_all_token, 'before', zone, sh)
            self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {aud_all_token}')
            self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': zone,
                    'sub_line': sl,
                    'shift': sh,
                    'category': 'SORT',
                    'before_photo_id': bid,
                    'description': f'Issue {cid}',
                    'target_tat_hours': 4,
                    'client_request_id': cid,
                },
                format='json',
            )

        # TL MF1-A sees only MF1 cells & only Shift A audits (2), masks aud_1 latest_audit_id, keeps own latest_audit_id
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl1_token}')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            tl_res = self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26')
            self.assertEqual(tl_res.status_code, 200)
            tl_dash = tl_res.json()
            self.assertTrue(all(c['zone'] == 'MF1' for c in tl_dash['floor_map']))
            self.assertEqual(tl_dash['counts']['audits_today'], 2)
            self.assertEqual(tl_dash['counts']['open_tickets'], 0)
            by_sl = {c['sub_line']: c for c in tl_dash['floor_map']}
            self.assertIsNone(by_sl['MF1-L1']['latest_audit_id'])
            self.assertEqual(by_sl['MF1-L2']['latest_audit_id'], tl_mf1_a_self)
            self.assertEqual(self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26&shift=B').status_code, 403)
            self.assertEqual(self.client.get('/api/v1/five-s/leaderboard/?month=2026-12').status_code, 403)
            self.assertEqual(self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-26').status_code, 403)

        # Shift Supervisor (MF1, Shift A) sees factory summary for Shift A and cannot open aud_1 or tl_mf1_a audits
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup1_token}')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            sup_dash = self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26').json()
            self.assertEqual(sup_dash['counts']['audits_today'], 2)
            sup_by_sl = {c['sub_line']: c for c in sup_dash['floor_map']}
            self.assertIsNone(sup_by_sl['MF1-L1']['latest_audit_id'])
            self.assertIsNone(sup_by_sl['MF1-L2']['latest_audit_id'])
            self.assertNotEqual(aud1_mf1_a, tl_mf1_a_self)

        # Shift Supervisor with ALL factories on Shift A sees MF1-A + MF2-A (3 audits), excludes MF1-B
        sup_all_a = make_jwt(user_id=20, username='sup_a', role='shift_supervisor', mfs=['ALL'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {sup_all_a}')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            sup_all_dash = self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26').json()
            self.assertEqual(sup_all_dash['counts']['audits_today'], 3)
            self.assertEqual(sup_all_dash['counts']['open_tickets'], 1)

        # Auditor stays 403
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud1_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-26').status_code, 403)
