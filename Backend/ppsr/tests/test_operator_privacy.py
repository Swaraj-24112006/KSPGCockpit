"""
Automated Security & Privacy Tests for Operator Submitted Forms & Drafts in PPSR
================================================================================
Validates:
1. Draft creation binds authenticated user to `created_by` and ignores spoofed owner fields.
2. Operators only see their own drafts via `/drafts/`.
3. Cross-operator draft access (GET, PATCH, PUT, DELETE, sheet, photo) returns 403 Forbidden.
4. Committee/Coordinators cannot access another operator's private Drafts.
5. Submitting a draft assigns formal PPSR number + opening_date, moves it out of `/drafts/`,
   and exposes it in `/my-submitted/` for the owner.
6. Operators cannot access other operators' submitted `Open` or `In-Progress` reports via
   list API, detail URL, sheet, or cache poisoning, nor modify submitted reports or self-close.
7. Committee/Coordinator workflows remain functional and Closed reports become visible in main list.
"""

import io
from PIL import Image
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from accounts.models import CustomUser, Role, UserModuleRole
from core.redis_client import create_session
from ppsr.models import PpsrReport


class PpsrOperatorPrivacyTestCase(TestCase):
    def setUp(self):
        cache.clear()
        self.initiator_role, _ = Role.objects.get_or_create(name='initiator')
        self.committee_role, _ = Role.objects.get_or_create(name='committee')
        self.coordinator_role, _ = Role.objects.get_or_create(name='coordinator')

        self.operator_a = CustomUser.objects.create_user(
            username='op_alpha',
            email='alpha@example.com',
            password='Password@123',
            role=self.initiator_role,
            first_name='Alpha',
            last_name='Operator',
            employee_id='EMP-PRIV-A',
        )
        UserModuleRole.objects.create(
            user=self.operator_a,
            module_code='ppsr',
            role_name='initiator',
            mini_factory='MF1',
        )

        self.operator_b = CustomUser.objects.create_user(
            username='op_beta',
            email='beta@example.com',
            password='Password@123',
            role=self.initiator_role,
            first_name='Beta',
            last_name='Operator',
            employee_id='EMP-PRIV-B',
        )
        UserModuleRole.objects.create(
            user=self.operator_b,
            module_code='ppsr',
            role_name='initiator',
            mini_factory='MF1',
        )

        self.committee_user = CustomUser.objects.create_user(
            username='priv_committee',
            email='priv_comm@example.com',
            password='Password@123',
            role=self.committee_role,
            first_name='Quality',
            last_name='Reviewer',
            employee_id='EMP-PRIV-C',
        )
        UserModuleRole.objects.create(
            user=self.committee_user,
            module_code='ppsr',
            role_name='committee',
            mini_factory='MF1',
        )

        self.coordinator_user = CustomUser.objects.create_user(
            username='priv_coordinator',
            email='priv_coord@example.com',
            password='Password@123',
            role=self.coordinator_role,
            first_name='Module',
            last_name='Coordinator',
            employee_id='EMP-PRIV-D',
        )
        UserModuleRole.objects.create(
            user=self.coordinator_user,
            module_code='ppsr',
            role_name='coordinator',
            mini_factory='ALL',
        )

    def _auth_client(self, user):
        client = APIClient()
        session_key = create_session(user.id, user.username)
        client.cookies['kspg_sid'] = session_key
        client.credentials(HTTP_AUTHORIZATION=f'Bearer {session_key}')
        client.force_authenticate(user=user)
        return client

    def test_draft_ownership_isolation_and_spoof_protection(self):
        client_a = self._auth_client(self.operator_a)
        client_b = self._auth_client(self.operator_b)
        committee_client = self._auth_client(self.committee_user)
        anon_client = APIClient()

        # Operator A creates a draft and attempts to spoof createdBy -> B's ID
        create_res = client_a.post('/api/v1/ppsr/reports/', {
            'title': 'Alpha Private Draft',
            'problemStatement': 'Drafting leak analysis before submission',
            'status': 'Draft',
            'lastSavedStep': 2,
            'createdBy': self.operator_b.id,
            'created_by': self.operator_b.id,
        }, format='json')
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        draft_id = create_res.data['id']

        draft_obj = PpsrReport.objects.get(id=draft_id)
        self.assertEqual(draft_obj.created_by_id, self.operator_a.id)
        self.assertEqual(create_res.data['createdBy'], self.operator_a.id)

        # Operator A sees only their own draft
        a_drafts = client_a.get('/api/v1/ppsr/reports/drafts/')
        self.assertEqual(a_drafts.status_code, status.HTTP_200_OK)
        self.assertEqual([d['id'] for d in a_drafts.data], [str(draft_id)])

        # Operator B, Committee, and anonymous client must NOT see Alpha's draft
        b_drafts = client_b.get('/api/v1/ppsr/reports/drafts/')
        self.assertEqual(b_drafts.status_code, status.HTTP_200_OK)
        self.assertEqual(b_drafts.data, [])

        comm_drafts = committee_client.get('/api/v1/ppsr/reports/drafts/')
        self.assertEqual(comm_drafts.status_code, status.HTTP_200_OK)
        self.assertEqual(comm_drafts.data, [])

        # Protected /api/v1/ rejects unauthenticated client at middleware (401);
        # direct /api/ppsr/ must also exclude owned drafts and block access by ID
        anon_v1_drafts = anon_client.get('/api/v1/ppsr/reports/drafts/')
        self.assertEqual(anon_v1_drafts.status_code, status.HTTP_401_UNAUTHORIZED)

        anon_drafts = anon_client.get('/api/ppsr/reports/drafts/')
        self.assertIn(anon_drafts.status_code, (status.HTTP_200_OK, status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN))
        if anon_drafts.status_code == status.HTTP_200_OK:
            self.assertNotIn(str(draft_id), [d['id'] for d in anon_drafts.data])
        self.assertIn(
            anon_client.get(f'/api/ppsr/reports/{draft_id}/').status_code,
            (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN),
        )

        # Direct ID / URL manipulation attempts by Operator B -> 403 Forbidden
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/sheet/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            client_b.patch(f'/api/v1/ppsr/reports/{draft_id}/', {'title': 'Hacked'}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(
            client_b.put(f'/api/v1/ppsr/reports/{draft_id}/', {'title': 'Hacked'}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )
        self.assertEqual(client_b.delete(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)

        buf = io.BytesIO()
        Image.new('RGB', (10, 10), color='red').save(buf, format='JPEG')
        buf.seek(0)
        photo_file = SimpleUploadedFile('test.jpg', buf.read(), content_type='image/jpeg')
        self.assertEqual(
            client_b.post(f'/api/v1/ppsr/reports/{draft_id}/photo/', {'file': photo_file}, format='multipart').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Committee also cannot access or adjudicate an operator's unsubmitted draft
        self.assertEqual(committee_client.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(
            committee_client.patch(f'/api/v1/ppsr/reports/{draft_id}/decision/', {'committee_decision': 'Approved'}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )

    def test_submitted_forms_lifecycle_and_dashboard_closed_visibility(self):
        client_a = self._auth_client(self.operator_a)
        client_b = self._auth_client(self.operator_b)
        committee_client = self._auth_client(self.committee_user)
        coord_client = self._auth_client(self.coordinator_user)

        # 1. Operator A saves a draft and continues editing it
        d_res = client_a.post('/api/v1/ppsr/reports/', {
            'title': 'Alpha Draft Report',
            'problemStatement': 'Initial vibration issue',
            'status': 'Draft',
            'lastSavedStep': 1,
        }, format='json')
        self.assertEqual(d_res.status_code, status.HTTP_201_CREATED)
        draft_id = d_res.data['id']

        patch_draft = client_a.patch(f'/api/v1/ppsr/reports/{draft_id}/', {
            'problemStatement': 'Updated vibration issue with facts',
            'leadOwner': 'Alpha Operator',
            'lastSavedStep': 4,
        }, format='json')
        self.assertEqual(patch_draft.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_draft.data['status'], 'Draft')

        # 2. Operator A submits the draft (even if status spoofed as Closed, backend enforces Open / In Review)
        sub_a = client_a.patch(f'/api/v1/ppsr/reports/{draft_id}/', {
            'status': 'Closed',
            'committeeDecision': 'Approved',
            'title': 'Alpha Submitted PPSR',
            'problemStatement': 'Complete confirmed problem statement',
            'leadOwner': 'Alpha Operator',
            'plant': 'Pune Assembly',
        }, format='json')
        self.assertEqual(sub_a.status_code, status.HTTP_200_OK)
        self.assertEqual(sub_a.data['status'], 'Open')
        self.assertEqual(sub_a.data['committeeDecision'], 'In Review')
        self.assertIsNone(sub_a.data['closingDate'])
        self.assertFalse(sub_a.data['ppsrNo'].startswith('DRAFT-'))

        # Draft must disappear from Operator A's drafts
        a_drafts = client_a.get('/api/v1/ppsr/reports/drafts/')
        self.assertEqual(a_drafts.data, [])

        # 3. Operator B directly submits their own Open report
        sub_b = client_b.post('/api/v1/ppsr/reports/', {
            'title': 'Beta Submitted PPSR',
            'problemStatement': 'Torque fault at station 2',
            'leadOwner': 'Beta Operator',
            'plant': 'Pune Welding',
            'status': 'Open',
        }, format='json')
        self.assertEqual(sub_b.status_code, status.HTTP_201_CREATED)
        report_b_id = sub_b.data['id']

        # 4. /my-submitted/ shows ONLY each operator's own submitted forms
        my_a = client_a.get('/api/v1/ppsr/reports/my-submitted/')
        self.assertEqual(my_a.status_code, status.HTTP_200_OK)
        my_a_results = my_a.data.get('results', my_a.data)
        self.assertEqual([r['id'] for r in my_a_results], [str(draft_id)])

        my_b = client_b.get('/api/v1/ppsr/reports/my-submitted/')
        self.assertEqual(my_b.status_code, status.HTTP_200_OK)
        my_b_results = my_b.data.get('results', my_b.data)
        self.assertEqual([r['id'] for r in my_b_results], [str(report_b_id)])

        # 5. Operator B cannot access Alpha's Open report by direct URL or /sheet/
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/sheet/').status_code, status.HTTP_403_FORBIDDEN)

        # Operator A cannot edit their already-submitted report (or self-approve)
        self.assertEqual(
            client_a.patch(f'/api/v1/ppsr/reports/{draft_id}/', {'status': 'Closed'}, format='json').status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # 6. Cache poisoning prevention check: Coordinator warms list cache first -> sees BOTH Open reports;
        # Operator B calls list -> must NOT receive Alpha's Open report!
        coord_list = coord_client.get('/api/v1/ppsr/reports/?all=true')
        self.assertEqual(coord_list.status_code, status.HTTP_200_OK)
        coord_ids = {r['id'] for r in coord_list.data}
        self.assertIn(str(draft_id), coord_ids)
        self.assertIn(str(report_b_id), coord_ids)

        b_list = client_b.get('/api/v1/ppsr/reports/?all=true')
        self.assertEqual(b_list.status_code, status.HTTP_200_OK)
        b_ids = {r['id'] for r in b_list.data}
        self.assertIn(str(report_b_id), b_ids)
        self.assertNotIn(str(draft_id), b_ids)

        # Repeat list call (now cached for Operator B) must remain isolated
        b_list_cached = client_b.get('/api/v1/ppsr/reports/?all=true')
        self.assertNotIn(str(draft_id), {r['id'] for r in b_list_cached.data})

        # 7. Committee moves Alpha's report to In-Progress (Re-work Needed) -> still invisible to Operator B,
        # but status progression immediately reflects in Alpha's /my-submitted/
        rework_res = committee_client.patch(f'/api/v1/ppsr/reports/{draft_id}/decision/', {
            'committee_decision': 'Re-work Needed',
            'steering_committee_sign': 'Quality Reviewer',
        }, format='json')
        self.assertEqual(rework_res.status_code, status.HTTP_200_OK)
        self.assertEqual(rework_res.data['status'], 'In-Progress')

        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(str(draft_id), {r['id'] for r in client_b.get('/api/v1/ppsr/reports/?all=true').data})

        my_a_rework = client_a.get('/api/v1/ppsr/reports/my-submitted/')
        my_a_rework_rows = my_a_rework.data.get('results', my_a_rework.data)
        self.assertEqual(my_a_rework_rows[0]['status'], 'In-Progress')
        self.assertEqual(my_a_rework_rows[0]['committeeDecision'], 'Re-work Needed')

        # 8. Committee approves Alpha's report -> moves to In-Progress (awaiting Coordinator manual closure), still hidden from Beta
        approve_res = committee_client.patch(f'/api/v1/ppsr/reports/{draft_id}/decision/', {
            'committee_decision': 'Approved',
            'steering_committee_sign': 'Quality Reviewer',
        }, format='json')
        self.assertEqual(approve_res.status_code, status.HTTP_200_OK)
        self.assertEqual(approve_res.data['status'], 'In-Progress')
        self.assertEqual(approve_res.data['committeeDecision'], 'Approved')
        self.assertIsNone(approve_res.data['closingDate'])

        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn(str(draft_id), {r['id'] for r in client_b.get('/api/v1/ppsr/reports/?all=true').data})

        # Committee cannot perform Coordinator Final Closure directly
        self.assertEqual(
            committee_client.patch(
                f'/api/v1/ppsr/reports/{draft_id}/close/',
                {'closing_date': '2026-12-10'},
                format='json',
            ).status_code,
            status.HTTP_403_FORBIDDEN,
        )

        # Coordinator manually enters closing date -> Closed in /my-submitted/ AND visible to Beta
        close_res = coord_client.patch(f'/api/v1/ppsr/reports/{draft_id}/close/', {
            'closing_date': '2026-12-10',
            'remarks': 'Verified closing date entered by Coordinator',
        }, format='json')
        self.assertEqual(close_res.status_code, status.HTTP_200_OK)
        self.assertEqual(close_res.data['status'], 'Closed')
        self.assertEqual(close_res.data['closingDate'], '2026-12-10')

        my_a_closed = client_a.get('/api/v1/ppsr/reports/my-submitted/')
        my_a_closed_rows = my_a_closed.data.get('results', my_a_closed.data)
        self.assertEqual(my_a_closed_rows[0]['status'], 'Closed')

        # Beta can now view Alpha's Closed report in dashboard list and sheet inspect
        b_list_after_close = client_b.get('/api/v1/ppsr/reports/?all=true')
        self.assertIn(str(draft_id), {r['id'] for r in b_list_after_close.data})
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/').status_code, status.HTTP_200_OK)
        self.assertEqual(client_b.get(f'/api/v1/ppsr/reports/{draft_id}/sheet/').status_code, status.HTTP_200_OK)
