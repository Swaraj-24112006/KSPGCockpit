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
    tok = jwt_factory(user_id=10, username="op.marcus", plant_id="plant-1")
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
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)
    _assign(12, "mfg.elena", NcmRole.MFG_ENGINEER)
    _assign(13, "des.david", NcmRole.DESIGN_ENGINEER)
    _assign(14, "pm.rajiv", NcmRole.PLANT_MANAGER)

    item = _create_inward_item(api_client, jwt_factory)
    ncr_number = item["ncr_number"]
    assert item["status"] == NcmStatus.INWARD_LOGGED
    assert item["version"] == 1

    # 1. inward_logged -> inspection_active (mfg_engineer)
    mfg_tok = jwt_factory(user_id=12, username="mfg.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {mfg_tok}")
    resp_insp = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/inspection/",
        {
            "version": 1,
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
    assert insp_data["status"] == NcmStatus.INSPECTION_ACTIVE
    assert insp_data["version"] == 2
    assert insp_data["urgent_escalated"] is True
    assert insp_data["inspection"]["measured_variance"] == "+0.45mm flange warpage"

    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="RECORD_INSPECTION"
    ).exists()
    cft_notif = NcmNotification.objects.filter(
        ncr_id=ncr_number, action_type="cft_review"
    ).first()
    assert cft_notif is not None
    assert cft_notif.target_role == "all"
    assert cft_notif.title == f"CFT Review Initiated: {ncr_number}"
    assert (
        cft_notif.message
        == "QC inspection completed. Cross-Functional Team discussion required for final disposition."
    )

    # 2. inspection_active -> cft_in_review (first CFT message, e.g. design_engineer)
    des_tok = jwt_factory(user_id=13, username="des.david", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {des_tok}")
    resp_cft1 = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
        {
            "version": 2,
            "message": "Recommend laser rework and re-test.",
            "proposed_disposition": "rework",
        },
        format="json",
    )
    assert resp_cft1.status_code == 201
    cft1_data = resp_cft1.json()
    assert cft1_data["status"] == NcmStatus.CFT_IN_REVIEW
    assert cft1_data["version"] == 3
    assert len(cft1_data["cft_messages"]) == 1
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="CFT_REVIEW_STARTED"
    ).exists()

    # Subsequent CFT message by line_operator stays in cft_in_review and increments version
    op_tok = jwt_factory(user_id=10, username="op.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    resp_cft2 = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
        {
            "version": 3,
            "message": "Fixtures available on rework bay R-01.",
        },
        format="json",
    )
    assert resp_cft2.status_code == 201
    assert resp_cft2.json()["status"] == NcmStatus.CFT_IN_REVIEW
    assert resp_cft2.json()["version"] == 4
    assert len(resp_cft2.json()["cft_messages"]) == 2
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="CFT_MESSAGE"
    ).exists()

    # 3. cft_in_review -> pending_qa_signoff (plant_manager saves disposition)
    pm_tok = jwt_factory(user_id=14, username="pm.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {pm_tok}")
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
        entity_type="NcmItem", entity_id=ncr_number, action="DISPOSITION_SAVED"
    ).exists()
    sign_notif = NcmNotification.objects.get(
        ncr_id=ncr_number, action_type="sign_off"
    )
    assert sign_notif.target_role == "qa_lead"
    assert sign_notif.severity == "Critical"
    assert sign_notif.title == "Mandatory QA Sign-Off Required"
    assert (
        sign_notif.message
        == f"CFT has proposed [REWORK] for {ncr_number}. Quality sign-off required to finalize."
    )


@pytest.mark.django_db
def test_invalid_transitions_rejected_with_409(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-INV-001")
    ncr_number = item["ncr_number"]

    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")

    # From inward_logged: cannot jump directly to cft-messages or disposition
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 1, "message": "Skipping inspection"},
            format="json",
        ).status_code
        == 409
    )
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 1, "type": "scrap", "target_destination": "Scrap Yard"},
            format="json",
        ).status_code
        == 409
    )

    # Record inspection -> inspection_active (version 2)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 1, "measured_variance": "0.3mm"},
            format="json",
        ).status_code
        == 200
    )

    # From inspection_active: cannot re-inspect or jump to disposition
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 2, "measured_variance": "0.4mm"},
            format="json",
        ).status_code
        == 409
    )
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 2, "type": "scrap", "target_destination": "Scrap Yard"},
            format="json",
        ).status_code
        == 409
    )

    # First CFT message -> cft_in_review (version 3)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 2, "message": "Confirmed scrap"},
            format="json",
        ).status_code
        == 201
    )

    # From cft_in_review: cannot re-inspect
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 3, "measured_variance": "0.5mm"},
            format="json",
        ).status_code
        == 409
    )

    # Save disposition -> pending_qa_signoff (version 4)
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 3, "type": "scrap", "target_destination": "Scrap Yard"},
            format="json",
        ).status_code
        == 200
    )

    # From pending_qa_signoff, qa_approved, cleared_and_issued: inspection/cft/disposition all 409
    for terminal_or_later in (
        NcmStatus.PENDING_QA_SIGNOFF,
        NcmStatus.QA_APPROVED,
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
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-VER-001")
    ncr_number = item["ncr_number"]

    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")

    # Wrong version on inspection -> 409
    resp_stale_insp = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/inspection/",
        {"version": 99, "measured_variance": "0.2mm"},
        format="json",
    )
    assert resp_stale_insp.status_code == 409

    # Correct version -> 200 (now version=2)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 1, "measured_variance": "0.2mm"},
            format="json",
        ).status_code
        == 200
    )

    # Stale version=1 on cft-messages -> 409
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 1, "message": "Stale"},
            format="json",
        ).status_code
        == 409
    )

    # Correct version=2 -> 201 (now version=3)
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 2, "message": "Fresh"},
            format="json",
        ).status_code
        == 201
    )

    # Stale version=2 on disposition -> 409
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 2, "type": "rework", "target_destination": "R-01"},
            format="json",
        ).status_code
        == 409
    )


@pytest.mark.django_db
def test_workflow_role_gating(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)
    _assign(12, "mfg.elena", NcmRole.MFG_ENGINEER)
    _assign(13, "des.david", NcmRole.DESIGN_ENGINEER)
    _assign(14, "pm.rajiv", NcmRole.PLANT_MANAGER)

    item = _create_inward_item(api_client, jwt_factory, serial="SN-ROLE-001")
    ncr_number = item["ncr_number"]

    # Inspection denied for line_operator, design_engineer, plant_manager
    for uid, uname in ((10, "op.marcus"), (13, "des.david"), (14, "pm.rajiv")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr_number}/inspection/",
                {"version": 1, "measured_variance": "0.1mm"},
                format="json",
            ).status_code
            == 403
        )

    # QA Lead allowed for inspection
    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 1, "measured_variance": "0.1mm"},
            format="json",
        ).status_code
        == 200
    )

    # CFT message allowed for all NCM roles
    des_tok = jwt_factory(user_id=13, username="des.david", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {des_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 2, "message": "Design review"},
            format="json",
        ).status_code
        == 201
    )

    # Disposition denied for line_operator and design_engineer
    for uid, uname in ((10, "op.marcus"), (13, "des.david")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr_number}/disposition/",
                {"version": 3, "type": "scrap", "target_destination": "Scrap"},
                format="json",
            ).status_code
            == 403
        )
