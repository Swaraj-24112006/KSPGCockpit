from datetime import datetime, timedelta, timezone as dt_timezone
from unittest.mock import patch

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import CapaEvent, CapaTicket
from five_s.models.master import ShiftAssignment, Zone
from five_s.services.workflow import compute_ticket_tat
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class TicketWorkflowAndTatTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        ShiftAssignment.objects.create(zone=self.mf1, shift='A', role='team_leader', user_id=10, username='tl_mf1_a', display_name='TL A')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=20, username='sup_a', display_name='Sup A')
        ShiftAssignment.objects.create(zone=None, shift='B', role='shift_supervisor', user_id=21, username='sup_b', display_name='Sup B')
        ShiftAssignment.objects.create(zone=self.mf1, shift='ALL', role='mf_manager', user_id=30, username='mgr_mf1', display_name='Mgr MF1')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='coordinator', user_id=40, username='coord_5s', display_name='Coord 5S')

        self.fake_storage = FakeStorageBackend()
        self.aud_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.tl_token = make_jwt(user_id=10, username='tl_mf1_a', role='team_leader', mfs=['MF1'], shifts=['A'])
        self.sup_a_token = make_jwt(user_id=20, username='sup_a', role='shift_supervisor', mfs=['ALL'], shifts=['A'])
        self.sup_b_token = make_jwt(user_id=21, username='sup_b', role='shift_supervisor', mfs=['ALL'], shifts=['B'])
        self.mgr_token = make_jwt(user_id=30, username='mgr_mf1', role='mf_manager', mfs=['MF1'], shifts=['ALL'])
        self.coord_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['ALL'], shifts=['ALL'])

    def _upload_photo(self, token: str, kind: str) -> str:
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        with patch('five_s.services.photos.get_storage_backend', return_value=self.fake_storage):
            res = self.client.post(
                '/api/v1/five-s/photos/',
                {
                    'file': SimpleUploadedFile(f'{kind}.jpg', make_image_bytes('JPEG'), content_type='image/jpeg'),
                    'kind': kind,
                    'zone': 'MF1',
                    'shift': 'A',
                },
                format='multipart',
            )
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()['id']

    def _create_ticket(self) -> int:
        before_id = self._upload_photo(self.aud_token, 'before')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud_token}')
        res = self.client.post(
            '/api/v1/five-s/tickets/quick/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'shift': 'A',
                'category': 'SHINE',
                'before_photo_id': before_id,
                'description': 'Oil leak around fixture',
                'target_tat_hours': 4,
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201, res.content)
        return res.json()['id']

    def test_in_shift_closure_reject_rework_approve_and_refused_moves(self):
        tid = self._create_ticket()

        # Cannot approve/reject/escalate from OPEN except escalate
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_a_token}')
        self.assertEqual(self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {}, format='json').status_code, 409)
        self.assertEqual(
            self.client.post(f'/api/v1/five-s/tickets/{tid}/reject/', {'reason': 'Not done'}, format='json').status_code,
            409,
        )

        # TL submits after photo -> PENDING_VERIFICATION
        after1 = self._upload_photo(self.tl_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_token}')
        res_sub1 = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/submit-closure/',
            {'after_photo_id': after1, 'closure_notes': 'Cleaned oil and tightened seal'},
            format='json',
        )
        self.assertEqual(res_sub1.status_code, 200)
        self.assertEqual(res_sub1.json()['status'], 'PENDING_VERIFICATION')

        # Duplicate submit-closure returns 409
        after_dup = self._upload_photo(self.tl_token, 'after')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': after_dup, 'closure_notes': 'Duplicate try'},
                format='json',
            ).status_code,
            409,
        )

        # Wrong shift supervisor gets 403
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_b_token}')
        self.assertEqual(self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {}, format='json').status_code, 403)

        # Self-approval guard: even if supervisor uploaded the after photo (sup impersonating/assigned), cannot approve own upload
        t_obj = CapaTicket.objects.get(pk=tid)
        CapaTicket.objects.filter(pk=tid).update(after_uploaded_by_username='sup_a')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_a_token}')
        self.assertEqual(self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {}, format='json').status_code, 403)
        CapaTicket.objects.filter(pk=tid).update(after_uploaded_by_username=t_obj.after_uploaded_by_username)

        # Shift A supervisor rejects -> OPEN_PENDING_CLOSURE, rework_count = 1
        res_rej = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/reject/',
            {'reason': 'Residue still visible under table'},
            format='json',
        )
        self.assertEqual(res_rej.status_code, 200)
        self.assertEqual(res_rej.json()['status'], 'OPEN_PENDING_CLOSURE')
        self.assertEqual(res_rej.json()['rework_count'], 1)

        # TL resubmits new after photo and supervisor approves -> VERIFIED_CLOSED
        after2 = self._upload_photo(self.tl_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': after2, 'closure_notes': 'Degreased under table completely'},
                format='json',
            ).status_code,
            200,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_a_token}')
        res_app = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/approve/',
            {'note': 'Verified spotless on floor'},
            format='json',
        )
        self.assertEqual(res_app.status_code, 200)
        self.assertEqual(res_app.json()['status'], 'VERIFIED_CLOSED')

        # No transitions allowed after VERIFIED_CLOSED -> 409
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/escalate/',
                {'reason': 'Cannot escalate closed'},
                format='json',
            ).status_code,
            409,
        )

        # Full immutable event history retained including rejected photo
        detail = self.client.get(f'/api/v1/five-s/tickets/{tid}/').json()
        self.assertEqual(len(detail['events']), 5)
        self.assertEqual([e['action'] for e in detail['events']], ['CREATED', 'SUBMIT_CLOSURE', 'REJECT', 'SUBMIT_CLOSURE', 'APPROVE'])

    def test_escalation_requires_fresh_manager_photo_before_coordinator_signoff(self):
        tid = self._create_ticket()

        # TL uploads photo -> PENDING_VERIFICATION
        tl_photo = self._upload_photo(self.tl_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': tl_photo, 'closure_notes': 'Partial cleanup'},
                format='json',
            ).status_code,
            200,
        )

        # Shift supervisor escalates -> ESCALATED_TO_MANAGER
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_a_token}')
        esc = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/escalate/',
            {'reason': 'Still incomplete at end of shift'},
            format='json',
        )
        self.assertEqual(esc.status_code, 200)
        self.assertEqual(esc.json()['status'], 'ESCALATED_TO_MANAGER')

        # Coordinator CANNOT approve using old TL photo -> 409
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        self.assertEqual(
            self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {'note': 'Skip mgr'}, format='json').status_code,
            409,
        )
        # Coordinator cannot upload closure photo -> 403
        coord_photo = self._upload_photo(self.coord_token, 'after')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': coord_photo, 'closure_notes': 'Wrong role'},
                format='json',
            ).status_code,
            403,
        )

        # Manager uploads fresh post-escalation photo
        mgr_photo1 = self._upload_photo(self.mgr_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr_token}')
        res_mgr1 = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/submit-closure/',
            {'after_photo_id': mgr_photo1, 'closure_notes': 'Replaced drain line and cleaned bay'},
            format='json',
        )
        self.assertEqual(res_mgr1.status_code, 200)
        self.assertEqual(res_mgr1.json()['status'], 'ESCALATED_TO_MANAGER')

        # Coordinator rejects -> stays ESCALATED, rework +1, needs new photo
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        res_crej = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/reject/',
            {'reason': 'Missing red tag on bin'},
            format='json',
        )
        self.assertEqual(res_crej.status_code, 200)
        self.assertEqual(res_crej.json()['status'], 'ESCALATED_TO_MANAGER')
        self.assertEqual(res_crej.json()['rework_count'], 1)
        self.assertEqual(
            self.client.post(f'/api/v1/five-s/tickets/{tid}/approve/', {}, format='json').status_code,
            409,
        )

        # Manager uploads second photo, coordinator approves -> VERIFIED_CLOSED
        mgr_photo2 = self._upload_photo(self.mgr_token, 'after')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/submit-closure/',
                {'after_photo_id': mgr_photo2, 'closure_notes': 'Tagged red bin and mopped'},
                format='json',
            ).status_code,
            200,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        res_capp = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/approve/',
            {'note': 'Signed off by 5S coordinator'},
            format='json',
        )
        self.assertEqual(res_capp.status_code, 200)
        self.assertEqual(res_capp.json()['status'], 'VERIFIED_CLOSED')

        # Old photos remain permanently in CapaEvent
        events = CapaEvent.objects.filter(ticket_id=tid, photo__isnull=False)
        self.assertGreaterEqual(events.count(), 5)

    def test_tat_score_boundaries_rework_and_escalation_penalties(self):
        t0 = datetime(2026, 12, 25, 6, 0, tzinfo=dt_timezone.utc)
        target = t0 + timedelta(hours=4)

        ticket = CapaTicket(
            created_at=t0,
            target_closure_at=target,
            target_tat_hours=4,
            status='OPEN_PENDING_CLOSURE',
            rework_count=0,
        )
        # Not submitted and not yet due -> 90
        self.assertEqual(compute_ticket_tat(ticket, now=t0 + timedelta(hours=1))['tat_mark'], 90)
        # Escalated and not submitted -> 45 - 10 = 35
        ticket.status = 'ESCALATED_TO_MANAGER'
        ticket.escalated_at = t0 + timedelta(hours=5)
        self.assertEqual(compute_ticket_tat(ticket, now=t0 + timedelta(hours=5))['tat_mark'], 35)

        # Reset escalation for ratio boundary tests
        ticket.status = 'VERIFIED_CLOSED'
        ticket.escalated_at = None

        # <= 0.5 (2h) -> 100
        ticket.after_submitted_at = t0 + timedelta(hours=2)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 100)

        # <= 1.0 (2h 01m .. 4h) -> 90
        ticket.after_submitted_at = t0 + timedelta(hours=2, minutes=1)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 90)
        ticket.after_submitted_at = t0 + timedelta(hours=4)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 90)

        # <= 1.5 (6h) -> 65
        ticket.after_submitted_at = t0 + timedelta(hours=4, minutes=1)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 65)
        ticket.after_submitted_at = t0 + timedelta(hours=6)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 65)

        # > 1.5 (6h 01m) -> 30
        ticket.after_submitted_at = t0 + timedelta(hours=6, minutes=1)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 30)

        # Penalties: 100 - 15*2 - 10 = 60, floor at 0
        ticket.after_submitted_at = t0 + timedelta(hours=1)
        ticket.rework_count = 2
        ticket.escalated_at = t0 + timedelta(minutes=30)
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 60)

        ticket.after_submitted_at = t0 + timedelta(hours=8)
        ticket.rework_count = 3
        self.assertEqual(compute_ticket_tat(ticket)['tat_mark'], 0)

    def test_coordinator_sees_and_handles_tickets_regardless_of_token_factory_and_shift(self):
        tid = self._create_ticket()  # Shift A, MF1, OPEN_PENDING_CLOSURE
        ticket = CapaTicket.objects.get(pk=tid)
        coord_b = make_jwt(user_id=41, username='coord_b', role='coordinator', mfs=['MF2'], shifts=['B'])

        # Coordinator token is normalized to ALL factories and ALL shifts
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_b}')
        self.assertEqual(len(self.client.get('/api/v1/five-s/tickets/').json()['results']), 1)
        self.assertEqual(self.client.get(f'/api/v1/five-s/tickets/{tid}/').status_code, 200)
        with patch('five_s.views.photos.get_storage_backend', return_value=self.fake_storage):
            self.assertEqual(self.client.get(f'/api/v1/five-s/photos/{ticket.before_photo_id}/').status_code, 200)

        # Escalate Shift A ticket -> Coordinator sees it in my-actions and can verify after Manager closure
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.sup_a_token}')
        self.assertEqual(
            self.client.post(
                f'/api/v1/five-s/tickets/{tid}/escalate/',
                {'reason': 'Missed Shift A deadline'},
                format='json',
            ).status_code,
            200,
        )

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_b}')
        self.assertEqual(len(self.client.get('/api/v1/five-s/tickets/my-actions/').json()), 1)

    def test_tickets_pagination_returns_all_120_tickets_across_pages(self):
        before_id = self._upload_photo(self.aud_token, 'before')
        from five_s.models.master import SubLine
        from five_s.models.photo import Photo

        sub_line = SubLine.objects.get(code='MF1-L1')
        photo = Photo.objects.get(pk=before_id)
        now_t = datetime(2026, 12, 25, 8, 0, tzinfo=dt_timezone.utc)
        CapaTicket.objects.bulk_create([
            CapaTicket(
                code=f'CAPA-BULK-{i:03d}',
                date=now_t.date(),
                zone=self.mf1,
                sub_line=sub_line,
                audit_type='RANDOM',
                shift='A',
                source='RANDOM_SPOT',
                category='SHINE',
                category_label='3. Shine (Seiso)',
                score_given=None,
                description=f'Bulk ticket {i}',
                initiator_user_id=50,
                initiator_username='aud_1',
                initiator_display_name='aud_1',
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
                target_closure_at=now_t + timedelta(hours=4),
                created_at=now_t + timedelta(seconds=i),
                before_photo=photo,
                status='OPEN_PENDING_CLOSURE',
            )
            for i in range(120)
        ])

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_token}')
        p1 = self.client.get('/api/v1/five-s/tickets/').json()
        self.assertEqual(p1['count'], 120)
        self.assertEqual(len(p1['results']), 50)
        self.assertIn('page=2', p1['next'])

        p2 = self.client.get('/api/v1/five-s/tickets/?page=2').json()
        self.assertEqual(len(p2['results']), 50)
        self.assertIn('page=3', p2['next'])

        p3 = self.client.get('/api/v1/five-s/tickets/?page=3').json()
        self.assertEqual(len(p3['results']), 20)
        self.assertIsNone(p3['next'])

        total_collected = p1['results'] + p2['results'] + p3['results']
        self.assertEqual(len({row['code'] for row in total_collected}), 120)
        self.assertEqual(len(self.client.get('/api/v1/five-s/tickets/my-actions/').json()), 120)

    def test_legacy_rows_with_empty_tl_submitted_at_score_accurately_across_statuses(self):
        t0 = datetime(2026, 12, 20, 6, 0, tzinfo=dt_timezone.utc)
        target = t0 + timedelta(hours=4)

        # Pre-0007 PENDING_VERIFICATION row (1h -> EXPRESS 100)
        pv = CapaTicket(
            created_at=t0,
            target_closure_at=target,
            target_tat_hours=4,
            status='PENDING_VERIFICATION',
            after_submitted_at=t0 + timedelta(hours=1),
            tl_submitted_at=None,
            escalated_unverified_by_supervisor=False,
        )
        self.assertEqual(compute_ticket_tat(pv)['tat_mark'], 100)

        # Pre-0007 VERIFIED_CLOSED normal row (3h -> ON_TIME 90)
        vc = CapaTicket(
            created_at=t0,
            target_closure_at=target,
            target_tat_hours=4,
            status='VERIFIED_CLOSED',
            after_submitted_at=t0 + timedelta(hours=3),
            tl_submitted_at=None,
            escalated_unverified_by_supervisor=False,
        )
        self.assertEqual(compute_ticket_tat(vc)['tat_mark'], 90)

        # Pre-0007 ESCALATED_TO_MANAGER open escalation (base 45 - 10 = 35)
        esc_open = CapaTicket(
            created_at=t0,
            target_closure_at=target,
            target_tat_hours=4,
            status='ESCALATED_TO_MANAGER',
            escalated_at=t0 + timedelta(hours=5),
            after_submitted_at=None,
            tl_submitted_at=None,
            escalated_unverified_by_supervisor=False,
        )
        self.assertEqual(compute_ticket_tat(esc_open, now=t0 + timedelta(hours=5))['tat_mark'], 35)

        # Pre-0007 VERIFIED_CLOSED post-escalation (3h -> 90 - 10 = 80)
        esc_closed = CapaTicket(
            created_at=t0,
            target_closure_at=target,
            target_tat_hours=4,
            status='VERIFIED_CLOSED',
            escalated_at=t0 + timedelta(hours=2),
            after_submitted_at=t0 + timedelta(hours=3),
            tl_submitted_at=None,
            escalated_unverified_by_supervisor=False,
        )
        self.assertEqual(compute_ticket_tat(esc_closed)['tat_mark'], 80)
