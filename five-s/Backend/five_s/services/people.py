"""Service layer for resolving responsible personnel from ShiftAssignment."""

from dataclasses import dataclass

from django.db.models import Q

from five_s.constants import (
    ROLE_AUDITOR,
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_TEAM_LEADER,
    SCOPE_ALL,
    SHIFT_CODES,
)
from five_s.models.master import ShiftAssignment, SubLine, Zone


class PeopleResolutionError(ValueError):
    """Raised when a required role assignment cannot be resolved."""


@dataclass(frozen=True)
class AssignedPerson:
    user_id: int | None
    username: str
    display_name: str

    def as_dict(self) -> dict:
        return {
            'user_id': self.user_id,
            'username': self.username,
            'display_name': self.display_name,
        }


@dataclass(frozen=True)
class ResolvedGovernancePeople:
    team_leader: AssignedPerson
    shift_supervisor: AssignedPerson
    mf_manager: AssignedPerson
    coordinator: AssignedPerson

    def as_dict(self) -> dict:
        return {
            'team_leader': self.team_leader.as_dict(),
            'shift_supervisor': self.shift_supervisor.as_dict(),
            'mf_manager': self.mf_manager.as_dict(),
            'coordinator': self.coordinator.as_dict(),
        }


def _find_assignment(
    *,
    role: str,
    zone: Zone,
    sub_line: SubLine | None,
    shift: str,
) -> ShiftAssignment | None:
    base_qs = ShiftAssignment.objects.filter(role=role, active=True)

    candidate_scopes = []
    if sub_line is not None:
        candidate_scopes.append(Q(zone=zone, sub_line=sub_line, shift=shift))
        candidate_scopes.append(Q(zone=zone, sub_line=sub_line, shift=SCOPE_ALL))
    candidate_scopes.extend([
        Q(zone=zone, sub_line__isnull=True, shift=shift),
        Q(zone=zone, sub_line__isnull=True, shift=SCOPE_ALL),
        Q(zone__isnull=True, sub_line__isnull=True, shift=shift),
        Q(zone__isnull=True, sub_line__isnull=True, shift=SCOPE_ALL),
    ])

    for scope_filter in candidate_scopes:
        match = base_qs.filter(scope_filter).order_by('id').first()
        if match is not None:
            return match
    return None


def _to_person(assignment: ShiftAssignment | None, *, role_label: str, zone: Zone, shift: str) -> AssignedPerson:
    if assignment is None:
        raise PeopleResolutionError(
            f'Missing active {role_label} assignment for zone {zone.code}, shift {shift}.'
        )
    return AssignedPerson(
        user_id=assignment.user_id,
        username=assignment.username,
        display_name=assignment.display_name,
    )


def resolve_people(zone: Zone, sub_line: SubLine | None, shift: str) -> ResolvedGovernancePeople:
    """Resolve team leader, shift supervisor, MF manager and coordinator for a zone and shift."""
    clean_shift = str(shift or '').strip().upper()
    if clean_shift not in SHIFT_CODES:
        raise PeopleResolutionError(f'Invalid shift "{shift}". Must be A, B, or C.')

    if sub_line is not None and sub_line.zone_id != zone.id:
        raise PeopleResolutionError(f'Sub-line {sub_line.code} does not belong to zone {zone.code}.')

    tl = _to_person(
        _find_assignment(role=ROLE_TEAM_LEADER, zone=zone, sub_line=sub_line, shift=clean_shift),
        role_label='team_leader',
        zone=zone,
        shift=clean_shift,
    )
    sup = _to_person(
        _find_assignment(role=ROLE_SHIFT_SUPERVISOR, zone=zone, sub_line=sub_line, shift=clean_shift),
        role_label='shift_supervisor',
        zone=zone,
        shift=clean_shift,
    )
    mgr = _to_person(
        _find_assignment(role=ROLE_MF_MANAGER, zone=zone, sub_line=sub_line, shift=clean_shift),
        role_label='mf_manager',
        zone=zone,
        shift=clean_shift,
    )
    coord = _to_person(
        _find_assignment(role=ROLE_COORDINATOR, zone=zone, sub_line=sub_line, shift=clean_shift),
        role_label='coordinator',
        zone=zone,
        shift=clean_shift,
    )

    return ResolvedGovernancePeople(
        team_leader=tl,
        shift_supervisor=sup,
        mf_manager=mgr,
        coordinator=coord,
    )


def resolve_auditor_for_schedule(
    *,
    username: str,
    zone: Zone,
    sub_line: SubLine | None,
    shifts_needed: tuple[str, ...],
) -> ShiftAssignment:
    """Ensure `username` holds active auditor coverage for `zone` and every shift in `shifts_needed`."""
    clean_username = str(username or '').strip()
    if not clean_username:
        raise PeopleResolutionError('Auditor username is required.')

    base_qs = ShiftAssignment.objects.filter(
        role=ROLE_AUDITOR,
        active=True,
        username=clean_username,
    )
    first_match: ShiftAssignment | None = None
    for shift in shifts_needed:
        clean_shift = str(shift or '').strip().upper()
        candidate_scopes = []
        if sub_line is not None:
            candidate_scopes.append(Q(zone=zone, sub_line=sub_line, shift=clean_shift))
            candidate_scopes.append(Q(zone=zone, sub_line=sub_line, shift=SCOPE_ALL))
        candidate_scopes.extend([
            Q(zone=zone, sub_line__isnull=True, shift=clean_shift),
            Q(zone=zone, sub_line__isnull=True, shift=SCOPE_ALL),
            Q(zone__isnull=True, sub_line__isnull=True, shift=clean_shift),
            Q(zone__isnull=True, sub_line__isnull=True, shift=SCOPE_ALL),
        ])
        matched = None
        for scope_filter in candidate_scopes:
            matched = base_qs.filter(scope_filter).order_by('id').first()
            if matched is not None:
                break
        if matched is None:
            raise PeopleResolutionError(
                f'User "{clean_username}" has no active auditor assignment covering zone {zone.code}, shift {clean_shift}.'
            )
        if first_match is None:
            first_match = matched

    if first_match is None:
        raise PeopleResolutionError('At least one target shift is required.')
    return first_match
