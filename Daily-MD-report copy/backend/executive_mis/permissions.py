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
    SLOT_TO_MANPOWER_UNIT,
    mf_matches,
)

PLANNER_UPLOAD_SLOTS = frozenset({
    "master",
    "calendar",
    "crm",
    "demand",
    "price",
    "exchange",
    "rmpm",
    "prod_plan",
})
LEGACY_UPLOAD_ALLOWED_ROLES = frozenset({
    "DATA_ADMIN",
    "PLANT_HEAD",
    "PRODUCTION_PLANNER",
    "PRODUCTION_COORDINATOR",
})
LEGACY_UPLOAD_DENIED_ROLES = frozenset({
    "OPERATION_HEAD",
    "MF_MANAGER",
    "SHIFT_SUPERVISOR",
    "TEAM_LEADER",
})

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

    if allow_superuser and user is not None and getattr(user, "is_superuser", False):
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


def _user_can_upload_slot(user: Any, slot: str, safe_user: Optional[Dict[str, Any]] = None) -> bool:
    if user is None:
        return False
    if getattr(user, "is_superuser", False):
        return True
    role = str((safe_user or {}).get("role") or "").upper()
    if role in LEGACY_UPLOAD_DENIED_ROLES:
        return False
    if role in ("DATA_ADMIN", "PLANT_HEAD"):
        return True
    if role == "PRODUCTION_PLANNER":
        return slot in PLANNER_UPLOAD_SLOTS
    if role == "PRODUCTION_COORDINATOR":
        unit = SLOT_TO_MANPOWER_UNIT.get(slot)
        assigned_mf = str((safe_user or {}).get("assigned_mf") or "").strip()
        if unit and assigned_mf and assigned_mf.upper() != "ALL" and mf_matches(assigned_mf, unit):
            return True
    if user.has_perm("executive_mis.upload_all_mis_files"):
        return True
    spec = SLOT_MAP.get(slot)
    if not spec:
        return False
    return bool(user.has_perm(f"executive_mis.{spec.perm_codename}"))


def check_legacy_file_route_access(
    request: HttpRequest,
    *,
    slot: Optional[str] = None,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Enforce Section 5 Note for /api/input_files, /api/upload_input_files, and /api/download_input_file.

    Allows DATA_ADMIN, PRODUCTION_PLANNER, PRODUCTION_COORDINATOR, and PLANT_HEAD
    (plus custom functional upload groups under EXECUTIVE_VIEWER), subject to per-slot
    and per-MF checks when `slot` is specified.
    """
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user
    if user is not None and getattr(user, "is_superuser", False):
        return None, None, user, safe_user

    role = str(safe_user.get("role") or "").upper()
    if role in LEGACY_UPLOAD_DENIED_ROLES:
        return (
            403,
            {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
            user,
            safe_user,
        )

    if role not in LEGACY_UPLOAD_ALLOWED_ROLES:
        # Allow custom functional uploader groups (e.g. MIS_SAP_Inventory_Uploader)
        has_any_upload = any(_user_can_upload_slot(user, s.slot, safe_user) for s in FILE_SLOTS)
        if not has_any_upload:
            return (
                403,
                {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
                user,
                safe_user,
            )

    if slot is not None and not _user_can_upload_slot(user, slot, safe_user):
        return (
            403,
            {"ok": False, "error": f"Access denied for dataset slot '{slot}'."},
            user,
            safe_user,
        )

    return None, None, user, safe_user


def check_upload_slots_access(
    request: HttpRequest,
    matched_items: Iterable[Tuple[str, str]],
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Check per-slot upload permission for every (slot, filename) pair before mutating anything."""
    err_status, err_payload, user, safe_user = check_legacy_file_route_access(request)
    if err_status is not None or safe_user is None or user is None:
        return err_status, err_payload, user, safe_user

    denied_files: List[Dict[str, str]] = []
    for slot, fname in matched_items:
        if not _user_can_upload_slot(user, slot, safe_user):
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
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user
    if user is not None and getattr(user, "is_superuser", False):
        return None, None, user, safe_user
    if user is not None and user.has_perm(f"executive_mis.{perm_codename}"):
        return None, None, user, safe_user
    if allowed_roles and str(safe_user.get("role") or "").upper() in set(allowed_roles):
        return None, None, user, safe_user
    return (
        403,
        {
            "ok": False,
            "error": f"Access denied: missing permission executive_mis.{perm_codename}.",
        },
        user,
        safe_user,
    )


def check_period_create_access(
    request: HttpRequest,
) -> Tuple[Optional[int], Optional[Dict[str, Any]], Optional[Any], Optional[Dict[str, Any]]]:
    """Action A1: Allow DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER (or custom monolith perm outside denied roles)."""
    user, safe_user, _, is_open_anon = get_request_actor(request)
    if safe_user is None:
        return 401, {"ok": False, "error": "Authentication required. Please sign in."}, None, None
    if is_open_anon:
        return None, None, None, safe_user
    if user is not None and getattr(user, "is_superuser", False):
        return None, None, user, safe_user

    role = str(safe_user.get("role") or "").upper()
    if role in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"):
        return None, None, user, safe_user
    if role in ("OPERATION_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER"):
        return (
            403,
            {"ok": False, "error": f"Access denied for role {safe_user.get('role_label', role)}."},
            user,
            safe_user,
        )
    if user is not None:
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
    is_super = bool(user is not None and getattr(user, "is_superuser", False))

    if is_open_anon or is_super:
        upload_slots = {s.slot: True for s in FILE_SLOTS}
        action_perms = {code: True for code, _ in ACTION_PERMISSIONS}
        all_perms = sorted(
            [f"executive_mis.{s.perm_codename}" for s in FILE_SLOTS]
            + [f"executive_mis.{code}" for code, _ in ACTION_PERMISSIONS]
        )
    elif user is not None:
        upload_slots = {s.slot: _user_can_upload_slot(user, s.slot, safe_user) for s in FILE_SLOTS}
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

    role_up = str((safe_user or {}).get("role") or "").upper()
    can_manage_periods = bool(
        is_open_anon
        or is_super
        or role_up in ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER")
        or (
            role_up not in ("OPERATION_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR", "TEAM_LEADER")
            and (action_perms.get("manage_mis_periods") or any(upload_slots.values()))
        )
    )

    return {
        "ok": True,
        "authenticated": authenticated,
        "auth_enforced": is_auth_enforced(),
        "open_mode": is_open_anon,
        "is_superuser": is_super,
        "username": user.get_username() if user is not None else (safe_user.get("username") if safe_user else ""),
        "plant_user": safe_user,
        "groups": list(user.groups.values_list("name", flat=True)) if user is not None else [],
        "permissions": all_perms,
        "upload_slots": upload_slots,
        "actions": action_perms,
        "can_bulk_upload": bool(is_open_anon or is_super or role_up in ("DATA_ADMIN", "PLANT_HEAD") or action_perms.get("upload_all_mis_files")),
        "can_manage_periods": can_manage_periods,
        "can_manage_4m": bool(is_open_anon or is_super or action_perms.get("manage_4m_deviations")),
        "can_manage_callouts": bool(is_open_anon or is_super or action_perms.get("manage_callouts")),
        "can_manage_manpower_actions": bool(
            is_open_anon or is_super or action_perms.get("manage_manpower_actions")
        ),
        "can_run_crm_rollover": bool(is_open_anon or is_super or action_perms.get("run_crm_rollover")),
    }
