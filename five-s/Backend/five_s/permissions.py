"""Role and factory/shift scope permission classes and checks for five_s."""

from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import BasePermission

from five_s.constants import (
    FIVE_S_ROLES,
    ROLE_AUDITOR,
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_TEAM_LEADER,
    normalize_factory_code,
)


def _is_stateless_user(user) -> bool:
    return bool(user and getattr(user, 'is_authenticated', False))


def require_role(user, *allowed_roles: str) -> None:
    if not _is_stateless_user(user) or getattr(user, 'five_s_role', '') not in allowed_roles:
        raise PermissionDenied('You do not have permission for this 5S action.')


def require_any_five_s_role(user) -> None:
    require_role(user, *FIVE_S_ROLES)


def require_scope(user, factory_code: str, shift: str | None = None) -> None:
    require_any_five_s_role(user)
    normalized_zone = normalize_factory_code(factory_code)
    if not user.has_factory_scope(normalized_zone):
        raise PermissionDenied(f'Factory {normalized_zone} is outside your scope.')
    if shift is not None and not user.has_shift_scope(shift):
        raise PermissionDenied(f'Shift {shift} is outside your scope.')


class HasAnyFiveSRole(BasePermission):
    message = 'A valid 5S role is required.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        return _is_stateless_user(user) and getattr(user, 'five_s_role', '') in FIVE_S_ROLES


class IsCoordinator(BasePermission):
    message = '5S Coordinator role is required.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        return _is_stateless_user(user) and getattr(user, 'five_s_role', '') == ROLE_COORDINATOR


class IsManagementFiveS(BasePermission):
    message = 'Coordinator, Plant Head, or Minifactory Manager role is required.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        return _is_stateless_user(user) and getattr(user, 'five_s_role', '') in {
            ROLE_COORDINATOR,
            ROLE_PLANT_HEAD,
            ROLE_MF_MANAGER,
        }


class IsDashboardFiveS(BasePermission):
    message = 'Coordinator, Plant Head, Minifactory Manager, Shift Supervisor, or Team Leader role is required.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        return _is_stateless_user(user) and getattr(user, 'five_s_role', '') in {
            ROLE_COORDINATOR,
            ROLE_PLANT_HEAD,
            ROLE_MF_MANAGER,
            ROLE_SHIFT_SUPERVISOR,
            ROLE_TEAM_LEADER,
        }


class IsPlantHead(BasePermission):
    message = 'Plant Head role is required.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        return _is_stateless_user(user) and getattr(user, 'five_s_role', '') == ROLE_PLANT_HEAD


class IsCoordinatorOrReadOnlyFiveS(BasePermission):
    message = '5S Coordinator role is required to modify master data.'

    def has_permission(self, request, view) -> bool:
        user = request.user
        if not (_is_stateless_user(user) and getattr(user, 'five_s_role', '') in FIVE_S_ROLES):
            return False
        if request.method in ('GET', 'HEAD', 'OPTIONS'):
            return True
        return getattr(user, 'five_s_role', '') == ROLE_COORDINATOR


def ensure_can_submit_audit(user, audit_type: str, zone_code: str, shift: str, schedule_auditor_username: str | None = None) -> None:
    require_scope(user, zone_code, shift)
    if audit_type == 'PLANNED':
        require_role(user, ROLE_AUDITOR)
        if schedule_auditor_username is not None and schedule_auditor_username != user.username:
            raise PermissionDenied('Planned audits may only be submitted by the assigned auditor.')


def ensure_can_upload_after_photo(user, ticket) -> None:
    require_scope(user, ticket.zone.code, ticket.shift)
    if ticket.status == 'ESCALATED_TO_MANAGER':
        require_role(user, ROLE_MF_MANAGER)
        if ticket.mf_manager_username and ticket.mf_manager_username != user.username:
            raise PermissionDenied('Only the assigned Minifactory Manager can upload closure proof for an escalated ticket.')
    else:
        require_role(user, ROLE_TEAM_LEADER)
        if ticket.assigned_owner_username and ticket.assigned_owner_username != user.username:
            raise PermissionDenied('Only the assigned Team Leader can submit closure proof.')


def ensure_can_verify_ticket(user, ticket) -> None:
    if ticket.status == 'ESCALATED_TO_MANAGER':
        require_role(user, ROLE_COORDINATOR)
        require_scope(user, ticket.zone.code)
    else:
        require_role(user, ROLE_SHIFT_SUPERVISOR)
        require_scope(user, ticket.zone.code, ticket.shift)
        if ticket.verifier_username and ticket.verifier_username != user.username:
            raise PermissionDenied('Only the assigned Shift Supervisor for this shift can verify.')
    if ticket.after_uploaded_by_username and ticket.after_uploaded_by_username == user.username:
        raise PermissionDenied('You cannot approve or reject your own uploaded after photo.')


def ensure_can_escalate_ticket(user, ticket) -> None:
    require_role(user, ROLE_SHIFT_SUPERVISOR)
    require_scope(user, ticket.zone.code, ticket.shift)
    if ticket.verifier_username and ticket.verifier_username != user.username:
        raise PermissionDenied('Only the shift supervisor for this shift can escalate.')


def ensure_can_gemba_override(user, zone_code: str, shift: str | None = None) -> None:
    require_role(user, ROLE_PLANT_HEAD)
    require_scope(user, zone_code, shift)
