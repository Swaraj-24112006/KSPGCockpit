import pytest
from django.core.files.storage import FileSystemStorage
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command

from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.ncr.models import NcmItem, NcmStatus
from apps.ncr.tests.test_step6_quality_signoff import VALID_PNG_DATA_URL


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


@pytest.fixture
def temp_storage(tmp_path, monkeypatch):
    fs = FileSystemStorage(location=str(tmp_path), base_url="https://minio.local/presigned/")
    monkeypatch.setattr("apps.ncr.services.default_storage", fs)
    monkeypatch.setattr("apps.reports.services.default_storage", fs)
    return fs


@pytest.mark.django_db
def test_end_to_end_four_roles_rbac_boundaries_and_qa_decisions(
    api_client, jwt_factory, temp_storage
):
    """Comprehensive verification of the exact 4 NCM roles, case scoping, CFT workflow, QA 4 decisions, and gate interlock."""
    call_command("seed_masterdata")
    assert set(NcmRole.values) == {"ncm_coordinator", "scanner", "cft_member", "qa"}

    _assign(10, "scan.one", NcmRole.SCANNER)
    _assign(11, "coord.one", NcmRole.NCM_COORDINATOR)
    _assign(12, "cft.assigned", NcmRole.CFT_MEMBER)
    _assign(13, "cft.other", NcmRole.CFT_MEMBER)
    _assign(14, "qa.one", NcmRole.QA)

    scan_tok = jwt_factory(user_id=10, username="scan.one", plant_id="plant-1")
    coord_tok = jwt_factory(user_id=11, username="coord.one", plant_id="plant-1")
    cft1_tok = jwt_factory(user_id=12, username="cft.assigned", plant_id="plant-1")
    cft2_tok = jwt_factory(user_id=13, username="cft.other", plant_id="plant-1")
    qa_tok = jwt_factory(user_id=14, username="qa.one", plant_id="plant-1")

    # Configure QA PIN; Coordinator/Scanner/CFT cannot configure QA signoff PIN
    for tok in (scan_tok, coord_tok, cft1_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert api_client.post("/api/v1/ncm/pin/", {"new_pin": "1234"}, format="json").status_code == 403
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert api_client.post("/api/v1/ncm/pin/", {"new_pin": "4321"}, format="json").status_code == 201

    # 1. Non-scanner roles CANNOT perform inward scan
    for tok in (coord_tok, cft1_tok, qa_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                "/api/v1/ncm/items/inward-scan/",
                {"serial_number": "SN-4R-BLOCKED", "part_number": "PA-8840-E", "severity": "Major"},
                format="json",
            ).status_code
            == 403
        )

    # Scanner inward-scans Case A and Case B
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r_a = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {"serial_number": "SN-4R-A", "part_number": "PA-8840-E", "severity": "Major"},
        format="json",
    )
    assert r_a.status_code == 201
    ncr_a = r_a.json()["ncr_number"]

    r_b = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {"serial_number": "SN-4R-B", "part_number": "PA-8840-E", "severity": "Minor"},
        format="json",
    )
    assert r_b.status_code == 201
    ncr_b = r_b.json()["ncr_number"]

    # Outward scan blocked before QA approval
    assert (
        api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_a}, format="json").status_code
        == 403
    )

    # QA cannot view unsubmitted inward cases
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert api_client.get("/api/v1/ncm/items/").json()["count"] == 0
    assert api_client.get(f"/api/v1/ncm/items/{ncr_a}/").status_code == 403

    # 2. Coordinator lists assignable CFT directory and assigns cft.assigned ONLY to Case A
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    cft_dir = api_client.get("/api/v1/ncm/cft-directory/")
    assert cft_dir.status_code == 200
    assert {row["user_id"] for row in cft_dir.json()["results"]} == {12, 13}

    # Coordinator cannot assign a Scanner as CFT member -> 400
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_a}/cft-assignments/",
            {"members": [{"user_id": 10, "username": "scan.one"}]},
            format="json",
        ).status_code
        == 400
    )

    r_assign = api_client.put(
        f"/api/v1/ncm/items/{ncr_a}/cft-assignments/",
        {"version": 1, "members": [{"user_id": 12, "username": "cft.assigned"}]},
        format="json",
    )
    assert r_assign.status_code == 200
    assert r_assign.json()["status"] == NcmStatus.CFT_IN_REVIEW

    # Case visibility isolation for CFT Members:
    # cft.assigned sees ONLY ncr_a; cft.other sees 0 cases and gets 403 on ncr_a
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    cft1_list = api_client.get("/api/v1/ncm/items/").json()["results"]
    assert [i["ncr_number"] for i in cft1_list] == [ncr_a]
    assert api_client.get(f"/api/v1/ncm/items/{ncr_b}/").status_code == 403

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft2_tok}")
    assert api_client.get("/api/v1/ncm/items/").json()["count"] == 0
    assert api_client.get(f"/api/v1/ncm/items/{ncr_a}/").status_code == 403

    # Non-assigned roles (Coordinator, QA, Scanner, Unassigned CFT) CANNOT perform CFT actions/meeting/evidence
    for tok in (coord_tok, qa_tok, scan_tok, cft2_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr_a}/cft-meeting/",
                {"observations": "Unauthorized note"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_a}/cft-actions/",
                {"title": "Unauthorized action"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_a}/submit-to-qa/",
                {"type": "rework", "target_destination": "Bay R-01"},
                format="json",
            ).status_code
            == 403
        )

    # 3. Assigned CFT Member conducts CFT meeting, manages actions, attaches evidence, submits to QA
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    r_meet = api_client.put(
        f"/api/v1/ncm/items/{ncr_a}/cft-meeting/",
        {
            "version": 2,
            "attendees": "cft.assigned, Manufacturing QA liaison",
            "observations": "Pin hole weld porosity on bracket edge",
            "root_cause": "Shielding gas flow drop",
            "recommendation": "rework",
            "meeting_notes": "Fixture rework verified",
        },
        format="json",
    )
    assert r_meet.status_code == 200
    assert r_meet.json()["cft_meeting"]["observations"] == "Pin hole weld porosity on bracket edge"

    r_act = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/cft-actions/",
        {"title": "Recalibrate Argon Regulator", "owner_name": "cft.assigned"},
        format="json",
    )
    assert r_act.status_code == 201
    action_id = r_act.json()["cft_action_items"][0]["id"]

    # Update action status -> completed
    r_act_upd = api_client.patch(
        f"/api/v1/ncm/items/{ncr_a}/cft-actions/{action_id}/",
        {"status": "completed", "completion_notes": "Regulator replaced and leak tested"},
        format="json",
    )
    assert r_act_upd.status_code == 200
    assert r_act_upd.json()["cft_action_items"][0]["status"] == "completed"

    # Attach evidence file
    ev_file = SimpleUploadedFile("weld_check.txt", b"NDT UT PASS log", content_type="text/plain")
    r_ev = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/cft-evidence/",
        {"title": "UT Inspection Log", "notes": "Clean baseline", "file": ev_file},
        format="multipart",
    )
    assert r_ev.status_code == 201
    assert len(r_ev.json()["cft_evidence"]) == 1
    assert r_ev.json()["cft_evidence"][0]["file_url"].startswith("https://minio.local/presigned/evidence/")

    # QA cannot modify CFT action items even once submitted or before
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.patch(
            f"/api/v1/ncm/items/{ncr_a}/cft-actions/{action_id}/",
            {"status": "open"},
            format="json",
        ).status_code
        == 403
    )

    # Assigned CFT submits outcome to QA
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    r_sub = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/submit-to-qa/",
        {
            "type": "rework",
            "target_destination": "Rework Buffer · R-01 (Machining Bay)",
            "routing_instructions": "Skim weld + dye penetrant",
        },
        format="json",
    )
    assert r_sub.status_code == 200
    assert r_sub.json()["status"] == NcmStatus.PENDING_QA_SIGNOFF

    # 4. Coordinator CANNOT bypass QA approval
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_a}/signoff/",
            {"decision": "approve", "pin": "4321", "comments": "Bypass", "signature": VALID_PNG_DATA_URL},
            format="json",
        ).status_code
        == 403
    )

    # QA reviews and tests Hold -> Return to CFT -> Resubmit -> Approve
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    # QA cannot modify CFT action item during review
    assert (
        api_client.delete(f"/api/v1/ncm/items/{ncr_a}/cft-actions/{action_id}/").status_code == 403
    )

    # Hold (remarks required)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_a}/signoff/",
            {"decision": "hold", "comments": "", "pin": "4321"},
            format="json",
        ).status_code
        == 400
    )
    r_hold = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/signoff/",
        {"decision": "hold", "comments": "Holding pending dye batch certificate", "pin": "4321"},
        format="json",
    )
    assert r_hold.status_code == 200
    assert r_hold.json()["status"] == NcmStatus.QA_HOLD

    # Exit gate blocked while in qa_hold
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    assert api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_a}, format="json").status_code == 403

    # Return to CFT
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    r_ret = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/signoff/",
        {"decision": "return_to_cft", "comments": "Attach torque verification sheet", "pin": "4321"},
        format="json",
    )
    assert r_ret.status_code == 200
    assert r_ret.json()["status"] == NcmStatus.CFT_IN_REVIEW

    # Exit gate STILL blocked after return_to_cft
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    assert api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_a}, format="json").status_code == 403

    # CFT resubmits -> pending_qa_signoff
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_a}/submit-to-qa/",
            {"type": "rework", "target_destination": "Rework Buffer · R-01 (Machining Bay)"},
            format="json",
        ).status_code
        == 200
    )

    # QA final decision: Approve -> qa_approved
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    r_app = api_client.post(
        f"/api/v1/ncm/items/{ncr_a}/signoff/",
        {
            "decision": "approve",
            "comments": "All CFT actions verified",
            "pin": "4321",
            "signature": VALID_PNG_DATA_URL,
        },
        format="json",
    )
    assert r_app.status_code == 200
    assert r_app.json()["status"] == NcmStatus.QA_APPROVED
    assert len(r_app.json()["quality_sign_off"]["decision_history"]) == 3

    # 5. Outward scan by Scanner now succeeds ONLY after QA approval
    # Non-scanner roles blocked on outward scan
    for tok in (coord_tok, cft1_tok, qa_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_a}, format="json").status_code
            == 403
        )

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r_exit = api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_a}, format="json")
    assert r_exit.status_code == 200
    assert r_exit.json()["item"]["status"] == NcmStatus.CLEARED_AND_ISSUED
    # Scanner response redacts confidential CFT deliberations
    assert r_exit.json()["item"]["cft_action_items"] == []
    assert r_exit.json()["item"]["cft_meeting"] is None

    # Test QA Reject also permanently blocks Outward Scan
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_b}/cft-assignments/",
            {"members": [{"user_id": 12, "username": "cft.assigned"}]},
            format="json",
        ).status_code
        == 200
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_b}/submit-to-qa/",
            {"type": "scrap", "target_destination": "Scrap Cage"},
            format="json",
        ).status_code
        == 200
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    r_rej = api_client.post(
        f"/api/v1/ncm/items/{ncr_b}/signoff/",
        {"decision": "reject", "comments": "Non-recoverable casting crack", "pin": "4321"},
        format="json",
    )
    assert r_rej.status_code == 200
    assert r_rej.json()["status"] == NcmStatus.QA_REJECTED

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    assert api_client.post("/api/v1/ncm/gate/exit-scan/", {"identifier": ncr_b}, format="json").status_code == 403

    # Reports strictly Coordinator-only
    for tok in (scan_tok, cft1_tok, qa_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert api_client.get(f"/api/v1/ncm/items/{ncr_a}/report.pdf").status_code == 403
        assert api_client.get("/api/v1/ncm/export/audit.csv").status_code == 403
        assert api_client.get("/api/v1/ncm/analytics/summary/").status_code == 403
        assert api_client.get("/api/v1/ncm/audit-logs/").status_code == 403

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert api_client.get(f"/api/v1/ncm/items/{ncr_a}/report.pdf").status_code == 200
    assert api_client.get("/api/v1/ncm/analytics/summary/").status_code == 200
    assert api_client.get("/api/v1/ncm/audit-logs/").status_code == 200

    # Verify key audit actions exist
    for expected_action in (
        "INWARD_SCAN",
        "CFT_ASSIGNED",
        "CFT_MEETING_RECORDED",
        "CFT_ACTION_CREATED",
        "CFT_ACTION_UPDATED",
        "CFT_EVIDENCE_UPLOADED",
        "CFT_SUBMITTED_TO_QA",
        "QA_HOLD",
        "QA_RETURNED_TO_CFT",
        "QA_APPROVED",
        "QA_REJECTED",
        "GATE_EXIT_DENIED",
        "GATE_EXIT_ALLOWED",
    ):
        assert AuditLog.objects.filter(action=expected_action).exists(), f"Missing {expected_action}"
