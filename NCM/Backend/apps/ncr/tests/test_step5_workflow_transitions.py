import pytest
from django.core.management import call_command

from apps.alerts.models import NcmNotification
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.ncr.models import NcmItem, NcmStatus


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


def _create_inward_item(api_client, jwt_factory, serial="SN-WF-001"):
    tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
    resp = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": serial,
            "part_number": "PA-8840-E",
            "defect_category": "Dimensional Variance",
            "severity": "Major",
        },
        format="json",
    )
    assert resp.status_code == 201
    return resp.json()


@pytest.mark.django_db
def test_valid_workflow_transitions_audit_and_notifications(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(13, "cft.david", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    item = _create_inward_item(api_client, jwt_factory)
    ncr_number = item["ncr_number"]
    assert item["status"] == NcmStatus.INWARD_LOGGED
    assert item["version"] == 1

    # 1. NCM Coordinator assigns CFT members (inward_logged -> cft_in_review, version=2)
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    resp_assign = api_client.put(
        f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
        {
            "version": 1,
            "members": [
                {"user_id": 12, "username": "cft.elena"},
                {"user_id": 13, "username": "cft.david"},
            ],
        },
        format="json",
    )
    assert resp_assign.status_code == 200
    assert resp_assign.json()["status"] == NcmStatus.CFT_IN_REVIEW
    assert resp_assign.json()["version"] == 2
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="CFT_ASSIGNED"
    ).exists()

    # 2. Assigned CFT Member records inspection/findings (cft_in_review, version=3)
    cft1_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft1_tok}")
    resp_insp = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/inspection/",
        {
            "version": 2,
            "visual_defect_confirmed": True,
            "measured_variance": "+0.45mm flange warpage",
            "containment_action": "Isolated batch on rack A-01",
            "notes": "Requires ultrasonic check",
            "defect_category": "Surface Defect & Porosity",
            "severity": "Critical",
        },
        format="json",
    )
    assert resp_insp.status_code == 200
    insp_data = resp_insp.json()
    assert insp_data["status"] == NcmStatus.CFT_IN_REVIEW
    assert insp_data["version"] == 3
    assert insp_data["urgent_escalated"] is True
    assert insp_data["inspection"]["measured_variance"] == "+0.45mm flange warpage"
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="RECORD_INSPECTION"
    ).exists()

    # 3. Second assigned CFT Member records meeting notes & observations (version=4)
    cft2_tok = jwt_factory(user_id=13, username="cft.david", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft2_tok}")
    resp_cft1 = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
        {
            "version": 3,
            "message": "Recommend laser rework and re-test.",
            "proposed_disposition": "rework",
        },
        format="json",
    )
    assert resp_cft1.status_code == 201
    assert resp_cft1.json()["status"] == NcmStatus.CFT_IN_REVIEW
    assert resp_cft1.json()["version"] == 4
    assert len(resp_cft1.json()["cft_messages"]) == 1
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="CFT_MESSAGE"
    ).exists()

    # 4. Assigned CFT Member submits outcome & disposition to QA (cft_in_review -> pending_qa_signoff)
    resp_disp = api_client.put(
        f"/api/v1/ncm/items/{ncr_number}/disposition/",
        {
            "version": 4,
            "type": "rework",
            "target_destination": "Rework Buffer · R-01 (Machining Bay)",
            "routing_instructions": "CNC skim pass + 100% NDT",
            "estimated_hours": "3.50",
            "estimated_cost": "220.00",
            "requires_capa_8d": True,
            "deviation_permit_number": "DEV-2026-11",
        },
        format="json",
    )
    assert resp_disp.status_code == 200
    disp_data = resp_disp.json()
    assert disp_data["status"] == NcmStatus.PENDING_QA_SIGNOFF
    assert disp_data["version"] == 5
    assert disp_data["final_disposition"]["type"] == "rework"
    assert disp_data["final_disposition"]["requires_capa_8d"] is True

    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="CFT_SUBMITTED_TO_QA"
    ).exists()
    sign_notif = NcmNotification.objects.get(
        ncr_id=ncr_number, action_type="sign_off"
    )
    assert sign_notif.target_role == "qa"
    assert sign_notif.severity == "Critical"


@pytest.mark.django_db
def test_invalid_transitions_rejected_with_409(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-INV-001")
    ncr_number = item["ncr_number"]

    # Coordinator assigns CFT member -> cft_in_review (version=2)
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
            {"members": [{"user_id": 12, "username": "cft.elena"}]},
            format="json",
        ).status_code
        == 200
    )

    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")

    # Submit disposition -> pending_qa_signoff (version=3)
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 2, "type": "scrap", "target_destination": "Scrap Yard"},
            format="json",
        ).status_code
        == 200
    )

    # From pending_qa_signoff, qa_approved, qa_rejected, cleared_and_issued: CFT mutations return 409
    for terminal_or_later in (
        NcmStatus.PENDING_QA_SIGNOFF,
        NcmStatus.QA_APPROVED,
        NcmStatus.QA_REJECTED,
        NcmStatus.CLEARED_AND_ISSUED,
    ):
        NcmItem.objects.filter(ncr_number=ncr_number).update(status=terminal_or_later, version=10)
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_number}/inspection/",
                {"version": 10, "measured_variance": "0.5mm"},
                format="json",
            ).status_code
            == 409
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
                {"version": 10, "message": "Late note"},
                format="json",
            ).status_code
            == 409
        )
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr_number}/disposition/",
                {"version": 10, "type": "rework", "target_destination": "Bay R-01"},
                format="json",
            ).status_code
            == 409
        )


@pytest.mark.django_db
def test_stale_version_rejected_with_409(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-VER-001")
    ncr_number = item["ncr_number"]

    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
            {"version": 1, "members": [{"user_id": 12, "username": "cft.elena"}]},
            format="json",
        ).status_code
        == 200
    )

    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")

    # Wrong version on inspection -> 409
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 99, "measured_variance": "0.2mm"},
            format="json",
        ).status_code
        == 409
    )

    # Correct version=2 -> 200 (now version=3)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 2, "measured_variance": "0.2mm"},
            format="json",
        ).status_code
        == 200
    )

    # Stale version=2 on cft-messages -> 409
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 2, "message": "Stale"},
            format="json",
        ).status_code
        == 409
    )

    # Correct version=3 -> 201 (now version=4)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 3, "message": "Fresh"},
            format="json",
        ).status_code
        == 201
    )

    # Stale version=3 on disposition -> 409
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 3, "type": "rework", "target_destination": "R-01"},
            format="json",
        ).status_code
        == 409
    )


@pytest.mark.django_db
def test_workflow_role_gating(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(13, "cft.unassigned", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-ROLE-001")
    ncr_number = item["ncr_number"]

    # Non-Coordinator CANNOT assign CFT members
    for uid, uname in ((10, "scan.marcus"), (11, "qa.sarah"), (12, "cft.elena")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
                {"members": [{"user_id": 12, "username": "cft.elena"}]},
                format="json",
            ).status_code
            == 403
        )

    # Coordinator assigns cft.elena (not cft.unassigned)
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
            {"members": [{"user_id": 12, "username": "cft.elena"}]},
            format="json",
        ).status_code
        == 200
    )

    # Inspection & CFT message & disposition denied for Scanner, Coordinator, QA, and Unassigned CFT Member
    for uid, uname in (
        (10, "scan.marcus"),
        (11, "qa.sarah"),
        (13, "cft.unassigned"),
        (14, "coord.rajiv"),
    ):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_number}/inspection/",
                {"version": 2, "measured_variance": "0.1mm"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
                {"version": 2, "message": "Denied"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr_number}/disposition/",
                {"version": 2, "type": "scrap", "target_destination": "Scrap"},
                format="json",
            ).status_code
            == 403
        )

    # Assigned CFT Member succeeds
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 2, "measured_variance": "0.1mm"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 3, "message": "CFT review completed"},
            format="json",
        ).status_code
        == 201
    )
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 4, "type": "scrap", "target_destination": "Scrap"},
            format="json",
        ).status_code
        == 200
    )

