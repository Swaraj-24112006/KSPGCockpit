"""Biometric Manpower v2 parser, 12h 1.5x shift engine, Line Manager & CostCentre mapping.

1:1 port of src/utils/biometricRules.ts and server/biometricParser.ts working purely in memory.
"""
from __future__ import annotations

import io
import math
import re
from datetime import date, datetime, time as dt_time, timedelta
from pathlib import PurePosixPath
from typing import Any, Dict, List, Optional, Sequence, Tuple, Union

import openpyxl
import xlrd

NET_HRS_12H_MINS = 630  # 10h 30m threshold to classify extended 8h punches as 12h (1.5 eq)
STANDARD_MFS = ("MF1", "MF2", "MF3", "Machining")

EXCEL_EPOCH = date(1899, 12, 30)

MON_MAP = {
    "jan": "01", "feb": "02", "mar": "03", "apr": "04", "may": "05", "jun": "06",
    "jul": "07", "aug": "08", "sep": "09", "oct": "10", "nov": "11", "dec": "12",
}

COLUMN_ALIASES: Dict[str, Tuple[str, ...]] = {
    "sr_no": ("srno", "sr", "sno", "serialno"),
    "emp_no": ("empno", "employeeno", "empcode", "empid", "employeecode", "id"),
    "name": ("name", "empname", "employeename", "workername"),
    "attendance_date": ("attendancedate", "attendancedat", "attdate", "date", "workdate"),
    "joined_on": ("joinedon", "doj", "dateofjoining", "joiningdate"),
    "last_working_day": ("lastworkingdate", "lastworkingday", "lastworkingd", "lwd", "exitdate"),
    "category": ("category", "empcategory", "workercategory"),
    "location": ("location", "plant", "site"),
    "location_code": ("locationcode", "loccode", "plantcode"),
    "location_description": ("locationdescription", "locationdesc", "locdescription"),
    "contractor_code": ("contractorcode", "vendorcode"),
    "contractor_name": ("contractorname", "vendorname", "agencyname"),
    "contract_type": ("contracttype",),
    "contract_ref_no": ("contractrefno", "contractref", "contractno", "pono"),
    "skill_type": ("skilltype", "skillcategory"),
    "skill_level": ("skilllevel",),
    "core_non_core": ("corenoncoreallied", "corenoncore", "coretype"),
    "mfg_operation": ("mfgoperation", "operation", "manufacturingoperation"),
    "division": ("division", "div"),
    "work_station": ("workstation", "station", "line"),
    "cost_code": ("costcode", "cccode"),
    "cost_centre": ("costcentre", "costcenter", "minifactory", "mf", "unit"),
    "business_area": ("businessarea", "businessunit", "area"),
    "grade": ("grade", "empgrade"),
    "designation": ("designation", "role", "jobtitle", "desig"),
    "line_manager": ("linemanager", "manager", "reportingmanager", "supervisor", "lineleader"),
    "department": ("department", "dept"),
    "sub_category_code": ("subcategorycode", "subcategory", "subcatcode"),
    "daily_report": ("dailyreport", "dailyrep"),
    "monthly_report": ("monthlyreport", "monthlyrep"),
    "linewise_report": ("linewisereport", "linewiserepor", "linereport"),
    "userdefined_10": ("userdefined10", "userdefined", "ud10"),
    "nature_of_work": ("natureofwork", "worknature"),
    "shift_code": ("shiftcode", "shiftcod", "shift"),
    "shift_name": ("shiftname", "shiftdesc", "shiftdescription"),
    "in_time": ("in", "intime", "punchin", "firstin"),
    "out_time": ("out", "outtime", "punchout", "lastout"),
    "meal_in": ("mealin", "lunchin"),
    "meal_out": ("mealout", "lunchout"),
    "break_mins": ("breakhrs", "breakhours", "break", "breakmins"),
    "net_mins": ("nethrs", "nethours", "networkinghrs", "workedhrs", "workhrs", "totalhrs"),
    "late_in_mins": ("latein", "latehrs", "latemins"),
    "early_out_mins": ("earlyout", "earlyouthrs", "earlymins"),
    "meal_late_in_mins": ("meallatein",),
    "meal_early_out_mins": ("mealearlyout",),
    "overtime_mins": ("overtime", "othrs", "ot"),
    "short_mins": ("shorthrs", "shorthours", "shortmins"),
    "comp_off": ("compoff", "co"),
    "lv_day": ("lvday", "leave", "leaveday", "lv"),
    "od_day": ("odday", "od", "onduty"),
    "is_regularized": ("ispunchregularized", "ispunchregulariz", "regularized", "punchregularized"),
    "punch_source": ("punchsource", "source"),
    "remark": ("remark", "remarks", "status", "attendancestatus"),
}


def round1(n: float) -> float:
    return round(float(n or 0.0), 1)


def normalize_header_key(h: Any) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(h if h is not None else "").lower())


def normalize_line_manager_key(name: Any) -> str:
    return re.sub(r"\s+", " ", str(name if name is not None else "").strip().lower())


def resolve_line_manager_mf(
    line_manager: str,
    lm_map: Optional[Union[Sequence[Dict[str, Any]], Dict[str, str]]] = None,
) -> str:
    raw = str(line_manager or "").strip()
    if not raw or not lm_map:
        return ""

    entries: List[Dict[str, str]] = []
    if isinstance(lm_map, dict):
        for k, mf in lm_map.items():
            if mf:
                nk = normalize_line_manager_key(k)
                entries.append({"key": nk, "name": nk, "mf": str(mf).strip()})
    else:
        for e in lm_map:
            if not e or not e.get("mapped_mf"):
                continue
            entries.append({
                "key": normalize_line_manager_key(e.get("line_manager_key") or e.get("line_manager_name")),
                "name": normalize_line_manager_key(e.get("line_manager_name") or e.get("line_manager_key")),
                "mf": str(e["mapped_mf"]).strip(),
            })

    if not entries:
        return ""

    target = normalize_line_manager_key(raw)
    for e in entries:
        if e["key"] == target or e["name"] == target:
            return e["mf"]

    # Match employee-code prefix before "-" (e.g., "6107-Ramesh Savant")
    code_m = re.match(r"^([a-z0-9]+)\s*[-–]", target)
    if code_m and len(code_m.group(1)) >= 2:
        code = code_m.group(1)
        for e in entries:
            e_m = re.match(r"^([a-z0-9]+)\s*[-–]", e["name"] or e["key"])
            if (e_m and e_m.group(1) == code) or e["key"] == code:
                return e["mf"]

    # Name-part containment
    stripped_target = re.sub(r"^[a-z0-9]+\s*[-–]\s*", "", target).strip()
    if len(stripped_target) >= 4:
        for e in entries:
            stripped_entry = re.sub(r"^[a-z0-9]+\s*[-–]\s*", "", e["name"] or e["key"]).strip()
            if len(stripped_entry) >= 4 and (
                stripped_entry == stripped_target
                or stripped_target in stripped_entry
                or stripped_entry in stripped_target
            ):
                return e["mf"]
    return ""


def parse_biometric_date(val: Any) -> str:
    if val is None or val == "":
        return ""
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if math.isfinite(val) and 20000 < val < 80000:
            return (EXCEL_EPOCH + timedelta(days=int(round(val)))).isoformat()
    s = str(val).strip()
    if not s:
        return ""
    m_iso = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})", s)
    if m_iso:
        return f"{m_iso.group(1)}-{m_iso.group(2).zfill(2)}-{m_iso.group(3).zfill(2)}"
    m_dmy = re.match(r"^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})", s)
    if m_dmy:
        p1, p2 = int(m_dmy.group(1)), int(m_dmy.group(2))
        day, month = (p2, p1) if (p1 <= 12 and p2 > 12) else (p1, p2)
        if 1 <= month <= 12 and 1 <= day <= 31:
            return f"{m_dmy.group(3)}-{month:02d}-{day:02d}"
    m_mon = re.match(r"^(\d{1,2})[-\s/]([A-Za-z]{3})[A-Za-z]*[-\s/](\d{2,4})", s)
    if m_mon:
        mo = MON_MAP.get(m_mon.group(2).lower())
        if mo:
            yr = f"20{m_mon.group(3)}" if len(m_mon.group(3)) == 2 else m_mon.group(3)
            return f"{yr}-{mo}-{m_mon.group(1).zfill(2)}"
    return ""


def parse_time_to_minutes(val: Any) -> Optional[int]:
    if val is None or val == "":
        return None
    if isinstance(val, datetime):
        return val.hour * 60 + val.minute
    if isinstance(val, dt_time):
        return val.hour * 60 + val.minute
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if not math.isfinite(val) or val < 0:
            return None
        if val == 0:
            return 0
        if val < 5:
            return int(round(val * 1440))
        return None
    s = str(val).strip()
    if not s or s in ("-", "--"):
        return None
    hm = re.match(r"^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:\s*([APap][Mm]))?$", s)
    if hm:
        h = int(hm.group(1))
        m = int(hm.group(2))
        ampm = (hm.group(4) or "").lower()
        if ampm == "pm" and h < 12:
            h += 12
        if ampm == "am" and h == 12:
            h = 0
        if 0 <= m < 60 and h >= 0:
            return h * 60 + m
    return None


def format_minutes_as_hhmm(mins: Optional[Union[int, float]]) -> str:
    if mins is None:
        return ""
    try:
        v = float(mins)
        if not math.isfinite(v) or v < 0:
            return ""
        total = int(round(v))
        return f"{total // 60:02d}:{total % 60:02d}"
    except Exception:
        return ""


def parse_duration_minutes(val: Any) -> int:
    m = parse_time_to_minutes(val)
    if m is not None:
        return m
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if math.isfinite(val) and 0 < val <= 48:
            return int(round(val * 60))
    return 0


def map_cost_centre_to_mf(cost_centre: str, fallback_text: str = "") -> str:
    raw = str(cost_centre or "").strip()
    up = re.sub(r"[^A-Z0-9]", "", raw.upper())
    if re.match(r"^(MF1|M1|MINIFACTORY1)$", up) or up.startswith("MF1"):
        return "MF1"
    if re.match(r"^(MF2|M2|MINIFACTORY2)$", up) or up.startswith("MF2"):
        return "MF2"
    if re.match(r"^(MF3|M3|MINIFACTORY3)$", up) or up.startswith("MF3"):
        return "MF3"
    if "MACHINING" in up or "CNC" in up or re.match(r"^(MC|M/C)$", up):
        return "Machining"

    if fallback_text:
        f_up = str(fallback_text).upper()
        if re.search(r"\bMF[-_\s]?1\b|\bMINI\s*FACTORY\s*1\b", f_up):
            return "MF1"
        if re.search(r"\bMF[-_\s]?2\b|\bMINI\s*FACTORY\s*2\b", f_up):
            return "MF2"
        if re.search(r"\bMF[-_\s]?3\b|\bMINI\s*FACTORY\s*3\b", f_up):
            return "MF3"
        if re.search(r"\bMACHINING\b", f_up):
            return "Machining"
    return ""


def _is_truthy_flag(val: Any) -> bool:
    s = str(val if val is not None else "").strip().lower()
    return s not in ("", "0", "0.0", "no", "n", "false", "-", "--")


def classify_blue_collar(
    row: Dict[str, Any],
    mapped_mf: str,
    source_type: str,
    unmapped_reason: str = "",
) -> Tuple[int, str]:
    if not mapped_mf:
        return 0, unmapped_reason or ("Unmapped Line Manager" if source_type == "DIRECT" else "Unmapped Cost Centre")

    cat = str(row.get("category") or "").strip().lower()
    dept = str(row.get("department") or "").strip().lower()
    desig = str(row.get("designation") or "").strip().lower()
    grade = str(row.get("grade") or "").strip().lower()
    daily_rep = str(row.get("daily_report") or "").strip().lower()
    sub_cat = str(row.get("sub_category_code") or "").strip().lower()
    nature = str(row.get("nature_of_work") or "").strip().lower()
    skill = str(row.get("skill_type") or "").strip().lower()
    mfg_op = str(row.get("mfg_operation") or "").strip().lower()
    combined = f"{desig} {grade} {daily_rep} {sub_cat} {nature} {skill} {mfg_op}"

    if re.search(r"\b(indirect|staff|management|white[\s-]*collar)\b", cat):
        return 0, f"Category: {row.get('category') or 'Indirect'}"
    if re.search(
        r"\b(hr|human resource|finance|accounts|purchase|supply chain|sales|marketing|it\b|information tech|admin|administration|security|canteen|legal)\b",
        dept,
    ):
        return 0, f"Non-production dept: {row.get('department')}"

    has_shop = bool(re.search(
        r"\b(trainee|operating\s+engineer|operator|technician|helper|fitter|welder|assembler|machinist|worker|contract|casual|apprentice|diploma\s+trainee|det\b|iti\b|toe\b|blue[\s-]*collar|skilled|semi[\s-]*skilled|unskilled|production|assembly|machining)\b",
        combined,
    ))
    has_white = bool(re.search(
        r"\b(manager|gm\b|agm\b|dgm\b|vp\b|director|plant\s*head|executive|officer|clerk|accountant|buyer|planner|coordinator|analyst|engineer)\b",
        f"{desig} {grade}",
    ))
    if has_white and not has_shop:
        return 0, f"White-collar role: {row.get('designation') or row.get('grade')}"

    if source_type == "DIRECT" and cat and not re.search(
        r"\b(direct|contract|casual|trainee|worker|operator)\b", cat
    ):
        return 0, f"Category: {row.get('category')}"

    return 1, "Included"


def classify_attendance_status(row: Dict[str, Any]) -> str:
    shift_code = str(row.get("shift_code") or "").strip().upper()
    remark = str(row.get("remark") or "").strip().lower()

    if shift_code == "WO" or re.search(r"\bday\s*off\b|\bweek(?:ly)?\s*off\b", remark):
        return "WO"
    if "scheduled" in remark:
        return "SCHEDULED"
    if _is_truthy_flag(row.get("lv_day")) or re.search(r"\bleave\b|\b(cl|sl|pl|el|lwp|ml)\b", remark):
        return "LEAVE"
    if _is_truthy_flag(row.get("od_day")) or re.search(r"\bon\s*duty\b|\bod\b", remark):
        return "OD"

    has_punch = bool(str(row.get("in_time") or "").strip() or str(row.get("out_time") or "").strip())
    net_mins = float(row.get("net_mins") or 0)
    if "absent" in remark and not has_punch and net_mins <= 0:
        return "ABSENT"
    if has_punch or net_mins > 0 or _is_truthy_flag(row.get("is_regularized")):
        return "PRESENT"
    if _is_truthy_flag(row.get("comp_off")) or "comp off" in remark:
        return "WO"
    return "ABSENT"


def _interval_overlap(s1: int, e1: int, s2: int, e2: int) -> int:
    return max(0, min(e1, e2) - max(s1, s2))


def _compute_punch_shift_overlaps(in_mins: int, out_mins: int) -> Dict[str, int]:
    start = in_mins
    end = out_mins if out_mins > start else out_mins + 1440
    windows = {
        "A": ((450, 960), (1890, 2400)),
        "B": ((960, 1470), (2400, 2910)),
        "C": ((30, 450), (1470, 1890)),
    }
    return {
        k: sum(_interval_overlap(start, end, ws, we) for ws, we in segs)
        for k, segs in windows.items()
    }


def _default_shift_from_code(shift_code: str) -> str:
    c = str(shift_code or "").strip().upper()
    if c in ("A1", "F3", "F", "1", "FIRST", "G", "GEN"):
        return "A"
    if c in ("S3", "S", "2", "SEC", "SECOND"):
        return "B"
    if c in ("B1", "T3", "T", "3", "3RD", "THIRD"):
        return "C"
    return "A"


def compute_shift_allocation(
    status: str,
    shift_code_raw: str,
    in_time: str,
    out_time: str,
    net_mins: int,
) -> Dict[str, Any]:
    shift_code = str(shift_code_raw or "").strip().upper()
    code_default = _default_shift_from_code(shift_code)

    if status not in ("PRESENT", "OD"):
        return {
            "primary_shift": "NONE" if shift_code == "WO" else code_default,
            "is_12h_shift": 0,
            "shift_equivalent": 0.0,
            "eq_shift_a": 0.0,
            "eq_shift_b": 0.0,
            "eq_shift_c": 0.0,
        }

    if shift_code == "A1":
        return {"primary_shift": "A", "is_12h_shift": 1, "shift_equivalent": 1.5, "eq_shift_a": 1.0, "eq_shift_b": 0.5, "eq_shift_c": 0.0}
    if shift_code == "B1":
        return {"primary_shift": "C", "is_12h_shift": 1, "shift_equivalent": 1.5, "eq_shift_a": 0.0, "eq_shift_b": 0.5, "eq_shift_c": 1.0}

    in_m = parse_time_to_minutes(in_time)
    out_m = parse_time_to_minutes(out_time)
    is_extended_12h = net_mins >= NET_HRS_12H_MINS

    if is_extended_12h:
        if in_m is not None and out_m is not None:
            ov = _compute_punch_shift_overlaps(in_m, out_m)
            ranked = sorted(
                ("A", "B", "C"),
                key=lambda k: (ov[k], 1 if k == code_default else 0),
                reverse=True,
            )
            out = {"A": 0.0, "B": 0.0, "C": 0.0}
            out[ranked[0]] = 1.0
            if ov[ranked[1]] >= 60:
                out[ranked[1]] = 0.5
            else:
                adj = {"A": "B", "B": "C", "C": "B"}
                out[adj[ranked[0]]] = 0.5
            return {
                "primary_shift": ranked[0],
                "is_12h_shift": 1,
                "shift_equivalent": 1.5,
                "eq_shift_a": out["A"],
                "eq_shift_b": out["B"],
                "eq_shift_c": out["C"],
            }
        if code_default == "A":
            return {"primary_shift": "A", "is_12h_shift": 1, "shift_equivalent": 1.5, "eq_shift_a": 1.0, "eq_shift_b": 0.5, "eq_shift_c": 0.0}
        if code_default == "B":
            return {"primary_shift": "B", "is_12h_shift": 1, "shift_equivalent": 1.5, "eq_shift_a": 0.0, "eq_shift_b": 1.0, "eq_shift_c": 0.5}
        return {"primary_shift": "C", "is_12h_shift": 1, "shift_equivalent": 1.5, "eq_shift_a": 0.0, "eq_shift_b": 0.5, "eq_shift_c": 1.0}

    bucket = code_default if code_default in ("A", "B", "C") else "A"
    if in_m is not None and out_m is not None:
        ov = _compute_punch_shift_overlaps(in_m, out_m)
        best = max(("A", "B", "C"), key=lambda k: ov[k])
        if ov[best] >= 240 and ov[best] > ov[bucket] + 120:
            bucket = best
    return {
        "primary_shift": bucket,
        "is_12h_shift": 0,
        "shift_equivalent": 1.0,
        "eq_shift_a": 1.0 if bucket == "A" else 0.0,
        "eq_shift_b": 1.0 if bucket == "B" else 0.0,
        "eq_shift_c": 1.0 if bucket == "C" else 0.0,
    }


def normalize_biometric_row(
    raw: Dict[str, Any],
    source_type: str,
    line_manager_map: Optional[Union[Sequence[Dict[str, Any]], Dict[str, str]]] = None,
) -> Dict[str, Any]:
    emp_no = str(raw.get("emp_no") or "").strip()
    date_iso = str(raw.get("attendance_date") or "").strip()
    cost_centre = str(raw.get("cost_centre") or "").strip()
    line_manager = str(raw.get("line_manager") or "").strip()

    if source_type == "CONTRACT":
        mapped_mf = map_cost_centre_to_mf(
            cost_centre,
            f"{raw.get('division') or ''} {raw.get('work_station') or ''} {raw.get('mfg_operation') or ''}",
        )
        unmapped_reason = "Unmapped Cost Centre"
    elif line_manager_map is not None:
        mapped_mf = resolve_line_manager_mf(line_manager, line_manager_map)
        unmapped_reason = "Unmapped Line Manager" if line_manager else "Missing Line Manager"
    else:
        mapped_mf = map_cost_centre_to_mf(
            cost_centre,
            f"{raw.get('business_area') or ''} {raw.get('userdefined_10') or ''} {raw.get('department') or ''}",
        )
        unmapped_reason = "Unmapped Cost Centre"

    is_bc, reason = classify_blue_collar(raw, mapped_mf, source_type, unmapped_reason)

    net_mins = int(round(float(raw.get("net_mins") or 0)))
    in_time = str(raw.get("in_time") or "").strip()
    out_time = str(raw.get("out_time") or "").strip()
    if net_mins <= 0 and in_time and out_time:
        in_m = parse_time_to_minutes(in_time)
        out_m = parse_time_to_minutes(out_time)
        if in_m is not None and out_m is not None:
            diff = out_m - in_m
            if diff <= 0:
                diff += 1440
            brk = int(round(float(raw.get("break_mins") or 0)))
            if 0 < diff <= 1080:
                net_mins = max(0, diff - brk)

    status = classify_attendance_status({
        "shift_code": raw.get("shift_code"),
        "remark": raw.get("remark"),
        "lv_day": raw.get("lv_day"),
        "od_day": raw.get("od_day"),
        "comp_off": raw.get("comp_off"),
        "in_time": in_time,
        "out_time": out_time,
        "net_mins": net_mins,
        "is_regularized": raw.get("is_regularized"),
    })
    alloc = compute_shift_allocation(status, str(raw.get("shift_code") or ""), in_time, out_time, net_mins)

    loc_desc = str(raw.get("location_description") or "").strip()
    loc_code = str(raw.get("location_code") or "").strip()
    loc_combined = str(raw.get("location") or "").strip() or loc_desc or loc_code
    reg_raw = str(raw.get("is_regularized") or "").strip()

    return {
        "record_key": f"{source_type}::{emp_no}::{date_iso}",
        "source_type": source_type,
        "emp_no": emp_no,
        "name": str(raw.get("name") or "").strip(),
        "attendance_date": date_iso,
        "joined_on": str(raw.get("joined_on") or "").strip(),
        "last_working_day": str(raw.get("last_working_day") or "").strip(),
        "category": str(raw.get("category") or ("Contract" if source_type == "CONTRACT" else "Direct")).strip(),
        "location": loc_combined,
        "location_code": loc_code,
        "location_description": loc_desc,
        "contractor_code": str(raw.get("contractor_code") or "").strip(),
        "contractor_name": str(raw.get("contractor_name") or "").strip(),
        "contract_type": str(raw.get("contract_type") or "").strip(),
        "contract_ref_no": str(raw.get("contract_ref_no") or "").strip(),
        "skill_type": str(raw.get("skill_type") or "").strip(),
        "skill_level": str(raw.get("skill_level") or "").strip(),
        "core_non_core": str(raw.get("core_non_core") or "").strip(),
        "mfg_operation": str(raw.get("mfg_operation") or "").strip(),
        "division": str(raw.get("division") or "").strip(),
        "work_station": str(raw.get("work_station") or "").strip(),
        "cost_code": str(raw.get("cost_code") or "").strip(),
        "cost_centre": cost_centre,
        "mapped_mf": mapped_mf,
        "business_area": str(raw.get("business_area") or "").strip(),
        "grade": str(raw.get("grade") or "").strip(),
        "designation": str(raw.get("designation") or "").strip(),
        "line_manager": line_manager,
        "department": str(raw.get("department") or "").strip(),
        "sub_category_code": str(raw.get("sub_category_code") or "").strip(),
        "daily_report": str(raw.get("daily_report") or "").strip(),
        "monthly_report": str(raw.get("monthly_report") or "").strip(),
        "linewise_report": str(raw.get("linewise_report") or "").strip(),
        "userdefined_10": str(raw.get("userdefined_10") or "").strip(),
        "nature_of_work": str(raw.get("nature_of_work") or "").strip(),
        "shift_code": str(raw.get("shift_code") or "").strip().upper(),
        "shift_name": str(raw.get("shift_name") or "").strip(),
        "in_time": in_time,
        "out_time": out_time,
        "meal_in": str(raw.get("meal_in") or "").strip(),
        "meal_out": str(raw.get("meal_out") or "").strip(),
        "break_mins": max(0, int(round(float(raw.get("break_mins") or 0)))),
        "net_mins": max(0, net_mins),
        "late_in_mins": max(0, int(round(float(raw.get("late_in_mins") or 0)))),
        "early_out_mins": max(0, int(round(float(raw.get("early_out_mins") or 0)))),
        "meal_late_in_mins": max(0, int(round(float(raw.get("meal_late_in_mins") or 0)))),
        "meal_early_out_mins": max(0, int(round(float(raw.get("meal_early_out_mins") or 0)))),
        "overtime_mins": max(0, int(round(float(raw.get("overtime_mins") or 0)))),
        "short_mins": max(0, int(round(float(raw.get("short_mins") or 0)))),
        "comp_off": str(raw.get("comp_off") or "").strip(),
        "lv_day": str(raw.get("lv_day") or "").strip(),
        "od_day": str(raw.get("od_day") or "").strip(),
        "is_regularized": "YES" if reg_raw.upper() == "YES" else reg_raw,
        "punch_source": str(raw.get("punch_source") or "").strip(),
        "remark": str(raw.get("remark") or "").strip(),
        "is_blue_collar": is_bc,
        "exclusion_reason": reason,
        "attendance_status": status,
        **alloc,
    }


def compute_absenteeism_stats(records: Sequence[Dict[str, Any]]) -> Dict[str, Any]:
    present = od = absent = leave = wo = sched = shift_12h = 0
    eq_tot = eq_a = eq_b = eq_c = direct_eq = contract_eq = 0.0
    for r in records:
        st = r.get("attendance_status")
        if st == "PRESENT":
            present += 1
        elif st == "OD":
            od += 1
        elif st == "ABSENT":
            absent += 1
        elif st == "LEAVE":
            leave += 1
        elif st == "WO":
            wo += 1
        elif st == "SCHEDULED":
            sched += 1
        if st in ("PRESENT", "OD"):
            se = float(r.get("shift_equivalent") or 0.0)
            eq_tot += se
            eq_a += float(r.get("eq_shift_a") or 0.0)
            eq_b += float(r.get("eq_shift_b") or 0.0)
            eq_c += float(r.get("eq_shift_c") or 0.0)
            if r.get("is_12h_shift"):
                shift_12h += 1
            if r.get("source_type") == "CONTRACT":
                contract_eq += se
            else:
                direct_eq += se

    eligible = present + od + absent + leave
    absent_total = absent + leave
    abs_pct = round1((absent_total / eligible) * 100.0) if eligible > 0 else 0.0
    return {
        "present_count": present,
        "od_count": od,
        "absent_count": absent,
        "leave_count": leave,
        "wo_count": wo,
        "scheduled_count": sched,
        "eligible_count": eligible,
        "absent_total": absent_total,
        "absenteeism_pct": abs_pct,
        "shift_eq_total": round1(eq_tot),
        "shift_eq_a": round1(eq_a),
        "shift_eq_b": round1(eq_b),
        "shift_eq_c": round1(eq_c),
        "shift_12h_count": shift_12h,
        "physical_present": present + od,
        "direct_eq": round1(direct_eq),
        "contract_eq": round1(contract_eq),
    }


def compute_employee_summaries(records: Sequence[Dict[str, Any]]) -> List[Dict[str, Any]]:
    by_emp: Dict[str, List[Dict[str, Any]]] = {}
    for r in records:
        k = f"{r.get('source_type')}::{r.get('emp_no')}"
        by_emp.setdefault(k, []).append(r)

    out: List[Dict[str, Any]] = []
    for emp_key, lst in by_emp.items():
        lst.sort(key=lambda x: str(x.get("attendance_date") or ""))
        latest = lst[-1]
        present_days = absent_days = leave_days = consec = max_consec = 0
        shift_12 = late_days = reg_days = 0
        last_present = ""
        absent_dates: List[str] = []

        for r in lst:
            st = r.get("attendance_status")
            if st in ("WO", "SCHEDULED"):
                continue
            if st in ("PRESENT", "OD"):
                present_days += 1
                consec = 0
                last_present = str(r.get("attendance_date") or "")
                if r.get("is_12h_shift"):
                    shift_12 += 1
                if int(r.get("late_in_mins") or 0) > 0:
                    late_days += 1
                if r.get("is_regularized") == "YES":
                    reg_days += 1
            else:
                if st == "LEAVE":
                    leave_days += 1
                else:
                    absent_days += 1
                consec += 1
                if consec > max_consec:
                    max_consec = consec
                dt_s = str(r.get("attendance_date") or "")
                if len(dt_s) >= 10:
                    absent_dates.append(f"{dt_s[8:10]}/{dt_s[5:7]}{' (L)' if st == 'LEAVE' else ' (A)'}")

        absent_total = absent_days + leave_days
        eligible = present_days + absent_total
        joined_on = next((str(x.get("joined_on")) for x in lst if x.get("joined_on")), "")
        lwd = next((str(x.get("last_working_day")) for x in reversed(lst) if x.get("last_working_day")), "")
        out.append({
            "emp_key": emp_key,
            "source_type": latest.get("source_type", "DIRECT"),
            "emp_no": latest.get("emp_no", ""),
            "name": latest.get("name", ""),
            "mapped_mf": latest.get("mapped_mf", ""),
            "designation": latest.get("designation", ""),
            "line_manager": latest.get("line_manager", ""),
            "contractor_name": latest.get("contractor_name", ""),
            "skill_type": latest.get("skill_type", ""),
            "category": latest.get("category", ""),
            "joined_on": joined_on,
            "last_working_day": lwd,
            "present_days": present_days,
            "absent_days": absent_days,
            "leave_days": leave_days,
            "absent_total": absent_total,
            "eligible_days": eligible,
            "absenteeism_pct": round1((absent_total / eligible) * 100.0) if eligible > 0 else 0.0,
            "max_consec_absent": max_consec,
            "current_consec_absent": consec,
            "last_present_date": last_present,
            "is_chronic": bool(absent_total >= 3 or max_consec >= 3),
            "absent_dates": absent_dates,
            "shift_12h_days": shift_12,
            "late_in_days": late_days,
            "regularized_days": reg_days,
        })

    out.sort(key=lambda x: (-int(x["is_chronic"]), -x["absent_total"], -x["max_consec_absent"], x["name"]))
    return out


def _read_excel_sheets_raw(raw_bytes: bytes, filename: str) -> List[Tuple[str, List[List[Any]]]]:
    ext = PurePosixPath(str(filename or "file.xlsx")).suffix.lower()
    sheets: List[Tuple[str, List[List[Any]]]] = []
    if ext == ".xls":
        book = xlrd.open_workbook(file_contents=raw_bytes)
        for sname in book.sheet_names():
            sh = book.sheet_by_name(sname)
            aoa: List[List[Any]] = []
            for r in range(sh.nrows):
                row_out: List[Any] = []
                for c in range(sh.ncols):
                    cell = sh.cell(r, c)
                    if cell.ctype == xlrd.XL_CELL_DATE:
                        try:
                            tup = xlrd.xldate_as_tuple(cell.value, book.datemode)
                            if tup[0] == 0 and tup[1] == 0 and tup[2] == 0:
                                row_out.append(dt_time(tup[3], tup[4], tup[5]))
                            else:
                                row_out.append(datetime(*tup))
                        except Exception:
                            row_out.append(cell.value)
                    elif cell.ctype == xlrd.XL_CELL_NUMBER and float(cell.value).is_integer():
                        row_out.append(int(cell.value))
                    else:
                        row_out.append(cell.value)
                aoa.append(row_out)
            sheets.append((sname, aoa))
    else:
        wb = openpyxl.load_workbook(io.BytesIO(raw_bytes), data_only=True, read_only=True)
        try:
            for sname in wb.sheetnames:
                ws = wb[sname]
                aoa = [list(row) for row in ws.iter_rows(values_only=True)]
                sheets.append((sname, aoa))
        finally:
            wb.close()
    return sheets


def _find_biometric_header_row(aoa: List[List[Any]], start_row: int = 0) -> Optional[Tuple[int, Dict[str, int]]]:
    best: Optional[Tuple[int, Dict[str, int], int]] = None
    max_scan = min(start_row + 12, len(aoa))
    for ri in range(start_row, max_scan):
        row = aoa[ri] or []
        norm_headers = [normalize_header_key(cell) for cell in row]
        col_map: Dict[str, int] = {}
        for field, aliases in COLUMN_ALIASES.items():
            idx = next((i for i, h in enumerate(norm_headers) if h and h in aliases), -1)
            if idx == -1:
                idx = next(
                    (
                        i
                        for i, h in enumerate(norm_headers)
                        if h and len(h) >= 6 and any(len(a) >= 6 and (a.startswith(h) or h.startswith(a)) for a in aliases)
                    ),
                    -1,
                )
            if idx != -1:
                col_map[field] = idx

        has_core = (
            "emp_no" in col_map
            and "attendance_date" in col_map
            and ("shift_code" in col_map or "in_time" in col_map or "remark" in col_map)
        )
        score = len(col_map) + (20 if has_core else 0)
        if best is None or score > best[2]:
            best = (ri, col_map, score)

    if best is None or "emp_no" not in best[1] or "attendance_date" not in best[1]:
        return None
    return best[0], best[1]


def _cell_str(row: Sequence[Any], idx: Optional[int]) -> str:
    if idx is None or idx >= len(row):
        return ""
    v = row[idx]
    if v is None:
        return ""
    if isinstance(v, float) and v.is_integer():
        return str(int(v))
    return str(v).strip()


def _cell_time_str(row: Sequence[Any], idx: Optional[int]) -> str:
    if idx is None or idx >= len(row):
        return ""
    v = row[idx]
    if v is None or v == "":
        return ""
    mins = parse_time_to_minutes(v)
    return format_minutes_as_hhmm(mins) if mins is not None else ""


def parse_biometric_excel_bytes(
    raw_bytes: bytes,
    filename: str,
    source_type: str,
    line_manager_map: Optional[Union[Sequence[Dict[str, Any]], Dict[str, str]]] = None,
) -> Dict[str, Any]:
    src = "CONTRACT" if str(source_type or "").upper() == "CONTRACT" else "DIRECT"
    try:
        sheets = _read_excel_sheets_raw(raw_bytes, filename)
    except Exception as exc:
        return {
            "ok": False,
            "error": f"Could not read Excel file: {exc}",
            "source_type": src,
            "records": [],
            "total_rows": 0,
            "parsed_rows": 0,
            "skipped_rows": 0,
            "blue_collar_count": 0,
            "excluded_count": 0,
            "unmapped_cost_centres": [],
            "unmapped_line_managers": [],
            "header_row_index": -1,
            "exclusion_summary": [],
            "min_date": "",
            "max_date": "",
            "matched_headers": [],
            "missing_expected": [],
        }

    picked_aoa: List[List[Any]] = []
    header_match: Optional[Tuple[int, Dict[str, int]]] = None
    preferred_start = 2 if src == "CONTRACT" else 0

    for _, aoa in sheets:
        match = _find_biometric_header_row(aoa, preferred_start)
        if match is None and preferred_start > 0:
            match = _find_biometric_header_row(aoa, 0)
        if match is not None:
            picked_aoa = aoa
            header_match = match
            break

    if header_match is None:
        return {
            "ok": False,
            "error": (
                "Could not locate required CLMS headers (EmpNo, Attendance Date, CostCentre, Shift Code / IN / OUT / Remark). Note: the first 2 rows are ignored automatically."
                if src == "CONTRACT"
                else "Could not locate required biometric headers (EmpNo, Attendance Date, Line Manager, Shift Code / IN / OUT / Remark). Please upload the standard DailyAttendance template."
            ),
            "source_type": src,
            "records": [],
            "total_rows": 0,
            "parsed_rows": 0,
            "skipped_rows": 0,
            "blue_collar_count": 0,
            "excluded_count": 0,
            "unmapped_cost_centres": [],
            "unmapped_line_managers": [],
            "header_row_index": -1,
            "exclusion_summary": [],
            "min_date": "",
            "max_date": "",
            "matched_headers": [],
            "missing_expected": ["EmpNo", "Attendance Date", "Shift Code", "IN", "OUT", "Remark"],
        }

    row_idx, col_map = header_match
    expected_core = (
        ("emp_no", "name", "attendance_date", "cost_centre", "contractor_name", "skill_type", "shift_code", "in_time", "out_time", "net_mins", "remark")
        if src == "CONTRACT"
        else ("emp_no", "name", "attendance_date", "line_manager", "category", "department", "shift_code", "in_time", "out_time", "net_mins", "remark")
    )
    missing_expected = [k for k in expected_core if k not in col_map]

    by_key: Dict[str, Dict[str, Any]] = {}
    unmapped_cc: set[str] = set()
    unmapped_lm: set[str] = set()
    excl_counts: Dict[str, int] = {}
    total_rows = 0
    skipped_rows = 0
    min_date = ""
    max_date = ""

    def _raw_val(row: Sequence[Any], field: str) -> Any:
        i = col_map.get(field)
        return row[i] if (i is not None and i < len(row)) else ""

    for ri in range(row_idx + 1, len(picked_aoa)):
        row = picked_aoa[ri] or []
        emp_no = _cell_str(row, col_map.get("emp_no"))
        date_iso = parse_biometric_date(_raw_val(row, "attendance_date"))
        if not emp_no and not date_iso:
            continue
        total_rows += 1
        if not emp_no or not date_iso:
            skipped_rows += 1
            continue

        raw_row = {
            "sr_no": _cell_str(row, col_map.get("sr_no")),
            "emp_no": emp_no,
            "name": _cell_str(row, col_map.get("name")),
            "attendance_date": date_iso,
            "joined_on": parse_biometric_date(_raw_val(row, "joined_on")),
            "last_working_day": parse_biometric_date(_raw_val(row, "last_working_day")),
            "category": _cell_str(row, col_map.get("category")),
            "location": _cell_str(row, col_map.get("location")),
            "location_code": _cell_str(row, col_map.get("location_code")),
            "location_description": _cell_str(row, col_map.get("location_description")),
            "contractor_code": _cell_str(row, col_map.get("contractor_code")),
            "contractor_name": _cell_str(row, col_map.get("contractor_name")),
            "contract_type": _cell_str(row, col_map.get("contract_type")),
            "contract_ref_no": _cell_str(row, col_map.get("contract_ref_no")),
            "skill_type": _cell_str(row, col_map.get("skill_type")),
            "skill_level": _cell_str(row, col_map.get("skill_level")),
            "core_non_core": _cell_str(row, col_map.get("core_non_core")),
            "mfg_operation": _cell_str(row, col_map.get("mfg_operation")),
            "division": _cell_str(row, col_map.get("division")),
            "work_station": _cell_str(row, col_map.get("work_station")),
            "cost_code": _cell_str(row, col_map.get("cost_code")),
            "cost_centre": _cell_str(row, col_map.get("cost_centre")),
            "business_area": _cell_str(row, col_map.get("business_area")),
            "grade": _cell_str(row, col_map.get("grade")),
            "designation": _cell_str(row, col_map.get("designation")),
            "line_manager": _cell_str(row, col_map.get("line_manager")),
            "department": _cell_str(row, col_map.get("department")),
            "sub_category_code": _cell_str(row, col_map.get("sub_category_code")),
            "daily_report": _cell_str(row, col_map.get("daily_report")),
            "monthly_report": _cell_str(row, col_map.get("monthly_report")),
            "linewise_report": _cell_str(row, col_map.get("linewise_report")),
            "userdefined_10": _cell_str(row, col_map.get("userdefined_10")),
            "nature_of_work": _cell_str(row, col_map.get("nature_of_work")),
            "shift_code": _cell_str(row, col_map.get("shift_code")),
            "shift_name": _cell_str(row, col_map.get("shift_name")),
            "in_time": _cell_time_str(row, col_map.get("in_time")),
            "out_time": _cell_time_str(row, col_map.get("out_time")),
            "meal_in": _cell_time_str(row, col_map.get("meal_in")),
            "meal_out": _cell_time_str(row, col_map.get("meal_out")),
            "break_mins": parse_duration_minutes(_raw_val(row, "break_mins")),
            "net_mins": parse_duration_minutes(_raw_val(row, "net_mins")),
            "late_in_mins": parse_duration_minutes(_raw_val(row, "late_in_mins")),
            "early_out_mins": parse_duration_minutes(_raw_val(row, "early_out_mins")),
            "meal_late_in_mins": parse_duration_minutes(_raw_val(row, "meal_late_in_mins")),
            "meal_early_out_mins": parse_duration_minutes(_raw_val(row, "meal_early_out_mins")),
            "overtime_mins": parse_duration_minutes(_raw_val(row, "overtime_mins")),
            "short_mins": parse_duration_minutes(_raw_val(row, "short_mins")),
            "comp_off": _cell_str(row, col_map.get("comp_off")),
            "lv_day": _cell_str(row, col_map.get("lv_day")),
            "od_day": _cell_str(row, col_map.get("od_day")),
            "is_regularized": _cell_str(row, col_map.get("is_regularized")),
            "punch_source": _cell_str(row, col_map.get("punch_source")),
            "remark": _cell_str(row, col_map.get("remark")),
        }
        rec = normalize_biometric_row(raw_row, src, line_manager_map)
        by_key[rec["record_key"]] = rec
        if not min_date or date_iso < min_date:
            min_date = date_iso
        if not max_date or date_iso > max_date:
            max_date = date_iso

    records = list(by_key.values())
    bc_count = 0
    excl_count = 0
    for r in records:
        if r["is_blue_collar"] == 1:
            bc_count += 1
        else:
            excl_count += 1
            reason = r["exclusion_reason"] or "Excluded"
            excl_counts[reason] = excl_counts.get(reason, 0) + 1
            if not r["mapped_mf"]:
                if r["source_type"] == "CONTRACT" and r["cost_centre"]:
                    unmapped_cc.add(r["cost_centre"])
                if r["source_type"] == "DIRECT" and r["line_manager"]:
                    unmapped_lm.add(r["line_manager"])

    return {
        "ok": True,
        "source_type": src,
        "records": records,
        "total_rows": total_rows,
        "parsed_rows": len(records),
        "skipped_rows": skipped_rows,
        "blue_collar_count": bc_count,
        "excluded_count": excl_count,
        "unmapped_cost_centres": sorted(unmapped_cc),
        "unmapped_line_managers": sorted(unmapped_lm),
        "header_row_index": row_idx,
        "exclusion_summary": sorted(
            [{"reason": k, "count": v} for k, v in excl_counts.items()],
            key=lambda x: -x["count"],
        ),
        "min_date": min_date,
        "max_date": max_date,
        "matched_headers": list(col_map.keys()),
        "missing_expected": missing_expected,
    }
