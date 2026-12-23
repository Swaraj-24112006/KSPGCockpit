import csv
import io
import tracemalloc
from datetime import timedelta
from decimal import Decimal
import pytest
from django.core.files.storage import FileSystemStorage
from django.core.management import call_command
from django.utils import timezone

from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.masterdata.models import ProductCategory
from apps.ncr.models import (
    DefectCategory,
    DispositionType,
    FinalDisposition,
    NcmItem,
    NcmStatus,
    SeverityLevel,
)
from apps.ncr.tests.test_step6_quality_signoff import VALID_PNG_DATA_URL
from apps.reports.models import NcrReportArtifact, ReportType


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
def test_pdf_reports_and_hold_tags_generated_at_every_status_with_versioning(
    api_client, jwt_factory, temp_storage
):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    qa_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    cft_tok = jwt_factory(user_id=12, username="cft.elena", plant_id="plant-1")
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert api_client.post("/api/v1/ncm/pin/", {"new_pin": "8842"}, format="json").status_code == 201

    # 1. inward_logged (by Scanner)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r_inw = api_client.post(
        "/api/v1/ncm/items/inward-scan/",
        {
            "qr_code": "VORTEX:SN-PDF-01:PA-8840-E:LOT-26A:PLANT1:MF04",
            "defect_category": DefectCategory.ELECTRICAL_INSULATION,
            "defect_description": "Arc flash fault during HiPot test",
            "severity": "Critical",
        },
        format="json",
    )
    assert r_inw.status_code == 201
    ncr_number = r_inw.json()["ncr_number"]

    def _assert_pdfs(expected_item_version: int, expected_artifact_version: int):
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
        rep = api_client.get(f"/api/v1/ncm/items/{ncr_number}/report.pdf")
        assert rep.status_code == 200
        rd = rep.json()
        assert rd["item_version"] == expected_item_version
        assert rd["artifact_version"] == expected_artifact_version
        assert rd["storage_key"].startswith(f"ncm/reports/{ncr_number}/report-")
        assert rd["url"].startswith("https://minio.local/presigned/reports/")
        rel = rd["storage_key"].removeprefix("ncm/")
        with temp_storage.open(rel, "rb") as f:
            assert f.read(5) == b"%PDF-"

        tag = api_client.get(f"/api/v1/ncm/items/{ncr_number}/hold-tag.pdf")
        assert tag.status_code == 200
        td = tag.json()
        assert td["artifact_version"] == expected_artifact_version
        assert td["storage_key"].startswith(f"ncm/reports/{ncr_number}/hold-tag-")
        rel_tag = td["storage_key"].removeprefix("ncm/")
        with temp_storage.open(rel_tag, "rb") as f:
            assert f.read(5) == b"%PDF-"

    # Status 1: inward_logged
    _assert_pdfs(1, 1)

    # Assign CFT -> cft_in_review (v2)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/cft-assignments/",
            {"members": [{"user_id": 12, "username": "cft.elena"}]},
            format="json",
        ).status_code
        == 200
    )
    _assert_pdfs(2, 2)

    # Inspection (v3) + CFT note (v4) -> cft_in_review
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/inspection/",
            {"version": 2, "measured_variance": "Insulation < 10 MOhm", "notes": "Failed HiPot"},
            format="json",
        ).status_code
        == 200
    )
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/cft-messages/",
            {"version": 3, "message": "Replace HV busbar insulator", "proposed_disposition": "rework"},
            format="json",
        ).status_code
        == 201
    )
    _assert_pdfs(4, 3)

    # Pending QA signoff (v5)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {cft_tok}")
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{ncr_number}/disposition/",
            {
                "version": 4,
                "type": "rework",
                "target_destination": "Rework Buffer · R-01 (Machining Bay)",
                "routing_instructions": "Re-pot insulator and re-test",
                "requires_capa_8d": True,
            },
            format="json",
        ).status_code
        == 200
    )
    _assert_pdfs(5, 4)

    # QA approved (v6)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post(
            f"/api/v1/ncm/items/{ncr_number}/signoff/",
            {
                "version": 5,
                "comments": "Approved for HV rework",
                "pin": "8842",
                "signature": VALID_PNG_DATA_URL,
            },
            format="json",
        ).status_code
        == 200
    )
    _assert_pdfs(6, 5)

    # Outward cleared_and_issued (v7)
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    assert (
        api_client.post(
            "/api/v1/ncm/gate/exit-scan/",
            {"identifier": ncr_number},
            format="json",
        ).status_code
        == 200
    )
    _assert_pdfs(7, 6)

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
    assert NcrReportArtifact.objects.filter(
        ncr_number=ncr_number, report_type=ReportType.NCR_REPORT
    ).count() == 6
    assert NcrReportArtifact.objects.filter(
        ncr_number=ncr_number, report_type=ReportType.HOLD_TAG
    ).count() == 6
    assert AuditLog.objects.filter(entity_id=ncr_number, action="REPORT_GENERATED").count() == 6

    # Redirect query param returns 302 to presigned URL (Coordinator only)
    r_redir = api_client.get(f"/api/v1/ncm/items/{ncr_number}/report.pdf?redirect=1")
    assert r_redir.status_code == 302
    assert r_redir["Location"].startswith("https://minio.local/presigned/reports/")


@pytest.mark.django_db
def test_audit_csv_role_gating_columns_and_10k_streaming(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER)
    _assign(11, "qa.sarah", NcmRole.QA)
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER)
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)

    # Scanner, CFT Member, and QA denied CSV export (ONLY NCM Coordinator allowed)
    for uid, uname in ((10, "scan.marcus"), (11, "qa.sarah"), (12, "cft.elena")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert api_client.get("/api/v1/ncm/export/audit.csv").status_code == 403

    # Bulk insert 10,000 NCR rows for streaming test
    now = timezone.now()
    bulk_items = [
        NcmItem(
            ncr_number=f"NCR-2026-{i:05d}",
            qr_code=f"VORTEX:SN-10K-{i:05d}:PA-8840-E",
            serial_number=f"SN-10K-{i:05d}",
            part_number="PA-8840-E",
            part_name="800V SiC Power Inverter Enclosure",
            product_category=ProductCategory.POWER_ELECTRONICS,
            lot_batch="LOT-2026-10K",
            plant_id="plant-1",
            plant_name="Vortex Central Manufacturing Facility",
            line_id="line-mf04",
            line_name="MF-04 HV Cell Busbar Laser Weld",
            quarantine_location="Bay A · Rack 01 (HV Isolation Cage)",
            quarantine_timestamp=now - timedelta(hours=i % 72),
            quarantined_by="scan.marcus (scanner)",
            defect_category=DefectCategory.DIMENSIONAL_VARIANCE,
            defect_code="DEF-DIM-10",
            defect_description="Stream benchmark item",
            severity=SeverityLevel.CRITICAL if i % 10 == 0 else SeverityLevel.MAJOR,
            status=NcmStatus.INWARD_LOGGED,
            unit_value_usd=Decimal("1450.00"),
            urgent_escalated=(i % 10 == 0),
        )
        for i in range(1, 10001)
    ]
    NcmItem.objects.bulk_create(bulk_items, batch_size=1000)

    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")

    # Column selection + filtering
    resp_cols = api_client.get(
        "/api/v1/ncm/export/audit.csv?columns=ncr_number,serial_number,severity&severity=Critical"
    )
    assert resp_cols.status_code == 200
    assert resp_cols.streaming is True
    chunks_filtered = list(resp_cols.streaming_content)
    assert len(chunks_filtered) == 1001  # 1 header + 1,000 Critical rows
    text_filtered = b"".join(chunks_filtered).decode("utf-8-sig")
    parsed = list(csv.reader(io.StringIO(text_filtered)))
    assert parsed[0] == ["NCR ID", "Serial Number", "Severity Level"]
    assert len(parsed) == 1001

    # Stream all 10,000 rows without buffering the full response inside the generator
    tracemalloc.start()
    resp_10k = api_client.get("/api/v1/ncm/export/audit.csv?columns=ncr_number,serial_number,status")
    assert resp_10k.status_code == 200
    assert resp_10k.streaming is True
    row_count = 0
    for chunk in resp_10k.streaming_content:
        assert isinstance(chunk, bytes)
        row_count += 1
    current_mem, peak_mem = tracemalloc.get_traced_memory()
    tracemalloc.stop()

    assert row_count == 10001  # header + 10,000 streamed chunks
    # Sanity bound: streaming 10k rows should stay well under 30 MiB peak traced Python memory
    assert peak_mem < 30 * 1024 * 1024


@pytest.mark.django_db
def test_analytics_endpoints_pareto_cost_dwell_and_repeat_defects(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(14, "coord.rajiv", NcmRole.NCM_COORDINATOR)
    coord_tok = jwt_factory(user_id=14, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")

    now = timezone.now()
    items = [
        NcmItem.objects.create(
            ncr_number="NCR-2026-9001",
            qr_code="QR-1",
            serial_number="SN-AN-1",
            part_number="PA-8840-E",
            part_name="Inverter",
            product_category=ProductCategory.POWER_ELECTRONICS,
            plant_id="plant-1",
            line_id="line-mf04",
            line_name="MF-04 HV Cell Busbar Laser Weld",
            quarantine_timestamp=now - timedelta(hours=2),
            defect_category=DefectCategory.WELDING_LASER_BONDING,
            severity=SeverityLevel.MAJOR,
            status=NcmStatus.PENDING_QA_SIGNOFF,
            unit_value_usd=Decimal("1450.00"),
        ),
        NcmItem.objects.create(
            ncr_number="NCR-2026-9002",
            qr_code="QR-2",
            serial_number="SN-AN-2",
            part_number="PA-8840-E",
            part_name="Inverter",
            product_category=ProductCategory.POWER_ELECTRONICS,
            plant_id="plant-1",
            line_id="line-mf04",
            line_name="MF-04 HV Cell Busbar Laser Weld",
            quarantine_timestamp=now - timedelta(hours=30),
            defect_category=DefectCategory.WELDING_LASER_BONDING,
            severity=SeverityLevel.CRITICAL,
            status=NcmStatus.CFT_IN_REVIEW,
            unit_value_usd=Decimal("1450.00"),
        ),
        NcmItem.objects.create(
            ncr_number="NCR-2026-9003",
            qr_code="QR-3",
            serial_number="SN-AN-3",
            part_number="ST-1100-W",
            part_name="Stator",
            product_category=ProductCategory.STATOR_ROTOR,
            plant_id="plant-1",
            line_id="line-mf01",
            line_name="MF-01 Stator Stamping & Winding",
            quarantine_timestamp=now - timedelta(hours=55),
            defect_category=DefectCategory.DIMENSIONAL_VARIANCE,
            severity=SeverityLevel.MINOR,
            status=NcmStatus.INWARD_LOGGED,
            unit_value_usd=Decimal("680.00"),
        ),
    ]
    FinalDisposition.objects.create(
        ncr_item=items[0],
        disposition_type=DispositionType.REWORK,
        target_destination="Rework Bay",
        estimated_cost=Decimal("250.00"),
    )
    FinalDisposition.objects.create(
        ncr_item=items[1],
        disposition_type=DispositionType.SCRAP,
        target_destination="Scrap Cage",
        estimated_cost=Decimal("1450.00"),
    )

    r_sum = api_client.get("/api/v1/ncm/analytics/summary/")
    assert r_sum.status_code == 200
    data = r_sum.json()

    buckets = {b["key"]: b["count"] for b in data["buckets"]}
    assert buckets == {
        "fresh_lt_4h": 1,
        "review_4_24h": 0,
        "warning_24_48h": 1,
        "stagnant_gt_48h": 1,
    }

    assert data["pareto"][0]["defect_category"] == DefectCategory.WELDING_LASER_BONDING
    assert data["pareto"][0]["count"] == 2
    assert data["pareto"][1]["cumulative_percentage"] == 100.0

    cost_mf04 = next(l for l in data["lines"] if l["line_id"] == "line-mf04")
    assert cost_mf04["scrap_count"] == 1
    assert cost_mf04["rework_count"] == 1
    assert cost_mf04["scrap_cost_usd"] == "1450.00"
    assert cost_mf04["rework_cost_usd"] == "250.00"

    assert len(data["repeat_defects"]) == 1
    assert data["repeat_defects"][0]["line_id"] == "line-mf04"
    assert data["repeat_defects"][0]["count"] == 2

    # Individual endpoints also return 200
    for ep in (
        "ageing-buckets",
        "dwell-by-category",
        "defect-pareto",
        "cost-by-line",
        "repeat-defect-lines",
    ):
        assert api_client.get(f"/api/v1/ncm/analytics/{ep}/").status_code == 200
