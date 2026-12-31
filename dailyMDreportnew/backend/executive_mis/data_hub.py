"""In-memory Data Hub dataset catalog, read, write-to-xlsx-bytes, and template builder.

Ports server/dataHub.ts to work strictly with PostgreSQL ParsedWorkbookData + MinIO
instead of local filesystem paths so the existing SPA Data Hub tab works seamlessly.
"""
from __future__ import annotations

import calendar
import re
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .biometric import format_minutes_as_hhmm
from .constants import (
    MANPOWER_UNIT_TO_SLOT,
    MONTH_NAMES,
    SLOT_MAP,
    STANDARD_GRID_SPECS,
    mf_matches,
    normalize_period_ym,
)
from .engine import WorkbookBundle, is_tz_sheet_name, merge_production_plan_rows, to_float
from .excel_io import parse_excel_date_to_iso, write_sheets_of_aoa_to_xlsx_bytes


@dataclass(frozen=True)
class DatasetSpec:
    id: str
    code: str
    title: str
    file_name: str
    category: str  # MASTER | MONTHLY | DAILY
    frequency_label: str
    description: str
    slot: str
    allowed_roles: Tuple[str, ...]
    rel_dest: str
    editable_monthly_note: bool = False
    mf_scope: Optional[str] = None
    is_folder: bool = False
    is_multi_sheet: bool = False
    sheets: Tuple[str, ...] = ()
    upload_only: bool = False


DATASET_SPECS: Tuple[DatasetSpec, ...] = (
    # MASTER DATA
    DatasetSpec(
        id="master", code="U4", title="Part Master", file_name="Master.xlsx",
        category="MASTER", frequency_label="Master Data",
        description="Part numbers, descriptions, production lines & Mini Factory mapping used across all forms.",
        slot="master", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Master.xlsx",
    ),
    # MONTHLY DATA (Editable anytime when figures change)
    DatasetSpec(
        id="calendar", code="U1", title="Working Calendar", file_name="Calendar.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Daily working-day flags (1 = Working, 0 = Holiday) and week numbers (WK01–WK05).",
        slot="calendar", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Calendar.xlsx",
    ),
    DatasetSpec(
        id="crm", code="U2", title="CRM Weekly Plan", file_name="CRM.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Line-wise weekly Plan & Act quantities (WK01–WK05) feeding CRM rollover.",
        slot="crm", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PROCUREMENT_TEAM"),
        rel_dest="CRM.xlsx", is_multi_sheet=True,
    ),
    DatasetSpec(
        id="demand", code="U3", title="Monthly Demand & Target", file_name="Demand.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Monthly production plan & 100% target quantities per part and Mini Factory.",
        slot="demand", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Demand.xlsx",
    ),
    DatasetSpec(
        id="price", code="U6", title="Sales Price List", file_name="Price.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Unit sales price (INR) per product used for executive value calculations.",
        slot="price", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Price.xlsx",
    ),
    DatasetSpec(
        id="rmpm", code="U10", title="Critical RMPM Input", file_name="Critical_RMPM_Input.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Critical parts, supplier schedules, Hyundai stock & Solean stock monitoring sheets.",
        slot="rmpm", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PROCUREMENT_TEAM"),
        rel_dest="Critical_RMPM_Input.xlsx", is_multi_sheet=True,
        sheets=("Daily_Plan", "Additional_Critical_Parts", "Hyundai_Stock", "Solean_Stock"),
    ),
    # DAILY DATA
    DatasetSpec(
        id="prod_plan", code="U7", title="Daily Production Plan", file_name="Production Plan.xlsx",
        category="DAILY", frequency_label="Daily",
        description="Daily shift-wise production plan (Shift A, B, C) linked to Part Master.",
        slot="prod_plan", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Production Plan.xlsx",
    ),
    DatasetSpec(
        id="mb51", code="U5", title="MB51 Actual Production", file_name="Mb51.xlsx",
        category="DAILY", frequency_label="Daily",
        description="SAP MB51 daily production bookings (Movement 101 Receipt / 102 Reversal).",
        slot="mb51", allowed_roles=("DATA_ADMIN", "PLANT_HEAD"),
        rel_dest="Mb51.xlsx",
    ),
    DatasetSpec(
        id="mb52", code="U9", title="MB52 Plant Stock", file_name="MB52.xlsx",
        category="DAILY", frequency_label="Daily",
        description="SAP MB52 material stock snapshot (Unrestricted, Quality Insp., Blocked).",
        slot="mb52", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PROCUREMENT_TEAM"),
        rel_dest="MB52.xlsx",
    ),
    DatasetSpec(
        id="bio_direct", code="U17", title="Biometric Attendance (Direct)", file_name="DailyAttendance.xls / .xlsx",
        category="DAILY", frequency_label="Daily (Excel Upload)",
        description="Punching-machine daily attendance export for On-Roll / Direct employees. Mini Factory is mapped from Line Manager below. Restricted to Plant Head, Data Admin, and HR Team Member.",
        slot="bio_direct", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "HR_TEAM"),
        rel_dest="Manpower Data/Biometric/DailyAttendance.xlsx",
        upload_only=True,
    ),
    DatasetSpec(
        id="bio_contract", code="U18", title="Biometric Attendance (Contract / CLMS)", file_name="DailyAttendanceForCLMS.xlsx",
        category="DAILY", frequency_label="Daily (Excel Upload)",
        description="CLMS contractor attendance export (34 columns, first 2 rows ignored automatically). Mini Factory is mapped from CostCentre. Restricted to Plant Head, Data Admin, and HR Team Member.",
        slot="bio_contract", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "HR_TEAM"),
        rel_dest="Manpower Data/Biometric/DailyAttendanceForCLMS.xlsx",
        upload_only=True,
    ),
    # v43: Proactive Inventory Control Tower & Automated Manpower Calc Masters (Optional, upload-only)
    DatasetSpec(
        id="rm_master", code="U19", title="RM / PM Part Master (v43)", file_name="RM_Part_Master.xlsx",
        category="MASTER", frequency_label="Master Data (Optional)",
        description="RM/PM master for Inventory Control Tower (Supplier, Planner, Origin, ABC, Capacity, MOQ, Safety Days, Alternate P/N).",
        slot="rm_master", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PROCUREMENT_TEAM"),
        rel_dest="RM_Part_Master.xlsx",
        upload_only=True,
    ),
    DatasetSpec(
        id="bom_master", code="U20", title="BOM Master (FG-to-RM Links)", file_name="BOM_Master.xlsx",
        category="MASTER", frequency_label="Master Data (Optional)",
        description="Pure FG-to-RM BOM explosion links (all 3-month demand comes strictly from Demand.xlsx).",
        slot="bom_master", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PROCUREMENT_TEAM"),
        rel_dest="BOM_Master.xlsx",
        sheets=("BOM_Master",),
        upload_only=True,
    ),
    DatasetSpec(
        id="open_po_git", code="U21", title="Open PO / Goods in Transit (v43)", file_name="Open_PO_GIT.xlsx",
        category="DAILY", frequency_label="Daily / Optional",
        description="Open PO / Import DSR / Goods in Transit quantities with ETA dates for Inventory Control Tower.",
        slot="open_po_git", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PROCUREMENT_TEAM"),
        rel_dest="Open_PO_GIT.xlsx",
        upload_only=True,
    ),
    DatasetSpec(
        id="mp_routing", code="U22", title="Manpower Routing Master", file_name="Manpower_Routing_Master.xlsx",
        category="MASTER", frequency_label="Master Data (Optional)",
        description="Part-level line routing, Cycle Time, FST, OEE targets & Active_Flag (all 3-month demand comes strictly from Demand.xlsx).",
        slot="mp_routing", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "MF_MANAGER"),
        rel_dest="Manpower_Routing_Master.xlsx",
        sheets=("Part_Routing_Master",),
        upload_only=True,
    ),
    DatasetSpec(
        id="line_policy", code="U23", title="Line Capacity & Policy", file_name="Line_Capacity_Policy.xlsx",
        category="MASTER", frequency_label="Master Data (Optional)",
        description="2-sheet policy workbook (Lines, MF_Policy) for Automated Manpower Calc & O.T. ARF (3-month horizon comes from Demand.xlsx -> Horizon_Config).",
        slot="line_policy", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "MF_MANAGER"),
        rel_dest="Line_Capacity_Policy.xlsx",
        is_multi_sheet=True,
        sheets=("Lines", "MF_Policy"),
        upload_only=True,
    ),
    DatasetSpec(
        id="emp_tenure", code="U24", title="Employee Master (Available HC & Skill-Mix)", file_name="Employee_Master.xlsx",
        category="MONTHLY", frequency_label="Monthly / Single Source",
        description="Single source of truth for Available HC (Status=Active & Include_In_Shopfloor_HC=Yes) and Tenure Skill-Mix (A >365d, B 180-365d, C <180d).",
        slot="emp_tenure", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "MF_MANAGER"),
        rel_dest="Employee_Master.xlsx",
        is_multi_sheet=True,
        sheets=("Employee_Master", "Instructions"),
        upload_only=True,
    ),
)

DATASET_BY_ID: Dict[str, DatasetSpec] = {s.id: s for s in DATASET_SPECS}
SLOT_TO_DATASET_ID: Dict[str, str] = {s.slot: s.id for s in DATASET_SPECS}


def get_dataset_spec(dataset_id: str) -> Optional[DatasetSpec]:
    return DATASET_BY_ID.get(str(dataset_id or "").strip())


def get_dataset_id_for_slot(slot: str) -> Optional[str]:
    return SLOT_TO_DATASET_ID.get(str(slot or "").strip())


def _clean_s(v: Any) -> str:
    return "" if v is None else str(v).strip()


def _format_month_col_label(ym: str) -> str:
    y, m = ym.split("-")
    mi = max(0, min(11, int(m) - 1))
    return f"{MONTH_NAMES[mi]} {y}"


def _format_month_compact(ym: str) -> str:
    y, m = ym.split("-")
    mi = max(0, min(11, int(m) - 1))
    return f"{MONTH_NAMES[mi]}{y}"


def _prev_month_ym(ym: str) -> str:
    y, m = (int(x) for x in ym.split("-"))
    m -= 1
    if m < 1:
        m = 12
        y -= 1
    return f"{y:04d}-{m:02d}"


def _all_days_in_month(ym: str) -> List[str]:
    y, m = (int(x) for x in ym.split("-"))
    last = calendar.monthrange(y, m)[1]
    return [f"{y:04d}-{m:02d}-{d:02d}" for d in range(1, last + 1)]


def _normalize_date_iso(v: Any) -> str:
    iso = parse_excel_date_to_iso(v)
    return iso if iso else _clean_s(v)


def _get_wb_sheet(
    wb: Optional[Dict[str, Any]],
    requested_sheet: Optional[str] = None,
) -> Tuple[List[str], str, List[List[Any]]]:
    if not wb:
        return [], "", []
    names = list(wb.get("SheetNames") or [])
    sheets = wb.get("Sheets") or {}
    active = requested_sheet if (requested_sheet and requested_sheet in names) else (names[0] if names else "")
    aoa = list(sheets.get(active) or []) if active else []
    return names, active, aoa


def get_master_parts_from_bundle(bundle: WorkbookBundle) -> List[Dict[str, str]]:
    wb = bundle.singletons.get("master")
    if not wb:
        return []
    _, _, aoa = _get_wb_sheet(wb)
    if len(aoa) < 2:
        return []
    hdr = [_clean_s(h).lower() for h in (aoa[0] or [])]
    i_part = next((i for i, h in enumerate(hdr) if "part" in h or "material" in h), 0)
    i_desc = next((i for i, h in enumerate(hdr) if "desc" in h or "name" in h or "product" in h), 1)
    i_line = next((i for i, h in enumerate(hdr) if "line" in h), 2)
    i_mf = next((i for i, h in enumerate(hdr) if "mini" in h or h == "mf"), 3)

    out: List[Dict[str, str]] = []
    seen = set()
    for r in aoa[1:]:
        part = re.sub(r"\.0$", "", _clean_s(r[i_part] if i_part < len(r) else ""))
        if not part or part in seen:
            continue
        seen.add(part)
        out.append({
            "part": part,
            "description": _clean_s(r[i_desc] if i_desc < len(r) else ""),
            "line": _clean_s(r[i_line] if i_line < len(r) else ""),
            "mf": _clean_s(r[i_mf] if i_mf < len(r) else ""),
        })
    return out


def _find_unit_attendance_in_bundle(
    bundle: WorkbookBundle,
    unit: str,
    period_ym: str,
) -> Tuple[Optional[Dict[str, Any]], str]:
    default_name = f"{unit}_Attendance_{_format_month_compact(period_ym)}.xlsx"
    matches = [
        (fname, wb) for folder, fname, wb in bundle.attendance_files
        if mf_matches(unit, folder)
    ]
    if matches:
        matches.sort(key=lambda x: x[0])
        return matches[0][1], matches[0][0]
    return None, default_name


def _is_unrestricted_superuser(user_obj: Any, safe_user: Optional[Dict[str, Any]]) -> bool:
    if user_obj is None or not getattr(user_obj, "is_superuser", False):
        return False
    role = str((safe_user or {}).get("role") or "").upper()
    return role in ("", "DATA_ADMIN", "EXECUTIVE_VIEWER")


def can_actor_edit_dataset(
    user_obj: Any,
    safe_user: Optional[Dict[str, Any]],
    dataset_id: str,
    *,
    is_open_mode: bool = False,
) -> bool:
    """Enforce v43 17-dataset + log-slot RBAC matrix + monolith per-slot upload perms."""
    ds_key = str(dataset_id or "").strip()
    is_log_slot = ds_key in ("dev_log", "deviation_log", "inv_esc_log")
    spec = get_dataset_spec(ds_key)
    if not spec and not is_log_slot:
        return False
    if is_open_mode and user_obj is None:
        return True
    if _is_unrestricted_superuser(user_obj, safe_user):
        return True

    role = str((safe_user or {}).get("role") or "").upper()
    # Data Admin and Plant Head have full access to all controlled datasets and log workbooks
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True

    # Log workbooks (dev_log, inv_esc_log) are restricted to Data Admin / Plant Head
    # (unless an EXECUTIVE_VIEWER monolith user has explicit Django upload_* permission)
    if is_log_slot:
        if user_obj is not None and role == "EXECUTIVE_VIEWER":
            slot_key = "deviation_log" if ds_key in ("dev_log", "deviation_log") else ds_key
            slot_spec = SLOT_MAP.get(slot_key)
            if user_obj.has_perm("executive_mis.upload_all_mis_files") or (
                slot_spec and user_obj.has_perm(f"executive_mis.{slot_spec.perm_codename}")
            ):
                return True
        return False

    # Strictly blocked plant roles for Data Hub uploads/edits
    if role in ("OPERATION_HEAD", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
        return False

    slot_spec = SLOT_MAP.get(spec.slot)

    # Plant roles mapped explicitly in DATASET_SPECS
    if role in ("PRODUCTION_PLANNER", "HR_TEAM", "PROCUREMENT_TEAM", "MF_MANAGER"):
        return role in spec.allowed_roles

    # Production Coordinator: allowed datasets (with MF scope) + any direct monolith Django perm grant
    if role == "PRODUCTION_COORDINATOR":
        if role in spec.allowed_roles:
            if spec.mf_scope:
                assigned_mfs = (safe_user or {}).get("assigned_mfs") or (safe_user or {}).get("assigned_mf") or "ALL"
                return mf_matches(assigned_mfs, spec.mf_scope)
            return True
        if user_obj is not None and slot_spec and user_obj.has_perm(f"executive_mis.{slot_spec.perm_codename}"):
            return True
        return False

    # Monolith functional groups (inferred as EXECUTIVE_VIEWER) rely on explicit Django upload_* perms
    if user_obj is not None and slot_spec:
        if user_obj.has_perm("executive_mis.upload_all_mis_files") or user_obj.has_perm(
            f"executive_mis.{slot_spec.perm_codename}"
        ):
            return True
    return False


def can_actor_bulk_upload(
    user_obj: Any,
    safe_user: Optional[Dict[str, Any]],
    *,
    is_open_mode: bool = False,
) -> bool:
    """RBAC PDF §5: Bulk upload is strictly restricted to Data Admin and Plant Head."""
    if is_open_mode and user_obj is None:
        return True
    if _is_unrestricted_superuser(user_obj, safe_user):
        return True
    role = str((safe_user or {}).get("role") or "").upper()
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True
    if role == "EXECUTIVE_VIEWER" and user_obj is not None and user_obj.has_perm("executive_mis.upload_all_mis_files"):
        return True
    return False


def read_dataset_from_bundle(
    bundle: WorkbookBundle,
    period_ym: str,
    dataset_id: str,
    *,
    db_plan_rows: Sequence[Dict[str, Any]] = (),
    requested_sheet: Optional[str] = None,
    biometric_rows: Optional[Sequence[Dict[str, Any]]] = None,
    line_manager_map: Optional[Sequence[Dict[str, Any]]] = None,
    discovered_line_managers: Optional[Sequence[Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        raise ValueError(f"Unknown dataset id: {dataset_id}")

    master_parts = get_master_parts_from_bundle(bundle)
    lines_from_master = sorted({p["line"] for p in master_parts if p.get("line")})
    mfs = ["MF1", "MF2", "MF3", "Machining"]

    columns: List[Dict[str, Any]] = []
    rows: List[Dict[str, Any]] = []
    sheet_names: List[str] = []
    active_sheet = ""
    extra_meta: Dict[str, Any] = {}

    if spec.id == "master":
        columns = [
            {"key": "Part #", "label": "Part #", "type": "text", "required": True},
            {"key": "Description", "label": "Description", "type": "text", "required": True},
            {"key": "Line", "label": "Line", "type": "text", "required": True},
            {"key": "Minifactory", "label": "Mini Factory", "type": "select", "options": mfs, "required": True},
        ]
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("master"))
        if len(aoa) >= 2:
            hdr = [_clean_s(h).lower() for h in (aoa[0] or [])]
            i_p = next((i for i, h in enumerate(hdr) if "part" in h or "material" in h), 0)
            i_d = next((i for i, h in enumerate(hdr) if "desc" in h or "name" in h), 1)
            i_l = next((i for i, h in enumerate(hdr) if "line" in h), 2)
            i_m = next((i for i, h in enumerate(hdr) if "mini" in h or h == "mf"), 3)
            for r in aoa[1:]:
                p = re.sub(r"\.0$", "", _clean_s(r[i_p] if i_p < len(r) else ""))
                if not p:
                    continue
                rows.append({
                    "Part #": p,
                    "Description": _clean_s(r[i_d] if i_d < len(r) else ""),
                    "Line": _clean_s(r[i_l] if i_l < len(r) else ""),
                    "Minifactory": _clean_s(r[i_m] if i_m < len(r) else "") or "MF1",
                })

    elif spec.id == "calendar":
        columns = [
            {"key": "Date", "label": "Date", "type": "date", "required": True},
            {"key": "Is_Working", "label": "Working (1/0)", "type": "select", "options": ["1", "0"], "required": True},
            {"key": "Week no", "label": "Week No", "type": "select", "options": ["WK01", "WK02", "WK03", "WK04", "WK05", "WK06"], "required": True},
        ]
        wb_cal = bundle.singletons.get("calendar")
        cal_sheet = None
        if wb_cal:
            cal_sheet = next((sn for sn in (wb_cal.get("SheetNames") or []) if not is_tz_sheet_name(sn)), None)
        _, _, aoa = _get_wb_sheet(wb_cal, cal_sheet)
        for r in aoa[1:]:
            d = _normalize_date_iso(r[0] if len(r) > 0 else "")
            if not d:
                continue
            is_w = 1 if to_float(r[1] if len(r) > 1 else 1) > 0 else 0
            rows.append({
                "Date": d,
                "Is_Working": str(is_w),
                "Week no": _clean_s(r[2] if len(r) > 2 else "") or "WK01",
            })

    elif spec.id == "demand":
        plan_label = f"{_format_month_col_label(safe_ym)[:3]} Production plan"
        columns = [
            {"key": "Part #", "label": "Part # (Master)", "type": "part_lookup", "required": True},
            {"key": "Products", "label": "Product Name", "type": "text", "required": True},
            {"key": "Mini Factory", "label": "Mini Factory", "type": "select", "options": mfs, "required": True},
            {"key": plan_label, "label": plan_label, "type": "number", "required": True},
            {"key": "Target 100%", "label": "Target 100%", "type": "number", "required": True},
        ]
        extra_meta["planCol"] = plan_label
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("demand"))
        if len(aoa) >= 2:
            hdr = [_clean_s(h).lower() for h in (aoa[0] or [])]
            i_p = next((i for i, h in enumerate(hdr) if "part" in h), 0)
            i_n = next((i for i, h in enumerate(hdr) if "product" in h or "desc" in h or "name" in h), 1)
            i_m = next((i for i, h in enumerate(hdr) if "mini" in h or h == "mf"), 2)
            i_pl = next((i for i, h in enumerate(hdr) if "plan" in h), 3)
            i_tg = next((i for i, h in enumerate(hdr) if "target" in h), 4)
            for r in aoa[1:]:
                p = re.sub(r"\.0$", "", _clean_s(r[i_p] if i_p < len(r) else ""))
                if not p:
                    continue
                rows.append({
                    "Part #": p,
                    "Products": _clean_s(r[i_n] if i_n < len(r) else ""),
                    "Mini Factory": _clean_s(r[i_m] if i_m < len(r) else ""),
                    plan_label: to_float(r[i_pl] if i_pl < len(r) else 0),
                    "Target 100%": to_float(r[i_tg] if i_tg < len(r) else 0),
                })

    elif spec.id == "price":
        columns = [
            {"key": "Part #", "label": "Part # (Master)", "type": "part_lookup", "required": True},
            {"key": "Product name", "label": "Product Name", "type": "text", "required": True},
            {"key": "Sales price / Unit", "label": "Sales Price / Unit (INR)", "type": "number", "required": True},
        ]
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("price"))
        for r in aoa[1:]:
            p = re.sub(r"\.0$", "", _clean_s(r[0] if len(r) > 0 else ""))
            if not p:
                continue
            rows.append({
                "Part #": p,
                "Product name": _clean_s(r[1] if len(r) > 1 else ""),
                "Sales price / Unit": to_float(r[2] if len(r) > 2 else 0),
            })

    elif spec.id == "exchange":
        columns = [
            {"key": "Currency", "label": "Currency", "type": "text", "required": True},
            {"key": "Rate_INR", "label": "Rate (INR)", "type": "number", "required": True},
        ]
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("exchange"))
        for r in aoa[1:]:
            cur = _clean_s(r[0] if len(r) > 0 else "").upper()
            if not cur:
                continue
            rows.append({"Currency": cur, "Rate_INR": to_float(r[1] if len(r) > 1 else 0)})

    elif spec.id == "crm":
        wb_crm = bundle.singletons.get("crm")
        default_wks = ["WK01", "WK02", "WK03", "WK04", "WK05"]
        if wb_crm:
            sheet_names, active_sheet, aoa = _get_wb_sheet(wb_crm, requested_sheet)
            hdr = [_clean_s(h) for h in (aoa[0] if aoa else [])]
            wk_cols = [h for h in hdr if re.match(r"^wk\s*\d+", h, re.I)] or default_wks
            columns = [
                {"key": "Part no.", "label": "Part # (Master)", "type": "part_lookup"},
                {"key": "Description", "label": "Description", "type": "text"},
                {"key": "Prodn/ shift", "label": "Row Type", "type": "select", "options": ["Plan", "Act"], "required": True},
                *[{"key": wk, "label": wk, "type": "number"} for wk in wk_cols],
            ]
            for r in aoa[1:]:
                if all(_clean_s(c) == "" for c in r):
                    continue
                obj: Dict[str, Any] = {
                    "Part no.": re.sub(r"\.0$", "", _clean_s(r[0] if len(r) > 0 else "")),
                    "Description": _clean_s(r[1] if len(r) > 1 else ""),
                    "Prodn/ shift": _clean_s(r[2] if len(r) > 2 else "") or "Plan",
                }
                for idx, wk in enumerate(wk_cols):
                    ci = next((i for i, h in enumerate(hdr) if h.lower() == wk.lower()), 3 + idx)
                    obj[wk] = to_float(r[ci] if ci < len(r) else 0)
                rows.append(obj)
        else:
            sheet_names = lines_from_master or ["CWA Assembly Line 1"]
            active_sheet = requested_sheet if (requested_sheet in sheet_names) else sheet_names[0]
            columns = [
                {"key": "Part no.", "label": "Part # (Master)", "type": "part_lookup"},
                {"key": "Description", "label": "Description", "type": "text"},
                {"key": "Prodn/ shift", "label": "Row Type", "type": "select", "options": ["Plan", "Act"], "required": True},
                *[{"key": wk, "label": wk, "type": "number"} for wk in default_wks],
            ]

    elif spec.id == "manpower_req":
        prev_lbl = _format_month_col_label(_prev_month_ym(safe_ym))
        cur_lbl = _format_month_col_label(safe_ym)
        col_a, col_b = prev_lbl, cur_lbl
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("manpower_req"))
        hdr_idx = next(
            (i for i, r in enumerate(aoa) if any("mini factory" in _clean_s(c).lower() for c in r)),
            -1,
        )
        if hdr_idx >= 0:
            hdr = aoa[hdr_idx]
            col_a = _clean_s(hdr[1] if len(hdr) > 1 else "") or prev_lbl
            col_b = _clean_s(hdr[2] if len(hdr) > 2 else "") or cur_lbl
            for r in aoa[hdr_idx + 1:]:
                unit = _clean_s(r[0] if len(r) > 0 else "")
                if not unit:
                    continue
                rows.append({
                    "Mini Factory": unit,
                    col_a: to_float(r[1] if len(r) > 1 else 0),
                    col_b: to_float(r[2] if len(r) > 2 else 0),
                })
        if not rows:
            rows = [{"Mini Factory": u, col_a: 0, col_b: 0} for u in mfs]
        columns = [
            {"key": "Mini Factory", "label": "Mini Factory", "type": "select", "options": mfs, "required": True},
            {"key": col_a, "label": col_a, "type": "number", "required": True},
            {"key": col_b, "label": col_b, "type": "number", "required": True},
        ]
        extra_meta["titleRow"] = f"MANPOWER REQUIREMENT PLAN — {safe_ym[:4]}"

    elif spec.id == "rmpm":
        sheet_names = list(spec.sheets)
        active_sheet = requested_sheet if (requested_sheet in sheet_names) else "Daily_Plan"
        wb_rmpm = bundle.singletons.get("rmpm")
        if wb_rmpm and wb_rmpm.get("SheetNames"):
            sheet_names = list(wb_rmpm["SheetNames"])
            if active_sheet not in sheet_names:
                active_sheet = sheet_names[0]
        _, _, aoa = _get_wb_sheet(wb_rmpm, active_sheet)

        if active_sheet == "Daily_Plan":
            hdr = [_normalize_date_iso(h) or _clean_s(h) for h in (aoa[0] if aoa else [])]
            fixed_cols = [
                {"key": "Sr. No", "label": "Sr.", "type": "number"},
                {"key": "Part Number", "label": "Part No.", "type": "text", "required": True},
                {"key": "Part Description", "label": "Description", "type": "text", "required": True},
                {"key": "Supplier", "label": "Supplier", "type": "text"},
                {"key": "Project", "label": "Project", "type": "text"},
                {"key": "Month Commitment", "label": "Commitment", "type": "number"},
                {"key": "Plant Stock", "label": "Plant Stock", "type": "number"},
                {"key": "Stock / Sub-Note", "label": "Stock Note", "type": "text"},
                {"key": "Remark", "label": "Status/Remark", "type": "text"},
                {"key": "Reason", "label": "Reason", "type": "text"},
                {"key": "Action Plan", "label": "Action Plan", "type": "text"},
                {"key": "Responsible / Support", "label": "Responsible", "type": "text"},
            ]
            date_cols = [h for h in hdr if re.match(r"^\d{4}-\d{2}-\d{2}$", h)]
            use_dates = date_cols or _all_days_in_month(safe_ym)[:10]
            columns = fixed_cols + [{"key": d, "label": d[5:], "type": "number"} for d in use_dates]
            for r in aoa[1:]:
                if all(_clean_s(c) == "" for c in r):
                    continue
                obj = {}
                for ci, fc in enumerate(fixed_cols):
                    val = r[ci] if ci < len(r) else ""
                    obj[fc["key"]] = to_float(val) if fc["type"] == "number" else _clean_s(val)
                for d in use_dates:
                    di = hdr.index(d) if d in hdr else -1
                    obj[d] = to_float(r[di] if 0 <= di < len(r) else 0)
                rows.append(obj)
        elif active_sheet == "Additional_Critical_Parts":
            columns = [
                {"key": "Part Number", "label": "Part Number", "type": "text", "required": True},
                {"key": "Part Description", "label": "Part Description", "type": "text", "required": True},
                {"key": "Supplier", "label": "Supplier", "type": "text"},
                {"key": "Current Stock", "label": "Current Stock", "type": "number"},
                {"key": "ETA / Supply Status & Remarks", "label": "ETA / Remarks", "type": "text"},
                {"key": "Status", "label": "Status", "type": "select", "options": ["Green", "Yellow", "Red", "Critical", "OK"]},
            ]
            start_idx = next((i for i, r in enumerate(aoa) if any("part number" in _clean_s(c).lower() for c in r)), 0)
            for r in aoa[start_idx + 1:]:
                if all(_clean_s(c) == "" for c in r):
                    continue
                rows.append({
                    "Part Number": _clean_s(r[0] if len(r) > 0 else ""),
                    "Part Description": _clean_s(r[1] if len(r) > 1 else ""),
                    "Supplier": _clean_s(r[2] if len(r) > 2 else ""),
                    "Current Stock": to_float(r[3] if len(r) > 3 else 0),
                    "ETA / Supply Status & Remarks": _clean_s(r[4] if len(r) > 4 else ""),
                    "Status": _clean_s(r[5] if len(r) > 5 else "") or "Yellow",
                })
        elif active_sheet == "Hyundai_Stock":
            columns = [
                {"key": "Project / Customer", "label": "Project / Customer", "type": "text", "required": True},
                {"key": "HMI / Hitro Stock", "label": "HMI / Hitro Stock", "type": "number"},
                {"key": "Transit Stock", "label": "Transit Stock", "type": "number"},
                {"key": "Daily Requirement", "label": "Daily Requirement", "type": "number"},
            ]
            start_idx = next((i for i, r in enumerate(aoa) if any("project" in _clean_s(c).lower() for c in r)), 0)
            for r in aoa[start_idx + 1:]:
                if all(_clean_s(c) == "" for c in r):
                    continue
                rows.append({
                    "Project / Customer": _clean_s(r[0] if len(r) > 0 else ""),
                    "HMI / Hitro Stock": to_float(r[1] if len(r) > 1 else 0),
                    "Transit Stock": to_float(r[2] if len(r) > 2 else 0),
                    "Daily Requirement": to_float(r[3] if len(r) > 3 else 0),
                })
        elif active_sheet == "Solean_Stock":
            columns = [
                {"key": "Supplier", "label": "Supplier", "type": "text", "required": True},
                {"key": "Part / Item", "label": "Part / Item", "type": "text", "required": True},
                {"key": "Stock at Solean", "label": "Stock at Solean", "type": "number"},
                {"key": "Monthly Receipt", "label": "Monthly Receipt", "type": "number"},
                {"key": "Remarks", "label": "Remarks", "type": "text"},
            ]
            start_idx = next((i for i, r in enumerate(aoa) if any("supplier" in _clean_s(c).lower() for c in r)), 0)
            for r in aoa[start_idx + 1:]:
                if all(_clean_s(c) == "" for c in r):
                    continue
                rows.append({
                    "Supplier": _clean_s(r[0] if len(r) > 0 else ""),
                    "Part / Item": _clean_s(r[1] if len(r) > 1 else ""),
                    "Stock at Solean": to_float(r[2] if len(r) > 2 else 0),
                    "Monthly Receipt": to_float(r[3] if len(r) > 3 else 0),
                    "Remarks": _clean_s(r[4] if len(r) > 4 else ""),
                })

    elif spec.id == "prod_plan":
        columns = [
            {"key": "date", "label": "Date", "type": "date", "required": True},
            {"key": "part", "label": "Part # (Master)", "type": "part_lookup", "required": True},
            {"key": "name", "label": "Product Name", "type": "text", "required": True},
            {"key": "mf", "label": "Mini Factory", "type": "select", "options": mfs, "required": True},
            {"key": "line", "label": "Line", "type": "text", "required": True},
            {"key": "shift_a", "label": "Shift A", "type": "number"},
            {"key": "shift_b", "label": "Shift B", "type": "number"},
            {"key": "shift_c", "label": "Shift C", "type": "number"},
            {"key": "plan_qty", "label": "Total", "type": "readonly"},
        ]
        merged = merge_production_plan_rows(bundle.singletons.get("prod_plan"), db_plan_rows)
        rows = [
            {
                "date": r["date"],
                "part": r["part"],
                "name": r["name"],
                "mf": r["mf"],
                "line": r["line"],
                "shift_a": r["shift_a"],
                "shift_b": r["shift_b"],
                "shift_c": r["shift_c"],
                "plan_qty": round(r["shift_a"] + r["shift_b"] + r["shift_c"], 2),
            }
            for r in merged
        ]

    elif spec.id == "mb51":
        columns = [
            {"key": "Posting Date", "label": "Posting Date", "type": "date", "required": True},
            {"key": "Material", "label": "Material (Master)", "type": "part_lookup", "required": True},
            {"key": "Material Description", "label": "Material Description", "type": "text"},
            {"key": "Movement type", "label": "MvT (101/102)", "type": "select", "options": ["101", "102"], "required": True},
            {"key": "Quantity in UnE", "label": "Quantity", "type": "number", "required": True},
        ]
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("mb51"))
        if len(aoa) >= 2:
            hdr = [_clean_s(h).lower() for h in (aoa[0] or [])]
            i_d = next((i for i, h in enumerate(hdr) if "date" in h), 0)
            i_p = next((i for i, h in enumerate(hdr) if "material" in h and "desc" not in h), 1)
            i_n = next((i for i, h in enumerate(hdr) if "desc" in h), 2)
            i_m = next((i for i, h in enumerate(hdr) if "movement" in h or h == "mvt"), 3)
            i_q = next((i for i, h in enumerate(hdr) if "qty" in h or "quantity" in h), 4)
            for r in aoa[1:]:
                mat = re.sub(r"\.0$", "", _clean_s(r[i_p] if i_p < len(r) else ""))
                if not mat:
                    continue
                rows.append({
                    "Posting Date": _normalize_date_iso(r[i_d] if i_d < len(r) else ""),
                    "Material": mat,
                    "Material Description": _clean_s(r[i_n] if i_n < len(r) else ""),
                    "Movement type": str(int(round(to_float(r[i_m] if i_m < len(r) else 101)))),
                    "Quantity in UnE": to_float(r[i_q] if i_q < len(r) else 0),
                })

    elif spec.id == "mb52":
        columns = [
            {"key": "Material", "label": "Material", "type": "part_lookup", "required": True},
            {"key": "Unrestricted", "label": "Unrestricted Stock", "type": "number", "required": True},
            {"key": "In Quality Insp.", "label": "In Quality Insp.", "type": "number"},
            {"key": "Blocked", "label": "Blocked Stock", "type": "number"},
        ]
        _, _, aoa = _get_wb_sheet(bundle.singletons.get("mb52"))
        for r in aoa[1:]:
            mat = re.sub(r"\.0$", "", _clean_s(r[0] if len(r) > 0 else ""))
            if not mat:
                continue
            rows.append({
                "Material": mat,
                "Unrestricted": to_float(r[1] if len(r) > 1 else 0),
                "In Quality Insp.": to_float(r[2] if len(r) > 2 else 0),
                "Blocked": to_float(r[3] if len(r) > 3 else 0),
            })

    elif spec.id in ("bio_direct", "bio_contract"):
        src = "CONTRACT" if spec.id == "bio_contract" else "DIRECT"
        recs = list(biometric_rows or [])
        included_count = sum(1 for r in recs if int(r.get("is_blue_collar", 0)) == 1)
        excluded_count = len(recs) - included_count
        lm_map = list(line_manager_map or [])
        disc_lms = list(discovered_line_managers or [])
        unmapped_lms = [x["line_manager_name"] for x in disc_lms if not x.get("mapped_mf")]
        extra_meta = {
            "source_type": src,
            "includedCount": included_count,
            "excludedCount": excluded_count,
            "uploadOnly": True,
            "line_manager_map": lm_map,
            "discovered_line_managers": disc_lms,
            "unmapped_line_managers": unmapped_lms,
        }
        if src == "CONTRACT":
            columns = [
                {"key": "Date", "label": "Date", "type": "text"},
                {"key": "Emp No", "label": "EmpNo", "type": "text"},
                {"key": "Name", "label": "Name", "type": "text"},
                {"key": "Contractor", "label": "Contractor", "type": "text"},
                {"key": "CostCentre", "label": "CostCentre", "type": "text"},
                {"key": "MF", "label": "Mapped MF", "type": "text"},
                {"key": "Skill", "label": "Skill Type", "type": "text"},
                {"key": "Shift", "label": "Shift Code", "type": "text"},
                {"key": "IN", "label": "IN", "type": "text"},
                {"key": "OUT", "label": "OUT", "type": "text"},
                {"key": "Net Hrs", "label": "Net Hrs", "type": "text"},
                {"key": "LWD", "label": "Last Working Date", "type": "text"},
                {"key": "Status", "label": "Status", "type": "text"},
                {"key": "Eq", "label": "Shift Eq", "type": "number"},
                {"key": "Filter", "label": "Blue-Collar", "type": "text"},
            ]
            rows = [
                {
                    "Date": r.get("attendance_date", ""),
                    "Emp No": r.get("emp_no", ""),
                    "Name": r.get("name", ""),
                    "Contractor": r.get("contractor_name") or "--",
                    "CostCentre": r.get("cost_centre") or "--",
                    "MF": r.get("mapped_mf") or "Unmapped",
                    "Skill": r.get("skill_type") or "--",
                    "Shift": f"{r.get('shift_code') or '--'}{' (12h)' if r.get('is_12h_shift') else ''}",
                    "IN": r.get("in_time") or "--",
                    "OUT": r.get("out_time") or "--",
                    "Net Hrs": format_minutes_as_hhmm(r.get("net_mins")) or "--",
                    "LWD": r.get("last_working_day") or "--",
                    "Status": r.get("attendance_status", ""),
                    "Eq": r.get("shift_equivalent", 0),
                    "Filter": "Included" if int(r.get("is_blue_collar", 0)) == 1 else f"Excluded ({r.get('exclusion_reason') or 'Filter'})",
                }
                for r in recs
            ]
        else:
            columns = [
                {"key": "Date", "label": "Date", "type": "text"},
                {"key": "Emp No", "label": "Emp No", "type": "text"},
                {"key": "Name", "label": "Employee Name", "type": "text"},
                {"key": "LineManager", "label": "Line Manager", "type": "text"},
                {"key": "MF", "label": "Mapped MF", "type": "text"},
                {"key": "Category", "label": "Category", "type": "text"},
                {"key": "Designation", "label": "Designation", "type": "text"},
                {"key": "Shift", "label": "Shift Code", "type": "text"},
                {"key": "IN", "label": "IN", "type": "text"},
                {"key": "OUT", "label": "OUT", "type": "text"},
                {"key": "Net Hrs", "label": "Net Hrs", "type": "text"},
                {"key": "Status", "label": "Status", "type": "text"},
                {"key": "Eq", "label": "Shift Eq", "type": "number"},
                {"key": "Filter", "label": "Blue-Collar", "type": "text"},
            ]
            rows = [
                {
                    "Date": r.get("attendance_date", ""),
                    "Emp No": r.get("emp_no", ""),
                    "Name": r.get("name", ""),
                    "LineManager": r.get("line_manager") or "--",
                    "MF": r.get("mapped_mf") or "Unmapped",
                    "Category": r.get("category", ""),
                    "Designation": r.get("designation", ""),
                    "Shift": f"{r.get('shift_code') or '--'}{' (12h)' if r.get('is_12h_shift') else ''}",
                    "IN": r.get("in_time") or "--",
                    "OUT": r.get("out_time") or "--",
                    "Net Hrs": format_minutes_as_hhmm(r.get("net_mins")) or "--",
                    "Status": r.get("attendance_status", ""),
                    "Eq": r.get("shift_equivalent", 0),
                    "Filter": "Included" if int(r.get("is_blue_collar", 0)) == 1 else f"Excluded ({r.get('exclusion_reason') or 'Filter'})",
                }
                for r in recs
            ]

    elif spec.id in ("rm_master", "bom_master", "open_po_git", "mp_routing", "line_policy", "emp_tenure"):
        wb_v43 = bundle.singletons.get(spec.slot)
        if wb_v43:
            sheet_names, active_sheet, aoa = _get_wb_sheet(wb_v43, requested_sheet)
            if aoa:
                hdr_idx = 0
                max_filled = -1
                for i_scan in range(min(10, len(aoa))):
                    filled = sum(1 for c in (aoa[i_scan] or []) if _clean_s(c) != "")
                    if filled > max_filled:
                        max_filled = filled
                        hdr_idx = i_scan
                raw_hdr = aoa[hdr_idx] or []
                seen_hdr: Dict[str, int] = {}
                col_keys: List[str] = []
                for c_idx in range(len(raw_hdr)):
                    base = _clean_s(raw_hdr[c_idx])
                    if not base:
                        has_val = any(
                            c_idx < len(rw) and _clean_s(rw[c_idx]) != ""
                            for rw in aoa[hdr_idx + 1: min(len(aoa), hdr_idx + 50)]
                        )
                        if not has_val:
                            col_keys.append("")
                            continue
                    lbl = base or f"Col_{c_idx + 1}"
                    cnt = seen_hdr.get(lbl, 0)
                    seen_hdr[lbl] = cnt + 1
                    col_keys.append(lbl if cnt == 0 else f"{lbl}_{cnt}")
                valid_indices = [i for i, k in enumerate(col_keys) if k]

                def _is_date_col(k: str) -> bool:
                    return bool(re.search(r"\b(date|doj|eta|lwd)\b", re.sub(r"[_-]+", " ", k), re.I))

                def _is_num_col(ci: int, k: str) -> bool:
                    if _is_date_col(k) or re.search(r"\b(part|emp|po|code|pin|awb|inv)\b", re.sub(r"[_-]+", " ", k), re.I):
                        return False
                    sample = [
                        rw[ci] for rw in aoa[hdr_idx + 1: min(len(aoa), hdr_idx + 25)]
                        if ci < len(rw) and rw[ci] not in ("", None)
                    ]
                    if not sample:
                        return False
                    num_cnt = sum(1 for v in sample if isinstance(v, (int, float)) and not isinstance(v, bool))
                    return (num_cnt / len(sample)) >= 0.7

                columns = [
                    {
                        "key": col_keys[ci],
                        "label": col_keys[ci],
                        "type": "date" if _is_date_col(col_keys[ci]) else ("number" if _is_num_col(ci, col_keys[ci]) else "text"),
                    }
                    for ci in valid_indices
                ]
                for rw in aoa[hdr_idx + 1:]:
                    if not rw or not any(ci < len(rw) and _clean_s(rw[ci]) != "" for ci in valid_indices):
                        continue
                    obj = {}
                    for ci in valid_indices:
                        k = col_keys[ci]
                        raw_v = rw[ci] if ci < len(rw) else ""
                        if _is_date_col(k) and raw_v not in ("", None):
                            obj[k] = _normalize_date_iso(raw_v) or _clean_s(raw_v)
                        elif isinstance(raw_v, (int, float)) and not isinstance(raw_v, bool):
                            obj[k] = round(float(raw_v), 4)
                        else:
                            obj[k] = _clean_s(raw_v)
                    rows.append(obj)
        extra_meta = {"uploadOnly": True, "readOnlyMaster": True}

    elif spec.is_folder and spec.mf_scope:
        wb_att, fname = _find_unit_attendance_in_bundle(bundle, spec.mf_scope, safe_ym)
        extra_meta["fileName"] = fname
        date_cols = []
        if wb_att:
            _, _, aoa = _get_wb_sheet(wb_att)
            hdr = [_normalize_date_iso(h) or _clean_s(h) for h in (aoa[0] if aoa else [])]
            date_cols = [h for h in hdr if re.match(r"^\d{4}-\d{2}-\d{2}$", h)]
            for idx_r, r in enumerate(aoa[1:], start=1):
                emp_no = _clean_s(r[1] if len(r) > 1 else "")
                emp_name = _clean_s(r[2] if len(r) > 2 else "")
                if not emp_no and not emp_name:
                    continue
                obj = {
                    "S.No": int(round(to_float(r[0] if len(r) > 0 else idx_r))) or idx_r,
                    "Emp. No.": emp_no,
                    "Employee Name": emp_name,
                    "Category": _clean_s(r[3] if len(r) > 3 else "") or "On-Roll",
                }
                for d in date_cols:
                    ci = hdr.index(d) if d in hdr else -1
                    obj[d] = _clean_s(r[ci] if 0 <= ci < len(r) else "")
                rows.append(obj)
        if not date_cols:
            date_cols = _all_days_in_month(safe_ym)[:7]
        extra_meta["dateCols"] = date_cols
        columns = [
            {"key": "S.No", "label": "S.No", "type": "number"},
            {"key": "Emp. No.", "label": "Emp. No.", "type": "text", "required": True},
            {"key": "Employee Name", "label": "Employee Name", "type": "text", "required": True},
            {"key": "Category", "label": "Category", "type": "select", "options": ["On-Roll", "Contract", "Trainee", "Apprentice"]},
            *[
                {
                    "key": d,
                    "label": d[5:],
                    "type": "select",
                    "options": ["", "1", "2", "3", "A", "WO", "L", "HD", "CO"],
                }
                for d in date_cols
            ],
        ]

    return {
        "period_ym": safe_ym,
        "id": spec.id,
        "code": spec.code,
        "title": spec.title,
        "fileName": spec.file_name,
        "category": spec.category,
        "frequencyLabel": spec.frequency_label,
        "editableMonthlyNote": bool(spec.editable_monthly_note),
        "uploadOnly": bool(spec.upload_only),
        "canEdit": not bool(spec.upload_only),
        "columns": columns,
        "rows": rows,
        "sheetNames": sheet_names,
        "activeSheet": active_sheet,
        "masterParts": master_parts,
        "extraMeta": extra_meta,
    }


def build_dataset_xlsx_bytes(
    bundle: WorkbookBundle,
    period_ym: str,
    dataset_id: str,
    input_rows: Sequence[Dict[str, Any]],
    *,
    sheet: Optional[str] = None,
    date_cols: Optional[Sequence[str]] = None,
) -> Tuple[bytes, str, int]:
    """Serialize edited Data Hub rows into an .xlsx workbook bytes buffer (no local disk)."""
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        raise ValueError(f"Unknown dataset id: {dataset_id}")
    if spec.upload_only:
        raise ValueError(f"{spec.title} is updated via Excel upload (.xls / .xlsx) only.")
    rows = list(input_rows or [])

    if spec.id == "master":
        aoa: List[List[Any]] = [["Part #", "Description", "Line", "Minifactory"]]
        saved = 0
        for r in rows:
            part = re.sub(r"\.0$", "", _clean_s(r.get("Part #")))
            if not part:
                continue
            aoa.append([part, _clean_s(r.get("Description")), _clean_s(r.get("Line")), _clean_s(r.get("Minifactory")) or "MF1"])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Master", aoa)]), spec.file_name, saved

    if spec.id == "calendar":
        aoa = [["Date", "Is_Working", "Week no"]]
        saved = 0
        for r in rows:
            d = _normalize_date_iso(r.get("Date"))
            if not re.match(r"^\d{4}-\d{2}-\d{2}$", d):
                continue
            aoa.append([d, 1 if to_float(r.get("Is_Working", 1)) > 0 else 0, _clean_s(r.get("Week no")) or "WK01"])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Calendar", aoa)]), spec.file_name, saved

    if spec.id == "demand":
        plan_label = f"{_format_month_col_label(safe_ym)[:3]} Production plan"
        aoa = [["Part #", "Products", "Mini Factory", plan_label, "Target 100%"]]
        saved = 0
        for r in rows:
            part = re.sub(r"\.0$", "", _clean_s(r.get("Part #")))
            if not part:
                continue
            plan_key = next((k for k in r.keys() if "plan" in k.lower()), plan_label)
            aoa.append([part, _clean_s(r.get("Products")), _clean_s(r.get("Mini Factory")), to_float(r.get(plan_key)), to_float(r.get("Target 100%"))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Demand", aoa)]), spec.file_name, saved

    if spec.id == "price":
        aoa = [["Part #", "Product name", "Sales price / Unit"]]
        saved = 0
        for r in rows:
            part = re.sub(r"\.0$", "", _clean_s(r.get("Part #")))
            if not part:
                continue
            aoa.append([part, _clean_s(r.get("Product name")), to_float(r.get("Sales price / Unit"))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Price", aoa)]), spec.file_name, saved

    if spec.id == "exchange":
        aoa = [["Currency", "Rate_INR"]]
        saved = 0
        for r in rows:
            cur = _clean_s(r.get("Currency")).upper()
            if not cur:
                continue
            aoa.append([cur, to_float(r.get("Rate_INR"))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Exchange_Rate", aoa)]), spec.file_name, saved

    if spec.id == "crm":
        existing_wb = bundle.singletons.get("crm") or {"SheetNames": [], "Sheets": {}}
        sheets_dict = {k: list(v) for k, v in (existing_wb.get("Sheets") or {}).items()}
        sheet_order = list(existing_wb.get("SheetNames") or [])
        target_sheet = _clean_s(sheet) or (sheet_order[0] if sheet_order else "CWA Assembly Line 1")
        wk_cols = [k for k in (rows[0].keys() if rows else []) if re.match(r"^wk\s*\d+", k, re.I)] or [
            "WK01", "WK02", "WK03", "WK04", "WK05"
        ]
        aoa = [["Part no.", "Description", "Prodn/ shift", *wk_cols]]
        saved = 0
        for r in rows:
            r_type = _clean_s(r.get("Prodn/ shift")) or "Plan"
            aoa.append([
                re.sub(r"\.0$", "", _clean_s(r.get("Part no."))),
                _clean_s(r.get("Description")),
                r_type,
                *[to_float(r.get(wk)) for wk in wk_cols],
            ])
            saved += 1
        sheets_dict[target_sheet] = aoa
        if target_sheet not in sheet_order:
            sheet_order.append(target_sheet)
        out_sheets = [(sn, sheets_dict[sn]) for sn in sheet_order if sn in sheets_dict]
        return write_sheets_of_aoa_to_xlsx_bytes(out_sheets), spec.file_name, saved

    if spec.id == "manpower_req":
        prev_lbl = _format_month_col_label(_prev_month_ym(safe_ym))
        cur_lbl = _format_month_col_label(safe_ym)
        keys = [k for k in (rows[0].keys() if rows else []) if k != "Mini Factory"] or [prev_lbl, cur_lbl]
        col_a = keys[0] if len(keys) > 0 else prev_lbl
        col_b = keys[1] if len(keys) > 1 else cur_lbl
        aoa = [
            [f"MANPOWER REQUIREMENT PLAN — {safe_ym[:4]}", "", ""],
            ["Mini Factory", col_a, col_b],
        ]
        saved = 0
        for r in rows:
            unit = _clean_s(r.get("Mini Factory"))
            if not unit:
                continue
            aoa.append([unit, to_float(r.get(col_a)), to_float(r.get(col_b))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Requirement", aoa)]), spec.file_name, saved

    if spec.id == "rmpm":
        existing_wb = bundle.singletons.get("rmpm") or {"SheetNames": [], "Sheets": {}}
        sheets_dict = {k: list(v) for k, v in (existing_wb.get("Sheets") or {}).items()}
        sheet_order = list(existing_wb.get("SheetNames") or [])
        target_sheet = _clean_s(sheet) or "Daily_Plan"
        aoa = []
        saved = 0
        if target_sheet == "Daily_Plan":
            fixed_keys = [
                "Sr. No", "Part Number", "Part Description", "Supplier", "Project",
                "Month Commitment", "Plant Stock", "Stock / Sub-Note", "Remark", "Reason",
                "Action Plan", "Responsible / Support",
            ]
            date_keys = [k for k in (rows[0].keys() if rows else []) if re.match(r"^\d{4}-\d{2}-\d{2}$", k)] or _all_days_in_month(safe_ym)[:10]
            aoa.append([*fixed_keys, *date_keys])
            for idx, r in enumerate(rows, start=1):
                if not _clean_s(r.get("Part Number")) and not _clean_s(r.get("Part Description")):
                    continue
                aoa.append([
                    int(round(to_float(r.get("Sr. No", idx)))) or idx,
                    _clean_s(r.get("Part Number")),
                    _clean_s(r.get("Part Description")),
                    _clean_s(r.get("Supplier")),
                    _clean_s(r.get("Project")),
                    to_float(r.get("Month Commitment")),
                    to_float(r.get("Plant Stock")),
                    _clean_s(r.get("Stock / Sub-Note")),
                    _clean_s(r.get("Remark")),
                    _clean_s(r.get("Reason")),
                    _clean_s(r.get("Action Plan")),
                    _clean_s(r.get("Responsible / Support")),
                    *[to_float(r.get(d)) for d in date_keys],
                ])
                saved += 1
        elif target_sheet == "Additional_Critical_Parts":
            aoa.append(["OTHER CRITICAL RMPM PARTS MONITORING", "", "", "", "", ""])
            aoa.append([f"Updated {_format_month_col_label(safe_ym)}", "", "", "", "", ""])
            aoa.append(["Part Number", "Part Description", "Supplier", "Current Stock", "ETA / Supply Status & Remarks", "Status"])
            for r in rows:
                if not _clean_s(r.get("Part Number")) and not _clean_s(r.get("Part Description")):
                    continue
                aoa.append([
                    _clean_s(r.get("Part Number")),
                    _clean_s(r.get("Part Description")),
                    _clean_s(r.get("Supplier")),
                    to_float(r.get("Current Stock")),
                    _clean_s(r.get("ETA / Supply Status & Remarks")),
                    _clean_s(r.get("Status")) or "Yellow",
                ])
                saved += 1
        elif target_sheet == "Hyundai_Stock":
            aoa.append(["HYUNDAI STOCK COVERAGE MONITORING", "", "", ""])
            aoa.append(["Threshold: <6.5d Red | 6.5-8.0d Yellow | >8.0d Green", "", "", ""])
            aoa.append(["Project / Customer", "HMI / Hitro Stock", "Transit Stock", "Daily Requirement"])
            for r in rows:
                if not _clean_s(r.get("Project / Customer")):
                    continue
                aoa.append([
                    _clean_s(r.get("Project / Customer")),
                    to_float(r.get("HMI / Hitro Stock")),
                    to_float(r.get("Transit Stock")),
                    to_float(r.get("Daily Requirement")),
                ])
                saved += 1
        elif target_sheet == "Solean_Stock":
            aoa.append(["SOLEAN WAREHOUSE STOCK MONITORING", "", "", "", ""])
            aoa.append([_format_month_col_label(safe_ym), "", "", "", ""])
            aoa.append(["Supplier", "Part / Item", "Stock at Solean", "Monthly Receipt", "Remarks"])
            for r in rows:
                if not _clean_s(r.get("Supplier")) and not _clean_s(r.get("Part / Item")):
                    continue
                aoa.append([
                    _clean_s(r.get("Supplier")),
                    _clean_s(r.get("Part / Item")),
                    to_float(r.get("Stock at Solean")),
                    to_float(r.get("Monthly Receipt")),
                    _clean_s(r.get("Remarks")),
                ])
                saved += 1
        sheets_dict[target_sheet] = aoa
        if target_sheet not in sheet_order:
            sheet_order.append(target_sheet)
        out_sheets = [(sn, sheets_dict[sn]) for sn in sheet_order if sn in sheets_dict]
        return write_sheets_of_aoa_to_xlsx_bytes(out_sheets), spec.file_name, saved

    if spec.id == "mb51":
        aoa = [["Posting Date", "Material", "Material Description", "Movement type", "Quantity in UnE"]]
        saved = 0
        for r in rows:
            mat = re.sub(r"\.0$", "", _clean_s(r.get("Material")))
            dt = _normalize_date_iso(r.get("Posting Date"))
            if not mat or not re.match(r"^\d{4}-\d{2}-\d{2}$", dt):
                continue
            mvt = 102 if int(round(to_float(r.get("Movement type", 101)))) == 102 else 101
            aoa.append([dt, mat, _clean_s(r.get("Material Description")), mvt, abs(to_float(r.get("Quantity in UnE")))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("MB51", aoa)]), spec.file_name, saved

    if spec.id == "mb52":
        aoa = [["Material", "Unrestricted", "In Quality Insp.", "Blocked"]]
        saved = 0
        for r in rows:
            mat = re.sub(r"\.0$", "", _clean_s(r.get("Material")))
            if not mat:
                continue
            aoa.append([mat, to_float(r.get("Unrestricted")), to_float(r.get("In Quality Insp.")), to_float(r.get("Blocked"))])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("MB52", aoa)]), spec.file_name, saved

    if spec.is_folder and spec.mf_scope:
        _, fname = _find_unit_attendance_in_bundle(bundle, spec.mf_scope, safe_ym)
        use_dates = [d for d in (date_cols or []) if re.match(r"^\d{4}-\d{2}-\d{2}$", str(d))]
        if not use_dates:
            use_dates = [k for k in (rows[0].keys() if rows else []) if re.match(r"^\d{4}-\d{2}-\d{2}$", k)]
        if not use_dates:
            use_dates = _all_days_in_month(safe_ym)[:7]
        aoa = [["S.No", "Emp. No.", "Employee Name", "Category", *use_dates]]
        saved = 0
        for idx, r in enumerate(rows, start=1):
            emp_no = _clean_s(r.get("Emp. No."))
            emp_name = _clean_s(r.get("Employee Name"))
            if not emp_no and not emp_name:
                continue
            aoa.append([
                int(round(to_float(r.get("S.No", idx)))) or idx,
                emp_no,
                emp_name,
                _clean_s(r.get("Category")) or "On-Roll",
                *[_clean_s(r.get(d)) for d in use_dates],
            ])
            saved += 1
        return write_sheets_of_aoa_to_xlsx_bytes([("Attendance", aoa)]), fname, saved

    raise ValueError(f"Unsupported dataset: {dataset_id}")


def build_template_xlsx_bytes(
    bundle: WorkbookBundle,
    period_ym: str,
    dataset_id: str,
) -> Tuple[str, bytes]:
    safe_ym = normalize_period_ym(period_ym)
    spec = get_dataset_spec(dataset_id)
    if not spec:
        raise ValueError(f"Unknown dataset id: {dataset_id}")

    master_parts = get_master_parts_from_bundle(bundle)
    sample_part = master_parts[0] if master_parts else {
        "part": "70010451", "description": "Sample Product", "line": "Line 1", "mf": "MF1"
    }
    sample_days = _all_days_in_month(safe_ym)[:5]
    if spec.is_folder and spec.mf_scope:
        file_name = f"{spec.mf_scope}_Attendance_{_format_month_compact(safe_ym)}_Template.xlsx"
    else:
        stem = spec.file_name.rsplit(".", 1)[0]
        file_name = f"{stem}_Template.xlsx"

    sheets: List[Tuple[str, List[List[Any]]]] = []

    if spec.id == "master":
        sheets.append(("Master", [
            ["Part #", "Description", "Line", "Minifactory"],
            [sample_part["part"], sample_part["description"], sample_part["line"], sample_part["mf"]],
        ]))
    elif spec.id == "calendar":
        from datetime import date as dt_date
        aoa: List[List[Any]] = [["Date", "Is_Working", "Week no"]]
        for idx, d in enumerate(_all_days_in_month(safe_ym)):
            y, m, day = (int(x) for x in d.split("-"))
            is_sun = dt_date(y, m, day).weekday() == 6
            aoa.append([d, 0 if is_sun else 1, f"WK0{min(5, idx // 7 + 1)}"])
        sheets.append(("Calendar", aoa))
    elif spec.id == "crm":
        line_name = (sample_part["line"] or "CWA Assembly Line 1")[:31]
        sheets.append((line_name, [
            ["Part no.", "Description", "Prodn/ shift", "WK01", "WK02", "WK03", "WK04", "WK05"],
            [sample_part["part"], sample_part["description"], "Plan", 2500, 3000, 3000, 2500, 1500],
            ["", "", "Act", 0, 0, 0, 0, 0],
        ]))
    elif spec.id == "demand":
        m_idx = max(0, min(11, int(safe_ym[5:7]) - 1))
        aoa = [["Mini Factory", "Part #", "Products", "Customer", "Month_M0_Plan", "Month_M1_Plan", "Month_M2_Plan", "Target 100%"]]
        for p in (master_parts or [sample_part]):
            aoa.append([p["mf"], p["part"], p["description"], "", 0, 0, 0, 0])
        sheets.append(("Demand", aoa))
        sheets.append(("Horizon_Config", [
            ["Horizon", "Month_Label", "Working_Days", "Shifts_Per_Day"],
            ["M0", MONTH_NAMES[m_idx], 27, 3],
            ["M1", MONTH_NAMES[(m_idx + 1) % 12], 25, 3],
            ["M2", MONTH_NAMES[(m_idx + 2) % 12], 24, 3],
        ]))
        sheets.append(("Instructions", [
            ["Field / Sheet", "Purpose"],
            ["Sheet 1: Demand", "SINGLE SOURCE OF TRUTH for all 3-month demand (Production Prorata, Inventory BOM Explosion, Manpower Calc & OT ARF)."],
            ["Mini Factory", "Exact unit name: MF1, MF2, MF3, or Machining."],
            ["Part #", "Exact FG Part Number (MF1/MF2/MF3) or Casting/Machining Part Number (Machining)."],
            ["Month_M0_Plan", "Current Month Plan Quantity (Nos)."],
            ["Month_M1_Plan", "Next Month (M+1) Plan Quantity (Nos)."],
            ["Month_M2_Plan", "Month +2 (M+2) Plan Quantity (Nos)."],
            ["Sheet 2: Horizon_Config", "Defines the 3 rolling month labels and working days (M0 auto-syncs with Calendar.xlsx when present)."],
        ]))
    elif spec.id == "price":
        aoa = [["Part #", "Product name", "Sales price / Unit"]]
        for p in (master_parts or [sample_part]):
            aoa.append([p["part"], p["description"], 0])
        sheets.append(("Price", aoa))
    elif spec.id == "exchange":
        sheets.append(("Exchange_Rate", [["Currency", "Rate_INR"], ["EUR", 91.5], ["USD", 84.2]]))
    elif spec.id == "rmpm":
        sheets.append(("Daily_Plan", [
            ["Sr. No", "Part Number", "Part Description", "Supplier", "Project", "Month Commitment",
             "Plant Stock", "Stock / Sub-Note", "Remark", "Reason", "Action Plan", "Responsible / Support", *sample_days],
            [1, "9100401", "Sample Critical Child Part", "Supplier Name", "Project", 10000, 1200,
             "Includes Q-Insp", "Critical", "", "", "", *[400 for _ in sample_days]],
        ]))
        sheets.append(("Additional_Critical_Parts", [
            ["OTHER CRITICAL RMPM PARTS MONITORING", "", "", "", "", ""],
            [f"Updated {_format_month_col_label(safe_ym)}", "", "", "", "", ""],
            ["Part Number", "Part Description", "Supplier", "Current Stock", "ETA / Supply Status & Remarks", "Status"],
        ]))
        sheets.append(("Hyundai_Stock", [
            ["HYUNDAI STOCK COVERAGE MONITORING", "", "", ""],
            ["Threshold: <6.5d Red | 6.5-8.0d Yellow | >8.0d Green", "", "", ""],
            ["Project / Customer", "HMI / Hitro Stock", "Transit Stock", "Daily Requirement"],
        ]))
        sheets.append(("Solean_Stock", [
            ["SOLEAN WAREHOUSE STOCK MONITORING", "", "", "", ""],
            [_format_month_col_label(safe_ym), "", "", "", ""],
            ["Supplier", "Part / Item", "Stock at Solean", "Monthly Receipt", "Remarks"],
        ]))
    elif spec.id == "manpower_req":
        sheets.append(("Requirement", [
            [f"MANPOWER REQUIREMENT PLAN — {safe_ym[:4]}", "", ""],
            ["Mini Factory", _format_month_col_label(_prev_month_ym(safe_ym)), _format_month_col_label(safe_ym)],
            ["MF1", 0, 0], ["MF2", 0, 0], ["MF3", 0, 0], ["Machining", 0, 0],
        ]))
    elif spec.id == "prod_plan":
        groups: Dict[str, List[Dict[str, str]]] = {"MF1": [], "MF2": [], "MF3": [], "Machining": []}
        for p in (master_parts or [sample_part]):
            k = p["mf"] if p["mf"] in groups else "MF1"
            groups[k].append(p)
        for mf in ("MF1", "MF2", "MF3", "Machining"):
            aoa = [["Date", "Mini Factory", "Line", "Product Number", "Product Name", "A", "B", "C", "Total"]]
            for p in groups[mf]:
                aoa.append([sample_days[0], mf, p["line"], p["part"], p["description"], 0, 0, 0, 0])
            sheets.append((mf, aoa))
    elif spec.id == "mb51":
        sheets.append(("MB51", [
            ["Posting Date", "Material", "Material Description", "Movement type", "Quantity in UnE"],
            [sample_days[0], sample_part["part"], sample_part["description"], 101, 100],
        ]))
    elif spec.id == "mb52":
        sheets.append(("MB52", [
            ["Material", "Unrestricted", "In Quality Insp.", "Blocked"],
            [sample_part["part"], 500, 50, 0],
        ]))
    elif spec.id == "bio_contract":
        file_name = "DailyAttendanceForCLMS_Template.xlsx"
        sample_date = f"01-{safe_ym[5:7]}-{safe_ym[:4]}"
        clms_headers = [
            "SrNo", "EmpNo", "Name", "Joined On", "Last Working Date", "Location Code", "Location Description",
            "Contractor Code", "Contractor_Name", "Contract Type", "Contract Ref No", "Skill Type", "Skill Level",
            "Nature of Work", "Core/Non Core /Allied", "MFG Operation", "Division", "Work Station", "CostCentre",
            "Designation", "Attendance Date", "Shift Code", "Shift Name", "IN", "OUT", "Break Hrs", "Net Hrs",
            "Late In", "Early Out", "Overtime", "Comp Off", "Short Hrs", "Punch Source", "Remark",
        ]
        sample_row = [
            1, "C9001", "Sample Contract Worker", sample_date, "", "36", "TAKWE (P6)",
            "V101", "Apex Manpower Services", "Annual", "CLMS-2026-01", "Skilled", "L2",
            "Assembly", "Core", "Assembly Line", "Mechatronics", "Station 1", "MF2",
            "Operator", sample_date, "A1", "(07.30 AM to 07.30 PM)", "07:20", "19:30", "00:00", "12:10",
            "0:00", "0:00", "0:00", "", "0:00", "Biometric", "Present",
        ]
        sheets.append(("CLMS", [
            ["Daily Attendance Report - CLMS (Contract)"],
            [f"Period: {safe_ym} (First 2 rows are ignored during import)"],
            clms_headers,
            sample_row,
        ]))
    elif spec.id == "bio_direct":
        file_name = "DailyAttendance_Template.xlsx"
        sample_date = f"01-{safe_ym[5:7]}-{safe_ym[:4]}"
        bio_headers = [
            "SrNo", "EmpNo", "Name", "Attendance Date", "Joined On", "Last Working Day",
            "Category", "Location", "CostCode", "CostCentre", "BusinessArea", "Grade",
            "Designation", "Line Manager", "Department", "Sub Category Code",
            "Daily Report", "Monthly Report", "Linewise Report", "Userdefined 10",
            "Nature of Work", "Shift Code", "Shift Name", "IN", "OUT", "Meal In", "Meal Out",
            "Break Hrs", "Net Hrs", "Late In", "Early Out", "Meal Late In", "Meal Early Out",
            "OverTime", "Comp Off", "LV Day", "ODDAY", "Is Punch Regularized", "Short Hrs", "Remark",
        ]
        sample_row = [
            1, "9252", "Sample Operator", sample_date, sample_date, "",
            "Direct", "36-TAKWE (P6)", "029", "MF2", "Mechatronics", "TOE Trainee Operating Engineer",
            "Trainee Operating Engineer II", "6107-Ramesh Savant", "Production", "MECHATRONICS",
            "Trainee", "Trainee", "New Join", "Mechatronics",
            "", "A1", "(07.30 AM to 07.30 PM)", "07:20", "19:30", "", "",
            "00:00", "12:10", "0:00", "0:00", "", "",
            "", "", "", "", "", "0:00", "",
        ]
        sheets.append(("DailyAttendance", [bio_headers, sample_row]))
    elif spec.id == "rm_master":
        file_name = "RM_Part_Master_Template.xlsx"
        sheets.append(("RM_Part_Master", [
            ["RM_Part", "Description", "Supplier", "Mini_Factory", "Line", "Local_Import", "Country_Area", "Mode", "Planner", "MRP_Controller", "ABC_Class", "Coverage_Profile", "Unit_Price", "Monthly_Capacity", "MOQ_Lot_Size", "Safety_Days", "C_Class_Buffer", "Alternate_PN", "Inter_Company", "BS4_Flag", "Last_Remarks"],
            ["9100401", "Sample Housing Casting", "Apex Foundry", "MF1", "Line 1", "Local", "India", "Road", "R. Sharma", "M01", "A", "Z01", 125.5, 25000, 1000, 5, "No", "", "No", "No", ""],
        ]))
    elif spec.id == "bom_master":
        file_name = "BOM_Master_Template.xlsx"
        sheets.append(("BOM_Master", [
            ["FG_Part", "Customer", "Model", "RM_Part", "RM_Description", "Qty_Per_Assy"],
            [sample_part["part"], "OEM Customer", sample_part["description"], "9100401", "Sample Housing Casting", 1],
        ]))
    elif spec.id == "open_po_git":
        file_name = "Open_PO_GIT_Template.xlsx"
        sheets.append(("Open_PO_GIT", [
            ["RM_Part", "Supplier", "PO_Number", "Qty_In_Transit", "ETA_Date", "Mode", "Invoice_AWB", "Remarks"],
            ["9100401", "Apex Foundry", "PO4500012345", 2000, f"{safe_ym}-20", "Road", "INV-2026-001", ""],
        ]))
    elif spec.id == "mp_routing":
        file_name = "Manpower_Routing_Master_Template.xlsx"
        sheets.append(("Part_Routing_Master", [
            ["MF", "Part_Number", "Child_Machining_Part", "Description", "Category", "Customer", "Line_1", "Line_1_CT", "Line_2", "Line_2_CT", "Line_3", "Line_3_CT", "Total_FST_min", "OEE_M0_Pct", "OEE_M1_Pct", "OEE_M2_Pct", "Stage_Details", "FW_FST_min", "Alias_Note", "Active_Flag"],
            [sample_part["mf"], sample_part["part"], "", sample_part["description"], "EGR / Module", "OEM", sample_part["line"], 0.85, "", 0, "", 0, 8, 84.6, 84.6, 84.6, "PEGR:1.00x7 | 2nd FW:1.00x1", 1, "", "Yes"],
        ]))
    elif spec.id == "line_policy":
        file_name = "Line_Capacity_Policy_Template.xlsx"
        sheets.append(("Lines", [
            ["MF", "Line_Name", "Line_Loss_Factor", "Net_Machine_Hrs_Per_Shift", "Shifts_Per_Day", "Female_Eligible_Ops"],
            [sample_part["mf"], sample_part["line"], 1.18, 7.4, 3, 2],
        ]))
        sheets.append(("MF_Policy", [
            ["MF", "Team_Leaders_Per_Day", "Absenteeism_Pct", "Operator_Hrs_Per_Shift", "IE_Support_M0", "IE_Support_M1", "IE_Support_M2", "QA_Support_HC", "Skill_A_Target_Pct", "Skill_B_Target_Pct", "Skill_C_Target_Pct", "OT_Perm_Ratio_Pct", "OT_Perm_Rate_INR", "OT_Temp_Ratio_Pct", "OT_Temp_Rate_INR"],
            ["MF1", 4, 12, 7.5, 2, 2, 2, 0, 40, 30, 30, 40, 268, 60, 145],
            ["MF2", 8, 12, 7.5, 4, 3, 3, 1, 40, 30, 30, 40, 268, 60, 145],
            ["MF3", 6, 12, 7.5, 1, 1, 1, 0, 40, 30, 30, 40, 268, 60, 145],
            ["Machining", 4, 12, 7.5, 1, 1, 1, 0, 70, 10, 20, 40, 268, 60, 145],
        ]))
    elif spec.id == "emp_tenure":
        file_name = "Employee_Master_Template.xlsx"
        sheets.append(("Employee_Master", [
            ["Emp_No", "Employee_Name", "Department", "Category", "Contractor_Name", "DOJ", "Gender", "Include_In_Shopfloor_HC", "Status", "Location", "Remarks"],
            ["6023", "Sample Operator", "MF1", "Blue Collar", "Blue Collar", "2021-02-17", "Male", "Yes", "Active", "", ""],
            ["698", "Sample Staff", "Shared", "White Collar", "White Collar", "2021-02-17", "Male", "No", "Active", "", ""],
        ]))
        sheets.append(("Instructions", [
            ["Column", "Rule"],
            ["Emp_No / Employee_Name", "Unique employee code and full name. One row per employee."],
            ["Department", "Must be exact: MF1, MF2, MF3, Machining (or Shared / Warehouse for non-shopfloor staff)."],
            ["Category", "Blue Collar, Trainee, Contract, or White Collar."],
            ["DOJ", "Date of Joining (YYYY-MM-DD). Auto-calculates Tenure Skill Band: A (>365 days), B (180-365 days), C (<180 days)."],
            ["Include_In_Shopfloor_HC", "Set Yes to count in Available HC for MF1/MF2/MF3/Machining. Set No for Shared/White Collar/Excluded staff."],
            ["Status", "Only Active rows are counted in Available HC and Skill-Mix. Change to Left or Inactive on exit."],
        ]))
    elif spec.is_folder and spec.mf_scope:
        days = _all_days_in_month(safe_ym)
        sheets.append(("Attendance", [
            ["S.No", "Emp. No.", "Employee Name", "Category", *days],
            [1, "E1001", "Sample Employee", "On-Roll", *["1" for _ in days]],
        ]))

    return file_name, write_sheets_of_aoa_to_xlsx_bytes(sheets)
