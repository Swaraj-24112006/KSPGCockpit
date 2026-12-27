"""Centralized row-level visibility filters for audits, tickets, gemba overrides, and photos."""

from django.db.models import Q, QuerySet

from five_s.constants import (
    ROLE_AUDITOR,
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_TEAM_LEADER,
    SCOPE_ALL,
)
from five_s.models.audit import Audit, CapaTicket
from five_s.models.gemba import GembaOverride
from five_s.models.photo import Photo

MANAGEMENT_ROLES = frozenset({ROLE_COORDINATOR, ROLE_PLANT_HEAD})


def _apply_token_scope(qs: QuerySet, user, *, zone_field: str = 'zone__code', shift_field: str | None = 'shift') -> QuerySet:
    mfs = getattr(user, 'five_s_mfs', ()) or ()
    shifts = getattr(user, 'five_s_shifts', ()) or ()
    if SCOPE_ALL not in mfs:
        if not mfs:
            return qs.none()
        qs = qs.filter(**{f'{zone_field}__in': list(mfs)})
    if shift_field is not None and SCOPE_ALL not in shifts:
        if not shifts:
            return qs.none()
        qs = qs.filter(**{f'{shift_field}__in': list(shifts)})
    return qs


def visible_audits(user, qs: QuerySet | None = None) -> QuerySet:
    """Filter Audit queryset according to role and token factory/shift visibility rules."""
    base = qs if qs is not None else Audit.objects.all()
    if not user or not getattr(user, 'is_authenticated', False):
        return base.none()

    role = getattr(user, 'five_s_role', '')
    if role in MANAGEMENT_ROLES:
        return base

    scoped = _apply_token_scope(base, user, zone_field='zone__code', shift_field='shift')
    if role == ROLE_MF_MANAGER:
        return scoped
    if role == ROLE_AUDITOR:
        return scoped.filter(
            Q(auditor_username=user.username)
            | Q(schedule_occurrence__auditor_username=user.username)
        )
    if role in {ROLE_SHIFT_SUPERVISOR, ROLE_TEAM_LEADER}:
        return scoped.filter(auditor_username=user.username)
    return base.none()


def visible_tickets(user, qs: QuerySet | None = None) -> QuerySet:
    """Filter CapaTicket queryset according to role and token factory/shift visibility rules."""
    base = qs if qs is not None else CapaTicket.objects.all()
    if not user or not getattr(user, 'is_authenticated', False):
        return base.none()

    role = getattr(user, 'five_s_role', '')
    if role in MANAGEMENT_ROLES:
        return base

    scoped = _apply_token_scope(base, user, zone_field='zone__code', shift_field='shift')
    if role == ROLE_MF_MANAGER:
        return scoped
    if role == ROLE_AUDITOR:
        return scoped.filter(
            Q(initiator_username=user.username)
            | Q(audit__auditor_username=user.username)
            | Q(audit__schedule_occurrence__auditor_username=user.username)
        )
    if role == ROLE_SHIFT_SUPERVISOR:
        return scoped.filter(
            Q(verifier_username=user.username) | Q(initiator_username=user.username)
        )
    if role == ROLE_TEAM_LEADER:
        return scoped.filter(
            Q(assigned_owner_username=user.username) | Q(initiator_username=user.username)
        )
    return base.none()


def visible_gemba_overrides(user, qs: QuerySet | None = None) -> QuerySet:
    """Filter GembaOverride queryset according to role and linked audit/ticket visibility."""
    base = qs if qs is not None else GembaOverride.objects.all()
    if not user or not getattr(user, 'is_authenticated', False):
        return base.none()

    role = getattr(user, 'five_s_role', '')
    if role in MANAGEMENT_ROLES:
        return base

    scoped = _apply_token_scope(base, user, zone_field='zone__code', shift_field='shift')
    if role == ROLE_MF_MANAGER:
        return scoped
    if role in {ROLE_AUDITOR, ROLE_SHIFT_SUPERVISOR}:
        audit_ids = visible_audits(user).values('id')
        ticket_ids = visible_tickets(user).values('id')
        return scoped.filter(Q(audit_id__in=audit_ids) | Q(ticket_id__in=ticket_ids))
    if role == ROLE_TEAM_LEADER:
        ticket_ids = visible_tickets(user).values('id')
        return scoped.filter(ticket_id__in=ticket_ids)
    return base.none()


def can_view_audit(user, audit_id: int) -> bool:
    return visible_audits(user, Audit.objects.filter(pk=audit_id)).exists()


def can_view_ticket(user, ticket_id: int) -> bool:
    return visible_tickets(user, CapaTicket.objects.filter(pk=ticket_id)).exists()


def can_view_photo(user, photo: Photo) -> bool:
    """Allow uploader, or any user who can view a referencing audit, ticket, ticket event, or gemba override."""
    if not user or not getattr(user, 'is_authenticated', False):
        return False
    if photo.uploader_username == user.username:
        return True
    if visible_audits(
        user,
        Audit.objects.filter(
            Q(overview_photo=photo)
            | Q(critical_gate_photo=photo)
            | Q(items__before_photo=photo)
        ),
    ).exists():
        return True
    if visible_tickets(
        user,
        CapaTicket.objects.filter(
            Q(before_photo=photo) | Q(after_photo=photo) | Q(events__photo=photo)
        ),
    ).exists():
        return True
    if visible_gemba_overrides(
        user,
        GembaOverride.objects.filter(counter_photo=photo),
    ).exists():
        return True
    return False
