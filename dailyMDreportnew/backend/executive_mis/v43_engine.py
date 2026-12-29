"""In-memory v43 analytics engines: Inventory Control Tower & Manpower Requirement Calculator.

1:1 port of server/v43Engine.ts operating purely on PostgreSQL JSONB WorkbookBundle (zero disk I/O).
"""
from __future__ import annotations

import math
import re
from typing import Any, Dict, List, Optional, Sequence, Tuple

from .excel_io import parse_excel_date_to_iso


def _clean_str(val: Any) -> str:
    if val is None:
        return ""
    return str(val).strip()


def _clean_part(val: Any) -> str:
    s = _clean_str(val)
    if not s:
        return ""
    if re.match(r"^\d+\.0+$", s):
        s = s.split(".", 1)[0]
    return s


def _to_float(val: Any) -> float:
    if val is None or val == "" or isinstance(val, bool):
        return 0.0
    if isinstance(val, (int, float)):
        return float(val) if math.isfinite(val) else 0.0
    s = str(val).strip().replace(",", "")
    try:
        n = float(s)
        return n if math.isfinite(n) else 0.0
    except ValueError:
        return 0.0


def _round2(n: float) -> float:
    return round(float(n or 0.0), 2)


def _round4(n: float) -> float:
    return round(float(n or 0.0), 4)


def _aoa_to_objects(aoa: Sequence[Sequence[Any]], header_idx: int = 0) -> Tuple[List[str], List[Dict[str, Any]]]:
    if not aoa or len(aoa) <= header_idx:
        return [], []
    raw_hdr = aoa[header_idx] or []
    seen: Dict[str, int] = {}
    headers: List[str] = []
    for idx, cell in enumerate(raw_hdr):
        base = re.sub(r"\s+", " ", str(cell if cell is not None else "")).strip() or f"__col_{idx}"
        cnt = seen.get(base, 0)
        seen[base] = cnt + 1
        headers.append(base if cnt == 0 else f"{base}_{cnt}")
    rows: List[Dict[str, Any]] = []
    for r in aoa[header_idx + 1:]:
        if not r or not any(str(v if v is not None else "").strip() != "" for v in r):
            continue
        obj = {headers[c]: (r[c] if c < len(r) else "") for c in range(len(headers))}
        rows.append(obj)
    return headers, rows


def _read_sheet_smart(
    wb: Optional[Dict[str, Any]],
    sheet_name: str,
    hints: Sequence[str],
    max_scan: int = 20,
) -> Tuple[List[str], List[Dict[str, Any]]]:
    if not wb or not sheet_name:
        return [], []
    aoa = (wb.get("Sheets") or {}).get(sheet_name) or []
    if not aoa:
        return [], []
    low_hints = [h.lower() for h in hints]
    best_idx = 0
    best_score = -1
    for i in range(min(max_scan, len(aoa))):
        row_txt = " | ".join(str(c if c is not None else "").lower() for c in (aoa[i] or []))
        score = sum(1 for h in low_hints if h in row_txt)
        if score > best_score:
            best_score = score
            best_idx = i
    return _aoa_to_objects(aoa, best_idx if best_score > 0 else 0)


def _find_col(headers: Sequence[str], candidates: Sequence[str]) -> Optional[str]:
    norm_map = {re.sub(r"\s+", " ", h).strip().lower(): h for h in headers}
    for cand in candidates:
        c_low = cand.strip().lower()
        if c_low in norm_map:
            return norm_map[c_low]
    for cand in candidates:
        c_low = cand.strip().lower()
        for h_low, h_orig in norm_map.items():
            if c_low in h_low:
                return h_orig
    return None


def _norm_unit_name(raw: str) -> str:
    u = str(raw or "").strip().upper()
    if u in ("MF1", "MF01", "M1"):
        return "MF1"
    if u in ("MF2", "MF02", "M2"):
        return "MF2"
    if u in ("MF3", "MF03", "M3"):
        return "MF3"
    if u in ("MC", "M/C") or "MACH" in u:
        return "Machining"
    return str(raw or "").strip()


def _norm_month_code(lbl: str, fallback_num: int) -> str:
    m_map = {
        "jan": "01", "feb": "02", "mar": "03", "apr": "04", "may": "05", "jun": "06",
        "jul": "07", "aug": "08", "sep": "09", "oct": "10", "nov": "11", "dec": "12",
    }
    return m_map.get(str(lbl or "").strip().lower()[:3], f"{fallback_num:02d}")


DEFAULT_LINES_CFG: List[Dict[str, Any]] = [
    {"mf": "MF1", "line": "Line 1", "loss_factor": 1.23, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF1", "line": "Line 2", "loss_factor": 1.12, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 5},
    {"mf": "MF1", "line": "Line 3", "loss_factor": 1.21, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 3},
    {"mf": "MF1", "line": "Line 4", "loss_factor": 1.15, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF2", "line": "Actuator 1", "loss_factor": 1.12, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF2", "line": "Actuator 2", "loss_factor": 1.20, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 8},
    {"mf": "MF2", "line": "EMEGR 1", "loss_factor": 1.24, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF2", "line": "EMEGR 2", "loss_factor": 1.16, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 3},
    {"mf": "MF2", "line": "Module 1", "loss_factor": 1.20, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF2", "line": "Module 2", "loss_factor": 1.16, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF3", "line": "ETB 1", "loss_factor": 1.18, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF3", "line": "ETB 2", "loss_factor": 1.18, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF3", "line": "ETB 3", "loss_factor": 1.18, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 0},
    {"mf": "MF3", "line": "EAM", "loss_factor": 1.20, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 3},
    {"mf": "MF3", "line": "BPV", "loss_factor": 1.20, "net_hrs_shift": 7.4, "shifts_day": 3, "female_ops": 3},
]

MF_STRICT_ORDER = ("MF1", "Machining", "MF2", "MF3")

DEFAULT_MF_POLICIES_CFG: List[Dict[str, Any]] = [
    {"mf": "MF1", "tl": 4, "abs_pct": 12, "op_hrs_shift": 7.5, "ie_m0": 2, "ie_m1": 2, "ie_m2": 2, "qa_hc": 0, "sk_a_tgt": 40, "sk_b_tgt": 30, "sk_c_tgt": 30, "ot_perm_pct": 40, "ot_perm_rate": 268, "ot_temp_pct": 60, "ot_temp_rate": 145},
    {"mf": "Machining", "tl": 4, "abs_pct": 12, "op_hrs_shift": 7.5, "ie_m0": 1, "ie_m1": 1, "ie_m2": 1, "qa_hc": 0, "sk_a_tgt": 70, "sk_b_tgt": 10, "sk_c_tgt": 20, "ot_perm_pct": 40, "ot_perm_rate": 268, "ot_temp_pct": 60, "ot_temp_rate": 145},
    {"mf": "MF2", "tl": 8, "abs_pct": 12, "op_hrs_shift": 7.5, "ie_m0": 4, "ie_m1": 3, "ie_m2": 3, "qa_hc": 1, "sk_a_tgt": 40, "sk_b_tgt": 30, "sk_c_tgt": 30, "ot_perm_pct": 40, "ot_perm_rate": 268, "ot_temp_pct": 60, "ot_temp_rate": 145},
    {"mf": "MF3", "tl": 6, "abs_pct": 12, "op_hrs_shift": 7.5, "ie_m0": 1, "ie_m1": 1, "ie_m2": 1, "qa_hc": 0, "sk_a_tgt": 40, "sk_b_tgt": 30, "sk_c_tgt": 30, "ot_perm_pct": 40, "ot_perm_rate": 268, "ot_temp_pct": 60, "ot_temp_rate": 145},
]


# ==============================================================================
# 1. DETAILED MB52 STOCK BY STORAGE LOCATION
# ==============================================================================
def load_mb52_detailed_stock(mb52_wb: Optional[Dict[str, Any]]) -> Tuple[Dict[str, Dict[str, float]], Dict[str, Any]]:
    meta = {"available": False, "has_sloc": False, "file": "", "parts_count": 0}
    if not mb52_wb or not (mb52_wb.get("SheetNames") or []):
        return {}, meta

    first_sheet = mb52_wb["SheetNames"][0]
    aoa = (mb52_wb.get("Sheets") or {}).get(first_sheet) or []
    headers, rows = _aoa_to_objects(aoa, 0)
    c_part = _find_col(headers, ["Material", "Material Number", "Part Number", "Part #", "Product Number"])
    if not c_part:
        headers, rows = _read_sheet_smart(mb52_wb, first_sheet, ["Material", "Unrestricted", "Storage Location"])
        c_part = _find_col(headers, ["Material", "Material Number", "Part Number", "Part #", "Product Number"])
    if not c_part:
        return {}, meta

    c_sloc = _find_col(headers, ["Storage Location", "Stor. Loc.", "SLoc", "Storage Loc.", "Loc", "LGORT"])
    c_unr = _find_col(headers, ["Unrestricted", "Unrestricted Use", "Valuated Unrestricted-Use Stock", "Unrestricted-Use Stock"])
    c_qi = _find_col(headers, ["In Quality Insp.", "Quality Inspection", "Qual. Inspection", "Quality Insp."])
    c_blk = _find_col(headers, ["Blocked", "Blocked Stock", "Restricted-Use Stock"])
    c_trn = _find_col(headers, ["Transit/Transfer", "Stock in transit", "In Transfer (Plant)", "Transit"])

    stock_map: Dict[str, Dict[str, float]] = {}
    for r in rows:
        p = _clean_part(r.get(c_part))
        if not p:
            continue
        sl_raw = _clean_str(r.get(c_sloc)) if c_sloc else ""
        sl = re.sub(r"\.0$", "", sl_raw).strip().upper()
        sl_nz = sl.lstrip("0") if sl.isdigit() else sl

        q_u = _to_float(r.get(c_unr)) if c_unr else 0.0
        q_q = _to_float(r.get(c_qi)) if c_qi else 0.0
        q_b = _to_float(r.get(c_blk)) if c_blk else 0.0
        q_t = _to_float(r.get(c_trn)) if c_trn else 0.0

        rec = stock_map.setdefault(p, {"wh": 0.0, "line": 0.0, "qi": 0.0, "hold": 0.0, "transit": 0.0})
        if sl_nz == "100":
            rec["line"] += q_u
            rec["qi"] += q_q
            rec["hold"] += q_b
        elif sl_nz == "917":
            rec["qi"] += q_u + q_q
            rec["hold"] += q_b
        elif sl_nz in ("2", "902") or sl in ("002", "0002", "902", "0902"):
            rec["wh"] += q_u
            rec["qi"] += q_q
            rec["hold"] += q_b
        elif any(tok in sl for tok in ("HOLD", "BLK", "SCRAP", "REJ")):
            rec["hold"] += q_u + q_q + q_b
        else:
            rec["wh"] += q_u
            rec["qi"] += q_q
            rec["hold"] += q_b
        rec["transit"] += q_t

    for rec in stock_map.values():
        for k in ("wh", "line", "qi", "hold", "transit"):
            rec[k] = _round2(rec[k])

    meta["available"] = True
    meta["has_sloc"] = bool(c_sloc)
    meta["file"] = "MB52.xlsx"
    meta["parts_count"] = len(stock_map)
    return stock_map, meta


# ==============================================================================
# 2. PROACTIVE INVENTORY CONTROL TOWER PAYLOAD
# ==============================================================================
def build_inventory_control_payload(
    singletons: Dict[str, Dict[str, Any]],
    mb51_rows: Sequence[Dict[str, Any]],
    demand_month_map: Dict[str, float],
    price_map: Dict[str, float],
    master_map: Dict[str, Dict[str, str]],
    inv_escalations: Sequence[Dict[str, Any]] = (),
    demand_3mo: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    wb_rm = singletons.get("rm_master")
    wb_bom = singletons.get("bom_master")
    wb_git = singletons.get("open_po_git")
    mb52_detail, mb52_meta = load_mb52_detailed_stock(singletons.get("mb52"))
    esc_list = list(inv_escalations or [])

    if not wb_rm or not wb_bom:
        missing = []
        if not wb_rm:
            missing.append("RM_Part_Master.xlsx")
        if not wb_bom:
            missing.append("BOM_Master.xlsx")
        return {
            "available": False,
            "missing_files": missing,
            "rm_master_file": "",
            "bom_master_file": "",
            "git_file": "",
            "mb52_meta": mb52_meta,
            "has_git": bool(wb_git),
            "rm_parts": [],
            "fg_catalog": [],
            "bom_links": [],
            "fg_daily_act": {},
            "rm_daily_rec": {},
            "mb52_stock": {},
            "git_map": {},
            "escalations": esc_list,
        }

    try:
        rm_sheets = wb_rm.get("SheetNames") or []
        rm_hdrs, rm_rows = _read_sheet_smart(wb_rm, rm_sheets[0], ["RM_Part", "Description", "Supplier"])
        c_rm_p = _find_col(rm_hdrs, ["RM_Part", "Part Number", "Part #", "Material"])
        if not c_rm_p:
            raise ValueError("Missing RM_Part column in RM_Part_Master.xlsx")

        c_rm_d = _find_col(rm_hdrs, ["Description", "Part Description", "Material Description"])
        c_rm_s = _find_col(rm_hdrs, ["Supplier", "Vendor"])
        c_rm_mf = _find_col(rm_hdrs, ["Mini_Factory", "Mini Factory", "Minifactory", "MF"])
        c_rm_ln = _find_col(rm_hdrs, ["Line", "Production Line"])
        c_rm_li = _find_col(rm_hdrs, ["Local_Import", "Local/Import", "Origin"])
        c_rm_ct = _find_col(rm_hdrs, ["Country_Area", "Country/ Area", "Country"])
        c_rm_md = _find_col(rm_hdrs, ["Mode", "Transport Mode"])
        c_rm_pl = _find_col(rm_hdrs, ["Planner"])
        c_rm_mc = _find_col(rm_hdrs, ["MRP_Controller", "MRP Controller"])
        c_rm_ab = _find_col(rm_hdrs, ["ABC_Class", "ABC"])
        c_rm_cp_prof = _find_col(rm_hdrs, ["Coverage_Profile", "Coverage Profile"])
        c_rm_pr = _find_col(rm_hdrs, ["Unit_Price", "Unit Price", "Price"])
        c_rm_cp = _find_col(rm_hdrs, ["Monthly_Capacity", "Monthly Capacity", "Capacity"])
        c_rm_mq = _find_col(rm_hdrs, ["MOQ_Lot_Size", "MOQ", "Lot size"])
        c_rm_sd = _find_col(rm_hdrs, ["Safety_Days", "Safety Days"])
        c_rm_cbuf = _find_col(rm_hdrs, ["C_Class_Buffer", "C Class Buffer"])
        c_rm_al = _find_col(rm_hdrs, ["Alternate_PN", "Alternate", "Alt P/N"])
        c_rm_ic = _find_col(rm_hdrs, ["Inter_Company", "Inter Company"])
        c_rm_bs4 = _find_col(rm_hdrs, ["BS4_Flag", "BS4 Flag", "BS4"])
        c_rm_rk = _find_col(rm_hdrs, ["Last_Remarks", "Remarks", "Remark"])

        rm_parts: List[Dict[str, Any]] = []
        rm_part_set: set[str] = set()
        for r in rm_rows:
            p_raw = _clean_str(r.get(c_rm_p))
            p_clean = _clean_part(p_raw)
            if not p_clean or p_clean in rm_part_set:
                continue
            rm_part_set.add(p_clean)
            li_val = _clean_str(r.get(c_rm_li)) if c_rm_li else "Local"
            li_norm = "Import" if "imp" in li_val.lower() else "Local"
            sd_val = _to_float(r.get(c_rm_sd)) if c_rm_sd else 0.0
            if sd_val <= 0:
                sd_val = 5.0 if li_norm == "Local" else 10.0
            alt_raw = _clean_str(r.get(c_rm_al)) if c_rm_al else ""
            rm_parts.append({
                "part": p_clean,
                "raw_part": p_raw,
                "desc": _clean_str(r.get(c_rm_d)) if c_rm_d else "",
                "supplier": _clean_str(r.get(c_rm_s)) if c_rm_s else "",
                "mf": _clean_str(r.get(c_rm_mf)) if c_rm_mf else "",
                "line": _clean_str(r.get(c_rm_ln)) if c_rm_ln else "",
                "loc_imp": li_norm,
                "country": _clean_str(r.get(c_rm_ct)) if c_rm_ct else "",
                "mode": (_clean_str(r.get(c_rm_md)) if c_rm_md else "") or "Road",
                "planner": _clean_str(r.get(c_rm_pl)) if c_rm_pl else "",
                "mrp_ctrl": _clean_str(r.get(c_rm_mc)) if c_rm_mc else "",
                "abc": (_clean_str(r.get(c_rm_ab)) if c_rm_ab else "").upper(),
                "coverage_profile": _clean_str(r.get(c_rm_cp_prof)) if c_rm_cp_prof else "",
                "price": _round4(_to_float(r.get(c_rm_pr)) if c_rm_pr else 0.0),
                "monthly_cap": _round2(_to_float(r.get(c_rm_cp)) if c_rm_cp else 0.0),
                "moq": _round2(_to_float(r.get(c_rm_mq)) if c_rm_mq else 0.0),
                "safety_days": round(sd_val, 1),
                "c_class_buffer": _clean_str(r.get(c_rm_cbuf)) if c_rm_cbuf else "",
                "alt_pn": _clean_part(alt_raw) if alt_raw else "",
                "inter_company": _clean_str(r.get(c_rm_ic)) if c_rm_ic else "",
                "bs4_flag": _clean_str(r.get(c_rm_bs4)) if c_rm_bs4 else "",
                "last_rem": _clean_str(r.get(c_rm_rk)) if c_rm_rk else "",
            })

        # BOM_Master.xlsx
        bom_sheets = wb_bom.get("SheetNames") or []
        sh_bom = next((s for s in bom_sheets if "bom" in s.lower()), bom_sheets[0])
        bom_hdrs, bom_rows = _aoa_to_objects((wb_bom.get("Sheets") or {}).get(sh_bom) or [], 0)
        c_bfg = _find_col(bom_hdrs, ["FG_Part", "FG Part", "Parent", "Assembly", "Product Number"])
        c_brm = _find_col(bom_hdrs, ["RM_Part", "RM Part", "Component", "Child", "Part Number"])
        c_bq = _find_col(bom_hdrs, ["Qty_Per_Assy", "Qty Per Assy", "BOM Qty", "Qty", "Usage"])
        if not c_bfg or not c_brm or not c_bq:
            raise ValueError("Missing FG_Part / RM_Part / Qty_Per_Assy columns in BOM_Master.xlsx")
        c_bcust = _find_col(bom_hdrs, ["Customer"])
        c_bmod = _find_col(bom_hdrs, ["Model", "Project"])
        c_brmd = _find_col(bom_hdrs, ["RM_Description", "RM Description", "Component Description", "Description"])

        bom_links: List[Dict[str, Any]] = []
        fg_meta_bom: Dict[str, Dict[str, str]] = {}
        for r in bom_rows:
            fg_p = _clean_part(r.get(c_bfg))
            rm_p = _clean_part(r.get(c_brm))
            qpa = _to_float(r.get(c_bq))
            if not fg_p or not rm_p or qpa <= 0:
                continue
            bom_links.append({
                "fg": fg_p,
                "rm": rm_p,
                "rm_desc": _clean_str(r.get(c_brmd)) if c_brmd else "",
                "qty": _round4(qpa),
            })
            if fg_p not in fg_meta_bom:
                fg_meta_bom[fg_p] = {
                    "customer": _clean_str(r.get(c_bcust)) if c_bcust else "",
                    "model": _clean_str(r.get(c_bmod)) if c_bmod else "",
                }

        d3_m0 = (demand_3mo or {}).get("m0") or {}
        d3_m1 = (demand_3mo or {}).get("m1") or {}
        d3_m2 = (demand_3mo or {}).get("m2") or {}
        d3_meta = (demand_3mo or {}).get("meta") or {}

        all_bom_fgs = sorted(fg_meta_bom.keys())
        fg_part_set = set(all_bom_fgs)
        fg_catalog = []
        for fg_p in all_bom_fgs:
            bm = fg_meta_bom[fg_p]
            m_inf = master_map.get(fg_p) or {}
            fg_catalog.append({
                "fg": fg_p,
                "customer": (d3_meta.get(fg_p) or {}).get("customer") or bm.get("customer") or "",
                "model": bm.get("model") or m_inf.get("Description") or fg_p,
                "mf": m_inf.get("Minifactory") or "",
                "line": m_inf.get("Line") or "",
                "price": _round4(float(price_map.get(fg_p, 0.0))),
                "m0_plan": _round2(float(d3_m0.get(fg_p, demand_month_map.get(fg_p, 0.0)))),
                "m1_plan": _round2(float(d3_m1.get(fg_p, 0.0))),
                "m2_plan": _round2(float(d3_m2.get(fg_p, 0.0))),
                "base_act": 0,
                "plan_src": "Demand.xlsx",
            })

        # Daily FG actuals & RM receipts from MB51
        fg_daily_agg: Dict[str, Dict[str, float]] = {}
        rm_daily_agg: Dict[str, Dict[str, float]] = {}
        for row in mb51_rows:
            dt = str(row.get("date") or "")
            p = str(row.get("part") or "")
            q = float(row.get("qty") or 0.0)
            if not dt or not p:
                continue
            if p in fg_part_set:
                dm = fg_daily_agg.setdefault(p, {})
                dm[dt] = dm.get(dt, 0.0) + q
            if p in rm_part_set:
                dm = rm_daily_agg.setdefault(p, {})
                dm[dt] = dm.get(dt, 0.0) + q

        fg_daily_act = {p: [[d, _round2(q)] for d, q in sorted(dm.items())] for p, dm in fg_daily_agg.items()}
        rm_daily_rec = {p: [[d, _round2(q)] for d, q in sorted(dm.items())] for p, dm in rm_daily_agg.items()}

        # Optional Open_PO_GIT.xlsx
        git_map: Dict[str, Dict[str, Any]] = {}
        if wb_git and (wb_git.get("SheetNames") or []):
            git_hdrs, git_rows = _read_sheet_smart(wb_git, wb_git["SheetNames"][0], ["RM_Part", "Qty", "ETA"])
            cg_p = _find_col(git_hdrs, ["RM_Part", "Part Number", "Part #", "Material"])
            cg_q = _find_col(git_hdrs, ["Qty_In_Transit", "GIT", "Transit Qty", "Qty", "Quantity", "Open Qty"])
            if cg_p and cg_q:
                cg_sup = _find_col(git_hdrs, ["Supplier", "Vendor"])
                cg_eta = _find_col(git_hdrs, ["ETA_Date", "ETA", "Expected Date", "Delivery Date"])
                cg_po = _find_col(git_hdrs, ["PO_Number", "PO", "PO No"])
                cg_mode = _find_col(git_hdrs, ["Mode", "Transport Mode"])
                cg_inv = _find_col(git_hdrs, ["Invoice_AWB", "Invoice", "AWB"])
                cg_rem = _find_col(git_hdrs, ["Remarks", "Remark"])
                for r in git_rows:
                    p = _clean_part(r.get(cg_p))
                    q = _to_float(r.get(cg_q))
                    if not p or q <= 0:
                        continue
                    eta_s = parse_excel_date_to_iso(r.get(cg_eta)) if cg_eta else ""
                    po_s = _clean_str(r.get(cg_po)) if cg_po else ""
                    inv_s = _clean_str(r.get(cg_inv)) if cg_inv else ""
                    entry = git_map.setdefault(p, {"qty": 0.0, "eta": eta_s, "pos": [], "details": []})
                    entry["qty"] = _round2(entry["qty"] + q)
                    if eta_s and (not entry["eta"] or eta_s < entry["eta"]):
                        entry["eta"] = eta_s
                    po_lbl = po_s or inv_s
                    if po_lbl and len(entry["pos"]) < 3:
                        entry["pos"].append(po_lbl)
                    entry["details"].append({
                        "supplier": _clean_str(r.get(cg_sup)) if cg_sup else "",
                        "po": po_s,
                        "qty": _round2(q),
                        "eta": eta_s,
                        "mode": _clean_str(r.get(cg_mode)) if cg_mode else "",
                        "invoice_awb": inv_s,
                        "remarks": _clean_str(r.get(cg_rem)) if cg_rem else "",
                    })

        rm_mb52_stock: Dict[str, Dict[str, float]] = {}
        for r in rm_parts:
            if r["part"] in mb52_detail:
                rm_mb52_stock[r["part"]] = mb52_detail[r["part"]]
            if r["alt_pn"] and r["alt_pn"] in mb52_detail:
                rm_mb52_stock[r["alt_pn"]] = mb52_detail[r["alt_pn"]]

        return {
            "available": True,
            "missing_files": [],
            "rm_master_file": "RM_Part_Master.xlsx",
            "bom_master_file": "BOM_Master.xlsx",
            "git_file": "Open_PO_GIT.xlsx" if wb_git else "",
            "mb52_meta": mb52_meta,
            "has_git": bool(wb_git),
            "rm_parts": rm_parts,
            "fg_catalog": fg_catalog,
            "bom_links": bom_links,
            "fg_daily_act": fg_daily_act,
            "rm_daily_rec": rm_daily_rec,
            "mb52_stock": rm_mb52_stock,
            "git_map": git_map,
            "escalations": esc_list,
        }
    except Exception as exc:
        return {
            "available": False,
            "missing_files": [],
            "error": str(exc),
            "rm_master_file": "",
            "bom_master_file": "",
            "git_file": "",
            "mb52_meta": mb52_meta,
            "has_git": bool(wb_git),
            "rm_parts": [],
            "fg_catalog": [],
            "bom_links": [],
            "fg_daily_act": {},
            "rm_daily_rec": {},
            "mb52_stock": {},
            "git_map": {},
            "escalations": esc_list,
        }


# ==============================================================================
# 3. AUTOMATED MANPOWER REQUIREMENT CALCULATOR PAYLOAD
# ==============================================================================
def _read_employees_wb(wb_emp: Optional[Dict[str, Any]]) -> List[Dict[str, Any]]:
    if not wb_emp or not (wb_emp.get("SheetNames") or []):
        return []
    names = wb_emp["SheetNames"]
    sh = next((s for s in names if "emp" in s.lower() or "master" in s.lower()), names[0])
    _, rows = _aoa_to_objects((wb_emp.get("Sheets") or {}).get(sh) or [], 0)
    out: List[Dict[str, Any]] = []
    for r in rows:
        en = _clean_str(r.get("Emp_No") or r.get("EmpNo"))
        nm = _clean_str(r.get("Employee_Name") or r.get("Name"))
        if not en and not nm:
            continue
        st_raw = _clean_str(r.get("Status")) or "Active"
        if st_raw.lower() in ("left", "inactive", "resigned", "terminated"):
            continue
        dept = _norm_unit_name(_clean_str(r.get("Department")) or "Shared") or "Shared"
        cat = _clean_str(r.get("Category")) or "Contract"
        inc_raw = _clean_str(r.get("Include_In_Shopfloor_HC")).lower()
        include_hc = (
            inc_raw in ("yes", "y", "1", "true")
            if inc_raw
            else (dept in ("MF1", "MF2", "MF3", "Machining") and cat.lower() != "white collar")
        )
        doj_iso = parse_excel_date_to_iso(r.get("DOJ") or r.get("Date of Joining")) or ""
        out.append({
            "emp_no": en,
            "name": nm,
            "dept": dept,
            "cat": cat,
            "category": cat,
            "contract_name": _clean_str(r.get("Contractor_Name") or r.get("Contract_Name")),
            "doj": doj_iso,
            "gender": _clean_str(r.get("Gender")),
            "include_hc": include_hc,
            "location": _clean_str(r.get("Location")),
            "status": st_raw,
            "remark": _clean_str(r.get("Remarks") or r.get("Remark")),
        })
    return out


def build_manpower_calc_payload(
    singletons: Dict[str, Dict[str, Any]],
    period_ym: str,
    demand_month_map: Dict[str, float],
    price_map: Dict[str, float],
    master_map: Dict[str, Dict[str, str]],
    total_working_days: int,
    default_ref_date: str,
    demand_3mo: Optional[Dict[str, Any]] = None,
) -> Dict[str, Any]:
    wb_rt = singletons.get("mp_routing")
    wb_pol = singletons.get("line_policy")
    wb_emp = singletons.get("emp_tenure")
    employees = _read_employees_wb(wb_emp)

    if not wb_rt or not (wb_rt.get("SheetNames") or []):
        months_pre = [
            {
                **m,
                "shifts_day": max(1, int(round(_to_float(m.get("shifts_day")) or 3))),
                "shifts_per_day": max(1, int(round(_to_float(m.get("shifts_day")) or 3))),
            }
            for m in ((demand_3mo or {}).get("months") or [])
        ]
        return {
            "available": False,
            "missing_files": ["Manpower_Routing_Master.xlsx"],
            "routing_file": "",
            "policy_file": "",
            "emp_file": "Employee_Master.xlsx" if wb_emp else "",
            "months": months_pre,
            "mf_policies": [dict(x) for x in DEFAULT_MF_POLICIES_CFG],
            "lines": [dict(x) for x in DEFAULT_LINES_CFG],
            "routings": [],
            "employees": employees,
            "demand_3mo": demand_3mo,
            "unmapped_demand": [],
            "auto_req_by_month": {},
        }

    try:
        def find_sh(wb: Optional[Dict[str, Any]], predicate) -> str:
            if not wb:
                return ""
            return next((s for s in (wb.get("SheetNames") or []) if predicate(s.lower())), "")

        sh_l_pol = find_sh(wb_pol, lambda s: "line" in s)
        lines_book, sh_l = (wb_pol, sh_l_pol) if sh_l_pol else (wb_rt, find_sh(wb_rt, lambda s: "line" in s))

        sh_m_pol = find_sh(wb_pol, lambda s: "mf" in s or "policy" in s)
        mf_book, sh_m = (wb_pol, sh_m_pol) if sh_m_pol else (wb_rt, find_sh(wb_rt, lambda s: "mf" in s or "policy" in s))

        lines_cfg: List[Dict[str, Any]] = []
        if sh_l and lines_book:
            _, l_rows = _read_sheet_smart(lines_book, sh_l, ["Line_Name", "MF", "Line_Loss_Factor"])
            for r in l_rows:
                ln = _clean_str(r.get("Line_Name"))
                if not ln:
                    continue
                lines_cfg.append({
                    "mf": _norm_unit_name(_clean_str(r.get("MF")) or "MF1"),
                    "line": ln,
                    "loss_factor": _round4(_to_float(r.get("Line_Loss_Factor")) or 1.18),
                    "net_hrs_shift": _round2(_to_float(r.get("Net_Machine_Hrs_Per_Shift")) or 7.4),
                    "shifts_day": max(1, int(round(_to_float(r.get("Shifts_Per_Day")) or 3))),
                    "female_ops": max(0, int(round(_to_float(r.get("Female_Eligible_Ops"))))),
                })
        effective_lines = lines_cfg if lines_cfg else [dict(x) for x in DEFAULT_LINES_CFG]

        mf_pol_map: Dict[str, Dict[str, Any]] = {}
        if sh_m and mf_book:
            _, m_rows = _read_sheet_smart(mf_book, sh_m, ["MF", "Team_Leaders_Per_Day", "Absenteeism_Pct"])
            for r in m_rows:
                mf_nm = _norm_unit_name(_clean_str(r.get("MF")))
                if not mf_nm:
                    continue
                dp = next((d for d in DEFAULT_MF_POLICIES_CFG if d["mf"] == mf_nm), DEFAULT_MF_POLICIES_CFG[0])
                mf_pol_map[mf_nm] = {
                    "mf": mf_nm,
                    "tl": int(round(_to_float(r.get("Team_Leaders_Per_Day") if r.get("Team_Leaders_Per_Day") != "" else dp["tl"]))),
                    "abs_pct": _round2(_to_float(r.get("Absenteeism_Pct")) or dp["abs_pct"]),
                    "op_hrs_shift": _round2(_to_float(r.get("Operator_Hrs_Per_Shift")) or dp["op_hrs_shift"]),
                    "ie_m0": int(round(_to_float(r.get("IE_Support_M0") if r.get("IE_Support_M0") != "" else dp["ie_m0"]))),
                    "ie_m1": int(round(_to_float(r.get("IE_Support_M1") if r.get("IE_Support_M1") != "" else dp["ie_m1"]))),
                    "ie_m2": int(round(_to_float(r.get("IE_Support_M2") if r.get("IE_Support_M2") != "" else dp["ie_m2"]))),
                    "qa_hc": int(round(_to_float(r.get("QA_Support_HC") if r.get("QA_Support_HC") != "" else dp["qa_hc"]))),
                    "sk_a_tgt": round(_to_float(r.get("Skill_A_Target_Pct")) or dp["sk_a_tgt"], 1),
                    "sk_b_tgt": round(_to_float(r.get("Skill_B_Target_Pct")) or dp["sk_b_tgt"], 1),
                    "sk_c_tgt": round(_to_float(r.get("Skill_C_Target_Pct")) or dp["sk_c_tgt"], 1),
                    "ot_perm_pct": round(_to_float(r.get("OT_Perm_Ratio_Pct")) or dp["ot_perm_pct"], 1),
                    "ot_perm_rate": _round2(_to_float(r.get("OT_Perm_Rate_INR")) or dp["ot_perm_rate"]),
                    "ot_temp_pct": round(_to_float(r.get("OT_Temp_Ratio_Pct")) or dp["ot_temp_pct"], 1),
                    "ot_temp_rate": _round2(_to_float(r.get("OT_Temp_Rate_INR")) or dp["ot_temp_rate"]),
                }
        mf_policies = [
            mf_pol_map.get(nm) or dict(next(d for d in DEFAULT_MF_POLICIES_CFG if d["mf"] == nm))
            for nm in MF_STRICT_ORDER
        ]

        ref_iso = default_ref_date if re.match(r"^\d{4}-\d{2}-\d{2}$", str(default_ref_date or "")) else f"{period_ym}-01"
        ref_yr, ref_mo = int(ref_iso[:4]), int(ref_iso[5:7])
        m_abbrs = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")

        months_cfg: List[Dict[str, Any]] = []
        d3_months = (demand_3mo or {}).get("months") or []
        if len(d3_months) >= 3:
            for idx_m, m in enumerate(d3_months[:3]):
                lbl = _clean_str(m.get("label")) or m_abbrs[(ref_mo - 1 + idx_m) % 12]
                wd = int(round(total_working_days)) if (idx_m == 0 and total_working_days > 0) else max(1, int(round(_to_float(m.get("wd")) or 25)))
                sh_day = max(1, int(round(_to_float(m.get("shifts_day")) or 3)))
                mm_code = _norm_month_code(lbl, ((ref_mo - 1 + idx_m) % 12) + 1)
                yr_val = ref_yr + (1 if idx_m > 0 and int(mm_code) < ref_mo else 0)
                months_cfg.append({
                    "horizon": m.get("horizon") or f"M{idx_m}",
                    "label": lbl,
                    "wd": wd,
                    "shifts_day": sh_day,
                    "shifts_per_day": sh_day,
                    "mm_key": f"M_{mm_code}",
                    "ym_key": f"{yr_val}-{mm_code}",
                })
        if len(months_cfg) < 3:
            m0_n, m1_n, m2_n = ref_mo, (ref_mo % 12) + 1, ((ref_mo + 1) % 12) + 1
            months_cfg = [
                {"horizon": "M0", "label": m_abbrs[(ref_mo - 1) % 12], "wd": int(round(total_working_days or 27)), "shifts_day": 3, "shifts_per_day": 3, "mm_key": f"M_{m0_n:02d}", "ym_key": f"{ref_yr}-{m0_n:02d}"},
                {"horizon": "M1", "label": m_abbrs[ref_mo % 12], "wd": 25, "shifts_day": 3, "shifts_per_day": 3, "mm_key": f"M_{m1_n:02d}", "ym_key": f"{ref_yr + (1 if ref_mo == 12 else 0)}-{m1_n:02d}"},
                {"horizon": "M2", "label": m_abbrs[(ref_mo + 1) % 12], "wd": 24, "shifts_day": 3, "shifts_per_day": 3, "mm_key": f"M_{m2_n:02d}", "ym_key": f"{ref_yr + (1 if ref_mo >= 11 else 0)}-{m2_n:02d}"},
            ]

        sh_rt = next((s for s in wb_rt["SheetNames"] if "rout" in s.lower()), wb_rt["SheetNames"][0])
        _, rt_rows = _read_sheet_smart(wb_rt, sh_rt, ["MF", "Part_Number", "Total_FST_min"])
        d3_m0 = (demand_3mo or {}).get("m0") or {}
        d3_m1 = (demand_3mo or {}).get("m1") or {}
        d3_m2 = (demand_3mo or {}).get("m2") or {}
        d3_meta = (demand_3mo or {}).get("meta") or {}

        routings: List[Dict[str, Any]] = []
        routed_set: set[str] = set()
        for r in rt_rows:
            mf_nm = _norm_unit_name(_clean_str(r.get("MF")))
            p_raw = _clean_str(r.get("Part_Number"))
            p_clean = _clean_part(p_raw)
            if not mf_nm or not p_clean:
                continue
            af = _clean_str(r.get("Active_Flag"))
            is_act = (not af) or (af.lower() not in ("inactive", "no", "n", "false", "0"))
            if is_act:
                routed_set.add(p_clean)
            live_m0 = float(d3_m0.get(p_clean, demand_month_map.get(p_clean, 0.0)))
            live_m1 = float(d3_m1.get(p_clean, 0.0))
            live_m2 = float(d3_m2.get(p_clean, 0.0))
            u_price = 0.0 if mf_nm == "Machining" else float(price_map.get(p_clean, 0.0))
            routings.append({
                "mf": mf_nm,
                "part": p_clean,
                "raw_part": p_raw,
                "child_part": _clean_str(r.get("Child_Machining_Part")),
                "desc": _clean_str(r.get("Description")),
                "category": _clean_str(r.get("Category")),
                "customer": _clean_str(r.get("Customer")),
                "l1": _clean_str(r.get("Line_1")),
                "l1_ct": _round4(_to_float(r.get("Line_1_CT"))),
                "l2": _clean_str(r.get("Line_2")),
                "l2_ct": _round4(_to_float(r.get("Line_2_CT"))),
                "l3": _clean_str(r.get("Line_3")),
                "l3_ct": _round4(_to_float(r.get("Line_3_CT"))),
                "fst": _round4(_to_float(r.get("Total_FST_min"))),
                "oee_m0": _round2(_to_float(r.get("OEE_M0_Pct")) or 80.0),
                "oee_m1": _round2(_to_float(r.get("OEE_M1_Pct")) or 80.0),
                "oee_m2": _round2(_to_float(r.get("OEE_M2_Pct")) or 80.0),
                "stages": _clean_str(r.get("Stage_Details")),
                "fw_fst": _round4(_to_float(r.get("FW_FST_min"))),
                "live_m0": math.ceil(live_m0),
                "live_m1": math.ceil(live_m1),
                "live_m2": math.ceil(live_m2),
                "alias_note": _clean_str(r.get("Alias_Note")),
                "active_flag": af or "Yes",
                "is_active": is_act,
                "unit_price": _round4(u_price),
            })

        unmapped_demand = []
        for p_k in sorted(demand_month_map.keys()):
            dq = float(demand_month_map[p_k] or 0.0)
            if dq <= 0 or p_k in routed_set:
                continue
            m_inf = master_map.get(p_k) or {}
            d_m = d3_meta.get(p_k) or {}
            mf_m = m_inf.get("Minifactory") or d_m.get("mf") or ""
            is_mach = "machining" in mf_m.lower()
            unmapped_demand.append({
                "part": p_k,
                "mf": _norm_unit_name(mf_m) or "Unmapped",
                "line": m_inf.get("Line") or "",
                "desc": m_inf.get("Description") or d_m.get("desc") or p_k,
                "demand_m0": math.ceil(dq),
                "sales_val": 0.0 if is_mach else _round2(dq * float(price_map.get(p_k, 0.0))),
            })

        auto_req_by_month: Dict[str, Dict[str, int]] = {}
        for idx_m, m_cfg in enumerate(months_cfg[:3]):
            d_map = d3_m0 or demand_month_map if idx_m == 0 else (d3_m1 if idx_m == 1 else d3_m2)
            d_key = f"live_m{idx_m}"
            o_key = f"oee_m{idx_m}"
            ie_key = f"ie_m{idx_m}"
            wd = max(1, int(m_cfg["wd"]))
            mo_map: Dict[str, int] = {}
            for mp in mf_policies:
                mf_nm = mp["mf"]
                hrs = 0.0
                for rt in routings:
                    if not rt["is_active"]:
                        continue
                    dem_q = float(d_map.get(rt["part"], rt[d_key]) or 0.0)
                    if rt["mf"] == mf_nm and dem_q > 0 and rt["fst"] > 0:
                        oee = max(10.0, min(100.0, float(rt[o_key] or 80.0)))
                        hrs += ((dem_q * rt["fst"]) / 60.0) / (oee / 100.0)
                hrs_ceil = math.ceil(hrs) if hrs > 0 else 0
                dir_hc = math.ceil(hrs_ceil / (wd * max(1.0, float(mp["op_hrs_shift"] or 7.5)))) if hrs_ceil > 0 else 0
                tl = int(round(mp["tl"]))
                abs_buf = math.ceil((dir_hc + tl) * (float(mp["abs_pct"] or 12) / 100.0))
                mo_map[mf_nm] = dir_hc + tl + abs_buf + int(round(mp[ie_key])) + int(round(mp["qa_hc"]))
            auto_req_by_month[m_cfg["mm_key"]] = mo_map
            auto_req_by_month[m_cfg["ym_key"]] = mo_map

        return {
            "available": True,
            "missing_files": [],
            "routing_file": "Manpower_Routing_Master.xlsx",
            "policy_file": "Line_Capacity_Policy.xlsx" if wb_pol else ("Manpower_Routing_Master.xlsx (embedded)" if (sh_m or sh_l) else "Built-in Defaults (15 Lines / 4 MFs)"),
            "emp_file": "Employee_Master.xlsx" if wb_emp else "",
            "months": months_cfg[:3],
            "mf_policies": mf_policies,
            "lines": effective_lines,
            "routings": routings,
            "employees": employees,
            "demand_3mo": demand_3mo,
            "unmapped_demand": unmapped_demand,
            "auto_req_by_month": auto_req_by_month,
        }
    except Exception as exc:
        return {
            "available": False,
            "missing_files": [],
            "error": str(exc),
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
