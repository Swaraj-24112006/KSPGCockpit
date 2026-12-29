"""Styled Excel (openpyxl) & Controlled FF/LOG/001 PDF (pure-Python PDF 1.4) exporters.

Ports server/export4mExcel.ts, server/exportBiometricExcel.ts, src/utils/planRevisionRules.ts,
and server/exportPlanPdf.ts with zero local disk writes and zero external PDF library dependencies.
"""
from __future__ import annotations

import io
import re
from datetime import date, datetime, timedelta, timezone as dt_timezone
from typing import Any, Dict, List, Optional, Sequence, Tuple
from zoneinfo import ZoneInfo

import openpyxl
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter

from .todo_rules import (
    compute_days_overdue,
    format_short_date_ddmmm,
    is_mf_manager_final_locked,
    normalize_escalation_yn,
    sanitize_spreadsheet_cell,
)

MONTHS_SHORT = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
WEEKDAYS_SHORT = ("Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun")


# ==============================================================================
# 1. STYLED 4M ACTION TRACKER EXCEL EXPORT (POST /api/4m/export-xlsx)
# ==============================================================================
def build_formatted_4m_excel_bytes(
    rows: Sequence[Dict[str, Any]],
    *,
    period_label: str,
    server_today: str,
    department_filter: str = "ALL",
    exported_by: str = "",
) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "4M Action Tracker"
    ws.freeze_panes = "A6"
    ws.page_setup.orientation = ws.ORIENTATION_LANDSCAPE
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0

    cols = [
        ("#", 5, "center"),
        ("Deviation Type", 18, "center"),
        ("Report Date", 13, "center"),
        ("Mini Factory", 12, "center"),
        ("Shift", 8, "center"),
        ("Product No.", 15, "left"),
        ("Product Name", 22, "left"),
        ("4M Category", 12, "center"),
        ("Department", 20, "left"),
        ("Issues (Root Cause)", 34, "left"),
        ("Action Taken / Recovery Plan", 34, "left"),
        ("Responsible", 18, "left"),
        ("Target Date", 13, "center"),
        ("Overdue (d)", 11, "center"),
        ("Recoverable", 12, "center"),
        ("Escalation", 11, "center"),
        ("Status", 13, "center"),
        ("Approval State", 18, "center"),
        ("Action Update / Closure Remarks (Fill & Reply)", 30, "left"),
    ]
    last_col = len(cols)
    last_letter = get_column_letter(last_col)

    banner_fill = PatternFill("solid", fgColor="0F2544")
    header_fill = PatternFill("solid", fgColor="17365D")
    sub_fill = PatternFill("solid", fgColor="E2E8F0")
    zebra_fill = PatternFill("solid", fgColor="F8FAFC")
    reply_fill = PatternFill("solid", fgColor="FEF9C3")
    red_fill = PatternFill("solid", fgColor="FEE2E2")
    green_fill = PatternFill("solid", fgColor="DCFCE7")
    amber_fill = PatternFill("solid", fgColor="FEF3C7")

    thin_side = Side(style="thin", color="CBD5E1")
    thin_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    open_cnt = sum(1 for r in rows if str(r.get("Status") or "Open").strip().lower() not in ("closed", "resolved"))
    closed_cnt = len(rows) - open_cnt
    esc_cnt = sum(1 for r in rows if normalize_escalation_yn(r.get("Escalation")) == "Yes")
    overdue_cnt = sum(
        1 for r in rows if compute_days_overdue(r.get("Target Date"), r.get("Status"), server_today) > 0
    )

    ws.merge_cells(f"A1:{last_letter}1")
    c1 = ws["A1"]
    c1.value = sanitize_spreadsheet_cell(f"4M DEVIATION & ESCALATION ACTION TRACKER — {period_label}")
    c1.fill = banner_fill
    c1.font = Font(bold=True, size=13, color="FFFFFF")
    c1.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[1].height = 28

    ws.merge_cells(f"A2:{last_letter}2")
    c2 = ws["A2"]
    c2.value = sanitize_spreadsheet_cell(
        f"Department Filter: {department_filter or 'ALL'}  |  As of: {server_today}  |  Exported by: {exported_by or 'Executive MIS'}"
    )
    c2.fill = sub_fill
    c2.font = Font(size=9.5, color="334155")
    c2.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[2].height = 20

    ws.merge_cells(f"A3:{last_letter}3")
    c3 = ws["A3"]
    c3.value = sanitize_spreadsheet_cell(
        f"Total Entries: {len(rows)}   •   Open / Active: {open_cnt}   •   Closed: {closed_cnt}   •   Escalated (Yes): {esc_cnt}   •   Overdue: {overdue_cnt}"
    )
    c3.fill = PatternFill("solid", fgColor="EFF6FF")
    c3.font = Font(bold=True, size=10, color="1E3A8A")
    c3.alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws.row_dimensions[3].height = 22
    ws.row_dimensions[4].height = 6

    # Header row 5
    ws.row_dimensions[5].height = 24
    for idx, (hdr, width, _) in enumerate(cols, start=1):
        ws.column_dimensions[get_column_letter(idx)].width = width
        cell = ws.cell(row=5, column=idx, value=hdr)
        cell.fill = header_fill
        cell.font = Font(bold=True, size=9.5, color="FFFFFF")
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = thin_border

    for r_idx, r in enumerate(rows, start=1):
        row_num = 5 + r_idx
        dev_type = "Report day deviation" if str(r.get("Deviation_Type") or "").upper() == "REPORT_DAY" else "MF 4M Deviation"
        overdue_d = compute_days_overdue(r.get("Target Date"), r.get("Status"), server_today)
        esc_yn = normalize_escalation_yn(r.get("Escalation"))
        st_text = str(r.get("Status") or "Open").strip()
        wf_lbl = "Final Locked" if is_mf_manager_final_locked(r) else str(r.get("Workflow_Status") or "Pending").replace("_", " ").title()

        vals = [
            r_idx,
            dev_type,
            format_short_date_ddmmm(str(r.get("Report_Date") or r.get("Entry_Date") or "")),
            str(r.get("Mini Factory") or ""),
            str(r.get("Shift") or "ALL"),
            str(r.get("Product Number") or "ALL"),
            str(r.get("Product Name") or ""),
            str(r.get("4M Category") or ""),
            str(r.get("Department") or "--"),
            str(r.get("Issues") or ""),
            str(r.get("Action Taken") or ""),
            str(r.get("Responsible") or ""),
            format_short_date_ddmmm(str(r.get("Target Date") or "")),
            overdue_d if overdue_d > 0 else "--",
            str(r.get("Recoverable") or "Yes"),
            esc_yn,
            st_text,
            wf_lbl,
            "",
        ]
        is_even = r_idx % 2 == 0
        for c_idx, raw_val in enumerate(vals, start=1):
            align_h = cols[c_idx - 1][2]
            clean_val = raw_val if isinstance(raw_val, (int, float)) else sanitize_spreadsheet_cell(raw_val)
            cell = ws.cell(row=row_num, column=c_idx, value=clean_val)
            cell.font = Font(size=9, color="0F172A")
            cell.alignment = Alignment(horizontal=align_h, vertical="top", wrap_text=True)
            cell.border = thin_border

            if c_idx == last_col:
                cell.fill = reply_fill
            elif c_idx == 14 and overdue_d > 0:
                cell.fill = red_fill
                cell.font = Font(size=9, bold=True, color="991B1B")
            elif c_idx == 16 and esc_yn == "Yes":
                cell.fill = red_fill
                cell.font = Font(size=9, bold=True, color="991B1B")
            elif c_idx == 17:
                low_st = st_text.lower()
                if low_st in ("closed", "resolved"):
                    cell.fill = green_fill
                    cell.font = Font(size=9, bold=True, color="166534")
                elif "progress" in low_st:
                    cell.fill = amber_fill
                    cell.font = Font(size=9, bold=True, color="92400E")
                else:
                    cell.fill = red_fill
                    cell.font = Font(size=9, bold=True, color="991B1B")
            elif is_even:
                cell.fill = zebra_fill

    ws.auto_filter.ref = f"A5:{last_letter}{max(5, 5 + len(rows))}"

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# ==============================================================================
# 2. STYLED BIOMETRIC MANPOWER 2-SHEET EXCEL EXPORT (POST /api/biometric-manpower/export-xlsx)
# ==============================================================================
def build_formatted_biometric_excel_bytes(
    mf_rows: Sequence[Dict[str, Any]],
    chronic_rows: Sequence[Dict[str, Any]],
    followups: Dict[str, Dict[str, Any]],
    *,
    period_label: str,
    date_range_label: str,
    workforce_filter: str,
    exported_by: str,
) -> bytes:
    wb = openpyxl.Workbook()
    banner_fill = PatternFill("solid", fgColor="0F2544")
    header_fill = PatternFill("solid", fgColor="17365D")
    sub_fill = PatternFill("solid", fgColor="E2E8F0")
    zebra_fill = PatternFill("solid", fgColor="F8FAFC")
    thin_side = Side(style="thin", color="CBD5E1")
    thin_border = Border(left=thin_side, right=thin_side, top=thin_side, bottom=thin_side)

    # Sheet 1: Plan vs Actual
    ws1 = wb.active
    ws1.title = "Plan vs Actual"
    ws1.freeze_panes = "A5"
    ws1.merge_cells("A1:N1")
    ws1["A1"] = sanitize_spreadsheet_cell(f"BIOMETRIC MANPOWER PLAN VS ACTUAL — {period_label}")
    ws1["A1"].fill = banner_fill
    ws1["A1"].font = Font(bold=True, size=13, color="FFFFFF")
    ws1["A1"].alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws1.row_dimensions[1].height = 28

    ws1.merge_cells("A2:N2")
    ws1["A2"] = sanitize_spreadsheet_cell(
        f"Range: {date_range_label}  |  Workforce: {workforce_filter}  |  12-Hr Shifts (A1/B1/≥10.5h) = 1.5 Shift-Eq  |  Absenteeism = (Absent + Leave) / Eligible  |  Exported by: {exported_by}"
    )
    ws1["A2"].fill = sub_fill
    ws1["A2"].font = Font(size=9, color="334155")
    ws1["A2"].alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws1.row_dimensions[2].height = 20

    s1_cols = [
        ("Mini Factory", 15),
        ("Daily Plan", 12),
        ("Avg Shift-Eq", 13),
        ("Avg Heads", 12),
        ("Direct Eq", 12),
        ("Contract Eq", 12),
        ("Delta Eq", 11),
        ("Fulfillment %", 13),
        ("Shift A Eq", 11),
        ("Shift B Eq", 11),
        ("Shift C Eq", 11),
        ("12h Shifts", 11),
        ("Absent+Leave", 13),
        ("Absenteeism %", 14),
    ]
    ws1.row_dimensions[4].height = 22
    for idx, (h, w) in enumerate(s1_cols, start=1):
        ws1.column_dimensions[get_column_letter(idx)].width = w
        c = ws1.cell(row=4, column=idx, value=h)
        c.fill = header_fill
        c.font = Font(bold=True, size=9.5, color="FFFFFF")
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = thin_border

    for r_i, m in enumerate(mf_rows, start=1):
        rn = 4 + r_i
        vals = [
            m.get("mf", ""),
            m.get("plan", 0),
            m.get("actual_eq", 0),
            m.get("physical_present", 0),
            m.get("direct_eq", 0),
            m.get("contract_eq", 0),
            m.get("delta_eq", 0),
            m.get("fulfillment_pct", 0),
            m.get("eq_shift_a", 0),
            m.get("eq_shift_b", 0),
            m.get("eq_shift_c", 0),
            m.get("shift_12h_count", 0),
            m.get("absent_total", 0),
            m.get("absenteeism_pct", 0),
        ]
        for ci, v in enumerate(vals, start=1):
            cell = ws1.cell(row=rn, column=ci, value=v if isinstance(v, (int, float)) else sanitize_spreadsheet_cell(v))
            cell.border = thin_border
            cell.font = Font(size=9.5)
            cell.alignment = Alignment(horizontal="left" if ci == 1 else "right", vertical="center")
            if r_i % 2 == 0:
                cell.fill = zebra_fill

    # Sheet 2: Absenteeism Follow-Up
    ws2 = wb.create_sheet("Absenteeism Follow-Up")
    ws2.freeze_panes = "A5"
    ws2.merge_cells("A1:O1")
    ws2["A1"] = sanitize_spreadsheet_cell(f"CHRONIC ABSENTEEISM & HR FOLLOW-UP REGISTER — {period_label}")
    ws2["A1"].fill = banner_fill
    ws2["A1"].font = Font(bold=True, size=13, color="FFFFFF")
    ws2["A1"].alignment = Alignment(vertical="center", horizontal="left", indent=1)
    ws2.row_dimensions[1].height = 28

    s2_cols = [
        ("Emp No", 12), ("Employee Name", 24), ("Source", 11), ("MF", 12), ("Category / Skill", 18),
        ("Line Manager / Contractor", 24), ("Present", 10), ("Absent", 10), ("Leave", 10),
        ("Total Abs", 11), ("Max Streak", 11), ("Absent %", 11), ("Chronic", 10),
        ("HR Status", 16), ("Supervisor Action / Owner", 34),
    ]
    ws2.row_dimensions[4].height = 22
    for idx, (h, w) in enumerate(s2_cols, start=1):
        ws2.column_dimensions[get_column_letter(idx)].width = w
        c = ws2.cell(row=4, column=idx, value=h)
        c.fill = header_fill
        c.font = Font(bold=True, size=9.5, color="FFFFFF")
        c.alignment = Alignment(horizontal="center", vertical="center")
        c.border = thin_border

    for r_i, emp in enumerate(chronic_rows, start=1):
        rn = 4 + r_i
        fu = followups.get(emp.get("emp_key", ""), {})
        sup_txt = " | ".join(p for p in [fu.get("supervisor_action", ""), f"Owner: {fu['owner']}" if fu.get("owner") else "", f"Target: {fu['target_date']}" if fu.get("target_date") else ""] if p)
        vals = [
            emp.get("emp_no", ""),
            emp.get("name", ""),
            emp.get("source_type", ""),
            emp.get("mapped_mf", ""),
            emp.get("skill_type") or emp.get("category", ""),
            emp.get("contractor_name") or emp.get("line_manager", ""),
            emp.get("present_days", 0),
            emp.get("absent_days", 0),
            emp.get("leave_days", 0),
            emp.get("absent_total", 0),
            emp.get("max_consec_absent", 0),
            emp.get("absenteeism_pct", 0),
            "CHRONIC" if emp.get("is_chronic") else "Monitor",
            fu.get("hr_status", "Open"),
            sup_txt,
        ]
        for ci, v in enumerate(vals, start=1):
            cell = ws2.cell(row=rn, column=ci, value=v if isinstance(v, (int, float)) else sanitize_spreadsheet_cell(v))
            cell.border = thin_border
            cell.font = Font(size=9)
            cell.alignment = Alignment(horizontal="right" if isinstance(v, (int, float)) else "left", vertical="center")
            if r_i % 2 == 0:
                cell.fill = zebra_fill

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


# ==============================================================================
# 3. PLAN REVISION RULES & PURE-PYTHON CONTROLLED PDF GENERATOR (FF/LOG/001)
# ==============================================================================
def format_ist_timestamp(iso_str: Optional[str]) -> str:
    if not iso_str or not isinstance(iso_str, str):
        return "--"
    try:
        s = iso_str.strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(s)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=dt_timezone.utc)
        ist = dt.astimezone(ZoneInfo("Asia/Kolkata"))
        return f"{ist.day:02d}-{MONTHS_SHORT[ist.month - 1]}-{ist.year} {ist.hour:02d}:{ist.minute:02d} IST"
    except Exception:
        return "--"


def format_plan_form_date(iso_date: str) -> str:
    m = re.match(r"^(\d{4})-(\d{2})-(\d{2})$", str(iso_date or "").strip())
    if not m:
        return str(iso_date or "--")
    mi = int(m.group(2)) - 1
    mon = MONTHS_SHORT[mi] if 0 <= mi < 12 else m.group(2)
    return f"{m.group(3)}-{mon}-{m.group(1)[2:]}"


def format_plan_form_weekday(iso_date: str) -> str:
    try:
        d = date.fromisoformat(str(iso_date or "").strip())
        return WEEKDAYS_SHORT[d.weekday()]
    except Exception:
        return ""


def resolve_plan_pdf_dates(
    selected_date: str,
    available_dates: Sequence[str] = (),
    explicit_day2: str = "",
) -> Dict[str, str]:
    iso_re = re.compile(r"^\d{4}-\d{2}-\d{2}$")
    sorted_dates = sorted({d for d in available_dates if iso_re.match(str(d or ""))})
    clean_sel = str(selected_date or "").strip()
    day1 = clean_sel if iso_re.match(clean_sel) else (sorted_dates[-1] if sorted_dates else date.today().isoformat())
    day2 = ""
    clean_exp2 = str(explicit_day2 or "").strip()

    if iso_re.match(clean_exp2) and clean_exp2 != day1:
        if clean_exp2 < day1:
            day1, day2 = clean_exp2, day1
        else:
            day2 = clean_exp2
    elif len(sorted_dates) >= 2:
        if day1 in sorted_dates:
            idx = sorted_dates.index(day1)
            if idx < len(sorted_dates) - 1:
                day2 = sorted_dates[idx + 1]
            else:
                day2 = day1
                day1 = sorted_dates[idx - 1]
        else:
            after = next((d for d in sorted_dates if d > day1), None)
            if after:
                day2 = after
            else:
                day2 = day1
                day1 = sorted_dates[-1]
    else:
        day2 = (date.fromisoformat(day1) + timedelta(days=1)).isoformat()

    return {
        "day1": day1,
        "day2": day2,
        "day1Label": format_plan_form_date(day1),
        "day2Label": format_plan_form_date(day2),
        "day1Weekday": format_plan_form_weekday(day1),
        "day2Weekday": format_plan_form_weekday(day2),
    }


def _fmt_shift_qty(val: Any) -> str:
    try:
        n = float(val or 0)
        if n <= 0:
            return ""
        return str(int(round(n))) if abs(n - round(n)) < 1e-6 else f"{n:.2f}".rstrip("0").rstrip(".")
    except Exception:
        return ""


def build_plan_pdf_line_groups(
    day1_rows: Sequence[Dict[str, Any]],
    day2_rows: Sequence[Dict[str, Any]],
    catalog_fallback: Sequence[Dict[str, Any]] = (),
    include_zero: bool = False,
) -> List[Dict[str, Any]]:
    cat_map: Dict[str, Dict[str, Any]] = {}
    line_rank: Dict[str, int] = {}
    for c in catalog_fallback:
        p = str(c.get("part") or "").strip()
        if not p:
            continue
        ln = str(c.get("line") or "").strip()
        if ln and ln not in line_rank:
            line_rank[ln] = len(line_rank)
        cat_map[p] = {
            "part": p,
            "name": str(c.get("name") or "").strip(),
            "line": ln,
            "std_routing": c.get("std_routing") or "",
            "alt_routing": c.get("alt_routing") or "",
            "std_pack_size": c.get("std_pack_size") or "",
        }

    acc_map: Dict[str, Dict[str, Any]] = {}

    def ensure(part: str, line_hint: str, name_hint: str) -> Dict[str, Any]:
        if part not in acc_map:
            cat = cat_map.get(part) or {}
            acc_map[part] = {
                "line": (line_hint or cat.get("line") or "General").strip() or "General",
                "part": part,
                "name": (name_hint or cat.get("name") or part).strip(),
                "std_routing": cat.get("std_routing", ""),
                "alt_routing": cat.get("alt_routing", ""),
                "std_pack_size": cat.get("std_pack_size", ""),
                "d1_a": 0.0, "d1_b": 0.0, "d1_c": 0.0,
                "d2_a": 0.0, "d2_b": 0.0, "d2_c": 0.0,
                "remarks": [],
            }
        return acc_map[part]

    if include_zero:
        for c in catalog_fallback:
            p = str(c.get("part") or "").strip()
            if p:
                ensure(p, str(c.get("line") or ""), str(c.get("name") or ""))

    for bucket, rows in (("d1", day1_rows), ("d2", day2_rows)):
        for r in rows:
            p = str(r.get("part") or "").strip()
            if not p:
                continue
            a = ensure(p, str(r.get("line") or ""), str(r.get("name") or ""))
            a[f"{bucket}_a"] += float(r.get("shift_a") or 0)
            a[f"{bucket}_b"] += float(r.get("shift_b") or 0)
            a[f"{bucket}_c"] += float(r.get("shift_c") or 0)
            rem = str(r.get("remarks") or "").strip()
            if rem and rem not in a["remarks"]:
                a["remarks"].append(rem)

    items = [
        a for a in acc_map.values()
        if include_zero or (a["d1_a"] + a["d1_b"] + a["d1_c"] + a["d2_a"] + a["d2_b"] + a["d2_c"] > 0) or a["remarks"]
    ]
    items.sort(key=lambda a: (line_rank.get(a["line"], 9999), a["line"], a["part"]))

    groups: Dict[str, List[Dict[str, str]]] = {}
    order: List[str] = []
    for a in items:
        if a["line"] not in groups:
            groups[a["line"]] = []
            order.append(a["line"])
        groups[a["line"]].append({
            "line": a["line"],
            "part": a["part"],
            "name": a["name"],
            "std_routing": _fmt_shift_qty(a["std_routing"]),
            "alt_routing": _fmt_shift_qty(a["alt_routing"]),
            "std_pack_size": _fmt_shift_qty(a["std_pack_size"]),
            "d1_a": _fmt_shift_qty(a["d1_a"]),
            "d1_b": _fmt_shift_qty(a["d1_b"]),
            "d1_c": _fmt_shift_qty(a["d1_c"]),
            "d2_a": _fmt_shift_qty(a["d2_a"]),
            "d2_b": _fmt_shift_qty(a["d2_b"]),
            "d2_c": _fmt_shift_qty(a["d2_c"]),
            "remarks": " | ".join(a["remarks"]),
        })
    return [{"line": ln, "rows": groups[ln]} for ln in order]


def format_plan_revision_text(meta: Optional[Dict[str, Any]]) -> str:
    if not meta or not meta.get("last_revised_at"):
        return "Plan revised: Not recorded yet"
    ts = format_ist_timestamp(meta.get("last_revised_at"))
    rev_no = int(meta.get("revision_no") or 0)
    rev_part = f" (Rev #{rev_no})" if rev_no > 0 else ""
    by = str(meta.get("last_revised_by") or "").strip()
    by_part = f" | by {by}" if by else ""
    return f"Last Plan Revised: {ts}{by_part}{rev_part}"


def sanitize_filename_segment(raw: str) -> str:
    cleaned = re.sub(r"[^A-Za-z0-9_-]+", "_", str(raw or "ALL")).strip("_")
    return cleaned or "ALL"


def _pdf_escape(text: str) -> str:
    ascii_txt = str(text or "").encode("latin-1", "replace").decode("latin-1")
    return ascii_txt.replace("\\", "\\\\").replace("(", "\\(").replace(")", "\\)")


def build_production_plan_pdf_bytes(
    *,
    mf_label: str,
    date_pair: Dict[str, str],
    groups: Sequence[Dict[str, Any]],
    revision: Optional[Dict[str, Any]] = None,
    printed_by: str = "",
    doc_no: str = "FF/LOG/001",
    doc_rev_no: str = "01",
    doc_rev_date: str = "11.02.2020",
) -> bytes:
    """Pure-Python A4 Landscape PDF 1.4 renderer matching FF/LOG/001 controlled layout."""
    page_w, page_h = 841.89, 595.28
    mx = 22.0
    cw = page_w - mx * 2  # 797.89

    # Column widths matching exportPlanPdf.ts
    col_widths = [78.0, 76.0, 146.0, 38.0, 38.0, 40.0, 35.0, 35.0, 35.0, 35.0, 35.0, 35.0, cw - 626.0]
    col_x = [mx]
    for w in col_widths[:-1]:
        col_x.append(col_x[-1] + w)

    flat_rows: List[Tuple[str, Dict[str, str]]] = []
    for g in groups:
        for idx, r in enumerate(g.get("rows") or []):
            flat_rows.append((g["line"] if idx == 0 else "", r))
    if not flat_rows:
        flat_rows.append(("—", {"part": "", "name": "No production plan rows for selected dates", "std_routing": "", "alt_routing": "", "std_pack_size": "", "d1_a": "", "d1_b": "", "d1_c": "", "d2_a": "", "d2_b": "", "d2_c": "", "remarks": ""}))

    rows_per_page = 22
    pages_data = [flat_rows[i:i + rows_per_page] for i in range(0, len(flat_rows), rows_per_page)]
    total_pages = len(pages_data)

    page_streams: List[bytes] = []
    rev_txt = format_plan_revision_text(revision)
    printed_ts = format_ist_timestamp(datetime.now(dt_timezone.utc).isoformat())

    def rect_cmd(x: float, y_top: float, w: float, h: float, fill_rgb: Optional[Tuple[float, float, float]] = None) -> str:
        y_pdf = page_h - y_top - h
        if fill_rgb:
            return f"q {fill_rgb[0]:.3f} {fill_rgb[1]:.3f} {fill_rgb[2]:.3f} rg 0 0 0 RG 0.7 w {x:.2f} {y_pdf:.2f} {w:.2f} {h:.2f} re B Q\n"
        return f"q 0 0 0 RG 0.6 w {x:.2f} {y_pdf:.2f} {w:.2f} {h:.2f} re S Q\n"

    def text_cmd(x: float, y_top: float, h: float, txt: str, size: float = 7.5, bold: bool = False, rgb: Tuple[float, float, float] = (0, 0, 0), max_chars: int = 40) -> str:
        t = str(txt or "")
        if len(t) > max_chars:
            t = t[:max(1, max_chars - 1)] + "."
        y_pdf = page_h - y_top - (h / 2.0) - (size * 0.35)
        f_ref = "/F2" if bold else "/F1"
        return f"BT {rgb[0]:.3f} {rgb[1]:.3f} {rgb[2]:.3f} rg {f_ref} {size:.1f} Tf {x:.2f} {y_pdf:.2f} Td ({_pdf_escape(t)}) Tj ET\n"

    for p_idx, page_rows in enumerate(pages_data, start=1):
        cmds: List[str] = []
        # Header 3 boxes
        top_y = 18.0
        bh = 52.0
        lw, rw = 166.0, 200.0
        mw = cw - lw - rw

        cmds.append(rect_cmd(mx, top_y, lw, 14.0, (0.118, 0.161, 0.231)))
        cmds.append(text_cmd(mx + 46, top_y, 14.0, "MINI FACTORY", 7.5, True, (1, 1, 1)))
        cmds.append(rect_cmd(mx, top_y + 14.0, lw, bh - 14.0, (0.973, 0.980, 0.988)))
        cmds.append(text_cmd(mx + 42, top_y + 14.0, bh - 14.0, mf_label.upper(), 14.0, True))

        cmds.append(rect_cmd(mx + lw, top_y, mw, bh, (1, 1, 1)))
        cmds.append(text_cmd(mx + lw + 60, top_y, bh, f"PRODUCTION PLAN - {mf_label.upper()}", 15.0, True))

        rx = mx + lw + mw
        m_h = bh / 3.0
        for mi, mline in enumerate((f"Document No.: {doc_no}", f"Document Rev. No.: {doc_rev_no}", f"Document Rev. Date: {doc_rev_date}")):
            cmds.append(rect_cmd(rx, top_y + mi * m_h, rw, m_h, (1, 1, 1)))
            cmds.append(text_cmd(rx + 6, top_y + mi * m_h, m_h, mline, 8.0, True, max_chars=36))

        # Revision banner
        rev_y = top_y + bh
        cmds.append(rect_cmd(mx, rev_y, cw, 16.0, (0.937, 0.965, 1.0)))
        cmds.append(text_cmd(mx + 14, rev_y, 16.0, rev_txt, 7.5, True, (0.118, 0.227, 0.541), max_chars=120))

        # Table headers (2 stacked rows: date headers + Shift A/B/C)
        th_y = rev_y + 18.0
        th1, th2 = 16.0, 15.0
        lav = (0.788, 0.820, 0.949)
        static_hdrs = [
            (0, "Line Name"), (1, "Part No."), (2, "Product Name"),
            (3, "Std Rtg"), (4, "Alt Rtg"), (5, "Pack"), (12, "Remarks"),
        ]
        for ci, lbl in static_hdrs:
            cmds.append(rect_cmd(col_x[ci], th_y, col_widths[ci], th1 + th2, lav))
            cmds.append(text_cmd(col_x[ci] + 4, th_y, th1 + th2, lbl, 7.5, True, max_chars=24))

        d1_lbl = f"{date_pair.get('day1Label', '')} ({date_pair.get('day1Weekday', '')})"
        d2_lbl = f"{date_pair.get('day2Label', '')} ({date_pair.get('day2Weekday', '')})"
        cmds.append(rect_cmd(col_x[6], th_y, 105.0, th1, lav))
        cmds.append(text_cmd(col_x[6] + 12, th_y, th1, d1_lbl, 7.5, True, max_chars=20))
        cmds.append(rect_cmd(col_x[9], th_y, 105.0, th1, lav))
        cmds.append(text_cmd(col_x[9] + 12, th_y, th1, d2_lbl, 7.5, True, max_chars=20))

        for offset, sh in enumerate(("A", "B", "C", "A", "B", "C")):
            ci = 6 + offset
            cmds.append(rect_cmd(col_x[ci], th_y + th1, col_widths[ci], th2, lav))
            cmds.append(text_cmd(col_x[ci] + 13, th_y + th1, th2, sh, 7.5, True))

        # Data rows
        ry = th_y + th1 + th2
        rh = 18.0
        for row_i, (ln_lbl, r) in enumerate(page_rows):
            bg = (0.980, 0.984, 0.992) if row_i % 2 == 1 else (1, 1, 1)
            vals = [
                ln_lbl, r["part"], r["name"], r["std_routing"], r["alt_routing"], r["std_pack_size"],
                r["d1_a"], r["d1_b"], r["d1_c"], r["d2_a"], r["d2_b"], r["d2_c"], r["remarks"],
            ]
            max_lens = [15, 15, 29, 7, 7, 7, 6, 6, 6, 6, 6, 6, 34]
            for ci, v in enumerate(vals):
                cmds.append(rect_cmd(col_x[ci], ry, col_widths[ci], rh, bg))
                if v:
                    cmds.append(text_cmd(col_x[ci] + 3, ry, rh, v, 7.2, bold=(ci in (0, 1)), max_chars=max_lens[ci]))
            ry += rh

        # Footer
        fy = page_h - 28.0
        footer_txt = f"Printed: {printed_ts}   |   By: {printed_by or 'Production MIS'}   |   Prepared By: __________   Approved By: __________   |   Page {p_idx} of {total_pages}"
        cmds.append(text_cmd(mx, fy, 16.0, footer_txt, 7.2, False, (0.25, 0.25, 0.25), max_chars=140))

        page_streams.append("".join(cmds).encode("latin-1", "replace"))

    # Assemble minimal valid PDF 1.4 document with Helvetica (F1) and Helvetica-Bold (F2)
    objects: List[bytes] = []
    objects.append(b"<< /Type /Catalog /Pages 2 0 R >>")
    # Placeholder for Pages object (index 1 -> obj 2)
    objects.append(b"")
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")        # obj 3
    objects.append(b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>")   # obj 4

    page_obj_nums: List[int] = []
    for stream in page_streams:
        content_obj_num = len(objects) + 1
        objects.append(
            f"<< /Length {len(stream)} >>\nstream\n".encode("ascii") + stream + b"\nendstream"
        )
        page_obj_num = len(objects) + 1
        page_obj_nums.append(page_obj_num)
        objects.append(
            f"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 {page_w:.2f} {page_h:.2f}] "
            f"/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents {content_obj_num} 0 R >>".encode("ascii")
        )

    kids_ref = " ".join(f"{n} 0 R" for n in page_obj_nums)
    objects[1] = f"<< /Type /Pages /Kids [{kids_ref}] /Count {len(page_obj_nums)} >>".encode("ascii")

    out = io.BytesIO()
    out.write(b"%PDF-1.4\n%\xe2\xe3\xcf\xd3\n")
    offsets: List[int] = [0]
    for obj_num, body in enumerate(objects, start=1):
        offsets.append(out.tell())
        out.write(f"{obj_num} 0 obj\n".encode("ascii"))
        out.write(body)
        out.write(b"\nendobj\n")

    xref_pos = out.tell()
    out.write(f"xref\n0 {len(objects) + 1}\n".encode("ascii"))
    out.write(b"0000000000 65535 f \n")
    for off in offsets[1:]:
        out.write(f"{off:010d} 00000 n \n".encode("ascii"))
    out.write(
        f"trailer\n<< /Size {len(objects) + 1} /Root 1 0 R >>\nstartxref\n{xref_pos}\n%%EOF\n".encode("ascii")
    )
    return out.getvalue()
