"""In-memory Excel/CSV parsing, date normalization, schema validation, and workbook export."""
from __future__ import annotations

import csv
import io
import math
import re
from datetime import date, datetime, time as dt_time, timedelta
from pathlib import PurePosixPath
from typing import Any, Dict, List, Optional, Sequence, Tuple

import openpyxl
import xlrd

MONTHS_SHORT = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")
MONTH_NAME_TO_NUM = {m.lower(): i + 1 for i, m in enumerate(MONTHS_SHORT)}
EXCEL_EPOCH = datetime(1899, 12, 30)


def excel_serial_to_iso(serial: Any) -> str:
    try:
        num = float(serial)
    except (TypeError, ValueError):
        return ""
    if not math.isfinite(num) or num <= 20000 or num >= 90000:
        return ""
    dt = EXCEL_EPOCH + timedelta(days=int(round(num)))
    if dt.year < 2000:
        return ""
    return dt.strftime("%Y-%m-%d")


def parse_excel_date_to_iso(val: Any) -> str:
    if val is None or val == "":
        return ""
    if isinstance(val, datetime):
        return val.strftime("%Y-%m-%d") if val.year >= 2000 else ""
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d") if val.year >= 2000 else ""
    if isinstance(val, (int, float)) and not isinstance(val, bool):
        if math.isfinite(val) and 20000 < val < 90000:
            return excel_serial_to_iso(val)
        return ""

    s = str(val).strip()
    if not s:
        return ""

    # ISO YYYY-MM-DD or YYYY/MM/DD
    m = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})", s)
    if m:
        y, mo, d = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 2000 <= y <= 2100 and 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"

    # DD-MM-YYYY or DD/MM/YYYY
    m = re.match(r"^(\d{1,2})[-/](\d{1,2})[-/](\d{4})", s)
    if m:
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        if 2000 <= y <= 2100 and 1 <= mo <= 12 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"

    # DD-MMM-YYYY or DD-MMM-YY
    m = re.match(r"^(\d{1,2})[-/\s]([A-Za-z]{3})[-/\s](\d{2,4})", s)
    if m:
        d = int(m.group(1))
        mo = MONTH_NAME_TO_NUM.get(m.group(2).lower())
        yr_raw = m.group(3)
        y = int(f"20{yr_raw}") if len(yr_raw) == 2 else int(yr_raw)
        if mo and 2000 <= y <= 2100 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"

    # MMM DD YYYY or MMM-DD-YYYY
    m = re.match(r"^([A-Za-z]{3})[-/\s]+(\d{1,2})[,/\s-]+(\d{4})", s)
    if m:
        mo = MONTH_NAME_TO_NUM.get(m.group(1).lower())
        d = int(m.group(2))
        y = int(m.group(3))
        if mo and 2000 <= y <= 2100 and 1 <= d <= 31:
            return f"{y:04d}-{mo:02d}-{d:02d}"

    # Numeric string serial date
    if re.match(r"^\d{5}(\.\d+)?$", s):
        iso = excel_serial_to_iso(float(s))
        if iso:
            return iso

    return ""


def norm_dev_iso_date(raw_val: Any) -> str:
    """Normalize 4M Target Date / Report_Date / Entry_Date to ISO YYYY-MM-DD (1:1 with normDevIsoDate)."""
    if raw_val is None:
        return ""
    if isinstance(raw_val, (int, float)) and not isinstance(raw_val, bool):
        if math.isfinite(raw_val) and 20000 < raw_val < 80000:
            iso = excel_serial_to_iso(raw_val)
            if iso:
                return iso
    if isinstance(raw_val, (datetime, date)):
        return raw_val.strftime("%Y-%m-%d")
    s = str(raw_val).strip()
    if not s or s.lower() in ("nan", "none", "nat", "-", "--"):
        return ""
    m_iso = re.match(r"^(\d{4})[-/](\d{1,2})[-/](\d{1,2})", s)
    if m_iso:
        return f"{m_iso.group(1)}-{m_iso.group(2).zfill(2)}-{m_iso.group(3).zfill(2)}"
    m_dmy = re.match(r"^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{2,4})", s)
    if m_dmy:
        yr = f"20{m_dmy.group(3)}" if len(m_dmy.group(3)) == 2 else m_dmy.group(3)
        return f"{yr}-{m_dmy.group(2).zfill(2)}-{m_dmy.group(1).zfill(2)}"
    m_iso_any = re.search(r"(\d{4}-\d{2}-\d{2})", s)
    return m_iso_any.group(1) if m_iso_any else s


def _serialize_cell(val: Any) -> Any:
    if val is None:
        return None
    if isinstance(val, bool):
        return val
    if isinstance(val, datetime):
        if val.year < 1910:
            return val.strftime("%H:%M:%S")
        if val.hour or val.minute or val.second:
            return val.strftime("%Y-%m-%d %H:%M:%S")
        return val.strftime("%Y-%m-%d")
    if isinstance(val, dt_time):
        return val.strftime("%H:%M:%S")
    if isinstance(val, date):
        return val.strftime("%Y-%m-%d")
    if isinstance(val, int):
        return val
    if isinstance(val, float):
        if not math.isfinite(val):
            return None
        if val.is_integer() and abs(val) < 1e15:
            return int(val)
        return val
    s = str(val)
    return s if s != "" else None


def _trim_aoa(rows: List[List[Any]]) -> Tuple[List[List[Any]], int]:
    cleaned: List[List[Any]] = []
    non_empty_rows = 0
    for row in rows:
        ser = [_serialize_cell(v) for v in row]
        while ser and (ser[-1] is None or (isinstance(ser[-1], str) and ser[-1].strip() == "")):
            ser.pop()
        if any(v is not None and not (isinstance(v, str) and v.strip() == "") for v in ser):
            non_empty_rows += 1
        cleaned.append(ser)

    while cleaned and not any(
        v is not None and not (isinstance(v, str) and v.strip() == "") for v in cleaned[-1]
    ):
        cleaned.pop()

    return cleaned, non_empty_rows


def parse_workbook_bytes(data: bytes, filename: str) -> Tuple[Dict[str, Any], int]:
    """Parse .xlsx/.xlsm/.xls/.csv bytes strictly in memory into JSON-safe AoA structure."""
    if not data:
        raise ValueError(f"Uploaded file '{filename}' is empty.")

    ext = PurePosixPath(str(filename or "")).suffix.lower()
    sheets_map: Dict[str, List[List[Any]]] = {}
    sheet_names: List[str] = []
    total_rows = 0

    if ext == ".csv":
        text = None
        for enc in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
            try:
                text = data.decode(enc)
                break
            except UnicodeDecodeError:
                continue
        if text is None:
            raise ValueError(f"Unable to decode CSV file '{filename}'.")
        reader = csv.reader(io.StringIO(text))
        raw_rows: List[List[Any]] = []
        for row in reader:
            parsed_row: List[Any] = []
            for cell in row:
                c = cell.strip()
                if c == "":
                    parsed_row.append(None)
                else:
                    try:
                        if re.match(r"^-?\d+$", c) and not (len(c) > 1 and c.startswith("0")):
                            parsed_row.append(int(c))
                        elif re.match(r"^-?\d+\.\d+$", c):
                            parsed_row.append(float(c))
                        else:
                            parsed_row.append(cell)
                    except ValueError:
                        parsed_row.append(cell)
            raw_rows.append(parsed_row)
        trimmed, cnt = _trim_aoa(raw_rows)
        sheet_names = ["Sheet1"]
        sheets_map["Sheet1"] = trimmed
        total_rows = cnt
        return {"SheetNames": sheet_names, "Sheets": sheets_map}, total_rows

    if ext == ".xls":
        try:
            book = xlrd.open_workbook(file_contents=data)
        except Exception as exc:
            raise ValueError(f"Unable to read legacy Excel (.xls) file '{filename}': {exc}") from exc

        for sname in book.sheet_names():
            sheet = book.sheet_by_name(sname)
            raw_rows = []
            for r_idx in range(sheet.nrows):
                row_vals = []
                for c_idx in range(sheet.ncols):
                    cell = sheet.cell(r_idx, c_idx)
                    if cell.ctype == xlrd.XL_CELL_DATE:
                        try:
                            dt_tuple = xlrd.xldate_as_tuple(cell.value, book.datemode)
                            if dt_tuple[:3] in ((0, 0, 0), (1899, 12, 30), (1900, 1, 1)):
                                row_vals.append(f"{dt_tuple[3]:02d}:{dt_tuple[4]:02d}:{dt_tuple[5]:02d}")
                            elif dt_tuple[3] or dt_tuple[4] or dt_tuple[5]:
                                row_vals.append(
                                    f"{dt_tuple[0]:04d}-{dt_tuple[1]:02d}-{dt_tuple[2]:02d} "
                                    f"{dt_tuple[3]:02d}:{dt_tuple[4]:02d}:{dt_tuple[5]:02d}"
                                )
                            else:
                                row_vals.append(f"{dt_tuple[0]:04d}-{dt_tuple[1]:02d}-{dt_tuple[2]:02d}")
                        except Exception:
                            row_vals.append(cell.value)
                    elif cell.ctype in (xlrd.XL_CELL_EMPTY, xlrd.XL_CELL_BLANK):
                        row_vals.append(None)
                    else:
                        row_vals.append(cell.value)
                raw_rows.append(row_vals)
            trimmed, cnt = _trim_aoa(raw_rows)
            sheet_names.append(sname)
            sheets_map[sname] = trimmed
            total_rows += cnt
        return {"SheetNames": sheet_names, "Sheets": sheets_map}, total_rows

    # Default: .xlsx / .xlsm via openpyxl
    try:
        wb = openpyxl.load_workbook(io.BytesIO(data), data_only=True, read_only=True)
    except Exception as exc:
        raise ValueError(f"Unable to read Excel workbook '{filename}': {exc}") from exc

    try:
        for sname in wb.sheetnames:
            ws = wb[sname]
            raw_rows = [list(r) for r in ws.iter_rows(values_only=True)]
            trimmed, cnt = _trim_aoa(raw_rows)
            sheet_names.append(sname)
            sheets_map[sname] = trimmed
            total_rows += cnt
    finally:
        wb.close()

    return {"SheetNames": sheet_names, "Sheets": sheets_map}, total_rows


def _row_norm_strings(row: Sequence[Any]) -> List[str]:
    out = []
    for v in row:
        if v is None:
            continue
        s = re.sub(r"\s+", " ", str(v)).strip().lower()
        if s:
            out.append(s)
    return out


def _scan_header_match(
    aoa: List[List[Any]],
    predicate,
    max_rows: int = 25,
) -> bool:
    for row in aoa[:max_rows]:
        vals = _row_norm_strings(row)
        if vals and predicate(vals, row):
            return True
    return False


def validate_parsed_workbook_for_slot(
    slot: str,
    parsed_wb: Dict[str, Any],
    filename: str = "",
) -> None:
    """Validate workbook schema for a target slot before mutating storage or DB."""
    label = filename or slot
    sheet_names = parsed_wb.get("SheetNames") or []
    sheets = parsed_wb.get("Sheets") or {}
    if not sheet_names:
        raise ValueError(f"Workbook '{label}' contains no worksheets.")

    all_aoas = [sheets.get(sn) or [] for sn in sheet_names]
    if not any(len(a) > 0 for a in all_aoas):
        raise ValueError(f"Workbook '{label}' has no data rows.")

    first_aoa = all_aoas[0]

    if slot == "calendar":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any("date" in v or v == "day" for v in vals),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Calendar workbook '{label}': missing 'Date' header column.")
        return

    if slot == "crm":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any("part no" in v or "part #" in v or "part" == v for v in vals)
                and any("description" in v or "desc" in v for v in vals),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid CRM workbook '{label}': missing 'Part no.' and 'Description' header columns."
            )
        return

    if slot == "demand":
        kws = ("part", "product", "plan", "target", "mini factory", "minifactory", "material")
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: sum(1 for kw in kws if any(kw in v for v in vals)) >= 2,
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Demand workbook '{label}': expected Part/Product and Plan/Target header columns."
            )
        return

    if slot == "exchange":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any("currency" in v or "rate" in v or "eur" in v or "usd" in v for v in vals),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Exchange Rate workbook '{label}': missing Currency/Rate header.")
        return

    if slot == "master":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any("part" in v or "material" in v for v in vals)
                and any(k in v for v in vals for k in ("desc", "line", "mini", "mf", "product")),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Master workbook '{label}': missing Part # and Description/Line/Minifactory headers."
            )
        return

    if slot == "mb51":
        ok = _scan_header_match(
            first_aoa,
            lambda vals, _r: any(k in v for v in vals for k in ("material", "part", "product number"))
            and any(k in v for v in vals for k in ("movement", "mvt", "bwart"))
            and any(k in v for v in vals for k in ("quantity", "qty"))
            and any(k in v for v in vals for k in ("date", "entered on", "created on", "cpudt")),
        )
        if not ok:
            raise ValueError(
                f"Invalid Mb51 workbook '{label}': required columns Material, Movement type, Quantity, Posting Date."
            )
        return

    if slot == "mb52":
        ok = _scan_header_match(
            first_aoa,
            lambda vals, _r: any(k in v for v in vals for k in ("material", "part"))
            and any(k in v for v in vals for k in ("unrestricted", "quality", "blocked", "stock")),
        )
        if not ok:
            raise ValueError(
                f"Invalid MB52 workbook '{label}': required columns Material and Unrestricted/Stock."
            )
        return

    if slot == "price":
        ok = _scan_header_match(
            first_aoa,
            lambda vals, _r: any(k in v for v in vals for k in ("part", "material", "product"))
            and any(k in v for v in vals for k in ("price", "rate")),
        )
        if not ok:
            raise ValueError(
                f"Invalid Price workbook '{label}': required columns Part # and Sales price / Unit."
            )
        return

    if slot == "prod_plan":
        expected = ("date", "mini factory", "minifactory", "product number", "part", "product name", "total", "plan")
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: sum(1 for kw in expected if any(kw in v for v in vals)) >= 2,
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Production Plan workbook '{label}': missing expected Date/Mini Factory/Product Number/Total headers."
            )
        return

    if slot == "rmpm":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(k in v for v in vals for k in ("part number", "part #", "material", "supplier")),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Critical RMPM workbook '{label}': missing Part Number / Supplier header columns."
            )
        return

    if slot == "manpower_req":
        months = tuple(MONTH_NAME_TO_NUM.keys())
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(v[:3] in months for v in vals if len(v) >= 3)
                or any("mini factory" in v or "requirement" in v for v in vals),
                max_rows=15,
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Manpower Requirement workbook '{label}': missing month or Mini Factory headers."
            )
        return

    if slot == "deviation_log":
        ok = _scan_header_match(
            first_aoa,
            lambda vals, _r: any(
                k in v for v in vals for k in ("entry_id", "mini factory", "4m category", "issues", "key")
            ),
        )
        if not ok:
            raise ValueError(f"Invalid 4M Deviation Log workbook '{label}': missing expected 4M columns.")
        return

    if slot in ("bio_direct", "bio_contract"):
        # Full biometric column detection (including CLMS 2-row banner skip) runs in biometric.py.
        if not any(len(a) >= 2 for a in all_aoas):
            raise ValueError(f"Invalid Biometric Attendance workbook '{label}': no data rows found.")
        return

    if slot == "rm_master":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(
                    k in v for v in vals for k in ("rm_part", "rm part", "part number", "part #", "part no", "material")
                ),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid RM Part Master workbook '{label}': missing RM_Part / Part Number column.")
        return

    if slot == "bom_master":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(k in v for v in vals for k in ("fg_part", "fg part", "parent", "assembly", "product number", "part #", "part no"))
                and any(k in v for v in vals for k in ("rm_part", "rm part", "component", "child", "part number", "material")),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid BOM Master workbook '{label}': missing FG_Part and RM_Part columns.")
        return

    if slot == "open_po_git":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(k in v for v in vals for k in ("rm_part", "rm part", "part", "material"))
                and any(k in v for v in vals for k in ("qty", "quantity", "git", "transit", "eta", "expected date", "delivery date", "po")),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Open PO / GIT workbook '{label}': missing RM_Part and Qty/ETA columns.")
        return

    if slot == "mp_routing":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(k in v for v in vals for k in ("part_number", "part number", "part #", "part no", "part", "mf"))
                and any(k in v for v in vals for k in ("fst", "line_1", "line", "oee", "cycle", "mf", "description")),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Manpower Routing workbook '{label}': missing Part_Number / Total_FST_min columns.")
        return

    if slot == "line_policy":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(
                    k in v for v in vals for k in (
                        "line_name", "line name", "line_loss_factor", "loss factor",
                        "absenteeism", "team_leaders", "team leader", "operator", "mini factory", "mf",
                    )
                ),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Line Capacity Policy workbook '{label}': missing Line_Name / MF policy columns.")
        return

    if slot == "emp_tenure":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(
                    k in v for v in vals for k in (
                        "emp_no", "emp no", "empno", "employee_name", "employee name",
                        "name", "department", "dept", "doj", "joining",
                    )
                ),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Employee Master workbook '{label}': missing Emp_No / Employee_Name columns.")
        return

    if slot == "inv_esc_log":
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, _r: any(
                    k in v for v in vals for k in (
                        "esc_id", "rm_part", "rm part", "mini_factory", "mini factory",
                        "supplier", "reason", "severity", "issue", "action", "status",
                    )
                ),
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(f"Invalid Inventory Escalation Log workbook '{label}': missing expected escalation columns.")
        return

    if slot.startswith("manpower_"):
        ok = any(
            _scan_header_match(
                aoa,
                lambda vals, row: any(
                    k in v for v in vals for k in ("emp", "s.no", "sr", "manpower", "name")
                )
                and any(bool(parse_excel_date_to_iso(cell)) for cell in row),
                max_rows=15,
            )
            for aoa in all_aoas
        )
        if not ok:
            raise ValueError(
                f"Invalid Manpower Attendance workbook '{label}': missing employee header and date columns."
            )
        return


def write_sheets_of_dicts_to_xlsx_bytes(
    sheets: Sequence[Tuple[str, Sequence[Dict[str, Any]], Optional[Sequence[str]]]],
) -> bytes:
    """Create an .xlsx workbook in memory from (sheet_name, list_of_dicts, optional_headers)."""
    wb = openpyxl.Workbook()
    first = True
    for sheet_name, rows, headers in sheets:
        title = (sheet_name or "Sheet1")[:31]
        if first:
            ws = wb.active
            ws.title = title
            first = False
        else:
            ws = wb.create_sheet(title=title)

        cols: List[str] = list(headers) if headers else []
        if not cols and rows:
            cols = list(rows[0].keys())
        if cols:
            ws.append(cols)
            for row in rows:
                ws.append([row.get(c, "") for c in cols])

    buf = io.BytesIO()
    wb.save(buf)
    wb.close()
    return buf.getvalue()


def write_sheets_of_aoa_to_xlsx_bytes(
    sheets: Sequence[Tuple[str, Sequence[Sequence[Any]]]],
) -> bytes:
    """Create an .xlsx workbook in memory from (sheet_name, AoA)."""
    wb = openpyxl.Workbook()
    first = True
    for sheet_name, aoa in sheets:
        title = (sheet_name or "Sheet1")[:31]
        if first:
            ws = wb.active
            ws.title = title
            first = False
        else:
            ws = wb.create_sheet(title=title)
        for row in aoa:
            ws.append(list(row))

    buf = io.BytesIO()
    wb.save(buf)
    wb.close()
    return buf.getvalue()
