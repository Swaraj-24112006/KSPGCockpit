"""Core orchestration services: periods, MinIO+DB upload pipeline, CRUD, planner, workflow, Data Hub."""
from __future__ import annotations

import hashlib
import logging
import secrets
import time
from datetime import datetime, timezone as dt_timezone
from pathlib import PurePosixPath
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Tuple

from django.conf import settings
from django.db import connection, transaction

from .constants import (
    ADVISORY_LOCK_ID,
    DEVIATION_COLS,
    GENERATED_4M_REL_PATH,
    GENERATED_4M_SLOT,
    ISO_DATE_RE,
    MANPOWER_UNITS,
    MANPOWER_UNIT_TO_SLOT,
    SLOT_MAP,
    SLOT_TO_MANPOWER_UNIT,
    STANDARD_GRID_SPECS,
    format_period_label,
    format_period_store_label,
    get_plant_today_iso,
    match_required_input_file,
    mf_matches,
    normalize_period_ym,
    shift_matches,
)
from .data_hub import (
    DATASET_SPECS,
    build_dataset_xlsx_bytes,
    build_template_xlsx_bytes,
    can_actor_bulk_upload,
    can_actor_edit_dataset,
    can_actor_view_dataset,
    filter_dataset_rows_for_actor,
    get_dataset_id_for_slot,
    get_dataset_spec,
    get_master_parts_from_bundle,
    read_dataset_from_bundle,
)
from .engine import (
    WorkbookBundle,
    aoa_to_objects,
    build_scoped_data_for_user,
    build_strict_data,
    compute_crm_rollover_data,
    merge_production_plan_rows,
    read_all_production_plan_sheets,
    to_float,
)
from .excel_io import (
    norm_dev_iso_date,
    parse_workbook_bytes,
    validate_parsed_workbook_for_slot,
    write_sheets_of_dicts_to_xlsx_bytes,
)
from .models import (
    CrmRolloverOutput,
    DailyPlanEntry,
    DashboardCallout,
    DashboardSnapshot,
    Deviation4M,
    InputFileUpload,
    ManpowerAction,
    ParsedWorkbookData,
    ReportingPeriod,
    ShiftActualEntry,
    TodayEscalation,
    WorkflowAuditLog,
)
from .storage import build_object_key, get_mis_storage, guess_excel_content_type

logger = logging.getLogger(__name__)


def _now_iso() -> str:
    return datetime.now(dt_timezone.utc).isoformat().replace("+00:00", "Z")


def _now_display() -> str:
    return datetime.now(dt_timezone.utc).strftime("%Y-%m-%d %H:%M")


def _clean_non_neg(val: Any) -> float:
    n = to_float(val)
    return round(n, 2) if n >= 0 else 0.0


def acquire_mis_advisory_lock() -> None:
    """Acquire PostgreSQL transaction-scoped advisory lock when connected to Postgres."""
    if connection.vendor == "postgresql":
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(%s)", [ADVISORY_LOCK_ID])


# ==============================================================================
# PERIOD REGISTRY & DB SUMMARY
# ==============================================================================
def register_period(period_ym: str, created_by: Optional[Any] = None) -> ReportingPeriod:
    safe_ym = normalize_period_ym(period_ym)
    y_str, m_str = safe_ym.split("-")
    period, _ = ReportingPeriod.objects.get_or_create(
        period_ym=safe_ym,
        defaults={
            "year": int(y_str),
            "month": int(m_str),
            "label": format_period_label(safe_ym),
            "created_by": created_by,
        },
    )
    return period


def update_period_stats(period_ym: str) -> ReportingPeriod:
    safe_ym = normalize_period_ym(period_ym)
    period = register_period(safe_ym)

    file_count = InputFileUpload.objects.filter(
        period_ym=safe_ym, is_active=True, is_generated=False
    ).count()
    crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    snap_row = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()

    has_crm = bool(crm_row and crm_row.row_count > 0)
    has_data = bool((snap_row and snap_row.products_count > 0) or file_count >= 4)

    period.file_count = file_count
    period.has_crm_rollover = has_crm
    period.has_data = has_data
    period.save(update_fields=["file_count", "has_crm_rollover", "has_data", "updated_at"])
    return period


def list_all_periods() -> List[Dict[str, Any]]:
    return [p.to_frontend_dict() for p in ReportingPeriod.objects.all().order_by("-year", "-month")]


def get_period_db_summary(period_ym: str) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    dev_cnt = Deviation4M.objects.filter(period_ym=safe_ym).count()
    today_esc_cnt = TodayEscalation.objects.filter(period_ym=safe_ym).count()
    co_cnt = DashboardCallout.objects.filter(period_ym=safe_ym).count()
    mp_cnt = ManpowerAction.objects.filter(period_ym=safe_ym).count()
    crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    snap_row = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()

    return {
        "period_ym": safe_ym,
        "label": format_period_label(safe_ym),
        "deviations_count": dev_cnt,
        "today_escalations_count": today_esc_cnt,
        "callouts_count": co_cnt,
        "manpower_actions_count": mp_cnt,
        "crm_rollover": (
            {
                "stored": True,
                "row_count": crm_row.row_count,
                "ref_date": crm_row.ref_date,
                "active_week": crm_row.active_week,
                "updated_at": crm_row.updated_at.isoformat() if crm_row.updated_at else "",
            }
            if crm_row
            else {"stored": False, "row_count": 0, "ref_date": "", "active_week": 0, "updated_at": ""}
        ),
        "snapshot": (
            {
                "stored": True,
                "products_count": snap_row.products_count,
                "default_ref_date": snap_row.default_ref_date,
                "updated_at": snap_row.computed_at.isoformat() if snap_row.computed_at else "",
            }
            if snap_row
            else {"stored": False, "products_count": 0, "default_ref_date": "", "updated_at": ""}
        ),
    }


# ==============================================================================
# WORKBOOK BUNDLE LOADER (READS JSONB ONLY — NEVER MINIO)
# ==============================================================================
def load_workbook_bundle_for_period(period_ym: str) -> WorkbookBundle:
    safe_ym = normalize_period_ym(period_ym)
    bundle = WorkbookBundle()
    parsed_qs = (
        ParsedWorkbookData.objects.select_related("upload")
        .filter(
            period_ym=safe_ym,
            upload__is_active=True,
            upload__is_generated=False,
        )
        .order_by("upload__uploaded_at")
    )
    for pw in parsed_qs:
        slot = pw.file_slot
        if slot in SLOT_TO_MANPOWER_UNIT:
            unit = SLOT_TO_MANPOWER_UNIT[slot]
            bundle.attendance_files.append((unit, pw.upload.original_filename, pw.sheets_aoa))
        else:
            bundle.singletons[slot] = pw.sheets_aoa
    return bundle


# ==============================================================================
# DB READ HELPERS
# ==============================================================================
def get_deviations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    out: List[Dict[str, Any]] = []
    for d in Deviation4M.objects.filter(period_ym=safe_ym).order_by("-updated_at_display", "-id"):
        row = d.to_frontend_dict()
        row["Target Date"] = norm_dev_iso_date(row.get("Target Date"))
        row["Report_Date"] = norm_dev_iso_date(row.get("Report_Date"))
        row["Entry_Date"] = norm_dev_iso_date(row.get("Entry_Date"))
        out.append(row)
    return out


def get_today_escalations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    prio_rank = {"Critical": 0, "High": 1, "Medium": 2}
    rows = list(TodayEscalation.objects.filter(period_ym=safe_ym).order_by("-updated_at_display", "-id"))
    rows.sort(
        key=lambda r: (
            -(int(r.plan_date.replace("-", "")) if ISO_DATE_RE.match(r.plan_date or "") else 0),
            prio_rank.get(r.priority or "High", 1),
        )
    )
    return [r.to_frontend_dict() for r in rows]


def get_callouts(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [
        c.to_frontend_dict()
        for c in DashboardCallout.objects.filter(period_ym=safe_ym).order_by("-created_at_iso", "-id")
    ]


def get_manpower_actions_map(period_ym: str) -> Dict[str, Dict[str, str]]:
    safe_ym = normalize_period_ym(period_ym)
    out: Dict[str, Dict[str, str]] = {}
    for row in ManpowerAction.objects.filter(period_ym=safe_ym):
        out[row.emp_uid] = {
            "hr_status": row.hr_status or "",
            "supervisor_action": row.supervisor_action or "",
        }
    return out


def get_daily_plan_entries(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [
        r.to_frontend_dict()
        for r in DailyPlanEntry.objects.filter(period_ym=safe_ym).order_by("date", "mf", "part")
    ]


def get_shift_actuals(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [
        r.to_frontend_dict()
        for r in ShiftActualEntry.objects.filter(period_ym=safe_ym).order_by("-date", "mf", "shift", "part")
    ]


def get_workflow_audit_log(period_ym: str, limit: int = 250) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    capped = max(1, min(1000, int(limit or 250)))
    return [
        r.to_frontend_dict()
        for r in WorkflowAuditLog.objects.filter(period_ym=safe_ym).order_by("-created_at_iso", "-created_at")[:capped]
    ]


def record_workflow_audit(
    period_ym: str,
    *,
    item_type: str,
    item_key: str,
    entry_date: str,
    mf: str,
    shift: str,
    part: str,
    from_status: str,
    to_status: str,
    action: str,
    actor_username: str,
    actor_name: str,
    actor_role: str,
    remark: str,
) -> WorkflowAuditLog:
    aud_id = f"AUD_{int(time.time() * 1000)}_{secrets.token_hex(3)}"
    return WorkflowAuditLog.objects.create(
        id=aud_id,
        period_ym=normalize_period_ym(period_ym),
        item_type=item_type,
        item_key=item_key,
        entry_date=str(entry_date or ""),
        mf=str(mf or ""),
        shift=str(shift or "ALL"),
        part=str(part or ""),
        from_status=str(from_status or ""),
        to_status=str(to_status or ""),
        action=str(action or ""),
        actor_username=str(actor_username or ""),
        actor_name=str(actor_name or ""),
        actor_role=str(actor_role or ""),
        remark=str(remark or "")[:500],
        created_at_iso=_now_iso(),
    )


# ==============================================================================
# CRM ROLLOVER & SNAPSHOT RECOMPUTATION
# ==============================================================================
def compute_and_store_crm_rollover(
    period_ym: str,
    *,
    ref_date_iso: Optional[str] = None,
    trigger_source: str = "SYSTEM",
    user: Optional[Any] = None,
    bundle: Optional[WorkbookBundle] = None,
) -> Optional[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    wb_bundle = bundle if bundle is not None else load_workbook_bundle_for_period(safe_ym)
    result = compute_crm_rollover_data(
        wb_bundle,
        safe_ym,
        ref_date_iso=ref_date_iso,
        trigger_source=trigger_source,
    )
    if result is None:
        return None

    obj, _ = CrmRolloverOutput.objects.update_or_create(
        period_ym=safe_ym,
        defaults={
            "ref_date": result["ref_date"],
            "active_week": int(result["active_week"]),
            "row_count": len(result["summary_rows"]),
            "meta_json": result["meta"],
            "summary_rows_json": result["summary_rows"],
            "daily_plan_rows_json": result["daily_plan_rows"],
            "updated_by": user,
        },
    )
    update_period_stats(safe_ym)
    return {
        "meta": result["meta"],
        "rows": result["summary_rows"],
        "stored_in_db": True,
        "updated_at": obj.updated_at.isoformat() if obj.updated_at else _now_iso(),
    }


def build_crm_rollover_xlsx_bytes(period_ym: str) -> Optional[bytes]:
    safe_ym = normalize_period_ym(period_ym)
    row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    if not row:
        compute_and_store_crm_rollover(safe_ym)
        row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    if not row:
        return None
    summary_rows = row.summary_rows_json or []
    daily_rows = row.daily_plan_rows_json or []
    return write_sheets_of_dicts_to_xlsx_bytes([
        ("Weekly_Rollover_Plan", summary_rows, None),
        ("Daily_Distributed_Plan", daily_rows, None),
    ])


def recompute_period_snapshot(
    period_ym: str,
    *,
    user: Optional[Any] = None,
    bundle: Optional[WorkbookBundle] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    wb_bundle = bundle if bundle is not None else load_workbook_bundle_for_period(safe_ym)

    crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    rollover_meta = (
        {**(crm_row.meta_json or {}), "updated_at": crm_row.updated_at.isoformat() if crm_row.updated_at else ""}
        if crm_row
        else None
    )

    payload = build_strict_data(
        wb_bundle,
        period_ym=safe_ym,
        deviations=get_deviations(safe_ym),
        today_escalations=get_today_escalations(safe_ym),
        callouts=get_callouts(safe_ym),
        manpower_actions=get_manpower_actions_map(safe_ym),
        db_plan_rows=get_daily_plan_entries(safe_ym),
        team_leader_actuals=get_shift_actuals(safe_ym),
        workflow_audit_log=get_workflow_audit_log(safe_ym),
        db_summary=get_period_db_summary(safe_ym),
        periods=list_all_periods(),
        rollover_meta=rollover_meta,
        default_ref_date_setting=str(getattr(settings, "MIS_DEFAULT_REF_DATE", "") or ""),
    )

    DashboardSnapshot.objects.update_or_create(
        period_ym=safe_ym,
        defaults={
            "payload": payload,
            "default_ref_date": payload["meta"].get("default_ref_date", ""),
            "products_count": len(payload.get("products") or []),
            "deviations_count": len(payload.get("deviations") or []),
            "triggered_by": user,
        },
    )
    update_period_stats(safe_ym)
    payload["meta"]["db_summary"] = get_period_db_summary(safe_ym)
    payload["meta"]["periods"] = list_all_periods()
    payload["meta"]["has_data"] = bool(
        ReportingPeriod.objects.filter(period_ym=safe_ym, has_data=True).exists()
    )
    return payload


def get_live_dashboard_payload(
    period_ym: str,
    safe_user: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    """Return snapshot overlaid with live DB tables, projected for the actor's role."""
    safe_ym = normalize_period_ym(period_ym)
    snap = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()
    if snap and isinstance(snap.payload, dict) and snap.payload.get("meta"):
        payload = dict(snap.payload)
        meta = dict(payload.get("meta") or {})
        meta["server_today"] = get_plant_today_iso()
        meta["db_summary"] = get_period_db_summary(safe_ym)
        meta["periods"] = list_all_periods()
        payload["meta"] = meta
        payload["deviations"] = get_deviations(safe_ym)
        payload["today_escalations"] = get_today_escalations(safe_ym)
        payload["callouts"] = get_callouts(safe_ym)
        mp_actions = get_manpower_actions_map(safe_ym)
        payload["manpower_actions"] = mp_actions
        payload["team_leader_actuals"] = get_shift_actuals(safe_ym)
        payload["workflow_audit_log"] = get_workflow_audit_log(safe_ym)
        # Keep manpower employee actions fresh without full recompute
        mp = payload.get("manpower")
        if isinstance(mp, dict) and isinstance(mp.get("employees"), list):
            mp_copy = dict(mp)
            updated_emps = []
            for emp in mp["employees"]:
                act = mp_actions.get(emp.get("uid", ""))
                if act:
                    updated_emps.append({
                        **emp,
                        "hr_status": act.get("hr_status", ""),
                        "supervisor_action": act.get("supervisor_action", ""),
                    })
                else:
                    updated_emps.append(emp)
            mp_copy["employees"] = updated_emps
            payload["manpower"] = mp_copy
    else:
        # Fresh / empty period: build in-memory payload without persisting dummy data
        bundle = load_workbook_bundle_for_period(safe_ym)
        crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
        rollover_meta = (
            {**(crm_row.meta_json or {}), "updated_at": crm_row.updated_at.isoformat() if crm_row.updated_at else ""}
            if crm_row
            else None
        )
        payload = build_strict_data(
            bundle,
            period_ym=safe_ym,
            deviations=get_deviations(safe_ym),
            today_escalations=get_today_escalations(safe_ym),
            callouts=get_callouts(safe_ym),
            manpower_actions=get_manpower_actions_map(safe_ym),
            db_plan_rows=get_daily_plan_entries(safe_ym),
            team_leader_actuals=get_shift_actuals(safe_ym),
            workflow_audit_log=get_workflow_audit_log(safe_ym),
            db_summary=get_period_db_summary(safe_ym),
            periods=list_all_periods(),
            rollover_meta=rollover_meta,
            default_ref_date_setting=str(getattr(settings, "MIS_DEFAULT_REF_DATE", "") or ""),
        )

    return build_scoped_data_for_user(payload, safe_user)


# ==============================================================================
# MINIO + POSTGRESQL UPLOAD PIPELINE & ROLLBACK
# ==============================================================================
def _import_deviations_from_parsed_wb(
    period_ym: str,
    parsed_wb: Dict[str, Any],
    user: Optional[Any] = None,
) -> int:
    sheet_names = parsed_wb.get("SheetNames") or []
    sheets = parsed_wb.get("Sheets") or {}
    if not sheet_names:
        return 0
    aoa = sheets.get(sheet_names[0]) or []
    _, rows = aoa_to_objects(aoa, 0)
    imported = 0
    for idx, r in enumerate(rows):
        mf = str(r.get("Mini Factory") or "").strip()
        key = str(r.get("Key") or (f"MF::{mf}::ALL" if mf else "")).strip()
        if not key and not mf:
            continue
        entry_id = str(r.get("Entry_ID") or r.get("Key") or f"IMPORT_{idx}").strip()
        Deviation4M.objects.update_or_create(
            period_ym=period_ym,
            entry_id=entry_id,
            defaults={
                "key": key,
                "level": str(r.get("Level") or "PART").strip(),
                "mini_factory": mf,
                "product_number": str(r.get("Product Number") or "ALL").strip(),
                "product_name": str(r.get("Product Name") or "").strip(),
                "category_4m": str(r.get("4M Category") or "Machine").strip(),
                "issues": str(r.get("Issues") or "").strip(),
                "action_taken": str(r.get("Action Taken") or "").strip(),
                "responsible": str(r.get("Responsible") or "").strip(),
                "target_date": norm_dev_iso_date(r.get("Target Date")),
                "recoverable": str(r.get("Recoverable") or "Yes").strip(),
                "escalation": str(r.get("Escalation") or "None").strip(),
                "status": str(r.get("Status") or "Open").strip(),
                "updated_at_display": str(r.get("Updated At") or _now_display()).strip(),
                "report_date": norm_dev_iso_date(r.get("Report_Date")),
                "updated_by": user,
            },
        )
        imported += 1
    return imported


def _replace_excel_plan_entries_from_wb(period_ym: str, parsed_wb: Dict[str, Any]) -> int:
    excel_rows = read_all_production_plan_sheets(parsed_wb)
    DailyPlanEntry.objects.filter(period_ym=period_ym).delete()
    now_iso = _now_iso()
    saved = 0
    seen: Dict[str, Dict[str, Any]] = {}
    for r in excel_rows:
        date_s = str(r.get("date") or "").strip()
        mf_s = str(r.get("mf") or "").strip()
        part_s = str(r.get("part") or "").strip()
        if not ISO_DATE_RE.match(date_s) or not mf_s or not part_s:
            continue
        plan_key = f"{date_s}::{mf_s}::{part_s}"
        if plan_key in seen:
            seen[plan_key]["shift_a"] = round(seen[plan_key]["shift_a"] + r["shift_a"], 2)
            seen[plan_key]["shift_b"] = round(seen[plan_key]["shift_b"] + r["shift_b"], 2)
            seen[plan_key]["shift_c"] = round(seen[plan_key]["shift_c"] + r["shift_c"], 2)
            seen[plan_key]["total_qty"] = round(seen[plan_key]["total_qty"] + r["plan_qty"], 2)
        else:
            seen[plan_key] = {
                "date": date_s,
                "mf": mf_s,
                "line": str(r.get("line") or mf_s).strip(),
                "part": part_s,
                "name": str(r.get("name") or part_s).strip(),
                "shift_a": _clean_non_neg(r.get("shift_a")),
                "shift_b": _clean_non_neg(r.get("shift_b")),
                "shift_c": _clean_non_neg(r.get("shift_c")),
                "total_qty": _clean_non_neg(r.get("plan_qty")),
            }

    objs = [
        DailyPlanEntry(
            period_ym=period_ym,
            plan_key=pk,
            date=v["date"],
            mf=v["mf"],
            line=v["line"],
            part=v["part"],
            name=v["name"],
            shift_a=v["shift_a"],
            shift_b=v["shift_b"],
            shift_c=v["shift_c"],
            total_qty=v["total_qty"],
            source="EXCEL",
            updated_at_iso=now_iso,
        )
        for pk, v in seen.items()
    ]
    if objs:
        DailyPlanEntry.objects.bulk_create(objs)
        saved = len(objs)
    return saved


def mirror_deviations_to_minio(period_ym: str, user: Optional[Any] = None) -> Optional[InputFileUpload]:
    """Export current Deviation4M rows to an xlsx in MinIO under generated_4m_log (non-fatal)."""
    safe_ym = normalize_period_ym(period_ym)
    try:
        rows = get_deviations(safe_ym)
        raw_bytes = write_sheets_of_dicts_to_xlsx_bytes([
            ("4M_Deviations", rows, DEVIATION_COLS),
        ])
        storage = get_mis_storage()
        obj_key = build_object_key(safe_ym, GENERATED_4M_SLOT, GENERATED_4M_REL_PATH, is_generated=True)
        put_res = storage.put_bytes(
            obj_key,
            raw_bytes,
            content_type=guess_excel_content_type(GENERATED_4M_REL_PATH),
        )
        sha = hashlib.sha256(raw_bytes).hexdigest()
        with transaction.atomic():
            acquire_mis_advisory_lock()
            InputFileUpload.objects.filter(
                period_ym=safe_ym, file_slot=GENERATED_4M_SLOT, is_active=True
            ).update(is_active=False)
            return InputFileUpload.objects.create(
                period_ym=safe_ym,
                file_slot=GENERATED_4M_SLOT,
                subfolder="",
                rel_path=GENERATED_4M_REL_PATH,
                original_filename=GENERATED_4M_REL_PATH,
                storage_backend=put_res["backend"],
                minio_bucket=put_res["bucket"],
                minio_object_key=put_res["key"],
                file_size=len(raw_bytes),
                sha256=sha,
                sheet_names=["4M_Deviations"],
                row_count=len(rows),
                is_active=True,
                is_generated=True,
                uploaded_by=user,
                notes="Auto-generated mirror of Deviation4M register",
            )
    except Exception as exc:
        logger.warning("Non-fatal error mirroring 4M xlsx to MinIO for %s: %s", safe_ym, exc)
        return None


def ingest_uploaded_files(
    period_ym: str,
    raw_items: Sequence[Tuple[str, bytes, str, str]],
    *,
    user: Optional[Any] = None,
    permission_checker: Optional[Callable[[List[Tuple[str, str]]], Optional[Tuple[int, Dict[str, Any]]]]] = None,
    sync_plan_db: bool = True,
) -> Tuple[int, Dict[str, Any]]:
    """Full atomic upload pipeline: match -> RBAC -> parse+validate ALL -> MinIO -> DB -> recompute."""
    safe_ym = normalize_period_ym(period_ym)
    matched_queue: List[Dict[str, Any]] = []
    skipped: List[Dict[str, str]] = []

    for orig_name, data, rel_path, explicit_sub in raw_items:
        m = match_required_input_file(orig_name, rel_path, explicit_sub)
        if not m.matched:
            base = PurePosixPath(str(orig_name or rel_path).replace("\\", "/")).name
            skipped.append({"original": base or orig_name, "reason": m.reason})
            continue
        matched_queue.append({
            "original": orig_name,
            "data": data,
            "match": m,
        })

    if not matched_queue:
        return 400, {
            "ok": False,
            "error": "No matching required Excel files found in upload.",
            "skipped": skipped,
        }

    # Check per-slot RBAC BEFORE parsing or touching storage/DB
    if permission_checker is not None:
        perm_err = permission_checker([(item["match"].slot, item["original"]) for item in matched_queue])
        if perm_err is not None:
            return perm_err

    # Parse AND schema-validate EVERY matched workbook in memory before any mutation
    prepared: List[Dict[str, Any]] = []
    for item in matched_queue:
        m = item["match"]
        parsed_wb, row_count = parse_workbook_bytes(item["data"], item["original"])
        validate_parsed_workbook_for_slot(m.slot, parsed_wb, item["original"])
        prepared.append({
            **item,
            "parsed_wb": parsed_wb,
            "row_count": row_count,
            "sha256": hashlib.sha256(item["data"]).hexdigest(),
        })

    # Upload raw bytes to MinIO / configured object store
    storage = get_mis_storage()
    uploaded_objs: List[Dict[str, Any]] = []
    for item in prepared:
        m = item["match"]
        obj_key = build_object_key(safe_ym, m.slot, m.canonical_name, is_generated=False)
        put_res = storage.put_bytes(
            obj_key,
            item["data"],
            content_type=guess_excel_content_type(m.canonical_name),
        )
        uploaded_objs.append({**item, "storage": put_res})

    # Atomically persist metadata + parsed JSONB + derived tables under advisory lock
    uploaded_meta: List[Dict[str, Any]] = []
    has_dev_log = False
    has_prod_plan = False
    has_mb51 = False
    has_cal = False
    has_crm = False

    with transaction.atomic():
        acquire_mis_advisory_lock()
        register_period(safe_ym, created_by=user)

        for item in uploaded_objs:
            m = item["match"]
            spec = SLOT_MAP[m.slot]
            if spec.is_singleton:
                InputFileUpload.objects.filter(
                    period_ym=safe_ym, file_slot=m.slot, is_active=True, is_generated=False
                ).update(is_active=False)
            else:
                InputFileUpload.objects.filter(
                    period_ym=safe_ym, rel_path__iexact=m.rel_dest, is_active=True, is_generated=False
                ).update(is_active=False)

            upload_rec = InputFileUpload.objects.create(
                period_ym=safe_ym,
                file_slot=m.slot,
                subfolder=m.subfolder,
                rel_path=m.rel_dest,
                original_filename=m.canonical_name,
                storage_backend=item["storage"]["backend"],
                minio_bucket=item["storage"]["bucket"],
                minio_object_key=item["storage"]["key"],
                file_size=len(item["data"]),
                sha256=item["sha256"],
                sheet_names=item["parsed_wb"].get("SheetNames") or [],
                row_count=item["row_count"],
                is_active=True,
                is_generated=False,
                uploaded_by=user,
            )
            ParsedWorkbookData.objects.create(
                upload=upload_rec,
                period_ym=safe_ym,
                file_slot=m.slot,
                rel_path=m.rel_dest,
                sheets_aoa=item["parsed_wb"],
            )

            if m.slot == "deviation_log":
                has_dev_log = True
                _import_deviations_from_parsed_wb(safe_ym, item["parsed_wb"], user=user)
            elif m.slot == "prod_plan":
                has_prod_plan = True
                if sync_plan_db:
                    _replace_excel_plan_entries_from_wb(safe_ym, item["parsed_wb"])
            elif m.slot == "mb51":
                has_mb51 = True
            elif m.slot == "calendar":
                has_cal = True
            elif m.slot == "crm":
                has_crm = True

            uploaded_meta.append({
                "id": str(upload_rec.id),
                "slot": m.slot,
                "original": item["original"],
                "savedAs": m.rel_dest,
                "relPath": m.rel_dest,
                "category": m.category,
            })

        rollover_trigger = (
            "AUTO_MB51_UPLOAD" if has_mb51
            else ("AUTO_CALENDAR_UPDATE" if has_cal else ("AUTO_CRM_UPLOAD" if has_crm else "SYSTEM"))
        )
        bundle = load_workbook_bundle_for_period(safe_ym)
        crm_res = compute_and_store_crm_rollover(
            safe_ym, trigger_source=rollover_trigger, user=user, bundle=bundle
        )
        full_payload = recompute_period_snapshot(safe_ym, user=user, bundle=bundle)

    if has_dev_log:
        mirror_deviations_to_minio(safe_ym, user=user)

    return 200, {
        "ok": True,
        "period_ym": safe_ym,
        "uploaded_count": len(uploaded_meta),
        "skipped_count": len(skipped),
        "uploaded": uploaded_meta,
        "skipped": skipped,
        "crm_rollover": crm_res.get("meta") if crm_res else None,
        "full_payload": full_payload,
    }


def rollback_upload_version(upload_id: Any, user: Optional[Any] = None) -> InputFileUpload:
    """Activate an older InputFileUpload version and force a full period recompute."""
    target = InputFileUpload.objects.get(pk=upload_id)
    safe_ym = target.period_ym
    spec = SLOT_MAP.get(target.file_slot)

    with transaction.atomic():
        acquire_mis_advisory_lock()
        if spec and spec.is_singleton:
            InputFileUpload.objects.filter(
                period_ym=safe_ym, file_slot=target.file_slot, is_active=True
            ).exclude(pk=target.pk).update(is_active=False)
        else:
            InputFileUpload.objects.filter(
                period_ym=safe_ym, rel_path__iexact=target.rel_path, is_active=True
            ).exclude(pk=target.pk).update(is_active=False)

        target.is_active = True
        target.save(update_fields=["is_active"])

        # Ensure ParsedWorkbookData exists (re-parse from MinIO only if missing)
        if not ParsedWorkbookData.objects.filter(upload=target).exists() and not target.is_generated:
            raw = get_mis_storage().get_bytes(target.minio_object_key, bucket=target.minio_bucket)
            parsed_wb, _ = parse_workbook_bytes(raw, target.original_filename)
            ParsedWorkbookData.objects.create(
                upload=target,
                period_ym=safe_ym,
                file_slot=target.file_slot,
                rel_path=target.rel_path,
                sheets_aoa=parsed_wb,
            )

        if target.file_slot == "prod_plan":
            pw = ParsedWorkbookData.objects.filter(upload=target).first()
            if pw:
                _replace_excel_plan_entries_from_wb(safe_ym, pw.sheets_aoa)

        bundle = load_workbook_bundle_for_period(safe_ym)
        compute_and_store_crm_rollover(safe_ym, trigger_source="SYSTEM", user=user, bundle=bundle)
        recompute_period_snapshot(safe_ym, user=user, bundle=bundle)

    return target


# ==============================================================================
# INPUT FILES STATUS & DOWNLOAD STREAMING
# ==============================================================================
def build_input_files_status(
    period_ym: str,
    *,
    user_obj: Optional[Any] = None,
    safe_user: Optional[Dict[str, Any]] = None,
    is_open_mode: bool = False,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    active_uploads = list(
        InputFileUpload.objects.filter(
            period_ym=safe_ym, is_active=True, is_generated=False
        ).order_by("rel_path")
    )
    by_slot: Dict[str, List[InputFileUpload]] = {}
    for u in active_uploads:
        by_slot.setdefault(u.file_slot, []).append(u)

    standard_inputs: List[Dict[str, Any]] = []
    for spec in STANDARD_GRID_SPECS:
        matches = by_slot.get(spec.slot) or []
        rec = matches[0] if matches else None
        standard_inputs.append({
            "id": spec.slot,
            "name": spec.canonical_name,
            "description": spec.description,
            "required": spec.grid_required,
            "present": rec is not None,
            "fileName": rec.original_filename if rec else spec.canonical_name,
            "relPath": rec.rel_path if rec else "",
            "size": int(rec.file_size) if rec else 0,
            "modified": rec.uploaded_at.isoformat() if rec and rec.uploaded_at else "",
        })

    manpower_units: List[Dict[str, Any]] = []
    for unit in MANPOWER_UNITS:
        slot = MANPOWER_UNIT_TO_SLOT[unit]
        cnt = len(by_slot.get(slot) or [])
        manpower_units.append({"unit": unit, "count": cnt, "present": cnt > 0})

    files_list = [
        {
            "id": str(u.id),
            "slot": u.file_slot,
            "name": u.original_filename,
            "relPath": u.rel_path,
            "size": int(u.file_size),
            "updatedAt": u.uploaded_at.isoformat() if u.uploaded_at else "",
            "modified": u.uploaded_at.isoformat() if u.uploaded_at else "",
            "category": u.subfolder or "Standard Input",
        }
        for u in active_uploads
        if (
            is_open_mode
            or can_actor_view_dataset(
                user_obj,
                safe_user,
                get_dataset_id_for_slot(u.file_slot) or u.file_slot,
                is_open_mode=is_open_mode,
            )
            or (
                str((safe_user or {}).get("role") or "").upper() in ("DATA_ADMIN", "PLANT_HEAD")
            )
        )
    ]

    file_permissions: Dict[str, bool] = {}
    view_permissions: Dict[str, bool] = {}
    for spec in STANDARD_GRID_SPECS:
        file_permissions[spec.slot] = can_actor_edit_dataset(
            user_obj, safe_user, spec.slot, is_open_mode=is_open_mode
        )
        view_permissions[spec.slot] = can_actor_view_dataset(
            user_obj, safe_user, spec.slot, is_open_mode=is_open_mode
        )
    for mp_slot in ("mp_mf1", "mp_mf2", "mp_mf3", "mp_mc"):
        file_permissions[mp_slot] = can_actor_edit_dataset(user_obj, safe_user, mp_slot, is_open_mode=is_open_mode)
        view_permissions[mp_slot] = can_actor_view_dataset(user_obj, safe_user, mp_slot, is_open_mode=is_open_mode)

    return {
        "period_ym": safe_ym,
        "period_label": format_period_label(safe_ym),
        "folder": format_period_store_label(safe_ym),
        "standard_inputs": standard_inputs,
        "manpower_units": manpower_units,
        "db_summary": get_period_db_summary(safe_ym),
        "periods": list_all_periods(),
        "files": files_list,
        "can_bulk_upload": can_actor_bulk_upload(user_obj, safe_user, is_open_mode=is_open_mode),
        "file_permissions": file_permissions,
        "view_permissions": view_permissions,
    }


def find_downloadable_upload(period_ym: str, rel_path: str) -> Optional[InputFileUpload]:
    safe_ym = normalize_period_ym(period_ym)
    clean_rel = str(rel_path or "").replace("\\", "/").strip().lstrip("/")
    if not clean_rel or ".." in PurePosixPath(clean_rel).parts:
        raise ValueError("Invalid download path.")

    qs = InputFileUpload.objects.filter(period_ym=safe_ym, is_active=True)
    exact = qs.filter(rel_path__iexact=clean_rel).order_by("is_generated", "-uploaded_at").first()
    if exact:
        return exact
    base = PurePosixPath(clean_rel).name
    by_name = qs.filter(original_filename__iexact=base).order_by("is_generated", "-uploaded_at").first()
    return by_name


# ==============================================================================
# 4M DEVIATION, CALLOUT & MANPOWER ACTION CRUD
# ==============================================================================
def _default_4m_wf_status_for_role(role: str) -> str:
    return {
        "TEAM_LEADER": "PENDING_SUPERVISOR",
        "SHIFT_SUPERVISOR": "PENDING_COORDINATOR",
        "PRODUCTION_COORDINATOR": "PENDING_MF_MANAGER",
        "MF_MANAGER": "PENDING_PLANT_HEAD",
        "PLANT_HEAD": "PENDING_OPERATION_HEAD",
        "OPERATION_HEAD": "APPROVED_OPERATION_HEAD",
        "DATA_ADMIN": "APPROVED_OPERATION_HEAD",
    }.get(role, "PENDING_MF_MANAGER")


def save_deviation(
    period_ym: str,
    entry: Dict[str, Any],
    *,
    actor: Optional[Dict[str, Any]] = None,
    user_obj: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    key = str(entry.get("Key") or "").strip()
    if not key:
        return 400, {"ok": False, "error": "Missing record Key"}

    entry_id = str(entry.get("Entry_ID") or "").strip() or f"DEV_{int(time.time() * 1000)}"
    existing = Deviation4M.objects.filter(period_ym=safe_ym, entry_id=entry_id).first()

    actor_role = str((actor or {}).get("role") or (existing.created_by_role if existing else ""))
    actor_name = str((actor or {}).get("full_name") or (existing.created_by if existing else ""))
    actor_username = str((actor or {}).get("username") or "")

    shift_raw = str(entry.get("Shift") or (existing.shift if existing else "ALL")).strip().upper()
    norm_shift = shift_raw if shift_raw in ("A", "B", "C") else "ALL"
    entry_date = norm_dev_iso_date(entry.get("Entry_Date") if entry.get("Entry_Date") is not None else (existing.entry_date if existing else ""))
    report_date = norm_dev_iso_date(entry.get("Report_Date") if entry.get("Report_Date") is not None else (existing.report_date if existing else "")) or entry_date
    eff_entry_date = entry_date or report_date

    mf_val = str(entry.get("Mini Factory") or (existing.mini_factory if existing else "")).strip()
    part_val = str(entry.get("Product Number") or (existing.product_number if existing else "ALL")).strip()
    cat_val = str(entry.get("4M Category") or (existing.category_4m if existing else "Machine")).strip()
    issues_val = str(entry.get("Issues") or "").strip()
    action_val = str(entry.get("Action Taken") or "").strip()

    # Team Leader single-submission constraint unless returned/rejected
    tl_editable = {"", "RETURNED_TO_TL", "REJECTED_BY_COORDINATOR"}
    if existing and actor_role == "TEAM_LEADER" and str(existing.workflow_status or "") not in tl_editable:
        return 400, {
            "ok": False,
            "error": "This 4M entry has already been submitted and cannot be submitted again unless returned or rejected.",
        }

    wf_status = existing.workflow_status if existing else _default_4m_wf_status_for_role(actor_role)
    if existing and actor_role == "TEAM_LEADER" and existing.workflow_status in ("RETURNED_TO_TL", "REJECTED_BY_COORDINATOR"):
        wf_status = "PENDING_SUPERVISOR"
    if actor_role == "MF_MANAGER" and entry.get("mf_manager_submit"):
        wf_status = "PENDING_PLANT_HEAD"

    # Duplicate prevention for brand-new submissions
    if existing is None:
        dup = Deviation4M.objects.filter(
            period_ym=safe_ym,
            mini_factory=mf_val,
            shift=norm_shift,
            product_number=part_val,
            category_4m=cat_val,
            issues=issues_val,
            action_taken=action_val,
            entry_date=eff_entry_date,
            created_by=actor_name,
            workflow_status=wf_status,
        ).order_by("-id").first()
        if dup is not None:
            return 200, {"ok": True, "duplicate_prevented": True, "record": dup.to_frontend_dict()}

    now_disp = _now_display()
    defaults = {
        "key": key,
        "level": str(entry.get("Level") or (existing.level if existing else "PART")).strip(),
        "mini_factory": mf_val,
        "product_number": part_val,
        "product_name": str(entry.get("Product Name") or (existing.product_name if existing else "")).strip(),
        "category_4m": cat_val,
        "issues": issues_val,
        "action_taken": action_val,
        "responsible": str(entry.get("Responsible") or "").strip(),
        "target_date": norm_dev_iso_date(entry.get("Target Date")),
        "recoverable": str(entry.get("Recoverable") or "Yes").strip(),
        "escalation": str(entry.get("Escalation") or "None").strip(),
        "status": str(entry.get("Status") or "Open").strip(),
        "updated_at_display": now_disp,
        "report_date": report_date,
        "updated_by": user_obj,
        "shift": norm_shift,
        "entry_date": eff_entry_date,
        "workflow_status": wf_status,
        "created_by": existing.created_by if existing and existing.created_by else actor_name,
        "created_by_role": existing.created_by_role if existing and existing.created_by_role else actor_role,
        "mf_manager_by": actor_name if actor_role == "MF_MANAGER" else (existing.mf_manager_by if existing else ""),
        "mf_manager_remark": (
            str(entry.get("MF_Manager_Remark")).strip()
            if entry.get("MF_Manager_Remark") is not None
            else (existing.mf_manager_remark if existing else "")
        ),
    }

    with transaction.atomic():
        register_period(safe_ym, created_by=user_obj)
        prev_status = existing.workflow_status if existing else "NEW"
        obj, _ = Deviation4M.objects.update_or_create(
            period_ym=safe_ym,
            entry_id=entry_id,
            defaults=defaults,
        )
        if actor:
            record_workflow_audit(
                safe_ym,
                item_type="DEVIATION_4M",
                item_key=obj.entry_id,
                entry_date=obj.entry_date,
                mf=obj.mini_factory,
                shift=obj.shift,
                part=obj.product_number,
                from_status=prev_status,
                to_status=obj.workflow_status,
                action="UPDATED_4M" if existing else "CREATED_4M",
                actor_username=actor_username,
                actor_name=actor_name,
                actor_role=actor_role,
                remark=f"{obj.category_4m}: {obj.issues[:140]}",
            )

    mirror_deviations_to_minio(safe_ym, user=user_obj)
    return 200, {"ok": True, "record": obj.to_frontend_dict()}


def delete_deviation(period_ym: str, entry_id: str, user_obj: Optional[Any] = None) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    Deviation4M.objects.filter(period_ym=safe_ym, entry_id=str(entry_id or "").strip()).delete()
    mirror_deviations_to_minio(safe_ym, user=user_obj)
    return {"ok": True}


# ==============================================================================
# TODAY'S PRODUCTION PLAN ESCALATION CRUD (v40+)
# ==============================================================================
ALLOWED_TODAY_ESC_RISKS = frozenset(
    {"Material", "Machine", "Man", "Method", "Quality", "Tooling", "Logistics", "Other"}
)
ALLOWED_TODAY_ESC_PRIORITIES = frozenset({"Critical", "High", "Medium"})
ALLOWED_TODAY_ESC_STATUSES = frozenset({"Escalated", "In Progress", "Mitigated", "Closed"})


def save_today_escalation(
    period_ym: str,
    entry: Dict[str, Any],
    *,
    actor: Optional[Dict[str, Any]] = None,
    user_obj: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    plan_date = norm_dev_iso_date(entry.get("Plan_Date"))
    if not ISO_DATE_RE.match(plan_date):
        return 400, {"ok": False, "error": "Valid Plan_Date (YYYY-MM-DD) is required."}

    mf_val = str(entry.get("Mini Factory") or "").strip()
    if not mf_val:
        return 400, {"ok": False, "error": "Mini Factory is required."}

    issue_val = str(entry.get("Issue / Bottleneck") or "").strip()
    if not issue_val:
        return 400, {"ok": False, "error": "Issue / Bottleneck is required."}

    esc_id = str(entry.get("Esc_ID") or "").strip() or f"ESC_{int(time.time() * 1000)}"
    existing = TodayEscalation.objects.filter(period_ym=safe_ym, esc_id=esc_id).first()

    level_val = "MF" if str(entry.get("Level") or "PART").strip().upper() == "MF" else "PART"
    risk_raw = str(entry.get("Risk Category") or "Material").strip()
    risk_val = risk_raw if risk_raw in ALLOWED_TODAY_ESC_RISKS else "Material"
    prio_raw = str(entry.get("Priority") or "High").strip()
    prio_val = prio_raw if prio_raw in ALLOWED_TODAY_ESC_PRIORITIES else "High"
    status_raw = str(entry.get("Status") or "Escalated").strip()
    status_val = status_raw if status_raw in ALLOWED_TODAY_ESC_STATUSES else "Escalated"

    now_disp = _now_display()
    defaults = {
        "plan_date": plan_date,
        "level": level_val,
        "mini_factory": mf_val,
        "product_number": str(entry.get("Product Number") or "ALL").strip() or "ALL",
        "product_name": str(entry.get("Product Name") or "").strip(),
        "risk_category": risk_val,
        "priority": prio_val,
        "issue_bottleneck": issue_val,
        "management_intervention": str(entry.get("Management Intervention") or "").strip(),
        "escalated_to": str(entry.get("Escalated To") or "").strip(),
        "action_owner": str(entry.get("Action Owner") or "").strip(),
        "target_time": str(entry.get("Target Time") or "").strip(),
        "status": status_val,
        "updated_at_display": now_disp,
        "updated_by": user_obj,
    }

    with transaction.atomic():
        register_period(safe_ym, created_by=user_obj)
        prev_status = existing.status if existing else "NEW"
        obj, _ = TodayEscalation.objects.update_or_create(
            period_ym=safe_ym,
            esc_id=esc_id,
            defaults=defaults,
        )
        if actor:
            record_workflow_audit(
                safe_ym,
                item_type="TODAY_ESCALATION",
                item_key=obj.esc_id,
                entry_date=obj.plan_date,
                mf=obj.mini_factory,
                shift="ALL",
                part=obj.product_number,
                from_status=prev_status,
                to_status=obj.status,
                action="UPDATED_TODAY_ESC" if existing else "CREATED_TODAY_ESC",
                actor_username=str(actor.get("username") or ""),
                actor_name=str(actor.get("full_name") or actor.get("username") or ""),
                actor_role=str(actor.get("role") or ""),
                remark=f"[{obj.priority}/{obj.risk_category}] {obj.issue_bottleneck[:140]}",
            )

    return 200, {"ok": True, "record": obj.to_frontend_dict()}


def delete_today_escalation(period_ym: str, esc_id: str) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    TodayEscalation.objects.filter(period_ym=safe_ym, esc_id=str(esc_id or "").strip()).delete()
    return {"ok": True}


def save_callout(period_ym: str, payload: Dict[str, Any], user_obj: Optional[Any] = None) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    register_period(safe_ym, created_by=user_obj)
    cid = str(payload.get("id") or f"CO_{int(time.time() * 1000)}").strip()
    DashboardCallout.objects.update_or_create(
        period_ym=safe_ym,
        callout_id=cid,
        defaults={
            "section": str(payload.get("section") or "chart-deu-plant").strip(),
            "mf": str(payload.get("mf") or "ALL").strip(),
            "line": str(payload.get("line") or "ALL").strip(),
            "date": str(payload.get("date") or "").strip(),
            "text": str(payload.get("text") or "").strip(),
            "created_at_iso": _now_iso(),
            "created_by": user_obj,
        },
    )
    return {"ok": True, "id": cid}


def delete_callout(period_ym: str, callout_id: str) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    DashboardCallout.objects.filter(period_ym=safe_ym, callout_id=str(callout_id or "").strip()).delete()
    return {"ok": True}


def save_manpower_action(period_ym: str, payload: Dict[str, Any], user_obj: Optional[Any] = None) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    uid = str(payload.get("emp_uid") or payload.get("emp_key") or "").strip()
    if not uid:
        return {"ok": False, "error": "Missing emp_uid"}
    register_period(safe_ym, created_by=user_obj)
    existing = ManpowerAction.objects.filter(period_ym=safe_ym, emp_uid=uid).first()
    hr_status = (
        str(payload.get("hr_status"))
        if payload.get("hr_status") is not None
        else (existing.hr_status if existing else "")
    )
    sup_action = (
        str(payload.get("supervisor_action"))
        if payload.get("supervisor_action") is not None
        else (existing.supervisor_action if existing else "")
    )
    parts = uid.split("::", 1)
    unit = str(payload.get("unit") or (existing.unit if existing else (parts[0] if parts else "MF1")))
    emp_no = str(payload.get("emp_no") or (existing.emp_no if existing else (parts[1] if len(parts) > 1 else "")))
    ManpowerAction.objects.update_or_create(
        period_ym=safe_ym,
        emp_uid=uid,
        defaults={
            "unit": unit,
            "emp_no": emp_no,
            "hr_status": hr_status,
            "supervisor_action": sup_action,
            "updated_by": user_obj,
        },
    )
    return {"ok": True}


# ==============================================================================
# PRODUCTION PLANNER SERVICES (NO LOCAL DISK — EXPORTS TO MINIO)
# ==============================================================================
def _export_merged_plan_to_minio_and_db(
    period_ym: str,
    merged_rows: Sequence[Dict[str, Any]],
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    """Build Production Plan.xlsx in memory from merged rows, store new active prod_plan version, recompute."""
    safe_ym = normalize_period_ym(period_ym)
    by_mf: Dict[str, List[Dict[str, Any]]] = {}
    for r in merged_rows:
        mf = str(r.get("mf") or "MF1").strip()
        by_mf.setdefault(mf, []).append({
            "Date": r["date"],
            "Mini Factory": mf,
            "Line": r.get("line") or mf,
            "Product Number": r["part"],
            "Product Name": r.get("name") or r["part"],
            "A": _clean_non_neg(r.get("shift_a")),
            "B": _clean_non_neg(r.get("shift_b")),
            "C": _clean_non_neg(r.get("shift_c")),
            "Total": _clean_non_neg(r.get("plan_qty", r.get("total_qty", 0))),
        })

    sheet_order = ["MF1", "MF2", "MF3", "Machining"]
    all_mfs = [m for m in sheet_order if by_mf.get(m)] + [m for m in by_mf.keys() if m not in sheet_order]
    headers = ["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"]

    sheets_spec = []
    for mf_name in all_mfs:
        sorted_rows = sorted(
            by_mf[mf_name],
            key=lambda x: (str(x["Date"]), str(x["Product Number"])),
        )
        sheets_spec.append((mf_name[:31], sorted_rows, headers))
    if not sheets_spec:
        sheets_spec.append(("MF1", [], headers))

    raw_bytes = write_sheets_of_dicts_to_xlsx_bytes(sheets_spec)
    parsed_wb, row_count = parse_workbook_bytes(raw_bytes, "Production Plan.xlsx")

    storage = get_mis_storage()
    obj_key = build_object_key(safe_ym, "prod_plan", "Production Plan.xlsx", is_generated=False)
    put_res = storage.put_bytes(
        obj_key,
        raw_bytes,
        content_type=guess_excel_content_type("Production Plan.xlsx"),
    )
    sha = hashlib.sha256(raw_bytes).hexdigest()

    with transaction.atomic():
        acquire_mis_advisory_lock()
        register_period(safe_ym, created_by=user)
        InputFileUpload.objects.filter(
            period_ym=safe_ym, file_slot="prod_plan", is_active=True, is_generated=False
        ).update(is_active=False)
        upload_rec = InputFileUpload.objects.create(
            period_ym=safe_ym,
            file_slot="prod_plan",
            subfolder="",
            rel_path="Production Plan.xlsx",
            original_filename="Production Plan.xlsx",
            storage_backend=put_res["backend"],
            minio_bucket=put_res["bucket"],
            minio_object_key=put_res["key"],
            file_size=len(raw_bytes),
            sha256=sha,
            sheet_names=parsed_wb.get("SheetNames") or [],
            row_count=row_count,
            is_active=True,
            is_generated=False,
            uploaded_by=user,
            notes="Synced from Production Planner",
        )
        ParsedWorkbookData.objects.create(
            upload=upload_rec,
            period_ym=safe_ym,
            file_slot="prod_plan",
            rel_path="Production Plan.xlsx",
            sheets_aoa=parsed_wb,
        )
        bundle = load_workbook_bundle_for_period(safe_ym)
        compute_and_store_crm_rollover(safe_ym, trigger_source="AUTO_PLAN_UPDATE", user=user, bundle=bundle)
        full_payload = recompute_period_snapshot(safe_ym, user=user, bundle=bundle)

    return full_payload


def save_planner_rows(
    period_ym: str,
    rows: Sequence[Dict[str, Any]],
    *,
    user: Optional[Any] = None,
    mode: str = "upsert",
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    now_iso = _now_iso()

    bundle_before = load_workbook_bundle_for_period(safe_ym)
    existing_merged = merge_production_plan_rows(
        bundle_before.singletons.get("prod_plan"), get_daily_plan_entries(safe_ym)
    )

    saved_count = 0
    keep_keys = set()
    with transaction.atomic():
        register_period(safe_ym, created_by=user)
        for r in rows:
            date_s = str(r.get("date") or "").strip()
            mf_s = str(r.get("mf") or "").strip()
            part_s = str(r.get("part") or "").strip()
            if not ISO_DATE_RE.match(date_s) or not mf_s or not part_s:
                continue
            s_a = _clean_non_neg(r.get("shift_a"))
            s_b = _clean_non_neg(r.get("shift_b"))
            s_c = _clean_non_neg(r.get("shift_c"))
            sum_sh = round(s_a + s_b + s_c, 2)
            explicit_tot = _clean_non_neg(r.get("total_qty", r.get("plan_qty", 0)))
            tot = sum_sh if sum_sh > 0 else explicit_tot
            plan_key = f"{date_s}::{mf_s}::{part_s}"
            keep_keys.add(f"{date_s}|{mf_s.lower()}|{part_s.lower()}")
            DailyPlanEntry.objects.update_or_create(
                period_ym=safe_ym,
                plan_key=plan_key,
                defaults={
                    "date": date_s,
                    "mf": mf_s,
                    "line": str(r.get("line") or mf_s).strip(),
                    "part": part_s,
                    "name": str(r.get("name") or part_s).strip(),
                    "shift_a": s_a,
                    "shift_b": s_b,
                    "shift_c": s_c,
                    "total_qty": tot,
                    "source": "MANUAL",
                    "updated_at_iso": now_iso,
                },
            )
            saved_count += 1

        if mode == "replace":
            for old in existing_merged:
                ok_k = f"{old['date']}|{old['mf'].lower()}|{old['part'].lower()}"
                if ok_k not in keep_keys:
                    DailyPlanEntry.objects.filter(
                        period_ym=safe_ym, plan_key=f"{old['date']}::{old['mf']}::{old['part']}"
                    ).delete()

    if mode == "replace":
        merged_after = get_daily_plan_entries(safe_ym)
    else:
        merged_after = merge_production_plan_rows(
            bundle_before.singletons.get("prod_plan"), get_daily_plan_entries(safe_ym)
        )

    full_payload = _export_merged_plan_to_minio_and_db(safe_ym, merged_after, user=user)
    return saved_count, full_payload


def delete_planner_row(
    period_ym: str,
    date_s: str,
    mf_s: str,
    part_s: str,
    *,
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    bundle_before = load_workbook_bundle_for_period(safe_ym)
    existing_merged = merge_production_plan_rows(
        bundle_before.singletons.get("prod_plan"), get_daily_plan_entries(safe_ym)
    )
    plan_key = f"{date_s}::{mf_s}::{part_s}"
    DailyPlanEntry.objects.filter(period_ym=safe_ym, plan_key=plan_key).delete()
    remaining = [
        r for r in existing_merged
        if not (
            r["date"] == date_s
            and r["mf"].lower() == mf_s.lower()
            and r["part"].lower() == part_s.lower()
        )
    ]
    return _export_merged_plan_to_minio_and_db(safe_ym, remaining, user=user)


def upload_planner_workbook(
    period_ym: str,
    filename: str,
    raw_bytes: bytes,
    *,
    user: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    parsed_wb, _ = parse_workbook_bytes(raw_bytes, filename)
    validate_parsed_workbook_for_slot("prod_plan", parsed_wb, filename)

    status, res = ingest_uploaded_files(
        safe_ym,
        [("Production Plan.xlsx", raw_bytes, "Production Plan.xlsx", "")],
        user=user,
        sync_plan_db=True,
    )
    if status != 200:
        return status, res
    imported_count = DailyPlanEntry.objects.filter(period_ym=safe_ym).count()
    return 200, {
        "ok": True,
        "file_name": filename,
        "imported_count": imported_count,
        "full_payload": res["full_payload"],
    }


# ==============================================================================
# TEAM LEADER SHIFT ACTUALS & 6-STAGE WORKFLOW (§9.5, §9.6)
# ==============================================================================
def save_shift_actuals(
    period_ym: str,
    entries: Sequence[Dict[str, Any]],
    *,
    actor: Optional[Dict[str, Any]] = None,
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    now_iso = _now_iso()
    server_today = get_plant_today_iso()
    actor_role = str((actor or {}).get("role") or "")
    actor_name = str((actor or {}).get("full_name") or "")
    actor_username = str((actor or {}).get("username") or "")

    tl_editable_statuses = {"", "PENDING_SUPERVISOR", "RETURNED_TO_TL", "REJECTED_BY_COORDINATOR"}

    saved_count = 0
    skipped_locked = 0
    skipped_past_day = 0

    with transaction.atomic():
        register_period(safe_ym, created_by=user)
        for e in entries:
            date_s = str(e.get("date") or "").strip()
            mf_s = str(e.get("mf") or "").strip()
            part_s = str(e.get("part") or "").strip()
            shift_s = str(e.get("shift") or "").strip().upper()
            if not ISO_DATE_RE.match(date_s) or not mf_s or not part_s or shift_s not in ("A", "B", "C"):
                continue

            # Same-day lock for Team Leaders
            if actor_role == "TEAM_LEADER" and date_s != server_today:
                skipped_past_day += 1
                continue

            entry_key = f"{date_s}::{mf_s}::{part_s}::{shift_s}"
            prev = ShiftActualEntry.objects.filter(period_ym=safe_ym, entry_key=entry_key).first()

            # Status lock for Team Leaders
            if actor_role == "TEAM_LEADER" and prev is not None and str(prev.workflow_status or "") not in tl_editable_statuses:
                skipped_locked += 1
                continue

            next_status = "PENDING_SUPERVISOR" if (prev is None or actor_role == "TEAM_LEADER") else (prev.workflow_status or "PENDING_SUPERVISOR")

            plan_qty = _clean_non_neg(e.get("plan_qty"))
            actual_qty = _clean_non_neg(e.get("actual_qty"))
            scrap_qty = _clean_non_neg(e.get("scrap_qty"))
            downtime_mins = _clean_non_neg(e.get("downtime_mins"))
            old_qty = round(float(prev.actual_qty), 2) if prev is not None else 0.0
            is_unplanned = bool(e.get("is_unplanned")) or (prev is not None and prev.is_unplanned) or (plan_qty <= 0)

            tl_name = str(e.get("team_leader") or actor_name or (prev.team_leader if prev else "")).strip()[:80]
            submitter = actor_username or (prev.submitted_by if prev else tl_name)

            ShiftActualEntry.objects.update_or_create(
                period_ym=safe_ym,
                entry_key=entry_key,
                defaults={
                    "date": date_s,
                    "mf": mf_s,
                    "line": str(e.get("line") or mf_s).strip(),
                    "part": part_s,
                    "name": str(e.get("name") or part_s).strip(),
                    "shift": shift_s,
                    "plan_qty": plan_qty,
                    "actual_qty": actual_qty,
                    "scrap_qty": scrap_qty,
                    "downtime_mins": downtime_mins,
                    "team_leader": tl_name,
                    "remarks": str(e.get("remarks") or "").strip()[:500],
                    "workflow_status": next_status,
                    "submitted_by": submitter,
                    "is_unplanned": is_unplanned,
                    "created_on_date": prev.created_on_date if (prev and prev.created_on_date) else server_today,
                    "updated_at_iso": now_iso,
                },
            )

            if actor:
                if prev is not None:
                    audit_action = "EDITED_SHIFT_ENTRY"
                elif is_unplanned:
                    audit_action = "ADDED_UNPLANNED_ENTRY"
                else:
                    audit_action = "SUBMITTED_SHIFT_ENTRY"

                record_workflow_audit(
                    safe_ym,
                    item_type="SHIFT_ACTUAL",
                    item_key=entry_key,
                    entry_date=date_s,
                    mf=mf_s,
                    shift=shift_s,
                    part=part_s,
                    from_status=prev.workflow_status if prev else "NEW",
                    to_status=next_status,
                    action=audit_action,
                    actor_username=actor_username,
                    actor_name=actor_name,
                    actor_role=actor_role,
                    remark=f"TL Qty: {old_qty:g} -> {actual_qty:g} (Plan: {plan_qty:g})",
                )
            saved_count += 1

    if saved_count > 0:
        recompute_period_snapshot(safe_ym, user=user)

    return {
        "ok": True,
        "saved_count": saved_count,
        "skipped_locked": skipped_locked,
        "skipped_past_day": skipped_past_day,
        "server_today": server_today,
        "updated_at": now_iso,
    }


def apply_workflow_transition(
    period_ym: str,
    *,
    item_type: str,
    item_key: str,
    action: str,
    remark: str,
    actor: Dict[str, Any],
    mf_4m_update: Optional[Dict[str, Any]] = None,
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    now_iso = _now_iso()
    now_disp = _now_display()
    rem = str(remark or "").strip()[:500]
    act = str(action or "").strip().upper()
    key = str(item_key or "").strip()
    if not key:
        return {"ok": False, "error": "Missing item key."}

    role = str(actor.get("role") or "").upper()
    actor_mf = str(actor.get("assigned_mf") or "ALL")
    actor_shift = str(actor.get("assigned_shift") or "ALL")
    actor_name = str(actor.get("full_name") or actor.get("username") or "")
    actor_username = str(actor.get("username") or "")

    if item_type == "SHIFT_ACTUAL":
        row = ShiftActualEntry.objects.filter(period_ym=safe_ym, entry_key=key).first()
        if row is None:
            return {"ok": False, "error": "Shift entry not found."}

        from_status = row.workflow_status or "PENDING_SUPERVISOR"
        if role == "SHIFT_SUPERVISOR":
            if not shift_matches(actor_shift, row.shift):
                return {"ok": False, "error": f"You can only verify Shift {actor_shift} entries."}
            if act == "VERIFY":
                to_status = "PENDING_COORDINATOR"
            elif act == "RETURN":
                to_status = "RETURNED_TO_TL"
            else:
                return {"ok": False, "error": "Shift Supervisor can only VERIFY or RETURN shift entries."}
            row.workflow_status = to_status
            row.supervisor_by = actor_name
            row.supervisor_at = now_iso
            row.supervisor_remark = rem
        elif role == "PRODUCTION_COORDINATOR":
            if not mf_matches(actor_mf, row.mf):
                return {"ok": False, "error": f"You can only accept/reject entries for {actor_mf}."}
            if act == "ACCEPT":
                to_status = "PENDING_MF_MANAGER"
            elif act == "REJECT":
                to_status = "REJECTED_BY_COORDINATOR"
            else:
                return {"ok": False, "error": "Production Coordinator can only ACCEPT or REJECT entries."}
            row.workflow_status = to_status
            row.coordinator_by = actor_name
            row.coordinator_at = now_iso
            row.coordinator_decision = act
            row.coordinator_remark = rem
        elif role == "MF_MANAGER":
            if not mf_matches(actor_mf, row.mf):
                return {"ok": False, "error": f"You can only manage entries for {actor_mf}."}
            if act == "APPROVE_ESCALATE":
                to_status = "PENDING_PLANT_HEAD"
            elif act == "RETURN":
                to_status = "PENDING_COORDINATOR"
            else:
                return {"ok": False, "error": "Mini Factory Manager can APPROVE_ESCALATE or RETURN entries."}
            row.workflow_status = to_status
            row.mf_manager_by = actor_name
            row.mf_manager_at = now_iso
            row.mf_manager_remark = rem
        elif role in ("PLANT_HEAD", "DATA_ADMIN"):
            if act == "APPROVE_TO_OP_HEAD":
                to_status = "PENDING_OPERATION_HEAD"
            elif act == "FINAL_APPROVE":
                to_status = "APPROVED_OPERATION_HEAD"
            elif act == "RETURN":
                to_status = "PENDING_MF_MANAGER"
            else:
                return {"ok": False, "error": "Plant Head / Data Admin can APPROVE_TO_OP_HEAD, FINAL_APPROVE, or RETURN."}
            row.workflow_status = to_status
            row.plant_head_by = actor_name
            row.plant_head_at = now_iso
            row.plant_head_remark = rem
        else:
            return {"ok": False, "error": "Your role cannot approve workflow items."}

        row.updated_at_iso = now_iso
        row.save()
        record_workflow_audit(
            safe_ym,
            item_type="SHIFT_ACTUAL",
            item_key=key,
            entry_date=row.date,
            mf=row.mf,
            shift=row.shift,
            part=row.part,
            from_status=from_status,
            to_status=to_status,
            action=act,
            actor_username=actor_username,
            actor_name=actor_name,
            actor_role=role,
            remark=rem,
        )
        return {"ok": True, "from_status": from_status, "to_status": to_status}

    # item_type == "DEVIATION_4M"
    dev = Deviation4M.objects.filter(period_ym=safe_ym, entry_id=key).first()
    if dev is None:
        return {"ok": False, "error": "4M Deviation record not found."}

    from_status = dev.workflow_status or "PENDING_MF_MANAGER"
    if role == "SHIFT_SUPERVISOR":
        if dev.shift and dev.shift != "ALL" and not shift_matches(actor_shift, dev.shift):
            return {"ok": False, "error": f"You can only verify Shift {actor_shift} 4M issues."}
        if act == "VERIFY":
            to_status = "PENDING_COORDINATOR"
        elif act == "RETURN":
            to_status = "RETURNED_TO_TL"
        else:
            return {"ok": False, "error": "Shift Supervisor can only VERIFY or RETURN."}
        dev.workflow_status = to_status
        dev.supervisor_by = actor_name
        dev.supervisor_remark = rem
    elif role == "PRODUCTION_COORDINATOR":
        if not mf_matches(actor_mf, dev.mini_factory):
            return {"ok": False, "error": f"You can only accept/reject deviations for {actor_mf}."}
        if act == "ACCEPT":
            to_status = "PENDING_MF_MANAGER"
        elif act == "REJECT":
            to_status = "REJECTED_BY_COORDINATOR"
        else:
            return {"ok": False, "error": "Production Coordinator can only ACCEPT or REJECT deviations."}
        dev.workflow_status = to_status
        dev.coordinator_decision = act
        dev.coordinator_by = actor_name
        dev.coordinator_remark = rem
    elif role == "MF_MANAGER":
        if not mf_matches(actor_mf, dev.mini_factory):
            return {"ok": False, "error": f"You can only manage 4M deviations for {actor_mf}."}
        if act == "APPROVE_ESCALATE":
            to_status = "PENDING_PLANT_HEAD"
        elif act == "RETURN":
            to_status = "PENDING_COORDINATOR"
        else:
            return {"ok": False, "error": "Mini Factory Manager can APPROVE_ESCALATE or RETURN."}
        u = mf_4m_update or {}
        if u.get("category_4m"):
            dev.category_4m = str(u["category_4m"]).strip()
        if "issues" in u and u["issues"] is not None:
            dev.issues = str(u["issues"]).strip()
        if "action_taken" in u and u["action_taken"] is not None:
            dev.action_taken = str(u["action_taken"]).strip()
        if "responsible" in u and u["responsible"] is not None:
            dev.responsible = str(u["responsible"]).strip()
        if "target_date" in u and u["target_date"] is not None:
            dev.target_date = str(u["target_date"]).strip()
        if u.get("recoverable"):
            dev.recoverable = str(u["recoverable"]).strip()
        if u.get("escalation"):
            dev.escalation = str(u["escalation"]).strip()
        if u.get("status"):
            dev.status = str(u["status"]).strip()
        dev.workflow_status = to_status
        dev.mf_manager_by = actor_name
        dev.mf_manager_remark = rem
    elif role in ("PLANT_HEAD", "DATA_ADMIN"):
        if act == "APPROVE_TO_OP_HEAD":
            to_status = "PENDING_OPERATION_HEAD"
        elif act == "FINAL_APPROVE":
            to_status = "APPROVED_OPERATION_HEAD"
        elif act == "RETURN":
            to_status = "PENDING_MF_MANAGER"
        else:
            return {"ok": False, "error": "Plant Head / Data Admin can APPROVE_TO_OP_HEAD, FINAL_APPROVE, or RETURN."}
        u = mf_4m_update or {}
        if u.get("category_4m"):
            dev.category_4m = str(u["category_4m"]).strip()
        if "issues" in u and u["issues"] is not None:
            dev.issues = str(u["issues"]).strip()
        if "action_taken" in u and u["action_taken"] is not None:
            dev.action_taken = str(u["action_taken"]).strip()
        if "responsible" in u and u["responsible"] is not None:
            dev.responsible = str(u["responsible"]).strip()
        if "target_date" in u and u["target_date"] is not None:
            dev.target_date = norm_dev_iso_date(u["target_date"])
        if u.get("recoverable"):
            dev.recoverable = str(u["recoverable"]).strip()
        if u.get("escalation"):
            dev.escalation = str(u["escalation"]).strip()
        if u.get("status"):
            dev.status = str(u["status"]).strip()
        dev.workflow_status = to_status
        dev.plant_head_by = actor_name
        dev.plant_head_remark = rem
    else:
        return {"ok": False, "error": "Your role cannot perform workflow actions on 4M deviations."}

    dev.updated_at_display = now_disp
    dev.updated_by = user
    dev.save()
    record_workflow_audit(
        safe_ym,
        item_type="DEVIATION_4M",
        item_key=key,
        entry_date=dev.entry_date,
        mf=dev.mini_factory,
        shift=dev.shift,
        part=dev.product_number,
        from_status=from_status,
        to_status=to_status,
        action=act,
        actor_username=actor_username,
        actor_name=actor_name,
        actor_role=role,
        remark=rem,
    )
    mirror_deviations_to_minio(safe_ym, user=user)
    return {"ok": True, "from_status": from_status, "to_status": to_status}


def apply_bulk_workflow_transitions(
    period_ym: str,
    *,
    items: Sequence[Dict[str, str]],
    action: str,
    remark: str,
    actor: Dict[str, Any],
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    updated_count = 0
    failed_count = 0
    errors: List[str] = []
    for item in items:
        res = apply_workflow_transition(
            period_ym,
            item_type=item["item_type"],
            item_key=item["item_key"],
            action=action,
            remark=remark,
            actor=actor,
            user=user,
        )
        if res.get("ok"):
            updated_count += 1
        else:
            failed_count += 1
            if res.get("error"):
                errors.append(f"{item['item_key']}: {res['error']}")
    return {
        "ok": updated_count > 0,
        "updated_count": updated_count,
        "failed_count": failed_count,
        "succeeded": updated_count,
        "failed": failed_count,
        "errors": errors[:10],
    }


# ==============================================================================
# DATA HUB SERVICES (POSTGRESQL + MINIO BACKED — NO LOCAL DISK)
# ==============================================================================
def get_data_hub_catalog_for_actor(
    period_ym: str,
    *,
    user_obj: Optional[Any],
    safe_user: Optional[Dict[str, Any]],
    is_open_mode: bool = False,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    bundle = load_workbook_bundle_for_period(safe_ym)
    db_plan_rows = get_daily_plan_entries(safe_ym)

    active_uploads = list(
        InputFileUpload.objects.filter(period_ym=safe_ym, is_active=True, is_generated=False)
    )
    by_slot: Dict[str, List[InputFileUpload]] = {}
    for u in active_uploads:
        by_slot.setdefault(u.file_slot, []).append(u)

    authorized = [
        s for s in DATASET_SPECS
        if can_actor_view_dataset(user_obj, safe_user, s.id, is_open_mode=is_open_mode)
    ]
    needs_master = any(
        s.id in ("master", "crm", "demand", "price", "prod_plan", "mb51", "mb52")
        for s in authorized
    )
    master_parts = get_master_parts_from_bundle(bundle) if needs_master else []

    datasets = []
    for spec in authorized:
        matches = by_slot.get(spec.slot) or []
        rec = matches[0] if matches else None
        present = rec is not None
        if spec.id == "prod_plan":
            row_cnt = len(merge_production_plan_rows(bundle.singletons.get("prod_plan"), db_plan_rows))
        else:
            row_cnt = max(0, int(rec.row_count) - 1) if rec else 0
        can_edit = can_actor_edit_dataset(user_obj, safe_user, spec.id, is_open_mode=is_open_mode)
        datasets.append({
            "id": spec.id,
            "code": spec.code,
            "title": spec.title,
            "fileName": spec.file_name,
            "category": spec.category,
            "frequencyLabel": spec.frequency_label,
            "editableMonthlyNote": spec.editable_monthly_note,
            "description": spec.description,
            "isMultiSheet": spec.is_multi_sheet,
            "mfScope": spec.mf_scope,
            "present": present,
            "size": int(rec.file_size) if rec else 0,
            "modified": rec.uploaded_at.isoformat() if (rec and rec.uploaded_at) else "",
            "rowCount": row_cnt,
            "canEdit": can_edit,
            "canUpload": can_edit,
            "canTemplate": True,
        })

    file_permissions = {
        s.id: can_actor_edit_dataset(user_obj, safe_user, s.id, is_open_mode=is_open_mode)
        for s in DATASET_SPECS
    }
    view_permissions = {
        s.id: can_actor_view_dataset(user_obj, safe_user, s.id, is_open_mode=is_open_mode)
        for s in DATASET_SPECS
    }
    return {
        "period_ym": safe_ym,
        "can_bulk_upload": can_actor_bulk_upload(user_obj, safe_user, is_open_mode=is_open_mode),
        "file_permissions": file_permissions,
        "view_permissions": view_permissions,
        "datasets": datasets,
        "master_parts": master_parts,
    }


def read_data_hub_dataset(
    period_ym: str,
    dataset_id: str,
    requested_sheet: Optional[str] = None,
    *,
    safe_user: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    bundle = load_workbook_bundle_for_period(safe_ym)
    db_plan = get_daily_plan_entries(safe_ym) if dataset_id == "prod_plan" else ()
    dataset = read_dataset_from_bundle(
        bundle, safe_ym, dataset_id, db_plan_rows=db_plan, requested_sheet=requested_sheet
    )
    return filter_dataset_rows_for_actor(dataset, safe_user)


def save_data_hub_dataset(
    period_ym: str,
    dataset_id: str,
    rows: Sequence[Dict[str, Any]],
    *,
    user: Optional[Any] = None,
    sheet: Optional[str] = None,
    date_cols: Optional[Sequence[str]] = None,
    mode: str = "upsert",
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        raise ValueError(f"Unknown dataset id: {dataset_id}")

    if spec.id == "prod_plan":
        saved_cnt, full_payload = save_planner_rows(safe_ym, rows, user=user, mode=mode)
        crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
        return {
            "saved_count": saved_cnt,
            "crm_rollover": crm_row.meta_json if crm_row else None,
            "dataset": read_data_hub_dataset(safe_ym, dataset_id, sheet),
            "full_payload": full_payload,
        }

    bundle = load_workbook_bundle_for_period(safe_ym)
    raw_bytes, fname, saved_cnt = build_dataset_xlsx_bytes(
        bundle, safe_ym, dataset_id, rows, sheet=sheet, date_cols=date_cols
    )
    rel_path = f"{spec.rel_dest}/{fname}" if spec.is_folder else spec.rel_dest
    subfolder = spec.rel_dest if spec.is_folder else ""

    status, ingest_res = ingest_uploaded_files(
        safe_ym,
        [(fname, raw_bytes, rel_path, subfolder)],
        user=user,
    )
    if status != 200:
        raise ValueError(ingest_res.get("error") or "Failed to persist dataset")

    return {
        "saved_count": saved_cnt,
        "crm_rollover": ingest_res.get("crm_rollover"),
        "dataset": read_data_hub_dataset(safe_ym, dataset_id, sheet),
        "full_payload": ingest_res["full_payload"],
    }


def build_data_hub_template(period_ym: str, dataset_id: str) -> Tuple[str, bytes]:
    safe_ym = normalize_period_ym(period_ym)
    bundle = load_workbook_bundle_for_period(safe_ym)
    return build_template_xlsx_bytes(bundle, safe_ym, dataset_id)


def upload_data_hub_file(
    period_ym: str,
    dataset_id: str,
    filename: str,
    raw_bytes: bytes,
    *,
    user: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        return 404, {"ok": False, "error": "Dataset not found."}

    if spec.is_folder and spec.mf_scope:
        safe_name = PurePosixPath(str(filename or f"{spec.mf_scope}_Attendance.xlsx").replace("\\", "/")).name
        rel_path = f"{spec.rel_dest}/{safe_name}"
        subfolder = spec.rel_dest
        target_name = safe_name
    else:
        target_name = spec.file_name
        rel_path = spec.rel_dest
        subfolder = ""

    status, ingest_res = ingest_uploaded_files(
        safe_ym,
        [(target_name, raw_bytes, rel_path, subfolder)],
        user=user,
    )
    if status != 200:
        return status, ingest_res

    return 200, {
        "ok": True,
        "file_name": target_name,
        "crm_rollover": ingest_res.get("crm_rollover"),
        "dataset": read_data_hub_dataset(safe_ym, dataset_id),
        "full_payload": ingest_res["full_payload"],
    }
