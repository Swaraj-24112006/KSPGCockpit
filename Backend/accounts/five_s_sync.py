"""5S SSO claim resolution, directory lookup, and SuperAdmin -> 5S sync helpers."""

from __future__ import annotations

import json
import logging
import os
import urllib.error
import urllib.request
from datetime import datetime, timedelta, timezone as dt_timezone

import jwt
from django.conf import settings
from django.db import transaction

logger = logging.getLogger('kaizen')

FIVES_VALID_ROLES = frozenset({
    'coordinator',
    'plant_head',
    'mf_manager',
    'shift_supervisor',
    'team_leader',
    'auditor',
})
FIVES_PLANT_WIDE_ROLES = frozenset({'coordinator', 'plant_head'})
FIVES_MF_SCOPED_ROLES = frozenset({'mf_manager'})
FIVES_SHIFT_SCOPED_ROLES = frozenset({'shift_supervisor', 'team_leader', 'auditor'})
FIVES_LEGACY_ROLE_MAP = {
    'admin': 'coordinator',
    'committee': 'shift_supervisor',
    'initiator': 'auditor',
}


def normalize_five_s_role(raw_role: str | None) -> str:
    val = str(raw_role or '').strip().lower()
    if not val or val == 'none':
        return ''
    val = FIVES_LEGACY_ROLE_MAP.get(val, val)
    return val if val in FIVES_VALID_ROLES else ''


def _normalize_mf_list(raw_list: list[str]) -> list[str]:
    out: list[str] = []
    for item in raw_list:
        up = str(item or '').strip().upper()
        if not up:
            continue
        if up in ('MACHINING', 'MC', 'M/C'):
            up = 'M/C'
        if up == 'ALL':
            return ['ALL']
        if up in ('MF1', 'MF2', 'MF3', 'M/C') and up not in out:
            out.append(up)
    return out


def _normalize_shift_list(raw_list: list[str]) -> list[str]:
    out: list[str] = []
    for item in raw_list:
        up = str(item or '').strip().upper()
        if up.startswith('SHIFT '):
            up = up[6:].strip()
        if not up:
            continue
        if up in ('ALL', 'ALL SHIFTS', 'ALL_SHIFTS'):
            return ['ALL']
        if up in ('A', 'B', 'C') and up not in out:
            out.append(up)
    if set(out) == {'A', 'B', 'C'}:
        return ['ALL']
    return out


def resolve_five_s_claims_for_user(user, role_map: dict | None = None) -> dict:
    """Resolve JWT claims for the 5S service matching FIVES_RBAC.md."""
    display_name = (user.get_full_name() or user.username or '').strip()

    if getattr(user, 'is_superadmin', False) or getattr(user, 'is_superuser', False):
        return {
            'display_name': display_name,
            'five_s_role': 'coordinator',
            'five_s_mfs': ['ALL'],
            'five_s_shifts': ['ALL'],
        }

    if role_map is None:
        role_map = {mr.module_code: mr for mr in user.module_roles.all()}

    mr = role_map.get('fives')
    role = normalize_five_s_role(mr.role_name if mr else '')
    if not role:
        return {
            'display_name': display_name,
            'five_s_role': '',
            'five_s_mfs': [],
            'five_s_shifts': [],
        }

    if role in FIVES_PLANT_WIDE_ROLES:
        mfs = ['ALL']
        shifts = ['ALL']
    elif role in FIVES_MF_SCOPED_ROLES:
        raw_mfs = mr.get_mini_factories() if mr else [user.mini_factory or 'MF1']
        mfs = _normalize_mf_list(raw_mfs) or ['MF1']
        if mfs == ['ALL']:
            fb = _normalize_mf_list([user.mini_factory or ''])
            mfs = fb if fb and fb != ['ALL'] else ['MF1']
        shifts = ['ALL']
    else:
        raw_mfs = mr.get_mini_factories() if mr else [user.mini_factory or 'MF1']
        mfs = _normalize_mf_list(raw_mfs) or ['MF1']
        if role in ('shift_supervisor', 'team_leader') and mfs == ['ALL']:
            fb = _normalize_mf_list([user.mini_factory or ''])
            mfs = fb if fb and fb != ['ALL'] else ['MF1']
        raw_shifts = mr.get_shifts() if mr else ['ALL']
        shifts = _normalize_shift_list(raw_shifts) or (['ALL'] if role == 'auditor' else ['A'])

    return {
        'display_name': display_name,
        'five_s_role': role,
        'five_s_mfs': mfs,
        'five_s_shifts': shifts,
    }


def _build_internal_service_token() -> str:
    now = datetime.now(dt_timezone.utc)
    payload = {
        'token_type': 'access',
        'user_id': 0,
        'username': 'cockpit_sync',
        'display_name': 'Cockpit SuperAdmin Sync',
        'five_s_role': 'coordinator',
        'five_s_mfs': ['ALL'],
        'five_s_shifts': ['ALL'],
        'iat': int(now.timestamp()),
        'exp': int((now + timedelta(seconds=60)).timestamp()),
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm='HS256')


_LOOPBACK_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def push_five_s_sync_payload(payload: dict) -> bool:
    """Send user/role/scope updates to the 5S microservice on port 8009."""
    if getattr(settings, 'TESTING', False) and not getattr(settings, 'ENABLE_FIVE_S_SYNC_IN_TESTS', False):
        return False

    base_url = (
        getattr(settings, 'FIVE_S_INTERNAL_URL', '')
        or os.environ.get('FIVE_S_INTERNAL_URL', 'http://127.0.0.1:8009/api/v1/five-s')
    ).rstrip('/')
    if not base_url:
        return False

    url = f'{base_url}/sync-user/'
    token = _build_internal_service_token()
    data = json.dumps(payload).encode('utf-8')
    req = urllib.request.Request(
        url,
        data=data,
        method='POST',
        headers={
            'Content-Type': 'application/json',
            'Authorization': f'Bearer {token}',
        },
    )
    try:
        with _LOOPBACK_OPENER.open(req, timeout=2.0) as resp:
            return 200 <= resp.status < 300
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.warning('5S assignment sync skipped/failed (%s): %s', url, exc)
        return False


def build_five_s_sync_payload_for_user(user, *, action: str = 'upsert') -> dict:
    is_active = bool(user.is_active and getattr(user, 'is_active_employee', True))
    if action == 'delete' or not is_active:
        return {
            'action': action,
            'user_id': user.pk,
            'username': user.username,
            'display_name': (user.get_full_name() or user.username or '').strip(),
            'is_active': False,
            'five_s_role': '',
            'five_s_mfs': [],
            'five_s_shifts': [],
        }

    claims = resolve_five_s_claims_for_user(user)
    return {
        'action': 'upsert',
        'user_id': user.pk,
        'username': user.username,
        'display_name': claims['display_name'],
        'is_active': True,
        'five_s_role': claims['five_s_role'],
        'five_s_mfs': claims['five_s_mfs'],
        'five_s_shifts': claims['five_s_shifts'],
    }


def schedule_five_s_user_sync(user) -> None:
    """Schedule a post-commit sync of Cockpit 5S role/scope to the 5S service."""
    payload = build_five_s_sync_payload_for_user(user, action='upsert')
    transaction.on_commit(lambda: push_five_s_sync_payload(payload))


def ensure_superadmin_five_s_coordinator(user, *, assigned_by=None) -> bool:
    """
    Ensure a SuperAdmin user holds default 5S Coordinator access (ALL factories, ALL shifts).
    Returns True if the UserModuleRole row was created or updated.
    """
    is_super = bool(
        getattr(user, 'is_superuser', False)
        or (getattr(user, 'role', None) and user.role.name == 'superadmin')
        or getattr(user, 'is_superadmin', False)
    )
    if not is_super or not getattr(user, 'pk', None):
        return False

    from .models import UserModuleRole

    existing = UserModuleRole.objects.filter(user=user, module_code='fives').first()
    if (
        existing is not None
        and existing.role_name == 'coordinator'
        and existing.mini_factory == 'ALL'
        and existing.get_mini_factories() == ['ALL']
        and existing.shift == 'ALL'
        and existing.get_shifts() == ['ALL']
    ):
        return False

    defaults = {
        'role_name': 'coordinator',
        'mini_factory': 'ALL',
        'mini_factories': ['ALL'],
        'shift': 'ALL',
        'shifts': ['ALL'],
    }
    if assigned_by is not None:
        defaults['assigned_by'] = assigned_by

    UserModuleRole.objects.update_or_create(
        user=user,
        module_code='fives',
        defaults=defaults,
    )
    return True


def schedule_five_s_user_delete_sync(*, user_id: int, username: str, display_name: str = '') -> None:
    """Schedule a post-commit deactivation sync when a user is deleted in Cockpit."""
    payload = {
        'action': 'delete',
        'user_id': user_id,
        'username': username,
        'display_name': display_name or username,
        'is_active': False,
        'five_s_role': '',
        'five_s_mfs': [],
        'five_s_shifts': [],
    }
    transaction.on_commit(lambda: push_five_s_sync_payload(payload))
