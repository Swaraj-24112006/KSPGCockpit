"""Comprehensive offline test suite for executive_mis."""
from __future__ import annotations

import io
import json
import sqlite3
import tempfile
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import MagicMock, patch

import openpyxl
import jwt
from botocore.exceptions import ClientError
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import Group, Permission
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.test import Client, TestCase, override_settings

from executive_mis import services
from executive_mis.constants import get_plant_today_iso
from executive_mis.excel_io import write_sheets_of_aoa_to_xlsx_bytes
from executive_mis.models import (
    CrmRolloverOutput,
    DailyPlanEntry,
    DashboardCallout,
    DashboardSnapshot,
    Deviation4M,
    InputFileUpload,
    ManpowerAction,
    MisUserScope,
    ReportingPeriod,
    TodayEscalation,
    WorkflowAuditLog,
)
from executive_mis.storage import MisObjectStorage, reset_mis_storage_singleton

User = get_user_model()


def _xlsx_bytes(sheets):
    return write_sheets_of_aoa_to_xlsx_bytes(sheets)


def _uploaded(name: str, data: bytes) -> SimpleUploadedFile:
    return SimpleUploadedFile(
        name,
        data,
        content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    )


def _build_fixture_workbooks(price_p1: float = 1000.0):
    """Build minimal in-memory Excel workbooks covering every slot."""
    cal = _xlsx_bytes([
        ("Calendar", [
            ["Date", "Is_Working", "Week no"],
            ["2026-12-01", 1, "WK01"],
            ["2026-12-02", 1, "WK01"],
            ["2026-12-03", 1, "WK01"],
            ["2026-12-08", 1, "WK02"],
            ["2026-12-09", 1, "WK02"],
        ]),
    ])
    # CRM has BOTH Plan and CB rows with DIFFERENT numbers to verify Plan (not CB) is used
    crm = _xlsx_bytes([
        ("CWA Line 1", [
            ["Part no.", "Description", "Prodn/ shift", "WK01", "WK02"],
            ["70010451", "CWA 400 Pump", "Plan", 600, 600],
            ["", "", "Act", 0, 0],
            ["", "", "CB", 9999, 9999],
        ]),
        ("CNC Line 1", [
            ["Part no.", "Description", "Prodn/ shift", "WK01", "WK02"],
            ["80090111", "Machined Housing", "Plan", 500, 500],
            ["", "", "CB", 8888, 8888],
        ]),
    ])
    demand = _xlsx_bytes([
        ("Demand", [
            ["Part #", "Products", "Mini Factory", "Dec Production plan", "Target 100%"],
            ["70010451", "CWA 400 Pump", "MF1", 1200, 1200],
            ["70030511", "EGR Valve", "MF2", 900, 900],
            ["80090111", "Machined Housing", "Machining", 1000, 1000],
        ]),
    ])
    exchange = _xlsx_bytes([
        ("Exchange_Rate", [
            ["Currency", "Rate_INR"],
            ["EUR", 91.5],
            ["USD", 84.2],
        ]),
    ])
    master = _xlsx_bytes([
        ("Master", [
            ["Part #", "Description", "Line", "Minifactory"],
            ["70010451", "CWA 400 Pump", "CWA Line 1", "MF1"],
            ["70030511", "EGR Valve", "EGR Line 1", "MF2"],
            ["80090111", "Machined Housing", "CNC Line 1", "Machining"],
        ]),
    ])
    mb51 = _xlsx_bytes([
        ("MB51", [
            ["Posting Date", "Material", "Material Description", "Movement type", "Quantity in UnE"],
            ["2026-12-01", "70010451", "CWA 400 Pump", 101, 210],
            ["2026-12-01", "70010451", "CWA 400 Pump", 102, 10],
            ["2026-12-08", "70010451", "CWA 400 Pump", 101, 150],
            ["2026-12-01", "70030511", "EGR Valve", 101, 120],
            ["2026-12-01", "9100401", "Stator Coil", 101, 300],
        ]),
    ])
    mb52 = _xlsx_bytes([
        ("MB52", [
            ["Material", "Unrestricted", "In Quality Insp.", "Blocked"],
            ["9100401", 800, 200, 50],
        ]),
    ])
    price = _xlsx_bytes([
        ("Price", [
            ["Part #", "Product name", "Sales price / Unit"],
            ["70010451", "CWA 400 Pump", price_p1],
            ["70030511", "EGR Valve", 2000],
            ["70040999", "Unpriced Bracket", 0],
        ]),
    ])
    prod_plan = _xlsx_bytes([
        ("MF1", [
            ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"],
            ["2026-12-01", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 80, 70, 50, 200],
            ["2026-12-08", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 100, 100, 100, 300],
            ["2026-12-01", "MF1", "CWA Line 1", "70040999", "Unpriced Bracket", 10, 10, 10, 30],
        ]),
        ("MF2", [
            ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"],
            ["2026-12-01", "MF2", "EGR Line 1", "70030511", "EGR Valve", 50, 50, 50, 150],
        ]),
    ])
    rmpm = _xlsx_bytes([
        ("Daily_Plan", [
            ["Sr. No", "Part Number", "Part Description", "Supplier", "Project", "Month Commitment",
             "Plant Stock", "Stock / Sub-Note", "Remark", "Reason", "Action Plan", "Responsible / Support",
             "2026-12-01", "2026-12-02"],
            [1, "9100401", "Stator Coil", "Valeo", "CWA 400", 5000, 500, "OK", "Critical", "Delay", "Expedite", "SCM", 250, 250],
        ]),
        ("Additional_Critical_Parts", [
            ["OTHER CRITICAL PARTS"],
            ["Dec 2026"],
            ["Part Number", "Part Description", "Supplier", "Current Stock", "ETA / Supply Status & Remarks", "Status"],
            ["9200101", "Cover Plate", "Endurance", 400, "In transit", "Critical"],
        ]),
        ("Hyundai_Stock", [
            ["HYUNDAI STOCK"],
            ["Threshold"],
            ["Project / Customer", "HMI / Hitro Stock", "Transit Stock", "Daily Requirement"],
            ["Hyundai Creta", 2000, 1000, 500],
        ]),
        ("Solean_Stock", [
            ["SOLEAN STOCK"],
            ["Dec 2026"],
            ["Supplier", "Part / Item", "Stock at Solean", "Monthly Receipt", "Remarks"],
            ["SOLEAN Hub", "70010451 Kit", 1200, 2000, "Buffer OK"],
        ]),
    ])
    mp_req = _xlsx_bytes([
        ("Requirement", [
            ["MANPOWER REQUIREMENT PLAN — 2026"],
            ["Mini Factory", "Nov 2026", "Dec 2026"],
            ["MF1", 10, 12],
            ["MF2", 8, 9],
            ["Machining", 6, 7],
        ]),
    ])
    mp_mf1 = _xlsx_bytes([
        ("Attendance", [
            ["S.No", "Emp. No.", "Employee Name", "Category", "2026-12-01", "2026-12-02", "2026-12-03"],
            [1, "E1001", "Amit Patil", "On-Roll", "1", "1", "1"],
            [2, "E1002", "Sagar Kadam", "Contract", "A1", "A1", "A1"],
        ]),
    ])
    mp_mc = _xlsx_bytes([
        ("Attendance", [
            ["S.No", "Emp. No.", "Employee Name", "Category", "2026-12-01", "2026-12-02"],
            [1, "E4001", "Dattatray Mule", "On-Roll", "2", "OFF"],
        ]),
    ])
    return {
        "Calendar.xlsx": ("Input/Calendar.xlsx", cal),
        "CRM.xlsx": ("Input/CRM.xlsx", crm),
        "Demand.xlsx": ("Input/Demand.xlsx", demand),
        "Exchange Rate.xlsx": ("Input/Exchange Rate.xlsx", exchange),
        "Master.xlsx": ("Input/Master.xlsx", master),
        "Mb51.xlsx": ("Input/Mb51.xlsx", mb51),
        "MB52.xlsx": ("Input/MB52.xlsx", mb52),
        "Price.xlsx": ("Input/Price.xlsx", price),
        "Production Plan.xlsx": ("Input/Production Plan.xlsx", prod_plan),
        "Critical_RMPM_Input.xlsx": ("Input/Critical_RMPM_Input.xlsx", rmpm),
        "Manpower Requirement.xlsx": ("Input/Manpower Data/Manpower Requirement.xlsx", mp_req),
        "MF1_Att.xlsx": ("Input/Manpower Data/MF1/MF1_Att.xlsx", mp_mf1),
        "MC_Att.xlsx": ("Input/Manpower Data/Machining/MC_Att.xlsx", mp_mc),
    }


class MisBaseTestCase(TestCase):
    def setUp(self):
        super().setUp()
        self._tmpdir = tempfile.TemporaryDirectory()
        self._override = override_settings(
            MIS_STORAGE_BACKEND="local",
            MIS_LOCAL_STORAGE_DIR=self._tmpdir.name,
            MIS_ENFORCE_AUTH=True,
            MIS_ALLOW_ANONYMOUS_READ=False,
            MIS_REQUIRE_CSRF=False,
            MIS_PASSWORD_REQUIRED_AUTH=False,
            ADMIN_PASSCODE="",
        )
        self._override.enable()
        reset_mis_storage_singleton()
        call_command("setup_mis_roles", verbosity=0, stdout=io.StringIO())

    def tearDown(self):
        reset_mis_storage_singleton()
        self._override.disable()
        self._tmpdir.cleanup()
        super().tearDown()

    def _create_user_with_role(self, username, password, role=None, mf="ALL", group_names=(), superuser=False):
        if superuser:
            u = User.objects.create_superuser(username=username, email=f"{username}@t.local", password=password)
        else:
            u = User.objects.create_user(username=username, email=f"{username}@t.local", password=password)
        if role:
            MisUserScope.objects.create(
                user=u, full_name=f"{username} Name", role=role, assigned_mf=mf, assigned_shift="ALL"
            )
        for gn in group_names:
            u.groups.add(Group.objects.get(name=gn))
        return u

    def _login_bearer(self, username, password, shift=None):
        body = {"username": username, "password": password}
        if shift:
            body["shift"] = shift
        resp = self.client.post("/api/auth/login", data=json.dumps(body), content_type="application/json")
        return resp

    def _upload_full_folder(self, auth_headers=None, period="2026-12", price_p1=1000.0):
        fixtures = _build_fixture_workbooks(price_p1=price_p1)
        files = []
        rel_paths = []
        for fname, (rel_p, raw) in fixtures.items():
            files.append(_uploaded(fname, raw))
            rel_paths.append(rel_p)
        # Add an unrelated file that should be skipped
        files.append(SimpleUploadedFile("notes.txt", b"hello", content_type="text/plain"))
        rel_paths.append("Input/notes.txt")
        return self.client.post(
            "/api/upload_input_files",
            data={
                "period": period,
                "relPaths": json.dumps(rel_paths),
                "files": files,
            },
            **(auth_headers or {}),
        )


class FreshDbAndPeriodIsolationTests(MisBaseTestCase):
    def test_fresh_db_auth_viewer_and_period_isolation(self):
        # 1. Fresh DB unauthenticated -> 401
        r_anon = self.client.get("/api/data?period=2026-12")
        self.assertEqual(r_anon.status_code, 401)

        # 2. Unmapped viewer gets 200 with empty arrays and 4 missing core files
        viewer = self._create_user_with_role("viewer1", "pass1234", group_names=("MIS_Executive_Viewer",))
        self.client.force_login(viewer)
        r_data = self.client.get("/api/data?period=2026-12")
        self.assertEqual(r_data.status_code, 200)
        d = r_data.json()
        self.assertEqual(d["products"], [])
        self.assertEqual(d["daily_events"], [])
        self.assertEqual(len(d["meta"]["missing_files"]), 4)
        self.assertEqual(len(d["meta"]["missing_required_files"]), 4)
        self.assertEqual(d["meta"]["default_ref_date"], "")

        # 3. Viewer gets 403 on periods/create
        r_create_denied = self.client.post(
            "/api/periods/create",
            data=json.dumps({"period": "2027-01"}),
            content_type="application/json",
        )
        self.assertEqual(r_create_denied.status_code, 403)

        # 4. Uploader can create 2027-01 and months stay isolated
        uploader = self._create_user_with_role("ppc1", "pass1234", group_names=("MIS_PPC_Planner",))
        self.client.force_login(uploader)
        r_create = self.client.post(
            "/api/periods/create",
            data=json.dumps({"period": "2027-01"}),
            content_type="application/json",
        )
        self.assertEqual(r_create.status_code, 200)
        self.assertEqual(r_create.json()["period"]["period_ym"], "2027-01")

        # Bad period format -> 400
        r_bad = self.client.post(
            "/api/periods/create",
            data=json.dumps({"period": "2027-99"}),
            content_type="application/json",
        )
        self.assertEqual(r_bad.status_code, 400)


class FolderUploadRolloverAndDownloadTests(MisBaseTestCase):
    def test_folder_upload_11_card_grid_crm_rollover_and_download(self):
        admin = self._create_user_with_role("admin1", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        self.client.force_login(admin)

        # Create 2027-01 first to check isolation
        self.client.post("/api/periods/create", data=json.dumps({"period": "2027-01"}), content_type="application/json")

        res = self._upload_full_folder(period="2026-12")
        self.assertEqual(res.status_code, 200, res.content)
        body = res.json()
        self.assertTrue(body["ok"])
        self.assertEqual(body["uploaded_count"], 13)
        self.assertEqual(body["skipped_count"], 1)
        self.assertEqual(body["skipped"][0]["original"], "notes.txt")

        # Verify nested manpower routing
        saved_paths = {u["savedAs"] for u in body["uploaded"]}
        self.assertIn("Manpower Data/MF1/MF1_Att.xlsx", saved_paths)
        self.assertIn("Manpower Data/Machining/MC_Att.xlsx", saved_paths)

        # Verify 11-card grid & human label (never filesystem path)
        r_status = self.client.get("/api/input_files?period=2026-12")
        self.assertEqual(r_status.status_code, 200)
        st = r_status.json()
        self.assertEqual(len(st["standard_inputs"]), 11)
        self.assertTrue(all(card["present"] for card in st["standard_inputs"]))
        self.assertNotIn("/", st["folder"])
        self.assertIn("Dec 2026", st["folder"])
        mp_map = {u["unit"]: u["count"] for u in st["manpower_units"]}
        self.assertEqual(mp_map["MF1"], 1)
        self.assertEqual(mp_map["Machining"], 1)

        # Verify CRM Rollover Output used Plan (600) NOT CB (9999), and computed carryover!
        crm_out = CrmRolloverOutput.objects.get(period_ym="2026-12")
        self.assertEqual(crm_out.row_count, 2)
        p1_row = next(r for r in crm_out.summary_rows_json if r["Part no."] == "70010451")
        # WK01 base=600, actual=210-10=200 => delta=400 => WK02 carryover=400, adj=1000
        self.assertEqual(p1_row["W1_Base_Plan"], 600.0)
        self.assertEqual(p1_row["W1_Actual"], 200.0)
        self.assertEqual(p1_row["W2_Carryover"], 400.0)
        self.assertEqual(p1_row["W2_Adj_Plan"], 1000.0)

        # Verify CRM rollover xlsx download
        r_crm_dl = self.client.get("/api/crm/download_xlsx?period=2026-12")
        self.assertEqual(r_crm_dl.status_code, 200)
        wb_dl = openpyxl.load_workbook(io.BytesIO(r_crm_dl.content))
        self.assertEqual(wb_dl.sheetnames, ["Weekly_Rollover_Plan", "Daily_Distributed_Plan"])

        # Verify raw input file download & path traversal rejection
        r_dl = self.client.get("/api/download_input_file?period=2026-12&path=Mb51.xlsx")
        self.assertEqual(r_dl.status_code, 200)
        self.assertGreater(len(r_dl.content), 100)
        r_trav = self.client.get("/api/download_input_file?period=2026-12&path=../secret.xlsx")
        self.assertEqual(r_trav.status_code, 400)

        # Verify 2027-01 stays empty (strict month isolation)
        r_jan = self.client.get("/api/data?period=2027-01")
        self.assertEqual(r_jan.status_code, 200)
        self.assertEqual(r_jan.json()["products"], [])
        self.assertFalse(CrmRolloverOutput.objects.filter(period_ym="2027-01").exists())


class PerFileRbacAndMonolithSafetyTests(MisBaseTestCase):
    def test_per_file_upload_rbac_and_monolith_group_preservation(self):
        fixtures = _build_fixture_workbooks()

        # 1. SAP uploader can upload MB51, gets 403 on Price
        sap_user = self._create_user_with_role("sap_u", "pass1234", group_names=("MIS_SAP_Inventory_Uploader",))
        self.client.force_login(sap_user)

        r_ok = self.client.post(
            "/api/upload_input_files",
            data={"period": "2026-12", "files": [_uploaded("Mb51.xlsx", fixtures["Mb51.xlsx"][1])]},
        )
        self.assertEqual(r_ok.status_code, 200)

        r_deny = self.client.post(
            "/api/upload_input_files",
            data={"period": "2026-12", "files": [_uploaded("Price.xlsx", fixtures["Price.xlsx"][1])]},
        )
        self.assertEqual(r_deny.status_code, 403)
        self.assertEqual(len(r_deny.json()["denied_files"]), 1)

        # 2. User with MIS_MF1_Supervisor + direct upload_demand permission can upload both
        combo_user = self._create_user_with_role("combo_u", "pass1234", group_names=("MIS_MF1_Supervisor",))
        demand_perm = Permission.objects.get(content_type__app_label="executive_mis", codename="upload_demand")
        combo_user.user_permissions.add(demand_perm)
        self.client.force_login(combo_user)

        r_combo = self.client.post(
            "/api/upload_input_files",
            data={
                "period": "2026-12",
                "relPaths": json.dumps(["Manpower Data/MF1/MF1_Att.xlsx", "Demand.xlsx"]),
                "files": [
                    _uploaded("MF1_Att.xlsx", fixtures["MF1_Att.xlsx"][1]),
                    _uploaded("Demand.xlsx", fixtures["Demand.xlsx"][1]),
                ],
            },
        )
        self.assertEqual(r_combo.status_code, 200, r_combo.content)
        self.assertEqual(r_combo.json()["uploaded_count"], 2)

        # 3. setup_mis_roles preserves non-MIS permissions on existing groups
        admin_group = Group.objects.get(name="MIS_Admin")
        non_mis_perm = Permission.objects.get(content_type__app_label="auth", codename="view_user")
        admin_group.permissions.add(non_mis_perm)
        call_command("setup_mis_roles", verbosity=0)
        self.assertTrue(admin_group.permissions.filter(pk=non_mis_perm.pk).exists())


class ValidationAndRollbackTests(MisBaseTestCase):
    def test_bad_excel_rejected_and_version_rollback_works(self):
        admin = self._create_user_with_role("admin2", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        self.client.force_login(admin)

        self._upload_full_folder(period="2026-12", price_p1=1000.0)
        v1_price = InputFileUpload.objects.get(period_ym="2026-12", file_slot="price", is_active=True)

        # Bad Price.xlsx (wrong headers) -> 400 and live snapshot unchanged
        bad_price = _xlsx_bytes([("Sheet1", [["Foo", "Bar"], [1, 2]])])
        r_bad = self.client.post(
            "/api/upload_input_files",
            data={"period": "2026-12", "files": [_uploaded("Price.xlsx", bad_price)]},
        )
        self.assertEqual(r_bad.status_code, 400)
        snap = DashboardSnapshot.objects.get(period_ym="2026-12")
        p1 = next(p for p in snap.payload["products"] if p["part"] == "70010451")
        self.assertEqual(p1["unit_price"], 1000.0)

        # Upload v2 Price.xlsx with updated rate 1550
        v2_bytes = _build_fixture_workbooks(price_p1=1550.0)["Price.xlsx"][1]
        r_v2 = self.client.post(
            "/api/upload_input_files",
            data={"period": "2026-12", "files": [_uploaded("Price.xlsx", v2_bytes)]},
        )
        self.assertEqual(r_v2.status_code, 200)
        self.assertEqual(InputFileUpload.objects.filter(period_ym="2026-12", file_slot="price").count(), 2)
        v1_price.refresh_from_db()
        self.assertFalse(v1_price.is_active)
        snap.refresh_from_db()
        p1_v2 = next(p for p in snap.payload["products"] if p["part"] == "70010451")
        self.assertEqual(p1_v2["unit_price"], 1550.0)

        # Rollback to v1 -> snapshot reverts to 1000.0
        services.rollback_upload_version(v1_price.id, user=admin)
        v1_price.refresh_from_db()
        self.assertTrue(v1_price.is_active)
        snap.refresh_from_db()
        p1_rb = next(p for p in snap.payload["products"] if p["part"] == "70010451")
        self.assertEqual(p1_rb["unit_price"], 1000.0)


class CrudOperationsTests(MisBaseTestCase):
    def test_4m_callout_and_manpower_action_crud(self):
        admin = self._create_user_with_role("admin3", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        self.client.force_login(admin)
        self._upload_full_folder(period="2026-12")

        # 4M CRUD
        r_save = self.client.post(
            "/api/save_4m",
            data=json.dumps({
                "period": "2026-12",
                "Entry_ID": "DEV_TEST_1",
                "Key": "PART::MF1::70010451",
                "Level": "PART",
                "Mini Factory": "MF1",
                "Product Number": "70010451",
                "Product Name": "CWA 400 Pump",
                "4M Category": "Machine",
                "Issues": "Spindle vibration",
                "Action Taken": "Bearing replaced",
                "Responsible": "Maint Lead",
                "Target Date": "2026-12-10",
                "Recoverable": "Yes",
                "Escalation": "Plant Head",
                "Status": "Open",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_save.status_code, 200)
        self.assertEqual(Deviation4M.objects.filter(period_ym="2026-12", entry_id="DEV_TEST_1").count(), 1)
        self.assertTrue(
            InputFileUpload.objects.filter(period_ym="2026-12", file_slot="generated_4m_log", is_generated=True, is_active=True).exists()
        )
        r_del = self.client.post(
            "/api/delete_4m",
            data=json.dumps({"period": "2026-12", "Entry_ID": "DEV_TEST_1"}),
            content_type="application/json",
        )
        self.assertEqual(r_del.status_code, 200)
        self.assertEqual(Deviation4M.objects.filter(period_ym="2026-12", entry_id="DEV_TEST_1").count(), 0)

        # Callout CRUD
        r_co = self.client.post(
            "/api/save_callout",
            data=json.dumps({
                "period": "2026-12",
                "id": "CO_TEST_1",
                "section": "chart-deu-plant",
                "mf": "MF1",
                "line": "CWA Line 1",
                "date": "2026-12-08",
                "text": "Recovered shift loss",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_co.status_code, 200)
        self.assertEqual(DashboardCallout.objects.filter(period_ym="2026-12", callout_id="CO_TEST_1").count(), 1)
        r_co_del = self.client.post(
            "/api/delete_callout",
            data=json.dumps({"period": "2026-12", "id": "CO_TEST_1"}),
            content_type="application/json",
        )
        self.assertEqual(r_co_del.status_code, 200)
        self.assertEqual(DashboardCallout.objects.filter(period_ym="2026-12").count(), 0)

        # Manpower Action CRUD
        r_mp = self.client.post(
            "/api/save_manpower_action",
            data=json.dumps({
                "period": "2026-12",
                "emp_uid": "MF1::E1002",
                "unit": "MF1",
                "emp_no": "E1002",
                "hr_status": "Warning Issued",
                "supervisor_action": "Counselled operator",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_mp.status_code, 200)
        d = self.client.get("/api/data?period=2026-12").json()
        self.assertEqual(d["manpower_actions"]["MF1::E1002"]["hr_status"], "Warning Issued")
        emp = next(e for e in d["manpower"]["employees"] if e["uid"] == "MF1::E1002")
        self.assertEqual(emp["hr_status"], "Warning Issued")


class MinioClientTests(TestCase):
    @patch("executive_mis.storage.boto3.client")
    def test_minio_bucket_autocreate_and_roundtrip(self, mock_boto_client):
        store_mem = {}
        fake_s3 = MagicMock()
        not_found = ClientError(
            {"Error": {"Code": "404", "Message": "Not Found"}, "ResponseMetadata": {"HTTPStatusCode": 404}},
            "HeadBucket",
        )
        fake_s3.head_bucket.side_effect = not_found

        def fake_put_object(Bucket, Key, Body, ContentType):
            store_mem[(Bucket, Key)] = Body

        def fake_get_object(Bucket, Key):
            return {"Body": io.BytesIO(store_mem[(Bucket, Key)])}

        fake_s3.put_object.side_effect = fake_put_object
        fake_s3.get_object.side_effect = fake_get_object
        mock_boto_client.return_value = fake_s3

        storage = MisObjectStorage(
            backend="minio",
            endpoint_url="http://127.0.0.1:9000",
            access_key="minioadmin",
            secret_key="minioadmin",
            bucket_name="executive-mis",
        )
        storage.put_bytes("daily-md-report/test1.xlsx", b"excel-bytes-1")
        storage.put_bytes("daily-md-report/test2.xlsx", b"excel-bytes-2")

        fake_s3.create_bucket.assert_called_once_with(Bucket="executive-mis")
        self.assertEqual(storage.get_bytes("daily-md-report/test1.xlsx"), b"excel-bytes-1")
        self.assertEqual(storage.get_bytes("daily-md-report/test2.xlsx"), b"excel-bytes-2")


class OpenModeAndDemoUserTests(MisBaseTestCase):
    def test_open_mode_with_csrf_checks_and_demo_user(self):
        with override_settings(
            MIS_ENFORCE_AUTH=False,
            MIS_REQUIRE_CSRF=False,
            MIS_PASSWORD_REQUIRED_AUTH=False,
        ):
            call_command("create_mis_demo_user", verbosity=0)
            csrf_client = Client(enforce_csrf_checks=True)

            # Anonymous read & upload succeed even with enforce_csrf_checks=True
            r_data = csrf_client.get("/api/data?period=2026-12")
            self.assertEqual(r_data.status_code, 200)
            r_files = csrf_client.get("/api/input_files?period=2026-12")
            self.assertEqual(r_files.status_code, 200)

            fixtures = _build_fixture_workbooks()
            r_up = csrf_client.post(
                "/api/upload_input_files",
                data={"period": "2026-12", "files": [_uploaded("Mb51.xlsx", fixtures["Mb51.xlsx"][1])]},
            )
            self.assertEqual(r_up.status_code, 200)

            # Demo user appears in auth/status -> login_users and logs in as DATA_ADMIN
            r_st = csrf_client.get("/api/auth/status")
            self.assertEqual(r_st.status_code, 200)
            usernames = [u["username"] for u in r_st.json()["login_users"]]
            self.assertIn("demo", usernames)

            r_login = csrf_client.post(
                "/api/auth/login",
                data=json.dumps({"username": "demo"}),
                content_type="application/json",
            )
            self.assertEqual(r_login.status_code, 200)
            self.assertEqual(r_login.json()["user"]["role"], "DATA_ADMIN")


class AuthLifecycleTests(MisBaseTestCase):
    def test_bootstrap_login_shift_users_and_logout(self):
        # 1. Bootstrap first-run Data Admin + seed plant roles
        r_boot = self.client.post(
            "/api/auth/bootstrap",
            data=json.dumps({
                "username": "data_admin",
                "full_name": "Plant Data Admin",
                "password": "secretpassword",
                "seed_plant_roles": True,
                "directory_password": "rolepassword",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_boot.status_code, 200, r_boot.content)
        da_token = r_boot.json()["token"]
        da_hdr = {"HTTP_AUTHORIZATION": f"Bearer {da_token}"}

        # 2. Repeat bootstrap -> 409
        r_boot2 = self.client.post(
            "/api/auth/bootstrap",
            data=json.dumps({"username": "other", "password": "secretpassword"}),
            content_type="application/json",
        )
        self.assertEqual(r_boot2.status_code, 409)

        # 3. /api/auth/me with Bearer token
        c_anon = Client()
        r_me = c_anon.get("/api/auth/me", **da_hdr)
        self.assertEqual(r_me.status_code, 200)
        self.assertEqual(r_me.json()["user"]["role"], "DATA_ADMIN")

        # 4. TL login without shift -> 401; with shift A -> 200
        r_tl_no_shift = c_anon.post(
            "/api/auth/login",
            data=json.dumps({"username": "tl_mf1", "password": "rolepassword"}),
            content_type="application/json",
        )
        self.assertEqual(r_tl_no_shift.status_code, 401)

        r_tl_ok = c_anon.post(
            "/api/auth/login",
            data=json.dumps({"username": "tl_mf1", "password": "rolepassword", "shift": "A"}),
            content_type="application/json",
        )
        self.assertEqual(r_tl_ok.status_code, 200)
        self.assertEqual(r_tl_ok.json()["user"]["assigned_shift"], "A")
        tl_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_tl_ok.json()['token']}"}

        r_ph_ok = c_anon.post(
            "/api/auth/login",
            data=json.dumps({"username": "plant_head", "password": "rolepassword"}),
            content_type="application/json",
        )
        ph_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_ph_ok.json()['token']}"}

        r_oh_ok = c_anon.post(
            "/api/auth/login",
            data=json.dumps({"username": "op_head", "password": "rolepassword"}),
            content_type="application/json",
        )
        oh_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_oh_ok.json()['token']}"}

        # 5. A10 Users list: strictly DATA_ADMIN ONLY (403 for TL, Plant Head, Operation Head)
        self.assertEqual(c_anon.get("/api/users", **tl_hdr).status_code, 403)
        self.assertEqual(c_anon.get("/api/users", **ph_hdr).status_code, 403)
        self.assertEqual(c_anon.get("/api/users", **oh_hdr).status_code, 403)
        r_users = c_anon.get("/api/users", **da_hdr)
        self.assertEqual(r_users.status_code, 200)
        self.assertGreaterEqual(len(r_users.json()["users"]), 10)

        # 6. Create & deactivate user (DATA_ADMIN only)
        r_new = c_anon.post(
            "/api/users/create",
            data=json.dumps({
                "username": "new_pc_mf2",
                "full_name": "MF2 Coordinator New",
                "role": "PRODUCTION_COORDINATOR",
                "assigned_mf": "MF2",
                "password": "newpassword",
            }),
            content_type="application/json",
            **da_hdr,
        )
        self.assertEqual(r_new.status_code, 200)
        new_uid = r_new.json()["user"]["user_id"]

        r_deact = c_anon.post(
            "/api/users/update",
            data=json.dumps({"user_id": new_uid, "is_active": False}),
            content_type="application/json",
            **da_hdr,
        )
        self.assertEqual(r_deact.status_code, 200)
        self.assertEqual(r_deact.json()["user"]["is_active"], 0)

        # 7. Logout revokes Bearer token
        r_out = c_anon.post("/api/auth/logout", **da_hdr)
        self.assertEqual(r_out.status_code, 200)
        self.assertEqual(c_anon.get("/api/auth/me", **da_hdr).status_code, 401)


class PlannerTests(MisBaseTestCase):
    def test_planner_scope_save_delete_and_upload(self):
        admin = self._create_user_with_role("admin_p", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        mfm1 = self._create_user_with_role("mfm_mf1", "pass1234", role="MF_MANAGER", mf="MF1", group_names=("MIS_MF_Manager",))
        pc1 = self._create_user_with_role("pc_mf1", "pass1234", role="PRODUCTION_COORDINATOR", mf="MF1", group_names=("MIS_Production_Coordinator",))
        oh = self._create_user_with_role("oh_p", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Operation_Head",))
        planner = self._create_user_with_role("planner1", "pass1234", role="PRODUCTION_PLANNER", group_names=("MIS_Production_Planner",))

        self.client.force_login(admin)
        self._upload_full_folder(period="2026-12")

        # 1. A3: MF Manager, Production Coordinator, Operation Head -> 403 on planner/save
        sample_row = {"date": "2026-12-09", "mf": "MF1", "line": "CWA Line 1", "part": "70010451", "name": "CWA 400 Pump", "shift_a": 100, "shift_b": 100, "shift_c": 100}
        for denied_u in (mfm1, pc1, oh):
            self.client.force_login(denied_u)
            r_forbid = self.client.post(
                "/api/planner/save",
                data=json.dumps({"period": "2026-12", "rows": [sample_row]}),
                content_type="application/json",
            )
            self.assertEqual(r_forbid.status_code, 403)

        # 2. Planner save -> plan_qty 320 and exactly 1 active prod_plan upload
        self.client.force_login(planner)
        r_save = self.client.post(
            "/api/planner/save",
            data=json.dumps({
                "period": "2026-12",
                "rows": [{"date": "2026-12-09", "mf": "MF1", "line": "CWA Line 1", "part": "70010451", "name": "CWA 400 Pump", "shift_a": 120, "shift_b": 110, "shift_c": 90}],
            }),
            content_type="application/json",
        )
        self.assertEqual(r_save.status_code, 200, r_save.content)
        planner_rows = r_save.json()["payload"]["planner_rows"]
        row_09 = next(r for r in planner_rows if r["date"] == "2026-12-09" and r["part"] == "70010451")
        self.assertEqual(row_09["plan_qty"], 320.0)
        self.assertEqual(
            InputFileUpload.objects.filter(period_ym="2026-12", file_slot="prod_plan", is_active=True).count(),
            1,
        )

        # 3. Delete works
        r_del = self.client.post(
            "/api/planner/delete",
            data=json.dumps({"period": "2026-12", "date": "2026-12-09", "mf": "MF1", "part": "70010451"}),
            content_type="application/json",
        )
        self.assertEqual(r_del.status_code, 200)
        self.assertFalse(
            any(r["date"] == "2026-12-09" and r["part"] == "70010451" for r in r_del.json()["payload"]["planner_rows"])
        )

        # 4. Planner upload imports >= 2 rows
        up_bytes = _build_fixture_workbooks()["Production Plan.xlsx"][1]
        r_up = self.client.post(
            "/api/planner/upload",
            data={"period": "2026-12", "file": _uploaded("Production Plan.xlsx", up_bytes)},
        )
        self.assertEqual(r_up.status_code, 200)
        self.assertGreaterEqual(r_up.json()["imported_count"], 2)


class WorkflowAndScopingTests(MisBaseTestCase):
    def test_tl_locks_rbac_pdf_workflow_and_8_role_scoping(self):
        # Bootstrap all 8 roles via API so every role has real Bearer tokens
        c = Client()
        r_boot = c.post(
            "/api/auth/bootstrap",
            data=json.dumps({
                "username": "data_admin",
                "full_name": "Data Admin",
                "password": "secretpassword",
                "seed_plant_roles": True,
                "directory_password": "rolepassword",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_boot.status_code, 200)
        da_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_boot.json()['token']}"}

        # Upload fixtures into current period matching plant today's month
        today_iso = get_plant_today_iso()
        period_ym = today_iso[:7]
        past_iso = (date.fromisoformat(today_iso) - timedelta(days=2)).isoformat()
        self.client.force_login(User.objects.get(username="data_admin"))
        self._upload_full_folder(period=period_ym)

        def token_hdr(uname, pw="rolepassword", shift=None):
            payload = {"username": uname, "password": pw}
            if shift:
                payload["shift"] = shift
            r = Client().post("/api/auth/login", data=json.dumps(payload), content_type="application/json")
            self.assertEqual(r.status_code, 200, f"Login failed for {uname}: {r.content}")
            return {"HTTP_AUTHORIZATION": f"Bearer {r.json()['token']}"}

        tl_a_hdr = token_hdr("tl_mf1", shift="A")
        ss_a_hdr = token_hdr("shift_supervisor", shift="A")
        ss_b_hdr = token_hdr("shift_supervisor", shift="B")
        pc_mf1_hdr = token_hdr("pc_mf1")
        mfm_mf1_hdr = token_hdr("mfm_mf1")
        ph_hdr = token_hdr("plant_head")
        oh_hdr = token_hdr("op_head")
        planner_hdr = token_hdr("planner")

        # 1. A4: Operation Head & Planner -> 403 on team_leader/save
        for denied_hdr in (oh_hdr, planner_hdr):
            r_deny = Client().post(
                "/api/team_leader/save",
                data=json.dumps({
                    "period": period_ym,
                    "entries": [{"date": today_iso, "mf": "MF1", "part": "70010451", "shift": "A", "plan_qty": 200, "actual_qty": 185}],
                }),
                content_type="application/json",
                **denied_hdr,
            )
            self.assertEqual(r_deny.status_code, 403)

        # 2. A4: Shift Supervisor (Shift A) -> 403 on Shift B, 200 on Shift A (plant-wide MF2 allowed)
        r_ss_wrong_sh = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": today_iso, "mf": "MF2", "part": "70030511", "shift": "B", "plan_qty": 150, "actual_qty": 140}],
            }),
            content_type="application/json",
            **ss_a_hdr,
        )
        self.assertEqual(r_ss_wrong_sh.status_code, 403)

        r_ss_ok = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": today_iso, "mf": "MF2", "line": "EGR Line 1", "part": "70030511", "name": "EGR Valve", "shift": "A", "plan_qty": 150, "actual_qty": 140}],
            }),
            content_type="application/json",
            **ss_a_hdr,
        )
        self.assertEqual(r_ss_ok.status_code, 200, r_ss_ok.content)

        # 3. TL past-day -> 400 with server_today
        r_past = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": past_iso, "mf": "MF1", "part": "70010451", "shift": "A", "plan_qty": 200, "actual_qty": 185}],
            }),
            content_type="application/json",
            **tl_a_hdr,
        )
        self.assertEqual(r_past.status_code, 400)
        self.assertEqual(r_past.json()["server_today"], today_iso)

        # 4. TL today -> reconciliation tl_a=185, TL_PENDING_SAP
        r_today = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": today_iso, "mf": "MF1", "line": "CWA Line 1", "part": "70010451", "name": "CWA 400 Pump", "shift": "A", "plan_qty": 200, "actual_qty": 185}],
            }),
            content_type="application/json",
            **tl_a_hdr,
        )
        self.assertEqual(r_today.status_code, 200, r_today.content)
        # Note: per PDF §6, daily_reconciliation is stripped for TL, verify via Plant Head /api/data
        d_ph_check = Client().get(f"/api/data?period={period_ym}", **ph_hdr).json()
        rec_row = next(r for r in d_ph_check["daily_reconciliation"] if r["date"] == today_iso and r["part"] == "70010451")
        self.assertEqual(rec_row["tl_a"], 185.0)
        self.assertEqual(rec_row["actual_source"], "TL_PENDING_SAP")

        entry_key = f"{today_iso}::MF1::70010451::A"

        # 5. A7: Workflow Hub actions strictly restricted to DATA_ADMIN & PLANT_HEAD only
        for denied_hdr, act in (
            (tl_a_hdr, "VERIFY"),
            (ss_a_hdr, "VERIFY"),
            (ss_b_hdr, "VERIFY"),
            (pc_mf1_hdr, "ACCEPT"),
            (mfm_mf1_hdr, "APPROVE_ESCALATE"),
            (oh_hdr, "FINAL_APPROVE"),
            (planner_hdr, "APPROVE_TO_OP_HEAD"),
        ):
            r_wf_deny = Client().post(
                "/api/workflow/action",
                data=json.dumps({
                    "period": period_ym,
                    "item_type": "SHIFT_ACTUAL",
                    "item_key": entry_key,
                    "action": act,
                    "remark": "Unauthorized role",
                }),
                content_type="application/json",
                **denied_hdr,
            )
            self.assertEqual(r_wf_deny.status_code, 403, f"Expected 403 for action {act}")

        # 6. PLANT_HEAD & DATA_ADMIN succeed on bulk + single workflow transitions
        r_bulk = Client().post(
            "/api/workflow/bulk-action",
            data=json.dumps({
                "period": period_ym,
                "items": [{"item_type": "SHIFT_ACTUAL", "item_key": entry_key}],
                "action": "APPROVE_TO_OP_HEAD",
                "remark": "Escalated by Plant Head",
            }),
            content_type="application/json",
            **ph_hdr,
        )
        self.assertEqual(r_bulk.status_code, 200, r_bulk.content)
        self.assertEqual(r_bulk.json()["updated_count"], 1)

        r_final = Client().post(
            "/api/workflow/action",
            data=json.dumps({
                "period": period_ym,
                "item_type": "SHIFT_ACTUAL",
                "item_key": entry_key,
                "action": "FINAL_APPROVE",
                "remark": "Closed by Data Admin",
            }),
            content_type="application/json",
            **da_hdr,
        )
        self.assertEqual(r_final.status_code, 200, r_final.content)
        self.assertEqual(r_final.json()["to_status"], "APPROVED_OPERATION_HEAD")
        self.assertGreaterEqual(WorkflowAuditLog.objects.filter(period_ym=period_ym).count(), 4)

        # 7. RBAC PDF §6 Backend Data Scoping across ALL 8 roles
        # Team Leader: MF1 + Shift A only; everything else stripped
        d_tl = Client().get(f"/api/data?period={period_ym}", **tl_a_hdr).json()
        self.assertEqual(d_tl["meta"]["minifactories"], ["MF1"])
        self.assertTrue(all(p["mf"] == "MF1" for p in d_tl["products"]))
        self.assertEqual(d_tl["daily_events"], [])
        self.assertEqual(d_tl["daily_reconciliation"], [])
        self.assertEqual(d_tl["workflow_audit_log"], [])
        self.assertEqual(d_tl["missing_price_exceptions"], [])
        self.assertFalse(d_tl["rmpm"]["available"])
        self.assertFalse(d_tl["crm"]["available"])
        self.assertFalse(d_tl["manpower"]["available"])

        # Shift Supervisor: plant-wide MFs, Shift A only on actuals/audit, no RMPM/CRM/Missing Price
        d_ss = Client().get(f"/api/data?period={period_ym}", **ss_a_hdr).json()
        self.assertIn("MF2", d_ss["meta"]["minifactories"])
        self.assertTrue(all(a["shift"] == "A" for a in d_ss["team_leader_actuals"]))
        self.assertFalse(d_ss["rmpm"]["available"])
        self.assertFalse(d_ss["crm"]["available"])
        self.assertEqual(d_ss["missing_price_exceptions"], [])

        # Production Planner: plant-wide incl. CRM & RMPM; workflow_audit_log & missing_price stripped
        d_pl = Client().get(f"/api/data?period={period_ym}", **planner_hdr).json()
        self.assertTrue(d_pl["crm"]["available"])
        self.assertTrue(d_pl["rmpm"]["available"])
        self.assertEqual(d_pl["workflow_audit_log"], [])
        self.assertEqual(d_pl["missing_price_exceptions"], [])

        # Production Coordinator & MF Manager: strictly assigned MF1, missing_price stripped
        for mf_hdr in (pc_mf1_hdr, mfm_mf1_hdr):
            d_mf = Client().get(f"/api/data?period={period_ym}", **mf_hdr).json()
            self.assertEqual(d_mf["meta"]["minifactories"], ["MF1"])
            self.assertTrue(all(p["mf"] == "MF1" for p in d_mf["products"]))
            self.assertTrue(all(a["mf"] == "MF1" for a in d_mf["team_leader_actuals"]))
            self.assertEqual(d_mf["missing_price_exceptions"], [])

        # Operation Head: plant-wide scope, missing_price stripped
        d_oh = Client().get(f"/api/data?period={period_ym}", **oh_hdr).json()
        self.assertIn("MF2", d_oh["meta"]["minifactories"])
        self.assertTrue(d_oh["crm"]["available"])
        self.assertTrue(d_oh["rmpm"]["available"])
        self.assertEqual(d_oh["missing_price_exceptions"], [])

        # Plant Head & Data Admin: full plant-wide payload INCLUDING missing_price_exceptions
        for full_hdr in (ph_hdr, da_hdr):
            d_full = Client().get(f"/api/data?period={period_ym}", **full_hdr).json()
            self.assertIn("MF2", d_full["meta"]["minifactories"])
            self.assertTrue(d_full["crm"]["available"])
            self.assertTrue(d_full["rmpm"]["available"])
            self.assertGreaterEqual(len(d_full["missing_price_exceptions"]), 1)


class DataHubAndImportCommandTests(MisBaseTestCase):
    def test_data_hub_roundtrip_and_import_input_folder(self):
        admin = self._create_user_with_role("admin_dh", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        self.client.force_login(admin)
        self._upload_full_folder(period="2026-12")

        # Data Hub catalog, dataset read, template, and save
        r_cat = self.client.get("/api/data-hub/catalog?period=2026-12")
        self.assertEqual(r_cat.status_code, 200)
        self.assertGreaterEqual(len(r_cat.json()["datasets"]), 10)

        r_ds = self.client.get("/api/data-hub/dataset?period=2026-12&id=exchange")
        self.assertEqual(r_ds.status_code, 200)
        self.assertEqual(len(r_ds.json()["dataset"]["rows"]), 2)

        r_save = self.client.post(
            "/api/data-hub/dataset/save",
            data=json.dumps({
                "period": "2026-12",
                "id": "exchange",
                "rows": [{"Currency": "EUR", "Rate_INR": 92.0}, {"Currency": "USD", "Rate_INR": 85.0}, {"Currency": "GBP", "Rate_INR": 106.0}],
            }),
            content_type="application/json",
        )
        self.assertEqual(r_save.status_code, 200)
        self.assertEqual(r_save.json()["saved_count"], 3)

        r_tpl = self.client.get("/api/data-hub/template?period=2026-12&id=master")
        self.assertEqual(r_tpl.status_code, 200)

        # Test import_input_folder command with nested Periods + legacy SQLite DB
        with tempfile.TemporaryDirectory() as inp_dir:
            pdir = Path(inp_dir) / "Periods" / "2027-02"
            (pdir / "Manpower Data" / "MF1").mkdir(parents=True)
            fixtures = _build_fixture_workbooks()
            (pdir / "Calendar.xlsx").write_bytes(fixtures["Calendar.xlsx"][1])
            (pdir / "Demand.xlsx").write_bytes(fixtures["Demand.xlsx"][1])
            (pdir / "Mb51.xlsx").write_bytes(fixtures["Mb51.xlsx"][1])
            (pdir / "Price.xlsx").write_bytes(fixtures["Price.xlsx"][1])
            (pdir / "Production Plan.xlsx").write_bytes(fixtures["Production Plan.xlsx"][1])
            (pdir / "Manpower Data" / "MF1" / "MF1_Att.xlsx").write_bytes(fixtures["MF1_Att.xlsx"][1])

            # Create legacy SQLite executive_mis.db with a deviation + callout
            sq_path = pdir / "executive_mis.db"
            conn = sqlite3.connect(str(sq_path))
            conn.execute(
                "CREATE TABLE deviations (Entry_ID TEXT, Key TEXT, Level TEXT, Mini_Factory TEXT, "
                "Product_Number TEXT, Product_Name TEXT, Category_4M TEXT, Issues TEXT, Action_Taken TEXT, "
                "Responsible TEXT, Target_Date TEXT, Recoverable TEXT, Escalation TEXT, Status TEXT, Updated_At TEXT)"
            )
            conn.execute(
                "INSERT INTO deviations VALUES ('DEV_LEG_1','PART::MF1::70010451','PART','MF1','70010451',"
                "'CWA 400 Pump','Man','Legacy issue','Legacy action','Lead','2027-02-10','Yes','None','Open','2027-02-01 10:00')"
            )
            conn.execute(
                "CREATE TABLE callouts (id TEXT, section TEXT, mf TEXT, line TEXT, date TEXT, text TEXT, created_at TEXT)"
            )
            conn.execute(
                "INSERT INTO callouts VALUES ('CO_LEG_1','chart-deu-plant','MF1','CWA Line 1','2027-02-01','Legacy note','2027-02-01T10:00:00Z')"
            )
            conn.commit()
            conn.close()

            call_command("import_input_folder", input_dir=inp_dir, period="2027-02", verbosity=0)

        self.assertTrue(ReportingPeriod.objects.filter(period_ym="2027-02", has_data=True).exists())
        self.assertTrue(Deviation4M.objects.filter(period_ym="2027-02", entry_id="DEV_LEG_1").exists())
        self.assertTrue(DashboardCallout.objects.filter(period_ym="2027-02", callout_id="CO_LEG_1").exists())


class AdditionalContractCoverageTests(MisBaseTestCase):
    def test_csrf_policy_me_permissions_admin_passcode_and_4m_workflow_update(self):
        # 1. ADMIN_PASSCODE login as Data Admin superuser
        with override_settings(ADMIN_PASSCODE="plant-secret-99"):
            r_env = self.client.post(
                "/api/auth/login",
                data=json.dumps({"username": "admin", "password": "plant-secret-99"}),
                content_type="application/json",
            )
            self.assertEqual(r_env.status_code, 200)
            self.assertEqual(r_env.json()["user"]["role"], "DATA_ADMIN")
            da_token = r_env.json()["token"]
            da_hdr = {"HTTP_AUTHORIZATION": f"Bearer {da_token}"}

        # 2. /api/me_permissions returns permissions summary + plant_user
        r_me_p = Client().get("/api/me_permissions", **da_hdr)
        self.assertEqual(r_me_p.status_code, 200)
        mp = r_me_p.json()
        self.assertTrue(mp["ok"])
        self.assertTrue(mp["is_superuser"])
        self.assertEqual(mp["plant_user"]["role"], "DATA_ADMIN")
        self.assertTrue(mp["upload_slots"]["mb51"])
        self.assertTrue(mp["can_manage_users"])
        self.assertTrue(mp["can_export_exec"])

        # 3. MIS_REQUIRE_CSRF=True rejects POST without CSRF token with JSON 403
        with override_settings(MIS_REQUIRE_CSRF=True):
            csrf_c = Client(enforce_csrf_checks=True)
            r_csrf = csrf_c.post(
                "/api/periods/create",
                data=json.dumps({"period": "2027-03"}),
                content_type="application/json",
                **da_hdr,
            )
            self.assertEqual(r_csrf.status_code, 403)
            self.assertEqual(r_csrf.json()["error"], "CSRF verification failed.")

        # 4. Upload fixtures + manual /api/crm/run_rollover + Django Admin download endpoint
        admin_u = User.objects.get(username="admin")
        self.client.force_login(admin_u)
        self._upload_full_folder(period="2026-12")

        r_run = self.client.post(
            "/api/crm/run_rollover",
            data=json.dumps({"period": "2026-12", "ref_date": "2026-12-08"}),
            content_type="application/json",
        )
        self.assertEqual(r_run.status_code, 200)
        self.assertTrue(r_run.json()["stored_in_db"])

        up_mb51 = InputFileUpload.objects.get(period_ym="2026-12", file_slot="mb51", is_active=True)
        r_admin_dl = self.client.get(f"/admin/executive_mis/inputfileupload/{up_mb51.pk}/download/")
        self.assertEqual(r_admin_dl.status_code, 200)
        self.assertGreater(len(r_admin_dl.content), 100)

        # 5. 4M workflow transition with mf_4m_update by Plant Head (A7) + date normalization
        ph = self._create_user_with_role("ph_wf", "pass1234", role="PLANT_HEAD", group_names=("MIS_Plant_Head",))
        r_4m = self.client.post(
            "/api/save_4m",
            data=json.dumps({
                "period": "2026-12",
                "Entry_ID": "DEV_WF_4M",
                "Key": "PART::MF1::70010451",
                "Level": "PART",
                "Mini Factory": "MF1",
                "Product Number": "70010451",
                "Product Name": "CWA 400 Pump",
                "4M Category": "Machine",
                "Issues": "Initial issue",
                "Action Taken": "Initial action",
                "Target Date": "10.12.2026",
                "Report_Date": "05-12-26",
                "Status": "Open",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_4m.status_code, 200)
        self.assertEqual(r_4m.json()["record"]["Target Date"], "2026-12-10")
        self.assertEqual(r_4m.json()["record"]["Report_Date"], "2026-12-05")
        Deviation4M.objects.filter(period_ym="2026-12", entry_id="DEV_WF_4M").update(workflow_status="PENDING_PLANT_HEAD")

        self.client.force_login(ph)
        r_esc = self.client.post(
            "/api/workflow/action",
            data=json.dumps({
                "period": "2026-12",
                "item_type": "DEVIATION_4M",
                "item_key": "DEV_WF_4M",
                "action": "APPROVE_TO_OP_HEAD",
                "remark": "Escalating with updated action",
                "mf_4m_update": {
                    "action_taken": "Root cause fixed by Plant Head",
                    "escalation": "Operation Head",
                    "recoverable": "Yes",
                    "target_date": "12/12/2026",
                    "status": "In Progress",
                },
            }),
            content_type="application/json",
        )
        self.assertEqual(r_esc.status_code, 200, r_esc.content)
        self.assertEqual(r_esc.json()["to_status"], "PENDING_OPERATION_HEAD")
        dev_after = Deviation4M.objects.get(period_ym="2026-12", entry_id="DEV_WF_4M")
        self.assertEqual(dev_after.action_taken, "Root cause fixed by Plant Head")
        self.assertEqual(dev_after.target_date, "2026-12-12")
        self.assertEqual(dev_after.escalation, "Operation Head")


class RbacPdfFullMatrixTests(MisBaseTestCase):
    """Exhaustively verifies RBAC Documentation PDF §4 (A1-A10) and §5 (15 Datasets + Bulk + Legacy API)."""

    def _seed_all_8_roles(self):
        c = Client()
        r = c.post(
            "/api/auth/bootstrap",
            data=json.dumps({
                "username": "data_admin",
                "full_name": "Data Admin",
                "password": "secretpassword",
                "seed_plant_roles": True,
                "directory_password": "rolepassword",
            }),
            content_type="application/json",
        )
        self.assertEqual(r.status_code, 200)
        hdrs = {"DATA_ADMIN": {"HTTP_AUTHORIZATION": f"Bearer {r.json()['token']}"}}
        for role_key, uname, sh in (
            ("PLANT_HEAD", "plant_head", None),
            ("OPERATION_HEAD", "op_head", None),
            ("PRODUCTION_PLANNER", "planner", None),
            ("MF_MANAGER", "mfm_mf1", None),
            ("PRODUCTION_COORDINATOR", "pc_mf1", None),
            ("SHIFT_SUPERVISOR", "shift_supervisor", "A"),
            ("TEAM_LEADER", "tl_mf1", "A"),
        ):
            body = {"username": uname, "password": "rolepassword"}
            if sh:
                body["shift"] = sh
            rl = Client().post("/api/auth/login", data=json.dumps(body), content_type="application/json")
            self.assertEqual(rl.status_code, 200, f"Login failed for {role_key}")
            hdrs[role_key] = {"HTTP_AUTHORIZATION": f"Bearer {rl.json()['token']}"}
        return hdrs

    def test_a1_through_a10_action_matrix(self):
        hdrs = self._seed_all_8_roles()
        self.client.force_login(User.objects.get(username="data_admin"))
        self._upload_full_folder(period="2026-12")

        # A1: Create New Monthly DB -> DA, PH, Planner ONLY
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/periods/create",
                data=json.dumps({"period": "2027-04"}),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER") else 403
            self.assertEqual(resp.status_code, expected, f"A1 mismatch for {rk}")

        # A2: Run CRM Rollover -> DA, PH, Planner ONLY
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/crm/run_rollover",
                data=json.dumps({"period": "2026-12"}),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER") else 403
            self.assertEqual(resp.status_code, expected, f"A2 mismatch for {rk}")

        # A5: Save 4M -> DA, PH, Coord, MFM, SS, TL (NO OP Head / Planner)
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/save_4m",
                data=json.dumps({
                    "period": "2026-12",
                    "Entry_ID": f"DEV_MAT_{rk}",
                    "Key": "PART::MF1::70010451",
                    "Level": "PART",
                    "Mini Factory": "MF1",
                    "Product Number": "70010451",
                    "4M Category": "Man",
                    "Issues": f"Issue by {rk}",
                }),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER") else 403
            self.assertEqual(resp.status_code, expected, f"A5 mismatch for {rk}: {resp.content}")

        # A6: Delete 4M -> DA, PH, Coord, MFM ONLY (NO OP Head / Planner / SS / TL)
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/delete_4m",
                data=json.dumps({"period": "2026-12", "Entry_ID": f"DEV_MAT_{rk}"}),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER") else 403
            self.assertEqual(resp.status_code, expected, f"A6 mismatch for {rk}")

        # A8: Add / Delete Callouts -> DA, PH ONLY
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/save_callout",
                data=json.dumps({"period": "2026-12", "id": f"CO_{rk}", "text": "Note"}),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD") else 403
            self.assertEqual(resp.status_code, expected, f"A8 save mismatch for {rk}")

        # A9: Manpower Actions -> DA, PH, Coord(own MF), MFM(own MF) ONLY
        for rk, h in hdrs.items():
            resp = Client().post(
                "/api/save_manpower_action",
                data=json.dumps({"period": "2026-12", "emp_uid": "MF1::E1002", "unit": "MF1", "emp_no": "E1002", "hr_status": "Reviewed"}),
                content_type="application/json",
                **h,
            )
            expected = 200 if rk in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER") else 403
            self.assertEqual(resp.status_code, expected, f"A9 MF1 mismatch for {rk}")

        # Coord/MFM (MF1) trying to update MF2 manpower action -> 403
        for rk in ("PRODUCTION_COORDINATOR", "MF_MANAGER"):
            r_cross = Client().post(
                "/api/save_manpower_action",
                data=json.dumps({"period": "2026-12", "emp_uid": "MF2::E2001", "unit": "MF2", "emp_no": "E2001", "hr_status": "Cross"}),
                content_type="application/json",
                **hdrs[rk],
            )
            self.assertEqual(r_cross.status_code, 403, f"A9 cross-MF should be 403 for {rk}")

    def test_data_hub_15_datasets_bulk_upload_and_legacy_input_routes(self):
        hdrs = self._seed_all_8_roles()
        self.client.force_login(User.objects.get(username="data_admin"))
        self._upload_full_folder(period="2026-12")
        fixtures = _build_fixture_workbooks()

        # 1. Data Hub catalog counts & can_bulk_upload per role
        cat_da = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs["DATA_ADMIN"]).json()
        self.assertEqual(len(cat_da["datasets"]), 15)
        self.assertTrue(cat_da["can_bulk_upload"])

        cat_ph = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs["PLANT_HEAD"]).json()
        self.assertEqual(len(cat_ph["datasets"]), 15)
        self.assertTrue(cat_ph["can_bulk_upload"])

        cat_pl = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs["PRODUCTION_PLANNER"]).json()
        self.assertEqual(
            {d["id"] for d in cat_pl["datasets"]},
            {"master", "calendar", "crm", "demand", "price", "exchange", "rmpm", "prod_plan"},
        )
        self.assertFalse(cat_pl["can_bulk_upload"])

        cat_pc = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs["PRODUCTION_COORDINATOR"]).json()
        self.assertEqual([d["id"] for d in cat_pc["datasets"]], ["mp_mf1"])
        self.assertFalse(cat_pc["can_bulk_upload"])

        cat_mfm = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs["MF_MANAGER"])
        self.assertEqual(cat_mfm.status_code, 200)
        cat_mfm_json = cat_mfm.json()
        self.assertEqual(
            {d["id"] for d in cat_mfm_json["datasets"]},
            {
                "master", "calendar", "crm", "demand", "exchange", "rmpm",
                "manpower_req", "prod_plan", "mb51", "mb52", "mp_mf1",
            },
        )
        self.assertTrue(all(d["canEdit"] is False and d["canUpload"] is False for d in cat_mfm_json["datasets"]))
        self.assertFalse(cat_mfm_json["can_bulk_upload"])

        for rk in ("OPERATION_HEAD", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            cat_r = Client().get("/api/data-hub/catalog?period=2026-12", **hdrs[rk])
            self.assertEqual(cat_r.status_code, 403, f"Expected 403 Data Hub catalog for {rk}")

        # 2. Planner allowed on demand (200), blocked (403) on mb51, mb52, manpower_req, mp_mf1
        self.assertEqual(Client().get("/api/data-hub/dataset?period=2026-12&id=demand", **hdrs["PRODUCTION_PLANNER"]).status_code, 200)
        for denied_ds in ("mb51", "mb52", "manpower_req", "mp_mf1"):
            self.assertEqual(
                Client().get(f"/api/data-hub/dataset?period=2026-12&id={denied_ds}", **hdrs["PRODUCTION_PLANNER"]).status_code,
                403,
            )

        # 2b. MF Manager (MF1) gets R* on permitted datasets (e.g. master, mp_mf1), 403 on price & mp_mf2, and 403 on edits/uploads
        r_mfm_ds = Client().get("/api/data-hub/dataset?period=2026-12&id=master", **hdrs["MF_MANAGER"])
        self.assertEqual(r_mfm_ds.status_code, 200)
        self.assertFalse(r_mfm_ds.json()["canEdit"])
        self.assertTrue(all(row["Minifactory"] == "MF1" for row in r_mfm_ds.json()["dataset"]["rows"]))
        for denied_ds in ("price", "mp_mf2"):
            self.assertEqual(
                Client().get(f"/api/data-hub/dataset?period=2026-12&id={denied_ds}", **hdrs["MF_MANAGER"]).status_code,
                403,
            )
        self.assertEqual(
            Client().post(
                "/api/data-hub/dataset/save",
                data=json.dumps({"period": "2026-12", "id": "master", "rows": []}),
                content_type="application/json",
                **hdrs["MF_MANAGER"],
            ).status_code,
            403,
        )

        # 3. Coordinator (MF1) allowed on mp_mf1 (200), blocked (403) on mp_mf2, master, mb51
        self.assertEqual(Client().get("/api/data-hub/dataset?period=2026-12&id=mp_mf1", **hdrs["PRODUCTION_COORDINATOR"]).status_code, 200)
        for denied_ds in ("mp_mf2", "master", "mb51"):
            self.assertEqual(
                Client().get(f"/api/data-hub/dataset?period=2026-12&id={denied_ds}", **hdrs["PRODUCTION_COORDINATOR"]).status_code,
                403,
            )

        # 4. Bulk upload (isBulk=true): allowed for DA/PH, 403 for Planner & Coordinator
        for rk, expected in (("PLANT_HEAD", 200), ("PRODUCTION_PLANNER", 403), ("PRODUCTION_COORDINATOR", 403), ("MF_MANAGER", 403)):
            r_bulk = Client().post(
                "/api/upload_input_files",
                data={
                    "period": "2026-12",
                    "isBulk": "true",
                    "files": [_uploaded("Demand.xlsx", fixtures["Demand.xlsx"][1])],
                },
                **hdrs[rk],
            )
            self.assertEqual(r_bulk.status_code, expected, f"isBulk mismatch for {rk}")

        # 5. Legacy /api/input_files & /api/download_input_file: 403 for OH, SS, TL; read-only for MFM; per-file check on download
        for rk in ("OPERATION_HEAD", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            self.assertEqual(Client().get("/api/input_files?period=2026-12", **hdrs[rk]).status_code, 403)
            self.assertEqual(Client().get("/api/download_input_file?period=2026-12&path=Mb51.xlsx", **hdrs[rk]).status_code, 403)

        self.assertEqual(Client().get("/api/input_files?period=2026-12", **hdrs["MF_MANAGER"]).status_code, 200)
        self.assertEqual(Client().get("/api/download_input_file?period=2026-12&path=Mb51.xlsx", **hdrs["MF_MANAGER"]).status_code, 200)
        self.assertEqual(Client().get("/api/download_input_file?period=2026-12&path=Price.xlsx", **hdrs["MF_MANAGER"]).status_code, 403)

        # Planner can download Demand.xlsx (200) but NOT Mb51.xlsx (403)
        self.assertEqual(Client().get("/api/download_input_file?period=2026-12&path=Demand.xlsx", **hdrs["PRODUCTION_PLANNER"]).status_code, 200)
        self.assertEqual(Client().get("/api/download_input_file?period=2026-12&path=Mb51.xlsx", **hdrs["PRODUCTION_PLANNER"]).status_code, 403)


class TodayEscalationsAndSapTimezoneTests(MisBaseTestCase):
    """Verifies upstream v40 Today's Plan Escalations API and SAP Germany -> IST 07:30 shift engine."""

    def test_today_escalations_crud_scoping_and_legacy_sqlite_import(self):
        da = self._create_user_with_role("da_esc", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        pc1 = self._create_user_with_role("pc1_esc", "pass1234", role="PRODUCTION_COORDINATOR", mf="MF1", group_names=("MIS_Production_Coordinator",))
        ss_u = self._create_user_with_role("ss_esc", "pass1234", role="SHIFT_SUPERVISOR", group_names=("MIS_Shift_Supervisor",))
        oh_u = self._create_user_with_role("oh_esc", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Operation_Head",))

        self.client.force_login(da)
        self._upload_full_folder(period="2026-12")

        # 1. Operation Head cannot save (403)
        self.client.force_login(oh_u)
        r_oh = self.client.post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Plan_Date": "2026-12-08",
                "Mini Factory": "MF1",
                "Issue / Bottleneck": "Blocked by read-only",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_oh.status_code, 403)

        # 2. PC (MF1) blocked on MF2 (403), succeeds on MF1 (200)
        self.client.force_login(pc1)
        r_cross = self.client.post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Plan_Date": "2026-12-08",
                "Mini Factory": "MF2",
                "Issue / Bottleneck": "Wrong MF",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_cross.status_code, 403)

        r_ok = self.client.post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Esc_ID": "ESC_MF1_1",
                "Plan_Date": "08.12.2026",
                "Level": "PART",
                "Mini Factory": "MF1",
                "Product Number": "70010451",
                "Product Name": "CWA 400 Pump",
                "Risk Category": "Material",
                "Priority": "Critical",
                "Issue / Bottleneck": "Child part stator coil short by 120 pcs",
                "Management Intervention": "Approve air-freight expedite",
                "Escalated To": "Plant Head",
                "Action Owner": "SCM Lead",
                "Target Time": "11:30 IST",
                "Status": "Escalated",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_ok.status_code, 200, r_ok.content)
        self.assertEqual(r_ok.json()["record"]["Plan_Date"], "2026-12-08")
        self.assertEqual(TodayEscalation.objects.filter(period_ym="2026-12").count(), 1)
        self.assertTrue(
            WorkflowAuditLog.objects.filter(period_ym="2026-12", item_type="TODAY_ESCALATION", item_key="ESC_MF1_1").exists()
        )

        # 3. Shift Supervisor can save (200) but CANNOT delete (403)
        r_ss_login = self._login_bearer("ss_esc", "pass1234", shift="A")
        ss_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_ss_login.json()['token']}"}
        r_ss_save = Client().post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Esc_ID": "ESC_MF2_1",
                "Plan_Date": "2026-12-08",
                "Mini Factory": "MF2",
                "Issue / Bottleneck": "Fixture alignment check",
            }),
            content_type="application/json",
            **ss_hdr,
        )
        self.assertEqual(r_ss_save.status_code, 200, r_ss_save.content)

        r_ss_del = Client().post(
            "/api/delete_today_esc",
            data=json.dumps({"period": "2026-12", "Esc_ID": "ESC_MF2_1"}),
            content_type="application/json",
            **ss_hdr,
        )
        self.assertEqual(r_ss_del.status_code, 403)

        # 4. PC (MF1) sees only MF1 escalations in /api/data and can delete own MF1 escalation
        self.client.force_login(pc1)
        d_pc = self.client.get("/api/data?period=2026-12").json()
        self.assertEqual([e["Esc_ID"] for e in d_pc["today_escalations"]], ["ESC_MF1_1"])

        r_del = self.client.post(
            "/api/delete_today_esc",
            data=json.dumps({"period": "2026-12", "Esc_ID": "ESC_MF1_1"}),
            content_type="application/json",
        )
        self.assertEqual(r_del.status_code, 200)
        self.assertEqual(TodayEscalation.objects.filter(period_ym="2026-12", esc_id="ESC_MF1_1").count(), 0)

    def test_sap_germany_to_ist_0730_shift_conversion(self):
        admin = self._create_user_with_role("admin_tz", "pass1234", role="DATA_ADMIN", group_names=("MIS_Admin",), superuser=True)
        self.client.force_login(admin)

        fixtures = _build_fixture_workbooks()
        # Calendar with explicit TZ_Config sheet FIRST (verifies validator + loader skip TZ sheet)
        cal_tz = _xlsx_bytes([
            ("TZ_Config", [
                ["Parameter", "Value"],
                ["Source_Timezone", "Europe/Berlin"],
                ["Target_Timezone", "Asia/Kolkata"],
                ["Shift_Day_Start", "07:30"],
                ["Winter_Offset_Minutes", 270],
                ["Summer_Offset_Minutes", 210],
            ]),
            ("Calendar", [
                ["Date", "Is_Working", "Week no"],
                ["2026-12-01", 1, "WK01"],
                ["2026-12-02", 1, "WK01"],
                ["2026-12-03", 1, "WK01"],
            ]),
        ])
        # MB51 with Entered on + Entered at (SAP Germany winter CET = +4h30m to IST)
        # 1) 2026-12-02 01:00:00 CET -> 2026-12-02 05:30:00 IST (< 07:30) => Prod Day 2026-12-01, Shift C (qty 40)
        # 2) 2026-12-02 05:00:00 CET -> 2026-12-02 09:30:00 IST => Prod Day 2026-12-02, Shift A (qty 100)
        # 3) 2026-12-02 12:00:00 CET -> 2026-12-02 16:30:00 IST => Prod Day 2026-12-02, Shift B (qty 60)
        mb51_tz = _xlsx_bytes([
            ("MB51", [
                ["Entered on", "Entered at", "Material", "Material Description", "Movement type", "Quantity in UnE"],
                ["2026-12-02", "01:00:00", "70010451", "CWA 400 Pump", 101, 40],
                ["2026-12-02", "05:00:00", "70010451", "CWA 400 Pump", 101, 100],
                ["2026-12-02", "12:00:00", "70010451", "CWA 400 Pump", 101, 60],
            ]),
        ])
        plan_tz = _xlsx_bytes([
            ("MF1", [
                ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"],
                ["2026-12-01", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 50, 50, 50, 150],
                ["2026-12-02", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 100, 60, 40, 200],
            ]),
        ])

        r_up = self.client.post(
            "/api/upload_input_files",
            data={
                "period": "2026-12",
                "files": [
                    _uploaded("Calendar.xlsx", cal_tz),
                    _uploaded("Mb51.xlsx", mb51_tz),
                    _uploaded("Production Plan.xlsx", plan_tz),
                    _uploaded("Demand.xlsx", fixtures["Demand.xlsx"][1]),
                    _uploaded("Price.xlsx", fixtures["Price.xlsx"][1]),
                    _uploaded("Master.xlsx", fixtures["Master.xlsx"][1]),
                ],
            },
        )
        self.assertEqual(r_up.status_code, 200, r_up.content)
        payload = r_up.json()["payload"]

        tz_info = payload["meta"]["tz_info"]
        self.assertTrue(tz_info["used_time_shift"])
        self.assertEqual(tz_info["shift_day_start"], "07:30")
        self.assertEqual(tz_info["total_rows"], 3)
        self.assertEqual(tz_info["shifted_rows"], 1)
        self.assertEqual(tz_info["shift_qty"]["A"], 100.0)
        self.assertEqual(tz_info["shift_qty"]["B"], 60.0)
        self.assertEqual(tz_info["shift_qty"]["C"], 40.0)
        self.assertEqual(payload["meta"]["default_ref_date"], "2026-12-02")
        self.assertIn("2026-12-02", payload["meta"]["plan_dates"])

        ev_01 = next(e for e in payload["daily_events"] if e["date"] == "2026-12-01" and e["part"] == "70010451")
        self.assertEqual(ev_01["act_q"], 40.0)
        self.assertEqual(ev_01["act_shift_c"], 40.0)
        self.assertEqual(ev_01["act_shift_a"], 0.0)

        ev_02 = next(e for e in payload["daily_events"] if e["date"] == "2026-12-02" and e["part"] == "70010451")
        self.assertEqual(ev_02["act_q"], 160.0)
        self.assertEqual(ev_02["act_shift_a"], 100.0)
        self.assertEqual(ev_02["act_shift_b"], 60.0)
        self.assertEqual(ev_02["act_shift_c"], 0.0)


class CockpitSsoAndMultiScopeRbacTests(MisBaseTestCase):
    """Covers Cockpit HS256 JWT SSO resolution, multi-MF/multi-Shift/ALL shifts, self-edit 403, and CRM download ACL."""

    def _make_cockpit_jwt(self, **claims) -> str:
        secret = getattr(settings, "COCKPIT_JWT_SECRET", settings.SECRET_KEY)
        payload = {"token_type": "access", **claims}
        return jwt.encode(payload, secret, algorithm="HS256")

    def test_cockpit_jwt_sso_multi_mf_all_shifts_crm_acl_and_self_edit_lock(self):
        # 1. Seed workbook data as superadmin Cockpit JWT
        da_tok = self._make_cockpit_jwt(
            username="sso_admin",
            full_name="SSO Admin",
            daily_md_role="data_admin",
            is_superadmin=True,
        )
        da_hdr = {"HTTP_AUTHORIZATION": f"Bearer {da_tok}"}
        r_me = Client().get("/api/auth/me", **da_hdr)
        self.assertEqual(r_me.status_code, 200)
        self.assertEqual(r_me.json()["user"]["role"], "DATA_ADMIN")

        admin_u = User.objects.get(username="sso_admin")
        self.client.force_login(admin_u)
        self._upload_full_folder(period="2026-12")

        today = get_plant_today_iso()

        # 2. Shift Supervisor scoped strictly to MF1 + Shift A via Cockpit JWT
        ss_tok = self._make_cockpit_jwt(
            username="sso_ss_mf1",
            full_name="SS MF1 A",
            daily_md_role="shift_supervisor",
            daily_md_mfs=["MF1"],
            daily_md_shifts=["A"],
        )
        ss_hdr = {"HTTP_AUTHORIZATION": f"Bearer {ss_tok}"}
        ss_data = Client().get("/api/data?period=2026-12", **ss_hdr).json()
        self.assertEqual(ss_data["meta"]["minifactories"], ["MF1"])
        self.assertTrue(all(p["mf"] == "MF1" for p in ss_data["products"]))
        self.assertFalse(ss_data["crm"]["available"])
        self.assertEqual(ss_data["missing_price_exceptions"], [])

        # Blocked on CRM download (403) and MF2/Shift B entries (403)
        self.assertEqual(Client().get("/api/crm/download_xlsx?period=2026-12", **ss_hdr).status_code, 403)
        self.assertEqual(
            Client().post(
                "/api/team_leader/save",
                data=json.dumps({
                    "period": "2026-12",
                    "entries": [{"date": today, "mf": "MF2", "part": "70010500", "shift": "A", "actual_qty": 5}],
                }),
                content_type="application/json",
                **ss_hdr,
            ).status_code,
            403,
        )
        self.assertEqual(
            Client().post(
                "/api/team_leader/save",
                data=json.dumps({
                    "period": "2026-12",
                    "entries": [{"date": today, "mf": "MF1", "part": "70010451", "shift": "B", "actual_qty": 5}],
                }),
                content_type="application/json",
                **ss_hdr,
            ).status_code,
            403,
        )

        # 3. Team Leader with multi-MF [MF1, MF2] + ALL shifts can submit Shift A on MF1 and Shift B on MF2, blocked on MF3
        tl_tok = self._make_cockpit_jwt(
            username="sso_tl_multi",
            full_name="TL Multi AllShifts",
            daily_md_role="operator",
            daily_md_mfs=["MF1", "MF2"],
            daily_md_shifts=["ALL"],
        )
        tl_hdr = {"HTTP_AUTHORIZATION": f"Bearer {tl_tok}"}
        r_tl_ok = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": "2026-12",
                "entries": [
                    {"date": today, "mf": "MF1", "part": "70010451", "shift": "A", "actual_qty": 12},
                    {"date": today, "mf": "MF2", "part": "70010500", "shift": "B", "actual_qty": 9},
                ],
            }),
            content_type="application/json",
            **tl_hdr,
        )
        self.assertEqual(r_tl_ok.status_code, 200, r_tl_ok.content)
        self.assertEqual(
            Client().post(
                "/api/team_leader/save",
                data=json.dumps({
                    "period": "2026-12",
                    "entries": [{"date": today, "mf": "MF3", "part": "999", "shift": "A", "actual_qty": 1}],
                }),
                content_type="application/json",
                **tl_hdr,
            ).status_code,
            403,
        )
        # Team Leader blocked on CRM download
        self.assertEqual(Client().get("/api/crm/download_xlsx?period=2026-12", **tl_hdr).status_code, 403)

        # Operation Head can access CRM download (200)
        oh_tok = self._make_cockpit_jwt(username="sso_oh", daily_md_role="operation_head")
        self.assertEqual(
            Client().get("/api/crm/download_xlsx?period=2026-12", HTTP_AUTHORIZATION=f"Bearer {oh_tok}").status_code,
            200,
        )

        # 4. Self-edit lock (403) + Admin updating another user's role/scope immediately refreshes access
        admin_uid = r_me.json()["user"]["user_id"]
        r_self_edit = Client().post(
            "/api/users/update",
            data=json.dumps({
                "user_id": admin_uid,
                "role": "PLANT_HEAD",
                "assigned_mfs": ["MF1"],
            }),
            content_type="application/json",
            **da_hdr,
        )
        self.assertEqual(r_self_edit.status_code, 403)

        # Update sso_tl_multi via /api/users/update to MF1 only + Shift C only -> immediately restricts Shift A/MF2
        tl_u = User.objects.get(username="sso_tl_multi")
        r_upd = Client().post(
            "/api/users/update",
            data=json.dumps({
                "user_id": f"USR_{tl_u.pk}",
                "assigned_mfs": ["MF1"],
                "assigned_shifts": ["C"],
            }),
            content_type="application/json",
            **da_hdr,
        )
        self.assertEqual(r_upd.status_code, 200, r_upd.content)
        self.assertEqual(r_upd.json()["user"]["assigned_mfs"], ["MF1"])
        self.assertEqual(r_upd.json()["user"]["assigned_shifts"], ["C"])
