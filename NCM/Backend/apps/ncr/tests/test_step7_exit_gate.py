import os
import subprocess
import sys
import pytest
from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.core.management import call_command
from django.utils import timezone

from apps.alerts.models import NcmNotification
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.ncr.models import (
    ExitRecord,
    GateEvent,
    GateEventOutcome,
    GatePassYearCounter,
    NcmItem,
    NcmStatus,
)
from apps.ncr.tests.test_step6_quality_signoff import VALID_PNG_DATA_URL


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


def _create_signed_item(api_client, jwt_factory, serial="SN-GATE-001") -> dict:
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r1 = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "qr_code": f"VORTEX:{serial}:PA-8840-E:LOT-26A:PLANT1:MF04",
            "defect_category": "Electrical & Insulation Fail",
            "severity": "Major",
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
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 2, "measured_variance": "0.5mm"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 3, "message": "Route to rework"},
            format="json",
        ).status_code
        == 201
    )
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {
                "version": 4,
                "type": "rework",
                "target_destination": "Rework Buffer · R-01 (Machining Bay)",
            },
            format="json",
        ).status_code
        == 200
    )

    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    api_client.post("/api/v1/ncm/pin/", {"new_pin": "8842"}, format="json")
    r_so = api_client.post(
        f"/api/v1/ncm/items/{ncr_number}/signoff/",
        {
            "version": 5,
            "comments": "Cleared for rework",
            "pin": "8842",
            "signature": VALID_PNG_DATA_URL,
        },
        format="json",
    )
    assert r_so.status_code == 200
    return r_so.json()


@pytest.fixture
def temp_storage(tmp_path, monkeypatch):
    fs = FileSystemStorage(location=str(tmp_path), base_url="https://minio.local/presigned/")
    monkeypatch.setattr("apps.ncr.services.default_storage", fs)
    return fs


@pytest.mark.django_db
def test_exit_gate_role_gating_unknown_and_unsigned_interlock(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    # Disallowed roles (ONLY Scanner may execute outward gate scanning) -> 403
    for uid, uname in ((11, "qa.sarah"), (12, "cft.elena"), (14, "coord.rajiv")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                "/api/v1/ncm/gate/exit-scan/",
                {"identifier": "SN-ANY"},
                format="json",
            ).status_code
            == 403
        )

    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")

    # Unknown identifier -> 404 + GateEvent(unknown) + alerts to qa & ncm_coordinator
    r_unk = api_client.post(
        "/api/v1/ncm/gate/exit-scan/",
        {"identifier": "SN-DOES-NOT-EXIST"},
        format="json",
    )
    assert r_unk.status_code == 404
    assert r_unk.json()["result"] == "unknown"
    assert "GATE ACCESS DENIED: Unknown Item" in r_unk.json()["message"]
    assert GateEvent.objects.filter(
        outcome=GateEventOutcome.UNKNOWN, identifier="SN-DOES-NOT-EXIST"
    ).exists()
    assert NcmNotification.objects.filter(
        ncr_id="UNKNOWN", action_type="gate_alert", target_role="qa"
    ).exists()
    assert NcmNotification.objects.filter(
        ncr_id="UNKNOWN", action_type="gate_alert", target_role="ncm_coordinator"
    ).exists()

    # Unsigned item in inward_logged -> 403 GATE INTERLOCK TRIGGERED + GateEvent + alerts
    r_inw = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": "SN-UNSIGNED-01",
            "part_number": "PA-8840-E",
            "defect_category": "Dimensional Variance",
            "severity": "Major",
        },
        format="json",
    )
    assert r_inw.status_code == 201
    unsigned_ncr = r_inw.json()["ncr_number"]

    r_denied = api_client.post(
        "/api/v1/ncm/gate/exit-scan/",
        {"identifier": "SN-UNSIGNED-01"},
        format="json",
    )
    assert r_denied.status_code == 403
    d_data = r_denied.json()
    assert d_data["result"] == "denied"
    assert d_data["success"] is False
    assert "GATE INTERLOCK TRIGGERED" in d_data["message"]
    assert GateEvent.objects.filter(
        ncr_number=unsigned_ncr, outcome=GateEventOutcome.DENIED
    ).exists()
    assert NcmNotification.objects.filter(
        ncr_id=unsigned_ncr, action_type="gate_alert", target_role="qa"
    ).exists()
    assert NcmNotification.objects.filter(
        ncr_id=unsigned_ncr, action_type="gate_alert", target_role="ncm_coordinator"
    ).exists()
    assert NcmItem.objects.get(ncr_number=unsigned_ncr).status == NcmStatus.INWARD_LOGGED


@pytest.mark.django_db
def test_exit_gate_allowed_and_double_scan_idempotent(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    signed_item = _create_signed_item(api_client, jwt_factory, serial="SN-GATE-OK")
    ncr_number = signed_item["ncr_number"]

    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")

    # First scan succeeds
    r1 = api_client.post(
        "/api/v1/ncm/gate/exit-scan/",
        {"identifier": "SN-GATE-OK"},
        format="json",
    )
    assert r1.status_code == 200
    d1 = r1.json()
    year = timezone.now().year
    assert d1["result"] == "allowed"
    assert d1["success"] is True
    assert d1["gate_pass_id"] == f"GATEPASS-{year}-0001"
    assert d1["destination"] == "Rework Buffer · R-01 (Machining Bay)"
    assert d1["item"]["status"] == NcmStatus.CLEARED_AND_ISSUED
    assert d1["item"]["exit_record"]["gate_pass_id"] == f"GATEPASS-{year}-0001"
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=ncr_number, action="GATE_EXIT_ALLOWED"
    ).exists()

    # Second scan (by NCR number or QR) is idempotent duplicate -> 200, no second gate pass
    r2 = api_client.post(
        "/api/v1/ncm/gate/exit-scan/",
        {"identifier": ncr_number},
        format="json",
    )
    assert r2.status_code == 200
    d2 = r2.json()
    assert d2["result"] == "duplicate"
    assert d2["idempotent"] is True
    assert d2["gate_pass_id"] == f"GATEPASS-{year}-0001"
    assert ExitRecord.objects.filter(ncr_item__ncr_number=ncr_number).count() == 1
    assert GatePassYearCounter.objects.get(year=year).last_seq == 1
    assert GateEvent.objects.filter(
        ncr_number=ncr_number, outcome=GateEventOutcome.DUPLICATE
    ).count() == 1


def test_concurrent_double_exit_scan_yields_exactly_one_gate_pass(tmp_path):
    """Verify concurrent exit scans on the same qa_approved NCR issue exactly one gate pass."""
    db_file = str(tmp_path / "gate_concurrent.sqlite3")
    storage_dir = str(tmp_path / "gate_media")
    script = f"""
import os
from concurrent.futures import ThreadPoolExecutor
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.core.files.storage import FileSystemStorage
from django.core.management import call_command
from django.db import connections
import apps.ncr.services as ncr_services
from apps.common.context import NcmContext
from apps.common.models import NcmRole, NcmRoleAssignment
from apps.common.services import set_or_change_signoff_pin
from apps.ncr import cft_services
from apps.ncr.models import ExitRecord, GatePassYearCounter
from apps.ncr.tests.test_step6_quality_signoff import VALID_PNG_DATA_URL

ncr_services.default_storage = FileSystemStorage(location={storage_dir!r}, base_url="https://minio.local/")

call_command("migrate", verbosity=0)
with connections["default"].cursor() as cursor:
    cursor.execute("PRAGMA journal_mode=WAL;")
    cursor.execute("PRAGMA busy_timeout=30000;")
connections.close_all()

scan_ctx = NcmContext(
    user_id=10,
    username="scan.marcus",
    ncm_role=NcmRole.SCANNER,
    plant_id="plant-1",
    badge_id="SC-10",
)
coord_ctx = NcmContext(
    user_id=14,
    username="coord.rajiv",
    ncm_role=NcmRole.NCM_COORDINATOR,
    plant_id="plant-1",
    badge_id="CO-14",
)
cft_ctx = NcmContext(
    user_id=12,
    username="cft.elena",
    ncm_role=NcmRole.CFT_MEMBER,
    plant_id="plant-1",
    badge_id="CF-12",
)
qa_ctx = NcmContext(
    user_id=11,
    username="qa.sarah",
    ncm_role=NcmRole.QA,
    plant_id="plant-1",
    badge_id="QA-11",
)
NcmRoleAssignment.objects.create(
    user_id=12, username="cft.elena", ncm_role=NcmRole.CFT_MEMBER, plant_id="plant-1", badge_id="CF-12"
)
set_or_change_signoff_pin(user_id=11, username="qa.sarah", new_pin="8842")

item = ncr_services.inward_scan_register(
    ctx=scan_ctx,
    data={{
        "serial_number": "SN-RACE-GATE",
        "part_number": "PA-8840-E",
        "defect_category": "Dimensional Variance",
        "severity": "Major",
    }},
)
item = cft_services.assign_cft_members(
    item_pk=item.pk,
    ctx=coord_ctx,
    data={{"members": [{{"user_id": 12, "username": "cft.elena"}}]}},
)
item = ncr_services.record_inspection(
    item_pk=item.pk,
    ctx=cft_ctx,
    data={{"version": 2, "measured_variance": "0.2mm"}},
)
item, _ = ncr_services.add_cft_message(
    item_pk=item.pk,
    ctx=cft_ctx,
    data={{"version": 3, "message": "Rework"}},
)
item = ncr_services.save_final_disposition(
    item_pk=item.pk,
    ctx=cft_ctx,
    data={{"version": 4, "type": "rework", "target_destination": "Rework Bay R-01"}},
)
item = ncr_services.signoff_ncm_item(
    item_pk=item.pk,
    ctx=qa_ctx,
    data={{
        "version": 5,
        "comments": "Approved",
        "pin": "8842",
        "signature": VALID_PNG_DATA_URL,
    }},
)
connections.close_all()

def _gate_worker(_idx: int):
    connections.close_all()
    try:
        payload, status_code = ncr_services.process_exit_scan(
            ctx=scan_ctx,
            identifier="SN-RACE-GATE",
        )
        return (status_code, payload["result"], payload.get("gate_pass_id"))
    finally:
        connections.close_all()

with ThreadPoolExecutor(max_workers=4) as pool:
    outcomes = list(pool.map(_gate_worker, range(4)))

allowed = [o for o in outcomes if o[1] == "allowed"]
duplicates = [o for o in outcomes if o[1] == "duplicate"]
assert len(allowed) == 1, outcomes
assert len(duplicates) == 3, outcomes
gp_ids = {{o[2] for o in outcomes}}
assert len(gp_ids) == 1, gp_ids
assert ExitRecord.objects.count() == 1
assert GatePassYearCounter.objects.first().last_seq == 1
print("GATE_CONCURRENT_OK")
"""
    env = os.environ.copy()
    env["DB_ENGINE"] = "django.db.backends.sqlite3"
    env["DB_NAME"] = db_file
    env["SECRET_KEY"] = settings.SECRET_KEY
    proc = subprocess.run(
        [sys.executable, "-c", script],
        cwd=str(settings.BASE_DIR),
        env=env,
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert proc.returncode == 0, f"STDERR:\n{proc.stderr}\nSTDOUT:\n{proc.stdout}"
    assert "GATE_CONCURRENT_OK" in proc.stdout
