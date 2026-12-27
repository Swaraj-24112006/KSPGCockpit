import csv
import io
from datetime import date, datetime, time, timedelta
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import Audit, CapaTicket
from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.models.schedule import AuditSchedule
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class GembaDashboardsLeaderboardCsvTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        self.mf2 = Zone.objects.get(code='MF2')
        for zone, code in ((self.mf1, 'mf1'), (self.mf2, 'mf2')):
            ShiftAssignment.objects.create(zone=zone, shift='A', role='team_leader', user_id=10, username=f'tl_{code}_a', display_name=f'TL {code.upper()} A')
            ShiftAssignment.objects.create(zone=zone, shift='ALL', role='mf_manager', user_id=30, username=f'mgr_{code}', display_name=f'Mgr {code.upper()}')
        ShiftAssignment.objects.create(zone=None, shift='A', role='shift_supervisor', user_id=20, username='sup_a', display_name='Sup A')
        ShiftAssignment.objects.create(zone=None, shift='ALL', role='coordinator', user_id=40, username='coord_5s', display_name='Coord 5S')

        self.ist = ZoneInfo('Asia/Kolkata')
        self.fake_storage = FakeStorageBackend()
        self.aud_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.ph_token = make_jwt(user_id=60, username='plant_head', role='plant_head', mfs=['ALL'], shifts=['ALL'])
        self.coord_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.mgr_mf1_token = make_jwt(user_id=30, username='mgr_mf1', role='mf_manager', mfs=['MF1'], shifts=['A'])
        self.tl_mf1_token = make_jwt(user_id=10, username='tl_mf1_a', role='team_leader', mfs=['MF1'], shifts=['A'])
        self.sup_a_token = make_jwt(user_id=20, username='sup_a', role='shift_supervisor', mfs=['ALL'], shifts=['A'])
        self.questions = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True).order_by('order'))

    def _upload_photo(self, token: str, kind: str, zone: str = 'MF1', shift: str = 'A') -> str:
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

    def test_gemba_override_deducts_20_and_no_audit_branch_and_duplicate_refused(self):
        # Create an 89% (49/55) MF1 audit on 2026-12-25
        fixed_utc = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        ov = self._upload_photo(self.aud_token, 'overview', 'MF1', 'A')
        items = [{'question_id': q.id, 'score': 5 if i < 5 else 4} for i, q in enumerate(self.questions)]
        # 5*5 + 6*4 = 25 + 24 = 49 -> 49/55 = 89% (AMBER)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud_token}')
        with patch('five_s.services.audits.timezone.now', return_value=fixed_utc):
            a_res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'RANDOM',
                    'shift': 'A',
                    'timing': 'Mid-Shift Spot',
                    'overview_photo_id': ov,
                    'critical_gate_passed': True,
                    'items': items,
                    'client_request_id': 'gemba-aud-1',
                },
                format='json',
            )
        self.assertEqual(a_res.status_code, 201)
        audit_id = a_res.json()['id']
        self.assertEqual(a_res.json()['effective_score_pct'], 89)

        # Non-plant-head gets 403
        cp_bad = self._upload_photo(self.aud_token, 'override', 'MF1', 'A')
        self.assertEqual(
            self.client.post(
                '/api/v1/five-s/gemba-overrides/',
                {
                    'zone': 'MF1',
                    'date': '2026-12-25',
                    'outcome': 'MISMATCH_PENALTY',
                    'counter_photo_id': cp_bad,
                    'remarks': 'Not allowed role',
                    'client_request_id': 'gmb-bad-role',
                },
                format='json',
            ).status_code,
            403,
        )

        # Plant Head logs MISMATCH_PENALTY -> 89 - 20 = 69 (RED) + 4h GEMBA_OVERRIDE ticket
        cp1 = self._upload_photo(self.ph_token, 'override', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.ph_token}')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            g1 = self.client.post(
                '/api/v1/five-s/gemba-overrides/',
                {
                    'zone': 'MF1',
                    'date': '2026-12-25',
                    'shift': 'A',
                    'outcome': 'MISMATCH_PENALTY',
                    'category': 'SHINE',
                    'counter_photo_id': cp1,
                    'remarks': 'Oil spill found behind Line 1',
                    'client_request_id': 'gmb-1',
                },
                format='json',
            )
        self.assertEqual(g1.status_code, 201, g1.content)
        self.assertEqual(g1.json()['points_deducted'], 20)
        audit_obj = Audit.objects.get(pk=audit_id)
        self.assertEqual(audit_obj.effective_score_pct, 69)
        self.assertEqual(audit_obj.status, 'RED')
        t_obj = CapaTicket.objects.get(pk=g1.json()['ticket_id'])
        self.assertEqual(t_obj.source, 'GEMBA_OVERRIDE')
        self.assertEqual(t_obj.target_tat_hours, 4)

        # Duplicate request refused with 409
        dup_res = self.client.post(
            '/api/v1/five-s/gemba-overrides/',
            {
                'zone': 'MF1',
                'date': '2026-12-25',
                'shift': 'A',
                'outcome': 'MISMATCH_PENALTY',
                'category': 'SHINE',
                'counter_photo_id': cp1,
                'remarks': 'Oil spill found behind Line 1',
                'client_request_id': 'gmb-1',
            },
            format='json',
        )
        self.assertEqual(dup_res.status_code, 409)

        # MF2 has NO audit today -> raises 4h ticket only
        cp2 = self._upload_photo(self.ph_token, 'override', 'MF2', 'A')
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            g2 = self.client.post(
                '/api/v1/five-s/gemba-overrides/',
                {
                    'zone': 'MF2',
                    'date': '2026-12-25',
                    'shift': 'A',
                    'outcome': 'MISMATCH_PENALTY',
                    'category': 'SORT',
                    'counter_photo_id': cp2,
                    'remarks': '=CMD("calc") Unlabelled cartons in aisle',
                    'client_request_id': 'gmb-2',
                },
                format='json',
            )
        self.assertEqual(g2.status_code, 201, g2.content)
        self.assertIsNone(g2.json()['audit_id'])
        self.assertIsNotNone(g2.json()['ticket_id'])

    def test_dashboard_leaderboard_csv_formula_neutralization_and_query_counts(self):
        # Seed 1 audit in MF1 (100% -> no tickets -> turnaround score = 100, composite = 100)
        # and 1 audit in MF2 (89% with 1 quick ticket not yet due -> turnaround 90, composite = 89.3)
        fixed_utc = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        ov1 = self._upload_photo(self.aud_token, 'overview', 'MF1', 'A')
        ov2 = self._upload_photo(self.aud_token, 'overview', 'MF2', 'A')
        b2 = self._upload_photo(self.aud_token, 'before', 'MF2', 'A')

        all_5 = [{'question_id': q.id, 'score': 5} for q in self.questions]
        items_89 = [{'question_id': q.id, 'score': 5 if i < 5 else 4} for i, q in enumerate(self.questions)]

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud_token}')
        with patch('five_s.services.audits.timezone.now', return_value=fixed_utc):
            self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1', 'sub_line': 'MF1-L1', 'audit_type': 'RANDOM',
                    'shift': 'A', 'timing': 'Mid-Shift Spot', 'overview_photo_id': ov1,
                    'critical_gate_passed': True, 'items': all_5, 'client_request_id': 'lb-1',
                },
                format='json',
            )
            self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF2', 'sub_line': 'ACT-1', 'audit_type': 'RANDOM',
                    'shift': 'A', 'timing': 'Mid-Shift Spot', 'overview_photo_id': ov2,
                    'critical_gate_passed': True, 'items': items_89, 'client_request_id': 'lb-2',
                },
                format='json',
            )
            self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF2', 'sub_line': 'ACT-1', 'shift': 'A', 'category': 'SORT',
                    'before_photo_id': b2, 'description': '=HYPERLINK("http://bad") carton',
                    'target_tat_hours': 4, 'client_request_id': 'lb-q-1',
                },
                format='json',
            )

        AuditSchedule.objects.create(
            code='PLN-CSV',
            zone=self.mf1,
            sub_line=SubLine.objects.get(code='MF1-L1'),
            auditor_username='aud_1',
            auditor_display_name='Auditor 1',
            frequency='Daily',
            shift='A',
            due_time=time(9, 0),
            start_date=date(2026, 12, 25),
        )
        call_command('generate_occurrences', now=fixed_utc.isoformat())

        # Leaderboard checks using coordinator (with fixed clock 1h after ticket creation -> in-progress TAT = 90)
        check_utc = fixed_utc + timedelta(hours=1)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('five_s.services.reports.timezone.now', return_value=check_utc):
            lb = self.client.get('/api/v1/five-s/leaderboard/?month=2026-12').json()
        zones_lb = {z['zone']: z for z in lb['zones']}
        self.assertEqual(zones_lb['MF1']['rank'], 1)
        self.assertEqual(zones_lb['MF1']['avg_tat_score'], 100.0)
        self.assertEqual(zones_lb['MF1']['composite_score'], 100.0)
        self.assertEqual(zones_lb['MF2']['rank'], 2)
        self.assertEqual(zones_lb['MF2']['avg_tat_score'], 90.0)
        self.assertEqual(zones_lb['MF2']['composite_score'], 89.3)
        self.assertIsNone(zones_lb['MF3']['rank'])
        self.assertIsNone(zones_lb['M/C']['rank'])

        # Scoped dashboard check (MF1 manager sees only MF1 sub-lines and counts across all shifts)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr_mf1_token}')
        with patch('five_s.services.reports.timezone.now', return_value=check_utc):
            dash_res = self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-25&shift=A')
        self.assertEqual(dash_res.status_code, 200)
        dash = dash_res.json()
        self.assertTrue(all(cell['zone'] == 'MF1' for cell in dash['floor_map']))
        self.assertEqual(dash['counts']['audits_today'], 1)
        pending_cells = [c for c in dash['floor_map'] if c['sub_line'] != 'MF1-L1']
        self.assertTrue(all(c['status'] == 'PENDING' for c in pending_cells))

        # Verify bounded query count (no N+1) on dashboard and list endpoints
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with patch('five_s.services.reports.timezone.now', return_value=check_utc):
            with self.assertNumQueries(8):
                self.client.get('/api/v1/five-s/dashboard/summary/?date=2026-12-25')
            with self.assertNumQueries(4):
                self.client.get('/api/v1/five-s/leaderboard/?month=2026-12')
            with self.assertNumQueries(2):
                self.client.get('/api/v1/five-s/tickets/')
            with self.assertNumQueries(4):
                self.client.get('/api/v1/five-s/audits/')

        # CSV export neutralizes formula cells
        csv_res = self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-25')
        self.assertEqual(csv_res.status_code, 200)
        decoded = csv_res.content.decode('utf-8-sig')
        rows = list(csv.reader(io.StringIO(decoded)))
        sections = {r[0] for r in rows[1:]}
        self.assertIn('AUDIT', sections)
        self.assertIn('TICKET', sections)
        self.assertIn('SCHEDULE', sections)
        ticket_rows = [r for r in rows if r[0] == 'TICKET']
        self.assertTrue(ticket_rows[0][11].startswith("'=HYPERLINK"))

        # Scope check on MF1 manager CSV export
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.mgr_mf1_token}')
        mf1_csv = self.client.get('/api/v1/five-s/reports/daily.csv?date=2026-12-25').content.decode('utf-8-sig')
        mf1_rows = list(csv.reader(io.StringIO(mf1_csv)))[1:]
        self.assertTrue(all(r[3] == 'MF1' for r in mf1_rows))

    def test_gemba_ticket_assignee_must_be_active_zone_shift_team_leader(self):
        ShiftAssignment.objects.create(
            zone=self.mf1, shift='A', role='team_leader', user_id=12, username='tl_mf1_a_alt', display_name='Alt TL A'
        )
        ShiftAssignment.objects.create(
            zone=self.mf1, shift='B', role='team_leader', user_id=13, username='tl_mf1_b', display_name='TL MF1 B'
        )
        fixed_utc = datetime(2026, 12, 25, 8, 0, tzinfo=self.ist).astimezone(ZoneInfo('UTC'))
        cp = self._upload_photo(self.ph_token, 'override', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.ph_token}')

        # Reject MF Manager, Coordinator, and Shift-B TL when raising a Shift-A Gemba ticket in MF1
        for bad_assignee in ('mgr_mf1', 'coord_5s', 'tl_mf1_b', 'tl_mf2_a', 'unknown_tl'):
            with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
                bad_res = self.client.post(
                    '/api/v1/five-s/gemba-overrides/',
                    {
                        'zone': 'MF1',
                        'date': '2026-12-25',
                        'shift': 'A',
                        'outcome': 'MISMATCH_PENALTY',
                        'category': 'SHINE',
                        'assignee_username': bad_assignee,
                        'counter_photo_id': cp,
                        'remarks': 'Reject invalid Gemba owner',
                        'client_request_id': f'b2-bad-{bad_assignee}',
                    },
                    format='json',
                )
            self.assertEqual(bad_res.status_code, 400, f'Expected 400 for {bad_assignee}, got {bad_res.content}')
            self.assertIn('assignee_username', bad_res.json())

        # Assign valid active MF1 Shift-A TL -> that TL can close the ticket
        with patch('five_s.services.reports.timezone.now', return_value=fixed_utc):
            ok_res = self.client.post(
                '/api/v1/five-s/gemba-overrides/',
                {
                    'zone': 'MF1',
                    'date': '2026-12-25',
                    'shift': 'A',
                    'outcome': 'MISMATCH_PENALTY',
                    'category': 'SHINE',
                    'assignee_username': 'tl_mf1_a_alt',
                    'counter_photo_id': cp,
                    'remarks': 'Assigned to alternate Shift A TL',
                    'client_request_id': 'b2-ok-1',
                },
                format='json',
            )
        self.assertEqual(ok_res.status_code, 201, ok_res.content)
        tid = ok_res.json()['ticket_id']
        alt_tl_token = make_jwt(user_id=12, username='tl_mf1_a_alt', role='team_leader', mfs=['MF1'], shifts=['A'])
        after_id = self._upload_photo(alt_tl_token, 'after', 'MF1', 'A')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {alt_tl_token}')
        close_res = self.client.post(
            f'/api/v1/five-s/tickets/{tid}/submit-closure/',
            {'after_photo_id': after_id, 'closure_notes': 'Cleared and fixed Gemba mismatch'},
            format='json',
        )
        self.assertEqual(close_res.status_code, 200, close_res.content)
        self.assertEqual(close_res.json()['status'], 'PENDING_VERIFICATION')
