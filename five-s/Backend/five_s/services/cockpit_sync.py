"""Cockpit SuperAdmin directory verification, assignment sync, and coverage helpers."""

from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request

from django.conf import settings
from django.db import transaction

from five_s.constants import (
    FIVE_S_ROLES,
    ROLE_AUDITOR,
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_TEAM_LEADER,
    SCOPE_ALL,
    SHIFT_CODES,
    normalize_factory_code,
    normalize_scope_list,
)
from five_s.models.master import ShiftAssignment, Zone
from five_s.models.schedule import OCC_COMPLETED, AuditSchedule, ScheduleOccurrence
from five_s.services.people import _find_assignment

REQUIRED_GOVERNANCE_ROLES = (
    ROLE_TEAM_LEADER,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_MF_MANAGER,
    ROLE_COORDINATOR,
)


class CockpitSyncValidationError(ValueError):
    """Raised when an assignment conflicts with Cockpit SuperAdmin or single-role rules."""


def _first_present(mapping: dict, *keys: str, default=None):
    for key in keys:
        if key in mapping and mapping[key] is not None:
            return mapping[key]
    return default


def enforce_single_active_role_for_username(
    *,
    username: str,
    role: str,
    exclude_id: int | None = None,
) -> None:
    """Prevent a user from holding two different active 5S roles simultaneously."""
    clean_username = str(username or '').strip()
    if not clean_username:
        return
    qs = ShiftAssignment.objects.filter(username=clean_username, active=True).exclude(role=role)
    if exclude_id is not None:
        qs = qs.exclude(pk=exclude_id)
    conflict = qs.order_by('id').first()
    if conflict is not None:
        raise CockpitSyncValidationError(
            f'User "{clean_username}" already has an active "{conflict.role}" assignment. '
            'Each user can only hold one 5S role; deactivate the old assignment or update their role in SuperAdmin.'
        )


_NO_PROXY_OPENER = urllib.request.build_opener(urllib.request.ProxyHandler({}))


def _open_internal(req: urllib.request.Request, *, timeout: float = 3.0):
    return _NO_PROXY_OPENER.open(req, timeout=timeout)


def verify_assignment_against_cockpit(
    auth_header: str,
    *,
    zone: Zone | None,
    shift: str,
    role: str,
    username: str,
) -> dict | None:
    """
    Validate an assignment against Cockpit `/api/v1/auth/five-s/users/` when enabled.
    Returns authoritative `{user_id, username, display_name}` or None when check is disabled.
    """
    if not getattr(settings, 'FIVE_S_VERIFY_COCKPIT_DIRECTORY', False) or not auth_header:
        return None

    clean_username = str(username or '').strip()
    cockpit_base = getattr(settings, 'COCKPIT_API_URL', '').rstrip('/')
    if not cockpit_base or not clean_username:
        return None

    url = f'{cockpit_base}/auth/five-s/users/?username={urllib.parse.quote(clean_username)}'
    req = urllib.request.Request(
        url,
        method='GET',
        headers={'Authorization': auth_header, 'Accept': 'application/json'},
    )
    try:
        with _open_internal(req, timeout=3.0) as resp:
            payload = json.loads(resp.read().decode('utf-8'))
    except urllib.error.HTTPError as exc:
        if exc.code == 403:
            raise CockpitSyncValidationError(
                'You must be a 5S Coordinator or SuperAdmin in Cockpit to verify 5S user assignments.'
            ) from exc
        raise CockpitSyncValidationError(
            f'Cockpit user directory returned HTTP {exc.code} while verifying "{clean_username}".'
        ) from exc
    except (urllib.error.URLError, TimeoutError, OSError, json.JSONDecodeError) as exc:
        raise CockpitSyncValidationError(
            'Could not verify user against Cockpit central directory. Ensure the main Cockpit backend is running.'
        ) from exc

    rows = payload.get('data') if isinstance(payload, dict) else []
    match = None
    for row in rows or []:
        if str(row.get('username') or '').strip() == clean_username:
            match = row
            break

    if match is None:
        raise CockpitSyncValidationError(
            f'User "{clean_username}" is not an active Cockpit user with a 5S role. Assign their 5S role in SuperAdmin first.'
        )

    cockpit_role = str(_first_present(match, 'five_s_role', 'fiveSRole', default='') or '').strip()
    if cockpit_role != role:
        raise CockpitSyncValidationError(
            f'User "{clean_username}" holds "{cockpit_role or "none"}" in Cockpit SuperAdmin, not "{role}". '
            'Update their 5S role in SuperAdmin first.'
        )

    mfs = normalize_scope_list(_first_present(match, 'five_s_mfs', 'fiveSMfs', default=[]), is_factory=True)
    shifts = normalize_scope_list(_first_present(match, 'five_s_shifts', 'fiveSShifts', default=[]), is_factory=False)

    if zone is None:
        if SCOPE_ALL not in mfs:
            raise CockpitSyncValidationError(
                f'Plant-wide assignment requires "ALL" factory scope in Cockpit SuperAdmin '
                f'(user "{clean_username}" has {", ".join(mfs) or "none"}).'
            )
    elif SCOPE_ALL not in mfs and zone.code not in mfs:
        raise CockpitSyncValidationError(
            f'User "{clean_username}" is scoped to {", ".join(mfs) or "none"} in Cockpit SuperAdmin, not {zone.code}.'
        )

    norm_shift = str(shift or SCOPE_ALL).strip().upper()
    if norm_shift == SCOPE_ALL:
        if SCOPE_ALL not in shifts and set(shifts) != set(SHIFT_CODES):
            raise CockpitSyncValidationError(
                f'ALL-shift assignment requires ALL shift scope in Cockpit SuperAdmin '
                f'(user "{clean_username}" has Shift {", ".join(shifts) or "none"}).'
            )
    elif SCOPE_ALL not in shifts and norm_shift not in shifts:
        raise CockpitSyncValidationError(
            f'User "{clean_username}" is scoped to Shift {", ".join(shifts) or "none"} in Cockpit SuperAdmin, '
            f'not Shift {norm_shift}.'
        )

    raw_uid = _first_present(match, 'user_id', 'userId')
    resolved_uid = int(raw_uid) if raw_uid is not None else None
    resolved_name = str(_first_present(match, 'display_name', 'displayName', default=clean_username) or clean_username).strip()
    return {
        'user_id': resolved_uid,
        'username': clean_username,
        'display_name': resolved_name,
    }


def _assignment_matches_scope(assignment: ShiftAssignment, *, mfs: tuple[str, ...], shifts: tuple[str, ...]) -> bool:
    if assignment.zone_id is None:
        if SCOPE_ALL not in mfs:
            return False
    elif SCOPE_ALL not in mfs and assignment.zone.code not in mfs:
        return False

    if assignment.shift == SCOPE_ALL:
        return SCOPE_ALL in shifts or set(shifts) == set(SHIFT_CODES)
    return SCOPE_ALL in shifts or assignment.shift in shifts


def _target_zones_for_sync(role: str, mfs: tuple[str, ...]) -> list[Zone | None]:
    if role == ROLE_COORDINATOR:
        return [None]
    if role == ROLE_PLANT_HEAD:
        return []
    if SCOPE_ALL in mfs:
        if role == ROLE_MF_MANAGER:
            return list(Zone.objects.filter(active=True).order_by('id'))
        return [None]
    return list(Zone.objects.filter(code__in=list(mfs), active=True).order_by('id'))


def _target_shifts_for_sync(role: str, shifts: tuple[str, ...]) -> list[str]:
    if role in {ROLE_COORDINATOR, ROLE_MF_MANAGER}:
        return [SCOPE_ALL]
    if role == ROLE_PLANT_HEAD:
        return []
    if SCOPE_ALL in shifts or set(shifts) == set(SHIFT_CODES):
        return [SCOPE_ALL]
    return [s for s in shifts if s in SHIFT_CODES]


@transaction.atomic
def sync_user_assignments(payload: dict) -> dict:
    """
    Synchronize Cockpit SuperAdmin user/role/scope changes into ShiftAssignment
    and open ScheduleOccurrence/AuditSchedule display names.
    """
    action = str(payload.get('action') or 'upsert').strip().lower()
    username = str(payload.get('username') or '').strip()
    if not username:
        raise CockpitSyncValidationError('username is required for sync.')

    raw_uid = payload.get('user_id')
    user_id = int(raw_uid) if raw_uid is not None else None
    display_name = str(payload.get('display_name') or username).strip() or username
    is_active = bool(payload.get('is_active', True))
    role = str(payload.get('five_s_role') or '').strip().lower()
    mfs = normalize_scope_list(payload.get('five_s_mfs') or [], is_factory=True)
    shifts = normalize_scope_list(payload.get('five_s_shifts') or [], is_factory=False)

    stats = {'username': username, 'updated': 0, 'deactivated': 0, 'reactivated': 0, 'created': 0}

    existing_qs = ShiftAssignment.objects.select_related('zone').filter(username=username)
    for row in existing_qs:
        changed = False
        if user_id is not None and row.user_id != user_id:
            row.user_id = user_id
            changed = True
        if row.display_name != display_name:
            row.display_name = display_name
            changed = True
        if changed:
            row.save(update_fields=['user_id', 'display_name', 'updated_at'])
            stats['updated'] += 1

    AuditSchedule.objects.filter(auditor_username=username).exclude(auditor_display_name=display_name).update(
        auditor_display_name=display_name,
        auditor_user_id=user_id,
    )
    ScheduleOccurrence.objects.filter(auditor_username=username).exclude(status=OCC_COMPLETED).update(
        auditor_display_name=display_name,
        auditor_user_id=user_id,
    )

    if action == 'delete' or not is_active or role not in FIVE_S_ROLES:
        deact_count = ShiftAssignment.objects.filter(username=username, active=True).update(active=False)
        stats['deactivated'] += deact_count
        return stats

    wrong_role_count = (
        ShiftAssignment.objects.filter(username=username, active=True)
        .exclude(role=role)
        .update(active=False)
    )
    stats['deactivated'] += wrong_role_count

    target_zones = _target_zones_for_sync(role, mfs)
    target_shifts = _target_shifts_for_sync(role, shifts)
    target_pairs = {
        (z.id if z is not None else None, sh)
        for z in target_zones
        for sh in target_shifts
    }

    for row in ShiftAssignment.objects.select_related('zone').filter(username=username, role=role, active=True):
        keep_row = (
            _assignment_matches_scope(row, mfs=mfs, shifts=shifts)
            if row.sub_line_id is not None
            else (row.zone_id, row.shift) in target_pairs
        )
        if not keep_row:
            row.active = False
            row.save(update_fields=['active', 'updated_at'])
            stats['deactivated'] += 1

    for target_zone in target_zones:
        for target_shift in target_shifts:
            already_covering = ShiftAssignment.objects.filter(
                username=username,
                role=role,
                active=True,
            ).filter(
                zone=target_zone,
                shift__in=([SCOPE_ALL] if target_shift == SCOPE_ALL else [SCOPE_ALL, target_shift]),
            )
            if target_zone is not None and not already_covering.exists():
                already_covering = ShiftAssignment.objects.filter(
                    username=username,
                    role=role,
                    active=True,
                    zone__isnull=True,
                    shift__in=([SCOPE_ALL] if target_shift == SCOPE_ALL else [SCOPE_ALL, target_shift]),
                )
            if already_covering.exists():
                continue

            if role != ROLE_AUDITOR:
                occupied_by_other = ShiftAssignment.objects.filter(
                    zone=target_zone,
                    sub_line__isnull=True,
                    shift=target_shift,
                    role=role,
                    active=True,
                ).exclude(username=username).exists()
                if occupied_by_other:
                    continue

            dormant = ShiftAssignment.objects.filter(
                zone=target_zone,
                sub_line__isnull=True,
                shift=target_shift,
                role=role,
                username=username,
            ).first()
            if dormant is not None:
                dormant.user_id = user_id
                dormant.display_name = display_name
                dormant.active = True
                dormant.save(update_fields=['user_id', 'display_name', 'active', 'updated_at'])
                stats['reactivated'] += 1
            else:
                ShiftAssignment.objects.create(
                    zone=target_zone,
                    sub_line=None,
                    shift=target_shift,
                    role=role,
                    user_id=user_id,
                    username=username,
                    display_name=display_name,
                    active=True,
                )
                stats['created'] += 1

    return stats


def compute_assignment_coverage(user) -> dict:
    """Compute the 4x3 factory x shift readiness matrix across finding-governance roles."""
    zones_qs = Zone.objects.filter(active=True).order_by('id')
    if SCOPE_ALL not in user.five_s_mfs:
        zones_qs = zones_qs.filter(code__in=list(user.five_s_mfs))

    matrix = []
    ready_cells = 0
    missing_slots_count = 0

    for zone in zones_qs:
        for shift in SHIFT_CODES:
            if SCOPE_ALL not in user.five_s_shifts and shift not in user.five_s_shifts:
                continue

            roles_status = {}
            missing_roles = []
            for role in REQUIRED_GOVERNANCE_ROLES:
                match = _find_assignment(role=role, zone=zone, sub_line=None, shift=shift)
                if match is None:
                    roles_status[role] = {'assigned': False}
                    missing_roles.append(role)
                    missing_slots_count += 1
                else:
                    roles_status[role] = {
                        'assigned': True,
                        'username': match.username,
                        'display_name': match.display_name,
                    }

            auditor_match = _find_assignment(role=ROLE_AUDITOR, zone=zone, sub_line=None, shift=shift)
            if not missing_roles:
                ready_cells += 1

            matrix.append({
                'zone': zone.code,
                'zone_name': zone.name,
                'shift': shift,
                'ready': len(missing_roles) == 0,
                'missing_roles': missing_roles,
                'roles': roles_status,
                'has_auditor': auditor_match is not None,
            })

    return {
        'total_cells': len(matrix),
        'ready_cells': ready_cells,
        'missing_slots_count': missing_slots_count,
        'matrix': matrix,
    }
