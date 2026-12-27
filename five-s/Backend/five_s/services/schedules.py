"""Schedule occurrence generation, overdue marking, and automatic escalation jobs."""

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from five_s.constants import SHIFT_A, SHIFT_B, SHIFT_C, SHIFT_CODES
from five_s.models.audit import CAPA_STATUS_OPEN, CAPA_STATUS_PENDING_VERIFY, CapaTicket
from five_s.models.schedule import (
    FREQ_BI_WEEKLY,
    FREQ_DAILY,
    FREQ_SHIFT_WISE,
    FREQ_WEEKLY,
    OCC_COMPLETED,
    OCC_DUE_TODAY,
    OCC_OVERDUE,
    OCC_UPCOMING,
    AuditSchedule,
    ScheduleOccurrence,
)
from five_s.services.time_utils import (
    get_current_shift_and_date,
    get_local_tz,
    get_shift_end_utc,
    to_local_dt,
)
from five_s.services.workflow import escalate_ticket

SHIFT_DEFAULT_DUE_TIMES = {
    SHIFT_A: time(7, 30),
    SHIFT_B: time(15, 30),
    SHIFT_C: time(23, 30),
}


def compute_due_at_utc(due_date: date, due_time: time, shift: str) -> datetime:
    """Convert operational (due_date, due_time, shift) in Asia/Kolkata into UTC."""
    tz = get_local_tz()
    actual_date = due_date
    if shift == SHIFT_C and due_time < time(6, 0):
        actual_date = due_date + timedelta(days=1)
    local_dt = datetime.combine(actual_date, due_time, tzinfo=tz)
    return local_dt.astimezone(ZoneInfo('UTC'))


def _shifts_and_times_for_schedule(schedule: AuditSchedule) -> list[tuple[str, time]]:
    if schedule.frequency == FREQ_SHIFT_WISE:
        result = []
        for s in SHIFT_CODES:
            if schedule.shift == s:
                result.append((s, schedule.due_time))
            else:
                result.append((s, SHIFT_DEFAULT_DUE_TIMES[s]))
        return result
    target_shift = schedule.shift if schedule.shift in SHIFT_CODES else SHIFT_A
    return [(target_shift, schedule.due_time)]


def _schedule_matches_day(schedule: AuditSchedule, day: date) -> bool:
    if day < schedule.start_date:
        return False
    delta = (day - schedule.start_date).days
    if schedule.frequency in {FREQ_SHIFT_WISE, FREQ_DAILY}:
        return True
    if schedule.frequency == FREQ_WEEKLY:
        return delta % 7 == 0
    if schedule.frequency == FREQ_BI_WEEKLY:
        return delta % 14 == 0
    return False


def _desired_occurrence_status(due_date: date, due_at: datetime, *, now_utc: datetime, current_audit_date: date) -> str:
    if now_utc > due_at:
        return OCC_OVERDUE
    if due_date <= current_audit_date:
        return OCC_DUE_TODAY
    return OCC_UPCOMING


@transaction.atomic
def generate_occurrences(*, now: datetime | None = None, days: int = 14, schedules_qs=None) -> int:
    """Generate ScheduleOccurrence rows for active schedules over the next `days` days."""
    now_utc = now or timezone.now()
    local_today = to_local_dt(now_utc).date()
    _, current_audit_date = get_current_shift_and_date(now_utc)
    base_today = min(local_today, current_audit_date)
    end_day = local_today + timedelta(days=max(1, days) - 1)

    created_count = 0
    schedules = (
        schedules_qs
        if schedules_qs is not None
        else AuditSchedule.objects.filter(active=True)
    ).select_related('zone', 'sub_line')
    for schedule in schedules:
        if not schedule.active:
            continue
        start_day = (
            schedule.generated_through + timedelta(days=1)
            if schedule.generated_through is not None
            else base_today
        )
        total_days = (end_day - start_day).days + 1
        if total_days > 0:
            for offset in range(total_days):
                day = start_day + timedelta(days=offset)
                if not _schedule_matches_day(schedule, day):
                    continue
                for occ_shift, occ_due_time in _shifts_and_times_for_schedule(schedule):
                    due_at = compute_due_at_utc(day, occ_due_time, occ_shift)
                    initial_status = _desired_occurrence_status(
                        day, due_at, now_utc=now_utc, current_audit_date=current_audit_date
                    )
                    _, created = ScheduleOccurrence.objects.get_or_create(
                        schedule=schedule,
                        due_date=day,
                        shift=occ_shift,
                        defaults={
                            'due_time': occ_due_time,
                            'due_at': due_at,
                            'status': initial_status,
                            'updated_at': now_utc,
                            'auditor_user_id': schedule.auditor_user_id,
                            'auditor_username': schedule.auditor_username,
                            'auditor_display_name': schedule.auditor_display_name,
                        },
                    )
                    if created:
                        created_count += 1
        if schedule.generated_through is None or end_day > schedule.generated_through:
            schedule.generated_through = end_day
            schedule.save(update_fields=['generated_through'])
    return created_count


@transaction.atomic
def prune_future_uncompleted_occurrences(schedule: AuditSchedule, *, now: datetime | None = None) -> int:
    """Delete uncompleted occurrences for `schedule` not yet overdue (keep COMPLETED & OVERDUE/past-due)."""
    now_utc = now or timezone.now()
    deleted_count, _ = (
        ScheduleOccurrence.objects.filter(schedule=schedule, due_at__gte=now_utc)
        .exclude(status__in=[OCC_COMPLETED, OCC_OVERDUE])
        .delete()
    )
    return deleted_count


@transaction.atomic
def reassign_uncompleted_occurrences(schedule: AuditSchedule) -> int:
    """Propagate schedule auditor changes to uncompleted occurrences without altering completed history."""
    return (
        ScheduleOccurrence.objects.filter(schedule=schedule)
        .exclude(status=OCC_COMPLETED)
        .update(
            auditor_user_id=schedule.auditor_user_id,
            auditor_username=schedule.auditor_username,
            auditor_display_name=schedule.auditor_display_name,
        )
    )


@transaction.atomic
def mark_overdue(*, now: datetime | None = None) -> int:
    """Refresh non-completed occurrence statuses relative to `now`."""
    now_utc = now or timezone.now()
    _, current_audit_date = get_current_shift_and_date(now_utc)

    updated = 0
    qs = ScheduleOccurrence.objects.select_for_update().exclude(status=OCC_COMPLETED)
    for occ in qs:
        desired = _desired_occurrence_status(
            occ.due_date, occ.due_at, now_utc=now_utc, current_audit_date=current_audit_date
        )
        if occ.status != desired:
            occ.status = desired
            occ.updated_at = now_utc
            occ.save(update_fields=['status', 'updated_at'])
            updated += 1
    return updated


def escalate_overdue(*, now: datetime | None = None) -> int:
    """Escalate overdue OPEN_PENDING_CLOSURE and unverified PENDING_VERIFICATION tickets after shift end."""
    now_utc = now or timezone.now()
    escalated_count = 0

    open_candidates = (
        CapaTicket.objects.filter(status=CAPA_STATUS_OPEN, target_closure_at__lt=now_utc)
        .select_related('zone')
        .order_by('id')
    )
    for ticket in open_candidates:
        shift_end = get_shift_end_utc(ticket.date, ticket.shift)
        if now_utc > shift_end and now_utc > ticket.target_closure_at:
            escalate_ticket(
                ticket.id,
                reason=(
                    f'Auto-escalated by system after Shift {ticket.shift} ended '
                    f'and target TAT ({ticket.target_tat_hours}h) expired.'
                ),
                is_system=True,
                now=now_utc,
            )
            escalated_count += 1

    grace_hours = float(getattr(settings, 'FIVE_S_VERIFY_GRACE_HOURS', 2))
    grace_delta = timedelta(hours=grace_hours)
    pending_cutoff = now_utc - grace_delta
    verify_candidates = (
        CapaTicket.objects.filter(
            status=CAPA_STATUS_PENDING_VERIFY,
            after_submitted_at__isnull=False,
            after_submitted_at__lt=pending_cutoff,
        )
        .select_related('zone')
        .order_by('id')
    )
    for ticket in verify_candidates:
        shift_end = get_shift_end_utc(ticket.date, ticket.shift)
        if now_utc > shift_end and now_utc > (ticket.after_submitted_at + grace_delta):
            escalate_ticket(
                ticket.id,
                reason=(
                    f'Auto-escalated by system: Shift {ticket.shift} Supervisor did not verify '
                    f'within {grace_hours:g}h grace period after Shift {ticket.shift} ended.'
                ),
                is_system=True,
                from_verification_timeout=True,
                now=now_utc,
            )
            escalated_count += 1

    return escalated_count
