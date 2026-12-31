"""Aggregated weekly, monthly, and checkpoint 5S score analytics service."""

import calendar
import re
from collections import defaultdict
from datetime import date

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from five_s.constants import SCOPE_ALL, SHIFT_CODES, normalize_factory_code
from five_s.models.audit import AUDIT_TYPE_PLANNED, AUDIT_TYPE_RANDOM, Audit, AuditItem
from five_s.models.master import ChecklistQuestion, SubLine, Zone
from five_s.permissions import require_scope
from five_s.services.time_utils import to_local_dt

MONTH_RE = re.compile(r'^\d{4}-\d{2}$')
WEEK_KEYS = ('W1', 'W2', 'W3', 'W4', 'W5')

SUB_LINE_TARGETS = {'zero_pct': 70, 'hundred_pct': 90, 'two_hundred_pct': 92}
ZONE_TARGETS = {'zero_pct': 56, 'hundred_pct': 92, 'two_hundred_pct': 96}


def week_of_month_key(target_date: date) -> str:
    """Map day-of-month to W1..W5: 1-7 -> W1, 8-14 -> W2, 15-21 -> W3, 22-28 -> W4, 29-31 -> W5."""
    week_num = ((target_date.day - 1) // 7) + 1
    return f'W{week_num}'


def _mean_or_none(values: list[float | int]) -> float | None:
    if not values:
        return None
    return sum(values) / len(values)


def _round_or_none(value: float | None) -> float | None:
    if value is None:
        return None
    return round(value, 1)


def _parse_month_str(month_str: str | None, *, now=None) -> tuple[int, int, str]:
    cleaned = (month_str or '').strip()
    if not cleaned:
        local_today = to_local_dt(now or timezone.now()).date()
        return local_today.year, local_today.month, f'{local_today.year:04d}-{local_today.month:02d}'

    if not MONTH_RE.match(cleaned):
        raise ValidationError({'month': 'month must be YYYY-MM.'})
    year_str, mon_str = cleaned.split('-')
    year, month = int(year_str), int(mon_str)
    if not (1900 <= year <= 2100 and 1 <= month <= 12):
        raise ValidationError({'month': 'month must be YYYY-MM with a valid year and month.'})
    return year, month, f'{year:04d}-{month:02d}'


def _scope_mfs_list(user) -> list[str] | None:
    if SCOPE_ALL in user.five_s_mfs:
        return None
    return list(user.five_s_mfs)


def _scope_shifts_list(user) -> list[str] | None:
    if SCOPE_ALL in user.five_s_shifts:
        return None
    return list(user.five_s_shifts)


def build_dashboard_analytics(
    *,
    user,
    month_str: str | None = None,
    shift_filter: str | None = None,
    zone_filter: str | None = None,
    audit_type_filter: str | None = None,
    now=None,
) -> dict:
    """Compute bounded-query 5S analytics for weekly, monthly, and checkpoint charts."""
    year, month, normalized_month = _parse_month_str(month_str, now=now)

    shift_val = (shift_filter or SCOPE_ALL).strip().upper()
    if shift_val != SCOPE_ALL:
        if shift_val not in SHIFT_CODES:
            raise ValidationError({'shift': 'shift must be ALL, A, B, or C.'})
        if not user.has_shift_scope(shift_val):
            raise PermissionDenied(f'Shift {shift_val} is outside your scope.')

    raw_zone = (zone_filter or '').strip()
    if not raw_zone or raw_zone.upper() == SCOPE_ALL:
        zone_val = SCOPE_ALL
    else:
        zone_val = normalize_factory_code(raw_zone)
        require_scope(user, zone_val)

    audit_type_val = (audit_type_filter or SCOPE_ALL).strip().upper()
    if audit_type_val not in {SCOPE_ALL, AUDIT_TYPE_PLANNED, AUDIT_TYPE_RANDOM}:
        raise ValidationError({'audit_type': 'audit_type must be ALL, PLANNED, or RANDOM.'})

    mfs_scope = _scope_mfs_list(user)
    shifts_scope = _scope_shifts_list(user)

    zones_qs = Zone.objects.filter(active=True).order_by('id')
    sub_lines_qs = SubLine.objects.filter(active=True).select_related('zone').order_by('zone_id', 'id')
    audits_qs = Audit.objects.filter(date__year=year)

    if mfs_scope is not None:
        zones_qs = zones_qs.filter(code__in=mfs_scope)
        sub_lines_qs = sub_lines_qs.filter(zone__code__in=mfs_scope)
        audits_qs = audits_qs.filter(zone__code__in=mfs_scope)

    if zone_val != SCOPE_ALL:
        zones_qs = zones_qs.filter(code=zone_val)
        sub_lines_qs = sub_lines_qs.filter(zone__code=zone_val)
        audits_qs = audits_qs.filter(zone__code=zone_val)

    if shifts_scope is not None:
        audits_qs = audits_qs.filter(shift__in=shifts_scope)

    if shift_val != SCOPE_ALL:
        audits_qs = audits_qs.filter(shift=shift_val)

    if audit_type_val != SCOPE_ALL:
        audits_qs = audits_qs.filter(audit_type=audit_type_val)

    zones = list(zones_qs)
    if zone_val != SCOPE_ALL and not zones:
        raise ValidationError({'zone': f'Unknown active zone "{zone_filter}".'})

    sub_lines = list(sub_lines_qs)
    audit_rows = list(audits_qs.values_list('sub_line_id', 'zone_id', 'date', 'effective_score_pct'))

    # Collect scores keyed by (sub_line_id, month_num, week_key)
    scores_by_sl_month_week: dict[tuple[int, int, str], list[int]] = defaultdict(list)
    month_audit_counts_by_sl: dict[int, int] = defaultdict(int)
    for sl_id, _z_id, audit_date, eff_score in audit_rows:
        wk = week_of_month_key(audit_date)
        scores_by_sl_month_week[(sl_id, audit_date.month, wk)].append(eff_score)
        if audit_date.month == month:
            month_audit_counts_by_sl[sl_id] += 1

    # Helper: raw (unrounded) sub-line weekly & monthly values for any (sl_id, m_num)
    sub_lines_by_zone: dict[int, list[SubLine]] = defaultdict(list)
    for sl in sub_lines:
        sub_lines_by_zone[sl.zone_id].append(sl)

    def _raw_sl_weeks(sl_id: int, target_month: int) -> dict[str, float | None]:
        return {
            wk: _mean_or_none(scores_by_sl_month_week.get((sl_id, target_month, wk), []))
            for wk in WEEK_KEYS
        }

    def _raw_sl_month(sl_weeks: dict[str, float | None]) -> float | None:
        return _mean_or_none([v for v in sl_weeks.values() if v is not None])

    # 1. Weekly (selected month)
    weekly_sub_lines = []
    raw_sl_weeks_selected: list[dict[str, float | None]] = []
    raw_sl_months_selected: list[float] = []

    for sl in sub_lines:
        raw_weeks = _raw_sl_weeks(sl.id, month)
        raw_sl_weeks_selected.append(raw_weeks)
        raw_sl_m = _raw_sl_month(raw_weeks)
        if raw_sl_m is not None:
            raw_sl_months_selected.append(raw_sl_m)
        weekly_sub_lines.append({
            'zone': sl.zone.code,
            'zone_name': sl.zone.name,
            'code': sl.code,
            'name': sl.name,
            'weeks': {wk: _round_or_none(raw_weeks[wk]) for wk in WEEK_KEYS},
            'month_avg': _round_or_none(raw_sl_m),
            'audit_count': month_audit_counts_by_sl.get(sl.id, 0),
        })

    plant_weekly_raw = {
        wk: _mean_or_none([row[wk] for row in raw_sl_weeks_selected if row[wk] is not None])
        for wk in WEEK_KEYS
    }
    plant_month_raw = _mean_or_none(raw_sl_months_selected)

    # 2. Monthly (all 12 months of selected year)
    month_meta = [
        {
            'month': m,
            'key': f'{year:04d}-{m:02d}',
            'label': calendar.month_abbr[m],
        }
        for m in range(1, 13)
    ]

    monthly_zones = []
    raw_zone_months_by_m: dict[int, list[float]] = defaultdict(list)

    for z in zones:
        z_sub_lines = sub_lines_by_zone.get(z.id, [])
        z_months_out: dict[str, float | None] = {}
        z_raw_month_vals: list[float] = []

        for m in range(1, 13):
            m_key = f'{year:04d}-{m:02d}'
            sl_month_vals: list[float] = []
            for sl in z_sub_lines:
                sl_m = _raw_sl_month(_raw_sl_weeks(sl.id, m))
                if sl_m is not None:
                    sl_month_vals.append(sl_m)
            z_m_val = _mean_or_none(sl_month_vals)
            z_months_out[m_key] = _round_or_none(z_m_val)
            if z_m_val is not None:
                z_raw_month_vals.append(z_m_val)
                raw_zone_months_by_m[m].append(z_m_val)

        monthly_zones.append({
            'zone': z.code,
            'short_name': z.short_name,
            'name': z.name,
            'months': z_months_out,
            'year_avg': _round_or_none(_mean_or_none(z_raw_month_vals)),
        })

    plant_months_out: dict[str, float | None] = {}
    plant_raw_year_vals: list[float] = []
    for m in range(1, 13):
        m_key = f'{year:04d}-{m:02d}'
        pm_val = _mean_or_none(raw_zone_months_by_m.get(m, []))
        plant_months_out[m_key] = _round_or_none(pm_val)
        if pm_val is not None:
            plant_raw_year_vals.append(pm_val)

    # 3. Checkpoints (Q1..Q11 item score % for selected month and each week W1..W5)
    questions_filter = Q(zone__isnull=True)
    if zone_val != SCOPE_ALL:
        questions_filter = Q(zone__isnull=True) | Q(zone__code=zone_val)
    raw_questions = list(
        ChecklistQuestion.objects.filter(active=True)
        .filter(questions_filter)
        .select_related('zone')
        .order_by('order', 'code')
    )
    question_meta_by_code: dict[str, dict] = {}
    for q in raw_questions:
        # Prefer zone-specific question text when filtered to a single zone
        existing = question_meta_by_code.get(q.code)
        if existing is None or q.zone_id is not None:
            question_meta_by_code[q.code] = {
                'code': q.code,
                'pillar': q.pillar,
                'order': q.order,
                'text': q.text,
            }

    items_qs = AuditItem.objects.filter(audit__date__year=year, audit__date__month=month)
    if mfs_scope is not None:
        items_qs = items_qs.filter(audit__zone__code__in=mfs_scope)
    if zone_val != SCOPE_ALL:
        items_qs = items_qs.filter(audit__zone__code=zone_val)
    if shifts_scope is not None:
        items_qs = items_qs.filter(audit__shift__in=shifts_scope)
    if shift_val != SCOPE_ALL:
        items_qs = items_qs.filter(audit__shift=shift_val)
    if audit_type_val != SCOPE_ALL:
        items_qs = items_qs.filter(audit__audit_type=audit_type_val)

    cp_sum_month: dict[str, int] = defaultdict(int)
    cp_cnt_month: dict[str, int] = defaultdict(int)
    cp_sum_week: dict[str, dict[str, int]] = {wk: defaultdict(int) for wk in WEEK_KEYS}
    cp_cnt_week: dict[str, dict[str, int]] = {wk: defaultdict(int) for wk in WEEK_KEYS}

    for a_date, q_code, pillar, q_text_snap, score in items_qs.values_list(
        'audit__date',
        'question_code',
        'pillar',
        'question_text_snapshot',
        'score',
    ):
        if q_code not in question_meta_by_code:
            question_meta_by_code[q_code] = {
                'code': q_code,
                'pillar': pillar,
                'order': 999,
                'text': q_text_snap,
            }
        wk = week_of_month_key(a_date)
        cp_sum_month[q_code] += score
        cp_cnt_month[q_code] += 1
        cp_sum_week[wk][q_code] += score
        cp_cnt_week[wk][q_code] += 1

    ordered_questions = sorted(
        question_meta_by_code.values(),
        key=lambda item: (item['order'], item['code']),
    )

    def _cp_pct(total: int, count: int) -> float | None:
        if count <= 0:
            return None
        return round((total / (count * 5.0)) * 100.0, 1)

    cp_month_rows = [
        {
            'code': q['code'],
            'pct': _cp_pct(cp_sum_month[q['code']], cp_cnt_month[q['code']]),
            'count': cp_cnt_month[q['code']],
        }
        for q in ordered_questions
    ]
    cp_weeks_out = {
        wk: [
            {
                'code': q['code'],
                'pct': _cp_pct(cp_sum_week[wk][q['code']], cp_cnt_week[wk][q['code']]),
                'count': cp_cnt_week[wk][q['code']],
            }
            for q in ordered_questions
        ]
        for wk in WEEK_KEYS
    }

    return {
        'month': normalized_month,
        'year': year,
        'shift': shift_val,
        'zone': zone_val,
        'audit_type': audit_type_val,
        'targets': {
            'sub_line': dict(SUB_LINE_TARGETS),
            'zone': dict(ZONE_TARGETS),
        },
        'weekly': {
            'weeks': list(WEEK_KEYS),
            'sub_lines': weekly_sub_lines,
            'plant': {
                'weeks': {wk: _round_or_none(plant_weekly_raw[wk]) for wk in WEEK_KEYS},
                'month_avg': _round_or_none(plant_month_raw),
            },
        },
        'monthly': {
            'year': year,
            'months': month_meta,
            'zones': monthly_zones,
            'plant': {
                'months': plant_months_out,
                'year_avg': _round_or_none(_mean_or_none(plant_raw_year_vals)),
            },
        },
        'checkpoints': {
            'questions': ordered_questions,
            'month': cp_month_rows,
            'weeks': cp_weeks_out,
        },
    }

