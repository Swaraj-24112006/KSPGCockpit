import io
import json
import tempfile
from pathlib import Path
from unittest.mock import patch

from django.core.management import call_command
from django.test import override_settings
from rest_framework.test import APITestCase

from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.services.people import PeopleResolutionError, resolve_people
from five_s.tests.test_auth_rbac import make_jwt


class MasterDataAndChecklistTests(APITestCase):
    def test_seed_is_idempotent_and_preserves_coordinator_edits(self):
        call_command('seed_five_s')
        self.assertEqual(Zone.objects.count(), 4)
        self.assertEqual(SubLine.objects.count(), 28)
        self.assertEqual(ChecklistQuestion.objects.count(), 11)
        self.assertTrue(Zone.objects.filter(code='M/C').exists())
        self.assertEqual(ShiftAssignment.objects.count(), 0)

        q1 = ChecklistQuestion.objects.get(code='Q1', zone__isnull=True)
        q1.text = 'Coordinator updated Q1 text'
        q1.save()

        # Run seed a second time
        call_command('seed_five_s')
        self.assertEqual(Zone.objects.count(), 4)
        self.assertEqual(SubLine.objects.count(), 28)
        self.assertEqual(ChecklistQuestion.objects.count(), 11)
        q1.refresh_from_db()
        self.assertEqual(q1.text, 'Coordinator updated Q1 text')

    def test_people_resolution_and_missing_assignment_error(self):
        call_command('seed_five_s')
        csv_content = (
            'zone,sub_line,shift,role,user_id,username,display_name,active\n'
            'MF1,,A,team_leader,10,tl_mf1_a,Rajesh Deshmukh,true\n'
            'PLANT,,A,shift_supervisor,11,sup_a,Prakash Shinde,true\n'
            'MF1,,ALL,mf_manager,12,mgr_mf1,Vikram Patil,true\n'
            'PLANT,,ALL,coordinator,13,coord_5s,Anand Kulkarni,true\n'
        )
        with tempfile.NamedTemporaryFile('w', suffix='.csv', delete=False, encoding='utf-8') as tmp:
            tmp.write(csv_content)
            tmp_path = Path(tmp.name)

        try:
            call_command('seed_five_s', assignments=str(tmp_path))
        finally:
            tmp_path.unlink(missing_ok=True)

        mf1 = Zone.objects.get(code='MF1')
        resolved = resolve_people(mf1, None, 'A')
        self.assertEqual(resolved.team_leader.username, 'tl_mf1_a')
        self.assertEqual(resolved.shift_supervisor.username, 'sup_a')
        self.assertEqual(resolved.mf_manager.username, 'mgr_mf1')
        self.assertEqual(resolved.coordinator.username, 'coord_5s')

        # Missing Shift B team leader returns clear error
        with self.assertRaises(PeopleResolutionError) as ctx:
            resolve_people(mf1, None, 'B')
        self.assertIn('team_leader', str(ctx.exception))
        self.assertIn('MF1', str(ctx.exception))

        # HTTP endpoint also surfaces clear 400 error when missing
        token = make_jwt(role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        bad_res = self.client.get('/api/v1/five-s/people/resolve/?zone=MF1&shift=B')
        self.assertEqual(bad_res.status_code, 400)
        self.assertIn('team_leader', bad_res.json()['detail'])

    def test_coordinator_only_edits_and_zone_override(self):
        call_command('seed_five_s')
        q1 = ChecklistQuestion.objects.get(code='Q1', zone__isnull=True)

        # Non-coordinator cannot edit
        auditor_token = make_jwt(role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        res_forbidden = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'text': 'Hack'},
            format='json',
        )
        self.assertEqual(res_forbidden.status_code, 403)

        # Coordinator can edit and add zone override
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        res_edit = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'text': 'Updated global Q1'},
            format='json',
        )
        self.assertEqual(res_edit.status_code, 200)

        res_override = self.client.post(
            '/api/v1/five-s/checklist/',
            {
                'code': 'Q1',
                'pillar': 'STANDARDIZE',
                'text': 'MF3 ESD Standard available?',
                'order': 1,
                'active': True,
                'zone': 'MF3',
                'options': [
                    {'score': 1, 'label': '1'},
                    {'score': 2, 'label': '2'},
                    {'score': 3, 'label': '3'},
                    {'score': 4, 'label': '4'},
                    {'score': 5, 'label': '5'},
                ],
            },
            format='json',
        )
        self.assertEqual(res_override.status_code, 201, res_override.content)

        mf3_list = self.client.get('/api/v1/five-s/checklist/?zone=MF3').json()
        self.assertEqual(len(mf3_list), 11)
        self.assertEqual(mf3_list[0]['text'], 'MF3 ESD Standard available?')

        mf1_list = self.client.get('/api/v1/five-s/checklist/?zone=MF1').json()
        self.assertEqual(mf1_list[0]['text'], 'Updated global Q1')

    def test_single_role_per_person_enforced(self):
        call_command('seed_five_s')
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')

        res1 = self.client.post(
            '/api/v1/five-s/assignments/',
            {'zone': 'MF1', 'shift': 'A', 'role': 'team_leader', 'username': 'multi_user', 'display_name': 'Multi User'},
            format='json',
        )
        self.assertEqual(res1.status_code, 201, res1.content)

        # Same role on a second shift is allowed
        res_same = self.client.post(
            '/api/v1/five-s/assignments/',
            {'zone': 'MF1', 'shift': 'B', 'role': 'team_leader', 'username': 'multi_user', 'display_name': 'Multi User'},
            format='json',
        )
        self.assertEqual(res_same.status_code, 201, res_same.content)

        # Conflicting second active 5S role is rejected
        res_conflict = self.client.post(
            '/api/v1/five-s/assignments/',
            {'zone': 'MF1', 'shift': 'A', 'role': 'shift_supervisor', 'username': 'multi_user'},
            format='json',
        )
        self.assertEqual(res_conflict.status_code, 400)

    def test_cockpit_sync_user_lifecycle_and_coverage_matrix(self):
        call_command('seed_five_s')
        auditor_token = make_jwt(role='auditor', mfs=['MF1'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        self.assertEqual(
            self.client.post('/api/v1/five-s/sync-user/', {'username': 'rahul'}, format='json').status_code,
            403,
        )

        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')

        # 1. Upsert Team Leader for MF1 Shift A -> auto-populates slot
        r1 = self.client.post(
            '/api/v1/five-s/sync-user/',
            {
                'action': 'upsert',
                'user_id': 41,
                'username': 'rahul',
                'display_name': 'Rahul Deshmukh',
                'is_active': True,
                'five_s_role': 'team_leader',
                'five_s_mfs': ['MF1'],
                'five_s_shifts': ['A'],
            },
            format='json',
        )
        self.assertEqual(r1.status_code, 200, r1.content)
        self.assertTrue(
            ShiftAssignment.objects.filter(
                username='rahul', zone__code='MF1', shift='A', role='team_leader', active=True
            ).exists()
        )

        # 2. SuperAdmin moves Rahul to Shift Supervisor MF2 Shift B -> old deactivated, new created
        r2 = self.client.post(
            '/api/v1/five-s/sync-user/',
            {
                'action': 'upsert',
                'user_id': 41,
                'username': 'rahul',
                'display_name': 'Rahul Deshmukh',
                'is_active': True,
                'five_s_role': 'shift_supervisor',
                'five_s_mfs': ['MF2'],
                'five_s_shifts': ['B'],
            },
            format='json',
        )
        self.assertEqual(r2.status_code, 200, r2.content)
        self.assertFalse(
            ShiftAssignment.objects.filter(username='rahul', role='team_leader', active=True).exists()
        )
        self.assertTrue(
            ShiftAssignment.objects.filter(
                username='rahul', zone__code='MF2', shift='B', role='shift_supervisor', active=True
            ).exists()
        )

        # 3. Populate remaining governance slots for MF2 Shift B and verify 4x3 coverage
        for payload in (
            {'action': 'upsert', 'user_id': 42, 'username': 'tl_mf2_b', 'display_name': 'TL MF2 B', 'is_active': True, 'five_s_role': 'team_leader', 'five_s_mfs': ['MF2'], 'five_s_shifts': ['B']},
            {'action': 'upsert', 'user_id': 43, 'username': 'mgr_mf2', 'display_name': 'Mgr MF2', 'is_active': True, 'five_s_role': 'mf_manager', 'five_s_mfs': ['MF2'], 'five_s_shifts': ['ALL']},
            {'action': 'upsert', 'user_id': 44, 'username': 'coord_plant', 'display_name': 'Plant Coord', 'is_active': True, 'five_s_role': 'coordinator', 'five_s_mfs': ['ALL'], 'five_s_shifts': ['ALL']},
        ):
            self.assertEqual(self.client.post('/api/v1/five-s/sync-user/', payload, format='json').status_code, 200)

        cov = self.client.get('/api/v1/five-s/assignments/coverage/')
        self.assertEqual(cov.status_code, 200)
        cov_data = cov.json()
        self.assertEqual(cov_data['total_cells'], 12)
        mf2_b = next(c for c in cov_data['matrix'] if c['zone'] == 'MF2' and c['shift'] == 'B')
        self.assertTrue(mf2_b['ready'])
        self.assertEqual(mf2_b['missing_roles'], [])

        # 4. Deactivation disables all active slots for Rahul
        r3 = self.client.post(
            '/api/v1/five-s/sync-user/',
            {'action': 'delete', 'user_id': 41, 'username': 'rahul', 'is_active': False, 'five_s_role': ''},
            format='json',
        )
        self.assertEqual(r3.status_code, 200)
        self.assertFalse(ShiftAssignment.objects.filter(username='rahul', active=True).exists())

    def test_cockpit_directory_verification_rejects_mismatched_user(self):
        call_command('seed_five_s')
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')

        class FakeResp(io.BytesIO):
            def __enter__(self):
                return self

            def __exit__(self, *args):
                return False

        dir_payload = json.dumps({
            'success': True,
            'data': [{
                'userId': 77,
                'username': 'cockpit_tl',
                'displayName': 'Cockpit Authoritative TL',
                'fiveSRole': 'team_leader',
                'fiveSMfs': ['MF1'],
                'fiveSShifts': ['A'],
            }],
        }).encode('utf-8')

        with override_settings(FIVE_S_VERIFY_COCKPIT_DIRECTORY=True):
            with patch('five_s.services.cockpit_sync._open_internal', return_value=FakeResp(dir_payload)):
                # Mismatched shift -> rejected
                bad_res = self.client.post(
                    '/api/v1/five-s/assignments/',
                    {'zone': 'MF1', 'shift': 'B', 'role': 'team_leader', 'username': 'cockpit_tl'},
                    format='json',
                )
                self.assertEqual(bad_res.status_code, 400)

            with patch('five_s.services.cockpit_sync._open_internal', return_value=FakeResp(dir_payload)):
                # Matching scope -> accepted & authoritative display_name populated
                ok_res = self.client.post(
                    '/api/v1/five-s/assignments/',
                    {'zone': 'MF1', 'shift': 'A', 'role': 'team_leader', 'username': 'cockpit_tl'},
                    format='json',
                )
                self.assertEqual(ok_res.status_code, 201, ok_res.content)
                self.assertEqual(ok_res.json()['display_name'], 'Cockpit Authoritative TL')
                self.assertEqual(ok_res.json()['user_id'], 77)

    def test_sync_upgrade_single_shift_to_all_shifts_deactivates_stale_slot(self):
        call_command('seed_five_s')
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')

        # Seed required supervisor, manager, coordinator for MF1
        for payload in (
            {'action': 'upsert', 'user_id': 81, 'username': 'sup_mf1_all', 'display_name': 'Sup MF1 All', 'is_active': True, 'five_s_role': 'shift_supervisor', 'five_s_mfs': ['MF1'], 'five_s_shifts': ['ALL']},
            {'action': 'upsert', 'user_id': 82, 'username': 'mgr_mf1_all', 'display_name': 'Mgr MF1 All', 'is_active': True, 'five_s_role': 'mf_manager', 'five_s_mfs': ['MF1'], 'five_s_shifts': ['ALL']},
            {'action': 'upsert', 'user_id': 83, 'username': 'coord_83', 'display_name': 'Coord 83', 'is_active': True, 'five_s_role': 'coordinator', 'five_s_mfs': ['ALL'], 'five_s_shifts': ['ALL']},
            {'action': 'upsert', 'user_id': 84, 'username': 'tl_mf1', 'display_name': 'TL MF1', 'is_active': True, 'five_s_role': 'team_leader', 'five_s_mfs': ['MF1'], 'five_s_shifts': ['A']},
        ):
            self.assertEqual(self.client.post('/api/v1/five-s/sync-user/', payload, format='json').status_code, 200)

        # Upgrade tl_mf1 from Shift A -> All shifts
        res_upg = self.client.post(
            '/api/v1/five-s/sync-user/',
            {
                'action': 'upsert',
                'user_id': 84,
                'username': 'tl_mf1',
                'display_name': 'TL MF1',
                'is_active': True,
                'five_s_role': 'team_leader',
                'five_s_mfs': ['MF1'],
                'five_s_shifts': ['ALL'],
            },
            format='json',
        )
        self.assertEqual(res_upg.status_code, 200, res_upg.content)
        self.assertFalse(
            ShiftAssignment.objects.filter(username='tl_mf1', zone__code='MF1', shift='A', active=True).exists()
        )
        self.assertTrue(
            ShiftAssignment.objects.filter(username='tl_mf1', zone__code='MF1', shift='ALL', active=True).exists()
        )

        # Another dedicated Shift A TL can now be synced cleanly alongside the All-shifts fallback
        res_dedicated = self.client.post(
            '/api/v1/five-s/sync-user/',
            {
                'action': 'upsert',
                'user_id': 85,
                'username': 'tl_mf1_a_only',
                'display_name': 'TL MF1 A Only',
                'is_active': True,
                'five_s_role': 'team_leader',
                'five_s_mfs': ['MF1'],
                'five_s_shifts': ['A'],
            },
            format='json',
        )
        self.assertEqual(res_dedicated.status_code, 200, res_dedicated.content)

        mf1 = Zone.objects.get(code='MF1')
        self.assertEqual(resolve_people(mf1, None, 'A').team_leader.username, 'tl_mf1_a_only')
        self.assertEqual(resolve_people(mf1, None, 'B').team_leader.username, 'tl_mf1')
        self.assertEqual(resolve_people(mf1, None, 'C').team_leader.username, 'tl_mf1')

    def test_coordinator_can_edit_question_options_and_override_options_only(self):
        call_command('seed_five_s')
        q1 = ChecklistQuestion.objects.get(code='Q1', zone__isnull=True)
        updated_options = [
            {'score': 1, 'label': 'Critical missing shadow board'},
            {'score': 2, 'label': 'Major tools missing'},
            {'score': 3, 'label': 'Minor label wear'},
            {'score': 4, 'label': 'All tools stored properly'},
            {'score': 5, 'label': 'Visual shadow board spotless'},
        ]

        # Non-coordinator cannot update options
        auditor_token = make_jwt(role='auditor', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        res_forbidden = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'options': updated_options},
            format='json',
        )
        self.assertEqual(res_forbidden.status_code, 403)

        # Coordinator updates options only on Global Q1 and gets fresh options in PATCH response
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        res_patch = self.client.patch(
            f'/api/v1/five-s/checklist/{q1.id}/',
            {'options': updated_options},
            format='json',
        )
        self.assertEqual(res_patch.status_code, 200, res_patch.content)
        self.assertEqual(
            [o['label'] for o in res_patch.json()['options']],
            [o['label'] for o in updated_options],
        )

        # Blank or incomplete options are rejected with 400
        bad_blank = [
            {'score': 1, 'label': '   '},
            {'score': 2, 'label': 'Two'},
            {'score': 3, 'label': 'Three'},
            {'score': 4, 'label': 'Four'},
            {'score': 5, 'label': 'Five'},
        ]
        self.assertEqual(
            self.client.patch(
                f'/api/v1/five-s/checklist/{q1.id}/',
                {'options': bad_blank},
                format='json',
            ).status_code,
            400,
        )
        self.assertEqual(
            self.client.patch(
                f'/api/v1/five-s/checklist/{q1.id}/',
                {'options': updated_options[:4]},
                format='json',
            ).status_code,
            400,
        )

        # Zone override changing only options while keeping same question wording
        mf2_options = [
            {'score': 1, 'label': 'MF2 Actuator bench disorganized'},
            {'score': 2, 'label': 'MF2 Minor fixtures misplaced'},
            {'score': 3, 'label': 'MF2 Labels partially legible'},
            {'score': 4, 'label': 'MF2 Clean within zone marks'},
            {'score': 5, 'label': 'MF2 Golden standard actuator cell'},
        ]
        res_override = self.client.post(
            '/api/v1/five-s/checklist/',
            {
                'code': q1.code,
                'pillar': q1.pillar,
                'text': q1.text,
                'order': q1.order,
                'active': q1.active,
                'zone': 'MF2',
                'options': mf2_options,
            },
            format='json',
        )
        self.assertEqual(res_override.status_code, 201, res_override.content)

        mf2_list = self.client.get('/api/v1/five-s/checklist/?zone=MF2').json()
        mf1_list = self.client.get('/api/v1/five-s/checklist/?zone=MF1').json()
        self.assertEqual(
            [o['label'] for o in mf2_list[0]['options']],
            [o['label'] for o in mf2_options],
        )
        self.assertEqual(
            [o['label'] for o in mf1_list[0]['options']],
            [o['label'] for o in updated_options],
        )
