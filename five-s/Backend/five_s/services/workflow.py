"""Closed-loop CAPA workflow transitions and TAT scoring service."""

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, NotFound, ValidationError

from five_s.models.audit import (
    CAPA_STATUS_CLOSED,
    CAPA_STATUS_ESCALATED,
    CAPA_STATUS_OPEN,
    CAPA_STATUS_PENDING_VERIFY,
    CapaEvent,
    CapaTicket,
)
from five_s.models.photo import PHOTO_KIND_AFTER
from five_s.permissions import (
    ensure_can_escalate_ticket,
    ensure_can_upload_after_photo,
    ensure_can_verify_ticket,
    require_scope,
)
from five_s.services.photos import claim_photo


class WorkflowConflictError(APIException):
    status_code = 409
    default_detail = 'Ticket transition is not allowed from its current state.'
    default_code = 'workflow_conflict'


def _format_duration_minutes(total_minutes: int) -> str:
    mins = max(0, int(round(total_minutes)))
    hours, rem = divmod(mins, 60)
    if hours == 0:
        return f'{rem}m'
    return f'{hours}h {rem:02d}m'


def compute_ticket_tat(ticket: CapaTicket, *, now=None) -> dict:
    """Compute turnaround metrics and 0-100 TAT mark for a ticket."""
    now_utc = now or timezone.now()
    is_submitted = ticket.after_submitted_at is not None
    supervisor_timeout_case = bool(
        ticket.escalated_unverified_by_supervisor and ticket.tl_submitted_at is not None
    )
    tat_submitted = is_submitted or supervisor_timeout_case
    end_dt = (
        ticket.tl_submitted_at
        if supervisor_timeout_case
        else (ticket.after_submitted_at or now_utc)
    )

    actual_seconds = max(0.0, (end_dt - ticket.created_at).total_seconds())
    target_seconds = max(1.0, (ticket.target_closure_at - ticket.created_at).total_seconds())
    actual_minutes = max(1, round(actual_seconds / 60.0)) if actual_seconds > 0 else 0
    target_minutes = max(1, round(target_seconds / 60.0))

    ratio = actual_seconds / target_seconds
    is_overdue = (not tat_submitted) and (now_utc > ticket.target_closure_at)

    if ticket.status == CAPA_STATUS_ESCALATED and not tat_submitted:
        band = 'ESCALATED'
        base_mark = 45
    elif not tat_submitted and not is_overdue:
        band = 'IN_PROGRESS'
        base_mark = 90
    elif ratio <= 0.5:
        band = 'EXPRESS'
        base_mark = 100
    elif ratio <= 1.0:
        band = 'ON_TIME'
        base_mark = 90
    elif ratio <= 1.5:
        band = 'DELAYED'
        base_mark = 65
    else:
        band = 'CRITICAL_BREACH'
        base_mark = 30

    rework_penalty = (ticket.rework_count or 0) * 15
    escalation_penalty = 10 if (ticket.escalated_at is not None and not supervisor_timeout_case) else 0
    tat_mark = max(0, min(100, base_mark - rework_penalty - escalation_penalty))

    return {
        'actual_minutes': actual_minutes,
        'target_minutes': target_minutes,
        'formatted_actual': _format_duration_minutes(actual_minutes),
        'formatted_target': _format_duration_minutes(target_minutes),
        'is_overdue': is_overdue or (ticket.status == CAPA_STATUS_ESCALATED and not is_submitted),
        'ratio': round(ratio, 4),
        'band': band,
        'tat_mark': tat_mark,
        'awaiting_coordinator_signoff': bool(
            ticket.status == CAPA_STATUS_ESCALATED and is_submitted
        ),
    }


def record_ticket_created(ticket: CapaTicket) -> CapaEvent:
    return CapaEvent.objects.create(
        ticket=ticket,
        actor_user_id=ticket.initiator_user_id,
        actor_username=ticket.initiator_username,
        actor_display_name=ticket.initiator_display_name,
        action='CREATED',
        from_status='',
        to_status=ticket.status,
        note=ticket.description,
        photo=ticket.before_photo,
        created_at=ticket.created_at,
    )


def _lock_ticket(ticket_id: int) -> CapaTicket:
    try:
        return (
            CapaTicket.objects.select_for_update()
            .select_related('zone', 'sub_line', 'before_photo')
            .get(pk=ticket_id)
        )
    except CapaTicket.DoesNotExist as exc:
        raise NotFound('Ticket not found.') from exc


@transaction.atomic
def submit_ticket_closure(
    ticket_id: int,
    *,
    photo_id,
    closure_notes: str,
    user,
    now=None,
) -> CapaTicket:
    ticket = _lock_ticket(ticket_id)
    require_scope(user, ticket.zone.code, ticket.shift)

    if ticket.status == CAPA_STATUS_OPEN:
        from_status = ticket.status
        to_status = CAPA_STATUS_PENDING_VERIFY
        action = 'SUBMIT_CLOSURE'
    elif ticket.status == CAPA_STATUS_ESCALATED:
        if ticket.after_submitted_at is not None and ticket.escalated_at is not None and ticket.after_submitted_at >= ticket.escalated_at:
            raise WorkflowConflictError('Manager closure proof has already been submitted and is awaiting coordinator sign-off.')
        from_status = ticket.status
        to_status = CAPA_STATUS_ESCALATED
        action = 'MANAGER_CLOSURE'
    else:
        raise WorkflowConflictError(f'Cannot submit closure photo when ticket status is {ticket.status}.')

    ensure_can_upload_after_photo(user, ticket)

    notes = str(closure_notes or '').strip()
    if len(notes) < 5:
        raise ValidationError({'closure_notes': 'Closure notes of at least 5 characters are required.'})

    after_photo = claim_photo(
        photo_id,
        user=user,
        zone=ticket.zone,
        expected_kind=PHOTO_KIND_AFTER,
    )

    now_utc = now or timezone.now()
    ticket.status = to_status
    ticket.after_photo = after_photo
    ticket.after_submitted_at = now_utc
    if from_status == CAPA_STATUS_OPEN:
        ticket.tl_submitted_at = now_utc
    ticket.after_uploaded_by_user_id = user.user_id
    ticket.after_uploaded_by_username = user.username
    ticket.after_uploaded_by_display_name = user.display_name
    ticket.closure_notes = notes
    ticket.save()

    CapaEvent.objects.create(
        ticket=ticket,
        actor_user_id=user.user_id,
        actor_username=user.username,
        actor_display_name=user.display_name,
        action=action,
        from_status=from_status,
        to_status=to_status,
        note=notes,
        photo=after_photo,
        created_at=now_utc,
    )
    return ticket


@transaction.atomic
def approve_ticket(ticket_id: int, *, note: str, user, now=None) -> CapaTicket:
    ticket = _lock_ticket(ticket_id)
    if ticket.status == CAPA_STATUS_ESCALATED:
        require_scope(user, ticket.zone.code)
    else:
        require_scope(user, ticket.zone.code, ticket.shift)

    if ticket.status == CAPA_STATUS_PENDING_VERIFY:
        ensure_can_verify_ticket(user, ticket)
        from_status = CAPA_STATUS_PENDING_VERIFY
        action = 'APPROVE'
    elif ticket.status == CAPA_STATUS_ESCALATED:
        ensure_can_verify_ticket(user, ticket)
        has_post_escalation_photo = (
            ticket.after_photo is not None
            and ticket.after_submitted_at is not None
            and ticket.escalated_at is not None
            and ticket.after_submitted_at >= ticket.escalated_at
            and CapaEvent.objects.filter(
                ticket=ticket,
                action='MANAGER_CLOSURE',
                created_at__gte=ticket.escalated_at,
            ).exists()
        )
        if not has_post_escalation_photo:
            raise WorkflowConflictError(
                'Coordinator sign-off requires a new after photo uploaded by the manager after escalation.'
            )
        from_status = CAPA_STATUS_ESCALATED
        action = 'COORDINATOR_APPROVE'
    else:
        raise WorkflowConflictError(f'Cannot approve ticket when status is {ticket.status}.')

    now_utc = now or timezone.now()
    clean_note = str(note or '').strip()
    ticket.status = CAPA_STATUS_CLOSED
    ticket.verified_at = now_utc
    ticket.verified_by_user_id = user.user_id
    ticket.verified_by_username = user.username
    ticket.verified_by_display_name = user.display_name
    ticket.verification_notes = clean_note
    ticket.save()

    CapaEvent.objects.create(
        ticket=ticket,
        actor_user_id=user.user_id,
        actor_username=user.username,
        actor_display_name=user.display_name,
        action=action,
        from_status=from_status,
        to_status=CAPA_STATUS_CLOSED,
        note=clean_note,
        photo=ticket.after_photo,
        created_at=now_utc,
    )
    return ticket


@transaction.atomic
def reject_ticket(ticket_id: int, *, reason: str, user, now=None) -> CapaTicket:
    ticket = _lock_ticket(ticket_id)
    if ticket.status == CAPA_STATUS_ESCALATED:
        require_scope(user, ticket.zone.code)
    else:
        require_scope(user, ticket.zone.code, ticket.shift)

    if ticket.status == CAPA_STATUS_PENDING_VERIFY:
        ensure_can_verify_ticket(user, ticket)
        from_status = CAPA_STATUS_PENDING_VERIFY
        to_status = CAPA_STATUS_OPEN
        action = 'REJECT'
    elif ticket.status == CAPA_STATUS_ESCALATED:
        ensure_can_verify_ticket(user, ticket)
        if ticket.after_submitted_at is None:
            raise WorkflowConflictError('Cannot reject an escalated ticket before manager closure submission.')
        from_status = CAPA_STATUS_ESCALATED
        to_status = CAPA_STATUS_ESCALATED
        action = 'COORDINATOR_REJECT'
    else:
        raise WorkflowConflictError(f'Cannot reject ticket when status is {ticket.status}.')

    clean_reason = str(reason or '').strip()
    if len(clean_reason) < 5:
        raise ValidationError({'reason': 'Rejection reason of at least 5 characters is required.'})

    now_utc = now or timezone.now()
    rejected_photo = ticket.after_photo
    ticket.status = to_status
    ticket.rework_count = (ticket.rework_count or 0) + 1
    ticket.after_photo = None
    ticket.after_submitted_at = None
    if from_status == CAPA_STATUS_PENDING_VERIFY:
        ticket.tl_submitted_at = None
    ticket.after_uploaded_by_user_id = None
    ticket.after_uploaded_by_username = ''
    ticket.after_uploaded_by_display_name = ''
    ticket.verification_notes = clean_reason
    ticket.save()

    CapaEvent.objects.create(
        ticket=ticket,
        actor_user_id=user.user_id,
        actor_username=user.username,
        actor_display_name=user.display_name,
        action=action,
        from_status=from_status,
        to_status=to_status,
        note=clean_reason,
        photo=rejected_photo,
        created_at=now_utc,
    )
    return ticket


@transaction.atomic
def escalate_ticket(
    ticket_id: int,
    *,
    reason: str,
    user=None,
    is_system: bool = False,
    from_verification_timeout: bool = False,
    now=None,
) -> CapaTicket:
    ticket = _lock_ticket(ticket_id)
    if not is_system:
        require_scope(user, ticket.zone.code, ticket.shift)

    if ticket.status not in {CAPA_STATUS_OPEN, CAPA_STATUS_PENDING_VERIFY}:
        raise WorkflowConflictError(f'Cannot escalate ticket when status is {ticket.status}.')

    if not is_system:
        ensure_can_escalate_ticket(user, ticket)

    clean_reason = str(reason or '').strip()
    if len(clean_reason) < 5:
        raise ValidationError({'reason': 'Escalation reason of at least 5 characters is required.'})

    now_utc = now or timezone.now()
    from_status = ticket.status
    actor_uid = None if is_system else user.user_id
    actor_username = 'system' if is_system else user.username
    actor_display = 'System Escalation' if is_system else user.display_name

    if from_verification_timeout and from_status == CAPA_STATUS_PENDING_VERIFY:
        ticket.tl_submitted_at = ticket.tl_submitted_at or ticket.after_submitted_at
        ticket.escalated_unverified_by_supervisor = True

    ticket.status = CAPA_STATUS_ESCALATED
    ticket.escalated_at = now_utc
    ticket.escalated_by_username = actor_username
    ticket.escalated_by_display_name = actor_display
    ticket.escalation_reason = clean_reason
    # Manager must upload a fresh post-escalation photo; prior photos remain in CapaEvent history
    ticket.after_photo = None
    ticket.after_submitted_at = None
    ticket.after_uploaded_by_user_id = None
    ticket.after_uploaded_by_username = ''
    ticket.after_uploaded_by_display_name = ''
    ticket.save()

    CapaEvent.objects.create(
        ticket=ticket,
        actor_user_id=actor_uid,
        actor_username=actor_username,
        actor_display_name=actor_display,
        action='SYSTEM_ESCALATE' if is_system else 'ESCALATE',
        from_status=from_status,
        to_status=CAPA_STATUS_ESCALATED,
        note=clean_reason,
        photo=None,
        created_at=now_utc,
    )
    return ticket
