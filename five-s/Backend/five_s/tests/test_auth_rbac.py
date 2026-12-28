from datetime import datetime, timedelta, timezone

import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import call_command
from rest_framework.test import APITestCase

User = get_user_model()


def make_jwt(
    *,
    user_id=9001,
    username='hand_signed_user',
    role='coordinator',
    mfs=None,
    shifts=None,
    token_type='access',
    secret=None,
    expired=False,
):
    now = datetime.now(timezone.utc)
    exp = now - timedelta(minutes=5) if expired else now + timedelta(hours=1)
    payload = {
        'user_id': user_id,
        'username': username,
        'display_name': username,
        'token_type': token_type,
        'five_s_role': role,
        'five_s_mfs': ['ALL'] if mfs is None else mfs,
        'five_s_shifts': ['ALL'] if shifts is None else shifts,
        'iat': int(now.timestamp()),
        'exp': int(exp.timestamp()),
    }
    return jwt.encode(payload, secret or settings.JWT_SIGNING_KEY, algorithm='HS256')


class StatelessAuthAndRbacTests(APITestCase):
    def test_missing_or_invalid_or_refresh_token_returns_401(self):
        self.assertEqual(self.client.get('/api/v1/five-s/me/').status_code, 401)

        bad_token = make_jwt(secret='wrong-signing-key-value-32-bytes!')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {bad_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/me/').status_code, 401)

        expired_token = make_jwt(expired=True)
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {expired_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/me/').status_code, 401)

        refresh_token = make_jwt(token_type='refresh')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {refresh_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/me/').status_code, 401)

    def test_hand_signed_token_works_without_any_db_user_row(self):
        self.assertFalse(User.objects.filter(username='ghost_cockpit_user').exists())
        token = make_jwt(
            user_id=987654,
            username='ghost_cockpit_user',
            role='auditor',
            mfs=['MF1', 'MACH'],
            shifts=['A'],
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {token}')
        res = self.client.get('/api/v1/five-s/me/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['user_id'], 987654)
        self.assertEqual(res.json()['username'], 'ghost_cockpit_user')
        self.assertEqual(res.json()['five_s_mfs'], ['MF1', 'M/C'])

    def test_role_factory_and_shift_scope_return_403(self):
        call_command('seed_five_s')

        # Empty/invalid role -> 403
        no_role_token = make_jwt(role='')
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {no_role_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/me/').status_code, 403)

        # Non-coordinator cannot mutate assignments -> 403
        auditor_token = make_jwt(role='auditor', mfs=['MF1'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        self.assertEqual(
            self.client.post(
                '/api/v1/five-s/assignments/',
                {'zone': 'MF1', 'shift': 'A', 'role': 'team_leader', 'username': 'x'},
                format='json',
            ).status_code,
            403,
        )

        # Factory scope checks (including MACH -> M/C mapping)
        self.assertEqual(self.client.get('/api/v1/five-s/zones/MF1/').status_code, 200)
        self.assertEqual(self.client.get('/api/v1/five-s/zones/MF2/').status_code, 403)
        self.assertEqual(self.client.get('/api/v1/five-s/zones/M/C/').status_code, 403)

        mach_token = make_jwt(role='auditor', mfs=['MACH'], shifts=['A'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {mach_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/zones/M/C/').status_code, 200)

        # Shift scope check on scoped endpoint
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {auditor_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/people/resolve/?zone=MF1&shift=B').status_code, 403)

        # ALL grants full scope
        coord_token = make_jwt(role='coordinator', mfs=['ALL'], shifts=['ALL'])
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {coord_token}')
        self.assertEqual(self.client.get('/api/v1/five-s/zones/M/C/').status_code, 200)

    def test_superadmin_token_defaults_to_coordinator(self):
        now = datetime.now(timezone.utc)
        sa_token = jwt.encode(
            {
                'user_id': 1,
                'username': 'superadmin_user',
                'token_type': 'access',
                'role': 'superadmin',
                'role_category': 'superadmin',
                'is_superadmin': True,
                'five_s_role': '',
                'five_s_mfs': [],
                'five_s_shifts': [],
                'iat': int(now.timestamp()),
                'exp': int((now + timedelta(hours=1)).timestamp()),
            },
            settings.JWT_SIGNING_KEY,
            algorithm='HS256',
        )
        self.client.credentials(HTTP_AUTHORIZATION=f'Bearer {sa_token}')
        res = self.client.get('/api/v1/five-s/me/')
        self.assertEqual(res.status_code, 200)
        self.assertEqual(res.json()['five_s_role'], 'coordinator')
        self.assertEqual(res.json()['five_s_mfs'], ['ALL'])
        self.assertEqual(res.json()['five_s_shifts'], ['ALL'])
