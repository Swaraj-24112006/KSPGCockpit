"""Constants, file slot registry, permissions, roles, and period/scope helpers."""
from __future__ import annotations

import os
import re
from dataclasses import dataclass
from datetime import datetime
from pathlib import PurePosixPath
from typing import Dict, List, Optional, Tuple
from zoneinfo import ZoneInfo

from django.conf import settings

# PostgreSQL transaction advisory lock key used during ingestion / recompute
ADVISORY_LOCK_ID = 847291045

PERIOD_RE = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")
ISO_DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
]

ALLOWED_EXCEL_EXTS = frozenset({".xlsx", ".xls", ".xlsm", ".csv"})
MAX_UPLOAD_FILE_BYTES = 30 * 1024 * 1024  # 30 MB
MAX_UPLOAD_FILE_COUNT = 250

GENERATED_4M_SLOT = "generated_4m_log"
GENERATED_4M_REL_PATH = "Executive_4M_Deviation_Log.xlsx"
GENERATED_INV_ESC_SLOT = "generated_inv_esc_log"
GENERATED_INV_ESC_REL_PATH = "Inventory_Escalation_Log.xlsx"

STANDARD_DEPARTMENTS: Tuple[str, ...] = (
    "Production",
    "Maintenance",
    "Supply Chain / Purchase",
    "Quality",
    "Tool Room",
    "Engineering",
    "Store / Logistics",
    "Utility / Electrical",
    "Planning",
    "HR / Admin",
    "Customer / Sales",
    "Other",
)


@dataclass(frozen=True)
class FileSlotSpec:
    slot: str
    canonical_name: str
    stems: Tuple[str, ...]
    perm_codename: str
    perm_name: str
    core_required: bool = False
    in_grid: bool = True
    grid_required: bool = False
    description: str = ""
    target_subdir: str = ""
    is_singleton: bool = True
    category: str = "Standard Input"


FILE_SLOTS: Tuple[FileSlotSpec, ...] = (
    FileSlotSpec(
        slot="calendar",
        canonical_name="Calendar.xlsx",
        stems=("calendar",),
        perm_codename="upload_calendar",
        perm_name="Can upload Calendar.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=True,
        description="Working days & week numbers",
    ),
    FileSlotSpec(
        slot="crm",
        canonical_name="CRM.xlsx",
        stems=("crm",),
        perm_codename="upload_crm",
        perm_name="Can upload CRM.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=True,
        description="Weekly CRM plan by line",
    ),
    FileSlotSpec(
        slot="demand",
        canonical_name="Demand.xlsx",
        stems=("demand",),
        perm_codename="upload_demand",
        perm_name="Can upload Demand.xlsx",
        core_required=True,
        in_grid=True,
        grid_required=True,
        description="Monthly demand & target (3-Month M0/M1/M2 single source)",
    ),
    FileSlotSpec(
        slot="exchange",
        canonical_name="Exchange Rate.xlsx",
        stems=("exchange rate", "exchange_rate", "exchangerate"),
        perm_codename="upload_exchange",
        perm_name="Can upload Exchange Rate.xlsx",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="Currency rates (legacy optional)",
    ),
    FileSlotSpec(
        slot="master",
        canonical_name="Master.xlsx",
        stems=("master",),
        perm_codename="upload_master",
        perm_name="Can upload Master.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=True,
        description="Part master, line & MF map",
    ),
    FileSlotSpec(
        slot="mb51",
        canonical_name="Mb51.xlsx",
        stems=("mb51",),
        perm_codename="upload_mb51",
        perm_name="Can upload Mb51.xlsx",
        core_required=True,
        in_grid=True,
        grid_required=True,
        description="SAP MB51 actual production",
    ),
    FileSlotSpec(
        slot="mb52",
        canonical_name="MB52.xlsx",
        stems=("mb52",),
        perm_codename="upload_mb52",
        perm_name="Can upload MB52.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="SAP MB52 plant stock",
    ),
    FileSlotSpec(
        slot="price",
        canonical_name="Price.xlsx",
        stems=("price",),
        perm_codename="upload_price",
        perm_name="Can upload Price.xlsx",
        core_required=True,
        in_grid=True,
        grid_required=True,
        description="Unit sales price list",
    ),
    FileSlotSpec(
        slot="prod_plan",
        canonical_name="Production Plan.xlsx",
        stems=("production plan", "production_plan", "productionplan"),
        perm_codename="upload_prod_plan",
        perm_name="Can upload Production Plan.xlsx",
        core_required=True,
        in_grid=True,
        grid_required=True,
        description="Daily MF production plan",
    ),
    FileSlotSpec(
        slot="rmpm",
        canonical_name="Critical_RMPM_Input.xlsx",
        stems=("critical_rmpm_input", "critical rmpm input", "critical_rmpm"),
        perm_codename="upload_rmpm",
        perm_name="Can upload Critical_RMPM_Input.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Critical RMPM & customer stock",
    ),
    FileSlotSpec(
        slot="manpower_req",
        canonical_name="Manpower Requirement.xlsx",
        stems=("manpower requirement", "manpower_requirement", "manpowerrequirement"),
        perm_codename="upload_manpower_req",
        perm_name="Can upload Manpower Requirement.xlsx",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="Daily manpower requirement (legacy optional)",
        target_subdir="Manpower Data",
        category="Manpower Data",
    ),
    FileSlotSpec(
        slot="deviation_log",
        canonical_name="Executive_4M_Deviation_Log.xlsx",
        stems=("executive_4m_deviation_log", "executive 4m deviation log"),
        perm_codename="upload_deviation_log",
        perm_name="Can upload Executive_4M_Deviation_Log.xlsx",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="4M deviation log workbook",
    ),
    FileSlotSpec(
        slot="manpower_mf1",
        canonical_name="MF1 Attendance",
        stems=(),
        perm_codename="upload_manpower_mf1",
        perm_name="Can upload MF1 Manpower Attendance",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="MF1 attendance sheets",
        target_subdir="Manpower Data/MF1",
        is_singleton=False,
        category="Manpower Data/MF1",
    ),
    FileSlotSpec(
        slot="manpower_mf2",
        canonical_name="MF2 Attendance",
        stems=(),
        perm_codename="upload_manpower_mf2",
        perm_name="Can upload MF2 Manpower Attendance",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="MF2 attendance sheets",
        target_subdir="Manpower Data/MF2",
        is_singleton=False,
        category="Manpower Data/MF2",
    ),
    FileSlotSpec(
        slot="manpower_mf3",
        canonical_name="MF3 Attendance",
        stems=(),
        perm_codename="upload_manpower_mf3",
        perm_name="Can upload MF3 Manpower Attendance",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="MF3 attendance sheets",
        target_subdir="Manpower Data/MF3",
        is_singleton=False,
        category="Manpower Data/MF3",
    ),
    FileSlotSpec(
        slot="manpower_machining",
        canonical_name="Machining Attendance",
        stems=(),
        perm_codename="upload_manpower_machining",
        perm_name="Can upload Machining Manpower Attendance",
        core_required=False,
        in_grid=False,
        grid_required=False,
        description="Machining attendance sheets",
        target_subdir="Manpower Data/Machining",
        is_singleton=False,
        category="Manpower Data/Machining",
    ),
    # v43 Biometric Manpower (Direct & CLMS Contract)
    FileSlotSpec(
        slot="bio_direct",
        canonical_name="DailyAttendance.xlsx",
        stems=("dailyattendance", "daily attendance", "daily_attendance"),
        perm_codename="upload_bio_direct",
        perm_name="Can upload Biometric Direct Attendance",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Biometric Direct/On-Roll daily attendance (.xls/.xlsx) — MF via Line Manager",
        target_subdir="Manpower Data/Biometric",
        is_singleton=True,
        category="Manpower Data/Biometric",
    ),
    FileSlotSpec(
        slot="bio_contract",
        canonical_name="DailyAttendanceForCLMS.xlsx",
        stems=(
            "dailyattendanceforclms",
            "daily attendance for clms",
            "daily_attendance_for_clms",
            "dailyattendanceclms",
            "clms",
            "dailyattendancec",
            "daily attendance c",
            "daily_attendance_c",
            "dailyattendance c",
        ),
        perm_codename="upload_bio_contract",
        perm_name="Can upload Biometric Contract (CLMS) Attendance",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Biometric Contract daily attendance (DailyAttendanceForCLMS.xlsx, ignore first 2 rows — MF via CostCentre)",
        target_subdir="Manpower Data/Biometric",
        is_singleton=True,
        category="Manpower Data/Biometric",
    ),
    # v43 Inventory Control Tower & Automated Manpower Calculator Masters
    FileSlotSpec(
        slot="rm_master",
        canonical_name="RM_Part_Master.xlsx",
        stems=("rm_part_master", "rm part master", "rmpartmaster"),
        perm_codename="upload_rm_master",
        perm_name="Can upload RM_Part_Master.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="RM/PM master (Supplier, Planner, Origin, ABC, Cap, Alt P/N)",
    ),
    FileSlotSpec(
        slot="bom_master",
        canonical_name="BOM_Master.xlsx",
        stems=("bom_master", "bom master", "bommaster"),
        perm_codename="upload_bom_master",
        perm_name="Can upload BOM_Master.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Pure FG-to-RM BOM explosion links (all 3-month demand comes strictly from Demand.xlsx).",
    ),
    FileSlotSpec(
        slot="open_po_git",
        canonical_name="Open_PO_GIT.xlsx",
        stems=(
            "open_po_git",
            "open po git",
            "openpogit",
            "open_po_and_git",
            "open po and git",
            "open po & git",
            "po_git",
            "po git",
            "open_po",
            "open po",
            "import_dsr",
            "import dsr",
            "importdsr",
            "goods_in_transit",
            "goods in transit",
            "goodsintransit",
            "git",
        ),
        perm_codename="upload_open_po_git",
        perm_name="Can upload Open_PO_GIT.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Open PO / Goods in Transit / ASN with ETA dates",
    ),
    FileSlotSpec(
        slot="mp_routing",
        canonical_name="Manpower_Routing_Master.xlsx",
        stems=("manpower_routing_master", "manpower routing master", "manpowerroutingmaster"),
        perm_codename="upload_mp_routing",
        perm_name="Can upload Manpower_Routing_Master.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Part-level line routing, Cycle Time, FST & OEE targets (single sheet Part_Routing_Master).",
    ),
    FileSlotSpec(
        slot="line_policy",
        canonical_name="Line_Capacity_Policy.xlsx",
        stems=("line_capacity_policy", "line capacity policy", "linecapacitypolicy"),
        perm_codename="upload_line_policy",
        perm_name="Can upload Line_Capacity_Policy.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Lines & MF Policy for Manpower Calc (demand horizon comes from Demand.xlsx -> Horizon_Config).",
    ),
    FileSlotSpec(
        slot="emp_tenure",
        canonical_name="Employee_Master.xlsx",
        stems=("employee_master", "employee master", "employeemaster"),
        perm_codename="upload_emp_tenure",
        perm_name="Can upload Employee_Master.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Single source of truth for Available HC (Status=Active & Include_In_Shopfloor_HC=Yes) and Tenure Skill-Mix (A >365d, B 180-365d, C <180d).",
    ),
    FileSlotSpec(
        slot="inv_esc_log",
        canonical_name="Inventory_Escalation_Log.xlsx",
        stems=("inventory_escalation_log", "inventory escalation log", "inventoryescalationlog"),
        perm_codename="upload_inv_esc_log",
        perm_name="Can upload Inventory_Escalation_Log.xlsx",
        core_required=False,
        in_grid=True,
        grid_required=False,
        description="Inventory shortage escalation log workbook",
    ),
)

SLOT_MAP: Dict[str, FileSlotSpec] = {s.slot: s for s in FILE_SLOTS}
STANDARD_GRID_SPECS: Tuple[FileSlotSpec, ...] = tuple(s for s in FILE_SLOTS if s.in_grid)
CORE_REQUIRED_SLOTS: Tuple[FileSlotSpec, ...] = tuple(s for s in FILE_SLOTS if s.core_required)

MANPOWER_UNITS: Tuple[str, ...] = ("MF1", "MF2", "MF3", "Machining")
MANPOWER_UNIT_TO_SLOT: Dict[str, str] = {
    "MF1": "manpower_mf1",
    "MF2": "manpower_mf2",
    "MF3": "manpower_mf3",
    "Machining": "manpower_machining",
}
SLOT_TO_MANPOWER_UNIT: Dict[str, str] = {v: k for k, v in MANPOWER_UNIT_TO_SLOT.items()}

ACTION_PERMISSIONS: Tuple[Tuple[str, str], ...] = (
    ("view_mis_dashboard", "Can view Executive MIS dashboard"),
    ("upload_all_mis_files", "Can upload all Executive MIS input files"),
    ("manage_mis_periods", "Can create and manage MIS reporting periods"),
    ("manage_4m_deviations", "Can create, edit, and delete 4M deviations"),
    ("manage_callouts", "Can create and delete dashboard callouts"),
    ("manage_manpower_actions", "Can update manpower HR and supervisor actions"),
    ("run_crm_rollover", "Can trigger CRM weekly rollover calculation"),
)

UPLOAD_PERMISSIONS: Tuple[Tuple[str, str], ...] = tuple(
    (s.perm_codename, s.perm_name) for s in FILE_SLOTS
)

ALL_INPUT_MODEL_PERMISSIONS: Tuple[Tuple[str, str], ...] = UPLOAD_PERMISSIONS + ACTION_PERMISSIONS
ALL_MIS_PERM_CODENAMES: frozenset[str] = frozenset(code for code, _ in ALL_INPUT_MODEL_PERMISSIONS)
ALL_UPLOAD_PERM_CODENAMES: frozenset[str] = frozenset(
    [s.perm_codename for s in FILE_SLOTS] + ["upload_all_mis_files"]
)

DEVIATION_COLS: List[str] = [
    "Entry_ID",
    "Key",
    "Level",
    "Mini Factory",
    "Product Number",
    "Product Name",
    "4M Category",
    "Issues",
    "Action Taken",
    "Responsible",
    "Target Date",
    "Recoverable",
    "Escalation",
    "Department",
    "Status",
    "Updated At",
    "Report_Date",
    "Deviation_Type",
]

# ==============================================================================
# PLANT ROLES & SCOPE HELPERS (10 Canonical Roles in v43)
# ==============================================================================
PLANT_ROLES: Tuple[str, ...] = (
    "DATA_ADMIN",
    "TEAM_LEADER",
    "SHIFT_SUPERVISOR",
    "PRODUCTION_PLANNER",
    "PRODUCTION_COORDINATOR",
    "MF_MANAGER",
    "PLANT_HEAD",
    "OPERATION_HEAD",
    "HR_TEAM",
    "PROCUREMENT_TEAM",
)

EXECUTIVE_VIEWER_ROLE = "EXECUTIVE_VIEWER"

ALLOWED_ROLES = frozenset(PLANT_ROLES)
ALL_SCOPED_ROLES = frozenset(PLANT_ROLES + (EXECUTIVE_VIEWER_ROLE,))

ROLE_LABELS: Dict[str, str] = {
    "DATA_ADMIN": "Data Admin",
    "TEAM_LEADER": "Team Leader",
    "SHIFT_SUPERVISOR": "Shift Supervisor",
    "PRODUCTION_PLANNER": "Production Planner",
    "PRODUCTION_COORDINATOR": "Production Coordinator",
    "MF_MANAGER": "Mini Factory Manager",
    "PLANT_HEAD": "Plant Head",
    "OPERATION_HEAD": "Operation Head",
    "HR_TEAM": "HR Team Member",
    "PROCUREMENT_TEAM": "Purchase & Procurement Team",
    "EXECUTIVE_VIEWER": "Executive Viewer",
}

ALLOWED_MFS = frozenset({"ALL", "MF1", "MF2", "MF3", "Machining"})
ALLOWED_SHIFTS = frozenset({"ALL", "A", "B", "C"})
SPECIFIC_SHIFTS = frozenset({"A", "B", "C"})


def role_requires_login_shift(role: str) -> bool:
    return str(role or "").strip().upper() in ("TEAM_LEADER", "SHIFT_SUPERVISOR")


def _normalize_single_mf_token(raw: object) -> str:
    s = str(raw or "").strip()
    up = s.upper()
    if not up or up in ("ALL", "CENTRAL"):
        return "ALL"
    if up in ("MF1", "M1", "MF-1", "MF 1", "MINI FACTORY 1", "MINIFACTORY 1"):
        return "MF1"
    if up in ("MF2", "M2", "MF-2", "MF 2", "MINI FACTORY 2", "MINIFACTORY 2"):
        return "MF2"
    if up in ("MF3", "M3", "MF-3", "MF 3", "MINI FACTORY 3", "MINIFACTORY 3"):
        return "MF3"
    if up in ("MACHINING", "M/C", "MC") or "MACHINING" in up:
        return "Machining"
    return "ALL"


def _parse_multi_scope_tokens(raw: object, extra: object = None) -> List[str]:
    tokens: List[str] = []
    sources: List[object] = []
    if extra is not None:
        if isinstance(extra, (list, tuple, set)):
            sources.extend(list(extra))
        else:
            sources.append(extra)
    if raw is not None:
        if isinstance(raw, (list, tuple, set)):
            sources.extend(list(raw))
        else:
            sources.append(raw)
    for src in sources:
        if src is None:
            continue
        for part in str(src).split(","):
            t = part.strip()
            if t:
                tokens.append(t)
    return tokens


def normalize_mf_scope_list(raw: object, extra: object = None) -> List[str]:
    tokens = _parse_multi_scope_tokens(raw, extra)
    if not tokens:
        return ["ALL"]
    out: List[str] = []
    for tok in tokens:
        norm = _normalize_single_mf_token(tok)
        if norm == "ALL":
            return ["ALL"]
        if norm not in out:
            out.append(norm)
    return out or ["ALL"]


def normalize_mf_scope(raw: object) -> str:
    """Normalize a single MF or comma-separated MFs into canonical form ('ALL' or 'MF1,M/C')."""
    vals = normalize_mf_scope_list(raw)
    return "ALL" if "ALL" in vals else ",".join(vals)


def normalize_mf_short(mf_name: object) -> str:
    s = str(mf_name or "").strip()
    up = s.upper()
    if up in ("MF1", "M1", "MINI FACTORY 1", "MINIFACTORY 1"):
        return "M1"
    if up in ("MF2", "M2", "MINI FACTORY 2", "MINIFACTORY 2"):
        return "M2"
    if up in ("MF3", "M3", "MINI FACTORY 3", "MINIFACTORY 3"):
        return "M3"
    if "MACHINING" in up or up in ("M/C", "MC"):
        return "M/C"
    return s


def normalize_shift_scope_list(raw: object, extra: object = None) -> List[str]:
    tokens = _parse_multi_scope_tokens(raw, extra)
    if not tokens:
        return ["ALL"]
    out: List[str] = []
    for tok in tokens:
        up = re.sub(r"^SHIFT\s+", "", tok.upper())
        if up in ("ALL", "ALL_SHIFTS", "ALL SHIFTS"):
            return ["ALL"]
        if up in ("A", "B", "C") and up not in out:
            out.append(up)
    if len(out) == 3:
        return ["ALL"]
    return out or ["ALL"]


def normalize_shift_scope(raw: object) -> str:
    vals = normalize_shift_scope_list(raw)
    return "ALL" if "ALL" in vals else ",".join(vals)


def mf_matches(scope_mf: object, target_mf: object) -> bool:
    scope_list = normalize_mf_scope_list(scope_mf)
    if "ALL" in scope_list:
        return True
    target_str = str(target_mf or "").strip()
    if not target_str:
        return False
    target_list = normalize_mf_scope_list(target_str)
    if "ALL" in target_list:
        return False
    return any(t in scope_list for t in target_list)


def shift_matches(scope_shift: object, target_shift: object) -> bool:
    scope_list = normalize_shift_scope_list(scope_shift)
    if "ALL" in scope_list:
        return True
    target_str = str(target_shift or "").strip()
    if not target_str:
        return False
    target_list = normalize_shift_scope_list(target_str)
    if "ALL" in target_list:
        return False
    return any(t in scope_list for t in target_list)


# ==============================================================================
# PERIOD & PLANT TIMEZONE HELPERS
# ==============================================================================
def get_plant_timezone() -> ZoneInfo:
    tz_name = getattr(settings, "TIME_ZONE", None) or os.environ.get("DJANGO_TIME_ZONE", "Asia/Kolkata")
    try:
        return ZoneInfo(tz_name)
    except Exception:
        return ZoneInfo("Asia/Kolkata")


def get_plant_today_iso() -> str:
    return datetime.now(get_plant_timezone()).strftime("%Y-%m-%d")


def is_valid_period_ym(val: object) -> bool:
    return isinstance(val, str) and bool(PERIOD_RE.match(val.strip()))


def get_default_period_ym() -> str:
    cfg = str(getattr(settings, "MIS_DEFAULT_PERIOD_YM", "") or "").strip()
    if PERIOD_RE.match(cfg):
        return cfg
    return datetime.now(get_plant_timezone()).strftime("%Y-%m")


def normalize_period_ym(raw: object = None) -> str:
    s = str(raw or "").strip()
    if PERIOD_RE.match(s):
        return s
    return get_default_period_ym()


def format_period_label(ym: str) -> str:
    if not PERIOD_RE.match(str(ym or "").strip()):
        return str(ym or "")
    y_str, m_str = ym.strip().split("-")
    mi = int(m_str) - 1
    m_name = MONTH_NAMES[mi] if 0 <= mi < 12 else m_str
    return f"{m_name} {y_str}"


def format_period_store_label(ym: str) -> str:
    return f"{format_period_label(ym)} Active Period Store"


# ==============================================================================
# STRICT FILENAME / RELPATH MATCHING TO FILE SLOTS
# ==============================================================================
@dataclass(frozen=True)
class MatchedUploadTarget:
    matched: bool
    slot: str = ""
    canonical_name: str = ""
    rel_dest: str = ""
    subfolder: str = ""
    category: str = ""
    reason: str = ""


def _detect_manpower_unit(rel_path: str, base_name: str, explicit_subfolder: str = "") -> Optional[str]:
    candidates = []
    if explicit_subfolder:
        candidates.extend(explicit_subfolder.replace("\\", "/").split("/"))
    if rel_path:
        norm = rel_path.replace("\\", "/")
        segs = [s.strip() for s in norm.split("/") if s.strip()]
        # Exclude filename if rel_path includes it
        dir_segs = segs[:-1] if len(segs) >= 2 else []
        candidates.extend(dir_segs)

    for seg in reversed(candidates):
        low = seg.strip().lower()
        if low in ("mf1", "mf-1", "mf 1", "m1", "mini factory 1", "minifactory 1"):
            return "MF1"
        if low in ("mf2", "mf-2", "mf 2", "m2", "mini factory 2", "minifactory 2"):
            return "MF2"
        if low in ("mf3", "mf-3", "mf 3", "m3", "mini factory 3", "minifactory 3"):
            return "MF3"
        if low in ("machining", "m/c", "mc") or "machining" in low:
            return "Machining"

    # Fallback: check filename stem
    stem = PurePosixPath(base_name).stem.strip().lower()
    if re.match(r"^mf[\s_-]?1\b", stem) or ("mf1" in stem and "att" in stem):
        return "MF1"
    if re.match(r"^mf[\s_-]?2\b", stem) or ("mf2" in stem and "att" in stem):
        return "MF2"
    if re.match(r"^mf[\s_-]?3\b", stem) or ("mf3" in stem and "att" in stem):
        return "MF3"
    if re.match(r"^machining\b", stem) or ("machining" in stem and "att" in stem):
        return "Machining"
    return None


def match_required_input_file(
    original_name: str,
    rel_path: str = "",
    explicit_subfolder: str = "",
) -> MatchedUploadTarget:
    norm_orig = str(original_name or "").replace("\\", "/").strip()
    base_name = PurePosixPath(norm_orig).name.strip() if norm_orig else ""
    if not base_name or base_name.startswith("~$") or base_name.startswith("."):
        return MatchedUploadTarget(matched=False, reason="Temporary or hidden file")

    p = PurePosixPath(base_name)
    ext = p.suffix.lower()
    if ext not in ALLOWED_EXCEL_EXTS:
        return MatchedUploadTarget(matched=False, reason="Unsupported file type")

    norm_stem = re.sub(r"\s+", " ", p.stem).strip().lower()
    norm_stem_spaced = re.sub(r"\s+", " ", re.sub(r"[_-]+", " ", norm_stem)).strip()
    if "crm_weekly_rollover" in norm_stem or "crm weekly rollover" in norm_stem_spaced:
        return MatchedUploadTarget(
            matched=False,
            reason="Generated rollover output is stored directly in the database",
        )

    # 1. Exact standard singleton slots (including deviation_log, manpower_req, biometric, v43 masters)
    for spec in FILE_SLOTS:
        if not spec.stems:
            continue
        if norm_stem in spec.stems or norm_stem_spaced in spec.stems:
            # Preserve original .xls vs .xlsx extension for biometric files
            canon_name = spec.canonical_name
            if spec.slot in ("bio_direct", "bio_contract") and ext in (".xls", ".xlsx"):
                stem_base = PurePosixPath(spec.canonical_name).stem
                canon_name = f"{stem_base}{ext}"
            rel_dest = f"{spec.target_subdir}/{canon_name}" if spec.target_subdir else canon_name
            return MatchedUploadTarget(
                matched=True,
                slot=spec.slot,
                canonical_name=canon_name,
                rel_dest=rel_dest,
                subfolder=spec.target_subdir,
                category=spec.category,
            )

    # 1b. Pattern variants for Open_PO_GIT (Open_PO_GIT_Dec2026, Import_DSR_*, Goods_In_Transit_*, GIT_*)
    if (
        re.match(r"^(open[\s_-]*po[\s_&-]*git|open[\s_-]*po[\s_-]*and[\s_-]*git|po[\s_-]*git|import[\s_-]*dsr|goods[\s_-]*in[\s_-]*transit)\b", norm_stem)
        or re.match(r"^(open po git|open po & git|open po and git|po git|import dsr|goods in transit|open po git template)\b", norm_stem_spaced)
        or re.match(r"^git[\s_-]*(report|list|data|sheet|file|asn|tracker|open|template|\d)", norm_stem)
    ):
        return MatchedUploadTarget(
            matched=True,
            slot="open_po_git",
            canonical_name="Open_PO_GIT.xlsx",
            rel_dest="Open_PO_GIT.xlsx",
            subfolder="",
            category="Standard Input",
        )

    # 2. Manpower attendance unit files (multi-file slots)
    mp_unit = _detect_manpower_unit(rel_path or norm_orig, base_name, explicit_subfolder)
    if mp_unit:
        safe_file = re.sub(r"[^a-zA-Z0-9._\-\s]", "", base_name).strip()
        if safe_file:
            slot = MANPOWER_UNIT_TO_SLOT[mp_unit]
            sub = f"Manpower Data/{mp_unit}"
            return MatchedUploadTarget(
                matched=True,
                slot=slot,
                canonical_name=safe_file,
                rel_dest=f"{sub}/{safe_file}",
                subfolder=sub,
                category=sub,
            )

    return MatchedUploadTarget(
        matched=False,
        reason="Filename does not match required input list",
    )
