import uuid
from datetime import date

from django.core.management import call_command
from rest_framework.test import APITestCase

from five_s.models.audit import Audit, AuditItem
from five_s.models.master import ChecklistQuestion, SubLine, Zone
from five_s.models.photo import Photo
from five_s.services.analytics import week_of_month_key
from five_s.tests.test_auth_rbac import make_jwt


class DashboardAnalyticsTests(APITestCase):
    def setUp(self):
        call_command('seed_five_s')
        self.mf1 = Zone.objects.get(code='MF1')
        self.mf2 = Zone.objects.get(code='MF2')
        self.mf1_l1 = SubLine.objects.get(code='MF1-L1')
        self.mf1_l2 = SubLine.objects.get(code='MF1-L2')
        self.act1 = SubLine.objects.get(code='ACT-1')
        self.questions = list(
            ChecklistQuestion.objects.filter(zone__isnull=True, active=True).order_by('order')
        )
        self.coord_token = make_jwt(user_id=40, username='coord_5s', role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.aud_token = make_jwt(user_id=50, username='aud_1', role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.tl_mf1_a_token = make_jwt(user_id=10, username='tl_mf1_a', role='team_leader', mfs=['MF1'], shifts=['A'])

    def _create_audit(
        self,
        *,
        zone: Zone,
        sub_line: SubLine,
        audit_date: date,
        score_pct: int,
        shift: str = 'A',
        audit_type: str = 'PLANNED',
        item_scores: dict[str, int] | None = None,
    ) -> Audit:
        photo = Photo.objects.create(
            object_key=f'five-s/{zone.code}/overview/{uuid.uuid4().hex}.jpg',
            kind='overview',
            uploader_user_id=50,
            uploader_username='aud_secret_name',
            zone=zone,
            shift=shift,
            content_type='image/jpeg',
            size_bytes=1234,
        )
        status_val = 'GREEN' if score_pct >= 90 else 'AMBER' if score_pct >= 75 else 'RED'
        audit = Audit.objects.create(
            code=f'AUD-{uuid.uuid4().hex[:8].upper()}',
            date=audit_date,
            zone=zone,
            sub_line=sub_line,
            audit_type=audit_type,
            shift=shift,
            timing='Shift-Start',
            auditor_user_id=50,
            auditor_username='aud_secret_name',
            auditor_display_name='Secret Auditor Name',
            overview_photo=photo,
            critical_gate_passed=True,
            raw_score_pct=score_pct,
            effective_score_pct=score_pct,
            status=status_val,
            client_request_id=uuid.uuid4().hex,
        )
        if item_scores:
            for q in self.questions:
                if q.code in item_scores:
                    AuditItem.objects.create(
                        audit=audit,
                        question=q,
                        question_code=q.code,
                        pillar=q.pillar,
                        question_text_snapshot=q.text,
                        score=item_scores[q.code],
                        option_label_snapshot=f'Score {item_scores[q.code]}',
                    )
        return audit

    def test_week_boundaries_days_7_8_28_29(self):
        self.assertEqual(week_of_month_key(date(2026, 12, 1)), 'W1')
        self.assertEqual(week_of_month_key(date(2026, 12, 7)), 'W1')
        self.assertEqual(week_of_month_key(date(2026, 12, 8)), 'W2')
        self.assertEqual(week_of_month_key(date(2026, 12, 14)), 'W2')
        self.assertEqual(week_of_month_key(date(2026, 12, 15)), 'W3')
        self.assertEqual(week_of_month_key(date(2026, 12, 21)), 'W3')
        self.assertEqual(week_of_month_key(date(2026, 12, 22)), 'W4')
        self.assertEqual(week_of_month_key(date(2026, 12, 28)), 'W4')
        self.assertEqual(week_of_month_key(date(2026, 12, 29)), 'W5')
        self.assertEqual(week_of_month_key(date(2026, 12, 31)), 'W5')

    def test_subline_weekly_mean_missing_w5_and_checkpoint_pct_and_targets(self):
        # W1 (day 7)=95, W2 (day 8)=93, W3 (day 18)=93, W4 (day 28)=91, W5=missing
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 11, 7),
            score_pct=95, item_scores={'Q1': 4},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 11, 8),
            score_pct=93, item_scores={'Q1': 4},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 11, 18),
            score_pct=93, item_scores={'Q1': 5},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 11, 28),
            score_pct=91, item_scores={'Q1': 5},
        )

        # Year boundary & adjacent months should NOT leak into November or leak across years
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2025, 12, 31), score_pct=50)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2027, 1, 1), score_pct=40)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        with self.assertNumQueries(5):
            res = self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-11')
        self.assertEqual(res.status_code, 200, res.content)
        data = res.json()

        # Targets verified
        self.assertEqual(data['targets']['sub_line'], {'zero_pct': 70, 'hundred_pct': 90, 'two_hundred_pct': 92})
        self.assertEqual(data['targets']['zone'], {'zero_pct': 56, 'hundred_pct': 92, 'two_hundred_pct': 96})

        # Sub-line MF1-L1 weekly 95, 93, 93, 91 -> month_avg 93.0, W5 null
        by_code = {sl['code']: sl for sl in data['weekly']['sub_lines']}
        self.assertEqual(
            by_code['MF1-L1']['weeks'],
            {'W1': 95.0, 'W2': 93.0, 'W3': 93.0, 'W4': 91.0, 'W5': None},
        )
        self.assertEqual(by_code['MF1-L1']['month_avg'], 93.0)
        self.assertIsNone(by_code['MF1-L2']['month_avg'])
        self.assertIsNone(by_code['MF1-L2']['weeks']['W1'])

        # Plant weekly & monthly
        self.assertEqual(data['weekly']['plant']['month_avg'], 93.0)
        self.assertEqual(data['weekly']['plant']['weeks']['W1'], 95.0)
        self.assertIsNone(data['weekly']['plant']['weeks']['W5'])

        # Monthly rollup: only 2026-11 populated, Dec 2025 / Jan 2027 excluded
        zones_monthly = {z['zone']: z for z in data['monthly']['zones']}
        self.assertEqual(zones_monthly['MF1']['months']['2026-11'], 93.0)
        self.assertIsNone(zones_monthly['MF1']['months']['2026-12'])
        self.assertEqual(zones_monthly['MF1']['year_avg'], 93.0)
        self.assertEqual(data['monthly']['plant']['months']['2026-11'], 93.0)
        self.assertEqual(data['monthly']['plant']['year_avg'], 93.0)

        # Checkpoint Q1 scores 4, 4, 5, 5 -> 18 / 20 * 100 = 90.0%
        cp_month = {row['code']: row for row in data['checkpoints']['month']}
        self.assertEqual(cp_month['Q1']['pct'], 90.0)
        self.assertEqual(cp_month['Q1']['count'], 4)
        self.assertIsNone(cp_month['Q2']['pct'])
        cp_w5 = {row['code']: row for row in data['checkpoints']['weeks']['W5']}
        self.assertIsNone(cp_w5['Q1']['pct'])

        # Aggregate-only guarantee: no secret auditor name, audit code, or photo key leaked
        raw_json = res.content.decode('utf-8')
        self.assertNotIn('aud_secret_name', raw_json)
        self.assertNotIn('Secret Auditor Name', raw_json)
        self.assertNotIn('overview_photo', raw_json)

    def test_zone_shift_rbac_audit_type_filter_and_unrounded_intermediate_averages(self):
        # Day 29 falls in W5 -> MF1-L1 W1=[94, 95] (94.5) and W5=[92] -> month=(94.5+92)/2 = 93.25 -> 93.2 or 93.3
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 12, 1),
            score_pct=94, shift='A', audit_type='PLANNED', item_scores={'Q2': 5},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 12, 2),
            score_pct=96, shift='A', audit_type='PLANNED', item_scores={'Q2': 4},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 12, 29),
            score_pct=89, shift='A', audit_type='RANDOM', item_scores={'Q2': 2},
        )
        # MF2 audit + Shift B MF1 audit
        self._create_audit(
            zone=self.mf2, sub_line=self.act1, audit_date=date(2026, 12, 5),
            score_pct=80, shift='A', audit_type='PLANNED', item_scores={'Q2': 3},
        )
        self._create_audit(
            zone=self.mf1, sub_line=self.mf1_l2, audit_date=date(2026, 12, 5),
            score_pct=76, shift='B', audit_type='PLANNED', item_scores={'Q2': 1},
        )

        # Auditor gets 403
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.aud_token}')
        self.assertEqual(
            self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12').status_code,
            403,
        )

        # MF1 Shift A Team Leader sees ONLY MF1 and Shift A, never MF2 or Shift B
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.tl_mf1_a_token}')
        tl_res = self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12')
        self.assertEqual(tl_res.status_code, 200)
        tl_data = tl_res.json()
        self.assertTrue(all(sl['zone'] == 'MF1' for sl in tl_data['weekly']['sub_lines']))
        self.assertEqual([z['zone'] for z in tl_data['monthly']['zones']], ['MF1'])
        tl_sl = {sl['code']: sl for sl in tl_data['weekly']['sub_lines']}
        self.assertEqual(tl_sl['MF1-L1']['weeks']['W1'], 95.0)
        self.assertEqual(tl_sl['MF1-L1']['weeks']['W5'], 89.0)
        # Shift B MF1-L2 must be excluded for Shift A user
        self.assertIsNone(tl_sl['MF1-L2']['month_avg'])

        # Requesting outside zone or shift returns 403
        self.assertEqual(
            self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12&zone=MF2').status_code,
            403,
        )
        self.assertEqual(
            self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12&shift=B').status_code,
            403,
        )

        # Coordinator filtering by audit_type=PLANNED & RANDOM separately
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        planned_res = self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12&zone=MF1&audit_type=PLANNED')
        self.assertEqual(planned_res.status_code, 200)
        planned_sl = {sl['code']: sl for sl in planned_res.json()['weekly']['sub_lines']}
        self.assertEqual(planned_sl['MF1-L1']['weeks']['W1'], 95.0)
        self.assertIsNone(planned_sl['MF1-L1']['weeks']['W5'])

        random_res = self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-12&zone=MF1&audit_type=RANDOM')
        self.assertEqual(random_res.status_code, 200)
        random_sl = {sl['code']: sl for sl in random_res.json()['weekly']['sub_lines']}
        self.assertIsNone(random_sl['MF1-L1']['weeks']['W1'])
        self.assertEqual(random_sl['MF1-L1']['weeks']['W5'], 89.0)
        cp_random = {row['code']: row for row in random_res.json()['checkpoints']['month']}
        self.assertEqual(cp_random['Q2']['pct'], 40.0)

    def test_unrounded_intermediate_averages_and_plant_zone_weighting(self):
        # Feb 2026: W1=[90, 91] -> 90.5, W2=[91, 91, 92] -> 91.3333..., W3=[91, 91, 92] -> 91.3333...
        # True mean = (90.5 + 91.3333... + 91.3333...) / 3 = 91.0555... -> 91.1
        # (Pre-rounding W2 & W3 to 91.3 would wrongly yield 91.0)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 1), score_pct=90)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 2), score_pct=91)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 8), score_pct=91)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 9), score_pct=91)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 10), score_pct=92)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 15), score_pct=91)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 16), score_pct=91)
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l1, audit_date=date(2026, 2, 17), score_pct=92)

        # MF1-L2 in same month W1=80 -> MF1 zone Feb = (91.0555... + 80.0)/2 = 85.5277... -> 85.5
        self._create_audit(zone=self.mf1, sub_line=self.mf1_l2, audit_date=date(2026, 2, 3), score_pct=80)
        # MF2 ACT-1 in Feb W1=95 -> Plant Feb (zone mean) = (85.5277... + 95.0)/2 = 90.2638... -> 90.3
        # Whereas Plant Feb in weekly C2 (sub-line month mean) = (91.0555... + 80.0 + 95.0)/3 = 88.685... -> 88.7
        self._create_audit(zone=self.mf2, sub_line=self.act1, audit_date=date(2026, 2, 4), score_pct=95)

        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {self.coord_token}')
        res = self.client.get('/api/v1/five-s/dashboard/analytics/?month=2026-02')
        self.assertEqual(res.status_code, 200)
        data = res.json()

        sl_map = {sl['code']: sl for sl in data['weekly']['sub_lines']}
        self.assertEqual(sl_map['MF1-L1']['month_avg'], 91.1)
        self.assertEqual(data['weekly']['plant']['month_avg'], 88.7)

        z_map = {z['zone']: z for z in data['monthly']['zones']}
        self.assertEqual(z_map['MF1']['months']['2026-02'], 85.5)
        self.assertEqual(z_map['MF2']['months']['2026-02'], 95.0)
        self.assertEqual(data['monthly']['plant']['months']['2026-02'], 90.3)

