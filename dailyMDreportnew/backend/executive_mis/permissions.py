"""Permission checks, open-mode vs enforced-mode gating, and permission summaries."""
from __future__ import annotations

from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from django.conf import settings
from django.http import HttpRequest

from .auth_service import resolve_request_auth
from .constants import (
    ACTION_PERMISSIONS,
    ALL_UPLOAD_PERM_CODENAMES,
    FILE_SLOTS,
    MANPOWER_UNIT_TO_SLOT,
    SLOT_MAP,
    mf_matches,
    normalize_mf_scope_list,
)
from .data_hub import (
    can_actor_bulk_upload,
    can_actor_edit_dataset,
    get_dataset_id_for_slot,
)

# Canonical v43 role sets shared across views and permission checks
BIOMETRIC_READ_ROLES = (
    "DATA_ADMIN", "PLANT_HEAD", "OPERATION_HEAD", "PRODUCTION_PLANNER",
    "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "HR_TEAM",
)
BIOMETRIC_UPLOAD_ROLES = ("DATA_ADMIN", "PLANT_HEAD", "HR_TEAM")
BIOMETRIC_FOLLOWUP_ROLES = ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "HR_TEAM")
INV_ESC_ROLES = ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PRODUCTION_COORDINATOR", "MF_MANAGER", "PROCUREMENT_TEAM")
TODO_BULK_ROLES = ("DATA_ADMIN", "PLANT_HEAD", "SHIFT_SUPERVISOR", "PRODUCTION_COORDINATOR", "MF_MANAGER")
EXPORT_4M_ROLES = (
    "DATA_ADMIN", "PLANT_HEAD", "OPERATION_HEAD", "PRODUCTION_PLANNER",
    "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR",
)
PRICES_SAVE_ROLES = ("DATA_ADMIN", "PLANT_HEAD")
DEVIATION_WRITE_ROLES = (
    "DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER",
)
DEVIATION_DELETE_ROLES = ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER")

OPEN_MODE_ACTOR: Dict[str, Any] = {
    "user_id": "USR_OPEN",
    "username": "open_admin",
    "full_name": "Standalone Open Mode",
    "role": "DATA_ADMIN",
    "role_label": "Data Admin",
    "assigned_mf": "ALL",
    "assigned_mfs": ["ALL"],
    "assigned_shift": "ALL",
    "assigned_shifts": ["ALL"],
    "is_active": 1,
    "created_at": "",
    "updated_at": "",
}

TAB_ACCESS_MATRIX: Dict[str, Dict[str, str]] = {
    "DATA_ADMIN": {
        "control-tower": "R", "daily-exec": "W", "exec2": "W", "parts": "W", "4m": "W",
        "rmpm": "W", "crm": "W", "inv-tower": "W", "manpower-bio": "W", "mp-calc": "W",
        "missing-price": "W", "daily-report": "W", "shift-report": "W", "team-leader": "W",
        "todo": "W", "users": "W", "data-hub": "W",
    },
    "PRODUCTION_PLANNER": {
        "control-tower": "R", "daily-exec": "R", "exec2": "R", "parts": "R", "4m": "R",
        "rmpm": "R", "crm": "R", "inv-tower": "W", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "R", "shift-report": "R", "team-leader": "R",
        "todo": "N", "users": "N", "data-hub": "W",
    },
    "PRODUCTION_COORDINATOR": {
        "control-tower": "R", "daily-exec": "R", "exec2": "R", "parts": "W", "4m": "W",
        "rmpm": "R", "crm": "R", "inv-tower": "W", "manpower-bio": "W", "mp-calc": "N",
        "missing-price": "N", "daily-report": "W", "shift-report": "W", "team-leader": "W",
        "todo": "W", "users": "N", "data-hub": "R",
    },
    "MF_MANAGER": {
        "control-tower": "R", "daily-exec": "R", "exec2": "R", "parts": "W", "4m": "W",
        "rmpm": "R", "crm": "R", "inv-tower": "W", "manpower-bio": "W", "mp-calc": "W",
        "missing-price": "N", "daily-report": "W", "shift-report": "W", "team-leader": "W",
        "todo": "W", "users": "N", "data-hub": "R",
    },
    "PLANT_HEAD": {
        "control-tower": "R", "daily-exec": "W", "exec2": "W", "parts": "W", "4m": "W",
        "rmpm": "W", "crm": "W", "inv-tower": "W", "manpower-bio": "W", "mp-calc": "W",
        "missing-price": "W", "daily-report": "W", "shift-report": "W", "team-leader": "W",
        "todo": "R", "users": "N", "data-hub": "W",
    },
    "OPERATION_HEAD": {
        "control-tower": "R", "daily-exec": "R", "exec2": "R", "parts": "R", "4m": "R",
        "rmpm": "R", "crm": "R", "inv-tower": "R", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "R", "shift-report": "R", "team-leader": "N",
        "todo": "R", "users": "N", "data-hub": "N",
    },
    "SHIFT_SUPERVISOR": {
        "control-tower": "R", "daily-exec": "R", "exec2": "N", "parts": "W", "4m": "W",
        "rmpm": "N", "crm": "N", "inv-tower": "N", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "W", "shift-report": "R", "team-leader": "W",
        "todo": "W", "users": "N", "data-hub": "N",
    },
    "TEAM_LEADER": {
        "control-tower": "N", "daily-exec": "N", "exec2": "N", "parts": "N", "4m": "N",
        "rmpm": "N", "crm": "N", "inv-tower": "N", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "N", "shift-report": "N", "team-leader": "W",
        "todo": "N", "users": "N", "data-hub": "N",
    },
    "HR_TEAM": {
        "control-tower": "N", "daily-exec": "N", "exec2": "N", "parts": "N", "4m": "N",
        "rmpm": "N", "crm": "N", "inv-tower": "N", "manpower-bio": "W", "mp-calc": "N",
        "missing-price": "N", "daily-report": "N", "shift-report": "N", "team-leader": "N",
        "todo": "N", "users": "N", "data-hub": "W",
    },
    "PROCUREMENT_TEAM": {
        "control-tower": "N", "daily-exec": "N", "exec2": "N", "parts": "N", "4m": "N",
        "rmpm": "W", "crm": "N", "inv-tower": "W", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "N", "shift-report": "N", "team-leader": "N",
        "todo": "N", "users": "N", "data-hub": "W",
    },
    "EXECUTIVE_VIEWER": {
        "control-tower": "R", "daily-exec": "R", "exec2": "R", "parts": "R", "4m": "R",
        "rmpm": "R", "crm": "R", "inv-tower": "R", "manpower-bio": "N", "mp-calc": "N",
        "missing-price": "N", "daily-report": "R", "shift-report": "R", "team-leader": "N",
        "todo": "R", "users": "N", "data-hub": "N",
    },
}


def get_tab_access_for_actor(
    user: Any,
    safe_user: Optional[Dict[str, Any]],
    tab_id: str,
    *,
    is_open_anon: bool = False,
) -> str:
    if is_open_anon or is_unrestricted_superuser(user, safe_user):
        return TAB_ACCESS_MATRIX["DATA_ADMIN"].get(tab_id, "W")
    role = str((safe_user or {}).get("role") or "").upper()
    role_map = TAB_ACCESS_MATRIX.get(role) or TAB_ACCESS_MATRIX["EXECUTIVE_VIEWER"]
    return role_map.get(tab_id, "N")


def check_tab_access(
    request: HttpRequest,
    tab_id: str,
    *,
    min_level: str = "R",
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    level = get_tab_access_for_actor(user, safe_user, tab_id, is_open_anon=is_open_anon)
    req_rank = 2 if min_level == "W" else 1
    actual_rank = 2 if level == "W" else (1 if level == "R" else 0)
    if actual_rank < req_rank:
        return (
            403,
            {"ok": False, "error": f"Access denied for {tab_id} ({safe_user.get('role_label', '')})."},
            user,
            safe_user,
        )
    return None, None, user, safe_user


def is_unrestricted_superuser(user: Any, safe_user: Optional[Dict[str, Any]]) -> bool:
    """True for monolith superusers without a restrictive plant role (or explicit DATA_ADMIN)."""
    if user is None or not getattr(user, "is_superuser", False):
        return False
    role = str((safe_user or {}).get("role") or "").upper()
    return role in ("", "DATA_ADMIN", "EXECUTIVE_VIEWER")


def is_auth_enforced() -> bool:
    return bool(getattr(settings, "MIS_ENFORCE_AUTH", False))


def is_anonymous_read_allowed() -> bool:
    return bool(getattr(settings, "MIS_ALLOW_ANONYMOUS_READ", True))


def get_request_actor(
    request: HttpRequest,
) -> Tuple[Optional[Any], Optional[Dict[str, Any]], str, bool]:
    """Return (django_user, safe_user, raw_token, is_open_anonymous)."""
    user, safe_user, raw_token = resolve_request_auth(request)
    if user is not None and safe_user is not None:
        return user, safe_user, raw_token, False
    if not is_auth_enforced():
        return None, dict(OPEN_MODE_ACTOR), "", True
    return None, None, "", False


def check_read_access(request: HttpRequest) -> Tuple[Optional[int], Optional[Dict[str, Any]]]:
    """Return (None, None) if allowed, else (http_status, error_payload)."""
    if not is_auth_enforced():
        return None, None
    user, safe_user, _ = resolve_request_auth(request)
    if user is not None and safe_user is not None:
        return None, None
    if request.method in ("GET", "HEAD") and is_anonymous_read_allowed():
        return None, None
    return 401, {"ok": False, "error": "Authentication required. Please sign in."}


def check_plant_roles(
    request: HttpRequest,
    allowed_roles: Sequence[str],
    *,
    allow_superuser: bool = True,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Verify actor holds one of `allowed_roles`.

    In standalone open mode (MIS_ENFORCE_AUTH=False), anonymous callers act as DATA_ADMIN.
    Signed-in callers in open mode still have their role rules enforced.
    """
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None

    if is_open_anon:
        return None, None, None, safe_user

    if allow_superuser and is_unrestricted_superuser(user, safe_user):
        return None, None, user, safe_user

    role = str(safe_user.get("role") or "").upper()
    if role not in set(allowed_roles):
        return (
            403,
            {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
            user,
            safe_user,
        )
    return None, None, user, safe_user


def actor_can_access_slot(
    user: Any,
    safe_user: Optional[Dict[str, Any]],
    slot: str,
    *,
    is_open_anon: bool = False,
) -> bool:
    """Enforce v43 per-dataset matrix + monolith per-slot upload_* permissions."""
    if is_open_anon:
        return True
    if is_unrestricted_superuser(user, safe_user):
        return True
    ds_id = get_dataset_id_for_slot(slot)
    if ds_id:
        return can_actor_edit_dataset(user, safe_user, ds_id, is_open_mode=is_open_anon)
    # Non-Data-Hub & legacy slots (deviation_log, inv_esc_log, exchange, manpower_req, manpower_mf1..machining)
    role = str((safe_user or {}).get("role") or "").upper()
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True
    if role == "PRODUCTION_COORDINATOR":
        assigned_mfs = (safe_user or {}).get("assigned_mfs") or (safe_user or {}).get("assigned_mf") or "ALL"
        mf_list = normalize_mf_scope_list(assigned_mfs)
        if "ALL" not in mf_list:
            for unit_lbl, mp_slot in MANPOWER_UNIT_TO_SLOT.items():
                if slot == mp_slot and mf_matches(mf_list, unit_lbl):
                    return True
        if user is not None:
            spec = SLOT_MAP.get(slot)
            if spec and user.has_perm(f"executive_mis.{spec.perm_codename}"):
                return True
        return False
    if role == "EXECUTIVE_VIEWER" and user is not None:
        if user.has_perm("executive_mis.upload_all_mis_files"):
            return True
        spec = SLOT_MAP.get(slot)
        if spec and user.has_perm(f"executive_mis.{spec.perm_codename}"):
            return True
    return False


def check_legacy_input_files_access(
    request: HttpRequest,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]], bool]:
    """Allow roles with upload privileges (plus monolith functional uploaders holding any upload_* perm).
    Block OPERATION_HEAD, SHIFT_SUPERVISOR, TEAM_LEADER, and plain viewers.
    """
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None, False
    if is_open_anon or is_unrestricted_superuser(user, safe_user):
        return None, None, user, safe_user, is_open_anon

    role = str(safe_user.get("role") or "").upper()
    if role in (
        "DATA_ADMIN",
        "PLANT_HEAD",
        "PRODUCTION_PLANNER",
        "PRODUCTION_COORDINATOR",
        "MF_MANAGER",
        "HR_TEAM",
        "PROCUREMENT_TEAM",
    ):
        return None, None, user, safe_user, False
    if role == "EXECUTIVE_VIEWER" and user is not None:
        for code in ALL_UPLOAD_PERM_CODENAMES:
            if user.has_perm(f"executive_mis.{code}"):
                return None, None, user, safe_user, False
    return (
        403,
        {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
        user,
        safe_user,
        False,
    )


def check_upload_slots_access(
    request: HttpRequest,
    matched_items: Iterable[Tuple[str, str]],
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Check per-slot upload permission for every (slot, filename) pair before mutating anything."""
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user

    denied_files: List[Dict[str, str]] = []
    for slot, fname in matched_items:
        if not actor_can_access_slot(user, safe_user, slot, is_open_anon=False):
            spec = SLOT_MAP.get(slot)
            denied_files.append({
                "file": fname,
                "slot": slot,
                "required_permission": f"executive_mis.{spec.perm_codename}" if spec else "",
            })

    if denied_files:
        return (
            403,
            {
                "ok": False,
                "error": f"Access denied: missing upload permission for {len(denied_files)} file(s).",
                "denied_files": denied_files,
            },
            user,
            safe_user,
        )
    return None, None, user, safe_user


def check_action_permission(
    request: HttpRequest,
    perm_codename: str,
    allowed_roles: Optional[Sequence[str]] = None,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Enforce RBAC PDF §4 Action Matrix strictly for plant roles; allow monolith perm fallback for EXECUTIVE_VIEWER."""
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user
    if is_unrestricted_superuser(user, safe_user):
        return None, None, user, safe_user

    role = str(safe_user.get("role") or "").upper()
    if allowed_roles and role in set(allowed_roles):
        return None, None, user, safe_user
    if role == "EXECUTIVE_VIEWER" and user is not None and user.has_perm(f"executive_mis.{perm_codename}"):
        return None, None, user, safe_user

    return (
        403,
        {
            "ok": False,
            "error": f"Access denied for role {safe_user.get('role_label', role)}.",
        },
        user,
        safe_user,
    )


def check_period_create_access(
    request: HttpRequest,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """RBAC PDF A1: allow DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER (plus monolith uploaders)."""
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user
    if is_unrestricted_superuser(user, safe_user):
        return None, None, user, safe_user

    role = str(safe_user.get("role") or "").upper()
    if role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"):
        return None, None, user, safe_user
    if role == "EXECUTIVE_VIEWER" and user is not None:
        if user.has_perm("executive_mis.manage_mis_periods"):
            return None, None, user, safe_user
        for code in ALL_UPLOAD_PERM_CODENAMES:
            if user.has_perm(f"executive_mis.{code}"):
                return None, None, user, safe_user

    return (
        403,
        {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
        user,
        safe_user,
    )


def get_user_permissions_summary(request: HttpRequest) -> Dict[str, Any]:
    user, safe_user, _, is_open_anon = get_request_actor(request)
    authenticated = user is not None
    is_super = is_unrestricted_superuser(user, safe_user)
    role = str((safe_user or {}).get("role") or "").upper()

    if is_open_anon or is_super:
        upload_slots = {s.slot: True for s in FILE_SLOTS}
        action_perms = {code: True for code, _ in ACTION_PERMISSIONS}
        all_perms = sorted(
            [f"executive_mis.{s.perm_codename}" for s in FILE_SLOTS]
            + [f"executive_mis.{code}" for code, _ in ACTION_PERMISSIONS]
        )
    elif user is not None:
        upload_slots = {
            s.slot: actor_can_access_slot(user, safe_user, s.slot, is_open_anon=False)
            for s in FILE_SLOTS
        }
        action_perms = {
            code: bool(user.has_perm(f"executive_mis.{code}"))
            for code, _ in ACTION_PERMISSIONS
        }
        all_perms = sorted(
            p for p in user.get_all_permissions() if p.startswith("executive_mis.")
        )
    else:
        upload_slots = {s.slot: False for s in FILE_SLOTS}
        action_perms = {code: False for code, _ in ACTION_PERMISSIONS}
        all_perms = []

    can_bulk = can_actor_bulk_upload(user, safe_user, is_open_mode=is_open_anon)
    can_periods = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER")
        or (role == "EXECUTIVE_VIEWER" and (action_perms.get("manage_mis_periods") or any(upload_slots.values())))
    )
    can_4m = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER")
        or (role == "EXECUTIVE_VIEWER" and action_perms.get("manage_4m_deviations"))
    )
    can_del_4m = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER")
        or (role == "EXECUTIVE_VIEWER" and action_perms.get("manage_4m_deviations"))
    )
    can_wf = bool(is_open_anon or is_super or role in ("DATA_ADMIN", "PLANT_HEAD"))
    can_callouts = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD")
        or (role == "EXECUTIVE_VIEWER" and action_perms.get("manage_callouts"))
    )
    can_mp = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "HR_TEAM")
        or (role == "EXECUTIVE_VIEWER" and action_perms.get("manage_manpower_actions"))
    )
    can_crm = bool(
        is_open_anon
        or is_super
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER")
        or (role == "EXECUTIVE_VIEWER" and action_perms.get("run_crm_rollover"))
    )
    can_users = bool(is_open_anon or is_super or role == "DATA_ADMIN")
    can_exec_export = bool(is_open_anon or is_super or role in ("DATA_ADMIN", "PLANT_HEAD"))
    can_bio_upload = bool(is_open_anon or is_super or role in BIOMETRIC_UPLOAD_ROLES)
    can_inv_esc = bool(is_open_anon or is_super or role in INV_ESC_ROLES)
    can_save_prices = bool(is_open_anon or is_super or role in PRICES_SAVE_ROLES)

    tabs_map = {
        tid: get_tab_access_for_actor(user, safe_user, tid, is_open_anon=is_open_anon)
        for tid in TAB_ACCESS_MATRIX["DATA_ADMIN"].keys()
    }

    return {
        "ok": True,
        "authenticated": authenticated,
        "auth_enforced": is_auth_enforced(),
        "open_mode": is_open_anon,
        "is_superuser": bool(user is not None and getattr(user, "is_superuser", False)),
        "username": user.get_username() if user is not None else (safe_user.get("username") if safe_user else ""),
        "plant_user": safe_user,
        "groups": list(user.groups.values_list("name", flat=True)) if user is not None else [],
        "permissions": all_perms,
        "tabs": tabs_map,
        "upload_slots": upload_slots,
        "actions": action_perms,
        "can_bulk_upload": can_bulk,
        "can_manage_periods": can_periods,
        "can_manage_4m": can_4m,
        "can_delete_4m": can_del_4m,
        "can_manage_workflow": can_wf,
        "can_manage_callouts": can_callouts,
        "can_manage_manpower_actions": can_mp,
        "can_run_crm_rollover": can_crm,
        "can_manage_users": can_users,
        "can_export_exec": can_exec_export,
        "can_biometric_upload": can_bio_upload,
        "can_manage_inv_esc": can_inv_esc,
        "can_save_prices": can_save_prices,
    }
