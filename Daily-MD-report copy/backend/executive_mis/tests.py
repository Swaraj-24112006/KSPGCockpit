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
from botocore.exceptions import ClientError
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
        ]),
    ])
    prod_plan = _xlsx_bytes([
        ("MF1", [
            ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"],
            ["2026-12-01", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 80, 70, 50, 200],
            ["2026-12-08", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 100, 100, 100, 300],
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
        admin = self._create_user_with_role("admin1", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Admin",), superuser=True)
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
        admin = self._create_user_with_role("admin2", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Admin",), superuser=True)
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
        admin = self._create_user_with_role("admin3", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Admin",), superuser=True)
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

            # Demo user appears in auth/status -> login_users and logs in as OPERATION_HEAD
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
            self.assertEqual(r_login.json()["user"]["role"], "OPERATION_HEAD")


class AuthLifecycleTests(MisBaseTestCase):
    def test_bootstrap_login_shift_users_and_logout(self):
        # 1. Bootstrap first-run admin (DATA_ADMIN) + seed plant roles (including op_head)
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
        admin_token = r_boot.json()["token"]
        admin_hdr = {"HTTP_AUTHORIZATION": f"Bearer {admin_token}"}

        # 2. Repeat bootstrap -> 409
        r_boot2 = self.client.post(
            "/api/auth/bootstrap",
            data=json.dumps({"username": "other", "password": "secretpassword"}),
            content_type="application/json",
        )
        self.assertEqual(r_boot2.status_code, 409)

        # 3. /api/auth/me with Bearer token
        c_anon = Client()
        r_me = c_anon.get("/api/auth/me", **admin_hdr)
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
        self.assertEqual(r_ph_ok.status_code, 200)
        ph_hdr = {"HTTP_AUTHORIZATION": f"Bearer {r_ph_ok.json()['token']}"}

        # 5. Action A10 (/api/users*): strictly DATA_ADMIN only (403 for TL and Plant Head)
        self.assertEqual(c_anon.get("/api/users", **tl_hdr).status_code, 403)
        self.assertEqual(c_anon.get("/api/users", **ph_hdr).status_code, 403)
        r_users = c_anon.get("/api/users", **admin_hdr)
        self.assertEqual(r_users.status_code, 200)
        self.assertGreaterEqual(len(r_users.json()["users"]), 10)

        # 6. Create & deactivate user (DATA_ADMIN succeeds, PLANT_HEAD gets 403)
        self.assertEqual(
            c_anon.post(
                "/api/users/create",
                data=json.dumps({
                    "username": "denied_ph_create",
                    "full_name": "Denied",
                    "role": "TEAM_LEADER",
                    "assigned_mf": "MF1",
                    "password": "newpassword",
                }),
                content_type="application/json",
                **ph_hdr,
            ).status_code,
            403,
        )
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
            **admin_hdr,
        )
        self.assertEqual(r_new.status_code, 200)
        new_uid = r_new.json()["user"]["user_id"]

        r_deact = c_anon.post(
            "/api/users/update",
            data=json.dumps({"user_id": new_uid, "is_active": False}),
            content_type="application/json",
            **admin_hdr,
        )
        self.assertEqual(r_deact.status_code, 200)
        self.assertEqual(r_deact.json()["user"]["is_active"], 0)

        # 7. Logout revokes Bearer token
        r_out = c_anon.post("/api/auth/logout", **admin_hdr)
        self.assertEqual(r_out.status_code, 200)
        self.assertEqual(c_anon.get("/api/auth/me", **admin_hdr).status_code, 401)


class PlannerTests(MisBaseTestCase):
    def test_planner_scope_save_delete_and_upload(self):
        admin = self._create_user_with_role("admin_p", "pass1234", role="OPERATION_HEAD", group_names=("MIS_Admin",), superuser=True)
        mfm1 = self._create_user_with_role("mfm_mf1", "pass1234", role="MF_MANAGER", mf="MF1", group_names=("MIS_MF_Manager",))
        planner = self._create_user_with_role("planner1", "pass1234", role="PRODUCTION_PLANNER", group_names=("MIS_Production_Planner",))

        self.client.force_login(admin)
        self._upload_full_folder(period="2026-12")

        # 1. MF1 Manager saving MF2 row -> 403
        self.client.force_login(mfm1)
        r_forbid = self.client.post(
            "/api/planner/save",
            data=json.dumps({
                "period": "2026-12",
                "rows": [{"date": "2026-12-09", "mf": "MF2", "line": "EGR Line 1", "part": "70030511", "name": "EGR Valve", "shift_a": 100, "shift_b": 100, "shift_c": 100}],
            }),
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
    def test_tl_locks_6_stage_workflow_and_role_scoping(self):
        # Bootstrap all roles via API so every role has real Bearer tokens
        c = Client()
        r_boot = c.post(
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
        planner_hdr = token_hdr("planner")

        # 1. Action A4 (team_leader/save): Shift Supervisor allowed for OWN shift only (200 on A, 403 on B); OP Head & Planner get 403
        r_ss_wrong_shift = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": today_iso, "mf": "MF1", "part": "70010451", "shift": "B", "plan_qty": 200, "actual_qty": 185}],
            }),
            content_type="application/json",
            **ss_a_hdr,
        )
        self.assertEqual(r_ss_wrong_shift.status_code, 403)

        r_ss_own_shift = Client().post(
            "/api/team_leader/save",
            data=json.dumps({
                "period": period_ym,
                "entries": [{"date": today_iso, "mf": "MF1", "line": "CWA Line 1", "part": "70010451", "name": "CWA 400 Pump", "shift": "A", "plan_qty": 200, "actual_qty": 185}],
            }),
            content_type="application/json",
            **ss_a_hdr,
        )
        self.assertEqual(r_ss_own_shift.status_code, 200, r_ss_own_shift.content)

        oh_hdr = token_hdr("op_head")
        for ro_hdr in (oh_hdr, planner_hdr):
            r_deny_a4 = Client().post(
                "/api/team_leader/save",
                data=json.dumps({
                    "period": period_ym,
                    "entries": [{"date": today_iso, "mf": "MF1", "part": "70010451", "shift": "A", "plan_qty": 200, "actual_qty": 185}],
                }),
                content_type="application/json",
                **ro_hdr,
            )
            self.assertEqual(r_deny_a4.status_code, 403)

        # 2. TL past-day -> 400 with server_today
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

        # 3. TL today -> reconciliation tl_a=185, TL_PENDING_SAP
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
        recon = r_today.json()["payload"]["daily_reconciliation"]
        rec_row = next(r for r in recon if r["date"] == today_iso and r["part"] == "70010451")
        self.assertEqual(rec_row["tl_a"], 185.0)
        self.assertEqual(rec_row["actual_source"], "TL_PENDING_SAP")

        entry_key = f"{today_iso}::MF1::70010451::A"

        # 4. Action A7 (/api/workflow/action & /api/workflow/bulk-action): non-PH/DA roles get 403
        for deny_hdr in (tl_a_hdr, ss_b_hdr, ss_a_hdr, pc_mf1_hdr, mfm_mf1_hdr, planner_hdr, oh_hdr):
            r_deny_wf = Client().post(
                "/api/workflow/action",
                data=json.dumps({
                    "period": period_ym,
                    "item_type": "SHIFT_ACTUAL",
                    "item_key": entry_key,
                    "action": "VERIFY",
                    "remark": "Unauthorized role",
                }),
                content_type="application/json",
                **deny_hdr,
            )
            self.assertEqual(r_deny_wf.status_code, 403, f"Expected 403 for workflow action, got {r_deny_wf.status_code}")

        # 5. Plant Head & Data Admin execute bulk & stage workflow transitions cleanly (A7)
        r_bulk = Client().post(
            "/api/workflow/bulk-action",
            data=json.dumps({
                "period": period_ym,
                "items": [{"item_type": "SHIFT_ACTUAL", "item_key": entry_key}],
                "action": "VERIFY",
                "remark": "Verified Shift A",
            }),
            content_type="application/json",
            **ph_hdr,
        )
        self.assertEqual(r_bulk.status_code, 200, r_bulk.content)
        self.assertEqual(r_bulk.json()["updated_count"], 1)

        self.assertEqual(Client().get("/api/me_permissions", **da_hdr).json()["plant_user"]["role"], "DATA_ADMIN")

        chain = [
            (ph_hdr, "ACCEPT", "PENDING_MF_MANAGER"),
            (ph_hdr, "APPROVE_ESCALATE", "PENDING_PLANT_HEAD"),
            (ph_hdr, "APPROVE_TO_OP_HEAD", "PENDING_OPERATION_HEAD"),
            (da_hdr, "FINAL_APPROVE", "APPROVED_OPERATION_HEAD"),
        ]
        for hdr, action, expected_status in chain:
            r_step = Client().post(
                "/api/workflow/action",
                data=json.dumps({
                    "period": period_ym,
                    "item_type": "SHIFT_ACTUAL",
                    "item_key": entry_key,
                    "action": action,
                    "remark": f"Step {action}",
                }),
                content_type="application/json",
                **hdr,
            )
            self.assertEqual(r_step.status_code, 200, f"Step {action} failed: {r_step.content}")
            self.assertEqual(r_step.json()["to_status"], expected_status)

        self.assertGreaterEqual(WorkflowAuditLog.objects.filter(period_ym=period_ym).count(), 5)

        # 6. Section 6 /api/data role scoping across all 8 roles:
        # Also create real OPERATION_HEAD user to assert read-only payload & missing_price_exceptions=[]
        real_oh = self._create_user_with_role("real_oh", "rolepassword", role="OPERATION_HEAD", group_names=("MIS_Operation_Head",))
        real_oh_hdr = token_hdr("real_oh")

        # Put a missing price row by clearing price briefly or checking structure keys
        d_tl = Client().get(f"/api/data?period={period_ym}", **tl_a_hdr).json()
        self.assertEqual(d_tl["meta"]["minifactories"], ["MF1"])
        self.assertTrue(all(p["mf"] == "MF1" for p in d_tl["products"]))
        self.assertFalse(d_tl["rmpm"]["available"])
        self.assertFalse(d_tl["crm"]["available"])
        self.assertEqual(d_tl["daily_exec"]["part_daily"], [])
        self.assertFalse(d_tl["manpower"]["available"])
        self.assertEqual(d_tl["callouts"], [])
        self.assertEqual(d_tl["workflow_audit_log"], [])
        self.assertEqual(d_tl["missing_price_exceptions"], [])

        d_ss_a = Client().get(f"/api/data?period={period_ym}", **ss_a_hdr).json()
        self.assertIn("MF2", d_ss_a["meta"]["minifactories"])
        self.assertFalse(d_ss_a["rmpm"]["available"])
        self.assertFalse(d_ss_a["crm"]["available"])
        self.assertEqual(d_ss_a["missing_price_exceptions"], [])
        self.assertTrue(all(a["shift"] == "A" for a in d_ss_a["team_leader_actuals"]))

        d_pl = Client().get(f"/api/data?period={period_ym}", **planner_hdr).json()
        self.assertTrue(d_pl["crm"]["available"])
        self.assertTrue(d_pl["rmpm"]["available"])
        self.assertEqual(d_pl["workflow_audit_log"], [])
        self.assertEqual(d_pl["missing_price_exceptions"], [])
        self.assertGreaterEqual(len(d_pl["team_leader_actuals"]), 1)

        for mf_hdr in (pc_mf1_hdr, mfm_mf1_hdr):
            d_mf = Client().get(f"/api/data?period={period_ym}", **mf_hdr).json()
            self.assertEqual(d_mf["meta"]["minifactories"], ["MF1"])
            self.assertTrue(all(p["mf"] == "MF1" for p in d_mf["products"]))
            self.assertEqual(d_mf["missing_price_exceptions"], [])
            self.assertTrue(all(u == "MF1" for u in (d_mf["manpower"]["units"] or [])))

        d_real_oh = Client().get(f"/api/data?period={period_ym}", **real_oh_hdr).json()
        self.assertTrue(d_real_oh["rmpm"]["available"])
        self.assertTrue(d_real_oh["crm"]["available"])
        self.assertEqual(d_real_oh["missing_price_exceptions"], [])

        d_ph = Client().get(f"/api/data?period={period_ym}", **ph_hdr).json()
        self.assertTrue(d_ph["rmpm"]["available"])
        self.assertTrue(d_ph["crm"]["available"])
        self.assertGreaterEqual(len(d_ph["team_leader_actuals"]), 1)
        self.assertIn("MF2", d_ph["meta"]["minifactories"])
        self.assertIsNotNone(real_oh)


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
                data=json.dumps({"username": "ophead", "password": "plant-secret-99"}),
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
        admin_u = User.objects.get(username="ophead")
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

        # 5. 4M workflow transition with mf_4m_update (A7: MFM denied with 403; Plant Head/Data Admin allowed)
        mfm1 = self._create_user_with_role("mfm1_wf", "pass1234", role="MF_MANAGER", mf="MF1", group_names=("MIS_MF_Manager",))
        ph_u = self._create_user_with_role("ph_wf", "pass1234", role="PLANT_HEAD", group_names=("MIS_Plant_Head",))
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
                "Status": "Open",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_4m.status_code, 200)
        Deviation4M.objects.filter(period_ym="2026-12", entry_id="DEV_WF_4M").update(workflow_status="PENDING_MF_MANAGER")

        self.client.force_login(mfm1)
        r_esc_deny = self.client.post(
            "/api/workflow/action",
            data=json.dumps({
                "period": "2026-12",
                "item_type": "DEVIATION_4M",
                "item_key": "DEV_WF_4M",
                "action": "APPROVE_ESCALATE",
                "remark": "Should be 403 for MFM",
            }),
            content_type="application/json",
        )
        self.assertEqual(r_esc_deny.status_code, 403)

        self.client.force_login(ph_u)
        r_esc = self.client.post(
            "/api/workflow/action",
            data=json.dumps({
                "period": "2026-12",
                "item_type": "DEVIATION_4M",
                "item_key": "DEV_WF_4M",
                "action": "APPROVE_ESCALATE",
                "remark": "Escalating with updated action",
                "mf_4m_update": {
                    "action_taken": "Root cause fixed by Plant Head",
                    "escalation": "Plant Head",
                    "recoverable": "Yes",
                    "status": "In Progress",
                },
            }),
            content_type="application/json",
        )
        self.assertEqual(r_esc.status_code, 200, r_esc.content)
        self.assertEqual(r_esc.json()["to_status"], "PENDING_PLANT_HEAD")
        dev_after = Deviation4M.objects.get(period_ym="2026-12", entry_id="DEV_WF_4M")
        self.assertEqual(dev_after.action_taken, "Root cause fixed by Plant Head")
        self.assertEqual(dev_after.escalation, "Plant Head")


@override_settings(
    SECRET_KEY="k2%8s#p@9d_v!c^t&3m(q$4j)x*7f-1h+y~w5n>b<g?0l",
    MIS_ENFORCE_AUTH=True,
    MIS_ALLOW_ANONYMOUS_READ=False,
    MIS_REQUIRE_CSRF=False,
)
class CockpitSsoJwtTests(MisBaseTestCase):
    """Verify seamless HS256 Cockpit Bearer JWT SSO resolution across roles & scopes."""

    SIGNING_KEY = "k2%8s#p@9d_v!c^t&3m(q$4j)x*7f-1h+y~w5n>b<g?0l"

    def _make_cockpit_jwt(
        self,
        *,
        user_id: int = 101,
        username: str = "sso_user",
        email: str = "sso_user@kspg.com",
        daily_md_role: str = "",
        daily_md_mf: str = "MF1",
        daily_md_shift: str = "ALL",
        role_category: str = "user",
        is_superadmin: bool = False,
        is_superuser: bool = False,
        token_type: str = "access",
        exp_delta: timedelta = timedelta(minutes=30),
        signing_key: str | None = None,
    ) -> str:
        import jwt
        from django.utils import timezone as dj_tz

        now = dj_tz.now()
        payload = {
            "token_type": token_type,
            "user_id": user_id,
            "username": username,
            "email": email,
            "role": "initiator",
            "role_category": role_category,
            "plant_id": "plant-1",
            "mini_factory": daily_md_mf,
            "daily_md_role": daily_md_role,
            "daily_md_mf": daily_md_mf,
            "daily_md_shift": daily_md_shift,
            "is_superadmin": is_superadmin,
            "is_superuser": is_superuser,
            "exp": int((now + exp_delta).timestamp()),
            "iat": int(now.timestamp()),
        }
        return jwt.encode(payload, signing_key or self.SIGNING_KEY, algorithm="HS256")

    def test_cockpit_jwt_roles_scopes_and_rejections(self):
        client = Client()

        # 1. SuperAdmin JWT resolves as DATA_ADMIN with global ALL scope
        sa_tok = self._make_cockpit_jwt(
            user_id=1,
            username="cockpit_sa",
            daily_md_role="",
            daily_md_mf="ALL",
            role_category="superadmin",
            is_superadmin=True,
            is_superuser=True,
        )
        r_sa = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {sa_tok}")
        self.assertEqual(r_sa.status_code, 200, r_sa.content)
        sa_data = r_sa.json()
        self.assertTrue(sa_data["authenticated"])
        self.assertTrue(sa_data["can_bulk_upload"])
        self.assertEqual(sa_data["plant_user"]["role"], "DATA_ADMIN")
        self.assertEqual(sa_data["plant_user"]["assigned_mf"], "ALL")

        # 2. Coordinator JWT -> DATA_ADMIN + Data Hub bulk upload & users directory
        coord_tok = self._make_cockpit_jwt(
            user_id=2,
            username="cockpit_coord",
            daily_md_role="coordinator",
            daily_md_mf="ALL",
        )
        r_coord = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {coord_tok}")
        self.assertEqual(r_coord.status_code, 200)
        self.assertEqual(r_coord.json()["plant_user"]["role"], "DATA_ADMIN")
        self.assertTrue(r_coord.json()["can_bulk_upload"])

        # 3. MF Manager with M/C -> normalizes to Machining & enforces MF write scope
        mfm_tok = self._make_cockpit_jwt(
            user_id=3,
            username="cockpit_mfm_mc",
            daily_md_role="mf_manager",
            daily_md_mf="M/C",
        )
        r_mfm = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {mfm_tok}")
        self.assertEqual(r_mfm.status_code, 200)
        self.assertEqual(r_mfm.json()["plant_user"]["role"], "MF_MANAGER")
        self.assertEqual(r_mfm.json()["plant_user"]["assigned_mf"], "Machining")
        r_4m_other = client.post(
            "/api/save_4m",
            data=json.dumps({
                "period": "2026-12",
                "Entry_ID": "SSO_MF_DENY",
                "Mini Factory": "MF1",
                "4M Category": "Machine",
                "Issues": "Cross-MF test",
            }),
            content_type="application/json",
            HTTP_AUTHORIZATION=f"Bearer {mfm_tok}",
        )
        self.assertEqual(r_4m_other.status_code, 403)

        # 4. Production Coordinator (MF2) -> only MF2 attendance writable in Data Hub
        pc_tok = self._make_cockpit_jwt(
            user_id=4,
            username="cockpit_pc2",
            daily_md_role="production_coordinator",
            daily_md_mf="MF2",
        )
        r_pc_dh = client.get(
            "/api/data-hub/catalog?period=2026-12",
            HTTP_AUTHORIZATION=f"Bearer {pc_tok}",
        )
        self.assertEqual(r_pc_dh.status_code, 200, r_pc_dh.content)
        pc_perms = r_pc_dh.json()["file_permissions"]
        self.assertTrue(pc_perms["mp_mf2"])
        self.assertFalse(pc_perms["mp_mf1"])

        # 5. Demand Planner -> PRODUCTION_PLANNER with period creation & Data Hub access
        dp_tok = self._make_cockpit_jwt(
            user_id=5,
            username="cockpit_planner",
            daily_md_role="demand_planner",
            daily_md_mf="Central",
        )
        r_dp = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {dp_tok}")
        self.assertEqual(r_dp.status_code, 200)
        self.assertEqual(r_dp.json()["plant_user"]["role"], "PRODUCTION_PLANNER")
        self.assertTrue(r_dp.json()["can_manage_periods"])

        # 6. Team Leader, Shift Supervisor, Plant Head, Operation Head & Legacy Aliases
        role_expectations = [
            ("data_admin", "MF1", "B", "DATA_ADMIN", "ALL", "ALL"),
            ("production_planner", "MF2", "A", "PRODUCTION_PLANNER", "ALL", "ALL"),
            ("team_leader", "MF3", "C", "TEAM_LEADER", "MF3", "C"),
            ("shift_supervisor", "MF1", "B", "SHIFT_SUPERVISOR", "ALL", "B"),
            ("plant_head", "ALL", "ALL", "PLANT_HEAD", "ALL", "ALL"),
            ("operation_head", "ALL", "ALL", "OPERATION_HEAD", "ALL", "ALL"),
            ("operator", "MF1", "ALL", "OPERATION_HEAD", "ALL", "ALL"),
            ("executive_viewer", "MF1", "ALL", "EXECUTIVE_VIEWER", "ALL", "ALL"),
        ]
        for idx, (dm_role, dm_mf, dm_sh, exp_role, exp_mf, exp_sh) in enumerate(role_expectations, start=10):
            tok = self._make_cockpit_jwt(
                user_id=idx,
                username=f"cockpit_{dm_role}",
                daily_md_role=dm_role,
                daily_md_mf=dm_mf,
                daily_md_shift=dm_sh,
            )
            r_me = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {tok}")
            self.assertEqual(r_me.status_code, 200, f"Failed for {dm_role}: {r_me.content}")
            self.assertEqual(r_me.json()["plant_user"]["role"], exp_role)
            self.assertEqual(r_me.json()["plant_user"]["assigned_mf"], exp_mf)
            self.assertEqual(r_me.json()["plant_user"]["assigned_shift"], exp_sh)

        # Operation Head cannot mutate 4M or create periods or call Data Hub
        op_tok = self._make_cockpit_jwt(
            user_id=20,
            username="cockpit_operator",
            daily_md_role="operation_head",
            daily_md_mf="MF1",
        )
        r_op_data = client.get("/api/data?period=2026-12", HTTP_AUTHORIZATION=f"Bearer {op_tok}")
        self.assertEqual(r_op_data.status_code, 200)
        self.assertEqual(r_op_data.json().get("missing_price_exceptions"), [])
        self.assertEqual(
            client.post(
                "/api/periods/create",
                data=json.dumps({"period": "2027-04"}),
                content_type="application/json",
                HTTP_AUTHORIZATION=f"Bearer {op_tok}",
            ).status_code,
            403,
        )
        self.assertEqual(
            client.get("/api/data-hub/catalog?period=2026-12", HTTP_AUTHORIZATION=f"Bearer {op_tok}").status_code,
            403,
        )

        # 7. Dynamic role sync when user's Cockpit role changes on re-issued JWT
        updated_op_tok = self._make_cockpit_jwt(
            user_id=20,
            username="cockpit_operator",
            daily_md_role="mf_manager",
            daily_md_mf="MF1",
        )
        r_upd = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {updated_op_tok}")
        self.assertEqual(r_upd.status_code, 200)
        self.assertEqual(r_upd.json()["plant_user"]["role"], "MF_MANAGER")
        self.assertEqual(r_upd.json()["plant_user"]["assigned_mf"], "MF1")

        # 8. Reject daily_md_role='none', expired JWT, refresh JWT, and wrong secret
        none_tok = self._make_cockpit_jwt(
            user_id=30,
            username="no_access_user",
            daily_md_role="none",
        )
        r_none_me = client.get("/api/me_permissions", HTTP_AUTHORIZATION=f"Bearer {none_tok}")
        self.assertEqual(r_none_me.status_code, 200)
        self.assertFalse(r_none_me.json()["authenticated"])
        self.assertEqual(
            client.get("/api/auth/me", HTTP_AUTHORIZATION=f"Bearer {none_tok}").status_code,
            401,
        )
        self.assertEqual(
            client.get("/api/data?period=2026-12", HTTP_AUTHORIZATION=f"Bearer {none_tok}").status_code,
            401,
        )

        expired_tok = self._make_cockpit_jwt(
            user_id=31,
            username="expired_user",
            daily_md_role="coordinator",
            exp_delta=timedelta(minutes=-5),
        )
        self.assertEqual(
            client.get("/api/auth/me", HTTP_AUTHORIZATION=f"Bearer {expired_tok}").status_code,
            401,
        )
        refresh_tok = self._make_cockpit_jwt(
            user_id=32,
            username="refresh_tok_user",
            daily_md_role="coordinator",
            token_type="refresh",
        )
        self.assertEqual(
            client.get("/api/auth/me", HTTP_AUTHORIZATION=f"Bearer {refresh_tok}").status_code,
            401,
        )
        bad_sig_tok = self._make_cockpit_jwt(
            user_id=33,
            username="bad_sig_user",
            daily_md_role="coordinator",
            signing_key="wrong-secret-key",
        )
        self.assertEqual(
            client.get("/api/auth/me", HTTP_AUTHORIZATION=f"Bearer {bad_sig_tok}").status_code,
            401,
        )

    def test_complete_rbac_matrix_a1_to_a10_and_data_hub_15_datasets(self):
        """Enforce Section 4 (A1-A10) and Section 5 (U1-U16 + bulk + legacy upload/download) across all 8 roles."""
        c = Client()
        tokens = {
            "DATA_ADMIN": self._make_cockpit_jwt(user_id=401, username="m_da", daily_md_role="data_admin", daily_md_mf="ALL"),
            "PLANT_HEAD": self._make_cockpit_jwt(user_id=402, username="m_ph", daily_md_role="plant_head", daily_md_mf="ALL"),
            "OPERATION_HEAD": self._make_cockpit_jwt(user_id=403, username="m_oh", daily_md_role="operation_head", daily_md_mf="ALL"),
            "PRODUCTION_PLANNER": self._make_cockpit_jwt(user_id=404, username="m_pl", daily_md_role="production_planner", daily_md_mf="ALL"),
            "MF_MANAGER": self._make_cockpit_jwt(user_id=405, username="m_mfm", daily_md_role="mf_manager", daily_md_mf="MF1"),
            "PRODUCTION_COORDINATOR": self._make_cockpit_jwt(user_id=406, username="m_pc", daily_md_role="production_coordinator", daily_md_mf="MF2"),
            "SHIFT_SUPERVISOR": self._make_cockpit_jwt(user_id=407, username="m_ss", daily_md_role="shift_supervisor", daily_md_mf="ALL", daily_md_shift="B"),
            "TEAM_LEADER": self._make_cockpit_jwt(user_id=408, username="m_tl", daily_md_role="team_leader", daily_md_mf="MF1", daily_md_shift="A"),
        }
        hdr = {k: {"HTTP_AUTHORIZATION": f"Bearer {v}"} for k, v in tokens.items()}
        fixtures = _build_fixture_workbooks()

        # Upload fixtures as DATA_ADMIN into 2026-12 for dataset/download checks
        r_up_admin = c.post(
            "/api/upload_input_files",
            data={
                "period": "2026-12",
                "files": [
                    _uploaded("Master.xlsx", fixtures["Master.xlsx"][1]),
                    _uploaded("Mb51.xlsx", fixtures["Mb51.xlsx"][1]),
                    _uploaded("MF1_Att.xlsx", fixtures["MF1_Att.xlsx"][1]),
                ],
                "relPaths": json.dumps(["Master.xlsx", "Mb51.xlsx", "Manpower Data/MF1/MF1_Att.xlsx"]),
            },
            **hdr["DATA_ADMIN"],
        )
        self.assertEqual(r_up_admin.status_code, 200, r_up_admin.content)

        # A1: Create Monthly DB (DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER)
        for rname in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"):
            res = c.post(
                "/api/periods/create",
                data=json.dumps({"period": f"2027-0{list(tokens.keys()).index(rname) + 1}"}),
                content_type="application/json",
                **hdr[rname],
            )
            self.assertEqual(res.status_code, 200, f"A1 failed for {rname}: {res.content}")
        for rname in ("OPERATION_HEAD", "MF_MANAGER", "PRODUCTION_COORDINATOR", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            res = c.post(
                "/api/periods/create",
                data=json.dumps({"period": "2027-09"}),
                content_type="application/json",
                **hdr[rname],
            )
            self.assertEqual(res.status_code, 403, f"A1 should deny {rname}")

        # A2 & A3: Rollover & Planner rows (DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER)
        for rname in ("OPERATION_HEAD", "MF_MANAGER", "PRODUCTION_COORDINATOR", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            self.assertEqual(
                c.post("/api/crm/run_rollover", data=json.dumps({"period": "2026-12"}), content_type="application/json", **hdr[rname]).status_code,
                403,
            )
            self.assertEqual(
                c.post("/api/planner/save", data=json.dumps({"period": "2026-12", "rows": [{"date": "2026-12-09", "mf": "MF1", "part": "70010451", "shift_a": 10}]}), content_type="application/json", **hdr[rname]).status_code,
                403,
            )
        self.assertEqual(
            c.post("/api/planner/save", data=json.dumps({"period": "2026-12", "rows": [{"date": "2026-12-09", "mf": "MF1", "part": "70010451", "shift_a": 10}]}), content_type="application/json", **hdr["PRODUCTION_PLANNER"]).status_code,
            200,
        )

        # A5 & A6: 4M Save & Delete
        for rname in ("OPERATION_HEAD", "PRODUCTION_PLANNER"):
            self.assertEqual(
                c.post("/api/save_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_NO", "Key": "PART::MF1::70010451", "Mini Factory": "MF1", "4M Category": "Machine", "Issues": "x"}), content_type="application/json", **hdr[rname]).status_code,
                403,
            )
        self.assertEqual(
            c.post("/api/save_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_TL1", "Key": "PART::MF1::70010451", "Mini Factory": "MF1", "4M Category": "Machine", "Issues": "Shift A issue"}), content_type="application/json", **hdr["TEAM_LEADER"]).status_code,
            200,
        )
        self.assertEqual(c.post("/api/delete_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_TL1"}), content_type="application/json", **hdr["TEAM_LEADER"]).status_code, 403)
        self.assertEqual(c.post("/api/delete_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_TL1"}), content_type="application/json", **hdr["SHIFT_SUPERVISOR"]).status_code, 403)
        # MF2 Coordinator cannot delete MF1 entry (403); MF1 Manager can (200)
        self.assertEqual(c.post("/api/delete_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_TL1"}), content_type="application/json", **hdr["PRODUCTION_COORDINATOR"]).status_code, 403)
        self.assertEqual(c.post("/api/delete_4m", data=json.dumps({"period": "2026-12", "Entry_ID": "D_TL1"}), content_type="application/json", **hdr["MF_MANAGER"]).status_code, 200)

        # A8: Callout Notes (DATA_ADMIN & PLANT_HEAD only)
        for rname in ("DATA_ADMIN", "PLANT_HEAD"):
            self.assertEqual(c.post("/api/save_callout", data=json.dumps({"period": "2026-12", "text": f"Note {rname}"}), content_type="application/json", **hdr[rname]).status_code, 200)
        for rname in ("OPERATION_HEAD", "PRODUCTION_PLANNER", "MF_MANAGER", "PRODUCTION_COORDINATOR", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            self.assertEqual(c.post("/api/save_callout", data=json.dumps({"period": "2026-12", "text": "Denied"}), content_type="application/json", **hdr[rname]).status_code, 403)

        # A9: Manpower Actions (DATA_ADMIN, PLANT_HEAD, MF_MANAGER own MF, PRODUCTION_COORDINATOR own MF)
        self.assertEqual(c.post("/api/save_manpower_action", data=json.dumps({"period": "2026-12", "emp_uid": "MF1::E1", "hr_status": "OK"}), content_type="application/json", **hdr["MF_MANAGER"]).status_code, 200)
        self.assertEqual(c.post("/api/save_manpower_action", data=json.dumps({"period": "2026-12", "emp_uid": "MF2::E1", "hr_status": "NO"}), content_type="application/json", **hdr["MF_MANAGER"]).status_code, 403)
        for rname in ("OPERATION_HEAD", "PRODUCTION_PLANNER", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            self.assertEqual(c.post("/api/save_manpower_action", data=json.dumps({"period": "2026-12", "emp_uid": "MF1::E1", "hr_status": "NO"}), content_type="application/json", **hdr[rname]).status_code, 403)

        # A10: Users directory (DATA_ADMIN ONLY)
        self.assertEqual(c.get("/api/users", **hdr["DATA_ADMIN"]).status_code, 200)
        self.assertEqual(c.get("/api/users", **hdr["PLANT_HEAD"]).status_code, 403)

        # Section 5: Data Hub 15 datasets + Legacy /api/input_files & download checks
        # Planner sees U1-U4, U6-U8, U10 (8 datasets) — denied on mb51/mb52/manpower_req/mp_mf1
        pl_cat = c.get("/api/data-hub/catalog?period=2026-12", **hdr["PRODUCTION_PLANNER"]).json()
        pl_ids = {d["id"] for d in pl_cat["datasets"]}
        self.assertEqual(pl_ids, {"master", "calendar", "crm", "demand", "price", "exchange", "rmpm", "prod_plan"})
        self.assertEqual(c.get("/api/data-hub/dataset?period=2026-12&id=mb51", **hdr["PRODUCTION_PLANNER"]).status_code, 403)
        self.assertEqual(c.get("/api/download_input_file?period=2026-12&path=Mb51.xlsx", **hdr["PRODUCTION_PLANNER"]).status_code, 403)
        self.assertEqual(c.get("/api/download_input_file?period=2026-12&path=Master.xlsx", **hdr["PRODUCTION_PLANNER"]).status_code, 200)

        # MF Manager has Data Hub R (catalog 200, datasets=[]), 403 on dataset & legacy /api/input_files
        mfm_cat = c.get("/api/data-hub/catalog?period=2026-12", **hdr["MF_MANAGER"])
        self.assertEqual(mfm_cat.status_code, 200)
        self.assertEqual(mfm_cat.json()["datasets"], [])
        self.assertEqual(c.get("/api/data-hub/dataset?period=2026-12&id=mp_mf1", **hdr["MF_MANAGER"]).status_code, 403)
        self.assertEqual(c.get("/api/input_files?period=2026-12", **hdr["MF_MANAGER"]).status_code, 403)

        # Coordinator (MF2) sees only mp_mf2 (U14) & denied on mp_mf1 download/upload
        pc_cat = c.get("/api/data-hub/catalog?period=2026-12", **hdr["PRODUCTION_COORDINATOR"]).json()
        self.assertEqual([d["id"] for d in pc_cat["datasets"]], ["mp_mf2"])
        self.assertEqual(c.get("/api/download_input_file?period=2026-12&path=Manpower Data/MF1/MF1_Att.xlsx", **hdr["PRODUCTION_COORDINATOR"]).status_code, 403)

        # OPERATION_HEAD, SHIFT_SUPERVISOR, TEAM_LEADER get 403 on Data Hub catalog & legacy routes
        for rname in ("OPERATION_HEAD", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
            self.assertEqual(c.get("/api/data-hub/catalog?period=2026-12", **hdr[rname]).status_code, 403)
            self.assertEqual(c.get("/api/input_files?period=2026-12", **hdr[rname]).status_code, 403)
            self.assertEqual(c.get("/api/download_input_file?period=2026-12&path=Master.xlsx", **hdr[rname]).status_code, 403)

    def test_v40_sap_timezone_shift_breakdown_and_today_escalations_rbac(self):
        """Verify v40 TZ_Config DST, DE->IST 07:30 shift day, shift plan aliases, daily_events shift split, and today_escalations RBAC."""
        from executive_mis import engine as mis_engine
        from executive_mis.excel_io import parse_workbook_bytes

        # 1. EU DST boundary check (last Sunday of March 2026 = Mar 29 02:00, last Sunday of Oct 2026 = Oct 25 03:00)
        self.assertFalse(mis_engine.eu_germany_is_cest(2026, 3, 29, 1 * 3600 + 59 * 60))
        self.assertTrue(mis_engine.eu_germany_is_cest(2026, 3, 29, 2 * 3600))
        self.assertTrue(mis_engine.eu_germany_is_cest(2026, 10, 25, 2 * 3600 + 59 * 60))
        self.assertFalse(mis_engine.eu_germany_is_cest(2026, 10, 25, 3 * 3600))

        # 2. TZ_Config sheet skipped for Calendar + applied for MB51 SAP DE->IST & 07:30 boundary
        cal_bytes = _xlsx_bytes([
            ("TZ_Config", [
                ["Start_Date", "End_Date", "Offset_HHMM", "Season"],
                ["2026-12-01", "2026-12-31", "+4:30", "Winter CET"],
            ]),
            ("Calendar", [
                ["Date", "Is_Working", "Week no"],
                ["09.12.2026", 1, "WK02"],
                ["10.12.2026", 1, "WK02"],
                ["11.12.2026", 1, "WK02"],
            ]),
        ])
        # Test content-sniff fallback column name ("ClockVal") and DD.MM.YYYY date strings:
        # 2026-12-10 02:45:00 DE (+4:30) = 07:15:00 IST -> < 07:30 boundary -> prod date shifts to 2026-12-09 Shift C
        # 2026-12-10 03:15:00 DE (+4:30) = 07:45:00 IST -> 2026-12-10 Shift A
        # 2026-12-10 19:45:00 DE (+4:30) = 2026-12-11 00:15:00 IST -> prod date stays 2026-12-10 Shift B
        mb51_bytes = _xlsx_bytes([
            ("MB51", [
                ["Posting Date", "Entered on", "ClockVal", "Material", "Material Description", "Movement type", "Qty in unit of entry"],
                ["10.12.2026", "10.12.2026", "02:45:00", "70010451", "CWA 400 Pump", 101, 40],
                ["10.12.2026", "10.12.2026", "03:15:00", "70010451", "CWA 400 Pump", 101, 100],
                ["10.12.2026", "10.12.2026", "19:45:00", "70010451", "CWA 400 Pump", 101, 60],
            ]),
        ])
        # Test flexible production plan shift headers ("SHIFT A PLAN", "2ND SHIFT", "PLAN C")
        plan_bytes = _xlsx_bytes([
            ("MF1", [
                ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "SHIFT A PLAN", "2ND SHIFT", "PLAN C", "Total"],
                ["10.12.2026", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 110, 70, 20, 200],
                ["11.12.2026", "MF1", "CWA Line 1", "70010451", "CWA 400 Pump", 90, 60, 30, 180],
            ]),
        ])
        fixtures = _build_fixture_workbooks()
        fixtures["Calendar.xlsx"] = ("Input/Calendar.xlsx", cal_bytes)
        fixtures["Mb51.xlsx"] = ("Input/Mb51.xlsx", mb51_bytes)
        fixtures["Production Plan.xlsx"] = ("Input/Production Plan.xlsx", plan_bytes)

        c = Client()
        tokens = {
            "DATA_ADMIN": self._make_cockpit_jwt(user_id=501, username="v40_da", daily_md_role="data_admin", daily_md_mf="ALL"),
            "PLANT_HEAD": self._make_cockpit_jwt(user_id=502, username="v40_ph", daily_md_role="plant_head", daily_md_mf="ALL"),
            "OPERATION_HEAD": self._make_cockpit_jwt(user_id=503, username="v40_oh", daily_md_role="operation_head", daily_md_mf="ALL"),
            "PRODUCTION_PLANNER": self._make_cockpit_jwt(user_id=504, username="v40_pl", daily_md_role="production_planner", daily_md_mf="ALL"),
            "MF_MANAGER": self._make_cockpit_jwt(user_id=505, username="v40_mfm", daily_md_role="mf_manager", daily_md_mf="MF1"),
            "PRODUCTION_COORDINATOR": self._make_cockpit_jwt(user_id=506, username="v40_pc", daily_md_role="production_coordinator", daily_md_mf="MF2"),
            "SHIFT_SUPERVISOR": self._make_cockpit_jwt(user_id=507, username="v40_ss", daily_md_role="shift_supervisor", daily_md_mf="ALL", daily_md_shift="A"),
            "TEAM_LEADER": self._make_cockpit_jwt(user_id=508, username="v40_tl", daily_md_role="team_leader", daily_md_mf="MF1", daily_md_shift="A"),
        }
        hdr = {k: {"HTTP_AUTHORIZATION": f"Bearer {v}"} for k, v in tokens.items()}

        r_up = c.post(
            "/api/upload_input_files",
            data={
                "period": "2026-12",
                "files": [
                    _uploaded(fname, raw)
                    for fname, (_, raw) in fixtures.items()
                ],
                "relPaths": json.dumps([rp for rp, _ in fixtures.values()]),
            },
            **hdr["DATA_ADMIN"],
        )
        self.assertEqual(r_up.status_code, 200, r_up.content)

        # Verify payload meta.tz_info, default_today_date, plan_dates, and daily_events shift breakdown
        r_data = c.get("/api/data?period=2026-12", **hdr["DATA_ADMIN"])
        self.assertEqual(r_data.status_code, 200)
        payload = r_data.json()
        tz_info = payload["meta"]["tz_info"]
        self.assertTrue(tz_info["used_time_shift"])
        self.assertEqual(tz_info["cols"]["time"], "ClockVal")
        self.assertEqual(tz_info["shifted_rows"], 1)  # 02:45 DE -> 07:15 IST shifted to 2026-12-09
        self.assertEqual(tz_info["shift_qty"], {"A": 100.0, "B": 60.0, "C": 40.0})
        self.assertIn("2026-12-11", payload["meta"]["plan_dates"])
        self.assertEqual(payload["meta"]["default_ref_date"], "2026-12-10")
        self.assertEqual(payload["meta"]["default_today_date"], "2026-12-11")

        ev_map = {f"{e['date']}::{e['part']}": e for e in payload["daily_events"]}
        self.assertEqual(ev_map["2026-12-09::70010451"]["act_shift_c"], 40.0)
        self.assertEqual(ev_map["2026-12-10::70010451"]["shift_a"], 110.0)
        self.assertEqual(ev_map["2026-12-10::70010451"]["shift_b"], 70.0)
        self.assertEqual(ev_map["2026-12-10::70010451"]["shift_c"], 20.0)
        self.assertEqual(ev_map["2026-12-10::70010451"]["act_shift_a"], 100.0)
        self.assertEqual(ev_map["2026-12-10::70010451"]["act_shift_b"], 60.0)

        # Verify /api/save_today_esc & /api/delete_today_esc RBAC, validation & scoping
        # Missing required Issue -> 400
        self.assertEqual(
            c.post(
                "/api/save_today_esc",
                data=json.dumps({"period": "2026-12", "Plan_Date": "2026-12-11", "Mini Factory": "MF1", "Issue / Bottleneck": ""}),
                content_type="application/json",
                **hdr["DATA_ADMIN"],
            ).status_code,
            400,
        )

        # Disallowed roles on save_today_esc -> 403
        for rname in ("OPERATION_HEAD", "PRODUCTION_PLANNER", "TEAM_LEADER"):
            self.assertEqual(
                c.post(
                    "/api/save_today_esc",
                    data=json.dumps({"period": "2026-12", "Plan_Date": "2026-12-11", "Mini Factory": "MF1", "Issue / Bottleneck": "Denied"}),
                    content_type="application/json",
                    **hdr[rname],
                ).status_code,
                403,
            )

        # Coordinator (MF2) denied for MF1 (403), allowed for MF2 (200)
        self.assertEqual(
            c.post(
                "/api/save_today_esc",
                data=json.dumps({"period": "2026-12", "Plan_Date": "2026-12-11", "Mini Factory": "MF1", "Issue / Bottleneck": "Wrong MF"}),
                content_type="application/json",
                **hdr["PRODUCTION_COORDINATOR"],
            ).status_code,
            403,
        )
        r_save_mf2 = c.post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Esc_ID": "ESC_MF2_1",
                "Plan_Date": "2026-12-11",
                "Mini Factory": "MF2",
                "Product Number": "70030511",
                "Risk Category": "BadRisk",
                "Priority": "Urgent",
                "Status": "Unknown",
                "Issue / Bottleneck": "Line sensor fault",
            }),
            content_type="application/json",
            **hdr["PRODUCTION_COORDINATOR"],
        )
        self.assertEqual(r_save_mf2.status_code, 200, r_save_mf2.content)
        rec_mf2 = r_save_mf2.json()["record"]
        # Allowlists coerce unknown values to safe defaults
        self.assertEqual(rec_mf2["Risk Category"], "Other")
        self.assertEqual(rec_mf2["Priority"], "High")
        self.assertEqual(rec_mf2["Status"], "Escalated")

        # Shift Supervisor can save MF1 escalation (200) + audit written, but CANNOT delete (403)
        r_save_ss = c.post(
            "/api/save_today_esc",
            data=json.dumps({
                "period": "2026-12",
                "Esc_ID": "ESC_MF1_SS",
                "Plan_Date": "2026-12-11",
                "Mini Factory": "MF1",
                "Priority": "Critical",
                "Risk Category": "Machine",
                "Status": "In Progress",
                "Issue / Bottleneck": "Coolant leak on Station 3",
            }),
            content_type="application/json",
            **hdr["SHIFT_SUPERVISOR"],
        )
        self.assertEqual(r_save_ss.status_code, 200, r_save_ss.content)
        self.assertTrue(
            WorkflowAuditLog.objects.filter(
                period_ym="2026-12", item_type="TODAY_ESCALATION", item_key="ESC_MF1_SS", action="CREATED_TODAY_ESC"
            ).exists()
        )
        self.assertEqual(
            c.post(
                "/api/delete_today_esc",
                data=json.dumps({"period": "2026-12", "Esc_ID": "ESC_MF1_SS"}),
                content_type="application/json",
                **hdr["SHIFT_SUPERVISOR"],
            ).status_code,
            403,
        )

        # Scoping in /api/data: TEAM_LEADER sees [], MF_MANAGER sees only MF1, COORD sees only MF2, OH/PL/SS/DA/PH see both
        self.assertEqual(c.get("/api/data?period=2026-12", **hdr["TEAM_LEADER"]).json()["today_escalations"], [])
        mfm_escs = c.get("/api/data?period=2026-12", **hdr["MF_MANAGER"]).json()["today_escalations"]
        self.assertEqual([e["Esc_ID"] for e in mfm_escs], ["ESC_MF1_SS"])
        pc_escs = c.get("/api/data?period=2026-12", **hdr["PRODUCTION_COORDINATOR"]).json()["today_escalations"]
        self.assertEqual([e["Esc_ID"] for e in pc_escs], ["ESC_MF2_1"])
        for rname in ("DATA_ADMIN", "PLANT_HEAD", "OPERATION_HEAD", "PRODUCTION_PLANNER", "SHIFT_SUPERVISOR"):
            ids = {e["Esc_ID"] for e in c.get("/api/data?period=2026-12", **hdr[rname]).json()["today_escalations"]}
            self.assertEqual(ids, {"ESC_MF1_SS", "ESC_MF2_1"})

        # Coordinator (MF2) cannot delete MF1 escalation (403); MF_MANAGER (MF1) can (200)
        self.assertEqual(
            c.post(
                "/api/delete_today_esc",
                data=json.dumps({"period": "2026-12", "Esc_ID": "ESC_MF1_SS"}),
                content_type="application/json",
                **hdr["PRODUCTION_COORDINATOR"],
            ).status_code,
            403,
        )
        r_del_mfm = c.post(
            "/api/delete_today_esc",
            data=json.dumps({"period": "2026-12", "Esc_ID": "ESC_MF1_SS"}),
            content_type="application/json",
            **hdr["MF_MANAGER"],
        )
        self.assertEqual(r_del_mfm.status_code, 200, r_del_mfm.content)
        self.assertFalse(TodayEscalation.objects.filter(period_ym="2026-12", esc_id="ESC_MF1_SS").exists())


