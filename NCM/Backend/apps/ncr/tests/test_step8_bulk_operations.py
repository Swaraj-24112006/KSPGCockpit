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
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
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
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")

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
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    i1 = _inward(api_client, jwt_factory, "SN-BLK-01")
    i2 = _inward(api_client, jwt_factory, "SN-BLK-02")
    i3 = _inward(api_client, jwt_factory, "SN-BLK-03")
    i4 = _inward(api_client, jwt_factory, "SN-BLK-04")

    # Coordinator assigns cft.elena to i1, i2, i3 (i4 left unassigned/inward_logged)
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    for ncr in (i1["ncr_number"], i2["ncr_number"], i3["ncr_number"]):
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr}/cft-assignments/",
                {"members": [{"user_id": 12, "username": "cft.elena"}]},
                format="json",
            ).status_code
            == 200
        )

    # Scanner & Coordinator & QA denied bulk inspection
    for uid, uname in ((10, "scan.marcus"), (11, "qa.sarah"), (14, "coord.rajiv")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                "/api/v1/ncm/items/bulk/inspection/",
                {"ids": [i1["ncr_number"]]},
                format="json",
            ).status_code
            == 403
        )

    # Move i3 ahead to pending_qa_signoff so bulk inspection gets a mixed batch
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{i3['ncr_number']}/disposition/",
            {"version": 2, "type": "rework", "target_destination": "Rework Bay"},
            format="json",
        ).status_code
        == 200
    )

    # Bulk inspection by assigned CFT Member: i1+i2 succeed, i3 returns 409, i4 unassigned -> 403, missing -> 404
    resp_bi = api_client.post(
        "/api/v1/ncm/items/bulk/inspection/",
        {
            "ids": [
                i1["ncr_number"],
                i2["ncr_number"],
                i3["ncr_number"],
                i4["ncr_number"],
                "NCR-MISSING",
            ],
            "measured_variance": "0.25mm batch check",
        },
        format="json",
    )
    assert resp_bi.status_code == 200
    bi = resp_bi.json()
    assert bi["total_requested"] == 5
    assert bi["succeeded_count"] == 2
    assert bi["error_count"] == 3
    assert bi["results"][0]["status"] == "success"
    assert bi["results"][1]["status"] == "success"
    assert bi["results"][2]["http_status"] == 409
    assert bi["results"][3]["http_status"] == 403
    assert bi["results"][4]["http_status"] == 404

    # Assigned CFT Member runs bulk disposition on mixed batch (i1, i2 valid; i4 unassigned -> 403)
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
    assert bd["results"][2]["http_status"] == 403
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
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    # Configure QA PIN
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

    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")

    for ncr in (s1["ncr_number"], s2["ncr_number"], s4["ncr_number"]):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr}/cft-assignments/",
                {"members": [{"user_id": 12, "username": "cft.elena"}]},
                format="json",
            ).status_code
            == 200
        )
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr}/inspection/",
                {"version": 2, "measured_variance": "0.5mm"},
                format="json",
            ).status_code
            == 200
        )
        assert (
            api_client.post(
                f"/api/v1/ncm/items/{ncr}/cft-messages/",
                {"version": 3, "message": "Disposition approved by CFT"},
                format="json",
            ).status_code
            == 201
        )
        assert (
            api_client.put(
                f"/api/v1/ncm/items/{ncr}/disposition/",
                {
                    "version": 4,
                    "type": "rework",
                    "target_destination": "Rework Buffer · R-01 (Machining Bay)",
                    "requires_capa_8d": True,
                },
                format="json",
            ).status_code
            == 200
        )

    # Sign s4 as QA & exit s4 as Scanner beforehand so it tests duplicate handling in bulk/exit
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{s4['ncr_number']}/signoff/",
            {"version": 5, "pin": "8842", "signature": VALID_PNG_DATA_URL},
            format="json",
        ).status_code
        == 200
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    assert (
        api_client.post(
            "/api/v1/ncm/gate/exit-scan/",
            {"identifier": s4["ncr_number"]},
            format="json",
        ).status_code
        == 200
    )

    # Non-QA roles (Coordinator, CFT Member, Scanner) denied bulk/signoff
    for tok in (coord_tok, cft_tok, scan_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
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

    # Wrong PIN on bulk/signoff -> 403 and increments failed_attempts by ONLY 1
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

    # Non-Scanner denied bulk/exit
    for tok in (coord_tok, cft_tok, qa_tok):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                "/api/v1/ncm/items/bulk/exit/",
                {"ids": [s1["ncr_number"]]},
                format="json",
            ).status_code
            == 403
        )

    # Bulk exit by Scanner with mixed batch: s1, s2 (qa_approved), s3 (unsigned), s4 (already exited), unknown
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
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
    assert bexit["results"][2]["status"] == "skipped"
    assert bexit["results"][2]["result"] == "denied"
    assert bexit["results"][2]["error_code"] == "gate_interlock"
    assert NcmItem.objects.get(ncr_number=s3["ncr_number"]).status == NcmStatus.INWARD_LOGGED
    assert GateEvent.objects.filter(
        ncr_number=s3["ncr_number"], outcome=GateEventOutcome.DENIED
    ).exists()
    assert bexit["results"][3]["status"] == "skipped"
    assert bexit["results"][3]["result"] == "duplicate"
    assert bexit["results"][4]["status"] == "error"
    assert bexit["results"][4]["result"] == "unknown"
