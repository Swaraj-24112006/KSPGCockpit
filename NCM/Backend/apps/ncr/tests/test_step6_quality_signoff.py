import base64
import struct
import zlib
from unittest.mock import MagicMock, patch
import pytest
from django.core.files.storage import FileSystemStorage
from django.core.management import call_command
from django.db import connection
from django.utils import timezone

from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.ncr.models import FinalDisposition, NcmItem, NcmStatus, QualitySignOff
from apps.ncr.services import generate_signature_presigned_url


def _make_valid_png_data_url() -> str:
    """Build a minimal valid 1x1 RGBA PNG encoded as a base64 data URL."""

    def _chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    ihdr = struct.pack("!IIBBBBB", 1, 1, 8, 6, 0, 0, 0)
    raw_scanline = b"\x00\x00\x00\x00\xff"
    idat = zlib.compress(raw_scanline)
    png_bytes = (
        b"\x89PNG\r\n\x1a\n"
        + _chunk(b"IHDR", ihdr)
        + _chunk(b"IDAT", idat)
        + _chunk(b"IEND", b"")
    )
    b64 = base64.b64encode(png_bytes).decode("ascii")
    return f"data:image/png;base64,{b64}"


VALID_PNG_DATA_URL = _make_valid_png_data_url()


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


def _advance_to_pending_signoff(
    api_client,
    jwt_factory,
    *,
    serial="SN-SO-001",
    requires_capa_8d=True,
):
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r1 = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": serial,
            "part_number": "PA-8840-E",
            "defect_category": "Electrical & Insulation Fail",
            "severity": "Critical",
        },
        format="json",
    )
    assert r1.status_code == 201
    ncr_number = r1.json()["ncr_number"]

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
    r2 = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/inspection/",
        {"version": 2, "measured_variance": "0.9mm gap"},
        format="json",
    )
    assert r2.status_code == 200

    r3 = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
        {"version": 3, "message": "Needs rework + CAPA", "proposed_disposition": "rework"},
        format="json",
    )
    assert r3.status_code == 201

    r4 = api_client.put(
        f"/api/v1/ncm/items/{ncr_number}/disposition/",
        {
            "version": 4,
            "type": "rework",
            "target_destination": "Rework Buffer · R-01 (Machining Bay)",
            "routing_instructions": "Laser re-weld and HiPot test",
            "estimated_hours": "2.50",
            "estimated_cost": "300.00",
            "requires_capa_8d": requires_capa_8d,
        },
        format="json",
    )
    assert r4.status_code == 200
    return r4.json()


@pytest.fixture
def temp_storage(tmp_path, monkeypatch):
    fs = FileSystemStorage(location=str(tmp_path), base_url="https://minio.local/presigned/")
    monkeypatch.setattr("apps.ncr.services.default_storage", fs)
    return fs


@pytest.mark.django_db
def test_qa_signoff_success_capa_autogen_sha256_and_verify(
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

    item = _advance_to_pending_signoff(api_client, jwt_factory, requires_capa_8d=True)
    ncr_number = item["ncr_number"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    resp = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/signoff/",
        {
            "version": 5,
            "decision": "approve",
            "comments": "Approved with mandatory 8D CAPA",
            "pin": "8842",
            "signature": VALID_PNG_DATA_URL,
        },
        format="json",
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == NcmStatus.QA_APPROVED
    assert data["version"] == 6

    so = data["quality_sign_off"]
    assert so["signed"] is True
    assert so["badge_id"] == "B-11"
    assert so["digital_certificate_hash"].startswith("SHA256:")
    assert len(so["digital_certificate_hash"]) == 7 + 64
    year = timezone.now().year
    assert so["capa_case_number"] == f"CAPA-{year}-0001"
    assert so["signature_storage_key"].startswith(f"ncm/signatures/{ncr_number}/")
    assert so["signature_storage_key"].endswith(".png")
    assert so["signature_url"].startswith("https://minio.local/presigned/signatures/")
    # Ensure PNG actually saved to storage under signatures/<ncr>/<uuid>.png
    rel_saved = so["signature_storage_key"].removeprefix("ncm/")
    assert temp_storage.exists(rel_saved)

    # Verify endpoint confirms intact hash
    verify_resp = api_client.get(f"/api/v1/ncm/items/{ncr_number}/signoff/verify/")
    assert verify_resp.status_code == 200
    v_data = verify_resp.json()
    assert v_data["signed"] is True
    assert v_data["verified"] is True
    assert v_data["tampered"] is False
    assert v_data["stored_hash"] == v_data["computed_hash"]


@pytest.mark.django_db
def test_signoff_wrong_role_403_and_wrong_pin_403_lockout(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    item = _advance_to_pending_signoff(api_client, jwt_factory, serial="SN-SO-PIN")
    ncr_number = item["ncr_number"]

    # Wrong role -> 403 (Scanner, CFT Member, and Coordinator cannot bypass QA approval)
    for uid, uname in ((10, "scan.marcus"), (12, "cft.elena"), (14, "coord.rajiv")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        r = api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {"pin": "8842", "comments": "No", "signature": VALID_PNG_DATA_URL},
            format="json",
        )
        assert r.status_code == 403

    # QA Lead sets real PIN (must NOT accept arbitrary 4-digit PIN without matching hash)
    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post("/api/v1/ncm/pin/", {"new_pin": "9182"}, format="json").status_code
        == 201
    )

    # 4 wrong PINs -> 403 + audit entry; 5th wrong PIN -> 423 lockout
    for i in range(4):
        r_bad = api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {"pin": "1234", "comments": "Try", "signature": VALID_PNG_DATA_URL},
            format="json",
        )
        assert r_bad.status_code == 403, f"Attempt {i+1} got {r_bad.status_code}"

    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="SIGNOFF_PIN_FAILED"
    ).count() == 4
    assert AuditLog.objects.filter(
        entity_type="NcmSignoffPin", entity_id="11", action="PIN_VERIFY_FAILED"
    ).count() == 4

    r_lock = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/signoff/",
        {"pin": "1234", "comments": "Try 5", "signature": VALID_PNG_DATA_URL},
        format="json",
    )
    assert r_lock.status_code == 423

    # Even valid PIN is blocked while locked
    r_valid_while_locked = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/signoff/",
        {"pin": "9182", "comments": "Try locked", "signature": VALID_PNG_DATA_URL},
        format="json",
    )
    assert r_valid_while_locked.status_code == 423

    # Item remains unsigned in pending_qa_signoff
    assert NcmItem.objects.get(ncr_number=ncr_number).status == NcmStatus.PENDING_QA_SIGNOFF


@pytest.mark.django_db
def test_signoff_missing_or_invalid_signature_and_wrong_state(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    api_client.post("/api/v1/ncm/pin/", {"new_pin": "8842"}, format="json")

    # Item in inward_logged -> QA cannot access or sign off early (403)
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r_inward = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": "SN-SO-EARLY",
            "part_number": "PA-8840-E",
            "defect_category": "Dimensional Variance",
            "severity": "Major",
        },
        format="json",
    )
    early_ncr = r_inward.json()["ncr_number"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    r_early_so = api_client.post(
        f"/api/v1/ncm/items/{early_ncr}/signoff/",
        {"pin": "8842", "comments": "Early", "signature": VALID_PNG_DATA_URL},
        format="json",
    )
    assert r_early_so.status_code == 403

    # Pending sign-off item with missing/invalid signatures -> 400
    item = _advance_to_pending_signoff(api_client, jwt_factory, serial="SN-SO-SIG")
    ncr_number = item["ncr_number"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")

    # Missing signature
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {"pin": "8842", "comments": "No sig"},
            format="json",
        ).status_code
        == 400
    )
    # Non-PNG MIME type
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {
                "pin": "8842",
                "comments": "JPEG",
                "signature": "data:image/jpeg;base64,/9j/4AAQSkZJRg==",
            },
            format="json",
        ).status_code
        == 400
    )
    # Fake PNG bytes
    fake_b64 = base64.b64encode(b"NOT_A_REAL_PNG_PAYLOAD_1234567890").decode("ascii")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {
                "pin": "8842",
                "comments": "Fake PNG",
                "signature": f"data:image/png;base64,{fake_b64}",
            },
            format="json",
        ).status_code
        == 400
    )


@pytest.mark.django_db
def test_tampering_detected_and_post_signoff_mutation_rejected(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    api_client.post("/api/v1/ncm/pin/", {"new_pin": "8842"}, format="json")

    item_data = _advance_to_pending_signoff(api_client, jwt_factory, serial="SN-SO-TAMPER")
    ncr_number = item_data["ncr_number"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {
                "version": 5,
                "comments": "Original approval comment",
                "pin": "8842",
                "signature": VALID_PNG_DATA_URL,
            },
            format="json",
        ).status_code
        == 200
    )

    # Model-level immutability on QualitySignOff and FinalDisposition
    item_obj = NcmItem.objects.get(ncr_number=ncr_number)
    signoff_obj = item_obj.quality_sign_off
    disp_obj = item_obj.final_disposition

    with pytest.raises(PermissionError):
        signoff_obj.approval_rationale = "Altered via ORM"
        signoff_obj.save()

    with pytest.raises(PermissionError):
        signoff_obj.delete()

    with pytest.raises(PermissionError):
        QualitySignOff.objects.filter(pk=signoff_obj.pk).update(approval_rationale="Bulk")

    with pytest.raises(PermissionError):
        disp_obj.target_destination = "Altered via ORM"
        disp_obj.save()

    with pytest.raises(PermissionError):
        disp_obj.delete()

    with pytest.raises(PermissionError):
        FinalDisposition.objects.filter(pk=disp_obj.pk).update(target_destination="Bulk")

    # API disposition mutation after sign-off rejected (409 for non-CFT or 403)
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {"version": 6, "type": "scrap", "target_destination": "Scrap"},
            format="json",
        ).status_code
        == 403
    )

    # Simulate DB-level tampering bypassing ORM -> verify endpoint detects mismatch
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    with connection.cursor() as cursor:
        cursor.execute(
            "UPDATE ncm_quality_signoffs SET approval_rationale = %s WHERE id = %s",
            ["Tampered rationale in SQL", signoff_obj.pk],
        )

    verify_resp = api_client.get(f"/api/v1/ncm/items/{ncr_number}/signoff/verify/")
    assert verify_resp.status_code == 200
    v_data = verify_resp.json()
    assert v_data["signed"] is True
    assert v_data["verified"] is False
    assert v_data["tampered"] is True
    assert v_data["stored_hash"] != v_data["computed_hash"]
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="SIGNOFF_TAMPER_DETECTED"
    ).exists()


def test_presigned_url_uses_ncm_prefix_and_short_ttl():
    mock_storage = MagicMock()
    mock_storage.url.return_value = "http://localhost:9000/kspg-media/ncm/signatures/NCR-1/sig.png?X-Amz-Expires=300"
    with patch("apps.ncr.services.default_storage", mock_storage):
        url = generate_signature_presigned_url("ncm/signatures/NCR-1/sig.png")

    mock_storage.url.assert_called_once_with("signatures/NCR-1/sig.png", expire=300)
    assert "X-Amz-Expires=300" in url
