"""
Lightweight HS256 JWT authentication bridge for KSPG Cockpit Monolith SSO.

Allows requests proxied from the KSPG Cockpit Frontend (`Authorization: Bearer <jwt>`)
to authenticate on port 8006 against `Daily-MD/backend` without extra dependencies
or copying monolith apps into `Daily-MD/backend`.
"""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import time
from pathlib import Path
from typing import Any, Dict, FrozenSet, Optional, Set

from django.conf import settings
from django.contrib.auth import get_user_model

from .constants import ALL_INPUT_MODEL_PERMISSIONS, APP_LABEL

ALL_MIS_CODENAMES: FrozenSet[str] = frozenset(code for code, _ in ALL_INPUT_MODEL_PERMISSIONS)

MF_UPLOAD_SLOT_MAP = {
    "MF1": "upload_manpower_mf1",
    "MF2": "upload_manpower_mf2",
    "MF3": "upload_manpower_mf3",
    "M/C": "upload_manpower_machining",
    "MACHINING": "upload_manpower_machining",
}


def _b64url_decode(segment: str) -> bytes:
    padding = "=" * (-len(segment) % 4)
    return base64.urlsafe_b64decode(segment + padding)


def _candidate_jwt_secrets() -> list[str]:
    secrets: list[str] = []
    env_key = os.environ.get("KSPG_JWT_SECRET_KEY", "").strip()
    if env_key:
        secrets.append(env_key)
    # In local monolith dev on the same machine, read Backend/.env SECRET_KEY if present
    monolith_env = Path(settings.PROJECT_ROOT).parent / "Backend" / ".env"
    if monolith_env.is_file():
        try:
            for line in monolith_env.read_text(encoding="utf-8", errors="ignore").splitlines():
                stripped = line.strip()
                if not stripped or stripped.startswith("#") or "=" not in stripped:
                    continue
                k, v = stripped.split("=", 1)
                if k.strip() == "SECRET_KEY":
                    val = v.strip().strip('"').strip("'")
                    if val and val not in secrets:
                        secrets.append(val)
        except Exception:
            pass
    default_monolith = "django-insecure-development-key-for-kaizen-sfc-2026"
    if default_monolith not in secrets:
        secrets.append(default_monolith)
    return secrets


def decode_cockpit_jwt(token: str) -> Optional[Dict[str, Any]]:
    parts = token.split(".")
    if len(parts) != 3:
        return None
    header_b64, payload_b64, sig_b64 = parts
    try:
        header = json.loads(_b64url_decode(header_b64).decode("utf-8"))
        if header.get("alg") != "HS256":
            return None
        signing_input = f"{header_b64}.{payload_b64}".encode("ascii")
        actual_sig = _b64url_decode(sig_b64)
    except Exception:
        return None

    verified = False
    for secret in _candidate_jwt_secrets():
        expected_sig = hmac.new(secret.encode("utf-8"), signing_input, hashlib.sha256).digest()
        if hmac.compare_digest(expected_sig, actual_sig):
            verified = True
            break
    if not verified:
        return None

    try:
        payload = json.loads(_b64url_decode(payload_b64).decode("utf-8"))
    except Exception:
        return None

    exp = payload.get("exp")
    if isinstance(exp, (int, float)) and time.time() > float(exp):
        return None
    if payload.get("token_type") == "refresh":
        return None
    return payload


def normalize_mf_key(val: Any) -> str:
    up = str(val or "").strip().upper()
    if up in ("MF1", "M1", "MINI FACTORY 1"):
        return "MF1"
    if up in ("MF2", "M2", "MINI FACTORY 2"):
        return "MF2"
    if up in ("MF3", "M3", "MINI FACTORY 3"):
        return "MF3"
    if "MACHINING" in up or up == "M/C":
        return "M/C"
    if up in ("ALL", "CENTRAL"):
        return up
    return up


def resolve_cockpit_mis_permissions(claims: Dict[str, Any]) -> FrozenSet[str]:
    if claims.get("is_superuser") or str(claims.get("role") or "").lower() == "superadmin":
        return ALL_MIS_CODENAMES

    role = str(claims.get("daily_md_role") or "").strip().lower()
    mf = normalize_mf_key(claims.get("daily_md_mf") or claims.get("mini_factory"))

    if role == "coordinator":
        return ALL_MIS_CODENAMES
    if role == "demand_planner":
        return frozenset({
            "view_mis_dashboard",
            "upload_crm",
            "upload_prod_plan",
            "upload_demand",
            "upload_calendar",
            "run_crm_rollover",
        })
    if role == "mf_manager":
        perms: Set[str] = {
            "view_mis_dashboard",
            "manage_manpower_actions",
            "manage_4m_deviations",
        }
        if mf in ("ALL", "CENTRAL"):
            perms.update(MF_UPLOAD_SLOT_MAP.values())
        elif mf in MF_UPLOAD_SLOT_MAP:
            perms.add(MF_UPLOAD_SLOT_MAP[mf])
        return frozenset(perms)
    if role == "operator":
        return frozenset({"view_mis_dashboard"})
    return frozenset()


class CockpitJwtAuthMiddleware:
    """
    Authenticates requests carrying a KSPG Cockpit Bearer JWT if session auth
    did not already log the user in.
    """

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        auth_header = request.META.get("HTTP_AUTHORIZATION", "")
        if auth_header.lower().startswith("bearer "):
            token = auth_header[7:].strip()
            claims = decode_cockpit_jwt(token) if token else None
            if claims:
                UserModel = get_user_model()
                username = str(claims.get("username") or "").strip() or f"cockpit_{claims.get('user_id', 'user')}"
                is_super = bool(claims.get("is_superuser") or str(claims.get("role") or "").lower() == "superadmin")
                email = str(claims.get("email") or "").strip()
                user, created = UserModel.objects.get_or_create(
                    username=username,
                    defaults={
                        "email": email,
                        "is_active": True,
                        "is_superuser": is_super,
                    },
                )
                if not created:
                    dirty = []
                    if not user.is_active:
                        user.is_active = True
                        dirty.append("is_active")
                    if user.is_superuser != is_super:
                        user.is_superuser = is_super
                        dirty.append("is_superuser")
                    if email and user.email != email:
                        user.email = email
                        dirty.append("email")
                    if dirty:
                        user.save(update_fields=dirty)

                mis_perms = resolve_cockpit_mis_permissions(claims)
                user._cockpit_jwt_claims = claims
                user._cockpit_mis_perms = frozenset(f"{APP_LABEL}.{c}" for c in mis_perms)
                user._cockpit_daily_md_role = (
                    "coordinator" if is_super else str(claims.get("daily_md_role") or "").strip().lower()
                )
                user._cockpit_daily_md_mf = normalize_mf_key(
                    claims.get("daily_md_mf") or claims.get("mini_factory")
                )
                request.user = user
                request._cached_user = user

        return self.get_response(request)
