"""Permission checks, open-mode vs enforced-mode gating, and permission summaries."""
from __future__ import annotations

from typing import Any, Dict, Iterable, List, Optional, Sequence, Tuple

from django.conf import settings
from django.http import HttpRequest

from .auth_service import resolve_request_auth
from .constants import (
    ACTION_PERMISSIONS,
    ALL_UPLOAD_PERM_CODENAMES,
    EXECUTIVE_VIEWER_ROLE,
    FILE_SLOTS,
    SLOT_MAP,
)
from .data_hub import (
    can_actor_bulk_upload,
    can_actor_edit_dataset,
    can_actor_view_dataset,
    get_dataset_id_for_slot,
)

# Centralized RBAC tab matrix aligned with Frontend/src/lib/dailyMdRbac.ts
TAB_ACCESS_MATRIX: Dict[str, Dict[str, str]] = {
    "daily-exec": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "R", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "exec-matrix": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "parts": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "W", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "deviations": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "W", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "rmpm": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "crm": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "manpower": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "R", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "missing-price": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "N", "PRODUCTION_PLANNER": "N",
        "PRODUCTION_COORDINATOR": "N", "MF_MANAGER": "N", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "N",
    },
    "daily-report": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "W", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "shift-report": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "R", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "R",
    },
    "tl-entry": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "N", "PRODUCTION_PLANNER": "R",
        "PRODUCTION_COORDINATOR": "W", "MF_MANAGER": "W", "SHIFT_SUPERVISOR": "W", "TEAM_LEADER": "W",
        EXECUTIVE_VIEWER_ROLE: "N",
    },
    "workflow": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "R", "PRODUCTION_PLANNER": "N",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "R", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "N",
    },
    "users": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "N", "OPERATION_HEAD": "N", "PRODUCTION_PLANNER": "N",
        "PRODUCTION_COORDINATOR": "N", "MF_MANAGER": "N", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "N",
    },
    "data-hub": {
        "DATA_ADMIN": "W", "PLANT_HEAD": "W", "OPERATION_HEAD": "N", "PRODUCTION_PLANNER": "W",
        "PRODUCTION_COORDINATOR": "R", "MF_MANAGER": "R", "SHIFT_SUPERVISOR": "N", "TEAM_LEADER": "N",
        EXECUTIVE_VIEWER_ROLE: "N",
    },
}

OPEN_MODE_ACTOR: Dict[str, Any] = {
    "user_id": "USR_OPEN",
    "username": "open_admin",
    "full_name": "Standalone Open Mode",
    "role": "DATA_ADMIN",
    "role_label": "Data Admin",
    "assigned_mf": "ALL",
    "assigned_shift": "ALL",
    "is_active": 1,
    "created_at": "",
    "updated_at": "",
}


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


def get_tab_access_for_actor(
    user: Any,
    safe_user: Optional[Dict[str, Any]],
    tab_key: str,
    *,
    is_open_anon: bool = False,
) -> str:
    if is_open_anon or is_unrestricted_superuser(user, safe_user):
        return "W"
    role = str((safe_user or {}).get("role") or EXECUTIVE_VIEWER_ROLE).upper()
    if role == EXECUTIVE_VIEWER_ROLE and tab_key == "data-hub" and user is not None:
        if user.has_perm("executive_mis.upload_all_mis_files") or any(
            user.has_perm(f"executive_mis.{code}") for code in ALL_UPLOAD_PERM_CODENAMES
        ):
            return "W"
    return TAB_ACCESS_MATRIX.get(tab_key, {}).get(role, "N")


def check_tab_access(
    request: HttpRequest,
    tab_key: str,
    *,
    min_level: str = "R",
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]], bool]:
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None, False
    level = get_tab_access_for_actor(user, safe_user, tab_key, is_open_anon=is_open_anon)
    if level == "N" or (min_level == "W" and level != "W"):
        return (
            403,
            {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', safe_user.get('role', ''))}."},
            user,
            safe_user,
            is_open_anon,
        )
    return None, None, user, safe_user, is_open_anon


def actor_can_access_slot(
    user: Any,
    safe_user: Optional[Dict[str, Any]],
    slot: str,
    *,
    is_open_anon: bool = False,
) -> bool:
    """Enforce RBAC PDF §5 per-dataset matrix + monolith per-slot upload_* permissions."""
    if is_open_anon:
        return True
    if is_unrestricted_superuser(user, safe_user):
        return True
    ds_id = get_dataset_id_for_slot(slot)
    if ds_id:
        return can_actor_edit_dataset(user, safe_user, ds_id, is_open_mode=is_open_anon)
    # Non-Data-Hub slots such as deviation_log
    role = str((safe_user or {}).get("role") or "").upper()
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True
    if role == "EXECUTIVE_VIEWER" and user is not None:
        if user.has_perm("executive_mis.upload_all_mis_files"):
            return True
        spec = SLOT_MAP.get(slot)
        if spec and user.has_perm(f"executive_mis.{spec.perm_codename}"):
            return True
    return False


def actor_can_view_slot(
    user: Any,
    safe_user: Optional[Dict[str, Any]],
    slot: str,
    *,
    is_open_anon: bool = False,
) -> bool:
    if is_open_anon or is_unrestricted_superuser(user, safe_user):
        return True
    ds_id = get_dataset_id_for_slot(slot)
    if ds_id:
        return can_actor_view_dataset(user, safe_user, ds_id, is_open_mode=is_open_anon)
    return actor_can_access_slot(user, safe_user, slot, is_open_anon=is_open_anon)


def check_legacy_input_files_access(
    request: HttpRequest,
    *,
    write: bool = True,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]], bool]:
    """Enforce Data Hub / legacy input_files access:
    - read (write=False): DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER, PRODUCTION_COORDINATOR, MF_MANAGER (read-only)
    - write (write=True): DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER, PRODUCTION_COORDINATOR
    Block OPERATION_HEAD, SHIFT_SUPERVISOR, TEAM_LEADER, and plain viewers.
    """
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None, False
    if is_open_anon or is_unrestricted_superuser(user, safe_user):
        return None, None, user, safe_user, is_open_anon

    role = str(safe_user.get("role") or "").upper()
    allowed = ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER", "PRODUCTION_COORDINATOR")
    if not write:
        allowed = allowed + ("MF_MANAGER",)
    if role in allowed:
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
        or role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER")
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
    tabs = {
        tab_key: get_tab_access_for_actor(user, safe_user, tab_key, is_open_anon=is_open_anon)
        for tab_key in TAB_ACCESS_MATRIX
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
        "tabs": tabs,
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
    }
