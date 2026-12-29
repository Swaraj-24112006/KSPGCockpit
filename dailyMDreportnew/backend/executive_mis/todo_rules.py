"""Pure deviation, D+1 edit window, MF Manager final lock, and sanitization rules.

1:1 port of src/utils/todoRules.ts and src/utils/dailyReportRules.ts.
"""
from __future__ import annotations

from datetime import date, timedelta
from typing import Any, Dict, Optional

from .constants import STANDARD_DEPARTMENTS, mf_matches, normalize_mf_short, shift_matches
from .excel_io import norm_dev_iso_date

MONTHS_SHORT = ("Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec")


def normalize_escalation_yn(raw: Any) -> str:
    s = str(raw if raw is not None else "").strip().lower()
    if s in ("", "no", "none", "n", "false", "0", "--", "n/a"):
        return "No"
    return "Yes"


def infer_department_from_legacy_escalation(raw_esc: Any, existing_dept: Any = "") -> str:
    dept = str(existing_dept if existing_dept is not None else "").strip()
    if dept:
        return dept
    s = str(raw_esc if raw_esc is not None else "").strip()
    low = s.lower()
    if not s or low in ("none", "no", "yes"):
        return ""
    if "maint" in low:
        return "Maintenance"
    if any(k in low for k in ("supply", "purchase", "vendor", "material")):
        return "Supply Chain / Purchase"
    if any(k in low for k in ("quality", "qa", "qc")):
        return "Quality"
    if "tool" in low:
        return "Tool Room"
    if "eng" in low:
        return "Engineering"
    if any(k in low for k in ("store", "logist", "dispatch")):
        return "Store / Logistics"
    if any(k in low for k in ("util", "elec", "power")):
        return "Utility / Electrical"
    if any(k in low for k in ("hr", "admin")):
        return "HR / Admin"
    if any(k in low for k in ("cust", "sales")):
        return "Customer / Sales"
    if any(k in low for k in ("plan", "ppc")):
        return "Planning"
    if any(k in low for k in ("plant", "md", "ceo", "op")):
        return "Production"
    return ""


def normalize_deviation_type(raw_type: Any, level: Any = "", product_number: Any = "") -> str:
    s = str(raw_type if raw_type is not None else "").strip().upper()
    if s in ("REPORT_DAY", "REPORTDAY", "REPORT_DAY_DEVIATION", "DAILY", "DAY"):
        return "REPORT_DAY"
    if s in ("MF_4M", "MF4M", "MF_4M_DEVIATION", "MF", "SYSTEMIC"):
        return "MF_4M"
    lvl = str(level or "").strip().upper()
    prod = str(product_number or "").strip().upper()
    if lvl == "MF" or prod in ("", "ALL"):
        return "MF_4M"
    return "REPORT_DAY"


def add_calendar_days_iso(iso_date: str, days: int) -> str:
    norm = norm_dev_iso_date(iso_date)
    if not norm:
        return ""
    try:
        dt = date.fromisoformat(norm) + timedelta(days=int(days))
        return dt.isoformat()
    except ValueError:
        return ""


def get_edit_window_deadline(report_date: str) -> str:
    return add_calendar_days_iso(report_date, 1)


def is_within_edit_window(report_date: str, server_today: str) -> bool:
    rep_iso = norm_dev_iso_date(report_date)
    today_iso = norm_dev_iso_date(server_today)
    if not rep_iso or not today_iso:
        return True
    deadline = get_edit_window_deadline(rep_iso)
    if not deadline:
        return True
    return today_iso <= deadline


def is_mf_manager_final_locked(dev: Optional[Dict[str, Any]]) -> bool:
    if not dev:
        return False
    flag = dev.get("MF_Manager_Locked")
    if flag in (1, "1", True) or str(flag or "").strip().lower() == "true":
        return True
    st = str(dev.get("Workflow_Status") or "").strip().upper()
    return st in (
        "FINAL_ACCEPTED_MFM",
        "FINAL_REJECTED_MFM",
        "APPROVED_OPERATION_HEAD",
        "MF_MANAGER_LOCKED",
    )


def is_supervisor_acknowledged(dev: Optional[Dict[str, Any]]) -> bool:
    if not dev:
        return False
    if str(dev.get("Supervisor_Ack_At") or "").strip():
        return True
    if str(dev.get("Supervisor_By") or "").strip():
        return True
    st = str(dev.get("Workflow_Status") or "").strip().upper()
    return st in ("ACK_BY_SUPERVISOR", "PENDING_COORDINATOR")


def format_short_date_ddmmm(iso_date: str) -> str:
    norm = norm_dev_iso_date(iso_date)
    if not norm:
        return "--"
    parts = norm.split("-")
    if len(parts) != 3:
        return norm
    try:
        m_idx = int(parts[1]) - 1
        mon = MONTHS_SHORT[m_idx] if 0 <= m_idx < 12 else parts[1]
        return f"{parts[2]}-{mon}"
    except Exception:
        return norm


def compute_days_overdue(target_date: Any, status: Any, server_today: str) -> int:
    st = str(status or "").strip().lower()
    if st in ("closed", "resolved", "done"):
        return 0
    tgt = norm_dev_iso_date(target_date)
    today = norm_dev_iso_date(server_today)
    if not tgt or not today or today <= tgt:
        return 0
    try:
        return max(0, (date.fromisoformat(today) - date.fromisoformat(tgt)).days)
    except ValueError:
        return 0


def sanitize_spreadsheet_cell(val: Any) -> str:
    """Protect against Excel/CSV formula injection while preserving bare '--' placeholders."""
    if val is None:
        return ""
    s = str(val)
    trimmed = s.strip()
    if not trimmed or trimmed in ("--", "-", "—"):
        return s
    if trimmed[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{s}"
    return s


def _user_matches_mf(user: Optional[Dict[str, Any]], mf: str) -> bool:
    if not user:
        return False
    mfs = user.get("assigned_mfs")
    scope = mfs if isinstance(mfs, list) and mfs else (user.get("assigned_mf") or "ALL")
    return mf_matches(scope, mf)


def _user_matches_shift(user: Optional[Dict[str, Any]], shift: str) -> bool:
    if not user:
        return False
    shs = user.get("assigned_shifts")
    scope = shs if isinstance(shs, list) and shs else (user.get("assigned_shift") or "ALL")
    target = str(shift or "ALL").strip().upper()
    if not target or target == "ALL":
        return True
    return shift_matches(scope, target)


def get_deviation_lock_and_permissions(
    user: Optional[Dict[str, Any]],
    dev: Optional[Dict[str, Any]],
    server_today: str,
) -> Dict[str, Any]:
    """1:1 port of getDeviationLockAndPermissions from src/utils/todoRules.ts."""
    role = str((user or {}).get("role") or "").strip().upper()
    rep_date = norm_dev_iso_date((dev or {}).get("Report_Date") or (dev or {}).get("Entry_Date") or "")
    is_report_day = (
        str((dev or {}).get("Deviation_Type") or "").strip().upper() == "REPORT_DAY"
        or bool(rep_date)
    )
    deadline_iso = get_edit_window_deadline(rep_date) if rep_date else ""
    is_past_d1 = bool(is_report_day and rep_date and not is_within_edit_window(rep_date, server_today))
    is_mfm_locked = is_mf_manager_final_locked(dev)
    is_sup_acked = is_supervisor_acknowledged(dev)
    in_mf = _user_matches_mf(user, str((dev or {}).get("Mini Factory") or ""))
    in_shift = _user_matches_shift(user, str((dev or {}).get("Shift") or "ALL"))

    if role == "DATA_ADMIN":
        return {
            "canEdit": True,
            "canDelete": True,
            "canAck": True,
            "canAccept": True,
            "canReject": True,
            "canClose": True,
            "isPastD1": is_past_d1,
            "isMfmLocked": is_mfm_locked,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": (
                "Finalized by MF Manager (Data Admin override)"
                if is_mfm_locked
                else (
                    f"Past D+1 ({format_short_date_ddmmm(deadline_iso)}) — Data Admin override"
                    if is_past_d1
                    else ""
                )
            ),
        }

    if is_mfm_locked:
        by = str((dev or {}).get("MF_Manager_By") or "MF Manager").strip()
        st = str((dev or {}).get("Workflow_Status") or "").upper()
        verdict = "Rejected" if "REJECT" in st else "Accepted"
        return {
            "canEdit": False,
            "canDelete": False,
            "canAck": role == "SHIFT_SUPERVISOR" and in_mf and in_shift and not is_sup_acked,
            "canAccept": False,
            "canReject": False,
            "canClose": False,
            "isPastD1": is_past_d1,
            "isMfmLocked": True,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": f"Final Lock — {verdict} by {by}",
        }

    if role == "SHIFT_SUPERVISOR":
        return {
            "canEdit": False,
            "canDelete": False,
            "canAck": in_mf and in_shift and not is_sup_acked,
            "canAccept": False,
            "canReject": False,
            "canClose": False,
            "isPastD1": is_past_d1,
            "isMfmLocked": False,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": "Acknowledged" if is_sup_acked else "",
        }

    if is_past_d1:
        return {
            "canEdit": False,
            "canDelete": False,
            "canAck": False,
            "canAccept": False,
            "canReject": False,
            "canClose": False,
            "isPastD1": True,
            "isMfmLocked": False,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": f"Locked (Final after {format_short_date_ddmmm(deadline_iso)}) — Data Admin only",
        }

    if role in ("MF_MANAGER", "PRODUCTION_COORDINATOR"):
        return {
            "canEdit": in_mf,
            "canDelete": in_mf,
            "canAck": False,
            "canAccept": in_mf,
            "canReject": in_mf,
            "canClose": in_mf,
            "isPastD1": False,
            "isMfmLocked": False,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": "" if in_mf else "Different Mini Factory",
        }

    if role == "TEAM_LEADER":
        st = str((dev or {}).get("Workflow_Status") or "").upper()
        tl_editable = st in ("", "RETURNED_TO_TL", "REJECTED_BY_COORDINATOR", "FINAL_REJECTED_MFM")
        allowed = in_mf and in_shift and tl_editable
        return {
            "canEdit": allowed,
            "canDelete": False,
            "canAck": False,
            "canAccept": False,
            "canReject": False,
            "canClose": False,
            "isPastD1": False,
            "isMfmLocked": False,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": "" if allowed else ("Already submitted to Shift Supervisor" if not tl_editable else "Out of scope"),
        }

    if role == "PLANT_HEAD":
        return {
            "canEdit": False,
            "canDelete": False,
            "canAck": False,
            "canAccept": False,
            "canReject": False,
            "canClose": True,
            "isPastD1": False,
            "isMfmLocked": False,
            "isSupAcked": is_sup_acked,
            "deadlineIso": deadline_iso,
            "lockReason": "",
        }

    return {
        "canEdit": False,
        "canDelete": False,
        "canAck": False,
        "canAccept": False,
        "canReject": False,
        "canClose": False,
        "isPastD1": False,
        "isMfmLocked": False,
        "isSupAcked": is_sup_acked,
        "deadlineIso": deadline_iso,
        "lockReason": "Read-Only",
    }


__all__ = [
    "STANDARD_DEPARTMENTS",
    "normalize_escalation_yn",
    "infer_department_from_legacy_escalation",
    "normalize_deviation_type",
    "add_calendar_days_iso",
    "get_edit_window_deadline",
    "is_within_edit_window",
    "is_mf_manager_final_locked",
    "is_supervisor_acknowledged",
    "format_short_date_ddmmm",
    "compute_days_overdue",
    "sanitize_spreadsheet_cell",
    "get_deviation_lock_and_permissions",
]
