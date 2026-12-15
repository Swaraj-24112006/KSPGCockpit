import json
import jwt
from django.conf import settings
from django.test import TestCase, Client
from django.contrib.auth.models import Group, User
from safety.models import (
    SafetyObservation,
    NearMissReport,
    AccidentReport,
    SafetyCommitteePolicy,
    SafetyCommitteeReview,
    SafetyAuditLog,
    SafetyNotification,
)


class SafetyDeskAPITests(TestCase):
    def setUp(self):
        self.client = Client()
        for name in ['Operator', 'Safety Coordinator', 'Doctor', 'Committee Reviewer', 'Manager BI Desk']:
            Group.objects.get_or_create(name=name)

        self.doctor_user = User.objects.create_user(username='doctor1', password='password123')
        self.doctor_user.groups.add(Group.objects.get(name='Doctor'))

        self.operator_user = User.objects.create_user(username='operator1', password='password123')
        self.operator_user.groups.add(Group.objects.get(name='Operator'))

    def _make_jwt(self, username: str, safety_role: str, is_superuser: bool = False) -> str:
        payload = {
            'user_id': 900,
            'username': username,
            'full_name': username.title(),
            'is_superuser': is_superuser,
            'safety_desk_role': safety_role,
        }
        token = jwt.encode(payload, settings.AUTH_JWT_SECRET_KEY, algorithm='HS256')
        return f"Bearer {token}"

    def test_health_check(self):
        response = self.client.get('/api/health')
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['status'], 'healthy')
        self.assertEqual(data['framework'], 'django')

    def test_observations_flow(self):
        payload = {
            "srNo": "101",
            "date": "05-Nov-26",
            "shift": "A",
            "raisedBy": "Ramesh K",
            "minifactory": "MF1",
            "line": "Line 1",
            "station": "Conveyor 3",
            "legend": "Unsafe condition",
            "beforeCondition": "Conveyor roller guard loose"
        }
        res = self.client.post(
            '/api/safety/observations',
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        obs_data = res.json()['data']
        obs_id = obs_data['id']
        self.assertEqual(obs_data['beforeCondition'], "Conveyor roller guard loose")

        res_list = self.client.get('/api/safety/observations')
        self.assertEqual(res_list.status_code, 200)
        self.assertTrue(any(o['id'] == obs_id for o in res_list.json()['data']))

        update_payload = {
            "category": "A",
            "ica": "Tightened bolt and scheduled reinforcement bracket",
            "status": "In-Progress",
            "coordinatorName": "Vikram Sen"
        }
        res_update = self.client.put(
            f'/api/safety/observations/{obs_id}',
            data=json.dumps(update_payload),
            content_type='application/json'
        )
        self.assertEqual(res_update.status_code, 200)
        updated = res_update.json()['data']
        self.assertEqual(updated['category'], "A")
        self.assertEqual(updated['status'], "In-Progress")

    def test_near_miss_flow(self):
        payload = {
            "srNo": "201",
            "incidentDate": "05-Nov-26",
            "incidentTime": "14:00",
            "incidentType": "PD",
            "deptPlant": "MF2",
            "incidentReportedBy": "Suresh",
            "exactLocation": "Bay 4 aisle",
            "briefDescription": "Pallet stack tipped slightly onto bollard",
            "correctiveActionRecommended": "Stack height limited to 3 pallets"
        }
        res = self.client.post(
            '/api/safety/nearmiss',
            data=json.dumps(payload),
            content_type='application/json'
        )
        self.assertEqual(res.status_code, 200)
        nm_data = res.json()['data']
        self.assertEqual(nm_data['exactLocation'], "Bay 4 aisle")

    def test_accident_report_flow(self):
        payload = {
            "recordNo": "CR/99",
            "division": "Pierburg",
            "accidentDate": "05-11-2026",
            "accidentRepDate": "05/11/2026",
            "department": "Assembly 2",
            "accidentTime": "11:30 AM",
            "nameOfInjured": "Deepak Verma",
            "ticketNo": "TS999",
            "divDepartment": "PIERBURG",
            "ageGender": "28/M",
            "agency": "Minor abrasion on palm",
            "exactSite": "Line 2 unloading chute",
            "bodyPartInjured": "RIGHT PALM",
            "natureOfInjury": "ABRASION",
            "treatmentGivenOHC": "FIRST AID ANTISEPTIC DRESSING",
            "medicalOfficerName": "Dr. ARJUN CHOUDHARY"
        }
        res = self.client.post(
            '/api/safety/accidents',
            data=json.dumps(payload),
            content_type='application/json',
            HTTP_X_PERSONA_ROLE='doctor'
        )
        self.assertEqual(res.status_code, 200)
        acc_data = res.json()['data']
        self.assertEqual(acc_data['recordNo'], "CR/99")
        self.assertEqual(acc_data['bodyPartInjured'], "RIGHT PALM")

    def test_safety_incidents_overview(self):
        res = self.client.get('/api/safetyincidents')
        self.assertEqual(res.status_code, 200)
        data = res.json()
        self.assertTrue(data['success'])
        self.assertIsInstance(data['data'], list)

    def test_jwt_prevents_role_spoofing(self):
        """A JWT-authenticated Initiator cannot escalate by sending X-Persona-Role: coordinator."""
        init_jwt = self._make_jwt('init_alice', 'initiator')
        res = self.client.get(
            '/api/safety/accidents',
            HTTP_AUTHORIZATION=init_jwt,
            HTTP_X_PERSONA_ROLE='coordinator',
        )
        self.assertEqual(res.status_code, 403)

    def test_role1_initiator_draft_submit_lock_and_privacy(self):
        alice_jwt = self._make_jwt('alice_init', 'initiator')
        bob_jwt = self._make_jwt('bob_init', 'initiator')
        coord_jwt = self._make_jwt('carl_coord', 'coordinator')

        # 1. Alice saves a private Draft
        res_draft = self.client.post(
            '/api/safety/observations',
            data=json.dumps({
                "srNo": "501",
                "beforeCondition": "Oil leak near lathe (draft)",
                "isDraft": True,
                "isRestricted": True,
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=alice_jwt,
        )
        self.assertEqual(res_draft.status_code, 200)
        obs_id = res_draft.json()['data']['id']
        self.assertEqual(res_draft.json()['data']['reviewStatus'], 'Draft')

        # Bob and Coordinator do NOT see Alice's unsubmitted Draft
        bob_list = self.client.get('/api/safety/observations', HTTP_AUTHORIZATION=bob_jwt).json()['data']
        coord_list = self.client.get('/api/safety/observations', HTTP_AUTHORIZATION=coord_jwt).json()['data']
        self.assertFalse(any(o['id'] == obs_id for o in bob_list))
        self.assertFalse(any(o['id'] == obs_id for o in coord_list))

        # 2. Initiator cannot set coordinator fields
        res_bad = self.client.put(
            f'/api/safety/observations/{obs_id}',
            data=json.dumps({"ica": "Unauthorized ICA"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=alice_jwt,
        )
        self.assertEqual(res_bad.status_code, 403)

        # 3. Alice edits & submits her Draft (marked restricted)
        res_submit = self.client.put(
            f'/api/safety/observations/{obs_id}',
            data=json.dumps({
                "beforeCondition": "Hydraulic oil leak near lathe #2",
                "submit": True,
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=alice_jwt,
        )
        self.assertEqual(res_submit.status_code, 200)
        self.assertEqual(res_submit.json()['data']['reviewStatus'], 'Pending Committee Review')

        # Coordinator now sees it; Bob STILL cannot see restricted observation
        coord_list2 = self.client.get('/api/safety/observations', HTTP_AUTHORIZATION=coord_jwt).json()['data']
        bob_list2 = self.client.get('/api/safety/observations', HTTP_AUTHORIZATION=bob_jwt).json()['data']
        self.assertTrue(any(o['id'] == obs_id for o in coord_list2))
        self.assertFalse(any(o['id'] == obs_id for o in bob_list2))

        # 4. After submission, Alice CANNOT edit without clarification/reopen
        res_locked = self.client.put(
            f'/api/safety/observations/{obs_id}',
            data=json.dumps({"beforeCondition": "Edited after submit"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=alice_jwt,
        )
        self.assertEqual(res_locked.status_code, 403)

    def test_role2_committee_queue_quorum_visibility_and_aggregation(self):
        alice_jwt = self._make_jwt('alice_init', 'initiator')
        rev1_jwt = self._make_jwt('rev_one', 'committee')
        rev2_jwt = self._make_jwt('rev_two', 'committee')
        coord_jwt = self._make_jwt('carl_coord', 'coordinator')

        # Set committee policy: quorum=2, majority, after_vote visibility
        pol_res = self.client.put(
            '/api/safety/committee-policy',
            data=json.dumps({
                "quorumCount": 2,
                "approvalRule": "majority",
                "decisionVisibility": "after_vote",
                "eligibleReviewers": [{"username": "rev_one"}, {"username": "rev_two"}],
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=coord_jwt,
        )
        self.assertEqual(pol_res.status_code, 200)

        # Initiator submits Near Miss
        nm_res = self.client.post(
            '/api/safety/nearmiss',
            data=json.dumps({
                "srNo": "601",
                "exactLocation": "Press Shop 1",
                "briefDescription": "Overhead crane hook swung close to walkway",
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=alice_jwt,
        )
        nm_id = nm_res.json()['data']['id']

        # Committee notifications created
        notifs = self.client.get('/api/safety/notifications', HTTP_AUTHORIZATION=rev1_jwt).json()['data']
        self.assertTrue(any(n['recordId'] == nm_id for n in notifs))

        # Reviewer cannot modify original Near Miss submission
        mod_res = self.client.put(
            f'/api/safety/nearmiss/{nm_id}',
            data=json.dumps({"briefDescription": "Tampered"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=rev1_jwt,
        )
        self.assertEqual(mod_res.status_code, 403)

        # Rev1 casts Approve
        v1 = self.client.post(
            '/api/safety/reviews',
            data=json.dumps({
                "recordType": "nearmiss",
                "recordId": nm_id,
                "decision": "Approve",
                "remarks": "Verified zone barricade needed.",
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=rev1_jwt,
        )
        self.assertEqual(v1.status_code, 200)
        self.assertEqual(v1.json()['data']['reviewStatus'], 'Pending Committee Review')

        # Before Rev2 votes, after_vote hides Rev1's decision from Rev2
        nm_for_rev2 = self.client.get('/api/safety/nearmiss', HTTP_AUTHORIZATION=rev2_jwt).json()['data']
        target = next(n for n in nm_for_rev2 if n['id'] == nm_id)
        self.assertFalse(target['committeeSummary']['canSeePeerDecisions'])
        self.assertEqual(len(target['committeeSummary']['reviews']), 0)
        self.assertEqual(target['committeeSummary']['totalVotes'], 1)

        # Coordinator cannot bypass closure before committee approval without overrideReason
        close_fail = self.client.post(
            f'/api/safety/nearmiss/{nm_id}/close',
            data=json.dumps({}),
            content_type='application/json',
            HTTP_AUTHORIZATION=coord_jwt,
        )
        self.assertEqual(close_fail.status_code, 400)

        # Rev2 votes Approve -> Quorum=2 majority met -> Approved!
        v2 = self.client.post(
            '/api/safety/reviews',
            data=json.dumps({
                "recordType": "nearmiss",
                "recordId": nm_id,
                "decision": "Approve",
                "remarks": "Concur with safety assessment.",
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=rev2_jwt,
        )
        self.assertEqual(v2.status_code, 200)
        self.assertEqual(v2.json()['data']['reviewStatus'], 'Approved')
        self.assertTrue(v2.json()['data']['summary']['canSeePeerDecisions'])
        self.assertEqual(len(v2.json()['data']['summary']['reviews']), 2)

        # Now Coordinator can close cleanly, and actions appear in audit logs
        close_ok = self.client.post(
            f'/api/safety/nearmiss/{nm_id}/close',
            data=json.dumps({"closingDate": "10-Dec-26"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=coord_jwt,
        )
        self.assertEqual(close_ok.status_code, 200)

        # Coordinator reopens for correction with mandatory reason
        reopen_ok = self.client.post(
            f'/api/safety/nearmiss/{nm_id}/reopen',
            data=json.dumps({"reason": "Need crane brake inspection certificate attached"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=coord_jwt,
        )
        self.assertEqual(reopen_ok.status_code, 200)
        self.assertEqual(reopen_ok.json()['data']['status'], 'In-Progress')

        logs = self.client.get(
            f'/api/safety/audit-logs?recordType=nearmiss&recordId={nm_id}',
            HTTP_AUTHORIZATION=coord_jwt,
        ).json()['data']
        actions = [l['action'] for l in logs]
        self.assertIn('RECORD_CLOSED', actions)
        self.assertIn('RECORD_REOPENED', actions)
        self.assertIn('COMMITTEE_DECISION_CAST', actions)

    def test_role4_medical_officer_and_field_redaction(self):
        med_jwt = self._make_jwt('dr_arjun', 'medical_officer')
        rev_jwt = self._make_jwt('rev_one', 'committee')
        coord_jwt = self._make_jwt('carl_coord', 'coordinator')

        # 1. Medical Officer creates Accident Report
        res_acc = self.client.post(
            '/api/safety/accidents',
            data=json.dumps({
                "recordNo": "CR/88",
                "nameOfInjured": "Vikash Patil",
                "resAddressInjured": "Plot 44 Sector 7 Chakan",
                "ageGender": "31/M",
                "bodyPartInjured": "LEFT INDEX FINGER",
                "natureOfInjury": "LACERATION",
                "treatmentGivenOHC": "SUTURING AND TETANUS TOXOID",
                "injuredSentHospital": "Aditya Birla Hospital",
                "mandaysLost": 2,
                "resumedDutyDate": "12-12-2026",
                "briefDescription": "Guard slipped during fixture change.",
            }),
            content_type='application/json',
            HTTP_AUTHORIZATION=med_jwt,
        )
        self.assertEqual(res_acc.status_code, 200)
        acc_id = res_acc.json()['data']['id']

        # 2. Medical Officer CANNOT close or enter coordinator investigation
        med_close = self.client.put(
            f'/api/safety/accidents/{acc_id}',
            data=json.dumps({"status": "Closed", "why1": "Operator rushed"}),
            content_type='application/json',
            HTTP_AUTHORIZATION=med_jwt,
        )
        self.assertEqual(med_close.status_code, 403)

        # 3. Reviewer sees ONLY safety-relevant medical fields, clinical/PII redacted
        rev_accs = self.client.get('/api/safety/accidents', HTTP_AUTHORIZATION=rev_jwt).json()['data']
        item_rev = next(a for a in rev_accs if a['id'] == acc_id)
        self.assertTrue(item_rev['medicalRedacted'])
        self.assertEqual(item_rev['bodyPartInjured'], 'LEFT INDEX FINGER')
        self.assertEqual(item_rev['natureOfInjury'], 'LACERATION')
        self.assertEqual(item_rev['mandaysLost'], 2)
        self.assertEqual(item_rev['resumedDutyDate'], '12-12-2026')
        self.assertNotIn('SUTURING', item_rev['treatmentGivenOHC'])
        self.assertNotIn('Chakan', item_rev['resAddressInjured'])
        self.assertNotIn('Vikash', item_rev['nameOfInjured'])

        # 4. Coordinator sees full clinical fields and requests medical clarification
        coord_accs = self.client.get('/api/safety/accidents', HTTP_AUTHORIZATION=coord_jwt).json()['data']
        item_coord = next(a for a in coord_accs if a['id'] == acc_id)
        self.assertFalse(item_coord['medicalRedacted'])
        self.assertEqual(item_coord['treatmentGivenOHC'], 'SUTURING AND TETANUS TOXOID')

        clar_req = self.client.post(
            f'/api/safety/accident/{acc_id}/clarification',
            data=json.dumps({"action": "request", "note": "Confirm fitness-for-duty restrictions upon return."}),
            content_type='application/json',
            HTTP_AUTHORIZATION=coord_jwt,
        )
        self.assertEqual(clar_req.status_code, 200)

        clar_resp = self.client.post(
            f'/api/safety/accident/{acc_id}/clarification',
            data=json.dumps({"action": "respond", "response": "Fit for light assembly only for 7 days."}),
            content_type='application/json',
            HTTP_AUTHORIZATION=med_jwt,
        )
        self.assertEqual(clar_resp.status_code, 200)
        self.assertEqual(clar_resp.json()['data']['reviewStatus'], 'Pending Committee Review')
