"""Dual authentication (Bearer MisAuthToken + Django session), RBAC role sync, and user directory."""
from __future__ import annotations

import hashlib
import hmac
import re
import secrets
from datetime import timedelta
from typing import Any, Dict, List, Optional, Tuple

import jwt

from django.conf import settings
from django.contrib.auth import authenticate, get_user_model
from django.contrib.auth import login as django_login
from django.contrib.auth import logout as django_logout
from django.contrib.auth.models import Group, Permission
from django.contrib.contenttypes.models import ContentType
from django.db import transaction
from django.http import HttpRequest
from django.utils import timezone

from .constants import (
    ALL_MIS_PERM_CODENAMES,
    ALLOWED_ROLES,
    EXECUTIVE_VIEWER_ROLE,
    ROLE_LABELS,
    normalize_mf_scope,
    normalize_shift_scope,
    role_requires_login_shift,
)
from .models import InputFileUpload, MisAuthToken, MisUserScope

USERNAME_RE = re.compile(r"^[a-z0-9._-]{3,32}$")
TOKEN_TTL_HOURS = 12

# Role -> primary Django group name (with default MIS_ prefix)
ROLE_TO_GROUP_SUFFIX: Dict[str, str] = {
    "DATA_ADMIN": "Data_Admin",
    "OPERATION_HEAD": "Operation_Head",
    "PLANT_HEAD": "Plant_Head",
    "PRODUCTION_PLANNER": "Production_Planner",
    "PRODUCTION_COORDINATOR": "Production_Coordinator",
    "MF_MANAGER": "MF_Manager",
    "SHIFT_SUPERVISOR": "Shift_Supervisor",
    "TEAM_LEADER": "Team_Leader",
    "EXECUTIVE_VIEWER": "Executive_Viewer",
}

# Group definitions shared with setup_mis_roles management command
GROUP_PERMISSION_SPECS: Dict[str, Tuple[str, ...]] = {
    # Legacy / functional groups
    "Admin": tuple(sorted(ALL_MIS_PERM_CODENAMES)),
    "Executive_Viewer": ("view_mis_dashboard",),
    "PPC_Planner": (
        "view_mis_dashboard",
        "upload_calendar",
        "upload_crm",
        "upload_demand",
        "upload_prod_plan",
        "manage_mis_periods",
        "run_crm_rollover",
    ),
    "SAP_Inventory_Uploader": (
        "view_mis_dashboard",
        "upload_mb51",
        "upload_mb52",
        "upload_master",
        "run_crm_rollover",
    ),
    "SCM_RMPM_Uploader": (
        "view_mis_dashboard",
        "upload_rmpm",
    ),
    "Finance_Uploader": (
        "view_mis_dashboard",
        "upload_price",
        "upload_exchange",
    ),
    "HR_Manpower_Admin": (
        "view_mis_dashboard",
        "upload_manpower_req",
        "upload_manpower_mf1",
        "upload_manpower_mf2",
        "upload_manpower_mf3",
        "upload_manpower_machining",
        "manage_manpower_actions",
    ),
    "MF1_Supervisor": (
        "view_mis_dashboard",
        "upload_manpower_mf1",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    "MF2_Supervisor": (
        "view_mis_dashboard",
        "upload_manpower_mf2",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    "MF3_Supervisor": (
        "view_mis_dashboard",
        "upload_manpower_mf3",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    "Machining_Supervisor": (
        "view_mis_dashboard",
        "upload_manpower_machining",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    # Plant-role groups
    "Data_Admin": tuple(sorted(ALL_MIS_PERM_CODENAMES)),
    "Operation_Head": (
        "view_mis_dashboard",
    ),
    "Plant_Head": tuple(sorted(ALL_MIS_PERM_CODENAMES)),
    "Production_Planner": (
        "upload_master",
        "upload_calendar",
        "upload_crm",
        "upload_demand",
        "upload_price",
        "upload_exchange",
        "upload_rmpm",
        "upload_prod_plan",
        "manage_mis_periods",
        "run_crm_rollover",
        "view_mis_dashboard",
    ),
    "Production_Coordinator": (
        "view_mis_dashboard",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    "MF_Manager": (
        "view_mis_dashboard",
        "manage_4m_deviations",
        "manage_manpower_actions",
    ),
    "Shift_Supervisor": (
        "view_mis_dashboard",
        "manage_4m_deviations",
    ),
    "Team_Leader": (
        "view_mis_dashboard",
        "manage_4m_deviations",
    ),
}


def sha256_hex(raw: str) -> str:
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def is_password_required_mode() -> bool:
    if bool(getattr(settings, "MIS_ENFORCE_AUTH", False)):
        return True
    if bool(getattr(settings, "MIS_PASSWORD_REQUIRED_AUTH", False)):
        return True
    if str(getattr(settings, "ADMIN_PASSCODE", "") or "").strip():
        return True
    return False


def ensure_mis_roles_and_permissions(prefix: str = "MIS_") -> Dict[str, Group]:
    """Idempotently ensure all executive_mis permissions and MIS_* groups exist.

    NEVER removes non-MIS permissions on existing monolith groups.
    """
    ct = ContentType.objects.get_for_model(InputFileUpload)
    perm_map: Dict[str, Permission] = {}
    for codename, name in InputFileUpload._meta.permissions:
        perm, _ = Permission.objects.get_or_create(
            content_type=ct,
            codename=codename,
            defaults={"name": name},
        )
        if perm.name != name:
            perm.name = name
            perm.save(update_fields=["name"])
        perm_map[codename] = perm

    all_mis_perm_ids = {p.pk for p in perm_map.values()}
    groups_out: Dict[str, Group] = {}
    for suffix, desired_codes in GROUP_PERMISSION_SPECS.items():
        g_name = f"{prefix}{suffix}"
        group, _ = Group.objects.get_or_create(name=g_name)
        desired_ids = {perm_map[c].pk for c in desired_codes if c in perm_map}
        existing_mis_ids = set(
            group.permissions.filter(pk__in=all_mis_perm_ids).values_list("pk", flat=True)
        )
        to_add = desired_ids - existing_mis_ids
        to_remove = existing_mis_ids - desired_ids
        if to_add:
            group.permissions.add(*to_add)
        if to_remove:
            group.permissions.remove(*to_remove)
        groups_out[g_name] = group
    return groups_out


def _sync_user_role_group(user: Any, role: str) -> None:
    """Attach the matching MIS_<Role> group while keeping any non-MIS monolith groups intact."""
    suffix = ROLE_TO_GROUP_SUFFIX.get(role)
    if not suffix:
        return
    try:
        groups = ensure_mis_roles_and_permissions()
        target_group = groups.get(f"MIS_{suffix}")
        if target_group is None:
            return
        # Remove other MIS plant-role groups only, preserving custom/legacy/monolith groups
        role_group_names = {f"MIS_{s}" for s in ROLE_TO_GROUP_SUFFIX.values()}
        other_role_groups = list(
            user.groups.filter(name__in=role_group_names).exclude(pk=target_group.pk)
        )
        if other_role_groups:
            user.groups.remove(*other_role_groups)
        user.groups.add(target_group)
    except Exception:
        # Never crash auth flows if content types aren't ready during early migration
        pass


def get_or_infer_user_scope(user: Any) -> MisUserScope:
    """Return existing MisUserScope or infer a safe scope from Django groups / flags.

    Unmapped monolith users ALWAYS fall back to EXECUTIVE_VIEWER (never elevated).
    """
    existing = MisUserScope.objects.filter(user=user).first()
    if existing is not None:
        return existing

    full_name = (user.get_full_name() or "").strip() or user.get_username()
    if getattr(user, "is_superuser", False):
        return MisUserScope(
            user=user,
            full_name=full_name,
            role="DATA_ADMIN",
            assigned_mf="ALL",
            assigned_shift="ALL",
        )

    group_names = list(user.groups.values_list("name", flat=True))
    low_names = [g.lower() for g in group_names]

    def has_suffix(sfx: str) -> bool:
        s_low = sfx.lower()
        return any(g == s_low or g.endswith(f"_{s_low}") for g in low_names)

    if has_suffix("admin") or has_suffix("data_admin"):
        role, mf = "DATA_ADMIN", "ALL"
    elif has_suffix("operation_head"):
        role, mf = "OPERATION_HEAD", "ALL"
    elif has_suffix("plant_head"):
        role, mf = "PLANT_HEAD", "ALL"
    elif has_suffix("production_planner") or has_suffix("ppc_planner"):
        role, mf = "PRODUCTION_PLANNER", "ALL"
    elif has_suffix("mf_manager"):
        role, mf = "MF_MANAGER", "ALL"
    elif has_suffix("production_coordinator"):
        role, mf = "PRODUCTION_COORDINATOR", "ALL"
    elif has_suffix("shift_supervisor"):
        role, mf = "SHIFT_SUPERVISOR", "ALL"
    elif has_suffix("team_leader"):
        role, mf = "TEAM_LEADER", "ALL"
    elif has_suffix("mf1_supervisor"):
        role, mf = "PRODUCTION_COORDINATOR", "MF1"
    elif has_suffix("mf2_supervisor"):
        role, mf = "PRODUCTION_COORDINATOR", "MF2"
    elif has_suffix("mf3_supervisor"):
        role, mf = "PRODUCTION_COORDINATOR", "MF3"
    elif has_suffix("machining_supervisor"):
        role, mf = "PRODUCTION_COORDINATOR", "Machining"
    else:
        role, mf = EXECUTIVE_VIEWER_ROLE, "ALL"

    return MisUserScope(
        user=user,
        full_name=full_name,
        role=role,
        assigned_mf=mf,
        assigned_shift="ALL",
    )


def extract_bearer_token(request: HttpRequest) -> str:
    hdr = str(request.headers.get("Authorization") or request.META.get("HTTP_AUTHORIZATION") or "").strip()
    if hdr.lower().startswith("bearer "):
        return hdr[7:].strip()
    q_tok = str(request.GET.get("token") or "").strip()
    return q_tok


COCKPIT_ROLE_TO_MIS: Dict[str, str] = {
    "superadmin": "DATA_ADMIN",
    "admin": "DATA_ADMIN",
    "coordinator": "DATA_ADMIN",
    "data_admin": "DATA_ADMIN",
    "plant_head": "PLANT_HEAD",
    "operation_head": "OPERATION_HEAD",
    "demand_planner": "PRODUCTION_PLANNER",
    "production_planner": "PRODUCTION_PLANNER",
    "production_coordinator": "PRODUCTION_COORDINATOR",
    "mf_manager": "MF_MANAGER",
    "shift_supervisor": "SHIFT_SUPERVISOR",
    "team_leader": "TEAM_LEADER",
    "operator": "OPERATION_HEAD",
    "executive_viewer": EXECUTIVE_VIEWER_ROLE,
}

MIS_GLOBAL_SCOPE_ROLES = frozenset({
    "DATA_ADMIN",
    "PLANT_HEAD",
    "OPERATION_HEAD",
    "PRODUCTION_PLANNER",
    "SHIFT_SUPERVISOR",
    EXECUTIVE_VIEWER_ROLE,
})


def _resolve_cockpit_jwt(raw_token: str) -> Optional[Tuple[Any, Dict[str, Any], str]]:
    """Verify an HS256 Cockpit access JWT and resolve its local User + MisUserScope."""
    signing_key = (
        getattr(settings, "COCKPIT_JWT_SECRET", None)
        or getattr(settings, "SECRET_KEY", None)
    )
    if not signing_key:
        return None
    try:
        payload = jwt.decode(
            raw_token,
            signing_key,
            algorithms=["HS256"],
            options={"require": ["exp"]},
        )
    except Exception:
        return None

    token_type = str(payload.get("token_type") or "").strip().lower()
    if token_type and token_type != "access":
        return None

    username = str(payload.get("username") or payload.get("sub") or "").strip()
    user_id_claim = payload.get("user_id")
    if not username:
        if user_id_claim is None:
            return None
        username = f"cockpit_user_{user_id_claim}"

    email = str(payload.get("email") or "").strip()
    full_name = str(payload.get("full_name") or "").strip() or username

    is_super = bool(
        payload.get("is_superadmin")
        or payload.get("is_superuser")
        or str(payload.get("role_category") or "").strip().lower() == "superadmin"
    )
    raw_dm_role = str(payload.get("daily_md_role") or "").strip().lower()

    if not is_super and (not raw_dm_role or raw_dm_role == "none"):
        return None

    mis_role = "DATA_ADMIN" if is_super else COCKPIT_ROLE_TO_MIS.get(raw_dm_role)
    if not mis_role:
        return None

    raw_mf = str(payload.get("daily_md_mf") or payload.get("mini_factory") or "ALL").strip()
    if is_super or mis_role in MIS_GLOBAL_SCOPE_ROLES or raw_mf.lower() == "central":
        mis_mf = "ALL"
    else:
        mis_mf = normalize_mf_scope(raw_mf)

    raw_shift = str(payload.get("daily_md_shift") or payload.get("shift") or "ALL").strip()
    mis_shift = normalize_shift_scope(raw_shift)

    User = get_user_model()
    user_obj = User.objects.filter(username=username).first()
    if user_obj is None:
        user_obj = User(username=username, email=email, is_active=True)
        user_obj.set_unusable_password()
        user_obj.is_superuser = is_super
        user_obj.is_staff = bool(is_super or payload.get("is_staff"))
        user_obj.save()
    else:
        dirty: List[str] = []
        if email and user_obj.email != email:
            user_obj.email = email
            dirty.append("email")
        if user_obj.is_superuser != is_super:
            user_obj.is_superuser = is_super
            dirty.append("is_superuser")
        if not user_obj.is_active:
            user_obj.is_active = True
            dirty.append("is_active")
        if dirty:
            user_obj.save(update_fields=dirty)

    scope, created = MisUserScope.objects.get_or_create(
        user=user_obj,
        defaults={
            "full_name": full_name[:80],
            "role": mis_role,
            "assigned_mf": mis_mf,
            "assigned_shift": mis_shift,
        },
    )
    if not created:
        scope_dirty: List[str] = []
        if scope.role != mis_role:
            scope.role = mis_role
            scope_dirty.append("role")
        if scope.assigned_mf != mis_mf:
            scope.assigned_mf = mis_mf
            scope_dirty.append("assigned_mf")
        if scope.assigned_shift != mis_shift:
            scope.assigned_shift = mis_shift
            scope_dirty.append("assigned_shift")
        if full_name and scope.full_name != full_name[:80]:
            scope.full_name = full_name[:80]
            scope_dirty.append("full_name")
        if scope_dirty:
            scope.save(update_fields=scope_dirty)

    _sync_user_role_group(user_obj, mis_role)
    for cache_attr in ("_perm_cache", "_group_perm_cache", "_user_perm_cache"):
        if hasattr(user_obj, cache_attr):
            delattr(user_obj, cache_attr)

    safe_user = scope.to_safe_user(session_shift=mis_shift)
    return user_obj, safe_user, raw_token


def resolve_request_auth(request: HttpRequest) -> Tuple[Optional[Any], Optional[Dict[str, Any]], str]:
    """Resolve user via (1) Bearer MisAuthToken, (2) Cockpit SSO HS256 JWT, or (3) Django session cookie."""
    raw_token = extract_bearer_token(request)
    if raw_token:
        tok_hash = sha256_hex(raw_token)
        tok = (
            MisAuthToken.objects.select_related("user")
            .filter(token_hash=tok_hash, expires_at__gt=timezone.now(), user__is_active=True)
            .first()
        )
        if tok is not None:
            scope = get_or_infer_user_scope(tok.user)
            safe_user = scope.to_safe_user(session_shift=tok.session_shift)
            return tok.user, safe_user, raw_token

        cockpit_auth = _resolve_cockpit_jwt(raw_token)
        if cockpit_auth is not None:
            return cockpit_auth

        # Invalid/expired Bearer token should not silently succeed if explicitly sent
        return None, None, ""

    req_user = getattr(request, "user", None)
    if req_user is not None and getattr(req_user, "is_authenticated", False) and getattr(req_user, "is_active", False):
        session_shift = "ALL"
        if hasattr(request, "session"):
            session_shift = str(request.session.get("mis_session_shift", "ALL") or "ALL")
        scope = get_or_infer_user_scope(req_user)
        safe_user = scope.to_safe_user(session_shift=session_shift)
        return req_user, safe_user, ""

    return None, None, ""


def create_auth_token(user: Any, session_shift: str = "ALL") -> str:
    now = timezone.now()
    MisAuthToken.objects.filter(expires_at__lte=now).delete()
    raw_token = secrets.token_hex(32)
    safe_shift = normalize_shift_scope(session_shift)
    MisAuthToken.objects.create(
        token_hash=sha256_hex(raw_token),
        user=user,
        session_shift=safe_shift,
        expires_at=now + timedelta(hours=TOKEN_TTL_HOURS),
    )
    return raw_token


def revoke_auth_token(raw_token: str) -> None:
    clean = str(raw_token or "").strip()
    if clean:
        MisAuthToken.objects.filter(token_hash=sha256_hex(clean)).delete()


def validate_role_scope(role: str, assigned_mf: str, assigned_shift: str = "ALL") -> Tuple[str, str, Optional[str]]:
    mf = normalize_mf_scope(assigned_mf)
    raw_sh = str(assigned_shift or "ALL").strip().upper()
    sh = normalize_shift_scope(raw_sh)
    if role in ("TEAM_LEADER", "SHIFT_SUPERVISOR"):
        if raw_sh not in ("", "ALL") and sh == "ALL":
            return mf, "ALL", f"{ROLE_LABELS.get(role, role)} shift must be A, B, C, or ALL."
        if role == "TEAM_LEADER" and mf == "ALL":
            return mf, sh, "Team Leader must be assigned to a specific Mini Factory (MF1, MF2, MF3, or Machining)."
        return (mf if role == "TEAM_LEADER" else "ALL"), sh, None
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER"):
        if mf == "ALL":
            return mf, "ALL", f"{ROLE_LABELS.get(role, role)} must be assigned to a specific Mini Factory (MF1, MF2, MF3, or Machining)."
        return mf, "ALL", None
    return "ALL", "ALL", None


def ensure_default_role_accounts() -> None:
    """Seed password-free test/plant role accounts when running in standalone open mode."""
    if is_password_required_mode():
        return

    User = get_user_model()
    ensure_mis_roles_and_permissions()

    mfs = [
        ("mf1", "MF1"),
        ("mf2", "MF2"),
        ("mf3", "MF3"),
        ("mc", "Machining"),
    ]
    accounts: List[Tuple[str, str, str, str]] = [
        ("data_admin", "Data Admin", "DATA_ADMIN", "ALL"),
        ("op_head", "Operation Head", "OPERATION_HEAD", "ALL"),
        ("plant_head", "Plant Head", "PLANT_HEAD", "ALL"),
        ("planner", "Production Planner", "PRODUCTION_PLANNER", "ALL"),
    ]
    for code, name in mfs:
        accounts.append((f"mfm_{code}", f"{name} Mini Factory Manager", "MF_MANAGER", name))
    for code, name in mfs:
        accounts.append((f"pc_{code}", f"{name} Production Coordinator", "PRODUCTION_COORDINATOR", name))
    accounts.append(("shift_supervisor", "Plant Shift Supervisor", "SHIFT_SUPERVISOR", "ALL"))
    for code, name in mfs:
        accounts.append((f"tl_{code}", f"{name} Team Leader", "TEAM_LEADER", name))

    with transaction.atomic():
        for uname, fname, role, mf in accounts:
            user = User.objects.filter(username=uname).first()
            if user is None:
                user = User(username=uname, is_active=True)
                user.set_unusable_password()
                user.save()
            scope, created = MisUserScope.objects.get_or_create(
                user=user,
                defaults={
                    "full_name": fname,
                    "role": role,
                    "assigned_mf": mf,
                    "assigned_shift": "ALL",
                },
            )
            if created:
                _sync_user_role_group(user, role)


def list_login_dropdown_users() -> List[Dict[str, Any]]:
    role_order = {
        "DATA_ADMIN": 1,
        "OPERATION_HEAD": 2,
        "PLANT_HEAD": 3,
        "PRODUCTION_PLANNER": 4,
        "MF_MANAGER": 5,
        "PRODUCTION_COORDINATOR": 6,
        "SHIFT_SUPERVISOR": 7,
        "TEAM_LEADER": 8,
    }
    scopes = list(
        MisUserScope.objects.select_related("user").filter(user__is_active=True)
    )
    scopes.sort(
        key=lambda sc: (
            role_order.get(sc.role, 99),
            sc.assigned_mf or "ALL",
            sc.user.get_username(),
        )
    )
    out = []
    for sc in scopes:
        out.append({
            "username": sc.user.get_username(),
            "full_name": sc.full_name or sc.user.get_full_name() or sc.user.get_username(),
            "role": sc.role,
            "role_label": ROLE_LABELS.get(sc.role, sc.role),
            "assigned_mf": sc.assigned_mf or "ALL",
            "assigned_shift": "ALL",
            "requires_shift": role_requires_login_shift(sc.role),
        })
    return out


def get_auth_status(request: HttpRequest) -> Dict[str, Any]:
    password_required = is_password_required_mode()
    if not password_required:
        ensure_default_role_accounts()

    User = get_user_model()
    user_count = User.objects.filter(is_active=True).count()
    has_users = user_count > 0
    has_env_admin = bool(str(getattr(settings, "ADMIN_PASSCODE", "") or "").strip())
    _, session_user, _ = resolve_request_auth(request)

    return {
        "ok": True,
        "initialized": has_users,
        "needs_setup": password_required and (not has_users) and (not has_env_admin),
        "has_env_admin": has_env_admin,
        "password_required": password_required,
        "user_count": user_count,
        "login_users": [] if password_required else list_login_dropdown_users(),
        "session_user": session_user,
    }


def _perform_django_login(request: HttpRequest, user: Any, session_shift: str) -> None:
    try:
        django_login(request, user, backend="django.contrib.auth.backends.ModelBackend")
        if hasattr(request, "session"):
            request.session["mis_session_shift"] = session_shift
    except Exception:
        pass


def bootstrap_first_run_admin(
    request: HttpRequest,
    *,
    username: str,
    full_name: str,
    password: str,
    seed_plant_roles: bool = False,
    directory_password: Optional[str] = None,
) -> Tuple[int, Dict[str, Any]]:
    User = get_user_model()
    if User.objects.filter(is_active=True).exists():
        return 409, {
            "ok": False,
            "error": "System is already initialized. Please sign in with your credentials.",
        }

    uname = str(username or "").strip().lower()
    fname = str(full_name or "").strip() or "Operation Head"
    pw = str(password or "")
    if not USERNAME_RE.match(uname):
        return 400, {
            "ok": False,
            "error": "Username must be 3-32 characters (letters, numbers, dot, underscore, hyphen).",
        }
    if len(pw) < 6:
        return 400, {"ok": False, "error": "Password must be at least 6 characters."}

    dir_pw = str(directory_password if directory_password is not None else pw)
    if seed_plant_roles and len(dir_pw) < 6:
        return 400, {"ok": False, "error": "Role directory password must be at least 6 characters."}

    groups = ensure_mis_roles_and_permissions()
    seeded_accounts: List[Dict[str, str]] = []

    with transaction.atomic():
        if User.objects.filter(is_active=True).exists():
            return 409, {"ok": False, "error": "System is already initialized. Please sign in."}

        admin_user = User.objects.create_superuser(
            username=uname,
            email=f"{uname}@plant.local",
            password=pw,
        )
        admin_scope = MisUserScope.objects.create(
            user=admin_user,
            full_name=fname,
            role="DATA_ADMIN",
            assigned_mf="ALL",
            assigned_shift="ALL",
        )
        for g_name in ("MIS_Admin", "MIS_Data_Admin"):
            if g_name in groups:
                admin_user.groups.add(groups[g_name])

        if seed_plant_roles:
            mfs = [("mf1", "MF1"), ("mf2", "MF2"), ("mf3", "MF3"), ("mc", "Machining")]
            to_seed: List[Tuple[str, str, str, str]] = [
                ("data_admin", "Data Admin", "DATA_ADMIN", "ALL"),
                ("op_head", "Operation Head", "OPERATION_HEAD", "ALL"),
                ("plant_head", "Plant Head", "PLANT_HEAD", "ALL"),
                ("planner", "Production Planner", "PRODUCTION_PLANNER", "ALL"),
                ("shift_supervisor", "Plant Shift Supervisor", "SHIFT_SUPERVISOR", "ALL"),
            ]
            for code, name in mfs:
                to_seed.append((f"tl_{code}", f"{name} Team Leader", "TEAM_LEADER", name))
                to_seed.append((f"pc_{code}", f"{name} Production Coordinator", "PRODUCTION_COORDINATOR", name))
                to_seed.append((f"mfm_{code}", f"{name} Mini Factory Manager", "MF_MANAGER", name))

            for s_uname, s_fname, s_role, s_mf in to_seed:
                if s_uname == uname or User.objects.filter(username=s_uname).exists():
                    continue
                u_obj = User.objects.create_user(
                    username=s_uname,
                    email=f"{s_uname}@plant.local",
                    password=dir_pw,
                    is_active=True,
                )
                MisUserScope.objects.create(
                    user=u_obj,
                    full_name=s_fname,
                    role=s_role,
                    assigned_mf=s_mf,
                    assigned_shift="ALL",
                )
                _sync_user_role_group(u_obj, s_role)
                seeded_accounts.append({
                    "username": s_uname,
                    "role": ROLE_LABELS.get(s_role, s_role),
                    "mf": s_mf,
                    "shift": "ALL",
                })

    _perform_django_login(request, admin_user, "ALL")
    token = create_auth_token(admin_user, "ALL")
    return 200, {
        "ok": True,
        "user": admin_scope.to_safe_user("ALL"),
        "token": token,
        "seeded_accounts": seeded_accounts,
    }


def login_with_credentials(
    request: HttpRequest,
    *,
    username_raw: str,
    password_raw: str,
    shift_raw: Optional[str] = None,
) -> Tuple[int, Dict[str, Any]]:
    User = get_user_model()
    uname = str(username_raw or "").strip().lower()
    pw = str(password_raw or "")
    pw_required = is_password_required_mode()

    if not uname:
        return 401, {"ok": False, "error": "Please select a user."}
    if pw_required and not pw:
        return 401, {"ok": False, "error": "Username and password are required."}

    if not pw_required:
        ensure_default_role_accounts()

    # Optional ADMIN_PASSCODE superuser Operation Head override
    env_pass = str(getattr(settings, "ADMIN_PASSCODE", "") or "").strip()
    if env_pass and uname in ("admin", "ophead") and pw and hmac.compare_digest(pw, env_pass):
        groups = ensure_mis_roles_and_permissions()
        admin_user = User.objects.filter(username__iexact=uname).first()
        if admin_user is None:
            admin_user = User.objects.create_superuser(
                username=uname,
                email=f"{uname}@plant.local",
                password=env_pass,
            )
        else:
            if not admin_user.is_superuser or not admin_user.is_active:
                admin_user.is_superuser = True
                admin_user.is_staff = True
                admin_user.is_active = True
                admin_user.save(update_fields=["is_superuser", "is_staff", "is_active"])
        scope, _ = MisUserScope.objects.update_or_create(
            user=admin_user,
            defaults={
                "full_name": "Data Admin",
                "role": "DATA_ADMIN",
                "assigned_mf": "ALL",
                "assigned_shift": "ALL",
            },
        )
        for g_name in ("MIS_Admin", "MIS_Data_Admin"):
            if g_name in groups:
                admin_user.groups.add(groups[g_name])
        _perform_django_login(request, admin_user, "ALL")
        token = create_auth_token(admin_user, "ALL")
        return 200, {"ok": True, "user": scope.to_safe_user("ALL"), "token": token}

    # Resolve user record
    user_candidate = User.objects.filter(username__iexact=uname).first()
    if user_candidate is None:
        msg = "Invalid username or password." if pw_required else "Selected user was not found."
        return 401, {"ok": False, "error": msg}

    if not user_candidate.is_active:
        return 401, {
            "ok": False,
            "error": "This account has been deactivated. Contact Operation Head or Plant Head.",
        }

    if pw_required:
        authed = authenticate(request, username=user_candidate.get_username(), password=pw)
        if authed is None:
            return 401, {"ok": False, "error": "Invalid username or password."}
        user_obj = authed
    else:
        user_obj = user_candidate

    scope = get_or_infer_user_scope(user_obj)
    effective_shift = "ALL"
    if role_requires_login_shift(scope.role):
        chosen = normalize_shift_scope(shift_raw)
        if chosen not in ("A", "B", "C"):
            return 401, {"ok": False, "error": "Please select your Shift (A, B, or C) to sign in."}
        effective_shift = chosen

    _perform_django_login(request, user_obj, effective_shift)
    token = create_auth_token(user_obj, effective_shift)
    return 200, {
        "ok": True,
        "user": scope.to_safe_user(effective_shift),
        "token": token,
    }


def logout_user(request: HttpRequest) -> None:
    raw_token = extract_bearer_token(request)
    if raw_token:
        revoke_auth_token(raw_token)
    try:
        if hasattr(request, "session"):
            request.session.pop("mis_session_shift", None)
        django_logout(request)
    except Exception:
        pass


def list_all_users() -> List[Dict[str, Any]]:
    User = get_user_model()
    users = list(User.objects.all().order_by("username"))
    out = []
    for u in users:
        sc = get_or_infer_user_scope(u)
        out.append(sc.to_safe_user(None))
    out.sort(key=lambda u: (u["role"], u["assigned_mf"], u["assigned_shift"], u["username"]))
    return out


def create_user_account(
    *,
    username: str,
    full_name: str,
    role: str,
    assigned_mf: str = "ALL",
    assigned_shift: str = "ALL",
    password: str = "",
) -> Tuple[int, Dict[str, Any]]:
    User = get_user_model()
    uname = str(username or "").strip().lower()
    fname = str(full_name or "").strip()
    role_clean = str(role or "").strip().upper()
    pw = str(password or "")

    if not USERNAME_RE.match(uname):
        return 400, {
            "ok": False,
            "error": "Username must be 3-32 lowercase characters (a-z, 0-9, ., _, -).",
        }
    if not fname or len(fname) > 80:
        return 400, {"ok": False, "error": "Full name is required (max 80 characters)."}
    if role_clean not in ALLOWED_ROLES:
        return 400, {"ok": False, "error": "Invalid role selected."}

    pw_required = is_password_required_mode()
    if pw_required and len(pw) < 6:
        return 400, {"ok": False, "error": "Password must be at least 6 characters."}
    if (not pw_required) and pw and len(pw) < 6:
        return 400, {"ok": False, "error": "Password must be at least 6 characters if provided."}

    mf, shift, err = validate_role_scope(role_clean, assigned_mf, assigned_shift)
    if err:
        return 400, {"ok": False, "error": err}

    if User.objects.filter(username__iexact=uname).exists():
        return 400, {"ok": False, "error": f'Username "{uname}" already exists.'}

    with transaction.atomic():
        if pw:
            user_obj = User.objects.create_user(username=uname, password=pw, is_active=True)
        else:
            user_obj = User(username=uname, is_active=True)
            user_obj.set_unusable_password()
            user_obj.save()

        scope = MisUserScope.objects.create(
            user=user_obj,
            full_name=fname,
            role=role_clean,
            assigned_mf=mf,
            assigned_shift=shift,
        )
        _sync_user_role_group(user_obj, role_clean)

    return 200, {"ok": True, "user": scope.to_safe_user(None), "users": list_all_users()}


def _resolve_user_by_user_id(user_id_raw: str) -> Optional[Any]:
    User = get_user_model()
    raw = str(user_id_raw or "").strip()
    if raw.startswith("USR_"):
        pk_part = raw[4:]
    else:
        pk_part = raw
    if not pk_part:
        return None
    try:
        return User.objects.filter(pk=pk_part).first()
    except Exception:
        return None


def update_user_account(
    *,
    user_id: str,
    actor_user_id: str,
    new_password: Optional[str] = None,
    is_active: Optional[bool] = None,
    full_name: Optional[str] = None,
    assigned_mf: Optional[str] = None,
    assigned_shift: Optional[str] = None,
) -> Tuple[int, Dict[str, Any]]:
    target = _resolve_user_by_user_id(user_id)
    if target is None:
        return 400, {"ok": False, "error": "User not found."}

    target_uid = f"USR_{target.pk}"
    if is_active is False and target_uid == actor_user_id:
        return 400, {"ok": False, "error": "You cannot deactivate your own active account."}

    scope = MisUserScope.objects.filter(user=target).first()
    if scope is None:
        inferred = get_or_infer_user_scope(target)
        scope = MisUserScope.objects.create(
            user=target,
            full_name=inferred.full_name,
            role=inferred.role,
            assigned_mf=inferred.assigned_mf,
            assigned_shift=inferred.assigned_shift,
        )

    next_mf_raw = assigned_mf if assigned_mf is not None else scope.assigned_mf
    next_sh_raw = assigned_shift if assigned_shift is not None else scope.assigned_shift
    mf, shift, err = validate_role_scope(scope.role, next_mf_raw, next_sh_raw)
    if err:
        return 400, {"ok": False, "error": err}

    if new_password is not None and new_password != "":
        if len(str(new_password)) < 6:
            return 400, {"ok": False, "error": "New password must be at least 6 characters."}

    with transaction.atomic():
        if full_name is not None and str(full_name).strip():
            scope.full_name = str(full_name).strip()[:80]
        scope.assigned_mf = mf
        scope.assigned_shift = shift
        scope.save()

        invalidate_tokens = False
        if is_active is not None:
            target.is_active = bool(is_active)
            if not target.is_active:
                invalidate_tokens = True
        if new_password is not None and new_password != "":
            target.set_password(str(new_password))
            invalidate_tokens = True
        target.save()

        if invalidate_tokens:
            MisAuthToken.objects.filter(user=target).delete()

    return 200, {"ok": True, "user": scope.to_safe_user(None), "users": list_all_users()}
