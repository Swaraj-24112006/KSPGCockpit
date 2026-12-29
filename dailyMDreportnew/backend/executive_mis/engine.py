"""Pure, in-memory analytics engine (1:1 port of server/engine.ts).

Operates strictly on `WorkbookBundle` and plain Python structures — NO DB or disk I/O.
"""
from __future__ import annotations

import calendar as py_calendar
import copy
import math
import re
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta, timezone as dt_timezone
from typing import Any, Callable, Dict, Iterable, List, Optional, Sequence, Tuple

from .constants import (
    EXECUTIVE_VIEWER_ROLE,
    format_period_label,
    format_period_store_label,
    get_plant_today_iso,
    mf_matches,
    normalize_mf_scope_list,
    normalize_mf_short,
    normalize_shift_scope_list,
    shift_matches,
)
from .excel_io import parse_excel_date_to_iso
from .v43_engine import build_inventory_control_payload, build_manpower_calc_payload

INVALID_MF_NAMES = frozenset({
    "", "NAN", "NONE", "NULL", "UNMAPPED", "UNMAPPED MF", "UNASSIGNED",
    "YES", "NO", "TRUE", "FALSE", "0", "1", "-", "TOTAL", "SUBTOTAL",
})

MONTHS_SHORT = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
WEEKDAYS_SHORT = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


@dataclass
class WorkbookBundle:
    """In-memory collection of parsed workbooks for a single reporting period."""

    singletons: Dict[str, Dict[str, Any]] = field(default_factory=dict)
    attendance_files: List[Tuple[str, str, Dict[str, Any]]] = field(default_factory=list)


def is_valid_mf(mf_val: Any) -> bool:
    if mf_val is None:
        return False
    s = str(mf_val).strip()
    if not s or s.upper() in INVALID_MF_NAMES:
        return False
    return True


def find_col(
    headers: Sequence[str],
    candidates: Sequence[str],
    required: bool = False,
    file_label: str = "",
) -> Optional[str]:
    norm_map: Dict[str, str] = {}
    for h in headers:
        key = re.sub(r"\s+", " ", str(h)).strip().lower()
        if key not in norm_map:
            norm_map[key] = h
    for cand in candidates:
        key = re.sub(r"\s+", " ", cand).strip().lower()
        if key in norm_map:
            return norm_map[key]
    for cand in candidates:
        key = re.sub(r"\s+", " ", cand).strip().lower()
        for norm_col, orig_col in norm_map.items():
            if key in norm_col:
                return orig_col
    if required:
        raise ValueError(
            f"Missing column {list(candidates)} in {file_label}. Actual columns: {list(headers)}"
        )
    return None


def clean_part_no(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip().replace("\n", " ")
    if s.endswith(".0") and s.find(".") == len(s) - 2:
        s = s[:-2]
    s = re.sub(r"^0+(?=[1-9])", "", s)
    if s.lower() in (
        "nan", "none", "nat", "", "part no.", "part no", "total",
        "sub total", "subtotal", "product number", "yes", "no",
    ):
        return ""
    return s


def to_float(val: Any) -> float:
    if val is None or val == "":
        return 0.0
    if isinstance(val, bool):
        return 0.0
    if isinstance(val, (int, float)):
        return float(val) if math.isfinite(val) else 0.0
    s = str(val).replace(",", "").replace("%", "").strip()
    if not s:
        return 0.0
    try:
        n = float(s)
        return n if math.isfinite(n) else 0.0
    except ValueError:
        return 0.0


def clean_str(val: Any) -> str:
    if val is None:
        return ""
    s = str(val).strip()
    if s.lower() in ("nan", "none", "nat"):
        return ""
    return s


def format_iso_to_display(iso: str) -> str:
    if not iso or len(iso) < 10:
        return iso
    try:
        y, m, d = (int(x) for x in iso[:10].split("-"))
        return f"{d:02d}-{MONTHS_SHORT[m - 1]}-{y:04d}"
    except Exception:
        return iso


def format_iso_to_short(iso: str, pad_day: bool = True) -> str:
    if not iso or len(iso) < 10:
        return iso
    try:
        _, m, d = (int(x) for x in iso[:10].split("-"))
        d_str = f"{d:02d}" if pad_day else str(d)
        return f"{d_str}-{MONTHS_SHORT[m - 1]}"
    except Exception:
        return iso


def get_iso_weekday(iso: str) -> str:
    if not iso or len(iso) < 10:
        return "Mon"
    try:
        y, m, d = (int(x) for x in iso[:10].split("-"))
        return WEEKDAYS_SHORT[date(y, m, d).weekday()]
    except Exception:
        return "Mon"


def _get_first_sheet_aoa(wb: Optional[Dict[str, Any]]) -> List[List[Any]]:
    if not wb:
        return []
    names = wb.get("SheetNames") or []
    sheets = wb.get("Sheets") or {}
    if not names:
        return []
    return sheets.get(names[0]) or []


def aoa_to_objects(aoa: Sequence[Sequence[Any]], header_row_idx: int) -> Tuple[List[str], List[Dict[str, Any]]]:
    if not aoa or header_row_idx >= len(aoa):
        return [], []
    raw_headers = aoa[header_row_idx] or []
    headers: List[str] = []
    for idx, h in enumerate(raw_headers):
        if h is None or str(h).strip() == "":
            headers.append(f"Unnamed_{idx}")
        elif isinstance(h, (int, float)) and not isinstance(h, bool) and 20000 < h < 90000:
            iso = parse_excel_date_to_iso(h)
            headers.append(iso if iso else str(h).strip())
        else:
            headers.append(str(h).strip())

    rows: List[Dict[str, Any]] = []
    for r_idx in range(header_row_idx + 1, len(aoa)):
        row_arr = aoa[r_idx] or []
        if all(v is None or str(v).strip() == "" for v in row_arr):
            continue
        obj: Dict[str, Any] = {}
        for c_idx, h in enumerate(headers):
            obj[h] = row_arr[c_idx] if c_idx < len(row_arr) else None
        rows.append(obj)
    return headers, rows


def read_workbook_smart_header(
    wb: Optional[Dict[str, Any]],
    expected_keywords: Sequence[str],
    max_scan_rows: int = 30,
) -> Tuple[List[str], List[Dict[str, Any]]]:
    if not wb:
        return [], []
    sheet_names = wb.get("SheetNames") or []
    sheets = wb.get("Sheets") or {}
    if not sheet_names:
        return [], []

    expected_norm = [re.sub(r"\s+", " ", k).strip().lower() for k in expected_keywords]
    for sname in sheet_names:
        aoa = sheets.get(sname) or []
        limit = min(max_scan_rows, len(aoa))
        for r_idx in range(limit):
            row_vals = [
                re.sub(r"\s+", " ", str(v)).strip().lower()
                for v in (aoa[r_idx] or [])
                if v is not None and str(v).strip() != ""
            ]
            matches = sum(
                1 for kw in expected_norm if any(rv == kw or kw in rv for rv in row_vals)
            )
            if matches >= 2:
                return aoa_to_objects(aoa, r_idx)

    return aoa_to_objects(sheets.get(sheet_names[0]) or [], 0)


# ==============================================================================
# SAP GERMANY (CET/CEST) -> IST & 07:30 PRODUCTION-DAY SHIFT ENGINE (v40)
# ==============================================================================
DEFAULT_SHIFT_DAY_START_MIN = 7 * 60 + 30  # 07:30 IST = 450 minutes
DEFAULT_CET_TO_IST_MIN = 4 * 60 + 30       # Winter CET (UTC+1) -> IST (UTC+5:30) = +4:30
DEFAULT_CEST_TO_IST_MIN = 3 * 60 + 30      # Summer CEST (UTC+2) -> IST (UTC+5:30) = +3:30

TZ_SHEET_KEYWORDS = (
    "tz_config", "tz config", "timezone", "time_zone", "time zone", "dst", "offset", "germany"
)


def is_tz_sheet_name(sheet_name: str) -> bool:
    low = re.sub(r"\s+", " ", str(sheet_name or "")).strip().lower()
    return any(k in low for k in TZ_SHEET_KEYWORDS)


def parse_sap_date_value(val: Any) -> Optional[Dict[str, Any]]:
    if val is None or val == "":
        return None
    if isinstance(val, (datetime, date)):
        y, m, d = val.year, val.month, val.day
        if 2000 <= y <= 2100:
            return {"y": y, "m": m, "d": d, "iso": f"{y:04d}-{m:02d}-{d:02d}"}
        return None
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if math.isfinite(val) and 20000 <= val <= 80000:
            iso = parse_excel_date_to_iso(math.floor(val))
            if iso:
                y, m, d = (int(x) for x in iso.split("-"))
                return {"y": y, "m": m, "d": d, "iso": iso}
        return None
    s = str(val).strip()
    if not s or s.lower() in ("nan", "none", "nat", "-"):
        return None
    m_iso = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})", s)
    if m_iso:
        y, mo, d = int(m_iso.group(1)), int(m_iso.group(2)), int(m_iso.group(3))
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return {"y": y, "m": mo, "d": d, "iso": f"{y:04d}-{mo:02d}-{d:02d}"}
    m_dmy = re.match(r"^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})", s)
    if m_dmy:
        d, mo, y = int(m_dmy.group(1)), int(m_dmy.group(2)), int(m_dmy.group(3))
        if y < 100:
            y += 2000
        if 1 <= mo <= 12 and 1 <= d <= 31:
            return {"y": y, "m": mo, "d": d, "iso": f"{y:04d}-{mo:02d}-{d:02d}"}
    fallback = parse_excel_date_to_iso(s)
    if fallback:
        y, mo, d = (int(x) for x in fallback.split("-"))
        return {"y": y, "m": mo, "d": d, "iso": fallback}
    return None


def parse_sap_time_to_seconds(val: Any) -> Optional[int]:
    if val is None or val == "":
        return None
    if isinstance(val, datetime):
        return val.hour * 3600 + val.minute * 60 + val.second
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if not math.isfinite(val):
            return None
        if 0 <= val < 1:
            return int(round(val * 86400)) % 86400
        if val >= 1:
            frac = val - math.floor(val)
            return int(round(frac * 86400)) % 86400
        return None
    s = str(val).strip()
    if not s or s.lower() in ("nan", "none", "nat", "-"):
        return None
    m_hm = re.match(r"^(\d{1,2})[:.](\d{2})(?:[:.](\d{2}))?\s*(AM|PM)?$", s, re.I)
    if m_hm:
        hh = int(m_hm.group(1))
        mi = int(m_hm.group(2))
        ss = int(m_hm.group(3)) if m_hm.group(3) else 0
        ampm = (m_hm.group(4) or "").upper()
        if ampm == "PM" and hh < 12:
            hh += 12
        elif ampm == "AM" and hh == 12:
            hh = 0
        if 0 <= hh <= 23 and 0 <= mi <= 59 and 0 <= ss <= 59:
            return hh * 3600 + mi * 60 + ss
    m_dt = re.search(r"(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?", s, re.I)
    if m_dt:
        hh = int(m_dt.group(1))
        mi = int(m_dt.group(2))
        ss = int(m_dt.group(3)) if m_dt.group(3) else 0
        ampm = (m_dt.group(4) or "").upper()
        if ampm == "PM" and hh < 12:
            hh += 12
        elif ampm == "AM" and hh == 12:
            hh = 0
        if 0 <= hh <= 23 and 0 <= mi <= 59 and 0 <= ss <= 59:
            return hh * 3600 + mi * 60 + ss
    return None


def parse_offset_to_minutes(val: Any) -> Optional[int]:
    if val is None or val == "":
        return None
    if isinstance(val, datetime):
        return val.hour * 60 + val.minute
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if not math.isfinite(val):
            return None
        if 0 < val < 1:
            return int(round(val * 1440))
        if abs(val) <= 14:
            return int(round(val * 60))
        return int(round(val))
    s = re.sub(r"HRS?|H", "", str(val).strip().upper()).strip()
    if not s or s in ("NAN", "NONE", "-"):
        return None
    m_col = re.match(r"^([+-]?)(\d{1,2}):(\d{2})(?::\d{2})?$", s)
    if m_col:
        sign = -1 if m_col.group(1) == "-" else 1
        return sign * (int(m_col.group(2)) * 60 + int(m_col.group(3)))
    try:
        fv = float(s.replace("+", ""))
        if math.isfinite(fv):
            return int(round(fv * 60)) if abs(fv) <= 14 else int(round(fv))
    except ValueError:
        pass
    return None


def _last_sunday_of_month(year: int, month_1_based: int) -> int:
    last_day = py_calendar.monthrange(year, month_1_based)[1]
    dow = date(year, month_1_based, last_day).weekday()  # Mon=0 .. Sun=6
    days_since_sun = (dow + 1) % 7
    return last_day - days_since_sun


def eu_germany_is_cest(y: int, m: int, d: int, secs_of_day: int) -> bool:
    dst_start = datetime(y, 3, _last_sunday_of_month(y, 3), 2, 0, 0, tzinfo=dt_timezone.utc)
    dst_end = datetime(y, 10, _last_sunday_of_month(y, 10), 3, 0, 0, tzinfo=dt_timezone.utc)
    cur = datetime(y, m, d, 0, 0, 0, tzinfo=dt_timezone.utc) + timedelta(seconds=secs_of_day)
    return dst_start <= cur < dst_end


def load_tz_config_from_calendar(wb_cal: Optional[Dict[str, Any]]) -> Dict[str, Any]:
    cfg: Dict[str, Any] = {
        "rules": [],
        "source": "Auto Germany CET/CEST DST",
        "shift_day_start_min": DEFAULT_SHIFT_DAY_START_MIN,
    }
    if not wb_cal:
        return cfg
    sheet_names = wb_cal.get("SheetNames") or []
    sheets = wb_cal.get("Sheets") or {}
    tz_sheet = next((s for s in sheet_names if is_tz_sheet_name(s)), None)
    if not tz_sheet:
        return cfg
    aoa = sheets.get(tz_sheet) or []
    if not aoa:
        return cfg

    headers, rows = aoa_to_objects(aoa, 0)
    c_start = find_col(headers, ["Start_Date", "Start Date", "From Date", "From", "Effective From"])
    c_end = find_col(headers, ["End_Date", "End Date", "To Date", "To", "Effective To"])
    if not (c_start and c_end):
        for ri in range(min(15, len(aoa))):
            vals = [re.sub(r"\s+", " ", str(v or "")).strip().lower() for v in (aoa[ri] or [])]
            if any("start" in x or "from" in x for x in vals) and any("end" in x or "to" in x for x in vals):
                headers, rows = aoa_to_objects(aoa, ri)
                break
        c_start = find_col(headers, ["Start_Date", "Start Date", "From Date", "From", "Effective From"])
        c_end = find_col(headers, ["End_Date", "End Date", "To Date", "To", "Effective To"])
    if not (c_start and c_end):
        return cfg

    c_off_hr = find_col(headers, ["Offset_Hours", "Offset Hours", "Diff_Hours", "Diff Hours", "Add_Hours", "IST_Offset_Hours"])
    c_off_hm = find_col(headers, ["Offset_HHMM", "Offset HH:MM", "Time_Diff", "Time Diff", "Offset", "Difference"])
    c_off_min = find_col(headers, ["Offset_Minutes", "Offset Minutes", "Diff_Minutes"])
    c_utc = find_col(headers, ["SAP_UTC_Offset", "Germany_UTC", "UTC_Offset", "Timezone"])
    c_sh_start = find_col(headers, ["Shift_A_Start", "Shift A Start", "Day_Start", "Prod_Day_Start"])
    c_season = find_col(headers, ["Season", "Timezone", "Label", "Period"])

    rules: List[Dict[str, Any]] = []
    for r in rows:
        sd = parse_sap_date_value(r.get(c_start))
        ed = parse_sap_date_value(r.get(c_end))
        if not sd or not ed:
            continue
        off_min: Optional[int] = None
        if c_off_hr and r.get(c_off_hr) not in (None, ""):
            off_min = parse_offset_to_minutes(r.get(c_off_hr))
        if off_min is None and c_off_hm and r.get(c_off_hm) not in (None, ""):
            off_min = parse_offset_to_minutes(r.get(c_off_hm))
        if off_min is None and c_off_min and r.get(c_off_min) not in (None, ""):
            off_min = parse_offset_to_minutes(r.get(c_off_min))
        if off_min is None and c_utc and r.get(c_utc) not in (None, ""):
            s_utc = str(r.get(c_utc)).strip()
            m_utc = re.search(r"UTC\s*([+-]?\d+(?:\.\d+)?)", s_utc, re.I)
            try:
                utc_hrs = float(m_utc.group(1) if m_utc else s_utc)
                if math.isfinite(utc_hrs):
                    off_min = int(round((5.5 - utc_hrs) * 60))
            except ValueError:
                pass
        if off_min is None:
            continue

        if c_sh_start and r.get(c_sh_start) not in (None, ""):
            sh_secs = parse_sap_time_to_seconds(r.get(c_sh_start))
            if sh_secs is not None:
                cfg["shift_day_start_min"] = sh_secs // 60

        abs_m = abs(off_min)
        sign = "-" if off_min < 0 else "+"
        rules.append({
            "start": sd["iso"],
            "end": ed["iso"],
            "offset_min": off_min,
            "label": clean_str(r.get(c_season)) if c_season else f"{sign}{abs_m // 60}:{abs_m % 60:02d}",
        })

    if rules:
        cfg["rules"] = rules
        cfg["source"] = f"Calendar ({tz_sheet}: {len(rules)} rules)"
    return cfg


def get_germany_to_ist_offset_minutes(
    y: int,
    m: int,
    d: int,
    iso: str,
    secs_of_day: int,
    tz_cfg: Optional[Dict[str, Any]] = None,
) -> int:
    for rule in (tz_cfg or {}).get("rules") or []:
        if rule["start"] <= iso <= rule["end"]:
            return int(rule["offset_min"])
    return DEFAULT_CEST_TO_IST_MIN if eu_germany_is_cest(y, m, d, secs_of_day) else DEFAULT_CET_TO_IST_MIN


def classify_ist_shift(ist_hour: int, ist_min: int) -> str:
    t_min = ist_hour * 60 + ist_min
    if 450 <= t_min < 960:  # 07:30 - 15:59:59
        return "A"
    if t_min >= 960 or t_min < 30:  # 16:00 - 00:29:59
        return "B"
    return "C"  # 00:30 - 07:29:59


# ==============================================================================
# CALENDAR, MB51, MB52 LOADERS
# ==============================================================================
def load_calendar_records(wb_cal: Optional[Dict[str, Any]]) -> Tuple[List[Dict[str, Any]], int]:
    if not wb_cal:
        return [], 25
    sheet_names = wb_cal.get("SheetNames") or []
    sheets = wb_cal.get("Sheets") or {}
    if not sheet_names:
        return [], 25

    non_tz = [s for s in sheet_names if not is_tz_sheet_name(s)]
    ordered = non_tz + [s for s in sheet_names if s not in non_tz]

    headers: List[str] = []
    rows: List[Dict[str, Any]] = []
    for sh in ordered:
        aoa = sheets.get(sh) or []
        if not aoa:
            continue
        h_cand, r_cand = aoa_to_objects(aoa, 0)
        if r_cand and find_col(h_cand, ["Date", "Calendar Date", "Day"]):
            headers, rows = h_cand, r_cand
            break
    if not rows:
        headers, rows = aoa_to_objects(sheets.get(ordered[0]) or [], 0)

    c_date = find_col(headers, ["Date", "Calendar Date", "Day"])
    c_work = find_col(headers, ["Is_Working", "Working Day", "Working", "Status", "Work"])
    c_week = find_col(headers, ["Week no", "Week No", "Week", "Week_No"])
    if not c_date:
        return [], 25

    parsed: List[Dict[str, Any]] = []
    for r in rows:
        d_parsed = parse_sap_date_value(r.get(c_date))
        d_iso = d_parsed["iso"] if d_parsed else parse_excel_date_to_iso(r.get(c_date))
        if not d_iso:
            continue
        is_w = 1
        if c_work:
            raw_w = r.get(c_work)
            if isinstance(raw_w, (int, float)) and not isinstance(raw_w, bool):
                is_w = 1 if raw_w > 0 else 0
            else:
                s_w = str(raw_w or "").strip().lower()
                is_w = 1 if s_w in ("1", "yes", "true", "w", "working") else 0

        wk_no = 0
        if c_week and r.get(c_week) is not None:
            m = re.search(r"(\d+)", str(r.get(c_week)))
            if m:
                wk_no = int(m.group(1))
        if wk_no <= 0:
            day_of_month = int(d_iso.split("-")[2])
            wk_no = (day_of_month - 1) // 7 + 1

        parsed.append({"date": d_iso, "is_working": is_w, "week_no": wk_no})

    parsed.sort(key=lambda x: x["date"])
    cum_work = 0
    records: List[Dict[str, Any]] = []
    for p in parsed:
        cum_work += p["is_working"]
        records.append({
            "date": p["date"],
            "display": format_iso_to_display(p["date"]),
            "short_date": format_iso_to_short(p["date"], pad_day=False),
            "is_working": p["is_working"],
            "week_no": p["week_no"],
            "cum_work_days": cum_work,
        })
    return records, (cum_work if cum_work > 0 else 25)


def load_mb51_records(
    wb_mb51: Optional[Dict[str, Any]],
    tz_cfg: Optional[Dict[str, Any]] = None,
) -> Tuple[List[Dict[str, Any]], Dict[str, Any]]:
    day_start_min = int((tz_cfg or {}).get("shift_day_start_min", DEFAULT_SHIFT_DAY_START_MIN))
    tz_meta: Dict[str, Any] = {
        "used_time_shift": False,
        "tz_source": (tz_cfg or {}).get("source") or "Auto Germany CET/CEST DST",
        "shift_day_start": f"{day_start_min // 60:02d}:{day_start_min % 60:02d}",
        "total_rows": 0,
        "shifted_rows": 0,
        "shift_qty": {"A": 0.0, "B": 0.0, "C": 0.0},
        "cols": {"part": "", "mvt": "", "qty": "", "pstng_date": "", "entry_date": "", "time": "NOT FOUND"},
    }
    if not wb_mb51:
        return [], tz_meta

    aoa = _get_first_sheet_aoa(wb_mb51)
    headers, rows = aoa_to_objects(aoa, 0)
    c_part = find_col(headers, ["Material", "Material Number", "Part Number", "Part #", "Product Number"])
    c_mvt = find_col(headers, ["MvT", "Movement type", "Movement Type", "BWART"])
    if not (c_part and c_mvt):
        headers, rows = read_workbook_smart_header(wb_mb51, ["Material", "MvT", "Posting Date", "Entered on", "Qty"])

    c_part = find_col(headers, ["Material", "Material Number", "Part Number", "Part #", "Product Number"], True, "Mb51.xlsx")
    c_desc = find_col(headers, ["Material Description", "Description", "Product Name"])
    c_mvt = find_col(headers, ["MvT", "Movement type", "Movement Type", "BWART"], True, "Mb51.xlsx")
    c_qty = find_col(headers, ["Qty in unit of entry", "Quantity in UnE", "Qty in Un. of Entry", "Quantity", "Qty"], True, "Mb51.xlsx")
    c_pdate = find_col(headers, ["Posting Date", "Pstng Date", "Pstng Dat", "Doc. Date", "Date"])
    c_ent_on = find_col(headers, ["Entered on", "Entered On", "Entry Date", "Entry Dat", "Created on", "CPUDT"])
    c_ent_at = find_col(
        headers,
        ["Entered at", "Entered At", "Time of Entry", "Time of entry", "Entry Time", "Time", "Created at", "Posting Time", "CPUTM", "Uhrzeit"],
    )

    # Content-sniff fallback if SAP exported a custom header for time column
    if not c_ent_at:
        used_cols = {c for c in (c_part, c_desc, c_mvt, c_qty, c_pdate, c_ent_on) if c}
        for cand_col in headers:
            if cand_col in used_cols:
                continue
            sample_vals = [r.get(cand_col) for r in rows if r.get(cand_col) not in (None, "")][:15]
            if not sample_vals:
                continue
            time_hits = sum(
                1 for sv in sample_vals
                if isinstance(sv, str) and re.match(r"^\s*\d{1,2}:\d{2}(:\d{2})?(\s*(AM|PM))?\s*$", sv, re.I)
            )
            if time_hits >= max(1, len(sample_vals) // 2):
                c_ent_at = cand_col
                break

    tz_meta["cols"] = {
        "part": str(c_part or ""),
        "mvt": str(c_mvt or ""),
        "qty": str(c_qty or ""),
        "pstng_date": str(c_pdate or ""),
        "entry_date": str(c_ent_on or ""),
        "time": str(c_ent_at or "NOT FOUND"),
    }

    if not c_pdate and not c_ent_on:
        raise ValueError(f"Missing Posting Date / Entered on column in Mb51.xlsx. Columns: {', '.join(headers)}")

    result: List[Dict[str, Any]] = []
    used_time_count = 0
    shifted_count = 0

    for r in rows:
        part = clean_part_no(r.get(c_part))
        mvt = int(round(to_float(r.get(c_mvt))))
        if not part or mvt not in (101, 102):
            continue
        raw_q = abs(to_float(r.get(c_qty)))
        qty = -raw_q if mvt == 102 else raw_q
        desc = clean_str(r.get(c_desc)) if c_desc else ""

        p_dt = parse_sap_date_value(r.get(c_pdate)) if c_pdate else None
        e_dt = parse_sap_date_value(r.get(c_ent_on)) if c_ent_on else None
        e_secs = parse_sap_time_to_seconds(r.get(c_ent_at)) if c_ent_at else None

        base_sap_date = e_dt or p_dt
        if not base_sap_date:
            result.append({"part": part, "desc": desc, "mvt": mvt, "qty": qty, "date": "", "shift": "", "ist_dt": "", "shifted": False})
            continue

        if e_secs is not None:
            used_time_count += 1
            off_min = get_germany_to_ist_offset_minutes(
                base_sap_date["y"], base_sap_date["m"], base_sap_date["d"], base_sap_date["iso"], e_secs, tz_cfg
            )
            sap_dt = datetime(base_sap_date["y"], base_sap_date["m"], base_sap_date["d"], tzinfo=dt_timezone.utc) + timedelta(seconds=e_secs)
            ist_dt = sap_dt + timedelta(minutes=off_min)
            prod_dt = ist_dt - timedelta(minutes=day_start_min)
            prod_iso = prod_dt.strftime("%Y-%m-%d")
            ist_str = ist_dt.strftime("%Y-%m-%d %H:%M:%S")
            sh_lbl = classify_ist_shift(ist_dt.hour, ist_dt.minute)
            raw_ref_iso = (p_dt or base_sap_date)["iso"]
            is_shifted = prod_iso != raw_ref_iso
            if is_shifted:
                shifted_count += 1
            tz_meta["shift_qty"][sh_lbl] = round(tz_meta["shift_qty"][sh_lbl] + qty, 2)
            result.append({
                "part": part, "desc": desc, "mvt": mvt, "qty": qty,
                "date": prod_iso, "shift": sh_lbl, "ist_dt": ist_str, "shifted": is_shifted,
            })
        else:
            ref_iso = (p_dt or base_sap_date)["iso"]
            result.append({
                "part": part, "desc": desc, "mvt": mvt, "qty": qty,
                "date": ref_iso, "shift": "", "ist_dt": "", "shifted": False,
            })

    tz_meta["used_time_shift"] = used_time_count > 0
    tz_meta["total_rows"] = len(result)
    tz_meta["shifted_rows"] = shifted_count
    return result, tz_meta


def load_mb52_plant_stock(wb_mb52: Optional[Dict[str, Any]]) -> Dict[str, float]:
    if not wb_mb52:
        return {}
    aoa = _get_first_sheet_aoa(wb_mb52)
    headers, rows = aoa_to_objects(aoa, 0)
    c_part = find_col(headers, ["Material", "Material Number", "Part Number", "Part #", "Product Number"])
    c_unr = find_col(headers, ["Unrestricted", "Unrestricted Use", "Valuated Unrestricted-Use Stock"])
    c_qi = find_col(headers, ["In Quality Insp.", "Quality Inspection", "Qual. Inspection"])
    c_blk = find_col(headers, ["Blocked", "Blocked Stock"])
    if not c_part:
        return {}

    stock_map: Dict[str, float] = {}
    for r in rows:
        part = clean_part_no(r.get(c_part))
        if not part:
            continue
        unr = to_float(r.get(c_unr)) if c_unr else 0.0
        qi = to_float(r.get(c_qi)) if c_qi else 0.0
        blk = to_float(r.get(c_blk)) if c_blk else 0.0
        stock_map[part] = stock_map.get(part, 0.0) + unr + qi + blk
    return stock_map


# ==============================================================================
# PRODUCTION PLAN READER & MERGER
# ==============================================================================
def read_all_production_plan_sheets(wb_plan: Optional[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not wb_plan:
        return []
    expected_norm = ["date", "mini factory", "product number", "product name", "total"]
    consolidated: List[Dict[str, Any]] = []
    sheet_names = wb_plan.get("SheetNames") or []
    sheets = wb_plan.get("Sheets") or {}

    for sheet in sheet_names:
        aoa = sheets.get(sheet) or []
        if not aoa:
            continue
        header_idx: Optional[int] = None
        for r_idx in range(min(25, len(aoa))):
            row_vals = [
                re.sub(r"\s+", " ", str(v)).strip().lower()
                for v in (aoa[r_idx] or [])
                if v is not None and str(v).strip() != ""
            ]
            matches = sum(
                1 for kw in expected_norm if any(rv == kw or kw in rv for rv in row_vals)
            )
            if matches >= 2:
                header_idx = r_idx
                break
        if header_idx is None:
            continue

        headers, rows = aoa_to_objects(aoa, header_idx)
        c_date = find_col(headers, ["Date", "Plan Date", "Posting Date"])
        c_mf = find_col(headers, ["Mini Factory", "Minifactory", "Mini-Factory", "MF", "Plant"])
        c_line = find_col(headers, ["Line", "Production Line"])
        c_part = find_col(headers, ["Product Number", "Part Number", "Part #", "Material Number", "Material"])
        c_name = find_col(headers, ["Product Name / Shifts", "Product Name", "Description", "Products"])
        c_tot = find_col(headers, ["Total", "Production Plan", "Plan", "Plan Qty"])
        if not c_part:
            continue

        def _norm_hdr(col: str) -> str:
            return re.sub(r"[-_\s]+", " ", col).strip().upper()

        c_shift_a = next(
            (c for c in headers if _norm_hdr(c) in ("A", "SHIFT A", "A SHIFT", "SHIFT 1", "1ST SHIFT", "S1", "SHIFT A PLAN", "PLAN A", "SHIFT A QTY")),
            None,
        )
        c_shift_b = next(
            (c for c in headers if _norm_hdr(c) in ("B", "SHIFT B", "B SHIFT", "SHIFT 2", "2ND SHIFT", "S2", "SHIFT B PLAN", "PLAN B", "SHIFT B QTY")),
            None,
        )
        c_shift_c = next(
            (c for c in headers if _norm_hdr(c) in ("C", "SHIFT C", "C SHIFT", "SHIFT 3", "3RD SHIFT", "S3", "SHIFT C PLAN", "PLAN C", "SHIFT C QTY")),
            None,
        )

        last_date_iso = ""
        last_mf = sheet.strip()

        for r in rows:
            part = clean_part_no(r.get(c_part))
            if not part:
                continue

            if c_mf:
                raw_mf = clean_str(r.get(c_mf))
                if is_valid_mf(raw_mf):
                    last_mf = raw_mf
            mf = last_mf if is_valid_mf(last_mf) else sheet.strip()

            if c_date:
                d_iso = parse_excel_date_to_iso(r.get(c_date))
                if d_iso:
                    last_date_iso = d_iso

            s_a = max(0.0, to_float(r.get(c_shift_a))) if c_shift_a else 0.0
            s_b = max(0.0, to_float(r.get(c_shift_b))) if c_shift_b else 0.0
            s_c = max(0.0, to_float(r.get(c_shift_c))) if c_shift_c else 0.0
            sh_sum = s_a + s_b + s_c
            tot_val = max(0.0, to_float(r.get(c_tot))) if c_tot else 0.0
            plan_qty = sh_sum if sh_sum > 0 else tot_val
            if sh_sum == 0 and tot_val > 0:
                s_a = float(round(tot_val * 0.38))
                s_b = float(round(tot_val * 0.35))
                s_c = max(0.0, round(tot_val - s_a - s_b, 2))

            consolidated.append({
                "part": part,
                "mf": mf,
                "line": clean_str(r.get(c_line)) if c_line else "",
                "name": clean_str(r.get(c_name)) if c_name else "",
                "shift_a": round(s_a, 2),
                "shift_b": round(s_b, 2),
                "shift_c": round(s_c, 2),
                "plan_qty": round(plan_qty, 2),
                "date": last_date_iso,
                "source": "EXCEL",
            })
    return consolidated


def merge_production_plan_rows(
    wb_plan: Optional[Dict[str, Any]],
    db_plan_rows: Sequence[Dict[str, Any]],
) -> List[Dict[str, Any]]:
    merged_map: Dict[str, Dict[str, Any]] = {}
    if wb_plan:
        for r in read_all_production_plan_sheets(wb_plan):
            if not r.get("date") or not r.get("part"):
                continue
            k = f"{r['date']}::{r['mf']}::{r['part']}"
            if k in merged_map:
                prev = merged_map[k]
                prev["shift_a"] = round(prev["shift_a"] + r["shift_a"], 2)
                prev["shift_b"] = round(prev["shift_b"] + r["shift_b"], 2)
                prev["shift_c"] = round(prev["shift_c"] + r["shift_c"], 2)
                prev["plan_qty"] = round(prev["plan_qty"] + r["plan_qty"], 2)
            else:
                merged_map[k] = dict(r)

    for dr in db_plan_rows or []:
        date_s = str(dr.get("date") or "").strip()
        mf_s = str(dr.get("mf") or "").strip()
        part_s = str(dr.get("part") or "").strip()
        if not date_s or not mf_s or not part_s:
            continue
        k = f"{date_s}::{mf_s}::{part_s}"
        s_a = round(to_float(dr.get("shift_a")), 2)
        s_b = round(to_float(dr.get("shift_b")), 2)
        s_c = round(to_float(dr.get("shift_c")), 2)
        tot = to_float(dr.get("total_qty", dr.get("plan_qty", 0.0)))
        if tot <= 0 and (s_a + s_b + s_c) > 0:
            tot = round(s_a + s_b + s_c, 2)
        merged_map[k] = {
            "date": date_s,
            "mf": mf_s,
            "line": str(dr.get("line") or mf_s),
            "part": part_s,
            "name": str(dr.get("name") or part_s),
            "shift_a": s_a,
            "shift_b": s_b,
            "shift_c": s_c,
            "plan_qty": round(tot, 2),
            "source": str(dr.get("source") or "MANUAL"),
        }

    return sorted(
        merged_map.values(),
        key=lambda r: (r["date"], r["mf"], r["part"]),
    )


# ==============================================================================
# CRM WEEKLY ROLLOVER ENGINE
# ==============================================================================
def _find_crm_header_and_cols(aoa: Sequence[Sequence[Any]]) -> Dict[str, Any]:
    limit = min(20, len(aoa))
    for r_idx in range(limit):
        row_strs = [
            re.sub(r"\s+", " ", str(v)).strip().lower() if v is not None else ""
            for v in (aoa[r_idx] or [])
        ]
        if any("part no" in c for c in row_strs) and any("description" in c for c in row_strs):
            part_col = next((i for i, c in enumerate(row_strs) if "part no" in c), None)
            desc_col = next((i for i, c in enumerate(row_strs) if "description" in c), None)

            row_type_col: Optional[int] = None
            for check_r in (r_idx, r_idx + 1):
                if check_r < len(aoa):
                    chk_strs = [
                        re.sub(r"\s+", " ", str(v)).strip().lower() if v is not None else ""
                        for v in (aoa[check_r] or [])
                    ]
                    idx = next(
                        (
                            i for i, c in enumerate(chk_strs)
                            if "prodn/ shift" in c or "prodn/shift" in c or ("prodn" in c and "shift" in c)
                        ),
                        None,
                    )
                    if idx is not None:
                        row_type_col = idx
                        break

            wk_cols: Dict[int, int] = {}
            for check_r in (r_idx, r_idx + 1):
                if check_r < len(aoa):
                    chk_strs = [
                        re.sub(r"\s+", " ", str(v)).strip().lower() if v is not None else ""
                        for v in (aoa[check_r] or [])
                    ]
                    for w_num in range(1, 7):
                        prefixes = (f"wk0{w_num}", f"wk{w_num}")
                        for c_i, cell_s in enumerate(chk_strs):
                            if any(cell_s.startswith(p) for p in prefixes) and w_num not in wk_cols:
                                wk_cols[w_num] = c_i
                                break
                if wk_cols:
                    break

            if row_type_col is None and 1 in wk_cols and wk_cols[1] > 0:
                row_type_col = wk_cols[1] - 1

            return {
                "hdr_idx": r_idx,
                "part_col": part_col,
                "desc_col": desc_col,
                "row_type_col": row_type_col,
                "wk_cols": wk_cols,
            }
    return {"hdr_idx": None, "part_col": None, "desc_col": None, "row_type_col": None, "wk_cols": {}}


def _resolve_cutoff_week(
    cal_records: Sequence[Dict[str, Any]],
    ref_date_iso: str,
) -> int:
    date_to_week = {c["date"]: int(c["week_no"]) for c in cal_records if c.get("date")}
    cal_sorted = sorted(
        [c for c in cal_records if int(c.get("week_no", 0)) > 0],
        key=lambda c: c["date"],
    )
    if not cal_sorted:
        return 1
    if ref_date_iso and ref_date_iso in date_to_week and date_to_week[ref_date_iso] > 0:
        return date_to_week[ref_date_iso]
    min_cal = cal_sorted[0]["date"]
    max_cal = cal_sorted[-1]["date"]
    if not ref_date_iso or ref_date_iso < min_cal:
        return min(int(c["week_no"]) for c in cal_sorted)
    if ref_date_iso > max_cal:
        return max(int(c["week_no"]) for c in cal_sorted) + 1
    prior = [c for c in cal_sorted if c["date"] <= ref_date_iso]
    if prior:
        return int(prior[-1]["week_no"])
    return min(int(c["week_no"]) for c in cal_sorted)


def _extract_crm_plan_records(wb_crm: Dict[str, Any]) -> List[Dict[str, Any]]:
    records: List[Dict[str, Any]] = []
    sheet_names = wb_crm.get("SheetNames") or []
    sheets = wb_crm.get("Sheets") or {}

    for sheet_name in sheet_names:
        aoa = sheets.get(sheet_name) or []
        if not aoa:
            continue
        info = _find_crm_header_and_cols(aoa)
        hdr_idx = info["hdr_idx"]
        part_col = info["part_col"]
        desc_col = info["desc_col"]
        row_type_col = info["row_type_col"]
        wk_cols: Dict[int, int] = info["wk_cols"]
        if hdr_idx is None or not wk_cols:
            continue

        line_name = sheet_name.strip()
        current_part = ""
        current_desc = ""
        for r_idx in range(hdr_idx + 1, len(aoa)):
            row = aoa[r_idx] or []
            raw_part = (
                clean_part_no(row[part_col])
                if part_col is not None and part_col < len(row)
                else ""
            )
            raw_desc = (
                re.sub(r"\s+", " ", str(row[desc_col])).strip()
                if desc_col is not None and desc_col < len(row) and row[desc_col] is not None
                else ""
            )
            row_type = (
                str(row[row_type_col]).strip().lower()
                if row_type_col is not None and row_type_col < len(row) and row[row_type_col] is not None
                else ""
            )

            if raw_part:
                current_part = raw_part
                current_desc = raw_desc
            if not current_part:
                continue

            # Strictly use Plan rows, NOT Act or CB rows
            if row_type_col is not None:
                if row_type != "plan":
                    continue
            else:
                if not any(v is not None and str(v).strip().lower() == "plan" for v in row):
                    continue

            base_wk_plans: Dict[int, float] = {}
            for w_num, c_idx in wk_cols.items():
                val = row[c_idx] if c_idx < len(row) else 0.0
                base_wk_plans[w_num] = to_float(val)

            records.append({
                "line": line_name,
                "part": current_part,
                "desc": current_desc,
                "base_wk_plans": base_wk_plans,
            })
    return records


def compute_crm_rollover_data(
    bundle: WorkbookBundle,
    period_ym: str,
    ref_date_iso: Optional[str] = None,
    trigger_source: str = "SYSTEM",
) -> Optional[Dict[str, Any]]:
    wb_crm = bundle.singletons.get("crm")
    wb_cal = bundle.singletons.get("calendar")
    wb_mb51 = bundle.singletons.get("mb51")
    if not wb_crm or not wb_cal or not wb_mb51:
        return None

    cal_records, _ = load_calendar_records(wb_cal)
    if not cal_records:
        return None

    tz_cfg = load_tz_config_from_calendar(wb_cal)
    mb51_rows, _ = load_mb51_records(wb_mb51, tz_cfg)
    valid_dates = sorted({m["date"] for m in mb51_rows if m.get("date")})
    today_iso = ref_date_iso or (valid_dates[-1] if valid_dates else cal_records[0]["date"])

    date_to_week = {c["date"]: int(c["week_no"]) for c in cal_records}
    current_week = _resolve_cutoff_week(cal_records, today_iso)

    actual_wk_map: Dict[str, float] = {}
    actual_day_map: Dict[str, float] = {}
    for m in mb51_rows:
        if not m["date"] or m["date"] > today_iso:
            continue
        w_no = date_to_week.get(m["date"], 0)
        if w_no > 0:
            k = f"{m['part']}::{w_no}"
            actual_wk_map[k] = actual_wk_map.get(k, 0.0) + m["qty"]
        dk = f"{m['part']}::{m['date']}"
        actual_day_map[dk] = actual_day_map.get(dk, 0.0) + m["qty"]

    crm_records = _extract_crm_plan_records(wb_crm)
    all_weeks = sorted({int(c["week_no"]) for c in cal_records if int(c["week_no"]) > 0})
    wk_working_days: Dict[int, int] = {}
    wk_date_ranges: Dict[int, str] = {}
    for w in all_weeks:
        days_in_w = [c for c in cal_records if int(c["week_no"]) == w]
        wk_working_days[w] = sum(int(d["is_working"]) for d in days_in_w)
        if days_in_w:
            wk_date_ranges[w] = f"{format_iso_to_short(days_in_w[0]['date'])} to {format_iso_to_short(days_in_w[-1]['date'])}"

    summary_rows: List[Dict[str, Any]] = []
    daily_plan_rows: List[Dict[str, Any]] = []

    for rec in crm_records:
        row_summary: Dict[str, Any] = {
            "Line": rec["line"],
            "Part no.": rec["part"],
            "Description": rec["desc"],
        }
        prev_delta = 0.0
        tot_base = 0.0
        tot_adj = 0.0
        tot_actual = 0.0

        for w_no in all_weeks:
            base_p = float(rec["base_wk_plans"].get(w_no, 0.0))
            if w_no < current_week:
                carryover = 0.0 if w_no == 1 else prev_delta
                adj_p = base_p + carryover
                act_q = float(actual_wk_map.get(f"{rec['part']}::{w_no}", 0.0))
                raw_delta: Optional[float] = adj_p - act_q
                prev_delta = raw_delta
            elif w_no == current_week:
                carryover = 0.0 if w_no == 1 else prev_delta
                adj_p = base_p + carryover
                act_q = float(actual_wk_map.get(f"{rec['part']}::{w_no}", 0.0))
                raw_delta = adj_p - act_q
                prev_delta = 0.0
            else:
                carryover = 0.0
                adj_p = base_p
                act_q = 0.0
                raw_delta = None
                prev_delta = 0.0

            tot_base += base_p
            tot_adj += adj_p
            if w_no <= current_week:
                tot_actual += act_q

            row_summary[f"W{w_no}_Base_Plan"] = round(base_p, 2)
            row_summary[f"W{w_no}_Carryover"] = round(carryover, 2)
            row_summary[f"W{w_no}_Adj_Plan"] = round(adj_p, 2)
            row_summary[f"W{w_no}_Actual"] = round(act_q, 2) if w_no <= current_week else None
            row_summary[f"W{w_no}_Delta"] = round(raw_delta, 2) if raw_delta is not None else None

            wk_days = [c for c in cal_records if int(c["week_no"]) == w_no]
            n_work = wk_working_days.get(w_no, 0)
            daily_target = (adj_p / n_work) if n_work > 0 else 0.0
            for d_row in wk_days:
                d_plan = daily_target if int(d_row["is_working"]) == 1 else 0.0
                d_act = (
                    float(actual_day_map.get(f"{rec['part']}::{d_row['date']}", 0.0))
                    if d_row["date"] <= today_iso
                    else None
                )
                daily_plan_rows.append({
                    "Line": rec["line"],
                    "Part no.": rec["part"],
                    "Description": rec["desc"],
                    "Date": d_row["date"],
                    "Display_Date": d_row["display"],
                    "Week no": w_no,
                    "Is_Working": d_row["is_working"],
                    "Daily_Adj_Plan": round(d_plan, 2),
                    "Daily_Actual": round(d_act, 2) if d_act is not None else None,
                })

        row_summary["Total_Base_Plan"] = round(tot_base, 2)
        row_summary["Total_Adj_Plan"] = round(tot_adj, 2)
        row_summary["Total_Actual_TD"] = round(tot_actual, 2)
        summary_rows.append(row_summary)

    rollover_weeks = [w for w in all_weeks if w < current_week]
    rolled_over = len(rollover_weeks) > 0
    active_wk_str = f"WK0{current_week}"
    if rolled_over:
        rw_txt = ", ".join(f"WK0{w}" for w in rollover_weeks)
        decision_note = (
            f"Calendar week {active_wk_str} ({format_iso_to_short(today_iso)}) — "
            f"Auto-rolled over delta from {rw_txt} into {active_wk_str}."
        )
    else:
        decision_note = (
            f"Calendar week {active_wk_str} ({format_iso_to_short(today_iso)}) — "
            "Week 1 active; no prior week rollover required yet."
        )

    meta = {
        "period_ym": period_ym,
        "today_date": today_iso,
        "active_week": current_week,
        "rolled_over": rolled_over,
        "rollover_weeks": rollover_weeks,
        "trigger_source": trigger_source,
        "auto_decision": "ROLLOVER_APPLIED" if rolled_over else "WEEK_1_BASE",
        "decision_note": decision_note,
        "weeks": [
            {
                "week_no": w,
                "range": wk_date_ranges.get(w, ""),
                "working_days": wk_working_days.get(w, 0),
            }
            for w in all_weeks
        ],
        "lines": sorted({r["Line"] for r in summary_rows}),
    }

    return {
        "ref_date": today_iso,
        "active_week": current_week,
        "meta": meta,
        "summary_rows": summary_rows,
        "daily_plan_rows": daily_plan_rows,
    }


def build_crm_rollover_payload(
    wb_crm: Optional[Dict[str, Any]],
    cal_records: Sequence[Dict[str, Any]],
    mb51_rows: Sequence[Dict[str, Any]],
    master_map: Dict[str, Dict[str, str]],
    price_map: Dict[str, float],
    default_cutoff_iso: str,
) -> Dict[str, Any]:
    if not wb_crm or not cal_records:
        return {
            "available": False,
            "cutoff_date": default_cutoff_iso,
            "cutoff_week": 1,
            "weeks": [],
            "lines": [],
            "rows": [],
            "daily_plan_map": {},
            "part_meta_map": {},
        }

    date_to_week = {c["date"]: int(c["week_no"]) for c in cal_records}
    all_weeks = sorted({int(c["week_no"]) for c in cal_records if int(c["week_no"]) > 0})
    wk_working_days: Dict[int, int] = {}
    wk_date_ranges: Dict[int, str] = {}
    for w in all_weeks:
        grp = [c for c in cal_records if int(c["week_no"]) == w]
        wk_working_days[w] = sum(int(d["is_working"]) for d in grp)
        if grp:
            wk_date_ranges[w] = f"{format_iso_to_short(grp[0]['date'])} – {format_iso_to_short(grp[-1]['date'])}"

    actual_part_wk: Dict[str, float] = {}
    for m in mb51_rows:
        if default_cutoff_iso and m["date"] and m["date"] > default_cutoff_iso:
            continue
        w_no = date_to_week.get(m["date"], 0)
        if w_no > 0:
            k = f"{m['part']}::{w_no}"
            actual_part_wk[k] = actual_part_wk.get(k, 0.0) + m["qty"]

    cutoff_week = _resolve_cutoff_week(cal_records, default_cutoff_iso)
    raw_items = _extract_crm_plan_records(wb_crm)

    part_grouped: Dict[str, Dict[str, Any]] = {}
    for item in raw_items:
        p = item["part"]
        if p not in part_grouped:
            part_grouped[p] = {
                "line": item["line"],
                "part": p,
                "desc": item["desc"],
                "base_wk_plans": {w: 0.0 for w in all_weeks},
            }
        for w_no, val in item["base_wk_plans"].items():
            part_grouped[p]["base_wk_plans"][w_no] = part_grouped[p]["base_wk_plans"].get(w_no, 0.0) + val

    summary_rows: List[Dict[str, Any]] = []
    daily_crm_plan_map: Dict[str, float] = {}
    crm_part_meta_map: Dict[str, Dict[str, Any]] = {}

    for p in sorted(part_grouped.keys()):
        rec = part_grouped[p]
        line = rec["line"]
        desc = rec["desc"]
        m_info = master_map.get(p) or {"Description": "", "Line": "", "Minifactory": ""}
        mf = m_info.get("Minifactory", "")
        if not is_valid_mf(mf):
            mf = "Machining" if "machining" in line.lower() else (m_info.get("Minifactory") or line)

        u_price = float(price_map.get(p, 0.0))
        prev_delta = 0.0
        tot_base = 0.0
        tot_adj = 0.0
        tot_act = 0.0
        weeks_detail: Dict[str, Dict[str, Any]] = {}

        for w_no in all_weeks:
            base_p = float(rec["base_wk_plans"].get(w_no, 0.0))
            carryover = 0.0 if (w_no == 1 or w_no > cutoff_week) else prev_delta
            adj_p = base_p + carryover
            act_q = float(actual_part_wk.get(f"{p}::{w_no}", 0.0))

            if w_no < cutoff_week:
                raw_delta: Optional[float] = adj_p - act_q
                prev_delta = raw_delta
            elif w_no == cutoff_week:
                raw_delta = adj_p - act_q
                prev_delta = 0.0
            else:
                raw_delta = None
                prev_delta = 0.0

            tot_base += base_p
            tot_adj += adj_p
            if w_no <= cutoff_week:
                tot_act += act_q

            weeks_detail[str(w_no)] = {
                "base": round(base_p, 2),
                "carryover": round(carryover, 2),
                "adj": round(adj_p, 2),
                "act": round(act_q, 2) if w_no <= cutoff_week else None,
                "delta": round(raw_delta, 2) if raw_delta is not None else None,
            }

            wk_days = [c for c in cal_records if int(c["week_no"]) == w_no]
            n_work = wk_working_days.get(w_no, 0)
            daily_target = (adj_p / n_work) if n_work > 0 else 0.0
            for d_row in wk_days:
                d_plan = daily_target if int(d_row["is_working"]) == 1 else 0.0
                dk = f"{d_row['date']}::{p}"
                daily_crm_plan_map[dk] = daily_crm_plan_map.get(dk, 0.0) + d_plan

        crm_part_meta_map[p] = {
            "line": line,
            "mf": mf,
            "desc": desc,
            "tot_base_plan": round(tot_base, 2),
            "tot_adj_plan": round(tot_adj, 2),
        }

        summary_rows.append({
            "line": line,
            "mf": mf,
            "part": p,
            "desc": desc,
            "unit_price": round(u_price, 4),
            "weeks": weeks_detail,
            "tot_base": round(tot_base, 2),
            "tot_adj": round(tot_adj, 2),
            "tot_adj_val": round(tot_adj * u_price, 2),
            "tot_act": round(tot_act, 2),
            "tot_act_val": round(tot_act * u_price, 2),
            "tot_delta": round(tot_adj - tot_act, 2),
        })

    return {
        "available": len(summary_rows) > 0,
        "cutoff_date": default_cutoff_iso,
        "cutoff_week": cutoff_week,
        "weeks": [
            {
                "week_no": w,
                "label": f"WK{w:02d}",
                "range": wk_date_ranges.get(w, ""),
                "working_days": wk_working_days.get(w, 0),
            }
            for w in all_weeks
        ],
        "lines": sorted({r["line"] for r in summary_rows}),
        "rows": summary_rows,
        "daily_plan_map": daily_crm_plan_map,
        "part_meta_map": crm_part_meta_map,
    }


# ==============================================================================
# CRITICAL RMPM PAYLOAD ENGINE
# ==============================================================================
def build_critical_rmpm_payload(
    wb_rmpm: Optional[Dict[str, Any]],
    wb_mb52: Optional[Dict[str, Any]],
    mb51_rows: Sequence[Dict[str, Any]],
    default_cutoff_iso: str,
) -> Dict[str, Any]:
    if not wb_rmpm:
        return {
            "available": False,
            "cutoff_date": default_cutoff_iso,
            "dates": [],
            "weeks": [],
            "suppliers": [],
            "part1": [],
            "part2": [],
            "hyundai": [],
            "solean": [],
        }

    mb52_stock_map = load_mb52_plant_stock(wb_mb52)
    actual_day_map: Dict[str, float] = {}
    for m in mb51_rows:
        if not m.get("date"):
            continue
        k = f"{m['part']}::{m['date']}"
        actual_day_map[k] = actual_day_map.get(k, 0.0) + m["qty"]

    s1_headers, s1_rows = read_workbook_smart_header(wb_rmpm, ["Part Number", "Supplier", "Plant Stock"])

    date_cols: List[Dict[str, str]] = []
    week_meta_map: Dict[str, Dict[str, Any]] = {}
    for col in s1_headers:
        d_iso = parse_excel_date_to_iso(col)
        if d_iso and int(d_iso[:4]) >= 2020:
            d_short = format_iso_to_short(d_iso, pad_day=True)
            d_wd = get_iso_weekday(d_iso)
            day_num = int(d_iso.split("-")[2])
            w_num = (day_num - 1) // 7 + 1
            w_id = f"W{w_num}"
            date_cols.append({
                "orig_col": col,
                "d_iso": d_iso,
                "d_short": d_short,
                "d_wd": d_wd,
                "w_id": w_id,
            })
            if w_id not in week_meta_map:
                week_meta_map[w_id] = {
                    "id": w_id,
                    "label": f"Week {w_num}",
                    "start_short": d_short,
                    "end_short": d_short,
                    "dates": [],
                }
            week_meta_map[w_id]["end_short"] = d_short
            week_meta_map[w_id]["dates"].append(d_iso)

    weeks_list = []
    for w_id in sorted(week_meta_map.keys(), key=lambda x: int(x[1:])):
        wm = week_meta_map[w_id]
        wm["range_label"] = f"{wm['label']} ({wm['start_short']} – {wm['end_short']})"
        weeks_list.append(wm)

    cutoff_iso = default_cutoff_iso or (date_cols[-1]["d_iso"] if date_cols else "")

    c_sr = find_col(s1_headers, ["Sr. No", "Sr", "S.No"])
    c_pno = find_col(s1_headers, ["Part Number", "Part #", "Material"])
    c_desc = find_col(s1_headers, ["Part Description", "Description", "Part Name"])
    c_supp = find_col(s1_headers, ["Supplier"])
    c_proj = find_col(s1_headers, ["Project"])
    c_comm = find_col(s1_headers, ["Month Commitment", "Commitment"])
    c_stk = find_col(s1_headers, ["Plant Stock", "Stock"])
    c_sub = find_col(s1_headers, ["Stock / Sub-Note", "Sub-Note", "Sub Note"])
    c_rem = find_col(s1_headers, ["Remark", "Status"])
    c_reas = find_col(s1_headers, ["Reason"])
    c_act = find_col(s1_headers, ["Action Plan", "Action"])
    c_resp = find_col(s1_headers, ["Responsible / Support", "Responsible"])

    part1_items: List[Dict[str, Any]] = []
    if c_pno:
        for idx, r in enumerate(s1_rows):
            pno = clean_part_no(r.get(c_pno))
            if not pno:
                continue
            low_p = pno.lower()
            if "critical" in low_p or "solean" in low_p or "hyundai" in low_p:
                continue

            sr_no = int(round(to_float(r.get(c_sr)))) if (c_sr and r.get(c_sr) is not None) else idx + 1
            desc = clean_str(r.get(c_desc)) if c_desc else ""
            supp = clean_str(r.get(c_supp)) if c_supp else ""
            proj = clean_str(r.get(c_proj)) if c_proj else ""

            sheet_stock = to_float(r.get(c_stk)) if c_stk else 0.0
            has_mb52 = pno in mb52_stock_map
            stock = mb52_stock_map[pno] if has_mb52 else sheet_stock
            stock_src = "MB52" if has_mb52 else "Input"

            subnote = clean_str(r.get(c_sub)) if c_sub else ""
            remark = clean_str(r.get(c_rem)) if c_rem else "Monitor"
            reason = clean_str(r.get(c_reas)) if c_reas else ""
            action = clean_str(r.get(c_act)) if c_act else ""
            resp = clean_str(r.get(c_resp)) if c_resp else ""

            daily_series: List[Dict[str, Any]] = []
            week_agg: Dict[str, Dict[str, Any]] = {
                w["id"]: {"week_id": w["id"], "plan": 0.0, "actual": 0.0, "has_elapsed": False, "cum_var": 0.0}
                for w in weeks_list
            }

            cum_short_excess = 0.0
            tot_plan_month = 0.0
            plan_td = 0.0
            actual_td = 0.0
            tot_actual_month = 0.0

            for dc in date_cols:
                p_q = to_float(r.get(dc["orig_col"]))
                a_q = float(actual_day_map.get(f"{pno}::{dc['d_iso']}", 0.0))
                is_elapsed = (not cutoff_iso) or (dc["d_iso"] <= cutoff_iso)

                tot_plan_month += p_q
                tot_actual_month += a_q
                if is_elapsed:
                    plan_td += p_q
                    actual_td += a_q
                    cum_short_excess += a_q - p_q
                else:
                    cum_short_excess += 0.0 - p_q

                daily_series.append({
                    "date": dc["d_iso"],
                    "short_date": dc["d_short"],
                    "weekday": dc["d_wd"],
                    "week_id": dc["w_id"],
                    "is_sunday": dc["d_wd"].lower().startswith("sun"),
                    "is_elapsed": is_elapsed,
                    "plan": round(p_q, 2),
                    "actual": round(a_q, 2) if is_elapsed else None,
                    "cum_var": round(cum_short_excess, 2),
                })

                wa = week_agg[dc["w_id"]]
                wa["plan"] += p_q
                if is_elapsed:
                    wa["actual"] += a_q
                    wa["has_elapsed"] = True
                wa["cum_var"] = round(cum_short_excess, 2)

            weekly_series = [
                {
                    "week_id": w["id"],
                    "plan": round(week_agg[w["id"]]["plan"], 2),
                    "actual": round(week_agg[w["id"]]["actual"], 2) if week_agg[w["id"]]["has_elapsed"] else None,
                    "cum_var": week_agg[w["id"]]["cum_var"],
                }
                for w in weeks_list
            ]

            comm_val = to_float(r.get(c_comm)) if c_comm else tot_plan_month
            if comm_val <= 0:
                comm_val = tot_plan_month

            adherence_pct = (actual_td / plan_td) * 100.0 if plan_td > 0 else (100.0 if actual_td > 0 else 0.0)
            avg_daily_req = tot_plan_month / 25.0 if tot_plan_month > 0 else 0.0
            coverage_days = (stock / avg_daily_req) if avg_daily_req > 0 else 99.0

            part1_items.append({
                "sr": sr_no,
                "part": pno,
                "desc": desc,
                "supplier": supp,
                "project": proj,
                "commitment": round(comm_val, 2),
                "stock": round(stock, 2),
                "stock_src": stock_src,
                "subnote": subnote,
                "remark": remark or ("Critical" if coverage_days < 3 else "Monitor"),
                "reason": reason,
                "action": action,
                "responsible": resp,
                "tot_plan": round(tot_plan_month, 2),
                "plan_td": round(plan_td, 2),
                "actual_td": round(actual_td, 2),
                "tot_actual": round(tot_actual_month, 2),
                "var_td": round(actual_td - plan_td, 2),
                "adherence_pct": round(adherence_pct, 1),
                "coverage_days": round(coverage_days, 1),
                "weekly": weekly_series,
                "daily": daily_series,
            })

    sheet_names = wb_rmpm.get("SheetNames") or []
    sheets = wb_rmpm.get("Sheets") or {}

    # Sheet 2: Additional_Critical_Parts
    s2_name = next((s for s in sheet_names if "additional" in s.lower()), sheet_names[1] if len(sheet_names) > 1 else None)
    part2_items: List[Dict[str, Any]] = []
    if s2_name and s2_name in sheets:
        aoa2 = sheets[s2_name] or []
        hdr2 = 2 if len(aoa2) > 2 else 0
        h2, r2 = aoa_to_objects(aoa2, hdr2)
        c2_pno = find_col(h2, ["Part Number", "Part #"])
        c2_desc = find_col(h2, ["Part Description", "Description"])
        c2_supp = find_col(h2, ["Supplier"])
        c2_stk = find_col(h2, ["Current Stock", "Stock"])
        c2_eta = find_col(h2, ["ETA / Supply Status & Remarks", "ETA", "Remarks"])
        c2_st = find_col(h2, ["Status"])
        if c2_pno:
            for idx, row in enumerate(r2):
                pno = clean_part_no(row.get(c2_pno))
                if not pno:
                    continue
                sheet_stk = to_float(row.get(c2_stk)) if c2_stk else 0.0
                has_mb52 = pno in mb52_stock_map
                final_stk = mb52_stock_map[pno] if has_mb52 else sheet_stk
                part2_items.append({
                    "sr": idx + 1,
                    "part": pno,
                    "desc": clean_str(row.get(c2_desc)) if c2_desc else "",
                    "supplier": clean_str(row.get(c2_supp)) if c2_supp else "",
                    "stock": round(final_stk, 2),
                    "stock_src": "MB52" if has_mb52 else "Input",
                    "eta": clean_str(row.get(c2_eta)) if c2_eta else "",
                    "status": clean_str(row.get(c2_st)) if c2_st else "Critical",
                })

    # Sheet 3: Hyundai_Stock
    s3_name = next((s for s in sheet_names if "hyundai" in s.lower()), sheet_names[2] if len(sheet_names) > 2 else None)
    hyundai_items: List[Dict[str, Any]] = []
    if s3_name and s3_name in sheets:
        aoa3 = sheets[s3_name] or []
        hdr3 = 2 if len(aoa3) > 2 else 0
        h3, r3 = aoa_to_objects(aoa3, hdr3)
        c3_proj = find_col(h3, ["Project / Customer", "Project", "Customer"])
        c3_hmi = find_col(h3, ["HMI / Hitro Stock", "HMI/Hitro Stock", "HMI"])
        c3_trn = find_col(h3, ["Transit Stock", "Transit"])
        c3_req = find_col(h3, ["Daily Requirement", "Requirement"])
        if c3_hmi:
            for row in r3:
                proj = clean_str(row.get(c3_proj)) if c3_proj else "Hyundai"
                if not proj or "threshold" in proj.lower():
                    continue
                hmi = to_float(row.get(c3_hmi))
                trn = to_float(row.get(c3_trn)) if c3_trn else 0.0
                req = to_float(row.get(c3_req)) if c3_req else 720.0
                if hmi == 0 and trn == 0:
                    continue
                tot = hmi + trn
                hmi_days = round(hmi / req, 2) if req > 0 else 0.0
                trn_days = round(trn / req, 2) if req > 0 else 0.0
                tot_days = round(tot / req, 2) if req > 0 else 0.0
                alert = "Red" if tot_days < 6.5 else ("Yellow" if tot_days <= 8.0 else "Green")
                hyundai_items.append({
                    "project": proj,
                    "hmi_stock": round(hmi, 2),
                    "transit_stock": round(trn, 2),
                    "total_stock": round(tot, 2),
                    "daily_req": round(req, 2),
                    "hmi_days": hmi_days,
                    "transit_days": trn_days,
                    "total_days": tot_days,
                    "alert": alert,
                })

    # Sheet 4: Solean_Stock
    s4_name = next((s for s in sheet_names if "solean" in s.lower()), sheet_names[3] if len(sheet_names) > 3 else None)
    solean_items: List[Dict[str, Any]] = []
    if s4_name and s4_name in sheets:
        aoa4 = sheets[s4_name] or []
        hdr4 = 2 if len(aoa4) > 2 else 0
        h4, r4 = aoa_to_objects(aoa4, hdr4)
        c4_supp = find_col(h4, ["Supplier"])
        c4_part = find_col(h4, ["Part / Item", "Part", "Item"])
        c4_stk = find_col(h4, ["Stock at Solean", "Stock"])
        c4_rec = find_col(h4, ["Monthly Receipt", "Receipt"])
        c4_rem = find_col(h4, ["Remarks", "Remark"])
        if c4_part:
            for row in r4:
                item_name = clean_str(row.get(c4_part))
                if not item_name:
                    continue
                stk = to_float(row.get(c4_stk)) if c4_stk else 0.0
                rec = to_float(row.get(c4_rec)) if c4_rec else 0.0
                solean_items.append({
                    "supplier": clean_str(row.get(c4_supp)) if c4_supp else "SOLEAN",
                    "item": item_name,
                    "stock_at_solean": round(stk, 2),
                    "monthly_receipt": round(rec, 2),
                    "total_available": round(stk + rec, 2),
                    "remarks": clean_str(row.get(c4_rem)) if c4_rem else "",
                })

    return {
        "available": True,
        "cutoff_date": cutoff_iso,
        "dates": [
            {
                "iso": d["d_iso"],
                "short": d["d_short"],
                "weekday": d["d_wd"],
                "week_id": d["w_id"],
                "is_sun": d["d_wd"].lower().startswith("sun"),
            }
            for d in date_cols
        ],
        "weeks": weeks_list,
        "suppliers": sorted({x["supplier"] for x in part1_items if x.get("supplier")}),
        "part1": part1_items,
        "part2": part2_items,
        "hyundai": hyundai_items,
        "solean": solean_items,
    }


# ==============================================================================
# MANPOWER ATTENDANCE & ABSENTEEISM ENGINE
# ==============================================================================
def mp_strict_folder_unit(folder_name: str, file_name: str = "") -> str:
    comb = f"{folder_name} {file_name}".upper()
    if "MACHINING" in comb or "M/C" in comb or re.search(r"\bMC\b", comb):
        return "Machining"
    if "MF1" in comb or re.search(r"\bM1\b", comb) or "MINI FACTORY 1" in comb or "MINIFACTORY 1" in comb:
        return "MF1"
    if "MF2" in comb or re.search(r"\bM2\b", comb) or "MINI FACTORY 2" in comb or "MINIFACTORY 2" in comb:
        return "MF2"
    if "MF3" in comb or re.search(r"\bM3\b", comb) or "MINI FACTORY 3" in comb or "MINIFACTORY 3" in comb:
        return "MF3"
    f_clean = (folder_name or "").strip()
    return f_clean if (f_clean and f_clean.lower() != "manpower data") else "MF1"


def mp_parse_code(raw_val: Any) -> Optional[Dict[str, str]]:
    if raw_val is None:
        return None
    s = str(raw_val).strip().upper()
    if not s or s in ("NAN", "NONE", "NAT", "-"):
        return None
    if s.endswith(".0"):
        s = s[:-2]

    if s in ("OFF", "WO", "WEEK OFF", "WEEKLY OFF", "HOLIDAY", "H"):
        return {"status": "OFF", "shift": "OFF", "raw": s}
    if s in ("1", "S1", "SHIFT 1", "SHIFT A"):
        return {"status": "PRESENT", "shift": "Shift A (1st)", "raw": s}
    if s in ("2", "S2", "SHIFT 2", "SHIFT B"):
        return {"status": "PRESENT", "shift": "Shift B (2nd)", "raw": s}
    if s in ("3", "S3", "SHIFT 3", "SHIFT C"):
        return {"status": "PRESENT", "shift": "Shift C (3rd)", "raw": s}
    if s in ("P", "PRESENT", "G", "GEN", "GENERAL"):
        return {"status": "PRESENT", "shift": "General", "raw": s}

    if s in ("A1", "AB1"):
        return {"status": "ABSENT", "shift": "Shift A (1st)", "raw": s}
    if s in ("A2", "AB2"):
        return {"status": "ABSENT", "shift": "Shift B (2nd)", "raw": s}
    if s in ("A3", "AB3"):
        return {"status": "ABSENT", "shift": "Shift C (3rd)", "raw": s}
    if s in ("A", "AB", "ABS", "ABSENT", "UA"):
        return {"status": "ABSENT", "shift": "General", "raw": s}

    if s in ("L1", "PL1", "CL1", "SL1"):
        return {"status": "LEAVE", "shift": "Shift A (1st)", "raw": s}
    if s in ("L2", "PL2", "CL2", "SL2"):
        return {"status": "LEAVE", "shift": "Shift B (2nd)", "raw": s}
    if s in ("L3", "PL3", "CL3", "SL3"):
        return {"status": "LEAVE", "shift": "Shift C (3rd)", "raw": s}
    if s in ("L", "PL", "CL", "SL", "CO", "COMP-OFF", "COMPOFF", "LEAVE", "EL", "ML"):
        return {"status": "LEAVE", "shift": "General", "raw": s}
    return None


def load_manpower_requirement_daily(wb_req: Optional[Dict[str, Any]]) -> Dict[str, Dict[str, float]]:
    result: Dict[str, Dict[str, float]] = {}
    if not wb_req:
        return result

    month_names_map = {
        "jan": "01", "feb": "02", "mar": "03", "apr": "04", "may": "05", "jun": "06",
        "jul": "07", "aug": "08", "sep": "09", "oct": "10", "nov": "11", "dec": "12",
    }
    sheet_names = wb_req.get("SheetNames") or []
    sheets = wb_req.get("Sheets") or {}

    for sh in sheet_names:
        aoa = sheets.get(sh) or []
        if not aoa:
            continue
        hdr_row: Optional[int] = None
        col_to_months: Dict[int, Tuple[str, str]] = {}

        for ri in range(min(12, len(aoa))):
            found: Dict[int, Tuple[str, str]] = {}
            row_arr = aoa[ri] or []
            for ci, val in enumerate(row_arr):
                if val is None:
                    continue
                low = str(val).strip().lower()
                m_abbr = low[:3]
                if m_abbr in month_names_map and not low.startswith("mon"):
                    yr_match = re.search(r"(20\d{2})", low)
                    ym_exact = f"{yr_match.group(1)}-{month_names_map[m_abbr]}" if yr_match else ""
                    found[ci] = (month_names_map[m_abbr], ym_exact)
            if found:
                hdr_row = ri
                col_to_months = found
                break

        if hdr_row is None:
            continue

        for ri in range(hdr_row + 1, len(aoa)):
            row_arr = aoa[ri] or []
            lbl = ""
            for ci in range(min(3, len(row_arr))):
                if row_arr[ci] is not None and str(row_arr[ci]).strip():
                    lbl = str(row_arr[ci]).strip()
                    break
            if not lbl or lbl.lower() in (
                "no of days", "no. of days", "shared", "dps", "total", "requirement", "month", "mini factory"
            ):
                continue
            u_name = mp_strict_folder_unit("", lbl)
            for ci, (m_num, ym_exact) in col_to_months.items():
                val = row_arr[ci] if ci < len(row_arr) else 0
                v_num = to_float(val)
                if v_num > 0:
                    result.setdefault(f"M_{m_num}", {})[u_name] = v_num
                    if ym_exact:
                        result.setdefault(ym_exact, {})[u_name] = v_num
    return result


def build_manpower_payload(
    bundle: WorkbookBundle,
    period_ym: str,
    manpower_actions_map: Dict[str, Dict[str, str]],
    cal_records: Sequence[Dict[str, Any]],
    default_cutoff_iso: str = "",
) -> Dict[str, Any]:
    cur_year = period_ym[:4] if len(period_ym) >= 4 else "2026"
    cur_month_ym = period_ym

    cal_work_days_by_ym: Dict[str, int] = {}
    for c in cal_records or []:
        d = str(c.get("date") or "")
        if len(d) >= 7:
            ym = d[:7]
            cal_work_days_by_ym[ym] = cal_work_days_by_ym.get(ym, 0) + (1 if int(c.get("is_working", 0)) else 0)

    req_by_month = load_manpower_requirement_daily(bundle.singletons.get("manpower_req"))

    if not bundle.attendance_files:
        return {
            "available": False,
            "folder_path": f"{format_period_label(period_ym)} Manpower Store",
            "cutoff_date": default_cutoff_iso,
            "default_year": cur_year,
            "default_month": cur_month_ym,
            "years": [cur_year],
            "months": [cur_month_ym],
            "units": [],
            "shifts": [],
            "categories": [],
            "dates": [],
            "records": [],
            "employees": [],
            "requirements_by_month": req_by_month,
            "working_days_by_month": cal_work_days_by_ym or {cur_month_ym: 27},
        }

    daily_events: List[Dict[str, Any]] = []
    emp_profiles: Dict[str, Dict[str, Any]] = {}

    for folder_lbl, fn, wb in bundle.attendance_files:
        unit_name = mp_strict_folder_unit(folder_lbl, fn)
        sheet_names = wb.get("SheetNames") or []
        sheets = wb.get("Sheets") or {}

        for sh in sheet_names:
            aoa = sheets.get(sh) or []
            if not aoa:
                continue
            hdr_idx: Optional[int] = None
            for ri in range(min(15, len(aoa))):
                row_arr = aoa[ri] or []
                vals = [
                    re.sub(r"\s+", " ", str(v)).strip().lower()
                    for v in row_arr
                    if v is not None and str(v).strip() != ""
                ]
                has_emp = any(
                    k in x for x in vals for k in ("emp", "s.no", "sr", "manpower", "name")
                )
                has_dt = any(
                    bool(parse_excel_date_to_iso(v))
                    or any(k in str(v).lower() for k in ("202", "dec", "nov", "-26"))
                    for v in row_arr
                    if v is not None
                )
                if has_emp and has_dt:
                    hdr_idx = ri
                    break
            if hdr_idx is None:
                continue

            headers, rows = aoa_to_objects(aoa, hdr_idx)
            c_emp = find_col(headers, ["Emp. No.", "Emp No", "Emp. No", "Employee No", "Emp Code", "ID"])
            c_cat = find_col(headers, ["Category", "Emp Category", "Type", "Designation", "Grade", "Roll"])
            c_name = find_col(headers, ["Employee Name", "Manpower List", "Name"]) or (headers[2] if len(headers) > 2 else None)

            date_cols: List[Dict[str, str]] = []
            for col in headers:
                d_iso = parse_excel_date_to_iso(col)
                if d_iso and int(d_iso[:4]) >= 2020:
                    date_cols.append({
                        "orig_col": col,
                        "d_iso": d_iso,
                        "d_short": format_iso_to_short(d_iso, pad_day=True),
                        "d_wd": get_iso_weekday(d_iso),
                        "d_yr": d_iso[:4],
                        "d_ym": d_iso[:7],
                    })
            if not date_cols:
                continue

            for idx_r, r in enumerate(rows):
                raw_emp = r.get(c_emp) if c_emp else None
                emp_no = re.sub(r"\.0$", "", str(raw_emp).strip()) if raw_emp is not None and str(raw_emp).strip() else f"{unit_name}_{idx_r + 1}"
                emp_name = str(r.get(c_name)).strip() if (c_name and r.get(c_name) is not None) else ""
                if not emp_name or emp_name.lower() in ("nan", "none", "total", "sub total", "subtotal", "grand total"):
                    continue
                if emp_no.lower() in ("total", "s.no", "emp. no."):
                    continue

                emp_cat = clean_str(r.get(c_cat)) if c_cat else ""
                if not emp_cat:
                    emp_cat = "On-Roll"

                emp_uid = f"{unit_name}::{emp_no}"
                if emp_uid not in emp_profiles:
                    emp_profiles[emp_uid] = {
                        "uid": emp_uid,
                        "unit": unit_name,
                        "emp_no": emp_no,
                        "name": emp_name,
                        "category": emp_cat,
                        "timeline": {},
                    }

                for dc in date_cols:
                    parsed_cell = mp_parse_code(r.get(dc["orig_col"]))
                    if not parsed_cell:
                        continue
                    emp_profiles[emp_uid]["timeline"][dc["d_iso"]] = {
                        "date": dc["d_iso"],
                        "short": dc["d_short"],
                        "weekday": dc["d_wd"],
                        "year": dc["d_yr"],
                        "month": dc["d_ym"],
                        "status": parsed_cell["status"],
                        "shift": parsed_cell["shift"],
                        "raw": parsed_cell["raw"],
                    }
                    daily_events.append({
                        "date": dc["d_iso"],
                        "short": dc["d_short"],
                        "weekday": dc["d_wd"],
                        "year": dc["d_yr"],
                        "month": dc["d_ym"],
                        "unit": unit_name,
                        "emp_no": emp_no,
                        "name": emp_name,
                        "category": emp_cat,
                        "shift": parsed_cell["shift"],
                        "status": parsed_cell["status"],
                        "raw": parsed_cell["raw"],
                    })

    all_dates_meta: Dict[str, Dict[str, str]] = {}
    for ev in daily_events:
        if ev["date"] not in all_dates_meta:
            all_dates_meta[ev["date"]] = {
                "date": ev["date"],
                "short": ev["short"],
                "weekday": ev["weekday"],
                "year": ev["year"],
                "month": ev["month"],
            }
    sorted_dates = [all_dates_meta[d] for d in sorted(all_dates_meta.keys())]
    years_avail = sorted({d["year"] for d in sorted_dates})
    months_avail = sorted({d["month"] for d in sorted_dates})

    employee_list: List[Dict[str, Any]] = []
    for prof in sorted(emp_profiles.values(), key=lambda x: (x["unit"], x["emp_no"])):
        tl = prof["timeline"]
        ordered_days = [tl[d["date"]] for d in sorted_dates if d["date"] in tl]
        present_d = sum(1 for x in ordered_days if x["status"] == "PRESENT")
        leave_d = sum(1 for x in ordered_days if x["status"] == "LEAVE")
        absent_d = sum(1 for x in ordered_days if x["status"] == "ABSENT")
        off_d = sum(1 for x in ordered_days if x["status"] == "OFF")

        max_consec_abs = 0
        cur_streak = 0
        absent_dates_list: List[str] = []
        shift_counts: Dict[str, int] = {}

        for x in ordered_days:
            if x["shift"] != "OFF":
                shift_counts[x["shift"]] = shift_counts.get(x["shift"], 0) + 1
            if x["status"] == "ABSENT":
                cur_streak += 1
                max_consec_abs = max(max_consec_abs, cur_streak)
                absent_dates_list.append(f"{x['short']} ({x['raw']})")
            elif x["status"] != "OFF":
                cur_streak = 0

        primary_shift = (
            max(shift_counts.items(), key=lambda kv: kv[1])[0] if shift_counts else "General"
        )
        is_chronic = max_consec_abs >= 3 or absent_d >= 3
        saved_act = manpower_actions_map.get(prof["uid"]) or {"hr_status": "", "supervisor_action": ""}

        employee_list.append({
            "uid": prof["uid"],
            "unit": prof["unit"],
            "emp_no": prof["emp_no"],
            "name": prof["name"],
            "category": prof["category"],
            "primary_shift": primary_shift,
            "present_days": present_d,
            "leave_days": leave_d,
            "absent_days": absent_d,
            "off_days": off_d,
            "max_consec_absent": max_consec_abs,
            "is_chronic": is_chronic,
            "absent_dates": ", ".join(absent_dates_list) if absent_dates_list else "--",
            "hr_status": saved_act.get("hr_status", ""),
            "supervisor_action": saved_act.get("supervisor_action", ""),
        })

    units = sorted({r["unit"] for r in daily_events})
    shifts = [
        s for s in ("Shift A (1st)", "Shift B (2nd)", "Shift C (3rd)", "General")
        if any(r["shift"] == s for r in daily_events)
    ]
    categories = sorted({r["category"] for r in daily_events})

    return {
        "available": len(daily_events) > 0,
        "folder_path": f"{format_period_label(period_ym)} Manpower Store",
        "cutoff_date": sorted_dates[-1]["date"] if sorted_dates else default_cutoff_iso,
        "default_year": years_avail[-1] if years_avail else cur_year,
        "default_month": months_avail[-1] if months_avail else cur_month_ym,
        "years": years_avail or [cur_year],
        "months": months_avail or [cur_month_ym],
        "units": units,
        "shifts": shifts,
        "categories": categories,
        "dates": sorted_dates,
        "records": daily_events,
        "employees": employee_list,
        "requirements_by_month": req_by_month,
        "working_days_by_month": cal_work_days_by_ym or {cur_month_ym: 27},
    }


# ==============================================================================
# UNIFIED BUILD_STRICT_DATA (PURE IN-MEMORY)
# ==============================================================================
def _empty_biometric_summary() -> Dict[str, Any]:
    return {
        "available": False,
        "dates": [],
        "latest_date": "",
        "by_date": {},
        "chronic_count": 0,
    }


def _empty_inventory_payload(esc_list: Sequence[Dict[str, Any]] = ()) -> Dict[str, Any]:
    return {
        "available": False,
        "missing_files": [],
        "rm_master_file": "",
        "bom_master_file": "",
        "git_file": "",
        "mb52_meta": {"available": False, "has_sloc": False, "file": "", "parts_count": 0},
        "has_git": False,
        "rm_parts": [],
        "fg_catalog": [],
        "bom_links": [],
        "fg_daily_act": {},
        "rm_daily_rec": {},
        "mb52_stock": {},
        "git_map": {},
        "escalations": list(esc_list or []),
    }


def _empty_mp_calc_payload() -> Dict[str, Any]:
    return {
        "available": False,
        "missing_files": [],
        "routing_file": "",
        "policy_file": "",
        "emp_file": "",
        "months": [],
        "mf_policies": [],
        "lines": [],
        "routings": [],
        "employees": [],
        "unmapped_demand": [],
        "auto_req_by_month": {},
    }


def build_strict_data(
    bundle: WorkbookBundle,
    *,
    period_ym: str,
    deviations: Sequence[Dict[str, Any]] = (),
    report_day_deviations: Optional[Sequence[Dict[str, Any]]] = None,
    mf_4m_deviations: Optional[Sequence[Dict[str, Any]]] = None,
    today_escalations: Sequence[Dict[str, Any]] = (),
    inv_escalations: Sequence[Dict[str, Any]] = (),
    callouts: Sequence[Dict[str, Any]] = (),
    manpower_actions: Optional[Dict[str, Dict[str, str]]] = None,
    price_overrides: Optional[Dict[str, Dict[str, Any]]] = None,
    biometric_summary: Optional[Dict[str, Any]] = None,
    plan_revision: Optional[Dict[str, Any]] = None,
    db_plan_rows: Sequence[Dict[str, Any]] = (),
    team_leader_actuals: Sequence[Dict[str, Any]] = (),
    workflow_audit_log: Sequence[Dict[str, Any]] = (),
    db_summary: Optional[Dict[str, Any]] = None,
    periods: Sequence[Dict[str, Any]] = (),
    rollover_meta: Optional[Dict[str, Any]] = None,
    default_ref_date_setting: str = "",
) -> Dict[str, Any]:
    manpower_actions_map = dict(manpower_actions or {})
    price_overrides_map = dict(price_overrides or {})
    bio_summary_val = biometric_summary if biometric_summary is not None else _empty_biometric_summary()
    wb_plan = bundle.singletons.get("prod_plan")
    wb_demand = bundle.singletons.get("demand")
    wb_mb51 = bundle.singletons.get("mb51")
    wb_price = bundle.singletons.get("price")
    wb_cal = bundle.singletons.get("calendar")
    wb_master = bundle.singletons.get("master")
    wb_crm = bundle.singletons.get("crm")
    wb_rmpm = bundle.singletons.get("rmpm")
    wb_mb52 = bundle.singletons.get("mb52")

    merged_plan_rows = merge_production_plan_rows(wb_plan, db_plan_rows)
    tl_actuals_list = list(team_leader_actuals or [])
    audit_log_list = list(workflow_audit_log or [])
    if report_day_deviations is not None or mf_4m_deviations is not None:
        rep_devs = [d for d in (report_day_deviations or []) if is_valid_mf(d.get("Mini Factory"))]
        mf_devs = [d for d in (mf_4m_deviations or []) if is_valid_mf(d.get("Mini Factory"))]
        filtered_devs = sorted(
            rep_devs + mf_devs,
            key=lambda d: str(d.get("Updated At") or ""),
            reverse=True,
        )
    else:
        filtered_devs = [d for d in (deviations or []) if is_valid_mf(d.get("Mini Factory"))]
        rep_devs = [
            d for d in filtered_devs
            if str(d.get("Deviation_Type") or "").upper() != "MF_4M"
        ]
        mf_devs = [
            d for d in filtered_devs
            if str(d.get("Deviation_Type") or "").upper() == "MF_4M"
        ]
    today_esc_list = list(today_escalations or [])
    inv_esc_list = list(inv_escalations or [])
    callouts_list = list(callouts or [])

    missing_core_files: List[str] = []
    if not wb_plan and len(merged_plan_rows) == 0:
        missing_core_files.append("Production Plan.xlsx")
    if not wb_demand:
        missing_core_files.append("Demand.xlsx")
    if not wb_mb51:
        missing_core_files.append("Mb51.xlsx")
    if not wb_price:
        missing_core_files.append("Price.xlsx")

    cal_records, total_working_days = load_calendar_records(wb_cal)
    tz_cfg = load_tz_config_from_calendar(wb_cal)
    server_today = get_plant_today_iso()
    store_label = format_period_store_label(period_ym)

    if missing_core_files:
        fallback_date = (
            cal_records[0]["date"]
            if cal_records
            else (default_ref_date_setting.strip() if default_ref_date_setting else "")
        )
        manpower_payload = build_manpower_payload(
            bundle, period_ym, manpower_actions_map, cal_records, fallback_date
        )
        rmpm_payload = build_critical_rmpm_payload(wb_rmpm, wb_mb52, [], fallback_date)
        inv_payload = build_inventory_control_payload(
            bundle.singletons, [], {}, {}, {}, inv_escalations=inv_esc_list, demand_3mo=None
        )
        mp_calc_payload = build_manpower_calc_payload(
            bundle.singletons, period_ym, {}, {}, {}, total_working_days, fallback_date, demand_3mo=None
        )
        day_start_min = int(tz_cfg.get("shift_day_start_min", DEFAULT_SHIFT_DAY_START_MIN))
        return {
            "meta": {
                "period_ym": period_ym,
                "period_label": format_period_label(period_ym),
                "input_dir": store_label,
                "default_ref_date": fallback_date,
                "default_today_date": fallback_date,
                "plan_dates": [c["date"] for c in cal_records],
                "tz_info": {
                    "used_time_shift": False,
                    "tz_source": tz_cfg.get("source") or "Auto Germany CET/CEST DST",
                    "shift_day_start": f"{day_start_min // 60:02d}:{day_start_min % 60:02d}",
                    "total_rows": 0,
                    "shifted_rows": 0,
                    "shift_qty": {"A": 0.0, "B": 0.0, "C": 0.0},
                    "cols": {"part": "", "mvt": "", "qty": "", "pstng_date": "", "entry_date": "", "time": "NOT FOUND"},
                },
                "server_today": server_today,
                "total_working_days": total_working_days,
                "minifactories": sorted({r["mf"] for r in merged_plan_rows if is_valid_mf(r.get("mf"))}),
                "calendar": cal_records,
                "has_crm_rollover": False,
                "has_data": False,
                "missing_files": list(missing_core_files),
                "missing_required_files": list(missing_core_files),
                "db_summary": db_summary or {},
                "periods": list(periods or []),
                "plan_revision": plan_revision,
            },
            "products": [],
            "daily_events": [],
            "daily_reconciliation": [],
            "deviations": filtered_devs,
            "report_day_deviations": rep_devs,
            "mf_4m_deviations": mf_devs,
            "today_escalations": today_esc_list,
            "callouts": callouts_list,
            "manpower_actions": manpower_actions_map,
            "planner_rows": merged_plan_rows,
            "team_leader_actuals": tl_actuals_list,
            "workflow_audit_log": audit_log_list,
            "rmpm": rmpm_payload,
            "crm": {
                "available": False,
                "cutoff_date": fallback_date,
                "cutoff_week": 1,
                "weeks": [],
                "lines": [],
                "rows": [],
                "rollover_meta": rollover_meta,
            },
            "daily_exec": {
                "cutoff_date": fallback_date,
                "lines": [],
                "part_daily": [],
                "weekly": [],
                "week_parts": [],
                "crm_daily_act": [],
                "calendar_weeks": [],
            },
            "manpower": manpower_payload,
            "biometric_summary": bio_summary_val,
            "missing_price_exceptions": [],
            "inventory": inv_payload,
            "mp_calc": mp_calc_payload,
        }

    # A. Price.xlsx & Master.xlsx (+ inline price overrides)
    p_headers, p_rows = aoa_to_objects(_get_first_sheet_aoa(wb_price), 0)
    c_p_part = find_col(p_headers, ["Part #", "Part Number", "Material Number", "Material", "Product Number"], True, "Price.xlsx")
    c_p_val = find_col(p_headers, ["Sales price / Unit", "Sales price", "Unit Price", "Price", "Rate"], True, "Price.xlsx")
    c_p_name = find_col(p_headers, ["Product name", "Description", "Products"])

    price_map: Dict[str, float] = {}
    price_desc_map: Dict[str, str] = {}
    for r in p_rows:
        p = clean_part_no(r.get(c_p_part))
        v = to_float(r.get(c_p_val))
        if p:
            if v > 0:
                price_map[p] = v
            if c_p_name and p not in price_desc_map:
                nm = clean_str(r.get(c_p_name))
                if nm:
                    price_desc_map[p] = nm

    # Merge inline price overrides entered directly in the Missing Price Exception report
    for part_raw, ov in price_overrides_map.items():
        p_ov = clean_part_no(part_raw)
        ov_price = to_float((ov or {}).get("unit_price") if isinstance(ov, dict) else ov)
        ov_name = clean_str((ov or {}).get("product_name")) if isinstance(ov, dict) else ""
        if p_ov and ov_price > 0:
            price_map[p_ov] = ov_price
            if ov_name and p_ov not in price_desc_map:
                price_desc_map[p_ov] = ov_name

    master_map: Dict[str, Dict[str, str]] = {}
    if wb_master:
        m_headers, m_rows = aoa_to_objects(_get_first_sheet_aoa(wb_master), 0)
        c_m_part = find_col(m_headers, ["Part #", "Part Number", "Material Number", "Material", "Product Number"])
        c_m_desc = find_col(m_headers, ["Description", "Material Description", "Product Name"])
        c_m_line = find_col(m_headers, ["Line", "Production Line"])
        c_m_mf = find_col(m_headers, ["Minifactory", "Mini Factory", "MF"])
        if c_m_part:
            for r in m_rows:
                p = clean_part_no(r.get(c_m_part))
                if p:
                    raw_mf = clean_str(r.get(c_m_mf)) if c_m_mf else ""
                    master_map[p] = {
                        "Description": clean_str(r.get(c_m_desc)) if c_m_desc else "",
                        "Line": clean_str(r.get(c_m_line)) if c_m_line else "",
                        "Minifactory": raw_mf if is_valid_mf(raw_mf) else "",
                    }

    # C. MB51 (with CET/CEST -> IST & 07:30 shift-day conversion)
    mb51_rows, tz_meta = load_mb51_records(wb_mb51, tz_cfg)
    mb51_desc_map: Dict[str, str] = {}
    for m in mb51_rows:
        if m["desc"] and m["part"] not in mb51_desc_map:
            mb51_desc_map[m["part"]] = m["desc"]

    # D. Demand.xlsx (Single Source of Truth for M0 / M1 / M2 + optional Horizon_Config)
    d_headers, d_rows = read_workbook_smart_header(wb_demand, ["Part", "Product", "Plan", "Target"])
    c_d_part = find_col(d_headers, ["Part #", "Part Number", "Material", "Product Number"], True, "Demand.xlsx")
    c_d_prod = find_col(d_headers, ["Products", "Product", "Description", "Product Name"])
    c_d_mf = find_col(d_headers, ["Mini Factory", "Minifactory", "MF"])
    c_d_cust = find_col(d_headers, ["Customer"])
    c_d_plan = find_col(
        d_headers,
        ["Month_M0_Plan", "Dec Production plan", "Nov Production plan", "Production plan", "Production Plan", "Monthly Plan", "Plan"],
    )
    c_d_plan_m1 = find_col(d_headers, ["Month_M1_Plan", "Jan Plan", "Next Month Plan"])
    c_d_plan_m2 = find_col(d_headers, ["Month_M2_Plan", "Feb Plan", "M+2 Plan"])
    c_d_tgt = find_col(d_headers, ["Target 100%", "Target", "100% Target"])

    demand_month_map: Dict[str, float] = {}
    demand_m1_map: Dict[str, float] = {}
    demand_m2_map: Dict[str, float] = {}
    demand_meta_3mo: Dict[str, Dict[str, str]] = {}
    demand_desc_map: Dict[str, str] = {}
    demand_mf_map: Dict[str, str] = {}

    for r in d_rows:
        p = clean_part_no(r.get(c_d_part))
        if not p:
            continue
        pl_v = to_float(r.get(c_d_plan)) if c_d_plan else 0.0
        tg_v = to_float(r.get(c_d_tgt)) if c_d_tgt else 0.0
        eff_demand = pl_v if pl_v > 0 else tg_v
        if eff_demand > 0:
            demand_month_map[p] = demand_month_map.get(p, 0.0) + eff_demand
        v1 = to_float(r.get(c_d_plan_m1)) if c_d_plan_m1 else 0.0
        v2 = to_float(r.get(c_d_plan_m2)) if c_d_plan_m2 else 0.0
        if v1 > 0:
            demand_m1_map[p] = demand_m1_map.get(p, 0.0) + v1
        if v2 > 0:
            demand_m2_map[p] = demand_m2_map.get(p, 0.0) + v2
        ds = clean_str(r.get(c_d_prod)) if c_d_prod else ""
        dmf = clean_str(r.get(c_d_mf)) if c_d_mf else ""
        dcu = clean_str(r.get(c_d_cust)) if c_d_cust else ""
        if c_d_prod and p not in demand_desc_map and ds:
            demand_desc_map[p] = ds
        if c_d_mf and p not in demand_mf_map and is_valid_mf(dmf):
            demand_mf_map[p] = dmf
        if p not in demand_meta_3mo:
            demand_meta_3mo[p] = {"mf": dmf, "desc": ds or p, "customer": dcu}

    demand_months_cfg: List[Dict[str, Any]] = []
    has_demand_horizon_sheet = False
    d_sheet_names = (wb_demand or {}).get("SheetNames") or []
    d_sheets = (wb_demand or {}).get("Sheets") or {}
    sh_hz = next(
        (s for s in d_sheet_names if "horizon" in s.lower() or "month" in s.lower()),
        None,
    )
    if sh_hz and sh_hz in d_sheets:
        _, hz_rows = aoa_to_objects(d_sheets.get(sh_hz) or [], 0)
        if len(hz_rows) >= 3:
            has_demand_horizon_sheet = True
            default_lbls = ("Dec", "Jan", "Feb")
            default_wds = (27, 25, 24)
            for idx_h in range(3):
                hr = hz_rows[idx_h]
                demand_months_cfg.append({
                    "horizon": clean_str(hr.get("Horizon")) or f"M{idx_h}",
                    "label": clean_str(hr.get("Month_Label")) or default_lbls[idx_h],
                    "wd": max(1, int(round(to_float(hr.get("Working_Days")) or default_wds[idx_h]))),
                    "shifts_day": max(1, int(round(to_float(hr.get("Shifts_Per_Day")) or 3))),
                })

    demand_3mo = {
        "m0": demand_month_map,
        "m1": demand_m1_map,
        "m2": demand_m2_map,
        "meta": demand_meta_3mo,
        "months": demand_months_cfg,
        "has_multi_month": bool(c_d_plan_m1 or c_d_plan_m2 or has_demand_horizon_sheet),
    }

    # E. Production Plan
    plan_part_map: Dict[str, Dict[str, Any]] = {}
    explicit_day_part_map: Dict[str, float] = {}
    plan_shift_part_map: Dict[str, Dict[str, float]] = {}
    for pr in merged_plan_rows:
        pt = pr["part"]
        if pt not in plan_part_map:
            plan_part_map[pt] = {
                "Mini_Factory": pr["mf"] if is_valid_mf(pr.get("mf")) else "",
                "Product_Name": pr.get("name") or "",
                "Line": pr.get("line") or "",
                "Total_Plan_Sheet_Qty": 0.0,
            }
        else:
            if not plan_part_map[pt]["Mini_Factory"] and is_valid_mf(pr.get("mf")):
                plan_part_map[pt]["Mini_Factory"] = pr["mf"]
            if not plan_part_map[pt]["Product_Name"] and pr.get("name"):
                plan_part_map[pt]["Product_Name"] = pr["name"]
            if not plan_part_map[pt]["Line"] and pr.get("line"):
                plan_part_map[pt]["Line"] = pr["line"]
        plan_part_map[pt]["Total_Plan_Sheet_Qty"] += float(pr.get("plan_qty") or 0.0)
        if pr.get("date"):
            dk = f"{pr['date']}::{pt}"
            explicit_day_part_map[dk] = explicit_day_part_map.get(dk, 0.0) + float(pr.get("plan_qty") or 0.0)
            sh_bkt = plan_shift_part_map.setdefault(dk, {"a": 0.0, "b": 0.0, "c": 0.0})
            sh_bkt["a"] += float(pr.get("shift_a") or 0.0)
            sh_bkt["b"] += float(pr.get("shift_b") or 0.0)
            sh_bkt["c"] += float(pr.get("shift_c") or 0.0)

    # Default reference date: latest MB51 -> first calendar -> MIS_DEFAULT_REF_DATE -> ""
    valid_mb51_dates = sorted({m["date"] for m in mb51_rows if m.get("date")})
    if valid_mb51_dates:
        default_ref_date = valid_mb51_dates[-1]
    elif cal_records:
        default_ref_date = cal_records[0]["date"]
    elif default_ref_date_setting and default_ref_date_setting.strip():
        default_ref_date = default_ref_date_setting.strip()
    else:
        default_ref_date = ""

    # Compute Today's Plan default date and combined plan_dates list
    valid_plan_dates = sorted({pr["date"] for pr in merged_plan_rows if pr.get("date")})
    all_plan_dates_list = sorted({c["date"] for c in cal_records if c.get("date")} | set(valid_plan_dates))
    default_today_date = default_ref_date
    if server_today in all_plan_dates_list:
        default_today_date = server_today
    elif valid_plan_dates:
        next_plan = next((d for d in valid_plan_dates if d > default_ref_date), None)
        default_today_date = next_plan or valid_plan_dates[-1]
    elif all_plan_dates_list:
        next_cal = next((d for d in all_plan_dates_list if d > default_ref_date), None)
        default_today_date = next_cal or all_plan_dates_list[-1]

    # E2. CRM Weekly Rollover Payload
    crm_full = build_crm_rollover_payload(
        wb_crm, cal_records, mb51_rows, master_map, price_map, default_ref_date
    )
    crm_daily_plan_map: Dict[str, float] = crm_full["daily_plan_map"]
    crm_part_meta_map: Dict[str, Dict[str, Any]] = crm_full["part_meta_map"]

    # F. Product Catalog (Production Plan U Machining parts from Master or CRM)
    mb51_total_by_part: Dict[str, float] = {}
    for m in mb51_rows:
        mb51_total_by_part[m["part"]] = mb51_total_by_part.get(m["part"], 0.0) + m["qty"]

    mach_master_parts = [
        p for p, info in master_map.items() if "machining" in str(info.get("Minifactory", "")).lower()
    ]
    mach_crm_parts = [
        p for p, info in crm_part_meta_map.items() if "machining" in str(info.get("mf", "")).lower()
    ]
    candidate_parts = sorted(set(plan_part_map.keys()) | set(mach_master_parts) | set(mach_crm_parts))

    product_catalog: List[Dict[str, Any]] = []
    valid_part_lookup: Dict[str, Dict[str, Any]] = {}
    missing_price_exceptions: List[Dict[str, Any]] = []

    for part_no in candidate_parts:
        p_info = plan_part_map.get(part_no) or {"Mini_Factory": "", "Product_Name": "", "Line": "", "Total_Plan_Sheet_Qty": 0.0}
        c_info = crm_part_meta_map.get(part_no) or {}
        m_info = master_map.get(part_no) or {"Description": "", "Line": "", "Minifactory": ""}

        mf_candidate = (
            p_info.get("Mini_Factory")
            or m_info.get("Minifactory")
            or demand_mf_map.get(part_no)
            or c_info.get("mf")
            or ""
        )
        if not is_valid_mf(mf_candidate):
            continue
        mf = str(mf_candidate).strip()

        prod_name = (
            p_info.get("Product_Name")
            or m_info.get("Description")
            or price_desc_map.get(part_no)
            or demand_desc_map.get(part_no)
            or c_info.get("desc")
            or mb51_desc_map.get(part_no)
            or part_no
        )

        sheet_plan_q = float(p_info.get("Total_Plan_Sheet_Qty") or 0.0)
        demand_q = float(demand_month_map.get(part_no, 0.0))
        tot_month_plan_q = demand_q if demand_q > 0 else sheet_plan_q
        tot_actual_q = float(mb51_total_by_part.get(part_no, 0.0))

        unit_price = float(price_map.get(part_no, 0.0))
        line_name = m_info.get("Line") or c_info.get("line") or p_info.get("Line") or mf

        if part_no not in price_map or unit_price <= 0:
            missing_price_exceptions.append({
                "mf": mf,
                "line": line_name,
                "part": part_no,
                "name": prod_name,
                "prod_plan_qty": round(sheet_plan_q, 2),
                "demand_qty": round(demand_q, 2),
                "actual_qty": round(tot_actual_q, 2),
                "price_status": "Missing in Price.xlsx" if part_no not in price_map else "Zero / Invalid Rate (0.00)",
            })

        p_obj: Dict[str, Any] = {
            "key": f"PART::{mf}::{part_no}",
            "mf": mf,
            "line": line_name,
            "part": part_no,
            "name": prod_name,
            "unit_price": round(unit_price, 4),
            "tot_month_plan_q": round(tot_month_plan_q, 2),
            "tot_month_plan_v": round(tot_month_plan_q * unit_price, 2),
            "sheet_total_plan_q": round(sheet_plan_q, 2),
            "daily_act": {},
        }
        product_catalog.append(p_obj)
        valid_part_lookup[part_no] = p_obj

    # SAP MB51 day-level and shift-level posted quantities
    actual_day_part_map: Dict[str, float] = {}
    actual_shift_part_map: Dict[str, float] = {}
    for m in mb51_rows:
        if not m.get("date") or not m.get("part"):
            continue
        dk = f"{m['date']}::{m['part']}"
        actual_day_part_map[dk] = actual_day_part_map.get(dk, 0.0) + m["qty"]
        sh_m = str(m.get("shift") or "")
        if sh_m in ("A", "B", "C"):
            sk = f"{dk}::{sh_m}"
            actual_shift_part_map[sk] = actual_shift_part_map.get(sk, 0.0) + m["qty"]
        if m["part"] in valid_part_lookup:
            d_act = valid_part_lookup[m["part"]]["daily_act"]
            d_act[m["date"]] = round(d_act.get(m["date"], 0.0) + m["qty"], 2)

    # SAP vs Team Leader Reconciliation
    tl_day_part_map: Dict[str, float] = {}
    recon_map: Dict[str, Dict[str, Any]] = {}

    def get_recon_row(d_str: str, mf_str: str, line_str: str, pt_str: str, nm_str: str) -> Dict[str, Any]:
        rk = f"{d_str}::{normalize_mf_short(mf_str)}::{pt_str}"
        if rk not in recon_map:
            recon_map[rk] = {
                "date": d_str,
                "mf": mf_str,
                "line": line_str or mf_str,
                "part": pt_str,
                "name": nm_str or pt_str,
                "plan_a": 0.0,
                "plan_b": 0.0,
                "plan_c": 0.0,
                "day_plan_q": 0.0,
                "tl_a": 0.0,
                "tl_b": 0.0,
                "tl_c": 0.0,
                "tl_day_q": 0.0,
                "sap_mb51_q": 0.0,
                "sap_vs_tl_delta": 0.0,
                "effective_act_q": 0.0,
                "actual_source": "NONE",
                "is_unplanned": False,
            }
        return recon_map[rk]

    for pr in merged_plan_rows:
        if not pr.get("date") or not pr.get("part") or not pr.get("mf"):
            continue
        rr = get_recon_row(pr["date"], pr["mf"], pr.get("line") or pr["mf"], pr["part"], pr.get("name") or pr["part"])
        rr["plan_a"] += float(pr.get("shift_a") or 0.0)
        rr["plan_b"] += float(pr.get("shift_b") or 0.0)
        rr["plan_c"] += float(pr.get("shift_c") or 0.0)
        rr["day_plan_q"] = rr["plan_a"] + rr["plan_b"] + rr["plan_c"]

    for tl in tl_actuals_list:
        if not tl.get("date") or not tl.get("part") or not tl.get("mf"):
            continue
        dk = f"{tl['date']}::{tl['part']}"
        q = float(tl.get("actual_qty") or 0.0)
        tl_day_part_map[dk] = tl_day_part_map.get(dk, 0.0) + q
        rr = get_recon_row(tl["date"], tl["mf"], tl.get("line") or tl["mf"], tl["part"], tl.get("name") or tl["part"])
        sh = str(tl.get("shift") or "").upper()
        if sh == "A":
            rr["tl_a"] += q
        elif sh == "B":
            rr["tl_b"] += q
        elif sh == "C":
            rr["tl_c"] += q
        rr["tl_day_q"] = rr["tl_a"] + rr["tl_b"] + rr["tl_c"]
        if tl.get("is_unplanned") or rr["day_plan_q"] <= 0:
            rr["is_unplanned"] = True

    for dk, mb_qty in actual_day_part_map.items():
        d_str, p_str = dk.split("::", 1)
        prod = valid_part_lookup.get(p_str)
        if not prod:
            continue
        rr = get_recon_row(d_str, prod["mf"], prod.get("line") or prod["mf"], p_str, prod.get("name") or p_str)
        rr["sap_mb51_q"] = round(mb_qty, 2)

    daily_reconciliation: List[Dict[str, Any]] = []
    for rr in recon_map.values():
        dk = f"{rr['date']}::{rr['part']}"
        mb_qty = round(float(actual_day_part_map.get(dk, rr["sap_mb51_q"]) or 0.0), 2)
        rr["plan_a"] = round(rr["plan_a"], 2)
        rr["plan_b"] = round(rr["plan_b"], 2)
        rr["plan_c"] = round(rr["plan_c"], 2)
        rr["day_plan_q"] = round(rr["day_plan_q"], 2)
        rr["tl_a"] = round(rr["tl_a"], 2)
        rr["tl_b"] = round(rr["tl_b"], 2)
        rr["tl_c"] = round(rr["tl_c"], 2)
        rr["tl_day_q"] = round(rr["tl_day_q"], 2)
        rr["sap_mb51_q"] = mb_qty
        rr["sap_vs_tl_delta"] = round(mb_qty - rr["tl_day_q"], 2)
        if mb_qty > 0:
            rr["effective_act_q"] = mb_qty
            rr["actual_source"] = "SAP_MB51"
        elif rr["tl_day_q"] > 0:
            rr["effective_act_q"] = rr["tl_day_q"]
            rr["actual_source"] = "TL_PENDING_SAP"
        else:
            rr["effective_act_q"] = 0.0
            rr["actual_source"] = "NONE"
        daily_reconciliation.append(rr)

    daily_reconciliation.sort(key=lambda r: (r["date"],), reverse=True)
    # Stable secondary ascending sort by mf, part within each date
    daily_reconciliation.sort(key=lambda r: (r["mf"], r["part"]))
    daily_reconciliation.sort(key=lambda r: r["date"], reverse=True)

    active_dp_keys = sorted(
        {k for k in explicit_day_part_map if k.split("::", 1)[1] in valid_part_lookup}
        | {k for k in crm_daily_plan_map if k.split("::", 1)[1] in valid_part_lookup}
        | {k for k in actual_day_part_map if k.split("::", 1)[1] in valid_part_lookup}
        | {k for k in tl_day_part_map if k.split("::", 1)[1] in valid_part_lookup}
    )

    daily_part_events: List[Dict[str, Any]] = []
    for dk in active_dp_keys:
        d_str, p_str = dk.split("::", 1)
        sh_q = float(explicit_day_part_map.get(dk, 0.0))
        crm_q = float(crm_daily_plan_map.get(dk, 0.0))
        sap_q = round(float(actual_day_part_map.get(dk, 0.0)), 2)
        tl_q = round(float(tl_day_part_map.get(dk, 0.0)), 2)
        sp_shift = plan_shift_part_map.get(dk) or {"a": 0.0, "b": 0.0, "c": 0.0}
        act_a = round(float(actual_shift_part_map.get(f"{dk}::A", 0.0)), 2)
        act_b = round(float(actual_shift_part_map.get(f"{dk}::B", 0.0)), 2)
        act_c = round(float(actual_shift_part_map.get(f"{dk}::C", 0.0)), 2)
        eff_act_q = sap_q if sap_q > 0 else tl_q
        daily_part_events.append({
            "date": d_str,
            "part": p_str,
            "plan_q": round(sh_q, 2),
            "sheet_plan_q": round(sh_q, 2),
            "crm_plan_q": round(crm_q, 2),
            "shift_a": round(sp_shift["a"], 2),
            "shift_b": round(sp_shift["b"], 2),
            "shift_c": round(sp_shift["c"], 2),
            "act_shift_a": act_a,
            "act_shift_b": act_b,
            "act_shift_c": act_c,
            "act_q": eff_act_q,
            "sap_mb51_q": sap_q,
            "tl_day_q": tl_q,
            "sap_vs_tl_delta": round(sap_q - tl_q, 2),
            "actual_source": "SAP_MB51" if sap_q > 0 else ("TL_PENDING_SAP" if tl_q > 0 else "NONE"),
        })

    # Week parts for DEU Gantt
    week_part_rows: List[Dict[str, Any]] = []
    weekly_summary: List[Dict[str, Any]] = []
    for w_meta in crm_full["weeks"]:
        w_no = w_meta["week_no"]
        w_base_q = w_roll_q = w_adj_q = w_act_q = 0.0
        w_base_v = w_roll_v = w_adj_v = w_act_v = 0.0

        for r in crm_full["rows"]:
            wd = r["weeks"].get(str(w_no)) or {"base": 0, "carryover": 0, "adj": 0, "act": 0}
            mf_short = normalize_mf_short(r["mf"])
            pr = 0.0 if mf_short == "M/C" else float(r.get("unit_price") or 0.0)
            bq = float(wd.get("base") or 0.0)
            rq = float(wd.get("carryover") or 0.0)
            pq = float(wd.get("adj") or 0.0)
            aq = float(wd.get("act") or 0.0)

            w_base_q += bq
            w_roll_q += rq
            w_adj_q += pq
            w_act_q += aq
            w_base_v += bq * pr
            w_roll_v += rq * pr
            w_adj_v += pq * pr
            w_act_v += aq * pr

            week_part_rows.append({
                "week_no": w_no,
                "label": f"WK{w_no}",
                "range": w_meta["range"],
                "mf": mf_short,
                "line": r["line"],
                "part": r["part"],
                "base_q": round(bq, 2),
                "rollover_q": round(rq, 2),
                "plan_q": round(pq, 2),
                "act_q": round(aq, 2),
                "base_v": round(bq * pr, 2),
                "rollover_v": round(rq * pr, 2),
                "plan_v": round(pq * pr, 2),
                "act_v": round(aq * pr, 2),
            })

        weekly_summary.append({
            "week_no": w_no,
            "label": f"WK{w_no}",
            "range": w_meta["range"],
            "base_q": round(w_base_q, 2),
            "rollover_q": round(w_roll_q, 2),
            "plan_q": round(w_adj_q, 2),
            "act_q": round(w_act_q, 2),
            "base_v": round(w_base_v, 2),
            "rollover_v": round(w_roll_v, 2),
            "plan_v": round(w_adj_v, 2),
            "act_v": round(w_act_v, 2),
            "pva_q_pct": round((w_act_q / w_adj_q) * 100.0, 1) if w_adj_q > 0 else 0.0,
            "pva_v_pct": round((w_act_v / w_adj_v) * 100.0, 1) if w_adj_v > 0 else 0.0,
        })

    # Machining (M/C) daily prorata CRM plan across working calendar days
    mc_prorata_day_part_map: Dict[str, float] = {}
    working_cal_dates = [c["date"] for c in cal_records if int(c.get("is_working", 0)) == 1]
    tot_cal_work_days = max(1, len(working_cal_dates))
    if week_part_rows and working_cal_dates:
        mc_part_crm_tot: Dict[str, float] = {}
        for wp in week_part_rows:
            if wp["mf"] == "M/C":
                pt_id = str(wp["part"])
                mc_part_crm_tot[pt_id] = mc_part_crm_tot.get(pt_id, 0.0) + float(wp["base_q"] or 0.0)
        for pt_id, tot_crm_q in mc_part_crm_tot.items():
            if tot_crm_q <= 0:
                continue
            daily_prorata_q = tot_crm_q / tot_cal_work_days
            for d_iso in working_cal_dates:
                dk = f"{d_iso}::{pt_id}"
                mc_prorata_day_part_map[dk] = mc_prorata_day_part_map.get(dk, 0.0) + daily_prorata_q

    part_daily_records: List[Dict[str, Any]] = []
    all_daily_dates = sorted(
        {p["date"] for p in merged_plan_rows if p.get("date")}
        | {m["date"] for m in mb51_rows if m.get("date")}
        | set(working_cal_dates)
    )
    for d_iso in all_daily_dates:
        d_short = format_iso_to_short(d_iso, pad_day=True)
        for p_obj in product_catalog:
            dk = f"{d_iso}::{p_obj['part']}"
            mf_short = normalize_mf_short(p_obj["mf"])
            is_mach = mf_short == "M/C"
            p_q = float(explicit_day_part_map.get(dk, 0.0)) + (
                float(mc_prorata_day_part_map.get(dk, 0.0)) if is_mach else 0.0
            )
            a_q = float(actual_day_part_map.get(dk, 0.0))
            if p_q == 0 and a_q == 0:
                continue
            pr = 0.0 if is_mach else float(p_obj["unit_price"])
            part_daily_records.append({
                "date": d_iso,
                "short": d_short,
                "mf": mf_short,
                "line": p_obj["line"],
                "part": p_obj["part"],
                "name": p_obj["name"],
                "price": p_obj["unit_price"],
                "plan_q": round(p_q, 2),
                "act_q": round(a_q, 2),
                "plan_v": round(p_q * pr, 2),
                "act_v": round(a_q * pr, 2),
            })

    date_to_week_map: Dict[str, int] = {}
    calendar_weeks_rows: List[Dict[str, Any]] = []
    for c in cal_records:
        day_num = int((c["date"].split("-")[2]) if len(c.get("date", "")) >= 10 else "1")
        w_no = int(c["week_no"]) if int(c.get("week_no", 0)) > 0 else (day_num - 1) // 7 + 1
        date_to_week_map[c["date"]] = w_no
        calendar_weeks_rows.append({
            "date": c["date"],
            "short": c.get("short_date") or format_iso_to_short(c["date"], pad_day=True),
            "day_num": day_num,
            "week_no": w_no,
            "is_working": int(c["is_working"]),
        })

    crm_daily_act_agg: Dict[str, Dict[str, Any]] = {}
    for m in mb51_rows:
        if not m.get("date") or not m.get("part"):
            continue
        day_num = int(m["date"].split("-")[2])
        w_no = date_to_week_map.get(m["date"]) or ((day_num - 1) // 7 + 1)
        k = f"{m['date']}::{w_no}::{m['part']}"
        if k not in crm_daily_act_agg:
            p_info_m = valid_part_lookup.get(m["part"])
            crm_daily_act_agg[k] = {
                "date": m["date"],
                "week_no": w_no,
                "part": m["part"],
                "mf": p_info_m["mf"] if p_info_m else "",
                "act_q": 0.0,
            }
        crm_daily_act_agg[k]["act_q"] += m["qty"]

    crm_daily_act_records = [
        {**r, "act_q": round(r["act_q"], 2)} for r in crm_daily_act_agg.values()
    ]

    minifactories = sorted({p["mf"] for p in product_catalog if is_valid_mf(p.get("mf"))})
    rmpm_payload = build_critical_rmpm_payload(wb_rmpm, wb_mb52, mb51_rows, default_ref_date)
    manpower_payload = build_manpower_payload(
        bundle, period_ym, manpower_actions_map, cal_records, default_ref_date
    )
    inv_payload = build_inventory_control_payload(
        bundle.singletons,
        mb51_rows,
        demand_month_map,
        price_map,
        master_map,
        inv_escalations=inv_esc_list,
        demand_3mo=demand_3mo,
    )
    mp_calc_payload = build_manpower_calc_payload(
        bundle.singletons,
        period_ym,
        demand_month_map,
        price_map,
        master_map,
        total_working_days,
        default_ref_date,
        demand_3mo=demand_3mo,
    )
    all_lines = sorted(
        {p["line"] for p in product_catalog if p.get("line")}
        | {w["line"] for w in week_part_rows if w.get("line")}
    )

    return {
        "meta": {
            "period_ym": period_ym,
            "period_label": format_period_label(period_ym),
            "input_dir": store_label,
            "default_ref_date": default_ref_date,
            "default_today_date": default_today_date,
            "plan_dates": all_plan_dates_list,
            "tz_info": tz_meta,
            "server_today": server_today,
            "total_working_days": total_working_days,
            "minifactories": minifactories,
            "calendar": cal_records,
            "has_crm_rollover": bool(crm_full["available"]),
            "has_data": len(product_catalog) > 0,
            "missing_files": [],
            "missing_required_files": [],
            "db_summary": db_summary or {},
            "periods": list(periods or []),
            "plan_revision": plan_revision,
        },
        "products": product_catalog,
        "daily_events": daily_part_events,
        "daily_reconciliation": daily_reconciliation,
        "deviations": filtered_devs,
        "report_day_deviations": rep_devs,
        "mf_4m_deviations": mf_devs,
        "today_escalations": today_esc_list,
        "callouts": callouts_list,
        "manpower_actions": manpower_actions_map,
        "planner_rows": merged_plan_rows,
        "team_leader_actuals": tl_actuals_list,
        "workflow_audit_log": audit_log_list,
        "rmpm": rmpm_payload,
        "crm": {
            "available": crm_full["available"],
            "cutoff_date": crm_full["cutoff_date"],
            "cutoff_week": crm_full["cutoff_week"],
            "weeks": crm_full["weeks"],
            "lines": crm_full["lines"],
            "rows": crm_full["rows"],
            "rollover_meta": rollover_meta,
        },
        "daily_exec": {
            "cutoff_date": default_ref_date,
            "lines": all_lines,
            "part_daily": part_daily_records,
            "weekly": weekly_summary,
            "week_parts": week_part_rows,
            "crm_daily_act": crm_daily_act_records,
            "calendar_weeks": calendar_weeks_rows,
        },
        "manpower": manpower_payload,
        "biometric_summary": bio_summary_val,
        "missing_price_exceptions": missing_price_exceptions,
        "inventory": inv_payload,
        "mp_calc": mp_calc_payload,
    }


def _filter_meta_mfs(meta: Dict[str, Any], mfs_scope: Any) -> Dict[str, Any]:
    mf_list = normalize_mf_scope_list(mfs_scope)
    if "ALL" in mf_list:
        return meta
    orig = meta.get("minifactories") or []
    filtered = [m for m in orig if mf_matches(mf_list, m)]
    return {**meta, "minifactories": filtered if filtered else mf_list}


def _scope_daily_events_shifts(events: Sequence[Dict[str, Any]], shifts_scope: Any) -> List[Dict[str, Any]]:
    sh_list = normalize_shift_scope_list(shifts_scope)
    if "ALL" in sh_list:
        return list(events)
    out: List[Dict[str, Any]] = []
    for ev in events:
        row = dict(ev)
        if "A" not in sh_list:
            row["shift_a"] = 0
            row["act_shift_a"] = 0
        if "B" not in sh_list:
            row["shift_b"] = 0
            row["act_shift_b"] = 0
        if "C" not in sh_list:
            row["shift_c"] = 0
            row["act_shift_c"] = 0
        out.append(row)
    return out


# ==============================================================================
# ROLE-SCOPED PAYLOAD PROJECTION (10 SYSTEM ROLES — v43)
# ==============================================================================
def build_scoped_data_for_user(
    full_payload: Dict[str, Any],
    safe_user: Optional[Dict[str, Any]],
    *,
    biometric_summary_provider: Optional[Callable[[Optional[str]], Dict[str, Any]]] = None,
) -> Dict[str, Any]:
    if not safe_user:
        return full_payload

    role = str(safe_user.get("role") or "").upper()
    # Plant Head & Data Admin: Full plant-wide payload including Biometric, MP Calc, Missing Price
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return full_payload

    assigned_mfs = normalize_mf_scope_list(safe_user.get("assigned_mf"), safe_user.get("assigned_mfs"))
    assigned_shifts = normalize_shift_scope_list(safe_user.get("assigned_shift"), safe_user.get("assigned_shifts"))
    mf_scope_csv = "ALL" if "ALL" in assigned_mfs else ",".join(assigned_mfs)
    meta = full_payload.get("meta") or {}
    default_ref = meta.get("default_ref_date", "")

    empty_rmpm = {
        "available": False,
        "cutoff_date": default_ref,
        "dates": [],
        "weeks": [],
        "suppliers": [],
        "part1": [],
        "part2": [],
        "hyundai": [],
        "solean": [],
    }
    empty_crm = {
        "available": False,
        "cutoff_date": "",
        "cutoff_week": 1,
        "weeks": [],
        "lines": [],
        "rows": [],
        "rollover_meta": None,
    }
    empty_daily_exec = {
        "cutoff_date": default_ref,
        "lines": [],
        "part_daily": [],
        "weekly": [],
        "week_parts": [],
        "crm_daily_act": [],
        "calendar_weeks": [],
    }
    empty_manpower = {
        "available": False,
        "folder_path": "",
        "cutoff_date": "",
        "default_year": "",
        "default_month": "",
        "years": [],
        "months": [],
        "units": [],
        "shifts": [],
        "categories": [],
        "dates": [],
        "records": [],
        "employees": [],
        "requirements_by_month": {},
        "working_days_by_month": {},
    }
    empty_bio = _empty_biometric_summary()
    empty_inv = _empty_inventory_payload()
    empty_mp_calc = _empty_mp_calc_payload()

    def _get_bio_summary(mf_scope: Optional[str] = None) -> Dict[str, Any]:
        if biometric_summary_provider is not None:
            try:
                return biometric_summary_provider(mf_scope)
            except Exception:
                return empty_bio
        return full_payload.get("biometric_summary") or empty_bio

    # Operation Head & Executive Viewer: Plant-wide executive visibility
    # (Biometric, Manpower Calc & Missing Price restricted to Data Admin & Plant Head)
    if role in ("OPERATION_HEAD", EXECUTIVE_VIEWER_ROLE):
        return {
            **full_payload,
            "biometric_summary": empty_bio,
            "mp_calc": empty_mp_calc,
            "missing_price_exceptions": [],
        }

    # 1. TEAM LEADER: Assigned MF(s) & Shift(s) — Team Leader Shift Entry ONLY
    if role == "TEAM_LEADER":
        scoped_products = [
            p for p in (full_payload.get("products") or [])
            if mf_matches(assigned_mfs, p.get("mf", ""))
        ]
        dev_pred = lambda d: (
            mf_matches(assigned_mfs, d.get("Mini Factory", ""))
            and (not d.get("Shift") or d.get("Shift") == "ALL" or shift_matches(assigned_shifts, d.get("Shift", "")))
        )
        return {
            "meta": _filter_meta_mfs(meta, assigned_mfs),
            "products": scoped_products,
            "daily_events": [],
            "daily_reconciliation": [],
            "deviations": [d for d in (full_payload.get("deviations") or []) if dev_pred(d)],
            "report_day_deviations": [d for d in (full_payload.get("report_day_deviations") or []) if dev_pred(d)],
            "mf_4m_deviations": [d for d in (full_payload.get("mf_4m_deviations") or []) if dev_pred(d)],
            "today_escalations": [],
            "callouts": [],
            "manpower_actions": {},
            "planner_rows": [
                r for r in (full_payload.get("planner_rows") or [])
                if mf_matches(assigned_mfs, r.get("mf", ""))
            ],
            "team_leader_actuals": [
                a for a in (full_payload.get("team_leader_actuals") or [])
                if mf_matches(assigned_mfs, a.get("mf", ""))
                and shift_matches(assigned_shifts, a.get("shift", ""))
            ],
            "workflow_audit_log": [],
            "rmpm": empty_rmpm,
            "crm": empty_crm,
            "daily_exec": empty_daily_exec,
            "manpower": empty_manpower,
            "biometric_summary": empty_bio,
            "missing_price_exceptions": [],
            "inventory": empty_inv,
            "mp_calc": empty_mp_calc,
        }

    # 2. SHIFT SUPERVISOR: Assigned MF(s) (or plant-wide if ALL) — shift-filtered actuals/devs/audit
    if role == "SHIFT_SUPERVISOR":
        has_mf_limit = "ALL" not in assigned_mfs
        scoped_products = [
            p for p in (full_payload.get("products") or [])
            if (not has_mf_limit or mf_matches(assigned_mfs, p.get("mf", "")))
        ]
        scoped_part_set = {p.get("part") for p in scoped_products}
        ss_dev_pred = lambda d: (
            (not has_mf_limit or mf_matches(assigned_mfs, d.get("Mini Factory", "")))
            and (not d.get("Shift") or d.get("Shift") == "ALL" or shift_matches(assigned_shifts, d.get("Shift", "")))
        )
        scoped_events = (
            [e for e in (full_payload.get("daily_events") or []) if e.get("part") in scoped_part_set]
            if has_mf_limit
            else list(full_payload.get("daily_events") or [])
        )
        scoped_events = _scope_daily_events_shifts(scoped_events, assigned_shifts)
        scoped_de = full_payload.get("daily_exec") or empty_daily_exec
        if has_mf_limit:
            scoped_de = {
                **scoped_de,
                "part_daily": [p for p in (scoped_de.get("part_daily") or []) if mf_matches(assigned_mfs, p.get("mf", ""))],
                "week_parts": [w for w in (scoped_de.get("week_parts") or []) if mf_matches(assigned_mfs, w.get("mf", ""))],
                "crm_daily_act": [
                    c for c in (scoped_de.get("crm_daily_act") or [])
                    if (c.get("mf") and mf_matches(assigned_mfs, c.get("mf", ""))) or c.get("part") in scoped_part_set
                ],
            }
        return {
            **full_payload,
            "meta": _filter_meta_mfs(meta, assigned_mfs) if has_mf_limit else meta,
            "products": scoped_products,
            "daily_events": scoped_events,
            "daily_reconciliation": [
                r for r in (full_payload.get("daily_reconciliation") or [])
                if (not has_mf_limit or mf_matches(assigned_mfs, r.get("mf", "")))
            ],
            "planner_rows": [
                r for r in (full_payload.get("planner_rows") or [])
                if (not has_mf_limit or mf_matches(assigned_mfs, r.get("mf", "")))
            ],
            "today_escalations": [
                e for e in (full_payload.get("today_escalations") or [])
                if (not has_mf_limit or mf_matches(assigned_mfs, e.get("Mini Factory", "")))
            ],
            "deviations": [d for d in (full_payload.get("deviations") or []) if ss_dev_pred(d)],
            "report_day_deviations": [d for d in (full_payload.get("report_day_deviations") or []) if ss_dev_pred(d)],
            "mf_4m_deviations": [d for d in (full_payload.get("mf_4m_deviations") or []) if ss_dev_pred(d)],
            "team_leader_actuals": [
                a for a in (full_payload.get("team_leader_actuals") or [])
                if (not has_mf_limit or mf_matches(assigned_mfs, a.get("mf", "")))
                and shift_matches(assigned_shifts, a.get("shift", ""))
            ],
            "workflow_audit_log": [
                lg for lg in (full_payload.get("workflow_audit_log") or [])
                if (not has_mf_limit or not lg.get("mf") or mf_matches(assigned_mfs, lg.get("mf", "")))
                and (not lg.get("shift") or lg.get("shift") == "ALL" or shift_matches(assigned_shifts, lg.get("shift", "")))
            ],
            "daily_exec": scoped_de,
            "rmpm": empty_rmpm,
            "crm": empty_crm,
            "biometric_summary": empty_bio,
            "missing_price_exceptions": [],
            "inventory": empty_inv,
            "mp_calc": empty_mp_calc,
        }

    # 3. PRODUCTION PLANNER: Plant-wide — no Biometric, MP Calc, Workflow Audit, Missing Price
    if role == "PRODUCTION_PLANNER":
        return {
            **full_payload,
            "biometric_summary": empty_bio,
            "mp_calc": empty_mp_calc,
            "workflow_audit_log": [],
            "missing_price_exceptions": [],
        }

    # 4 & 5. PRODUCTION COORDINATOR & MF MANAGER: Assigned Mini Factory(ies)
    # (MF Manager also receives mp_calc; Production Coordinator does not)
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER"):
        scoped_products = [
            p for p in (full_payload.get("products") or [])
            if mf_matches(assigned_mfs, p.get("mf", ""))
        ]
        scoped_part_set = {p.get("part") for p in scoped_products}
        mp = full_payload.get("manpower") or empty_manpower
        if mp.get("available"):
            scoped_mp = {
                **mp,
                "units": [u for u in (mp.get("units") or []) if mf_matches(assigned_mfs, u)],
                "records": [r for r in (mp.get("records") or []) if mf_matches(assigned_mfs, r.get("unit", ""))],
                "employees": [e for e in (mp.get("employees") or []) if mf_matches(assigned_mfs, e.get("unit", ""))],
            }
        else:
            scoped_mp = mp

        de = full_payload.get("daily_exec") or empty_daily_exec
        scoped_de = {
            **de,
            "part_daily": [p for p in (de.get("part_daily") or []) if mf_matches(assigned_mfs, p.get("mf", ""))],
            "week_parts": [w for w in (de.get("week_parts") or []) if mf_matches(assigned_mfs, w.get("mf", ""))],
            "crm_daily_act": [
                c for c in (de.get("crm_daily_act") or [])
                if (c.get("mf") and mf_matches(assigned_mfs, c.get("mf", ""))) or c.get("part") in scoped_part_set
            ],
        }
        scoped_bio = _get_bio_summary(mf_scope_csv)
        return {
            "meta": _filter_meta_mfs(meta, assigned_mfs),
            "products": scoped_products,
            "daily_events": [
                e for e in (full_payload.get("daily_events") or [])
                if e.get("part") in scoped_part_set
            ],
            "daily_reconciliation": [
                r for r in (full_payload.get("daily_reconciliation") or [])
                if mf_matches(assigned_mfs, r.get("mf", ""))
            ],
            "deviations": [
                d for d in (full_payload.get("deviations") or [])
                if mf_matches(assigned_mfs, d.get("Mini Factory", ""))
            ],
            "report_day_deviations": [
                d for d in (full_payload.get("report_day_deviations") or [])
                if mf_matches(assigned_mfs, d.get("Mini Factory", ""))
            ],
            "mf_4m_deviations": [
                d for d in (full_payload.get("mf_4m_deviations") or [])
                if mf_matches(assigned_mfs, d.get("Mini Factory", ""))
            ],
            "today_escalations": [
                e for e in (full_payload.get("today_escalations") or [])
                if mf_matches(assigned_mfs, e.get("Mini Factory", ""))
            ],
            "callouts": list(full_payload.get("callouts") or []),
            "manpower_actions": copy.deepcopy(full_payload.get("manpower_actions") or {}),
            "planner_rows": [
                r for r in (full_payload.get("planner_rows") or [])
                if mf_matches(assigned_mfs, r.get("mf", ""))
            ],
            "team_leader_actuals": [
                a for a in (full_payload.get("team_leader_actuals") or [])
                if mf_matches(assigned_mfs, a.get("mf", ""))
            ],
            "workflow_audit_log": [
                lg for lg in (full_payload.get("workflow_audit_log") or [])
                if mf_matches(assigned_mfs, lg.get("mf", ""))
            ],
            "rmpm": full_payload.get("rmpm") or empty_rmpm,
            "crm": full_payload.get("crm") or empty_crm,
            "daily_exec": scoped_de,
            "manpower": scoped_mp,
            "biometric_summary": scoped_bio,
            "missing_price_exceptions": [],
            "inventory": full_payload.get("inventory") or empty_inv,
            "mp_calc": (full_payload.get("mp_calc") or empty_mp_calc) if role == "MF_MANAGER" else empty_mp_calc,
        }

    # 6. HR TEAM MEMBER: Plant-wide Biometric Manpower & Biometric Upload Hub ONLY
    if role == "HR_TEAM":
        return {
            "meta": meta,
            "products": [],
            "daily_events": [],
            "daily_reconciliation": [],
            "deviations": [],
            "report_day_deviations": [],
            "mf_4m_deviations": [],
            "today_escalations": [],
            "callouts": [],
            "manpower_actions": copy.deepcopy(full_payload.get("manpower_actions") or {}),
            "planner_rows": [],
            "team_leader_actuals": [],
            "workflow_audit_log": [],
            "rmpm": empty_rmpm,
            "crm": empty_crm,
            "daily_exec": empty_daily_exec,
            "manpower": full_payload.get("manpower") or empty_manpower,
            "biometric_summary": _get_bio_summary(None),
            "missing_price_exceptions": [],
            "inventory": empty_inv,
            "mp_calc": empty_mp_calc,
        }

    # 7. PURCHASE & PROCUREMENT TEAM: RMPM Monitoring, Inventory Control Tower & Supply Chain Uploads ONLY
    if role == "PROCUREMENT_TEAM":
        return {
            "meta": meta,
            "products": [],
            "daily_events": [],
            "daily_reconciliation": [],
            "deviations": [],
            "report_day_deviations": [],
            "mf_4m_deviations": [],
            "today_escalations": [],
            "callouts": [],
            "manpower_actions": {},
            "planner_rows": [],
            "team_leader_actuals": [],
            "workflow_audit_log": [],
            "rmpm": full_payload.get("rmpm") or empty_rmpm,
            "crm": empty_crm,
            "daily_exec": empty_daily_exec,
            "manpower": empty_manpower,
            "biometric_summary": empty_bio,
            "missing_price_exceptions": [],
            "inventory": full_payload.get("inventory") or empty_inv,
            "mp_calc": empty_mp_calc,
        }

    return {
        **full_payload,
        "biometric_summary": empty_bio,
        "mp_calc": empty_mp_calc,
        "missing_price_exceptions": [],
    }
