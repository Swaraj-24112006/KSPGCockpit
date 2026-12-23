from django.test import TestCase
from rest_framework.test import APIClient

from accounts.models import CustomUser, Role, UserModuleRole
from accounts.superadmin_views import MODULE_ROLES_MAP


class NcmFourRoleCockpitTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        sa_role, _ = Role.objects.get_or_create(name='superadmin')
        init_role, _ = Role.objects.get_or_create(name='initiator')

        self.superadmin = CustomUser.objects.create_user(
            username='sa.root',
            employee_id='EMP-SA-1',
            password='Password@123',
            plant='plant-1',
            role=sa_role,
            is_superuser=True,
        )
        self.coordinator = CustomUser.objects.create_user(
            username='coord.user',
            employee_id='EMP-CO-1',
            password='Password@123',
            plant='plant-1',
            role=init_role,
        )
        self.scanner = CustomUser.objects.create_user(
            username='scan.user',
            employee_id='EMP-SC-1',
            password='Password@123',
            plant='plant-1',
            role=init_role,
        )
        self.cft_user = CustomUser.objects.create_user(
            username='cft.user',
            employee_id='EMP-CF-1',
            password='Password@123',
            first_name='Elena',
            last_name='Vance',
            department='Process Eng',
            plant='plant-1',
            role=init_role,
        )
        self.qa_user = CustomUser.objects.create_user(
            username='qa.user',
            employee_id='EMP-QA-1',
            password='Password@123',
            plant='plant-1',
            role=init_role,
        )
        UserModuleRole.objects.create(
            user=self.coordinator, module_code='ncm', role_name='ncm_coordinator', mini_factory='MF1'
        )
        UserModuleRole.objects.create(
            user=self.scanner, module_code='ncm', role_name='scanner', mini_factory='MF1'
        )
        UserModuleRole.objects.create(
            user=self.cft_user, module_code='ncm', role_name='cft_member', mini_factory='MF1'
        )
        UserModuleRole.objects.create(
            user=self.qa_user, module_code='ncm', role_name='qa', mini_factory='MF1'
        )

    def test_module_roles_map_contains_exact_four_ncm_roles(self):
        self.assertEqual(
            set(MODULE_ROLES_MAP['ncm']),
            {'ncm_coordinator', 'scanner', 'cft_member', 'qa', 'none'},
        )

        self.client.force_authenticate(user=self.superadmin)
        # Reject legacy role key
        r_legacy = self.client.post(
            f'/api/v1/auth/superadmin/users/{self.qa_user.pk}/assign-module-role/',
            {'module_code': 'ncm', 'role_name': 'qa_lead', 'mini_factory': 'MF1'},
            format='json',
        )
        self.assertEqual(r_legacy.status_code, 400)

        # Accept valid four roles
        r_ok = self.client.post(
            f'/api/v1/auth/superadmin/users/{self.qa_user.pk}/assign-module-role/',
            {'module_code': 'ncm', 'role_name': 'qa', 'mini_factory': 'MF1'},
            format='json',
        )
        self.assertEqual(r_ok.status_code, 200)

    def test_ncm_cft_directory_restricted_to_coordinator_or_superadmin(self):
        for non_coord in (self.scanner, self.cft_user, self.qa_user):
            self.client.force_authenticate(user=non_coord)
            self.assertEqual(self.client.get('/api/v1/auth/ncm/cft-members/').status_code, 403)

        self.client.force_authenticate(user=self.coordinator)
        resp = self.client.get('/api/v1/auth/ncm/cft-members/')
        self.assertEqual(resp.status_code, 200)
        rows = resp.json()['data']
        self.assertEqual([r['username'] for r in rows], ['cft.user'])
        self.assertEqual(rows[0]['userId'], self.cft_user.pk)
        self.assertEqual(rows[0]['fullName'], 'Elena Vance')

    def test_superadmin_create_user_supports_exact_four_ncm_roles(self):
        self.client.force_authenticate(user=self.superadmin)
        for role in ('ncm_coordinator', 'scanner', 'cft_member', 'qa'):
            res = self.client.post(
                '/api/v1/auth/superadmin/users/',
                {
                    'username': f'new.{role}',
                    'employee_id': f'EMP-NEW-{role}',
                    'password': 'Password@123',
                    'ncm_role': role,
                },
                format='json',
            )
            self.assertEqual(res.status_code, 201, res.content)

        for legacy in ('qa_lead', 'line_operator', 'mfg_engineer', 'design_engineer', 'plant_manager'):
            res = self.client.post(
                '/api/v1/auth/superadmin/users/',
                {
                    'username': f'bad.{legacy}',
                    'employee_id': f'EMP-BAD-{legacy}',
                    'password': 'Password@123',
                    'ncm_role': legacy,
                },
                format='json',
            )
            self.assertEqual(res.status_code, 400)
            err = res.json()['error']
            self.assertIn('ncmRole', err.get('fields', {}) or {})

