"""Shift and date utilities using Asia/Kolkata local time while storing UTC."""

from datetime import date, datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.utils import timezone

from five_s.constants import SHIFT_A, SHIFT_B, SHIFT_C, SHIFT_CODES


def get_local_tz() -> ZoneInfo:
    return ZoneInfo(getattr(settings, 'FIVE_S_LOCAL_TZ', 'Asia/Kolkata'))


def to_local_dt(dt: datetime | None = None) -> datetime:
    base = dt or timezone.now()
    if timezone.is_naive(base):
        base = timezone.make_aware(base, ZoneInfo('UTC'))
    return base.astimezone(get_local_tz())


def get_current_shift_and_date(dt: datetime | None = None) -> tuple[str, date]:
    """Return (shift_code, audit_date) in Asia/Kolkata; Shift C 00:00-05:59 uses prior day."""
    local_dt = to_local_dt(dt)
    minutes = local_dt.hour * 60 + local_dt.minute
    if 360 <= minutes < 870:
        return SHIFT_A, local_dt.date()
    if 870 <= minutes < 1350:
        return SHIFT_B, local_dt.date()
    if minutes >= 1350:
        return SHIFT_C, local_dt.date()
    return SHIFT_C, local_dt.date() - timedelta(days=1)


def get_audit_date_for_shift(shift: str, dt: datetime | None = None) -> date:
    """Return operational audit date for a shift in Asia/Kolkata."""
    clean_shift = str(shift or '').strip().upper()
    if clean_shift not in SHIFT_CODES:
        raise ValueError(f'Invalid shift "{shift}".')
    local_dt = to_local_dt(dt)
    minutes = local_dt.hour * 60 + local_dt.minute
    if clean_shift == SHIFT_C and minutes < 360:
        return local_dt.date() - timedelta(days=1)
    return local_dt.date()


def get_shift_end_utc(audit_date: date, shift: str) -> datetime:
    """Return the UTC timestamp when the given shift on audit_date ends."""
    tz = get_local_tz()
    clean_shift = str(shift or '').strip().upper()
    if clean_shift == SHIFT_A:
        local_end = datetime.combine(audit_date, time(14, 30), tzinfo=tz)
    elif clean_shift == SHIFT_B:
        local_end = datetime.combine(audit_date, time(22, 30), tzinfo=tz)
    elif clean_shift == SHIFT_C:
        local_end = datetime.combine(audit_date + timedelta(days=1), time(6, 0), tzinfo=tz)
    else:
        raise ValueError(f'Invalid shift "{shift}".')
    return local_end.astimezone(ZoneInfo('UTC'))
