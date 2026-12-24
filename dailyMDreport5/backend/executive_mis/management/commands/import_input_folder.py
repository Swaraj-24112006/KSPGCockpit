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
    DailyPlanEntry,
    DashboardCallout,
    Deviation4M,
    ManpowerAction,
    ShiftActualEntry,
    TodayEscalation,
    WorkflowAuditLog,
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

            if "deviations" in tables:
                for r in conn.execute("SELECT * FROM deviations").fetchall():
                    d = dict(r)
                    entry_id = str(d.get("Entry_ID") or "").strip()
                    if not entry_id:
                        continue
                    Deviation4M.objects.update_or_create(
                        period_ym=period_ym,
                        entry_id=entry_id,
                        defaults={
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
                            "escalation": str(d.get("Escalation") or "None"),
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
                            "coordinator_decision": str(d.get("Coordinator_Decision") or ""),
                            "coordinator_by": str(d.get("Coordinator_By") or ""),
                            "coordinator_remark": str(d.get("Coordinator_Remark") or ""),
                            "mf_manager_by": str(d.get("MF_Manager_By") or ""),
                            "mf_manager_remark": str(d.get("MF_Manager_Remark") or ""),
                            "plant_head_by": str(d.get("Plant_Head_By") or ""),
                            "plant_head_remark": str(d.get("Plant_Head_Remark") or ""),
                            "op_head_by": str(d.get("Op_Head_By") or ""),
                            "op_head_remark": str(d.get("Op_Head_Remark") or ""),
                        },
                    )
                    counts["deviations"] += 1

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
