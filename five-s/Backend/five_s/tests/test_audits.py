from datetime import datetime, timezone as dt_timezone
from unittest.mock import patch
from zoneinfo import ZoneInfo

from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import Audit, AuditItem, CapaTicket
from five_s.models.master import ChecklistOption, ChecklistQuestion, ShiftAssignment, Zone
from five_s.models.photo import Photo
from five_s.services.audits import compute_audit_percent, compute_audit_status
from five_s.tests.test_auth_rbac import make_jwt
from five_s.tests.test_photos import FakeStorageBackend, make_image_bytes


class AuditSubmissionAndQuickTicketTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        for shift in ('A', 'B', 'C'):
            ShiftAssignment.objects.create(
                zone=self.mf1,
                shift=shift,
                role='team_leader',
                user_id=10,
                username=f'tl_mf1_{shift.lower()}',
                display_name=f'TL MF1 {shift}',
            )
            ShiftAssignment.objects.create(
                zone=None,
                shift=shift,
                role='shift_supervisor',
                user_id=20,
                username=f'sup_{shift.lower()}',
                display_name=f'Supervisor {shift}',
            )
        ShiftAssignment.objects.create(
            zone=self.mf1,
            shift='ALL',
            role='mf_manager',
            user_id=30,
            username='mgr_mf1',
            display_name='Manager MF1',
        )
        ShiftAssignment.objects.create(
            zone=None,
            shift='ALL',
            role='coordinator',
            user_id=40,
            username='coord_5s',
            display_name='Coordinator 5S',
        )

        self.fake_storage = FakeStorageBackend()
        self.auditor_token = make_jwt(
            user_id=50,
            username='aud_1',
            role='auditor',
            mfs=['ALL'],
            shifts=['ALL'],
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.auditor_token}')
        self.questions = list(
            ChecklistQuestion.objects.filter(zone__isnull=True, active=True).order_by('order', 'code')
        )

    def _upload_photo(self, kind: str, zone: str = 'MF1', shift: str = 'A') -> str:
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

    def _build_all_5_items(self) -> list[dict]:
        return [{'question_id': q.id, 'score': 5} for q in self.questions]

    def test_boundaries_74_75_89_90_and_status_bands(self):
        self.assertEqual(compute_audit_percent(74, 20), 74)
        self.assertEqual(compute_audit_status(74, True), 'RED')
        self.assertEqual(compute_audit_percent(75, 20), 75)
        self.assertEqual(compute_audit_status(75, True), 'AMBER')
        self.assertEqual(compute_audit_percent(89, 20), 89)
        self.assertEqual(compute_audit_status(89, True), 'AMBER')
        self.assertEqual(compute_audit_percent(90, 20), 90)
        self.assertEqual(compute_audit_status(90, True), 'GREEN')

        # Add 9 extra questions in test DB so 20 active questions = 100 max points -> exact 74, 75, 89, 90 API checks
        for idx in range(12, 21):
            q = ChecklistQuestion.objects.create(
                code=f'Q{idx}',
                pillar='SORT',
                text=f'Extra {idx}',
                order=idx,
                active=True,
            )
            for s in range(1, 6):
                ChecklistOption.objects.create(question=q, score=s, label=f'Opt {s}')
        questions_20 = list(ChecklistQuestion.objects.filter(zone__isnull=True, active=True).order_by('order'))

        def submit_with_total(target_total: int, req_id: str):
            # Distribute scores >= 4 first, use 3 with before photos only when needed
            scores = [4] * 20
            diff = target_total - 80
            i = 0
            while diff > 0:
                scores[i] += 1
                diff -= 1
                i += 1
            while diff < 0:
                scores[i] -= 1
                diff += 1
                i += 1
                if scores[i - 1] == 3:
                    continue

            ov_id = self._upload_photo('overview')
            items = []
            for q, sc in zip(questions_20, scores):
                entry = {'question_id': q.id, 'score': sc}
                if sc <= 3:
                    entry['before_photo_id'] = self._upload_photo('before')
                    entry['note'] = 'Deviation noted for boundary test'
                items.append(entry)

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
                    'client_request_id': req_id,
                },
                format='json',
            )
            self.assertEqual(res.status_code, 201, res.content)
            return res.json()

        r74 = submit_with_total(74, 'req-74')
        self.assertEqual(r74['raw_score_pct'], 74)
        self.assertEqual(r74['status'], 'RED')

        r75 = submit_with_total(75, 'req-75')
        self.assertEqual(r75['raw_score_pct'], 75)
        self.assertEqual(r75['status'], 'AMBER')

        r89 = submit_with_total(89, 'req-89')
        self.assertEqual(r89['raw_score_pct'], 89)
        self.assertEqual(r89['status'], 'AMBER')

        r90 = submit_with_total(90, 'req-90')
        self.assertEqual(r90['raw_score_pct'], 90)
        self.assertEqual(r90['status'], 'GREEN')

    def test_gate_failure_tickets_and_ignore_client_spoof(self):
        ov_id = self._upload_photo('overview')
        crit_id = self._upload_photo('critical')
        b1_id = self._upload_photo('before')
        b2_id = self._upload_photo('before')

        items = self._build_all_5_items()
        items[0] = {'question_id': self.questions[0].id, 'score': 2, 'before_photo_id': b1_id, 'note': 'Missing standard'}
        items[1] = {'question_id': self.questions[1].id, 'score': 3, 'before_photo_id': b2_id, 'note': 'Photo torn off'}

        res = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'RANDOM',
                'shift': 'A',
                'timing': 'Shift-Start',
                'overview_photo_id': ov_id,
                'critical_gate_passed': False,
                'critical_gate_photo_id': crit_id,
                'critical_gate_note': 'Oil spill near pump bay',
                'items': items,
                'client_request_id': 'req-gate-fail',
                # Attempted client spoofing:
                'raw_score_pct': 100,
                'effective_score_pct': 100,
                'status': 'GREEN',
                'auditor_username': 'fake_user',
                'assigned_owner_username': 'fake_owner',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 201, res.content)
        data = res.json()
        # (2 + 3 + 9*5 = 50) / 55 * 100 = 90.91 -> 91, but gate failed so status MUST be RED!
        self.assertEqual(data['raw_score_pct'], 91)
        self.assertEqual(data['status'], 'RED')
        self.assertEqual(data['auditor_username'], 'aud_1')

        tickets = data['tickets']
        self.assertEqual(len(tickets), 3)
        by_src_hours = sorted((t['source'], t['target_tat_hours']) for t in tickets)
        self.assertEqual(
            by_src_hours,
            [('AUDIT_DEVIATION', 4), ('AUDIT_DEVIATION', 8), ('CRITICAL_GATE', 2)],
        )
        self.assertTrue(all(t['assigned_owner_username'] == 'tl_mf1_a' for t in tickets))

        # Idempotent replay returns first result without duplicating
        replay = self.client.post(
            '/api/v1/five-s/audits/',
            {
                'zone': 'MF1',
                'sub_line': 'MF1-L1',
                'audit_type': 'RANDOM',
                'shift': 'A',
                'timing': 'Shift-Start',
                'overview_photo_id': ov_id,
                'critical_gate_passed': False,
                'critical_gate_photo_id': crit_id,
                'critical_gate_note': 'Oil spill near pump bay',
                'items': items,
                'client_request_id': 'req-gate-fail',
            },
            format='json',
        )
        self.assertEqual(replay.status_code, 200)
        self.assertEqual(replay.json()['id'], data['id'])
        self.assertEqual(Audit.objects.count(), 1)
        self.assertEqual(CapaTicket.objects.count(), 3)

    def test_missing_evidence_triggers_full_rollback(self):
        ov_id = self._upload_photo('overview')
        b1_id = self._upload_photo('before')

        items = self._build_all_5_items()
        items[0] = {'question_id': self.questions[0].id, 'score': 3, 'before_photo_id': b1_id, 'note': 'Valid note'}
        # Score 2 without before photo / note -> must fail and roll back ov_id & b1_id!
        items[1] = {'question_id': self.questions[1].id, 'score': 2, 'note': 'No photo attached'}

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
                'client_request_id': 'req-rollback',
            },
            format='json',
        )
        self.assertEqual(res.status_code, 400)
        self.assertEqual(Audit.objects.count(), 0)
        self.assertEqual(AuditItem.objects.count(), 0)
        self.assertEqual(CapaTicket.objects.count(), 0)
        self.assertIsNone(Photo.objects.get(id=ov_id).consumed_at)
        self.assertIsNone(Photo.objects.get(id=b1_id).consumed_at)

    def test_shift_c_after_midnight_uses_shift_start_date_and_quick_ticket(self):
        # 2026-12-26 01:15 Asia/Kolkata -> Shift C started on 2026-12-25!
        ist = ZoneInfo('Asia/Kolkata')
        after_midnight_utc = datetime(2026, 12, 26, 1, 15, tzinfo=ist).astimezone(dt_timezone.utc)

        ov_id = self._upload_photo('overview', zone='MF1', shift='C')
        with patch('five_s.services.audits.timezone.now', return_value=after_midnight_utc):
            res = self.client.post(
                '/api/v1/five-s/audits/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L1',
                    'audit_type': 'RANDOM',
                    'shift': 'C',
                    'timing': 'Mid-Shift Spot',
                    'overview_photo_id': ov_id,
                    'critical_gate_passed': True,
                    'items': self._build_all_5_items(),
                    'client_request_id': 'req-shift-c',
                },
                format='json',
            )
        self.assertEqual(res.status_code, 201, res.content)
        self.assertEqual(res.json()['date'], '2026-12-25')

        # Quick random spot ticket
        spot_photo_id = self._upload_photo('before', zone='MF1', shift='C')
        with patch('five_s.services.audits.timezone.now', return_value=after_midnight_utc):
            q_res = self.client.post(
                '/api/v1/five-s/tickets/quick/',
                {
                    'zone': 'MF1',
                    'sub_line': 'MF1-L2',
                    'shift': 'C',
                    'category': 'SHINE',
                    'before_photo_id': spot_photo_id,
                    'description': 'Coolant puddle spotted near line 2',
                    'target_tat_hours': 4,
                    'client_request_id': 'req-quick-1',
                },
                format='json',
            )
        self.assertEqual(q_res.status_code, 201, q_res.content)
        q_data = q_res.json()
        self.assertEqual(q_data['source'], 'RANDOM_SPOT')
        self.assertIsNone(q_data['score_given'])
        self.assertEqual(q_data['date'], '2026-12-25')
