from datetime import timedelta
import os
import subprocess
import sys
import pytest
from django.conf import settings
from django.core.management import call_command
from django.utils import timezone

from apps.alerts.models import NcmNotification
from apps.common.context import NcmContext
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.masterdata.models import ProductCategory
from apps.ncr.models import NcmItem, NcmStatus, SeverityLevel
from apps.ncr.services import (
    DuplicateOpenNcrError,
    inward_scan_register,
    parse_qr_payload,
)


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


def test_parse_qr_payload_formats():
    # JSON QR
    json_parsed = parse_qr_payload(
        '{"serialNumber":"SN-9001","partNumber":"PA-8840-E","lotBatch":"LOT-09","lineId":"line-mf04","severity":"Critical"}'
    )
    assert json_parsed["serial_number"] == "SN-9001"
    assert json_parsed["part_number"] == "PA-8840-E"
    assert json_parsed["lot_batch"] == "LOT-09"
    assert json_parsed["line_id"] == "line-mf04"
    assert json_parsed["severity"] == "Critical"

    # Colon-delimited with PN- prefix
    delim = parse_qr_payload("VORTEX:SN-88219:PN-STATOR-80:LOT-04B:PLANT1:MF02")
    assert delim["serial_number"] == "SN-88219"
    assert delim["part_number"] == "PN-STATOR-80"
    assert delim["lot_batch"] == "LOT-04B"
    assert delim["plant_id"] == "plant-1"
    assert delim["line_id"] == "line-mf02"

    # Pipe-delimited with bare material code (mockData format)
    mock_delim = parse_qr_payload(
        "VORTEX|SN-44910|HV-7700-B|LOT-24A|FAC01|MF06|POROSITY_STAGNANT"
    )
    assert mock_delim["serial_number"] == "SN-44910"
    assert mock_delim["part_number"] == "HV-7700-B"
    assert mock_delim["lot_batch"] == "LOT-24A"
    assert mock_delim["plant_id"] == "plant-1"
    assert mock_delim["line_id"] == "line-mf06"

    # Plain alphanumeric serial
    plain = parse_qr_payload("ab1234")
    assert plain["serial_number"] == "SN-AB1234"


@pytest.mark.django_db
def test_inward_scan_master_lookup_critical_escalation_and_duplicate_409(
    api_client, jwt_factory
):
    call_command("seed_masterdata")
    _assign(101, "scan.marcus", NcmRole.SCANNER, "plant-1")
    tok = jwt_factory(user_id=101, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")

    resp = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "qr_code": "VORTEX:SN-77100:PA-8840-E:LOT-26A:PLANT1:MF04",
            "defect_category": "Electrical & Insulation Fail",
            "defect_description": "HV busbar insulation breakdown",
            "severity": "Critical",
        },
        format="json",
    )
    assert resp.status_code == 201
    data = resp.json()
    year = timezone.now().year
    assert data["ncr_number"] == f"NCR-{year}-0001"
    assert data["serial_number"] == "SN-77100"
    assert data["part_number"] == "PA-8840-E"
    assert data["part_name"] == "800V SiC Power Inverter Enclosure"
    assert data["product_category"] == ProductCategory.POWER_ELECTRONICS
    assert data["quarantine_location"] == "Bay A · Rack 01 (HV Isolation Cage)"
    assert data["unit_value_usd"] == "1450.00"
    assert data["status"] == NcmStatus.INWARD_LOGGED
    assert data["urgent_escalated"] is True
    assert data["version"] == 1
    assert data["ageing_hours"] >= 0.0

    # Audit & notification emitted
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=data["ncr_number"], action="INWARD_SCAN"
    ).exists()
    notif = NcmNotification.objects.get(ncr_id=data["ncr_number"])
    assert notif.target_role == "ncm_coordinator"
    assert notif.action_type == "inspect"
    assert notif.severity == "Critical"

    # Duplicate open serial rejected with 409 Conflict
    dup_resp = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "qr_code": "VORTEX:sn-77100:PA-8840-E:LOT-26A:PLANT1:MF04",
            "defect_category": "Dimensional Variance",
            "severity": "Major",
        },
        format="json",
    )
    assert dup_resp.status_code == 409
    assert dup_resp.json()["existing_ncr_number"] == data["ncr_number"]

    # If closed (cleared_and_issued), same serial can be scanned again
    item = NcmItem.objects.get(ncr_number=data["ncr_number"])
    item.status = NcmStatus.CLEARED_AND_ISSUED
    item.save(update_fields=["status"])

    re_resp = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "serial_number": "SN-77100",
            "part_number": "PA-8840-E",
            "defect_category": "Surface Defect & Porosity",
            "severity": "Minor",
        },
        format="json",
    )
    assert re_resp.status_code == 201
    assert re_resp.json()["ncr_number"] == f"NCR-{year}-0002"
    assert re_resp.json()["urgent_escalated"] is False


def test_concurrent_inward_scans_produce_unique_ncr_numbers(tmp_path):
    """Verify concurrent inward scans allocate strictly unique NCR numbers without collisions."""
    db_file = str(tmp_path / "concurrent_test.sqlite3")
    script = """
import json
import os
from concurrent.futures import ThreadPoolExecutor
import django

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
django.setup()

from django.core.management import call_command
from django.db import connections
from django.utils import timezone
from apps.common.context import NcmContext
from apps.common.models import NcmRole
from apps.ncr.services import DuplicateOpenNcrError, inward_scan_register

call_command("migrate", verbosity=0)
with connections["default"].cursor() as cursor:
    cursor.execute("PRAGMA journal_mode=WAL;")
    cursor.execute("PRAGMA busy_timeout=30000;")
connections.close_all()

ctx = NcmContext(
    user_id=501,
    username="scan.concurrent",
    ncm_role=NcmRole.SCANNER,
    plant_id="plant-1",
    badge_id="SC-501",
)

def _worker(idx: int) -> str:
    connections.close_all()
    try:
        item = inward_scan_register(
            ctx=ctx,
            data={
                "serial_number": f"SN-CONC-{idx:03d}",
                "part_number": "PA-8840-E",
                "severity": "Major",
                "defect_category": "Dimensional Variance",
            },
        )
        return item.ncr_number
    finally:
        connections.close_all()

with ThreadPoolExecutor(max_workers=6) as pool:
    ncr_numbers = list(pool.map(_worker, range(1, 9)))

assert len(ncr_numbers) == 8, ncr_numbers
assert len(set(ncr_numbers)) == 8, ncr_numbers
year = timezone.now().year
assert sorted(ncr_numbers) == [f"NCR-{year}-{i:04d}" for i in range(1, 9)], ncr_numbers

def _same_serial_worker(_idx: int) -> str:
    connections.close_all()
    try:
        item = inward_scan_register(
            ctx=ctx,
            data={
                "serial_number": "SN-RACE-DUP",
                "part_number": "PA-8840-E",
                "severity": "Major",
                "defect_category": "Dimensional Variance",
            },
        )
        return f"ok:{item.ncr_number}"
    except DuplicateOpenNcrError:
        return "conflict"
    finally:
        connections.close_all()

with ThreadPoolExecutor(max_workers=4) as pool:
    race_results = list(pool.map(_same_serial_worker, range(4)))

assert sum(1 for r in race_results if r.startswith("ok:")) == 1, race_results
assert sum(1 for r in race_results if r == "conflict") == 3, race_results
print("CONCURRENT_OK")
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
    assert "CONCURRENT_OK" in proc.stdout


@pytest.mark.django_db
def test_ncr_list_detail_filters_ageing_plant_scoping_and_soft_delete(
    api_client, jwt_factory
):
    call_command("seed_masterdata")
    _assign(201, "coord.p1", NcmRole.NCM_COORDINATOR, "plant-1")
    _assign(202, "coord.p2", NcmRole.NCM_COORDINATOR, "plant-2")

    ctx_p1 = NcmContext(
        user_id=301,
        username="scan.p1",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-301",
    )
    ctx_p2 = NcmContext(
        user_id=302,
        username="scan.p2",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-2",
        badge_id="SC-302",
    )

    item1 = inward_scan_register(
        ctx=ctx_p1,
        data={
            "serial_number": "SN-F01",
            "part_number": "PA-8840-E",
            "line_id": "line-mf04",
            "severity": SeverityLevel.CRITICAL,
            "defect_category": "Electrical & Insulation Fail",
            "defect_description": "Gate driver arc",
        },
    )
    # Backdate item1 quarantine_timestamp by 5.5 hours for ageing_hours & date filter checks
    NcmItem.objects.filter(pk=item1.pk).update(
        quarantine_timestamp=timezone.now() - timedelta(hours=5, minutes=30)
    )

    item2 = inward_scan_register(
        ctx=ctx_p1,
        data={
            "serial_number": "SN-F02",
            "part_number": "ST-1100-W",
            "line_id": "line-mf01",
            "severity": SeverityLevel.MINOR,
            "defect_category": "Dimensional Variance",
            "defect_description": "Minor lamination burr",
        },
    )

    item_p2 = inward_scan_register(
        ctx=ctx_p2,
        data={
            "serial_number": "SN-P2-01",
            "part_number": "PA-8840-E",
            "severity": SeverityLevel.MAJOR,
            "defect_category": "Dimensional Variance",
        },
    )

    tok_p1 = jwt_factory(user_id=201, username="coord.p1", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok_p1}")

    # Plant-1 list excludes plant-2 item
    resp_list = api_client.get("/api/v1/ncm/items/")
    assert resp_list.status_code == 200
    assert resp_list.json()["count"] == 2
    returned_numbers = {r["ncr_number"] for r in resp_list.json()["results"]}
    assert returned_numbers == {item1.ncr_number, item2.ncr_number}

    # Cannot retrieve plant-2 item
    assert api_client.get(f"/api/v1/ncm/items/{item_p2.ncr_number}/").status_code == 404

    # Detail by ncr_number includes ageing_hours >= 5.4
    resp_detail = api_client.get(f"/api/v1/ncm/items/{item1.ncr_number}/")
    assert resp_detail.status_code == 200
    assert resp_detail.json()["ageing_hours"] >= 5.4

    # Filters: severity, line_id, category, search, date range
    assert (
        api_client.get("/api/v1/ncm/items/?severity=Critical").json()["count"] == 1
    )
    assert (
        api_client.get("/api/v1/ncm/items/?line_id=line-mf01").json()["count"] == 1
    )
    assert (
        api_client.get(
            "/api/v1/ncm/items/?product_category=Power+Electronics+%26+Inverters"
        ).json()["count"]
        == 1
    )
    assert (
        api_client.get("/api/v1/ncm/items/?search=lamination").json()["count"] == 1
    )
    yesterday = (timezone.now() - timedelta(hours=2)).date().isoformat()
    # item1 was 5.5 hours ago; if we filter date_from = 2h ago ISO, only item2 matches
    two_hours_ago = (timezone.now() - timedelta(hours=2)).isoformat()
    resp_date = api_client.get("/api/v1/ncm/items/", {"date_from": two_hours_ago})
    assert resp_date.json()["count"] == 1
    assert resp_date.json()["results"][0]["ncr_number"] == item2.ncr_number

    # Soft delete only; hard delete blocked
    assert api_client.delete(f"/api/v1/ncm/items/{item2.pk}/").status_code == 204
    assert NcmItem.objects.get(pk=item2.pk).active is False
    assert api_client.get("/api/v1/ncm/items/").json()["count"] == 1

    with pytest.raises(PermissionError):
        item1.delete()
