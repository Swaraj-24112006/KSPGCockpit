"""In-memory Data Hub dataset catalog, read, write-to-xlsx-bytes, and template builder.

Ports server/dataHub.ts to work strictly with PostgreSQL ParsedWorkbookData + MinIO
instead of local filesystem paths so the existing SPA Data Hub tab works seamlessly.
"""
from __future__ import annotations

import calendar
import re
from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .constants import (
    MANPOWER_UNIT_TO_SLOT,
    MONTH_NAMES,
    SLOT_MAP,
    STANDARD_GRID_SPECS,
    mf_matches,
    normalize_mf_scope_list,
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


DATASET_SPECS: Tuple[DatasetSpec, ...] = (
    DatasetSpec(
        id="master", code="U4", title="Part Master", file_name="Master.xlsx",
        category="MASTER", frequency_label="Master Data",
        description="Part numbers, descriptions, production lines & Mini Factory mapping used across all forms.",
        slot="master", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Master.xlsx",
    ),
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
        slot="crm", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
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
        id="exchange", code="U8", title="Exchange Rates", file_name="Exchange Rate.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Currency exchange rates to INR (e.g. EUR, USD).",
        slot="exchange", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Exchange Rate.xlsx",
    ),
    DatasetSpec(
        id="rmpm", code="U10", title="Critical RMPM Input", file_name="Critical_RMPM_Input.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Critical parts, supplier schedules, Hyundai stock & Solean stock monitoring sheets.",
        slot="rmpm", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
        rel_dest="Critical_RMPM_Input.xlsx", is_multi_sheet=True,
        sheets=("Daily_Plan", "Additional_Critical_Parts", "Hyundai_Stock", "Solean_Stock"),
    ),
    DatasetSpec(
        id="manpower_req", code="U11", title="Manpower Requirement", file_name="Manpower Requirement.xlsx",
        category="MONTHLY", frequency_label="Monthly once (Editable)", editable_monthly_note=True,
        description="Monthly required headcount per Mini Factory.",
        slot="manpower_req", allowed_roles=("DATA_ADMIN", "PLANT_HEAD"),
        rel_dest="Manpower Data/Manpower Requirement.xlsx",
    ),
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
        slot="mb52", allowed_roles=("DATA_ADMIN", "PLANT_HEAD"),
        rel_dest="MB52.xlsx",
    ),
    DatasetSpec(
        id="mp_mf1", code="U13", title="MF1 Attendance", file_name="Manpower Data/MF1/*",
        category="DAILY", frequency_label="Daily",
        description="Daily attendance register for Mini Factory 1 (Shift 1/2/3, A = Absent, WO = Weekly Off, L = Leave).",
        slot="manpower_mf1", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR"),
        mf_scope="MF1", rel_dest="Manpower Data/MF1", is_folder=True,
    ),
    DatasetSpec(
        id="mp_mf2", code="U14", title="MF2 Attendance", file_name="Manpower Data/MF2/*",
        category="DAILY", frequency_label="Daily",
        description="Daily attendance register for Mini Factory 2 (Shift 1/2/3, A = Absent, WO = Weekly Off, L = Leave).",
        slot="manpower_mf2", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR"),
        mf_scope="MF2", rel_dest="Manpower Data/MF2", is_folder=True,
    ),
    DatasetSpec(
        id="mp_mf3", code="U15", title="MF3 Attendance", file_name="Manpower Data/MF3/*",
        category="DAILY", frequency_label="Daily",
        description="Daily attendance register for Mini Factory 3 (Shift 1/2/3, A = Absent, WO = Weekly Off, L = Leave).",
        slot="manpower_mf3", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR"),
        mf_scope="MF3", rel_dest="Manpower Data/MF3", is_folder=True,
    ),
    DatasetSpec(
        id="mp_mc", code="U16", title="Machining Attendance", file_name="Manpower Data/Machining/*",
        category="DAILY", frequency_label="Daily",
        description="Daily attendance register for Machining unit (Shift 1/2/3, A = Absent, WO = Weekly Off, L = Leave).",
        slot="manpower_machining", allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR"),
        mf_scope="Machining", rel_dest="Manpower Data/Machining", is_folder=True,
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


def _actor_mf_scope(safe_user: Optional[Dict[str, Any]]) -> object:
    if not safe_user:
        return "ALL"
    mfs = safe_user.get("assigned_mfs")
    if isinstance(mfs, list) and mfs:
        return mfs
    return str(safe_user.get("assigned_mf") or "ALL")


def can_actor_edit_dataset(
    user_obj: Any,
    safe_user: Optional[Dict[str, Any]],
    dataset_id: str,
    *,
    is_open_mode: bool = False,
) -> bool:
    """Enforce RBAC Documentation §5 (15 Controlled Datasets) + monolith per-slot upload perms."""
    spec = get_dataset_spec(dataset_id)
    if not spec:
        return False
    if is_open_mode and user_obj is None:
        return True
    if _is_unrestricted_superuser(user_obj, safe_user):
        return True

    role = str((safe_user or {}).get("role") or "").upper()
    # Data Admin and Plant Head have full access to all 15 datasets
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True

    # Strictly blocked from editing per RBAC PDF §5
    if role in ("OPERATION_HEAD", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
        return False

    slot_spec = SLOT_MAP.get(spec.slot)

    # Production Planner: strictly U1-U4, U6-U8, U10 (NO MB51, MB52, Manpower Req, Attendance)
    if role == "PRODUCTION_PLANNER":
        return role in spec.allowed_roles

    # Production Coordinator: own MF attendance (U13-U16) + any direct monolith Django perm grant
    if role == "PRODUCTION_COORDINATOR":
        actor_mf = _actor_mf_scope(safe_user)
        if spec.mf_scope and "ALL" not in normalize_mf_scope_list(actor_mf) and mf_matches(actor_mf, spec.mf_scope):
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


def can_actor_view_dataset(
    user_obj: Any,
    safe_user: Optional[Dict[str, Any]],
    dataset_id: str,
    *,
    is_open_mode: bool = False,
) -> bool:
    """Read visibility check: all editable datasets plus MF_MANAGER read-only permitted datasets."""
    if can_actor_edit_dataset(user_obj, safe_user, dataset_id, is_open_mode=is_open_mode):
        return True
    spec = get_dataset_spec(dataset_id)
    if not spec:
        return False
    role = str((safe_user or {}).get("role") or "").upper()
    if role == "MF_MANAGER":
        if spec.id == "price":
            return False
        if spec.mf_scope:
            actor_mf = _actor_mf_scope(safe_user)
            return "ALL" not in normalize_mf_scope_list(actor_mf) and mf_matches(actor_mf, spec.mf_scope)
        return True
    return False


def filter_dataset_rows_for_actor(
    dataset: Dict[str, Any],
    safe_user: Optional[Dict[str, Any]],
) -> Dict[str, Any]:
    """Scope Data Hub rows by assigned Mini Factory for MF-scoped roles."""
    if not safe_user or not isinstance(dataset, dict):
        return dataset
    role = str(safe_user.get("role") or "").upper()
    if role not in ("MF_MANAGER", "PRODUCTION_COORDINATOR"):
        return dataset
    actor_mf = _actor_mf_scope(safe_user)
    if "ALL" in normalize_mf_scope_list(actor_mf):
        return dataset
    rows = dataset.get("rows")
    if not isinstance(rows, list):
        return dataset

    mf_keys = ("Mini Factory", "Minifactory", "MF", "Unit")
    filtered_rows = []
    for row in rows:
        if not isinstance(row, dict):
            continue
        mf_val = ""
        for k in mf_keys:
            if row.get(k):
                mf_val = str(row.get(k)).strip()
                break
        if not mf_val or mf_matches(actor_mf, mf_val):
            filtered_rows.append(row)
    return {**dataset, "rows": filtered_rows}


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
        plan_label = f"{_format_month_col_label(safe_ym)[:3]} Production plan"
        aoa = [["Part #", "Products", "Mini Factory", plan_label, "Target 100%"]]
        for p in (master_parts or [sample_part]):
            aoa.append([p["part"], p["description"], p["mf"], 0, 0])
        sheets.append(("Demand", aoa))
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
    elif spec.is_folder and spec.mf_scope:
        days = _all_days_in_month(safe_ym)
        sheets.append(("Attendance", [
            ["S.No", "Emp. No.", "Employee Name", "Category", *days],
            [1, "E1001", "Sample Employee", "On-Roll", *["1" for _ in days]],
        ]))

    return file_name, write_sheets_of_aoa_to_xlsx_bytes(sheets)
