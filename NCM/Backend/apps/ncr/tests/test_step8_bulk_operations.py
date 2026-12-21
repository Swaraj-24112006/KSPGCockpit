import pytest
from django.core.files.storage import FileSystemStorage
from django.core.management import call_command

from apps.common.models import NcmRole, NcmRoleAssignment, NcmSignoffPin
from apps.ncr.models import GateEvent, GateEventOutcome, NcmItem, NcmStatus
from apps.ncr.tests.test_step6_quality_signoff import VALID_PNG_DATA_URL


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


def _inward(api_client, jwt_factory, serial: str, *, severity: str = "Major") -> dict:
    op_tok = jwt_factory(user_id=10, username="op.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    resp = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": serial,
            "part_number": "PA-8840-E",
            "defect_category": "Dimensional Variance",
            "severity": severity,
        },
        format="json",
    )
    assert resp.status_code == 201
    return resp.json()


@pytest.fixture
def temp_storage(tmp_path, monkeypatch):
    fs = FileSystemStorage(location=str(tmp_path), base_url="https://minio.local/presigned/")
    monkeypatch.setattr("apps.ncr.services.default_storage", fs)
    return fs


@pytest.mark.django_db
def test_bulk_max_100_ids_enforced(api_client, jwt_factory):
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)
    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")

    too_many = [f"NCR-2026-{i:04d}" for i in range(1, 102)]
    resp = api_client.post(
        "/api/v1/ncm/items/bulk/inspection/",
        {"ids": too_many},
        format="json",
    )
    assert resp.status_code == 400
    assert "ids" in resp.json()


@pytest.mark.django_db
def test_bulk_inspection_and_disposition_mixed_batches(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)
    _assign(12, "mfg.elena", NcmRole.MFG_ENGINEER)
    _assign(14, "pm.rajiv", NcmRole.PLANT_MANAGER)

    i1 = _inward(api_client, jwt_factory, "SN-BLK-01")
    i2 = _inward(api_client, jwt_factory, "SN-BLK-02")
    i3 = _inward(api_client, jwt_factory, "SN-BLK-03")

    # Line operator cannot run bulk inspection
    op_tok = jwt_factory(user_id=10, username="op.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    assert (
        api_client.post(
            "/api/v1/ncm/items/bulk/inspection/",
            {"ids": [i1["ncr_number"]]},
            format="json",
        ).status_code
        == 403
    )

    # Move i3 ahead to cft_in_review so bulk inspection gets a mixed batch
    mfg_tok = jwt_factory(user_id=12, username="mfg.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {mfg_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{i3['ncr_number']}/inspection/",
            {"version": 1, "measured_variance": "0.3mm"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{i3['ncr_number']}/cft-messages/",
            {"version": 2, "message": "Already in CFT"},
            format="json",
        ).status_code
        == 201
    )

    # Bulk inspection: i1 + i2 succeed, i3 returns 409 invalid_transition, unknown returns 404
    resp_bi = api_client.post(
        "/api/v1/ncm/items/bulk/inspection/",
        {
            "ids": [i1["ncr_number"], i2["ncr_number"], i3["ncr_number"], "NCR-MISSING"],
            "measured_variance": "0.25mm batch check",
        },
        format="json",
    )
    assert resp_bi.status_code == 200
    bi = resp_bi.json()
    assert bi["total_requested"] == 4
    assert bi["succeeded_count"] == 2
    assert bi["error_count"] == 2
    assert bi["results"][0]["status"] == "success"
    assert bi["results"][1]["status"] == "success"
    assert bi["results"][2]["http_status"] == 409
    assert bi["results"][3]["http_status"] == 404

    # Move i1 & i2 to cft_in_review so i1, i2, i3 are in cft_in_review, leave i4 in inward_logged
    i4 = _inward(api_client, jwt_factory, "SN-BLK-04")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    for ncr in (i1["ncr_number"], i2["ncr_number"]):
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr}/cft-messages/",
                {"version": 2, "message": "Ready for disposition"},
                format="json",
            ).status_code
            == 201
        )

    # Plant manager runs bulk disposition on mixed batch (i1, i2 valid; i4 invalid state)
    pm_tok = jwt_factory(user_id=14, username="pm.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {pm_tok}")
    resp_bd = api_client.post(
        "/api/v1/ncm/items/bulk/disposition/",
        {
            "ids": [i1["ncr_number"], i2["ncr_number"], i4["ncr_number"]],
            "type": "rework",
            "target_destination": "Rework Buffer · R-01 (Machining Bay)",
            "requires_capa_8d": True,
        },
        format="json",
    )
    assert resp_bd.status_code == 200
    bd = resp_bd.json()
    assert bd["succeeded_count"] == 2
    assert bd["error_count"] == 1
    assert bd["results"][2]["http_status"] == 409
    assert (
        NcmItem.objects.get(ncr_number=i1["ncr_number"]).status
        == NcmStatus.PENDING_QA_SIGNOFF
    )
    assert (
        NcmItem.objects.get(ncr_number=i4["ncr_number"]).status
        == NcmStatus.INWARD_LOGGED
    )


@pytest.mark.django_db
def test_bulk_signoff_and_bulk_exit_mixed_with_no_autosign(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "op.marcus", NcmRole.LINE_OPERATOR)
    _assign(11, "qa.sarah", NcmRole.QA_LEAD)
    _assign(12, "mfg.elena", NcmRole.MFG_ENGINEER)

    # Configure QA Lead PIN
    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post("/api/v1/ncm/pin/", {"new_pin": "8842"}, format="json").status_code
        == 201
    )

    # Create 4 items: s1 & s2 reach pending_qa_signoff, s3 stays in inward_logged, s4 reaches cleared_and_issued
    s1 = _inward(api_client, jwt_factory, "SN-BSO-01", severity="Critical")
    s2 = _inward(api_client, jwt_factory, "SN-BSO-02", severity="Major")
    s3 = _inward(api_client, jwt_factory, "SN-BSO-03", severity="Major")
    s4 = _inward(api_client, jwt_factory, "SN-BSO-04", severity="Major")

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    for ncr in (s1["ncr_number"], s2["ncr_number"], s4["ncr_number"]):
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr}/inspection/",
                {"version": 1, "measured_variance": "0.5mm"},
                format="json",
            ).status_code
            == 200
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr}/cft-messages/",
                {"version": 2, "message": "Disposition approved by CFT"},
                format="json",
            ).status_code
            == 201
        )
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr}/disposition/",
                {
                    "version": 3,
                    "type": "rework",
                    "target_destination": "Rework Buffer · R-01 (Machining Bay)",
                    "requires_capa_8d": True,
                },
                format="json",
            ).status_code
            == 200
        )

    # Sign & exit s4 beforehand so it tests duplicate handling in bulk/exit
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{s4['ncr_number']}/signoff/",
            {"version": 4, "pin": "8842", "signature": VALID_PNG_DATA_URL},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.post(
            "/api/v1/ncm/gate/exit-scan/",
            {"identifier": s4["ncr_number"]},
            format="json",
        ).status_code
        == 200
    )

    # Non-QA role denied bulk/signoff
    mfg_tok = jwt_factory(user_id=12, username="mfg.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {mfg_tok}")
    assert (
        api_client.post(
            "/api/v1/ncm/items/bulk/signoff/",
            {
                "ids": [s1["ncr_number"], s2["ncr_number"]],
                "pin": "8842",
                "signature": VALID_PNG_DATA_URL,
            },
            format="json",
        ).status_code
        == 403
    )

    # Wrong PIN on bulk/signoff -> 403 and increments failed_attempts by ONLY 1 (not 2)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    r_bad_pin = api_client.post(
        "/api/v1/ncm/items/bulk/signoff/",
        {
            "ids": [s1["ncr_number"], s2["ncr_number"]],
            "pin": "0000",
            "signature": VALID_PNG_DATA_URL,
        },
        format="json",
    )
    assert r_bad_pin.status_code == 403
    assert NcmSignoffPin.objects.get(user_id=11).failed_attempts == 1

    # Valid bulk/signoff on mixed batch (s1, s2 valid; s3 invalid state; missing id)
    r_bso = api_client.post(
        "/api/v1/ncm/items/bulk/signoff/",
        {
            "ids": [s1["ncr_number"], s2["ncr_number"], s3["ncr_number"], "NCR-9999"],
            "comments": "Batch QA Release",
            "pin": "8842",
            "signature": VALID_PNG_DATA_URL,
        },
        format="json",
    )
    assert r_bso.status_code == 200
    bso = r_bso.json()
    assert bso["total_requested"] == 4
    assert bso["succeeded_count"] == 2
    assert bso["error_count"] == 2
    assert bso["results"][0]["status"] == "success"
    assert bso["results"][1]["status"] == "success"
    assert bso["results"][2]["http_status"] == 409
    assert bso["results"][3]["http_status"] == 404

    # Individual certificate hash and CAPA number per item
    h1 = bso["results"][0]["digital_certificate_hash"]
    h2 = bso["results"][1]["digital_certificate_hash"]
    c1 = bso["results"][0]["capa_case_number"]
    c2 = bso["results"][1]["capa_case_number"]
    assert h1.startswith("SHA256:") and h2.startswith("SHA256:")
    assert h1 != h2
    assert c1 != c2

    # Both signed items pass individual tamper-check verification
    assert (
        api_client.get(f"/api/v1/ncm/items/{s1['ncr_number']}/signoff/verify/").json()[
            "verified"
        ]
        is True
    )
    assert (
        api_client.get(f"/api/v1/ncm/items/{s2['ncr_number']}/signoff/verify/").json()[
            "verified"
        ]
        is True
    )

    # Bulk exit with mixed batch: s1, s2 (qa_approved), s3 (unsigned), s4 (already exited), unknown
    # Even if autoSignOffWithPin is sent, unsigned s3 MUST NOT be auto-signed!
    op_tok = jwt_factory(user_id=10, username="op.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    r_bexit = api_client.post(
        "/api/v1/ncm/items/bulk/exit/",
        {
            "ids": [
                s1["ncr_number"],
                s2["ncr_number"],
                s3["ncr_number"],
                s4["ncr_number"],
                "SN-UNKNOWN",
            ],
            "autoSignOffWithPin": "8842",
        },
        format="json",
    )
    assert r_bexit.status_code == 200
    bexit = r_bexit.json()
    assert bexit["total_requested"] == 5
    assert bexit["succeeded_count"] == 2
    assert bexit["skipped_count"] == 2
    assert bexit["error_count"] == 1

    assert bexit["results"][0]["status"] == "success"
    assert bexit["results"][1]["status"] == "success"
    assert bexit["results"][0]["gate_pass_id"] != bexit["results"][1]["gate_pass_id"]

    # Unsigned item s3 was skipped with interlock reason and NOT auto-signed
    assert bexit["results"][2]["status"] == "skipped"
    assert bexit["results"][2]["result"] == "denied"
    assert bexit["results"][2]["error_code"] == "gate_interlock"
    assert "sign-off" in bexit["results"][2]["reason"].lower()
    assert NcmItem.objects.get(ncr_number=s3["ncr_number"]).status == NcmStatus.INWARD_LOGGED
    assert GateEvent.objects.filter(
        ncr_number=s3["ncr_number"], outcome=GateEventOutcome.DENIED
    ).exists()

    # Duplicate item s4 was skipped as duplicate
    assert bexit["results"][3]["status"] == "skipped"
    assert bexit["results"][3]["result"] == "duplicate"

    # Unknown item reported as error
    assert bexit["results"][4]["status"] == "error"
    assert bexit["results"][4]["result"] == "unknown"
