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

from .biometric import (
    STANDARD_MFS,
    classify_blue_collar,
    compute_absenteeism_stats,
    compute_employee_summaries,
    normalize_line_manager_key,
    parse_biometric_excel_bytes,
    resolve_line_manager_mf,
    round1,
)
from .constants import (
    ADVISORY_LOCK_ID,
    DEVIATION_COLS,
    GENERATED_4M_REL_PATH,
    GENERATED_4M_SLOT,
    GENERATED_INV_ESC_REL_PATH,
    GENERATED_INV_ESC_SLOT,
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
    get_dataset_spec,
    get_master_parts_from_bundle,
    read_dataset_from_bundle,
)
from .engine import (
    WorkbookBundle,
    aoa_to_objects,
    build_scoped_data_for_user,
    build_strict_data,
    clean_part_no,
    clean_str,
    compute_crm_rollover_data,
    find_col,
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
    BiometricAttendanceRecord,
    BiometricFollowupAction,
    BiometricLineManagerMap,
    BiometricUploadBatch,
    CrmRolloverOutput,
    DailyPlanEntry,
    DashboardCallout,
    DashboardSnapshot,
    Deviation4M,
    InputFileUpload,
    InventoryEscalation,
    ManpowerAction,
    ManpowerCalcSnapshot,
    ParsedWorkbookData,
    PartPriceOverride,
    PlanRevisionMetadata,
    ReportingPeriod,
    ShiftActualEntry,
    TodayEscalation,
    WorkflowAuditLog,
)
from .storage import build_object_key, get_mis_storage, guess_excel_content_type
from .todo_rules import (
    get_deviation_lock_and_permissions,
    infer_department_from_legacy_escalation,
    normalize_deviation_type,
    normalize_escalation_yn,
)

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
    rep_dev_cnt = Deviation4M.objects.filter(period_ym=safe_ym, deviation_type="REPORT_DAY").count()
    mf_dev_cnt = Deviation4M.objects.filter(period_ym=safe_ym, deviation_type="MF_4M").count()
    dev_cnt = Deviation4M.objects.filter(period_ym=safe_ym).count()
    today_esc_cnt = TodayEscalation.objects.filter(period_ym=safe_ym).count()
    inv_esc_cnt = InventoryEscalation.objects.filter(period_ym=safe_ym).count()
    price_ov_cnt = PartPriceOverride.objects.filter(period_ym=safe_ym).count()
    bio_cnt = BiometricAttendanceRecord.objects.filter(period_ym=safe_ym, is_blue_collar=True).count()
    co_cnt = DashboardCallout.objects.filter(period_ym=safe_ym).count()
    mp_cnt = ManpowerAction.objects.filter(period_ym=safe_ym).count()
    crm_row = CrmRolloverOutput.objects.filter(period_ym=safe_ym).first()
    snap_row = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()

    return {
        "period_ym": safe_ym,
        "label": format_period_label(safe_ym),
        "deviations_count": dev_cnt,
        "report_day_deviations_count": rep_dev_cnt,
        "mf_4m_deviations_count": mf_dev_cnt,
        "today_escalations_count": today_esc_cnt,
        "inventory_escalations_count": inv_esc_cnt,
        "price_overrides_count": price_ov_cnt,
        "biometric_records_count": bio_cnt,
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
def _normalize_dev_row(d: Deviation4M) -> Dict[str, Any]:
    row = d.to_frontend_dict()
    row["Target Date"] = norm_dev_iso_date(row.get("Target Date"))
    row["Report_Date"] = norm_dev_iso_date(row.get("Report_Date"))
    row["Entry_Date"] = norm_dev_iso_date(row.get("Entry_Date"))
    row["Escalation"] = normalize_escalation_yn(row.get("Escalation"))
    row["Department"] = infer_department_from_legacy_escalation(d.escalation, d.department)
    row["Deviation_Type"] = normalize_deviation_type(d.deviation_type, d.level, d.product_number)
    return row


def get_report_day_deviations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    qs = Deviation4M.objects.filter(period_ym=safe_ym, deviation_type="REPORT_DAY").order_by(
        "-report_date", "-updated_at_display", "-id"
    )
    return [_normalize_dev_row(d) for d in qs]


def get_mf_4m_deviations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    qs = Deviation4M.objects.filter(period_ym=safe_ym, deviation_type="MF_4M").order_by(
        "-updated_at_display", "-id"
    )
    return [_normalize_dev_row(d) for d in qs]


def get_deviations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [
        _normalize_dev_row(d)
        for d in Deviation4M.objects.filter(period_ym=safe_ym).order_by("-updated_at_display", "-id")
    ]


def get_price_overrides_map(period_ym: str) -> Dict[str, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    out: Dict[str, Dict[str, Any]] = {}
    for row in PartPriceOverride.objects.filter(period_ym=safe_ym):
        p = str(row.part_no or "").strip()
        v = float(row.unit_price or 0.0)
        if p and v > 0:
            out[p] = {
                "part_no": p,
                "product_name": row.product_name or "",
                "unit_price": round(v, 4),
                "updated_by": row.updated_by_name or "",
                "updated_at": row.updated_at_iso or "",
            }
    return out


def save_bulk_price_overrides(
    period_ym: str,
    entries: Sequence[Dict[str, Any]],
    *,
    actor_name: str = "",
    user: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    now_disp = _now_display()
    saved = 0
    with transaction.atomic():
        register_period(safe_ym, created_by=user)
        for e in entries:
            p = str(e.get("part_no") or e.get("part") or "").strip()
            price = to_float(e.get("unit_price"))
            if not p or price <= 0:
                continue
            PartPriceOverride.objects.update_or_create(
                period_ym=safe_ym,
                part_no=p,
                defaults={
                    "product_name": str(e.get("product_name") or e.get("name") or "").strip(),
                    "unit_price": round(price, 4),
                    "updated_by_name": str(actor_name or "").strip(),
                    "updated_by": user,
                    "updated_at_iso": now_disp,
                },
            )
            saved += 1
    if saved == 0:
        return 400, {"ok": False, "saved_count": 0, "error": "Please enter valid positive unit prices (> 0)."}
    full_payload = recompute_period_snapshot(safe_ym, user=user)
    return 200, {"ok": True, "saved_count": saved, "full_payload": full_payload}


def get_inventory_escalations(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [
        r.to_frontend_dict()
        for r in InventoryEscalation.objects.filter(period_ym=safe_ym).order_by("-updated_at_display", "-id")
    ]


def record_plan_revision(
    period_ym: str,
    *,
    by: str = "Production Planner",
    role: str = "",
    source: str = "PLANNER_UPDATE",
    summary: str = "",
    revised_at_iso: Optional[str] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    existing = PlanRevisionMetadata.objects.filter(period_ym=safe_ym).first()
    prev_rev = max(0, int(existing.revision_no)) if existing else 0
    obj, _ = PlanRevisionMetadata.objects.update_or_create(
        period_ym=safe_ym,
        defaults={
            "revision_no": prev_rev + 1,
            "last_revised_at": revised_at_iso or _now_iso(),
            "last_revised_by": str(by or "Production Planner").strip()[:150],
            "last_revised_role": str(role or "").strip()[:64],
            "last_revised_source": str(source or "PLANNER_UPDATE").strip()[:64],
            "last_change_summary": str(summary or "").strip()[:500],
        },
    )
    return obj.to_frontend_dict()


def get_plan_revision_meta(period_ym: str) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    meta_row = PlanRevisionMetadata.objects.filter(period_ym=safe_ym).first()
    if meta_row and meta_row.last_revised_at:
        return meta_row.to_frontend_dict()

    latest_plan = (
        DailyPlanEntry.objects.filter(period_ym=safe_ym)
        .exclude(updated_at_iso="")
        .order_by("-updated_at_iso")
        .first()
    )
    if latest_plan and latest_plan.updated_at_iso:
        return {
            "revision_no": 1,
            "last_revised_at": latest_plan.updated_at_iso,
            "last_revised_by": "Plan Excel Upload" if latest_plan.source == "EXCEL" else "Production Planner",
            "last_revised_role": "PRODUCTION_PLANNER",
            "last_revised_source": latest_plan.source or "PLAN_ROWS",
            "last_change_summary": "",
            "derived_from": "PLAN_ROWS",
        }

    up_rec = (
        InputFileUpload.objects.filter(
            period_ym=safe_ym, file_slot="prod_plan", is_active=True, is_generated=False
        )
        .order_by("-uploaded_at")
        .first()
    )
    if up_rec and up_rec.uploaded_at:
        return {
            "revision_no": 1,
            "last_revised_at": up_rec.uploaded_at.isoformat(),
            "last_revised_by": "Production Plan.xlsx",
            "last_revised_role": "",
            "last_revised_source": "EXCEL_FILE",
            "last_change_summary": "",
            "derived_from": "EXCEL_MTIME",
        }

    return {
        "revision_no": 0,
        "last_revised_at": "",
        "last_revised_by": "",
        "last_revised_role": "",
        "last_revised_source": "",
        "last_change_summary": "",
        "derived_from": "NONE",
    }


def load_master_routing_specs(period_ym: str) -> List[Dict[str, Any]]:
    """Read Master.xlsx + optional routing/pack fields from PostgreSQL bundle for FF/LOG/001 PDF."""
    safe_ym = normalize_period_ym(period_ym)
    bundle = load_workbook_bundle_for_period(safe_ym)
    wb = bundle.singletons.get("master")
    if not wb or not (wb.get("SheetNames") or []):
        return []
    first_sh = wb["SheetNames"][0]
    aoa = (wb.get("Sheets") or {}).get(first_sh) or []
    headers, rows = aoa_to_objects(aoa, 0)
    c_part = find_col(headers, ["Part #", "Part Number", "Material Number", "Material", "Product Number"])
    if not c_part:
        return []
    c_desc = find_col(headers, ["Description", "Material Description", "Product Name"])
    c_line = find_col(headers, ["Line", "Production Line"])
    c_mf = find_col(headers, ["Minifactory", "Mini Factory", "MF"])
    c_std_r = find_col(headers, ["Std Routing", "Std_Routing", "Routing", "Standard Routing"])
    c_alt_r = find_col(headers, ["Alt Routing", "Alt_Routing", "Alternate Routing"])
    c_pack = find_col(headers, ["Std Pack", "Std Pack Size", "Pack Size", "Pack_Size", "Packing Qty"])

    out: List[Dict[str, Any]] = []
    seen = set()
    for r in rows:
        p = clean_part_no(r.get(c_part))
        if not p or p in seen:
            continue
        seen.add(p)
        out.append({
            "part": p,
            "name": clean_str(r.get(c_desc)) if c_desc else p,
            "line": clean_str(r.get(c_line)) if c_line else "",
            "mf": clean_str(r.get(c_mf)) if c_mf else "",
            "std_routing": r.get(c_std_r) if c_std_r else "",
            "alt_routing": r.get(c_alt_r) if c_alt_r else "",
            "std_pack_size": r.get(c_pack) if c_pack else "",
        })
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
        report_day_deviations=get_report_day_deviations(safe_ym),
        mf_4m_deviations=get_mf_4m_deviations(safe_ym),
        today_escalations=get_today_escalations(safe_ym),
        inv_escalations=get_inventory_escalations(safe_ym),
        callouts=get_callouts(safe_ym),
        manpower_actions=get_manpower_actions_map(safe_ym),
        price_overrides=get_price_overrides_map(safe_ym),
        biometric_summary=build_biometric_summary(safe_ym),
        plan_revision=get_plan_revision_meta(safe_ym),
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
        meta["plan_revision"] = get_plan_revision_meta(safe_ym)
        payload["meta"] = meta
        rep_devs = get_report_day_deviations(safe_ym)
        mf_devs = get_mf_4m_deviations(safe_ym)
        payload["report_day_deviations"] = rep_devs
        payload["mf_4m_deviations"] = mf_devs
        payload["deviations"] = sorted(
            rep_devs + mf_devs,
            key=lambda d: str(d.get("Updated At") or ""),
            reverse=True,
        )
        payload["today_escalations"] = get_today_escalations(safe_ym)
        payload["callouts"] = get_callouts(safe_ym)
        mp_actions = get_manpower_actions_map(safe_ym)
        payload["manpower_actions"] = mp_actions
        payload["team_leader_actuals"] = get_shift_actuals(safe_ym)
        payload["workflow_audit_log"] = get_workflow_audit_log(safe_ym)
        payload["biometric_summary"] = build_biometric_summary(safe_ym)
        inv = payload.get("inventory")
        if isinstance(inv, dict):
            payload["inventory"] = {**inv, "escalations": get_inventory_escalations(safe_ym)}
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
            report_day_deviations=get_report_day_deviations(safe_ym),
            mf_4m_deviations=get_mf_4m_deviations(safe_ym),
            today_escalations=get_today_escalations(safe_ym),
            inv_escalations=get_inventory_escalations(safe_ym),
            callouts=get_callouts(safe_ym),
            manpower_actions=get_manpower_actions_map(safe_ym),
            price_overrides=get_price_overrides_map(safe_ym),
            biometric_summary=build_biometric_summary(safe_ym),
            plan_revision=get_plan_revision_meta(safe_ym),
            db_plan_rows=get_daily_plan_entries(safe_ym),
            team_leader_actuals=get_shift_actuals(safe_ym),
            workflow_audit_log=get_workflow_audit_log(safe_ym),
            db_summary=get_period_db_summary(safe_ym),
            periods=list_all_periods(),
            rollover_meta=rollover_meta,
            default_ref_date_setting=str(getattr(settings, "MIS_DEFAULT_REF_DATE", "") or ""),
        )

    return build_scoped_data_for_user(
        payload,
        safe_user,
        biometric_summary_provider=lambda mf: build_biometric_summary(safe_ym, mf_filter=mf),
    )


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
    imported = 0

    def _import_sheet(sh_name: str, forced_type: Optional[str] = None) -> int:
        aoa = sheets.get(sh_name) or []
        if not aoa:
            return 0
        _, rows = aoa_to_objects(aoa, 0)
        cnt = 0
        for idx, r in enumerate(rows):
            mf = str(r.get("Mini Factory") or "").strip()
            key = str(r.get("Key") or (f"MF::{mf}::ALL" if mf else "")).strip()
            if not key and not mf:
                continue
            entry_id = str(r.get("Entry_ID") or r.get("Key") or f"IMPORT_{sh_name}_{idx}").strip()
            level = str(r.get("Level") or "PART").strip()
            prod_no = str(r.get("Product Number") or "ALL").strip()
            rep_date = norm_dev_iso_date(r.get("Report_Date"))
            raw_esc = r.get("Escalation")
            dev_type = forced_type or normalize_deviation_type(
                r.get("Deviation_Type"),
                level,
                prod_no if rep_date or r.get("Deviation_Type") else "ALL",
            )
            Deviation4M.objects.update_or_create(
                period_ym=period_ym,
                entry_id=entry_id,
                defaults={
                    "deviation_type": dev_type,
                    "key": key,
                    "level": level,
                    "mini_factory": mf,
                    "product_number": prod_no,
                    "product_name": str(r.get("Product Name") or "").strip(),
                    "category_4m": str(r.get("4M Category") or "Machine").strip(),
                    "issues": str(r.get("Issues") or "").strip(),
                    "action_taken": str(r.get("Action Taken") or "").strip(),
                    "responsible": str(r.get("Responsible") or "").strip(),
                    "target_date": norm_dev_iso_date(r.get("Target Date")),
                    "recoverable": str(r.get("Recoverable") or "Yes").strip(),
                    "escalation": normalize_escalation_yn(raw_esc),
                    "department": infer_department_from_legacy_escalation(raw_esc, r.get("Department") or ""),
                    "status": str(r.get("Status") or "Open").strip(),
                    "updated_at_display": str(r.get("Updated At") or _now_display()).strip(),
                    "report_date": rep_date,
                    "updated_by": user,
                },
            )
            cnt += 1
        return cnt

    if "Report_Day_Deviations" in sheets or "MF_4M_Deviations" in sheets:
        if "Report_Day_Deviations" in sheets:
            imported += _import_sheet("Report_Day_Deviations", "REPORT_DAY")
        if "MF_4M_Deviations" in sheets:
            imported += _import_sheet("MF_4M_Deviations", "MF_4M")
    else:
        imported += _import_sheet(sheet_names[0], None)
    return imported


def _import_inv_escalations_from_parsed_wb(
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
        rm_part = str(r.get("RM_Part") or "").strip()
        action_plan = str(r.get("Action_Plan") or "").strip()
        if not rm_part and not action_plan:
            continue
        esc_id = str(r.get("Esc_ID") or f"IESC_IMP_{idx}").strip()
        InventoryEscalation.objects.update_or_create(
            period_ym=period_ym,
            esc_id=esc_id,
            defaults={
                "rm_part": rm_part,
                "description": str(r.get("Description") or "").strip(),
                "supplier": str(r.get("Supplier") or "").strip(),
                "mini_factory": str(r.get("Mini_Factory") or "").strip(),
                "planner": str(r.get("Planner") or "").strip(),
                "reason_category": str(r.get("Reason_Category") or "Material Shortage").strip(),
                "severity": str(r.get("Severity") or "Critical").strip(),
                "eta_date": str(r.get("ETA_Date") or "").strip()[:20],
                "committed_qty": str(r.get("Committed_Qty") or "").strip(),
                "action_plan": action_plan,
                "support_needed": str(r.get("Support_Needed") or "Regional Management").strip(),
                "action_owner": str(r.get("Action_Owner") or "").strip(),
                "status": str(r.get("Status") or "Open").strip(),
                "updated_at_display": str(r.get("Updated_At") or _now_display()).strip(),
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
    """Export current split Deviation4M rows to a 2-sheet xlsx in MinIO under generated_4m_log (non-fatal)."""
    safe_ym = normalize_period_ym(period_ym)
    try:
        rep_rows = get_report_day_deviations(safe_ym)
        mf_rows = get_mf_4m_deviations(safe_ym)
        raw_bytes = write_sheets_of_dicts_to_xlsx_bytes([
            ("Report_Day_Deviations", rep_rows, DEVIATION_COLS),
            ("MF_4M_Deviations", mf_rows, DEVIATION_COLS),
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
                sheet_names=["Report_Day_Deviations", "MF_4M_Deviations"],
                row_count=len(rep_rows) + len(mf_rows),
                is_active=True,
                is_generated=True,
                uploaded_by=user,
                notes="Auto-generated 2-sheet mirror of Deviation4M register",
            )
    except Exception as exc:
        logger.warning("Non-fatal error mirroring 4M xlsx to MinIO for %s: %s", safe_ym, exc)
        return None


INV_ESC_COLS: List[str] = [
    "Esc_ID", "RM_Part", "Description", "Supplier", "Mini_Factory", "Planner",
    "Reason_Category", "Severity", "ETA_Date", "Committed_Qty", "Action_Plan",
    "Support_Needed", "Action_Owner", "Status", "Updated_At",
]


def mirror_inv_escalations_to_minio(period_ym: str, user: Optional[Any] = None) -> Optional[InputFileUpload]:
    """Export current InventoryEscalation rows to MinIO under generated_inv_esc_log (non-fatal)."""
    safe_ym = normalize_period_ym(period_ym)
    try:
        rows = get_inventory_escalations(safe_ym)
        raw_bytes = write_sheets_of_dicts_to_xlsx_bytes([
            ("Inventory_Escalations", rows, INV_ESC_COLS),
        ])
        storage = get_mis_storage()
        obj_key = build_object_key(safe_ym, GENERATED_INV_ESC_SLOT, GENERATED_INV_ESC_REL_PATH, is_generated=True)
        put_res = storage.put_bytes(
            obj_key,
            raw_bytes,
            content_type=guess_excel_content_type(GENERATED_INV_ESC_REL_PATH),
        )
        sha = hashlib.sha256(raw_bytes).hexdigest()
        with transaction.atomic():
            acquire_mis_advisory_lock()
            InputFileUpload.objects.filter(
                period_ym=safe_ym, file_slot=GENERATED_INV_ESC_SLOT, is_active=True
            ).update(is_active=False)
            return InputFileUpload.objects.create(
                period_ym=safe_ym,
                file_slot=GENERATED_INV_ESC_SLOT,
                subfolder="",
                rel_path=GENERATED_INV_ESC_REL_PATH,
                original_filename=GENERATED_INV_ESC_REL_PATH,
                storage_backend=put_res["backend"],
                minio_bucket=put_res["bucket"],
                minio_object_key=put_res["key"],
                file_size=len(raw_bytes),
                sha256=sha,
                sheet_names=["Inventory_Escalations"],
                row_count=len(rows),
                is_active=True,
                is_generated=True,
                uploaded_by=user,
                notes="Auto-generated mirror of InventoryEscalation register",
            )
    except Exception as exc:
        logger.warning("Non-fatal error mirroring Inventory Escalation xlsx to MinIO for %s: %s", safe_ym, exc)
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
    lm_map_cache: Optional[List[Dict[str, Any]]] = None
    for item in matched_queue:
        m = item["match"]
        parsed_bio = None
        if m.slot in ("bio_direct", "bio_contract"):
            src_type = "CONTRACT" if m.slot == "bio_contract" else "DIRECT"
            if src_type == "DIRECT" and lm_map_cache is None:
                lm_map_cache = get_line_manager_map()
            parsed_bio = parse_biometric_excel_bytes(
                item["data"], item["original"], src_type, lm_map_cache if src_type == "DIRECT" else None
            )
            if not parsed_bio.get("ok"):
                raise ValueError(parsed_bio.get("error") or f"Failed to parse biometric file '{item['original']}'.")
            if not parsed_bio.get("records"):
                raise ValueError(f"No valid attendance rows found in '{item['original']}'.")
            parsed_wb = {"SheetNames": [], "Sheets": {}}
            row_count = len(parsed_bio["records"])
        else:
            parsed_wb, row_count = parse_workbook_bytes(item["data"], item["original"])
            validate_parsed_workbook_for_slot(m.slot, parsed_wb, item["original"])
        prepared.append({
            **item,
            "parsed_wb": parsed_wb,
            "parsed_bio": parsed_bio,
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
    has_inv_esc_log = False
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
            if m.slot not in ("bio_direct", "bio_contract"):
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
            elif m.slot == "inv_esc_log":
                has_inv_esc_log = True
                _import_inv_escalations_from_parsed_wb(safe_ym, item["parsed_wb"], user=user)
            elif m.slot in ("bio_direct", "bio_contract") and item.get("parsed_bio"):
                pb = item["parsed_bio"]
                src_type = "CONTRACT" if m.slot == "bio_contract" else "DIRECT"
                recs = pb["records"]
                bc_cnt = sum(1 for r in recs if r.get("is_blue_collar") == 1)
                ex_cnt = len(recs) - bc_cnt
                u_label = (
                    f"{(user.get_full_name() or user.get_username())} ({user.get_username()})"
                    if user is not None else "Open Mode"
                )
                save_biometric_batch(
                    safe_ym,
                    {
                        "source_type": src_type,
                        "filename": PurePosixPath(str(item["original"]).replace("\\", "/")).name,
                        "uploaded_by": u_label,
                        "total_rows": pb.get("total_rows", len(recs)),
                        "parsed_rows": len(recs),
                        "blue_collar_count": bc_cnt,
                        "excluded_count": ex_cnt,
                        "unmapped_cost_centres": pb.get("unmapped_cost_centres") or [],
                        "unmapped_line_managers": pb.get("unmapped_line_managers") or [],
                        "exclusion_summary": pb.get("exclusion_summary") or [],
                        "min_date": pb.get("min_date", ""),
                        "max_date": pb.get("max_date", ""),
                    },
                    recs,
                    user=user,
                )
            elif m.slot == "prod_plan":
                has_prod_plan = True
                if sync_plan_db:
                    imp_cnt = _replace_excel_plan_entries_from_wb(safe_ym, item["parsed_wb"])
                    record_plan_revision(
                        safe_ym,
                        by=(user.get_full_name() or user.get_username()) if user is not None else "Production Planner",
                        source="UPLOAD",
                        summary=f"Uploaded {m.canonical_name} ({imp_cnt} rows)",
                    )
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
    if has_inv_esc_log:
        mirror_inv_escalations_to_minio(safe_ym, user=user)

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

    # Include auto-generated Inventory_Escalation_Log mirror when present
    gen_inv_esc = (
        InputFileUpload.objects.filter(
            period_ym=safe_ym, file_slot=GENERATED_INV_ESC_SLOT, is_active=True
        )
        .order_by("-uploaded_at")
        .first()
    )

    # Detect biometric presence even if imported via legacy DB without raw InputFileUpload
    bio_has_direct = BiometricAttendanceRecord.objects.filter(
        period_ym=safe_ym, source_type="DIRECT"
    ).exists()
    bio_has_contract = BiometricAttendanceRecord.objects.filter(
        period_ym=safe_ym, source_type="CONTRACT"
    ).exists()
    bio_latest_by_src: Dict[str, BiometricUploadBatch] = {}
    for b in BiometricUploadBatch.objects.filter(period_ym=safe_ym).order_by("-uploaded_at_iso"):
        bio_latest_by_src.setdefault(b.source_type, b)

    has_actor_context = is_open_mode or user_obj is not None or safe_user is not None

    file_permissions: Dict[str, bool] = {}
    for spec in STANDARD_GRID_SPECS:
        file_permissions[spec.slot] = (
            can_actor_edit_dataset(user_obj, safe_user, spec.slot, is_open_mode=is_open_mode)
            if has_actor_context
            else True
        )
    for ds_spec in DATASET_SPECS:
        file_permissions[ds_spec.id] = (
            can_actor_edit_dataset(user_obj, safe_user, ds_spec.id, is_open_mode=is_open_mode)
            if has_actor_context
            else True
        )
    file_permissions["dev_log"] = (
        can_actor_edit_dataset(user_obj, safe_user, "dev_log", is_open_mode=is_open_mode)
        if has_actor_context
        else True
    )

    standard_inputs: List[Dict[str, Any]] = []
    for spec in STANDARD_GRID_SPECS:
        if has_actor_context and not file_permissions.get(spec.slot, False):
            continue
        matches = by_slot.get(spec.slot) or []
        rec = matches[0] if matches else None
        if rec is None and spec.slot == "inv_esc_log" and gen_inv_esc is not None:
            rec = gen_inv_esc

        present = rec is not None
        file_name = rec.original_filename if rec else spec.canonical_name
        rel_path = rec.rel_path if rec else ""
        size = int(rec.file_size) if rec else 0
        modified = rec.uploaded_at.isoformat() if rec and rec.uploaded_at else ""

        if not present and spec.slot == "bio_direct" and bio_has_direct:
            present = True
            b = bio_latest_by_src.get("DIRECT")
            file_name = (b.filename if b and b.filename else spec.canonical_name)
            rel_path = f"{spec.target_subdir}/{spec.canonical_name}"
            modified = b.uploaded_at_iso if b else ""
        elif not present and spec.slot == "bio_contract" and bio_has_contract:
            present = True
            b = bio_latest_by_src.get("CONTRACT")
            file_name = (b.filename if b and b.filename else spec.canonical_name)
            rel_path = f"{spec.target_subdir}/{spec.canonical_name}"
            modified = b.uploaded_at_iso if b else ""

        standard_inputs.append({
            "id": spec.slot,
            "name": spec.canonical_name,
            "description": spec.description,
            "required": spec.grid_required,
            "present": present,
            "fileName": file_name,
            "relPath": rel_path,
            "size": size,
            "modified": modified,
        })

    # v43 retired legacy MF1..Machining folder attendance in favor of Biometric Direct/CLMS
    manpower_units: List[Dict[str, Any]] = []

    files_list = []
    for u in active_uploads:
        if has_actor_context:
            # Match upstream: show only files the actor is authorized to edit/upload
            slot_key = u.file_slot
            allowed = file_permissions.get(slot_key)
            if allowed is None:
                allowed = can_actor_edit_dataset(
                    user_obj, safe_user, slot_key, is_open_mode=is_open_mode
                )
            if not allowed and user_obj is not None:
                slot_spec = SLOT_MAP.get(slot_key)
                if slot_spec and (
                    getattr(user_obj, "is_superuser", False)
                    or user_obj.has_perm("executive_mis.upload_all_mis_files")
                    or user_obj.has_perm(f"executive_mis.{slot_spec.perm_codename}")
                ):
                    allowed = True
            if not allowed:
                continue
        files_list.append({
            "id": str(u.id),
            "slot": u.file_slot,
            "name": u.original_filename,
            "relPath": u.rel_path,
            "size": int(u.file_size),
            "updatedAt": u.uploaded_at.isoformat() if u.uploaded_at else "",
            "modified": u.uploaded_at.isoformat() if u.uploaded_at else "",
            "category": u.subfolder or "Standard Input",
        })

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
# 4M DEVIATION (SPLIT REPORT_DAY / MF_4M + D+1 & MFM LOCKS), TODO BULK, CALLOUTS
# ==============================================================================
def _default_4m_wf_status_for_role(role: str) -> str:
    return {
        "TEAM_LEADER": "PENDING_SUPERVISOR",
        "SHIFT_SUPERVISOR": "PENDING_COORDINATOR",
        "PRODUCTION_COORDINATOR": "PENDING_MF_MANAGER",
        "MF_MANAGER": "FINAL_ACCEPTED_MFM",
        "PLANT_HEAD": "PENDING_MF_MANAGER",
        "OPERATION_HEAD": "PENDING_MF_MANAGER",
        "DATA_ADMIN": "PENDING_SUPERVISOR",
    }.get(role, "PENDING_SUPERVISOR")


def save_deviation(
    period_ym: str,
    entry: Dict[str, Any],
    *,
    forced_type: Optional[str] = None,
    actor: Optional[Dict[str, Any]] = None,
    user_obj: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    key = str(entry.get("Key") or "").strip()
    if not key:
        return 400, {"ok": False, "error": "Missing record Key"}

    raw_entry_id = str(entry.get("Entry_ID") or "").strip()
    existing = (
        Deviation4M.objects.filter(period_ym=safe_ym, entry_id=raw_entry_id).first()
        if raw_entry_id
        else None
    )

    if forced_type:
        dev_type = normalize_deviation_type(forced_type)
    elif entry.get("Deviation_Type"):
        dev_type = normalize_deviation_type(entry.get("Deviation_Type"), entry.get("Level"), entry.get("Product Number"))
    elif existing is not None:
        dev_type = normalize_deviation_type(existing.deviation_type, existing.level, existing.product_number)
    else:
        dev_type = normalize_deviation_type("", entry.get("Level"), entry.get("Product Number"))

    prefix = "RDD" if dev_type == "REPORT_DAY" else "MF4M"
    entry_id = raw_entry_id or f"{prefix}_{int(time.time() * 1000)}"

    actor_role = str((actor or {}).get("role") or (existing.created_by_role if existing else ""))
    actor_name = str((actor or {}).get("full_name") or (existing.created_by if existing else ""))
    actor_username = str((actor or {}).get("username") or "")

    shift_raw = str(entry.get("Shift") or (existing.shift if existing else "ALL")).strip().upper()
    norm_shift = shift_raw if shift_raw in ("A", "B", "C") else "ALL"
    entry_date = norm_dev_iso_date(
        entry.get("Entry_Date") if entry.get("Entry_Date") is not None else (existing.entry_date if existing else "")
    )
    report_date = norm_dev_iso_date(
        entry.get("Report_Date")
        if entry.get("Report_Date") is not None
        else (existing.report_date if existing else (entry_date if dev_type == "REPORT_DAY" else ""))
    )
    if dev_type == "REPORT_DAY" and not report_date:
        if forced_type == "REPORT_DAY":
            return 400, {"ok": False, "error": "Report Date is required for a Report day deviation."}
        report_date = entry_date or get_plant_today_iso()
    eff_entry_date = entry_date or report_date

    mf_val = str(entry.get("Mini Factory") or (existing.mini_factory if existing else "")).strip()
    part_val = str(entry.get("Product Number") or (existing.product_number if existing else ("ALL" if dev_type == "MF_4M" else ""))).strip()
    cat_val = str(entry.get("4M Category") or (existing.category_4m if existing else "Machine")).strip()
    issues_val = str(entry.get("Issues") or "").strip()
    action_val = str(entry.get("Action Taken") or "").strip()

    # Enforce D+1 edit window & MF Manager final lock server-side (DATA_ADMIN can always override)
    server_today = get_plant_today_iso()
    if existing and actor_role and actor_role != "DATA_ADMIN":
        existing_obj = _normalize_dev_row(existing)
        perm = get_deviation_lock_and_permissions(
            {"role": actor_role, "assigned_mf": mf_val, "assigned_shift": norm_shift},
            existing_obj,
            server_today,
        )
        if not perm["canEdit"]:
            return 403, {
                "ok": False,
                "error": perm["lockReason"] or "This deviation entry is locked and cannot be edited.",
            }
    elif not existing and actor_role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and dev_type == "REPORT_DAY":
        perm = get_deviation_lock_and_permissions(
            {"role": actor_role, "assigned_mf": mf_val, "assigned_shift": norm_shift},
            {"Deviation_Type": "REPORT_DAY", "Report_Date": report_date, "Mini Factory": mf_val, "Shift": norm_shift},
            server_today,
        )
        if perm["isPastD1"]:
            return 403, {
                "ok": False,
                "error": perm["lockReason"] or "Cannot add Report day deviation past the D+1 window. Contact Data Admin.",
            }

    now_disp = _now_display()
    wf_status = existing.workflow_status if existing else _default_4m_wf_status_for_role(actor_role)
    mfm_locked = bool(existing.mf_manager_locked) if existing else False
    mfm_action_at = existing.mf_manager_action_at if existing else ""

    if existing and actor_role == "TEAM_LEADER" and existing.workflow_status in (
        "RETURNED_TO_TL", "REJECTED_BY_COORDINATOR", "FINAL_REJECTED_MFM"
    ):
        wf_status = "PENDING_SUPERVISOR"
    if actor_role == "MF_MANAGER" and entry.get("mf_manager_submit"):
        wf_status = "FINAL_ACCEPTED_MFM"
        mfm_locked = True
        mfm_action_at = now_disp

    # Duplicate prevention for brand-new submissions
    if existing is None:
        dup = Deviation4M.objects.filter(
            period_ym=safe_ym,
            deviation_type=dev_type,
            mini_factory=mf_val,
            shift=norm_shift,
            product_number=part_val,
            category_4m=cat_val,
            issues=issues_val,
            action_taken=action_val,
            report_date=report_date,
            created_by=actor_name,
            workflow_status=wf_status,
        ).order_by("-id").first()
        if dup is not None:
            return 200, {
                "ok": True,
                "duplicate_prevented": True,
                "record": _normalize_dev_row(dup),
                "deviation_type": dev_type,
            }

    raw_esc = entry.get("Escalation") if "Escalation" in entry else (existing.escalation if existing else "No")
    norm_esc = normalize_escalation_yn(raw_esc)
    raw_dept = (
        str(entry.get("Department")).strip()
        if entry.get("Department") is not None
        else (existing.department if existing else "")
    )
    norm_dept = infer_department_from_legacy_escalation(raw_esc, raw_dept)

    level_default = "MF" if (dev_type == "MF_4M" and (not part_val or part_val == "ALL")) else "PART"
    defaults = {
        "deviation_type": dev_type,
        "key": key,
        "level": str(entry.get("Level") or (existing.level if existing else level_default)).strip(),
        "mini_factory": mf_val,
        "product_number": part_val or ("ALL" if dev_type == "MF_4M" else ""),
        "product_name": str(entry.get("Product Name") or (existing.product_name if existing else "")).strip(),
        "category_4m": cat_val,
        "issues": issues_val,
        "action_taken": action_val,
        "responsible": str(entry.get("Responsible") or "").strip(),
        "target_date": norm_dev_iso_date(entry.get("Target Date")),
        "recoverable": str(entry.get("Recoverable") or "Yes").strip(),
        "escalation": norm_esc,
        "department": norm_dept,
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
        "mf_manager_locked": mfm_locked,
        "mf_manager_action_at": mfm_action_at,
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
            item_t = "REPORT_DAY_DEVIATION" if dev_type == "REPORT_DAY" else "MF_4M_DEVIATION"
            act_lbl = (
                ("UPDATED_REPORT_DAY_DEV" if dev_type == "REPORT_DAY" else "UPDATED_MF_4M")
                if existing
                else ("CREATED_REPORT_DAY_DEV" if dev_type == "REPORT_DAY" else "CREATED_MF_4M")
            )
            record_workflow_audit(
                safe_ym,
                item_type=item_t,
                item_key=obj.entry_id,
                entry_date=obj.entry_date,
                mf=obj.mini_factory,
                shift=obj.shift,
                part=obj.product_number,
                from_status=prev_status,
                to_status=obj.workflow_status,
                action=act_lbl,
                actor_username=actor_username,
                actor_name=actor_name,
                actor_role=actor_role,
                remark=f"{obj.category_4m}: {obj.issues[:140]}",
            )

    mirror_deviations_to_minio(safe_ym, user=user_obj)
    return 200, {"ok": True, "record": _normalize_dev_row(obj), "deviation_type": dev_type}


def delete_deviation(
    period_ym: str,
    entry_id: str,
    *,
    forced_type: Optional[str] = None,
    actor: Optional[Dict[str, Any]] = None,
    user_obj: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    clean_id = str(entry_id or "").strip()
    qs = Deviation4M.objects.filter(period_ym=safe_ym, entry_id=clean_id)
    if forced_type:
        qs = qs.filter(deviation_type=normalize_deviation_type(forced_type))
    found = qs.first()

    if found and actor and str(actor.get("role") or "").upper() != "DATA_ADMIN":
        perm = get_deviation_lock_and_permissions(actor, _normalize_dev_row(found), get_plant_today_iso())
        if not perm["canDelete"]:
            return 403, {
                "ok": False,
                "error": perm["lockReason"] or "This deviation entry is locked and cannot be deleted.",
            }

    if found:
        found.delete()
    mirror_deviations_to_minio(safe_ym, user=user_obj)
    return 200, {"ok": True}


def apply_todo_bulk_action(
    period_ym: str,
    *,
    items: Sequence[Dict[str, Any]],
    action: str,
    remark: str,
    actor: Dict[str, Any],
    user_obj: Optional[Any] = None,
) -> Dict[str, Any]:
    """Role-based To Do List bulk workflow actions (ACK / ACCEPT / REJECT / CLOSE / REOPEN / IN_PROGRESS / UNLOCK)."""
    safe_ym = normalize_period_ym(period_ym)
    now_disp = _now_display()
    server_today = get_plant_today_iso()
    act = str(action or "").strip().upper()
    rem = str(remark or "").strip()[:500]
    role = str(actor.get("role") or "").upper()
    actor_name = str(actor.get("full_name") or actor.get("username") or "")
    actor_username = str(actor.get("username") or "")

    succeeded = 0
    failed = 0
    errors: List[str] = []
    updated_ids: List[str] = []

    for item in items:
        entry_id = str(item.get("entry_id") or item.get("Entry_ID") or "").strip()
        if not entry_id:
            continue
        found = Deviation4M.objects.filter(period_ym=safe_ym, entry_id=entry_id).first()
        if not found:
            failed += 1
            errors.append(f"{entry_id}: Record not found.")
            continue

        dev_obj = _normalize_dev_row(found)
        dev_type = dev_obj["Deviation_Type"]
        item_t = "REPORT_DAY_DEVIATION" if dev_type == "REPORT_DAY" else "MF_4M_DEVIATION"
        from_status = str(found.workflow_status or "PENDING_SUPERVISOR")
        perm = get_deviation_lock_and_permissions(actor, dev_obj, server_today)

        if act in ("ACK", "ACKNOWLEDGE"):
            if not perm["canAck"] and role != "DATA_ADMIN":
                failed += 1
                errors.append(f"{entry_id}: {perm['lockReason'] or 'Cannot acknowledge this entry.'}")
                continue
            next_st = (
                from_status
                if found.mf_manager_locked
                else ("ACK_BY_SUPERVISOR" if from_status == "PENDING_SUPERVISOR" else from_status)
            )
            found.workflow_status = next_st
            found.supervisor_by = actor_name
            found.supervisor_ack_by = actor_name
            found.supervisor_ack_at = now_disp
            found.supervisor_remark = rem or found.supervisor_remark or "Acknowledged"
            found.updated_at_display = now_disp
            found.updated_by = user_obj
            found.save()
            record_workflow_audit(
                safe_ym,
                item_type=item_t, item_key=entry_id, entry_date=found.report_date or found.entry_date,
                mf=found.mini_factory, shift=found.shift, part=found.product_number,
                from_status=from_status, to_status=next_st, action="SUPERVISOR_ACK",
                actor_username=actor_username, actor_name=actor_name, actor_role=role,
                remark=rem or "Acknowledged by Shift Supervisor",
            )
            succeeded += 1
            updated_ids.append(entry_id)

        elif act in ("ACCEPT", "REJECT"):
            if role == "MF_MANAGER":
                if not perm["canAccept"] and not perm["canReject"]:
                    failed += 1
                    errors.append(f"{entry_id}: {perm['lockReason'] or 'Entry is locked.'}")
                    continue
                next_st = "FINAL_ACCEPTED_MFM" if act == "ACCEPT" else "FINAL_REJECTED_MFM"
                found.workflow_status = next_st
                found.mf_manager_by = actor_name
                found.mf_manager_remark = rem or found.mf_manager_remark
                found.mf_manager_locked = True
                found.mf_manager_action_at = now_disp
                found.updated_at_display = now_disp
                found.updated_by = user_obj
                found.save()
                record_workflow_audit(
                    safe_ym,
                    item_type=item_t, item_key=entry_id, entry_date=found.report_date or found.entry_date,
                    mf=found.mini_factory, shift=found.shift, part=found.product_number,
                    from_status=from_status, to_status=next_st, action=f"MFM_FINAL_{act}",
                    actor_username=actor_username, actor_name=actor_name, actor_role=role,
                    remark=rem or f"Final {act} (Locked) by MF Manager",
                )
                succeeded += 1
                updated_ids.append(entry_id)
            elif role == "PRODUCTION_COORDINATOR":
                if not perm["canAccept"] and not perm["canReject"]:
                    failed += 1
                    errors.append(f"{entry_id}: {perm['lockReason'] or 'Entry is locked.'}")
                    continue
                next_st = "PENDING_MF_MANAGER" if act == "ACCEPT" else "REJECTED_BY_COORDINATOR"
                found.workflow_status = next_st
                found.coordinator_decision = act
                found.coordinator_by = actor_name
                found.coordinator_remark = rem or found.coordinator_remark
                found.updated_at_display = now_disp
                found.updated_by = user_obj
                found.save()
                record_workflow_audit(
                    safe_ym,
                    item_type=item_t, item_key=entry_id, entry_date=found.report_date or found.entry_date,
                    mf=found.mini_factory, shift=found.shift, part=found.product_number,
                    from_status=from_status, to_status=next_st, action=f"PC_{act}",
                    actor_username=actor_username, actor_name=actor_name, actor_role=role,
                    remark=rem or f"{act} by Production Coordinator",
                )
                succeeded += 1
                updated_ids.append(entry_id)
            elif role == "DATA_ADMIN":
                next_st = "FINAL_ACCEPTED_MFM" if act == "ACCEPT" else "FINAL_REJECTED_MFM"
                found.workflow_status = next_st
                found.mf_manager_by = actor_name
                found.mf_manager_remark = rem or "Data Admin override"
                found.mf_manager_locked = True
                found.mf_manager_action_at = now_disp
                found.updated_at_display = now_disp
                found.updated_by = user_obj
                found.save()
                record_workflow_audit(
                    safe_ym,
                    item_type=item_t, item_key=entry_id, entry_date=found.report_date or found.entry_date,
                    mf=found.mini_factory, shift=found.shift, part=found.product_number,
                    from_status=from_status, to_status=next_st, action=f"ADMIN_{act}",
                    actor_username=actor_username, actor_name=actor_name, actor_role=role,
                    remark=rem or f"Admin {act}",
                )
                succeeded += 1
                updated_ids.append(entry_id)
            else:
                failed += 1
                errors.append(f"{entry_id}: Role {role} cannot perform {act}.")

        elif act in ("CLOSE", "REOPEN", "IN_PROGRESS"):
            if not perm["canClose"] and role != "DATA_ADMIN":
                failed += 1
                errors.append(f"{entry_id}: {perm['lockReason'] or 'Cannot update status on locked entry.'}")
                continue
            next_txt = "Closed" if act == "CLOSE" else ("In Progress" if act == "IN_PROGRESS" else "Open")
            prev_st_txt = found.status or "Open"
            found.status = next_txt
            found.updated_at_display = now_disp
            found.updated_by = user_obj
            found.save()
            record_workflow_audit(
                safe_ym,
                item_type=item_t, item_key=entry_id, entry_date=found.report_date or found.entry_date,
                mf=found.mini_factory, shift=found.shift, part=found.product_number,
                from_status=prev_st_txt, to_status=next_txt, action=f"STATUS_{act}",
                actor_username=actor_username, actor_name=actor_name, actor_role=role,
                remark=rem or f"Marked {next_txt}",
            )
            succeeded += 1
            updated_ids.append(entry_id)

        elif act == "UNLOCK" and role == "DATA_ADMIN":
            found.mf_manager_locked = False
            found.workflow_status = "PENDING_MF_MANAGER"
            found.updated_at_display = now_disp
            found.updated_by = user_obj
            found.save()
            succeeded += 1
            updated_ids.append(entry_id)

        else:
            failed += 1
            errors.append(f'{entry_id}: Unsupported action "{act}".')

    if succeeded > 0:
        mirror_deviations_to_minio(safe_ym, user=user_obj)

    return {
        "ok": succeeded > 0,
        "succeeded": succeeded,
        "failed": failed,
        "errors": errors[:10],
        "updated_ids": updated_ids,
    }


# ==============================================================================
# PROACTIVE INVENTORY ESCALATION CRUD (v43)
# ==============================================================================
ALLOWED_INV_ESC_REASONS = frozenset({
    "Material Shortage", "Capacity Constraints", "Quality Problem", "Line / Tooling Breakdown",
    "Schedule Increase", "Supply Chain Disruption", "Supplier Insolvency", "Force Majeure", "Other",
})
ALLOWED_INV_ESC_SEVERITIES = frozenset({"Critical", "High", "Monitor"})
ALLOWED_INV_ESC_STATUSES = frozenset({"Open", "In Progress", "Resolved"})


def save_inventory_escalation(
    period_ym: str,
    entry: Dict[str, Any],
    *,
    actor: Optional[Dict[str, Any]] = None,
    user_obj: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    rm_part = str(entry.get("RM_Part") or "").strip()
    action_plan = str(entry.get("Action_Plan") or "").strip()
    if not rm_part and not action_plan:
        return 400, {"ok": False, "error": "RM Part Number or Action Plan is required."}

    now_disp = _now_display()
    esc_id = str(entry.get("Esc_ID") or "").strip() or f"IESC_{int(time.time() * 1000)}_{secrets.randbelow(1000)}"
    existing = InventoryEscalation.objects.filter(period_ym=safe_ym, esc_id=esc_id).first()

    raw_reason = str(entry.get("Reason_Category") or "Material Shortage").strip()
    raw_sev = str(entry.get("Severity") or "Critical").strip()
    raw_status = str(entry.get("Status") or "Open").strip()

    defaults = {
        "rm_part": rm_part,
        "description": str(entry.get("Description") or "").strip(),
        "supplier": str(entry.get("Supplier") or "").strip(),
        "mini_factory": str(entry.get("Mini_Factory") or "").strip(),
        "planner": str(entry.get("Planner") or "").strip(),
        "reason_category": raw_reason if raw_reason in ALLOWED_INV_ESC_REASONS else "Other",
        "severity": raw_sev if raw_sev in ALLOWED_INV_ESC_SEVERITIES else "Critical",
        "eta_date": str(entry.get("ETA_Date") or "").strip()[:20],
        "committed_qty": str(entry.get("Committed_Qty") or "").strip(),
        "action_plan": action_plan,
        "support_needed": str(entry.get("Support_Needed") or "Regional Management").strip(),
        "action_owner": str(entry.get("Action_Owner") or "").strip(),
        "status": raw_status if raw_status in ALLOWED_INV_ESC_STATUSES else "Open",
        "updated_at_display": now_disp,
        "updated_by": user_obj,
    }
    with transaction.atomic():
        register_period(safe_ym, created_by=user_obj)
        prev_status = existing.status if existing else "NEW"
        obj, _ = InventoryEscalation.objects.update_or_create(
            period_ym=safe_ym, esc_id=esc_id, defaults=defaults
        )
        if actor:
            record_workflow_audit(
                safe_ym,
                item_type="INV_ESCALATION",
                item_key=obj.esc_id,
                entry_date=obj.eta_date or now_disp[:10],
                mf=obj.mini_factory or "ALL",
                shift="ALL",
                part=obj.rm_part,
                from_status=prev_status,
                to_status=obj.status,
                action="UPDATED_INV_ESC" if existing else "CREATED_INV_ESC",
                actor_username=str(actor.get("username") or ""),
                actor_name=str(actor.get("full_name") or actor.get("username") or ""),
                actor_role=str(actor.get("role") or ""),
                remark=f"[{obj.severity}/{obj.reason_category}] {obj.action_plan[:140]}",
            )
    mirror_inv_escalations_to_minio(safe_ym, user=user_obj)
    return 200, {"ok": True, "entry": obj.to_frontend_dict()}


def delete_inventory_escalation(
    period_ym: str,
    esc_id: str,
    *,
    user_obj: Optional[Any] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    InventoryEscalation.objects.filter(period_ym=safe_ym, esc_id=str(esc_id or "").strip()).delete()
    mirror_inv_escalations_to_minio(safe_ym, user=user_obj)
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
    actor: Optional[Dict[str, Any]] = None,
    mode: str = "upsert",
    revision_source: str = "PLANNER_SAVE",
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

    record_plan_revision(
        safe_ym,
        by=(actor or {}).get("full_name") or (actor or {}).get("username") or "Production Planner",
        role=(actor or {}).get("role_label") or (actor or {}).get("role") or "",
        source=revision_source,
        summary=f"{saved_count} plan row(s) updated",
        revised_at_iso=now_iso,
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
    actor: Optional[Dict[str, Any]] = None,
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
    record_plan_revision(
        safe_ym,
        by=(actor or {}).get("full_name") or (actor or {}).get("username") or "Production Planner",
        role=(actor or {}).get("role_label") or (actor or {}).get("role") or "",
        source="PLANNER_DELETE",
        summary=f"Deleted {part_s} ({mf_s}, {date_s})",
    )
    return _export_merged_plan_to_minio_and_db(safe_ym, remaining, user=user)


def upload_planner_workbook(
    period_ym: str,
    filename: str,
    raw_bytes: bytes,
    *,
    user: Optional[Any] = None,
    actor: Optional[Dict[str, Any]] = None,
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
    actor_mf = actor.get("assigned_mfs") or actor.get("assigned_mf") or "ALL"
    actor_shift = actor.get("assigned_shifts") or actor.get("assigned_shift") or "ALL"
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
        if can_actor_edit_dataset(user_obj, safe_user, s.id, is_open_mode=is_open_mode)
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
        elif spec.id in ("bio_direct", "bio_contract"):
            src = "CONTRACT" if spec.id == "bio_contract" else "DIRECT"
            row_cnt = BiometricAttendanceRecord.objects.filter(period_ym=safe_ym, source_type=src).count()
            if row_cnt > 0:
                present = True
        else:
            row_cnt = max(0, int(rec.row_count) - 1) if rec else 0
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
            "canEdit": not bool(spec.upload_only),
            "canUpload": True,
            "uploadOnly": bool(spec.upload_only),
            "canTemplate": True,
        })

    file_permissions: Dict[str, bool] = {
        s.slot: can_actor_edit_dataset(user_obj, safe_user, s.slot, is_open_mode=is_open_mode)
        for s in STANDARD_GRID_SPECS
    }
    for s in DATASET_SPECS:
        file_permissions[s.id] = can_actor_edit_dataset(
            user_obj, safe_user, s.id, is_open_mode=is_open_mode
        )
    file_permissions["dev_log"] = can_actor_edit_dataset(
        user_obj, safe_user, "dev_log", is_open_mode=is_open_mode
    )
    return {
        "period_ym": safe_ym,
        "can_bulk_upload": can_actor_bulk_upload(user_obj, safe_user, is_open_mode=is_open_mode),
        "file_permissions": file_permissions,
        "datasets": datasets,
        "master_parts": master_parts,
    }


def read_data_hub_dataset(
    period_ym: str,
    dataset_id: str,
    requested_sheet: Optional[str] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    bundle = load_workbook_bundle_for_period(safe_ym)
    db_plan = get_daily_plan_entries(safe_ym) if dataset_id == "prod_plan" else ()
    if dataset_id in ("bio_direct", "bio_contract"):
        src = "CONTRACT" if dataset_id == "bio_contract" else "DIRECT"
        bio_rows = get_biometric_records(safe_ym, source_type=src, include_excluded=True)
        lm_map_list = get_line_manager_map()
        disc_lms = get_discovered_line_managers(safe_ym)
        return read_dataset_from_bundle(
            bundle,
            safe_ym,
            dataset_id,
            db_plan_rows=db_plan,
            requested_sheet=requested_sheet,
            biometric_rows=bio_rows,
            line_manager_map=lm_map_list,
            discovered_line_managers=disc_lms,
        )
    return read_dataset_from_bundle(
        bundle, safe_ym, dataset_id, db_plan_rows=db_plan, requested_sheet=requested_sheet
    )


def save_data_hub_dataset(
    period_ym: str,
    dataset_id: str,
    rows: Sequence[Dict[str, Any]],
    *,
    user: Optional[Any] = None,
    actor: Optional[Dict[str, Any]] = None,
    sheet: Optional[str] = None,
    date_cols: Optional[Sequence[str]] = None,
    mode: str = "upsert",
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        raise ValueError(f"Unknown dataset id: {dataset_id}")
    if spec.upload_only:
        raise ValueError(f"{spec.title} is updated via Excel upload (.xls / .xlsx) only.")

    if spec.id == "prod_plan":
        saved_cnt, full_payload = save_planner_rows(
            safe_ym, rows, user=user, actor=actor, mode=mode, revision_source="DATA_HUB_SAVE"
        )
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
    actor: Optional[Dict[str, Any]] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        return 404, {"ok": False, "error": "Dataset not found."}

    if spec.id in ("bio_direct", "bio_contract"):
        ext = PurePosixPath(str(filename or "")).suffix.lower()
        if ext not in (".xlsx", ".xls"):
            return 400, {"ok": False, "error": "Only .xlsx and .xls biometric attendance files are supported."}
        src_type = "CONTRACT" if spec.id == "bio_contract" else "DIRECT"
        st, bio_res = ingest_biometric_upload(
            safe_ym, filename, raw_bytes, src_type, actor=actor, user=user
        )
        if st != 200:
            return st, bio_res
        ps = bio_res["parse_summary"]
        return 200, {
            "ok": True,
            "file_name": bio_res["stored_filename"],
            "crm_rollover": None,
            "biometric_summary": {
                "source_type": src_type,
                "parsed_rows": ps["parsed_rows"],
                "blue_collar_count": ps["blue_collar_count"],
                "excluded_count": ps["excluded_count"],
                "unmapped_cost_centres": ps["unmapped_cost_centres"],
                "unmapped_line_managers": ps["unmapped_line_managers"],
                "header_row_index": ps["header_row_index"],
                "min_date": ps["min_date"],
                "max_date": ps["max_date"],
            },
            "dataset": read_data_hub_dataset(safe_ym, dataset_id),
            "full_payload": bio_res["full_payload"],
        }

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


# ==============================================================================
# BIOMETRIC MANPOWER & ABSENTEEISM v2 (POSTGRESQL + MINIO)
# ==============================================================================
_BIO_EXTRA_KEYS = (
    "joined_on", "last_working_day", "category", "location", "location_code",
    "location_description", "contractor_code", "contractor_name", "contract_type",
    "contract_ref_no", "skill_type", "skill_level", "core_non_core", "mfg_operation",
    "division", "work_station", "cost_code", "business_area", "grade", "designation",
    "department", "sub_category_code", "daily_report", "monthly_report",
    "linewise_report", "userdefined_10", "nature_of_work", "shift_code", "shift_name",
    "in_time", "out_time", "meal_in", "meal_out", "break_mins", "net_mins",
    "late_in_mins", "early_out_mins", "meal_late_in_mins", "meal_early_out_mins",
    "overtime_mins", "short_mins", "comp_off", "lv_day", "od_day",
    "is_regularized", "punch_source", "remark",
)


def get_line_manager_map() -> List[Dict[str, Any]]:
    return [m.to_frontend_dict() for m in BiometricLineManagerMap.objects.all().order_by("line_manager_name")]


def save_line_manager_mappings(
    entries: Sequence[Dict[str, Any]],
    *,
    actor_name: str = "",
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    now_iso = _now_iso()
    allowed_mfs = set(STANDARD_MFS)
    saved = 0
    removed = 0
    with transaction.atomic():
        for item in entries or []:
            if not isinstance(item, dict):
                continue
            name = str(item.get("line_manager_name") or "").strip()
            key = normalize_line_manager_key(name)
            if not key:
                continue
            mf = str(item.get("mapped_mf") or "").strip()
            if not mf or mf.upper() == "UNMAPPED":
                del_cnt, _ = BiometricLineManagerMap.objects.filter(line_manager_key=key).delete()
                removed += del_cnt
                continue
            if mf not in allowed_mfs:
                continue
            BiometricLineManagerMap.objects.update_or_create(
                line_manager_key=key,
                defaults={
                    "line_manager_name": name,
                    "mapped_mf": mf,
                    "updated_by_name": actor_name,
                    "updated_by": user,
                    "updated_at_iso": now_iso,
                },
            )
            saved += 1
    return {
        "ok": True,
        "saved": saved,
        "removed": removed,
        "updated_at": now_iso,
        "entries": get_line_manager_map(),
    }


def delete_line_manager_mapping(line_manager_key: str) -> Dict[str, Any]:
    key = normalize_line_manager_key(line_manager_key)
    if not key:
        return {"ok": False, "error": "Missing line manager key."}
    del_cnt, _ = BiometricLineManagerMap.objects.filter(line_manager_key=key).delete()
    return {"ok": True, "deleted": del_cnt, "entries": get_line_manager_map()}


def reapply_line_manager_map_for_period(period_ym: str) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    lm_map = get_line_manager_map()
    now_iso = _now_iso()
    qs = list(BiometricAttendanceRecord.objects.filter(period_ym=safe_ym, source_type="DIRECT"))
    mapped_cnt = 0
    unmapped_cnt = 0
    included_cnt = 0
    to_update: List[BiometricAttendanceRecord] = []

    for rec in qs:
        lm = str(rec.line_manager or "").strip()
        mapped_mf = resolve_line_manager_mf(lm, lm_map)
        unmapped_reason = "Unmapped Line Manager" if lm else "Missing Line Manager"
        rf = rec.raw_fields if isinstance(rec.raw_fields, dict) else {}
        is_bc, reason = classify_blue_collar(rf, mapped_mf, "DIRECT", unmapped_reason)
        rec.mapped_mf = mapped_mf
        rec.is_blue_collar = bool(is_bc == 1)
        rec.exclusion_reason = reason
        rec.updated_at_iso = now_iso
        to_update.append(rec)
        if mapped_mf:
            mapped_cnt += 1
        else:
            unmapped_cnt += 1
        if is_bc == 1:
            included_cnt += 1

    if to_update:
        BiometricAttendanceRecord.objects.bulk_update(
            to_update, ["mapped_mf", "is_blue_collar", "exclusion_reason", "updated_at_iso"], batch_size=500
        )

    return {
        "ok": True,
        "total": len(qs),
        "mappedCount": mapped_cnt,
        "unmappedCount": unmapped_cnt,
        "includedCount": included_cnt,
    }


def get_discovered_line_managers(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    lm_map = get_line_manager_map()
    agg: Dict[str, Dict[str, Any]] = {}
    for lm, emp_no in BiometricAttendanceRecord.objects.filter(
        period_ym=safe_ym, source_type="DIRECT"
    ).exclude(line_manager="").values_list("line_manager", "emp_no"):
        name = str(lm or "").strip()
        if not name:
            continue
        b = agg.setdefault(name, {"row_count": 0, "emps": set()})
        b["row_count"] += 1
        b["emps"].add(str(emp_no or ""))
    out = [
        {
            "line_manager_name": name,
            "line_manager_key": normalize_line_manager_key(name),
            "row_count": info["row_count"],
            "employee_count": len(info["emps"]),
            "mapped_mf": resolve_line_manager_mf(name, lm_map),
        }
        for name, info in agg.items()
    ]
    out.sort(key=lambda x: (-x["employee_count"], x["line_manager_name"]))
    return out


def save_biometric_batch(
    period_ym: str,
    meta: Dict[str, Any],
    records: Sequence[Dict[str, Any]],
    *,
    user: Optional[Any] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    now_iso = _now_iso()
    dedup: Dict[str, Dict[str, Any]] = {}
    for r in records:
        rk = str(r.get("record_key") or "").strip()
        if rk:
            dedup[rk] = r

    existing_keys = set(
        BiometricAttendanceRecord.objects.filter(
            period_ym=safe_ym, record_key__in=list(dedup.keys())
        ).values_list("record_key", flat=True)
    )
    existing_objs = {
        obj.record_key: obj
        for obj in BiometricAttendanceRecord.objects.filter(
            period_ym=safe_ym, record_key__in=list(existing_keys)
        )
    }

    to_create: List[BiometricAttendanceRecord] = []
    to_update: List[BiometricAttendanceRecord] = []

    for rk, r in dedup.items():
        raw_fields = {k: r.get(k, "") for k in _BIO_EXTRA_KEYS}
        vals = {
            "source_type": str(r.get("source_type") or "DIRECT"),
            "emp_no": str(r.get("emp_no") or ""),
            "name": str(r.get("name") or ""),
            "attendance_date": str(r.get("attendance_date") or ""),
            "mapped_mf": str(r.get("mapped_mf") or ""),
            "line_manager": str(r.get("line_manager") or ""),
            "cost_centre": str(r.get("cost_centre") or ""),
            "is_blue_collar": bool(int(r.get("is_blue_collar", 0)) == 1),
            "exclusion_reason": str(r.get("exclusion_reason") or ""),
            "attendance_status": str(r.get("attendance_status") or "ABSENT"),
            "primary_shift": str(r.get("primary_shift") or "NONE"),
            "is_12h_shift": bool(int(r.get("is_12h_shift", 0)) == 1),
            "shift_equivalent": float(r.get("shift_equivalent") or 0.0),
            "eq_shift_a": float(r.get("eq_shift_a") or 0.0),
            "eq_shift_b": float(r.get("eq_shift_b") or 0.0),
            "eq_shift_c": float(r.get("eq_shift_c") or 0.0),
            "raw_fields": raw_fields,
            "updated_at_iso": now_iso,
        }
        if rk in existing_objs:
            obj = existing_objs[rk]
            for fk, fv in vals.items():
                setattr(obj, fk, fv)
            to_update.append(obj)
        else:
            to_create.append(BiometricAttendanceRecord(period_ym=safe_ym, record_key=rk, **vals))

    with transaction.atomic():
        register_period(safe_ym, created_by=user)
        if to_create:
            BiometricAttendanceRecord.objects.bulk_create(to_create, batch_size=500)
        if to_update:
            BiometricAttendanceRecord.objects.bulk_update(
                to_update,
                [
                    "source_type", "emp_no", "name", "attendance_date", "mapped_mf",
                    "line_manager", "cost_centre", "is_blue_collar", "exclusion_reason",
                    "attendance_status", "primary_shift", "is_12h_shift", "shift_equivalent",
                    "eq_shift_a", "eq_shift_b", "eq_shift_c", "raw_fields", "updated_at_iso",
                ],
                batch_size=500,
            )
        batch = BiometricUploadBatch.objects.create(
            period_ym=safe_ym,
            source_type=str(meta.get("source_type") or "DIRECT"),
            filename=str(meta.get("filename") or ""),
            uploaded_by_name=str(meta.get("uploaded_by") or ""),
            uploaded_by=user,
            uploaded_at_iso=now_iso,
            total_rows=int(meta.get("total_rows") or 0),
            parsed_rows=int(meta.get("parsed_rows") or len(dedup)),
            blue_collar_count=int(meta.get("blue_collar_count") or 0),
            excluded_count=int(meta.get("excluded_count") or 0),
            unmapped_cost_centres=list(meta.get("unmapped_cost_centres") or []),
            unmapped_line_managers=list(meta.get("unmapped_line_managers") or []),
            exclusion_summary=list(meta.get("exclusion_summary") or []),
            min_date=str(meta.get("min_date") or ""),
            max_date=str(meta.get("max_date") or ""),
        )

    return {"ok": True, "batch_id": batch.pk, "upserted": len(dedup), "uploaded_at": now_iso}


def ingest_biometric_upload(
    period_ym: str,
    filename: str,
    raw_bytes: bytes,
    source_type: str,
    *,
    actor: Optional[Dict[str, Any]] = None,
    user: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    src_type = "CONTRACT" if str(source_type or "").upper() == "CONTRACT" else "DIRECT"
    ext = PurePosixPath(str(filename or "")).suffix.lower()
    if ext not in (".xlsx", ".xls"):
        return 400, {"ok": False, "error": "Only .xlsx and .xls biometric attendance files are supported."}

    lm_map = get_line_manager_map() if src_type == "DIRECT" else None
    parsed = parse_biometric_excel_bytes(raw_bytes, filename, src_type, lm_map)
    if not parsed.get("ok"):
        return 400, {"ok": False, "error": parsed.get("error") or "Failed to parse biometric Excel file."}
    recs = parsed.get("records") or []
    if not recs:
        return 400, {"ok": False, "error": "No valid attendance rows found in the uploaded workbook."}

    slot = "bio_contract" if src_type == "CONTRACT" else "bio_direct"
    bio_stem = "DailyAttendanceForCLMS" if src_type == "CONTRACT" else "DailyAttendance"
    stored_filename = f"{bio_stem}{ext}"
    rel_dest = f"Manpower Data/Biometric/{stored_filename}"

    storage = get_mis_storage()
    obj_key = build_object_key(safe_ym, slot, stored_filename, is_generated=False)
    put_res = storage.put_bytes(
        obj_key, raw_bytes, content_type=guess_excel_content_type(stored_filename)
    )
    sha = hashlib.sha256(raw_bytes).hexdigest()

    bc_cnt = sum(1 for r in recs if r.get("is_blue_collar") == 1)
    ex_cnt = len(recs) - bc_cnt
    actor_label = (
        f"{actor.get('full_name', '')} ({actor.get('username', '')})".strip()
        if actor
        else ((user.get_full_name() or user.get_username()) if user is not None else "Open Mode")
    )

    with transaction.atomic():
        acquire_mis_advisory_lock()
        register_period(safe_ym, created_by=user)
        InputFileUpload.objects.filter(
            period_ym=safe_ym, file_slot=slot, is_active=True, is_generated=False
        ).update(is_active=False)
        InputFileUpload.objects.create(
            period_ym=safe_ym,
            file_slot=slot,
            subfolder="Manpower Data/Biometric",
            rel_path=rel_dest,
            original_filename=stored_filename,
            storage_backend=put_res["backend"],
            minio_bucket=put_res["bucket"],
            minio_object_key=put_res["key"],
            file_size=len(raw_bytes),
            sha256=sha,
            sheet_names=[],
            row_count=len(recs),
            is_active=True,
            is_generated=False,
            uploaded_by=user,
        )
        saved_batch = save_biometric_batch(
            safe_ym,
            {
                "source_type": src_type,
                "filename": PurePosixPath(str(filename).replace("\\", "/")).name,
                "uploaded_by": actor_label,
                "total_rows": parsed.get("total_rows", len(recs)),
                "parsed_rows": len(recs),
                "blue_collar_count": bc_cnt,
                "excluded_count": ex_cnt,
                "unmapped_cost_centres": parsed.get("unmapped_cost_centres") or [],
                "unmapped_line_managers": parsed.get("unmapped_line_managers") or [],
                "exclusion_summary": parsed.get("exclusion_summary") or [],
                "min_date": parsed.get("min_date", ""),
                "max_date": parsed.get("max_date", ""),
            },
            recs,
            user=user,
        )
        full_payload = recompute_period_snapshot(safe_ym, user=user)

    return 200, {
        "ok": True,
        "source_type": src_type,
        "filename": PurePosixPath(str(filename).replace("\\", "/")).name,
        "stored_filename": stored_filename,
        "saved_batch": saved_batch,
        "parse_summary": {
            "total_rows": parsed.get("total_rows", len(recs)),
            "parsed_rows": len(recs),
            "skipped_rows": parsed.get("skipped_rows", 0),
            "blue_collar_count": bc_cnt,
            "excluded_count": ex_cnt,
            "unmapped_cost_centres": parsed.get("unmapped_cost_centres") or [],
            "unmapped_line_managers": parsed.get("unmapped_line_managers") or [],
            "header_row_index": parsed.get("header_row_index", 0),
            "exclusion_summary": parsed.get("exclusion_summary") or [],
            "missing_expected": parsed.get("missing_expected") or [],
            "min_date": parsed.get("min_date", ""),
            "max_date": parsed.get("max_date", ""),
        },
        "full_payload": full_payload,
    }


def get_biometric_records(
    period_ym: str,
    *,
    source_type: Optional[str] = None,
    start_date: Optional[str] = None,
    end_date: Optional[str] = None,
    mf: Optional[str] = None,
    include_excluded: bool = False,
) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    qs = BiometricAttendanceRecord.objects.filter(period_ym=safe_ym)
    if source_type in ("DIRECT", "CONTRACT"):
        qs = qs.filter(source_type=source_type)
    if start_date:
        qs = qs.filter(attendance_date__gte=start_date)
    if end_date:
        qs = qs.filter(attendance_date__lte=end_date)
    if mf and mf != "ALL":
        qs = qs.filter(mapped_mf__iexact=mf)
    if not include_excluded:
        qs = qs.filter(is_blue_collar=True)
    return [r.to_frontend_dict() for r in qs.order_by("attendance_date", "mapped_mf", "name")]


def get_biometric_batches(period_ym: str) -> List[Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    return [b.to_frontend_dict() for b in BiometricUploadBatch.objects.filter(period_ym=safe_ym).order_by("-id")[:20]]


def get_biometric_followups_map(period_ym: str) -> Dict[str, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    out: Dict[str, Dict[str, Any]] = {}
    for row in BiometricFollowupAction.objects.filter(period_ym=safe_ym):
        out[row.emp_key] = {
            "hr_status": row.hr_status or "Open",
            "owner": row.owner or "",
            "supervisor_action": row.supervisor_action or "",
            "target_date": row.target_date or "",
            "updated_by": row.updated_by_name or "",
            "updated_at": row.updated_at_iso or "",
        }
    return out


def save_biometric_followup(
    period_ym: str,
    payload: Dict[str, Any],
    *,
    user: Optional[Any] = None,
) -> Tuple[int, Dict[str, Any]]:
    safe_ym = normalize_period_ym(period_ym)
    key = str(payload.get("emp_key") or "").strip()
    if not key:
        return 400, {"ok": False, "error": "Missing employee key."}
    now_iso = _now_iso()
    register_period(safe_ym, created_by=user)
    BiometricFollowupAction.objects.update_or_create(
        period_ym=safe_ym,
        emp_key=key,
        defaults={
            "source_type": str(payload.get("source_type") or "DIRECT").strip(),
            "emp_no": str(payload.get("emp_no") or "").strip(),
            "mapped_mf": str(payload.get("mapped_mf") or "").strip(),
            "hr_status": str(payload.get("hr_status") or "Open").strip()[:60],
            "owner": str(payload.get("owner") or "").strip()[:80],
            "supervisor_action": str(payload.get("supervisor_action") or "").strip()[:600],
            "target_date": str(payload.get("target_date") or "").strip()[:20],
            "updated_by_name": str(payload.get("updated_by") or "").strip()[:150],
            "updated_by": user,
            "updated_at_iso": now_iso,
        },
    )
    return 200, {"ok": True, "updated_at": now_iso, "followups": get_biometric_followups_map(safe_ym)}


def clear_biometric_source(period_ym: str, source_type: Optional[str] = None) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    qs = BiometricAttendanceRecord.objects.filter(period_ym=safe_ym)
    if source_type in ("DIRECT", "CONTRACT"):
        qs = qs.filter(source_type=source_type)
    deleted, _ = qs.delete()
    return {"ok": True, "deleted": deleted}


def build_biometric_summary(period_ym: str, mf_filter: Optional[str] = None) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    recs = get_biometric_records(safe_ym, include_excluded=False)
    if mf_filter and mf_filter != "ALL":
        recs = [r for r in recs if mf_matches(mf_filter, r.get("mapped_mf", ""))]
    if not recs:
        return {"available": False, "dates": [], "latest_date": "", "by_date": {}, "chronic_count": 0}

    by_date: Dict[str, Dict[str, Any]] = {}
    for r in recs:
        d = str(r.get("attendance_date") or "").strip()
        if not d:
            continue
        day = by_date.setdefault(
            d, {"present": 0.0, "absent": 0, "leave": 0, "shiftA": 0.0, "shiftB": 0.0, "shiftC": 0.0, "by_mf": {}}
        )
        st = r.get("attendance_status")
        if st in ("PRESENT", "OD"):
            eq = float(r.get("shift_equivalent") or 1.0)
            day["present"] += eq
            mf_k = str(r.get("mapped_mf") or "Unmapped").strip() or "Unmapped"
            day["by_mf"][mf_k] = day["by_mf"].get(mf_k, 0.0) + eq
            day["shiftA"] += float(r.get("eq_shift_a") or 0.0)
            day["shiftB"] += float(r.get("eq_shift_b") or 0.0)
            day["shiftC"] += float(r.get("eq_shift_c") or 0.0)
        elif st == "ABSENT":
            day["absent"] += 1
        elif st == "LEAVE":
            day["leave"] += 1

    for day in by_date.values():
        day["present"] = round1(day["present"])
        day["shiftA"] = round1(day["shiftA"])
        day["shiftB"] = round1(day["shiftB"])
        day["shiftC"] = round1(day["shiftC"])
        for k in list(day["by_mf"].keys()):
            day["by_mf"][k] = round1(day["by_mf"][k])

    dates = sorted(by_date.keys())
    summaries = compute_employee_summaries(recs)
    chronic_cnt = sum(1 for e in summaries if e.get("is_chronic"))
    return {
        "available": True,
        "dates": dates,
        "latest_date": dates[-1] if dates else "",
        "by_date": by_date,
        "chronic_count": chronic_cnt,
    }


def resolve_biometric_plan_by_mf(period_ym: str) -> Dict[str, int]:
    safe_ym = normalize_period_ym(period_ym)
    out = {mf: 0 for mf in STANDARD_MFS}
    try:
        snap = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()
        mp_calc = (snap.payload or {}).get("mp_calc") if (snap and isinstance(snap.payload, dict)) else None
        if not mp_calc:
            full = get_live_dashboard_payload(safe_ym, safe_user=None)
            mp_calc = full.get("mp_calc") or {}
        req_map = (mp_calc or {}).get("auto_req_by_month") or {}
        m_num = safe_ym[5:7]
        req_keys = sorted(req_map.keys())
        exact = req_map.get(safe_ym) or req_map.get(f"M_{m_num}") or (req_map.get(req_keys[0]) if req_keys else {}) or {}
        for mf in STANDARD_MFS:
            raw = to_float(exact.get(mf, exact.get(mf.upper(), 0)))
            out[mf] = int(-(-raw // 1)) if raw > 0 else 0  # math.ceil
    except Exception:
        pass
    return out


def build_biometric_payload_for_user(
    period_ym: str,
    actor: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    role = str((actor or {}).get("role") or "DATA_ADMIN").upper()
    assigned_mf = (actor or {}).get("assigned_mfs") or (actor or {}).get("assigned_mf") or "ALL"
    is_mf_scoped = role in ("PRODUCTION_COORDINATOR", "MF_MANAGER")

    all_rows = get_biometric_records(safe_ym, include_excluded=True)
    if is_mf_scoped:
        visible_rows = [r for r in all_rows if r.get("mapped_mf") and mf_matches(assigned_mf, r["mapped_mf"])]
        allowed_mfs = [m for m in STANDARD_MFS if mf_matches(assigned_mf, m)]
    else:
        visible_rows = all_rows
        allowed_mfs = list(STANDARD_MFS)

    included_rows = [r for r in visible_rows if r.get("is_blue_collar") == 1]
    excluded_rows = [r for r in visible_rows if r.get("is_blue_collar") == 0]
    followups_all = get_biometric_followups_map(safe_ym)

    plan_all = resolve_biometric_plan_by_mf(safe_ym)
    plan_by_mf = {m: int(plan_all.get(m, 0)) for m in allowed_mfs}
    batches = get_biometric_batches(safe_ym)

    direct_dates = [r["attendance_date"] for r in included_rows if r.get("source_type") == "DIRECT"]
    contract_dates = [r["attendance_date"] for r in included_rows if r.get("source_type") == "CONTRACT"]
    all_dates = sorted({r["attendance_date"] for r in included_rows if r.get("attendance_date")})

    excl_map: Dict[str, int] = {}
    unmapped_cc = set()
    unmapped_lm = set()
    for r in excluded_rows:
        reason = r.get("exclusion_reason") or "Excluded"
        excl_map[reason] = excl_map.get(reason, 0) + 1
        if not r.get("mapped_mf"):
            if r.get("source_type") == "CONTRACT" and r.get("cost_centre"):
                unmapped_cc.add(r["cost_centre"])
            if r.get("source_type") == "DIRECT" and r.get("line_manager"):
                unmapped_lm.add(r["line_manager"])

    # Aggregate daily & shift production plan/actual by Date x MF for correlation charts
    prod_map: Dict[str, Dict[str, Any]] = {}

    def _bucket(d_s: str, m_s: str) -> Dict[str, Any]:
        dk = f"{d_s}::{m_s.lower()}"
        if dk not in prod_map:
            prod_map[dk] = {
                "date": d_s, "mf": m_s,
                "plan_a": 0.0, "plan_b": 0.0, "plan_c": 0.0, "plan_total": 0.0,
                "tl_a": 0.0, "tl_b": 0.0, "tl_c": 0.0, "tl_total": 0.0,
                "mb51_total": 0.0, "effective_actual_total": 0.0,
            }
        return prod_map[dk]

    snap = DashboardSnapshot.objects.filter(period_ym=safe_ym).first()
    cached_recon = (
        snap.payload.get("daily_reconciliation")
        if (snap and isinstance(snap.payload, dict) and isinstance(snap.payload.get("daily_reconciliation"), list))
        else []
    )
    if cached_recon:
        for rr in cached_recon:
            if not rr.get("date") or not rr.get("mf"):
                continue
            if is_mf_scoped and not mf_matches(assigned_mf, rr["mf"]):
                continue
            b = _bucket(str(rr["date"]), str(rr["mf"]))
            b["plan_a"] += to_float(rr.get("plan_a"))
            b["plan_b"] += to_float(rr.get("plan_b"))
            b["plan_c"] += to_float(rr.get("plan_c"))
            b["plan_total"] += to_float(rr.get("day_plan_q"))
            b["tl_a"] += to_float(rr.get("tl_a"))
            b["tl_b"] += to_float(rr.get("tl_b"))
            b["tl_c"] += to_float(rr.get("tl_c"))
            b["tl_total"] += to_float(rr.get("tl_day_q"))
            b["mb51_total"] += to_float(rr.get("sap_mb51_q"))
            b["effective_actual_total"] += to_float(rr.get("effective_act_q"))
    else:
        bundle = load_workbook_bundle_for_period(safe_ym)
        for pr in merge_production_plan_rows(bundle.singletons.get("prod_plan"), get_daily_plan_entries(safe_ym)):
            if not pr.get("date") or not pr.get("mf"):
                continue
            if is_mf_scoped and not mf_matches(assigned_mf, pr["mf"]):
                continue
            b = _bucket(str(pr["date"]), str(pr["mf"]))
            b["plan_a"] += to_float(pr.get("shift_a"))
            b["plan_b"] += to_float(pr.get("shift_b"))
            b["plan_c"] += to_float(pr.get("shift_c"))
            b["plan_total"] += to_float(pr.get("shift_a")) + to_float(pr.get("shift_b")) + to_float(pr.get("shift_c"))
        for tl in get_shift_actuals(safe_ym):
            if not tl.get("date") or not tl.get("mf"):
                continue
            if is_mf_scoped and not mf_matches(assigned_mf, tl["mf"]):
                continue
            b = _bucket(str(tl["date"]), str(tl["mf"]))
            q = to_float(tl.get("actual_qty"))
            sh = str(tl.get("shift") or "").upper()
            if sh == "A":
                b["tl_a"] += q
            elif sh == "B":
                b["tl_b"] += q
            elif sh == "C":
                b["tl_c"] += q
            b["tl_total"] += q
        for b in prod_map.values():
            b["effective_actual_total"] = b["mb51_total"] if b["mb51_total"] > 0 else b["tl_total"]

    prod_shift_rows = sorted(prod_map.values(), key=lambda x: (x["date"], x["mf"]))

    return {
        "ok": True,
        "period_ym": safe_ym,
        "period_label": format_period_label(safe_ym),
        "allowed_mfs": allowed_mfs,
        "can_write": role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "HR_TEAM"),
        "can_upload": role in ("DATA_ADMIN", "PLANT_HEAD", "HR_TEAM"),
        "can_clear": role == "DATA_ADMIN",
        "plan_by_mf": plan_by_mf,
        "total_daily_plan": sum(plan_by_mf.get(m, 0) for m in allowed_mfs),
        "dates": all_dates,
        "direct_row_count": len(direct_dates),
        "contract_row_count": len(contract_dates),
        "included_count": len(included_rows),
        "excluded_count": len(excluded_rows),
        "exclusion_summary": sorted(
            [{"reason": k, "count": v} for k, v in excl_map.items()],
            key=lambda x: -x["count"],
        ),
        "unmapped_cost_centres": sorted(unmapped_cc),
        "unmapped_line_managers": sorted(unmapped_lm),
        "line_manager_map": get_line_manager_map(),
        "discovered_line_managers": get_discovered_line_managers(safe_ym),
        "prod_shift_rows": prod_shift_rows,
        "excluded_samples": [
            {
                "source_type": r.get("source_type", ""),
                "emp_no": r.get("emp_no", ""),
                "name": r.get("name", ""),
                "attendance_date": r.get("attendance_date", ""),
                "cost_centre": r.get("cost_centre", ""),
                "line_manager": r.get("line_manager", ""),
                "contractor_name": r.get("contractor_name", ""),
                "category": r.get("category", ""),
                "department": r.get("department", ""),
                "designation": r.get("designation", ""),
                "exclusion_reason": r.get("exclusion_reason", ""),
            }
            for r in excluded_rows[:60]
        ],
        "batches": batches,
        "followups": followups_all,
        "records": included_rows,
    }
