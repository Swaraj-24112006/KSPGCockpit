"""One-time bootstrap command to import local Input/ folders and legacy SQLite DBs into PostgreSQL + MinIO."""
from __future__ import annotations

import sqlite3
from pathlib import Path
from typing import List, Tuple

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError

from executive_mis import services
from executive_mis.constants import (
    ALLOWED_EXCEL_EXTS,
    get_default_period_ym,
    is_valid_period_ym,
)
from executive_mis.excel_io import norm_dev_iso_date
from executive_mis.models import (
    BiometricAttendanceRecord,
    BiometricFollowupAction,
    DailyPlanEntry,
    DashboardCallout,
    Deviation4M,
    InventoryEscalation,
    ManpowerAction,
    PartPriceOverride,
    ShiftActualEntry,
    TodayEscalation,
    WorkflowAuditLog,
)
from executive_mis.todo_rules import (
    infer_department_from_legacy_escalation,
    normalize_deviation_type,
    normalize_escalation_yn,
)


class Command(BaseCommand):
    help = (
        "Import Excel files (and optional legacy executive_mis.db SQLite tables) "
        "from a local Input/ or Input/Periods/YYYY-MM/ directory into PostgreSQL and MinIO."
    )

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            "--input-dir",
            type=str,
            default="",
            help="Path to Input folder (defaults to MIS_INITIAL_INPUT_DIR setting).",
        )
        parser.add_argument(
            "--period",
            type=str,
            default="",
            help="Target reporting period YYYY-MM (optional; if omitted, imports all Input/Periods/YYYY-MM folders or uses default period).",
        )

    def _collect_excel_files(self, folder: Path) -> List[Tuple[str, bytes, str, str]]:
        items: List[Tuple[str, bytes, str, str]] = []
        for path in sorted(folder.rglob("*")):
            if not path.is_file():
                continue
            if path.name.startswith("~$") or path.name.startswith("."):
                continue
            if path.suffix.lower() not in ALLOWED_EXCEL_EXTS:
                continue
            if "crm_weekly_rollover" in path.name.lower():
                continue
            rel = path.relative_to(folder).as_posix()
            items.append((path.name, path.read_bytes(), rel, ""))
        return items

    def _import_legacy_sqlite(self, db_path: Path, period_ym: str) -> dict:
        counts = {
            "deviations": 0,
            "today_escalations": 0,
            "inventory_escalations": 0,
            "price_overrides": 0,
            "biometric_records": 0,
            "biometric_followups": 0,
            "callouts": 0,
            "manpower_actions": 0,
            "daily_plan_entries": 0,
            "shift_actual_entries": 0,
            "workflow_audit_log": 0,
        }
        if not db_path.is_file():
            return counts

        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True)
        conn.row_factory = sqlite3.Row
        try:
            tables = {
                row[0]
                for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
            }

            for tbl_name, forced_type in (
                ("report_day_deviations", "REPORT_DAY"),
                ("mf_4m_deviations", "MF_4M"),
                ("deviations", None),
            ):
                if tbl_name not in tables:
                    continue
                for r in conn.execute(f"SELECT * FROM {tbl_name}").fetchall():
                    d = dict(r)
                    entry_id = str(d.get("Entry_ID") or "").strip()
                    if not entry_id:
                        continue
                    raw_esc = d.get("Escalation")
                    dev_t = forced_type or normalize_deviation_type(
                        d.get("Deviation_Type"), d.get("Level"), d.get("Product_Number")
                    )
                    Deviation4M.objects.update_or_create(
                        period_ym=period_ym,
                        entry_id=entry_id,
                        defaults={
                            "deviation_type": dev_t,
                            "key": str(d.get("Key") or ""),
                            "level": str(d.get("Level") or "PART"),
                            "mini_factory": str(d.get("Mini_Factory") or ""),
                            "product_number": str(d.get("Product_Number") or "ALL"),
                            "product_name": str(d.get("Product_Name") or ""),
                            "category_4m": str(d.get("Category_4M") or "Machine"),
                            "issues": str(d.get("Issues") or ""),
                            "action_taken": str(d.get("Action_Taken") or ""),
                            "responsible": str(d.get("Responsible") or ""),
                            "target_date": norm_dev_iso_date(d.get("Target_Date")),
                            "recoverable": str(d.get("Recoverable") or "Yes"),
                            "escalation": normalize_escalation_yn(raw_esc),
                            "department": infer_department_from_legacy_escalation(raw_esc, d.get("Department") or ""),
                            "status": str(d.get("Status") or "Open"),
                            "updated_at_display": str(d.get("Updated_At") or ""),
                            "report_date": norm_dev_iso_date(d.get("Report_Date")),
                            "shift": str(d.get("Shift") or "ALL"),
                            "entry_date": norm_dev_iso_date(d.get("Entry_Date")),
                            "workflow_status": str(d.get("Workflow_Status") or "PENDING_MF_MANAGER"),
                            "created_by": str(d.get("Created_By") or ""),
                            "created_by_role": str(d.get("Created_By_Role") or ""),
                            "supervisor_by": str(d.get("Supervisor_By") or ""),
                            "supervisor_remark": str(d.get("Supervisor_Remark") or ""),
                            "supervisor_ack_at": str(d.get("Supervisor_Ack_At") or ""),
                            "supervisor_ack_by": str(d.get("Supervisor_Ack_By") or ""),
                            "coordinator_decision": str(d.get("Coordinator_Decision") or ""),
                            "coordinator_by": str(d.get("Coordinator_By") or ""),
                            "coordinator_remark": str(d.get("Coordinator_Remark") or ""),
                            "mf_manager_by": str(d.get("MF_Manager_By") or ""),
                            "mf_manager_remark": str(d.get("MF_Manager_Remark") or ""),
                            "mf_manager_locked": bool(d.get("MF_Manager_Locked") or False),
                            "mf_manager_action_at": str(d.get("MF_Manager_Action_At") or ""),
                            "plant_head_by": str(d.get("Plant_Head_By") or ""),
                            "plant_head_remark": str(d.get("Plant_Head_Remark") or ""),
                            "op_head_by": str(d.get("Op_Head_By") or ""),
                            "op_head_remark": str(d.get("Op_Head_Remark") or ""),
                        },
                    )
                    counts["deviations"] += 1

            if "part_price_overrides" in tables:
                for r in conn.execute("SELECT * FROM part_price_overrides").fetchall():
                    d = dict(r)
                    pno = str(d.get("part_no") or "").strip()
                    price = float(d.get("unit_price") or 0)
                    if not pno or price <= 0:
                        continue
                    PartPriceOverride.objects.update_or_create(
                        period_ym=period_ym,
                        part_no=pno,
                        defaults={
                            "product_name": str(d.get("product_name") or ""),
                            "unit_price": price,
                            "updated_by_name": str(d.get("updated_by") or ""),
                            "updated_at_iso": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["price_overrides"] += 1

            if "inventory_escalations" in tables:
                for r in conn.execute("SELECT * FROM inventory_escalations").fetchall():
                    d = dict(r)
                    eid = str(d.get("esc_id") or "").strip()
                    if not eid:
                        continue
                    InventoryEscalation.objects.update_or_create(
                        period_ym=period_ym,
                        esc_id=eid,
                        defaults={
                            "rm_part": str(d.get("rm_part") or ""),
                            "description": str(d.get("description") or ""),
                            "supplier": str(d.get("supplier") or ""),
                            "mini_factory": str(d.get("mini_factory") or ""),
                            "planner": str(d.get("planner") or ""),
                            "reason_category": str(d.get("reason_category") or "Material Shortage"),
                            "severity": str(d.get("severity") or "Critical"),
                            "eta_date": str(d.get("eta_date") or ""),
                            "committed_qty": str(d.get("committed_qty") or ""),
                            "action_plan": str(d.get("action_plan") or ""),
                            "support_needed": str(d.get("support_needed") or "Regional Management"),
                            "action_owner": str(d.get("action_owner") or ""),
                            "status": str(d.get("status") or "Open"),
                            "updated_at_display": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["inventory_escalations"] += 1

            if "biometric_attendance_records" in tables:
                for r in conn.execute("SELECT * FROM biometric_attendance_records").fetchall():
                    d = dict(r)
                    rk = str(d.get("record_key") or "").strip()
                    if not rk:
                        continue
                    BiometricAttendanceRecord.objects.update_or_create(
                        period_ym=period_ym,
                        record_key=rk,
                        defaults={
                            "source_type": str(d.get("source_type") or "DIRECT"),
                            "emp_no": str(d.get("emp_no") or ""),
                            "name": str(d.get("name") or ""),
                            "attendance_date": str(d.get("attendance_date") or ""),
                            "mapped_mf": str(d.get("mapped_mf") or ""),
                            "line_manager": str(d.get("line_manager") or ""),
                            "cost_centre": str(d.get("cost_centre") or ""),
                            "is_blue_collar": bool(d.get("is_blue_collar") or False),
                            "exclusion_reason": str(d.get("exclusion_reason") or ""),
                            "attendance_status": str(d.get("attendance_status") or "ABSENT"),
                            "primary_shift": str(d.get("primary_shift") or "NONE"),
                            "is_12h_shift": bool(d.get("is_12h_shift") or False),
                            "shift_equivalent": float(d.get("shift_equivalent") or 0),
                            "eq_shift_a": float(d.get("eq_shift_a") or 0),
                            "eq_shift_b": float(d.get("eq_shift_b") or 0),
                            "eq_shift_c": float(d.get("eq_shift_c") or 0),
                            "raw_fields": {k: d.get(k, "") for k in services._BIO_EXTRA_KEYS if k in d},
                            "updated_at_iso": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["biometric_records"] += 1

            if "biometric_followup_actions" in tables:
                for r in conn.execute("SELECT * FROM biometric_followup_actions").fetchall():
                    d = dict(r)
                    ek = str(d.get("emp_key") or "").strip()
                    if not ek:
                        continue
                    BiometricFollowupAction.objects.update_or_create(
                        period_ym=period_ym,
                        emp_key=ek,
                        defaults={
                            "source_type": str(d.get("source_type") or "DIRECT"),
                            "emp_no": str(d.get("emp_no") or ""),
                            "mapped_mf": str(d.get("mapped_mf") or ""),
                            "hr_status": str(d.get("hr_status") or "Open"),
                            "owner": str(d.get("owner") or ""),
                            "supervisor_action": str(d.get("supervisor_action") or ""),
                            "target_date": str(d.get("target_date") or ""),
                            "updated_by_name": str(d.get("updated_by") or ""),
                            "updated_at_iso": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["biometric_followups"] += 1

            if "today_escalations" in tables:
                for r in conn.execute("SELECT * FROM today_escalations").fetchall():
                    d = dict(r)
                    esc_id = str(d.get("Esc_ID") or "").strip()
                    if not esc_id:
                        continue
                    TodayEscalation.objects.update_or_create(
                        period_ym=period_ym,
                        esc_id=esc_id,
                        defaults={
                            "plan_date": norm_dev_iso_date(d.get("Plan_Date")),
                            "level": str(d.get("Level") or "PART"),
                            "mini_factory": str(d.get("Mini_Factory") or ""),
                            "product_number": str(d.get("Product_Number") or "ALL"),
                            "product_name": str(d.get("Product_Name") or ""),
                            "risk_category": str(d.get("Risk_Category") or "Material"),
                            "priority": str(d.get("Priority") or "High"),
                            "issue_bottleneck": str(d.get("Issue_Bottleneck") or ""),
                            "management_intervention": str(d.get("Management_Intervention") or ""),
                            "escalated_to": str(d.get("Escalated_To") or ""),
                            "action_owner": str(d.get("Action_Owner") or ""),
                            "target_time": str(d.get("Target_Time") or ""),
                            "status": str(d.get("Status") or "Escalated"),
                            "updated_at_display": str(d.get("Updated_At") or ""),
                        },
                    )
                    counts["today_escalations"] += 1

            if "callouts" in tables:
                for r in conn.execute("SELECT * FROM callouts").fetchall():
                    d = dict(r)
                    cid = str(d.get("id") or "").strip()
                    if not cid:
                        continue
                    DashboardCallout.objects.update_or_create(
                        period_ym=period_ym,
                        callout_id=cid,
                        defaults={
                            "section": str(d.get("section") or "chart-deu-plant"),
                            "mf": str(d.get("mf") or "ALL"),
                            "line": str(d.get("line") or "ALL"),
                            "date": str(d.get("date") or ""),
                            "text": str(d.get("text") or ""),
                            "created_at_iso": str(d.get("created_at") or ""),
                        },
                    )
                    counts["callouts"] += 1

            if "manpower_actions" in tables:
                for r in conn.execute("SELECT * FROM manpower_actions").fetchall():
                    d = dict(r)
                    uid = str(d.get("emp_uid") or "").strip()
                    if not uid:
                        continue
                    ManpowerAction.objects.update_or_create(
                        period_ym=period_ym,
                        emp_uid=uid,
                        defaults={
                            "unit": str(d.get("unit") or "MF1"),
                            "emp_no": str(d.get("emp_no") or ""),
                            "hr_status": str(d.get("hr_status") or ""),
                            "supervisor_action": str(d.get("supervisor_action") or ""),
                        },
                    )
                    counts["manpower_actions"] += 1

            if "daily_plan_entries" in tables:
                for r in conn.execute("SELECT * FROM daily_plan_entries").fetchall():
                    d = dict(r)
                    pk = str(d.get("plan_key") or "").strip()
                    if not pk:
                        continue
                    DailyPlanEntry.objects.update_or_create(
                        period_ym=period_ym,
                        plan_key=pk,
                        defaults={
                            "date": str(d.get("date") or ""),
                            "mf": str(d.get("mf") or ""),
                            "line": str(d.get("line") or ""),
                            "part": str(d.get("part") or ""),
                            "name": str(d.get("name") or ""),
                            "shift_a": float(d.get("shift_a") or 0),
                            "shift_b": float(d.get("shift_b") or 0),
                            "shift_c": float(d.get("shift_c") or 0),
                            "total_qty": float(d.get("total_qty") or 0),
                            "source": str(d.get("source") or "MANUAL"),
                            "updated_at_iso": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["daily_plan_entries"] += 1

            if "shift_actual_entries" in tables:
                for r in conn.execute("SELECT * FROM shift_actual_entries").fetchall():
                    d = dict(r)
                    ek = str(d.get("entry_key") or "").strip()
                    if not ek:
                        continue
                    ShiftActualEntry.objects.update_or_create(
                        period_ym=period_ym,
                        entry_key=ek,
                        defaults={
                            "date": str(d.get("date") or ""),
                            "mf": str(d.get("mf") or ""),
                            "line": str(d.get("line") or ""),
                            "part": str(d.get("part") or ""),
                            "name": str(d.get("name") or ""),
                            "shift": str(d.get("shift") or "A"),
                            "plan_qty": float(d.get("plan_qty") or 0),
                            "actual_qty": float(d.get("actual_qty") or 0),
                            "scrap_qty": float(d.get("scrap_qty") or 0),
                            "downtime_mins": float(d.get("downtime_mins") or 0),
                            "team_leader": str(d.get("team_leader") or ""),
                            "remarks": str(d.get("remarks") or ""),
                            "workflow_status": str(d.get("workflow_status") or "PENDING_SUPERVISOR"),
                            "submitted_by": str(d.get("submitted_by") or ""),
                            "is_unplanned": bool(d.get("is_unplanned") or False),
                            "created_on_date": str(d.get("created_on_date") or ""),
                            "supervisor_by": str(d.get("supervisor_by") or ""),
                            "supervisor_at": str(d.get("supervisor_at") or ""),
                            "supervisor_remark": str(d.get("supervisor_remark") or ""),
                            "coordinator_by": str(d.get("coordinator_by") or ""),
                            "coordinator_at": str(d.get("coordinator_at") or ""),
                            "coordinator_decision": str(d.get("coordinator_decision") or ""),
                            "coordinator_remark": str(d.get("coordinator_remark") or ""),
                            "mf_manager_by": str(d.get("mf_manager_by") or ""),
                            "mf_manager_at": str(d.get("mf_manager_at") or ""),
                            "mf_manager_remark": str(d.get("mf_manager_remark") or ""),
                            "plant_head_by": str(d.get("plant_head_by") or ""),
                            "plant_head_at": str(d.get("plant_head_at") or ""),
                            "plant_head_remark": str(d.get("plant_head_remark") or ""),
                            "op_head_by": str(d.get("op_head_by") or ""),
                            "op_head_at": str(d.get("op_head_at") or ""),
                            "op_head_remark": str(d.get("op_head_remark") or ""),
                            "updated_at_iso": str(d.get("updated_at") or ""),
                        },
                    )
                    counts["shift_actual_entries"] += 1

            if "workflow_audit_log" in tables:
                for r in conn.execute("SELECT * FROM workflow_audit_log").fetchall():
                    d = dict(r)
                    aid = str(d.get("id") or "").strip()
                    if not aid:
                        continue
                    WorkflowAuditLog.objects.update_or_create(
                        id=aid,
                        defaults={
                            "period_ym": period_ym,
                            "item_type": str(d.get("item_type") or ""),
                            "item_key": str(d.get("item_key") or ""),
                            "entry_date": str(d.get("entry_date") or ""),
                            "mf": str(d.get("mf") or ""),
                            "shift": str(d.get("shift") or ""),
                            "part": str(d.get("part") or ""),
                            "from_status": str(d.get("from_status") or ""),
                            "to_status": str(d.get("to_status") or ""),
                            "action": str(d.get("action") or ""),
                            "actor_username": str(d.get("actor_username") or ""),
                            "actor_name": str(d.get("actor_name") or ""),
                            "actor_role": str(d.get("actor_role") or ""),
                            "remark": str(d.get("remark") or "")[:500],
                            "created_at_iso": str(d.get("created_at") or ""),
                        },
                    )
                    counts["workflow_audit_log"] += 1
        finally:
            conn.close()
        return counts

    def _import_single_period(self, folder: Path, period_ym: str) -> None:
        services.register_period(period_ym)
        items = self._collect_excel_files(folder)
        if items:
            st, res = services.ingest_uploaded_files(period_ym, items, user=None)
            if st != 200:
                self.stderr.write(
                    self.style.WARNING(
                        f"[{period_ym}] Excel ingest skipped/warning: {res.get('error')}"
                    )
                )
            else:
                self.stdout.write(
                    self.style.SUCCESS(
                        f"[{period_ym}] Imported {res['uploaded_count']} workbook(s) "
                        f"({res['skipped_count']} skipped)."
                    )
                )
        else:
            self.stdout.write(f"[{period_ym}] No Excel files found in {folder}.")

        legacy_db = folder / "executive_mis.db"
        if legacy_db.is_file():
            counts = self._import_legacy_sqlite(legacy_db, period_ym)
            self.stdout.write(
                self.style.SUCCESS(f"[{period_ym}] Imported legacy SQLite records: {counts}")
            )

        services.compute_and_store_crm_rollover(period_ym, trigger_source="SYSTEM")
        services.recompute_period_snapshot(period_ym)
        services.update_period_stats(period_ym)

    def handle(self, *args, **options) -> None:
        raw_dir = str(options.get("input_dir") or "").strip()
        if not raw_dir:
            raw_dir = str(getattr(settings, "MIS_INITIAL_INPUT_DIR", "../Input") or "../Input")
        base_path = Path(raw_dir)
        if not base_path.is_absolute():
            base_path = (Path(settings.BASE_DIR) / base_path).resolve()

        if not base_path.is_dir():
            raise CommandError(f"Input directory not found: {base_path}")

        target_period = str(options.get("period") or "").strip()
        if target_period and not is_valid_period_ym(target_period):
            raise CommandError(f"Invalid --period '{target_period}'. Expected YYYY-MM.")

        periods_root = base_path / "Periods"
        if periods_root.is_dir():
            if target_period:
                candidate = periods_root / target_period
                if candidate.is_dir():
                    self._import_single_period(candidate, target_period)
                    return
            else:
                period_dirs = sorted(
                    d for d in periods_root.iterdir() if d.is_dir() and is_valid_period_ym(d.name)
                )
                if period_dirs:
                    for pdir in period_dirs:
                        self._import_single_period(pdir, pdir.name)
                    return

        # Flat folder import
        ym = target_period or get_default_period_ym()
        self._import_single_period(base_path, ym)
