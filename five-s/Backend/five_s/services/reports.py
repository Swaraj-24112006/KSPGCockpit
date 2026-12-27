"""Gemba override, scoped dashboard metrics, leaderboard, and CSV report services."""

import csv
import io
import uuid
from collections import defaultdict
from datetime import date, timedelta

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from five_s.constants import (
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    ROLE_TEAM_LEADER,
    SCOPE_ALL,
    SHIFT_CODES,
    normalize_factory_code,
)
from five_s.models.audit import (
    AUDIT_TYPE_PLANNED,
    AUDIT_TYPE_RANDOM,
    CAPA_SOURCE_GEMBA,
    CAPA_STATUS_CLOSED,
    CAPA_STATUS_ESCALATED,
    CAPA_STATUS_OPEN,
    CAPA_STATUS_PENDING_VERIFY,
    Audit,
    AuditItem,
    CapaTicket,
)
from five_s.models.gemba import GEMBA_CONFIRMED, GEMBA_MISMATCH, GembaOverride
from five_s.models.master import (
    PILLAR_SET_IN_ORDER,
    PILLAR_SHINE,
    PILLAR_SORT,
    PILLAR_STANDARDIZE,
    PILLAR_SUSTAIN,
    ShiftAssignment,
    SubLine,
    Zone,
)
from five_s.models.photo import PHOTO_KIND_OVERRIDE
from five_s.models.schedule import OCC_COMPLETED, OCC_OVERDUE, ScheduleOccurrence
from five_s.permissions import ensure_can_gemba_override
from five_s.services.audits import CATEGORY_LABELS, VALID_CATEGORIES, compute_audit_status
from five_s.services.people import PeopleResolutionError, resolve_people
from five_s.services.photos import claim_photo
from five_s.services.time_utils import get_current_shift_and_date, to_local_dt
from five_s.services.workflow import WorkflowConflictError, compute_ticket_tat, record_ticket_created

PILLARS_ORDERED = (
    PILLAR_SORT,
    PILLAR_SET_IN_ORDER,
    PILLAR_SHINE,
    PILLAR_STANDARDIZE,
    PILLAR_SUSTAIN,
)


@transaction.atomic
def submit_gemba_override(payload: dict, user, *, now=None) -> GembaOverride:
    """Create a Plant Head Gemba override, deducting 20 pts and raising a 4h ticket on mismatch."""
    client_request_id = str(payload.get('client_request_id') or '').strip()
    if not client_request_id:
        raise ValidationError({'client_request_id': 'client_request_id is required.'})

    if GembaOverride.objects.filter(
        plant_head_username=user.username,
        client_request_id=client_request_id,
    ).exists():
        raise WorkflowConflictError('Duplicate Gemba override request.')

    norm_zone = normalize_factory_code(payload.get('zone', ''))
    try:
        zone = Zone.objects.get(code=norm_zone, active=True)
    except Zone.DoesNotExist as exc:
        raise ValidationError({'zone': f'Unknown active zone "{payload.get("zone", "")}".'}) from exc

    ensure_can_gemba_override(user, zone.code)

    outcome = str(payload.get('outcome') or '').strip().upper()
    if outcome not in {GEMBA_CONFIRMED, GEMBA_MISMATCH}:
        raise ValidationError({'outcome': 'outcome must be CONFIRMED or MISMATCH_PENALTY.'})

    remarks = str(payload.get('remarks') or '').strip()
    if len(remarks) < 5:
        raise ValidationError({'remarks': 'Remarks of at least 5 characters are required.'})

    now_utc = now or timezone.now()
    current_shift, current_date = get_current_shift_and_date(now_utc)
    raw_date = payload.get('date')
    if raw_date:
        try:
            target_date = date.fromisoformat(str(raw_date))
        except ValueError as exc:
            raise ValidationError({'date': 'date must be YYYY-MM-DD.'}) from exc
    else:
        target_date = current_date

    latest_audit = (
        Audit.objects.select_for_update()
        .select_related('sub_line')
        .filter(zone=zone, date=target_date)
        .order_by('-submitted_at', '-id')
        .first()
    )

    if outcome == GEMBA_MISMATCH and latest_audit is not None:
        if GembaOverride.objects.filter(audit=latest_audit, outcome=GEMBA_MISMATCH).exists():
            raise WorkflowConflictError('A mismatch penalty override has already been recorded for this audit.')

    sub_line = None
    if payload.get('sub_line'):
        sub_line = SubLine.objects.filter(zone=zone, code=payload['sub_line'], active=True).first()
        if sub_line is None:
            raise ValidationError({'sub_line': f'Unknown sub-line "{payload["sub_line"]}" in {zone.code}.'})
    elif latest_audit is not None:
        sub_line = latest_audit.sub_line
    else:
        sub_line = SubLine.objects.filter(zone=zone, active=True).order_by('id').first()
        if sub_line is None:
            raise ValidationError({'zone': f'No active sub-line exists for zone {zone.code}.'})

    shift = str(payload.get('shift') or (latest_audit.shift if latest_audit else current_shift)).strip().upper()
    if shift not in SHIFT_CODES:
        raise ValidationError({'shift': 'shift must be A, B, or C.'})

    category = str(payload.get('category') or PILLAR_SHINE).strip().upper()
    if outcome == GEMBA_MISMATCH and category not in VALID_CATEGORIES:
        raise ValidationError({'category': f'Invalid category "{category}".'})

    try:
        people = resolve_people(zone=zone, sub_line=sub_line, shift=shift)
    except PeopleResolutionError as exc:
        raise ValidationError({'assignments': str(exc)}) from exc

    assignee_username = str(payload.get('assignee_username') or '').strip()
    if assignee_username:
        assigned = (
            ShiftAssignment.objects.filter(
                zone=zone,
                role=ROLE_TEAM_LEADER,
                shift__in=[shift, SCOPE_ALL],
                username=assignee_username,
                active=True,
            )
            .order_by('id')
            .first()
        )
        if assigned is None:
            raise ValidationError(
                {
                    'assignee_username': (
                        f'Assignee "{assignee_username}" must be an active team_leader '
                        f'assigned to zone {zone.code}, shift {shift}.'
                    )
                }
            )
        assignee_uid = assigned.user_id
        assignee_uname = assigned.username
        assignee_dname = assigned.display_name
    else:
        assignee_uid = people.team_leader.user_id
        assignee_uname = people.team_leader.username
        assignee_dname = people.team_leader.display_name

    counter_photo = claim_photo(
        payload.get('counter_photo_id'),
        user=user,
        zone=zone,
        expected_kind=PHOTO_KIND_OVERRIDE,
    )

    points_deducted = 0
    ticket = None
    if outcome == GEMBA_MISMATCH:
        points_deducted = 20
        if latest_audit is not None:
            latest_audit.effective_score_pct = max(0, latest_audit.effective_score_pct - 20)
            latest_audit.status = compute_audit_status(
                latest_audit.effective_score_pct,
                latest_audit.critical_gate_passed,
            )
            latest_audit.save(update_fields=['effective_score_pct', 'status'])

        ticket = CapaTicket.objects.create(
            code=f'CAPA-{uuid.uuid4().hex[:10].upper()}',
            date=target_date,
            zone=zone,
            sub_line=sub_line,
            audit=latest_audit,
            audit_type=AUDIT_TYPE_RANDOM,
            shift=shift,
            source=CAPA_SOURCE_GEMBA,
            category=category,
            category_label=CATEGORY_LABELS[category],
            score_given=1,
            description=f'[PLANT HEAD GEMBA OVERRIDE -20 PTS] {remarks}',
            initiator_user_id=user.user_id,
            initiator_username=user.username,
            initiator_display_name=user.display_name,
            assigned_owner_user_id=assignee_uid,
            assigned_owner_username=assignee_uname,
            assigned_owner_display_name=assignee_dname,
            verifier_user_id=people.shift_supervisor.user_id,
            verifier_username=people.shift_supervisor.username,
            verifier_display_name=people.shift_supervisor.display_name,
            mf_manager_user_id=people.mf_manager.user_id,
            mf_manager_username=people.mf_manager.username,
            mf_manager_display_name=people.mf_manager.display_name,
            coordinator_user_id=people.coordinator.user_id,
            coordinator_username=people.coordinator.username,
            coordinator_display_name=people.coordinator.display_name,
            target_tat_hours=4,
            target_closure_at=now_utc + timedelta(hours=4),
            created_at=now_utc,
            before_photo=counter_photo,
            status=CAPA_STATUS_OPEN,
        )
        record_ticket_created(ticket)

    return GembaOverride.objects.create(
        code=f'GMB-{uuid.uuid4().hex[:8].upper()}',
        zone=zone,
        sub_line=sub_line,
        date=target_date,
        shift=shift,
        audit=latest_audit,
        outcome=outcome,
        category=category if outcome == GEMBA_MISMATCH else '',
        points_deducted=points_deducted,
        counter_photo=counter_photo,
        remarks=remarks,
        plant_head_user_id=user.user_id,
        plant_head_username=user.username,
        plant_head_display_name=user.display_name,
        assignee_user_id=assignee_uid,
        assignee_username=assignee_uname,
        assignee_display_name=assignee_dname,
        ticket=ticket,
        client_request_id=client_request_id,
        created_at=now_utc,
    )


def _heat_band(score: float | None, gate_passed: bool) -> str:
    if score is None:
        return 'PENDING'
    if not gate_passed or score < 78:
        return 'CRITICAL'
    if score < 85:
        return 'WARNING'
    if score < 90:
        return 'WATCH'
    return 'OPTIMAL'


def _scope_mfs_list(user) -> list[str] | None:
    if SCOPE_ALL in user.five_s_mfs:
        return None
    return list(user.five_s_mfs)


def _scope_shifts_list(user) -> list[str] | None:
    if SCOPE_ALL in user.five_s_shifts:
        return None
    return list(user.five_s_shifts)


def build_dashboard_summary(*, user, target_date: date, shift_filter: str = 'ALL', now=None) -> dict:
    """Compute scoped floor map, heat map, trends, radar, and counts without N+1 queries."""
    now_utc = now or timezone.now()
    mfs_scope = _scope_mfs_list(user)
    shifts_scope = _scope_shifts_list(user)

    zones_qs = Zone.objects.filter(active=True).order_by('id')
    sub_lines_qs = SubLine.objects.filter(active=True).select_related('zone').order_by('zone_id', 'id')
    if mfs_scope is not None:
        zones_qs = zones_qs.filter(code__in=mfs_scope)
        sub_lines_qs = sub_lines_qs.filter(zone__code__in=mfs_scope)

    zones = list(zones_qs)
    sub_lines = list(sub_lines_qs)

    audits_qs = Audit.objects.filter(date=target_date).select_related('zone', 'sub_line').order_by('-submitted_at', '-id')
    tickets_qs = CapaTicket.objects.select_related('zone', 'sub_line').all()
    overrides_qs = GembaOverride.objects.filter(date=target_date).select_related('zone')
    occ_qs = ScheduleOccurrence.objects.filter(
        due_date__year=target_date.year,
        due_date__month=target_date.month,
    ).select_related('schedule', 'schedule__zone')

    if mfs_scope is not None:
        audits_qs = audits_qs.filter(zone__code__in=mfs_scope)
        tickets_qs = tickets_qs.filter(zone__code__in=mfs_scope)
        overrides_qs = overrides_qs.filter(zone__code__in=mfs_scope)
        occ_qs = occ_qs.filter(schedule__zone__code__in=mfs_scope)

    if shifts_scope is not None:
        audits_qs = audits_qs.filter(shift__in=shifts_scope)
        tickets_qs = tickets_qs.filter(shift__in=shifts_scope)
        overrides_qs = overrides_qs.filter(shift__in=shifts_scope)
        occ_qs = occ_qs.filter(shift__in=shifts_scope)

    if shift_filter and shift_filter != 'ALL':
        audits_qs = audits_qs.filter(shift=shift_filter)
        tickets_qs = tickets_qs.filter(shift=shift_filter)
        overrides_qs = overrides_qs.filter(shift=shift_filter)
        occ_qs = occ_qs.filter(shift=shift_filter)

    day_audits = list(audits_qs)
    all_tickets = list(tickets_qs)
    day_overrides = list(overrides_qs)
    month_occs = list(occ_qs)

    # Fetch all items for day's audits in 1 query for radar & pillar heat map
    audit_ids = [a.id for a in day_audits]
    audit_items = list(
        AuditItem.objects.filter(audit_id__in=audit_ids).select_related('audit', 'audit__zone')
    ) if audit_ids else []

    latest_by_sub_line: dict[int, Audit] = {}
    audits_by_zone: dict[int, list[Audit]] = defaultdict(list)
    for a in day_audits:
        audits_by_zone[a.zone_id].append(a)
        if a.sub_line_id not in latest_by_sub_line:
            latest_by_sub_line[a.sub_line_id] = a

    tickets_by_sub_line: dict[int, list[CapaTicket]] = defaultdict(list)
    tickets_by_zone: dict[int, list[CapaTicket]] = defaultdict(list)
    tat_by_ticket_id: dict[int, dict] = {}
    for t in all_tickets:
        tat_by_ticket_id[t.id] = compute_ticket_tat(t, now=now_utc)
        tickets_by_sub_line[t.sub_line_id].append(t)
        tickets_by_zone[t.zone_id].append(t)

    # Floor map & heat map cells
    floor_map = []
    cells_by_zone: dict[int, list[dict]] = defaultdict(list)
    for sl in sub_lines:
        latest = latest_by_sub_line.get(sl.id)
        sl_tickets = tickets_by_sub_line.get(sl.id, [])
        open_count = sum(1 for t in sl_tickets if t.status != CAPA_STATUS_CLOSED)
        escalated_count = sum(1 for t in sl_tickets if t.status == CAPA_STATUS_ESCALATED)
        tat_mark = (
            round(sum(tat_by_ticket_id[t.id]['tat_mark'] for t in sl_tickets) / len(sl_tickets), 2)
            if sl_tickets
            else None
        )
        audit_score = float(latest.effective_score_pct) if latest else None
        if audit_score is not None:
            combined_score = (
                round(audit_score * 0.7 + tat_mark * 0.3, 2)
                if tat_mark is not None
                else round(audit_score, 2)
            )
            gate_passed = latest.critical_gate_passed
            cell_status = latest.status
        else:
            combined_score = None
            gate_passed = True
            cell_status = 'PENDING'

        cell = {
            'zone': sl.zone.code,
            'sub_line': sl.code,
            'sub_line_name': sl.name,
            'map_rect': {'x': sl.map_x, 'y': sl.map_y, 'w': sl.map_w, 'h': sl.map_h},
            'audit_score': audit_score,
            'tat_mark': tat_mark,
            'combined_score': combined_score,
            'status': cell_status,
            'heat_band': _heat_band(combined_score, gate_passed),
            'critical_gate_passed': gate_passed,
            'open_tickets': open_count,
            'escalated_tickets': escalated_count,
            'latest_audit_id': (
                latest.id
                if latest
                and (
                    user.five_s_role in {ROLE_COORDINATOR, ROLE_PLANT_HEAD, ROLE_MF_MANAGER}
                    or latest.auditor_username == user.username
                )
                else None
            ),
            'latest_audit_type': latest.audit_type if latest else None,
        }
        floor_map.append(cell)
        cells_by_zone[sl.zone_id].append(cell)

    # Radar by 5S pillar (overall and per zone)
    pillar_scores_all: dict[str, list[int]] = defaultdict(list)
    pillar_scores_by_zone: dict[int, dict[str, list[int]]] = defaultdict(lambda: defaultdict(list))
    for item in audit_items:
        pillar_scores_all[item.pillar].append(item.score)
        pillar_scores_by_zone[item.audit.zone_id][item.pillar].append(item.score)

    radar = []
    for pillar in PILLARS_ORDERED:
        vals = pillar_scores_all.get(pillar, [])
        avg_score = round(sum(vals) / len(vals), 2) if vals else None
        pct = round((avg_score / 5.0) * 100.0, 1) if avg_score is not None else None
        radar.append({
            'pillar': pillar,
            'label': CATEGORY_LABELS[pillar],
            'avg_score': avg_score,
            'pct': pct,
            'sample_count': len(vals),
        })

    # Zone summary & heat map
    zone_summary = []
    heat_map = []
    for z in zones:
        z_audits = audits_by_zone.get(z.id, [])
        z_tickets = tickets_by_zone.get(z.id, [])
        z_cells = cells_by_zone.get(z.id, [])
        z_mismatches = sum(
            1 for o in day_overrides if o.zone_id == z.id and o.outcome == GEMBA_MISMATCH
        )
        gate_failed = any(not a.critical_gate_passed for a in z_audits)
        avg_audit = (
            round(sum(a.effective_score_pct for a in z_audits) / len(z_audits), 1)
            if z_audits
            else None
        )
        avg_tat = (
            round(sum(tat_by_ticket_id[t.id]['tat_mark'] for t in z_tickets) / len(z_tickets))
            if z_tickets
            else 100
        )
        combined = round(avg_audit * 0.7 + avg_tat * 0.3, 1) if avg_audit is not None else None
        if combined is None:
            z_status = 'PENDING'
        elif gate_failed or combined < 75:
            z_status = 'RED'
        elif combined >= 90:
            z_status = 'GREEN'
        else:
            z_status = 'AMBER'

        zone_summary.append({
            'zone': z.code,
            'short_name': z.short_name,
            'name': z.name,
            'is_esd_zone': z.is_esd_zone,
            'audit_count': len(z_audits),
            'planned_count': sum(1 for a in z_audits if a.audit_type == AUDIT_TYPE_PLANNED),
            'random_count': sum(1 for a in z_audits if a.audit_type == AUDIT_TYPE_RANDOM),
            'avg_audit': avg_audit,
            'avg_tat': avg_tat,
            'combined_score': combined,
            'open_count': sum(1 for t in z_tickets if t.status == CAPA_STATUS_OPEN),
            'pending_verify_count': sum(1 for t in z_tickets if t.status == CAPA_STATUS_PENDING_VERIFY),
            'escalated_count': sum(1 for t in z_tickets if t.status == CAPA_STATUS_ESCALATED),
            'mismatch_count': z_mismatches,
            'status': z_status,
        })

        z_pillars = {}
        for p in PILLARS_ORDERED:
            pvals = pillar_scores_by_zone[z.id].get(p, [])
            z_pillars[p] = round((sum(pvals) / len(pvals)) / 5.0 * 100.0, 1) if pvals else None

        heat_map.append({
            'zone': z.code,
            'name': z.name,
            'avg_score': avg_audit,
            'distribution': {
                'OPTIMAL': sum(1 for c in z_cells if c['heat_band'] == 'OPTIMAL'),
                'WATCH': sum(1 for c in z_cells if c['heat_band'] == 'WATCH'),
                'WARNING': sum(1 for c in z_cells if c['heat_band'] == 'WARNING'),
                'CRITICAL': sum(1 for c in z_cells if c['heat_band'] == 'CRITICAL'),
                'PENDING': sum(1 for c in z_cells if c['heat_band'] == 'PENDING'),
            },
            'pillar_pcts': z_pillars,
            'cells': z_cells,
        })

    # 14-day trend ending on target_date
    trend_start = target_date - timedelta(days=13)
    trend_qs = Audit.objects.filter(date__gte=trend_start, date__lte=target_date)
    if mfs_scope is not None:
        trend_qs = trend_qs.filter(zone__code__in=mfs_scope)
    if shifts_scope is not None:
        trend_qs = trend_qs.filter(shift__in=shifts_scope)
    if shift_filter and shift_filter != 'ALL':
        trend_qs = trend_qs.filter(shift=shift_filter)

    audits_by_day: dict[date, list[int]] = defaultdict(list)
    for d_val, eff in trend_qs.values_list('date', 'effective_score_pct'):
        audits_by_day[d_val].append(eff)

    trends = []
    for offset in range(14):
        d_val = trend_start + timedelta(days=offset)
        vals = audits_by_day.get(d_val, [])
        trends.append({
            'date': d_val.isoformat(),
            'audit_count': len(vals),
            'avg_score': round(sum(vals) / len(vals), 1) if vals else None,
        })

    valid_zone_scores = [z['combined_score'] for z in zone_summary if z['combined_score'] is not None]
    overall_plant_score = (
        round(sum(valid_zone_scores) / len(valid_zone_scores), 1)
        if valid_zone_scores
        else 0.0
    )
    avg_tat_mark = (
        round(sum(tat_by_ticket_id[t.id]['tat_mark'] for t in all_tickets) / len(all_tickets))
        if all_tickets
        else 100
    )
    planned_total = len(month_occs)
    planned_completed = sum(1 for o in month_occs if o.status == OCC_COMPLETED)
    overdue_schedules = sum(1 for o in month_occs if o.status == OCC_OVERDUE)

    return {
        'date': target_date.isoformat(),
        'shift': shift_filter or 'ALL',
        'counts': {
            'audits_today': len(day_audits),
            'planned_today': sum(1 for a in day_audits if a.audit_type == AUDIT_TYPE_PLANNED),
            'random_today': sum(1 for a in day_audits if a.audit_type == AUDIT_TYPE_RANDOM),
            'open_tickets': sum(1 for t in all_tickets if t.status == CAPA_STATUS_OPEN),
            'pending_verification_tickets': sum(1 for t in all_tickets if t.status == CAPA_STATUS_PENDING_VERIFY),
            'escalated_tickets': sum(1 for t in all_tickets if t.status == CAPA_STATUS_ESCALATED),
            'closed_tickets': sum(1 for t in all_tickets if t.status == CAPA_STATUS_CLOSED),
            'overdue_tickets': sum(1 for t in all_tickets if tat_by_ticket_id[t.id]['is_overdue']),
            'overdue_schedules': overdue_schedules,
            'planned_adherence_pct': round((planned_completed / planned_total) * 100) if planned_total else 100,
            'overall_plant_score': overall_plant_score,
            'avg_tat_mark': avg_tat_mark,
        },
        'floor_map': floor_map,
        'zone_summary': zone_summary,
        'heat_map': heat_map,
        'radar': radar,
        'trends': trends,
    }


def build_leaderboard(*, user, month_str: str | None = None, zone_filter: str = 'ALL', shift_filter: str = 'ALL', now=None) -> dict:
    """Compute monthly leaderboard by zone and by team leader (70% audit + 30% turnaround)."""
    now_utc = now or timezone.now()
    if month_str:
        try:
            year_str, mon_str = month_str.split('-')
            year, month = int(year_str), int(mon_str)
        except (ValueError, TypeError) as exc:
            raise ValidationError({'month': 'month must be YYYY-MM.'}) from exc
    else:
        local_today = to_local_dt(now_utc).date()
        year, month = local_today.year, local_today.month
        month_str = f'{year:04d}-{month:02d}'

    mfs_scope = _scope_mfs_list(user)
    shifts_scope = _scope_shifts_list(user)

    zones_qs = Zone.objects.filter(active=True).order_by('id')
    audits_qs = Audit.objects.filter(date__year=year, date__month=month).select_related('zone')
    tickets_qs = CapaTicket.objects.filter(date__year=year, date__month=month).select_related('zone')

    if mfs_scope is not None:
        zones_qs = zones_qs.filter(code__in=mfs_scope)
        audits_qs = audits_qs.filter(zone__code__in=mfs_scope)
        tickets_qs = tickets_qs.filter(zone__code__in=mfs_scope)

    if shifts_scope is not None:
        audits_qs = audits_qs.filter(shift__in=shifts_scope)
        tickets_qs = tickets_qs.filter(shift__in=shifts_scope)

    if zone_filter and zone_filter != 'ALL':
        norm = normalize_factory_code(zone_filter)
        audits_qs = audits_qs.filter(zone__code=norm)
        tickets_qs = tickets_qs.filter(zone__code=norm)

    if shift_filter and shift_filter != 'ALL':
        audits_qs = audits_qs.filter(shift=shift_filter)
        tickets_qs = tickets_qs.filter(shift=shift_filter)

    zones = list(zones_qs)
    audits = list(audits_qs)
    tickets = list(tickets_qs)

    audits_by_zone: dict[int, list[Audit]] = defaultdict(list)
    for a in audits:
        audits_by_zone[a.zone_id].append(a)

    tickets_by_zone: dict[int, list[CapaTicket]] = defaultdict(list)
    tat_by_id: dict[int, dict] = {}
    for t in tickets:
        tat_by_id[t.id] = compute_ticket_tat(t, now=now_utc)
        tickets_by_zone[t.zone_id].append(t)

    # Zone leaderboard
    zone_rows = []
    for z in zones:
        if zone_filter != 'ALL' and z.code != normalize_factory_code(zone_filter):
            continue
        za = audits_by_zone.get(z.id, [])
        zt = tickets_by_zone.get(z.id, [])
        if za:
            avg_audit = round(sum(a.effective_score_pct for a in za) / len(za), 2)
            avg_tat = round(sum(tat_by_id[t.id]['tat_mark'] for t in zt) / len(zt), 2) if zt else 100.0
            composite = round(avg_audit * 0.7 + avg_tat * 0.3, 2)
        else:
            avg_audit = None
            avg_tat = None
            composite = None

        zone_rows.append({
            'rank': None,
            'zone': z.code,
            'name': z.name,
            'is_esd_zone': z.is_esd_zone,
            'audit_count': len(za),
            'planned_audits': sum(1 for a in za if a.audit_type == AUDIT_TYPE_PLANNED),
            'random_audits': sum(1 for a in za if a.audit_type == AUDIT_TYPE_RANDOM),
            'ticket_count': len(zt),
            'closed_tickets': sum(1 for t in zt if t.status == CAPA_STATUS_CLOSED or t.after_submitted_at is not None),
            'avg_audit_pct': avg_audit,
            'avg_tat_score': avg_tat,
            'composite_score': composite,
        })

    ranked_zones = sorted(
        [r for r in zone_rows if r['composite_score'] is not None],
        key=lambda r: (-r['composite_score'], -r['avg_audit_pct'], r['zone']),
    )
    for idx, row in enumerate(ranked_zones, start=1):
        row['rank'] = idx
    unranked_zones = [r for r in zone_rows if r['composite_score'] is None]
    zone_rows_sorted = ranked_zones + unranked_zones

    # Team leader leaderboard (keyed by (zone_code, shift, team_leader_username))
    tl_audits: dict[tuple[str, str, str], list[Audit]] = defaultdict(list)
    tl_display: dict[tuple[str, str, str], str] = {}
    for a in audits:
        tl = (a.people_snapshot or {}).get('team_leader') or {}
        uname = tl.get('username') or ''
        if not uname:
            continue
        key = (a.zone.code, a.shift, uname)
        tl_audits[key].append(a)
        tl_display[key] = tl.get('display_name') or uname

    tl_tickets: dict[tuple[str, str, str], list[CapaTicket]] = defaultdict(list)
    for t in tickets:
        key = (t.zone.code, t.shift, t.assigned_owner_username)
        tl_tickets[key].append(t)

    # Also include active team_leader ShiftAssignments with 0 audits so UI sees unranked entries
    tl_assignments_qs = ShiftAssignment.objects.filter(role='team_leader', active=True).select_related('zone')
    if mfs_scope is not None:
        tl_assignments_qs = tl_assignments_qs.filter(zone__code__in=mfs_scope)
    if shifts_scope is not None:
        tl_assignments_qs = tl_assignments_qs.filter(shift__in=shifts_scope)
    for assign in tl_assignments_qs:
        if not assign.zone:
            continue
        if zone_filter != 'ALL' and assign.zone.code != normalize_factory_code(zone_filter):
            continue
        if shift_filter != 'ALL' and assign.shift != shift_filter:
            continue
        key = (assign.zone.code, assign.shift, assign.username)
        tl_display.setdefault(key, assign.display_name)
        tl_audits.setdefault(key, [])

    tl_rows = []
    for key, ta in tl_audits.items():
        z_code, sh, uname = key
        tt = tl_tickets.get(key, [])
        if ta:
            avg_audit = round(sum(a.effective_score_pct for a in ta) / len(ta), 2)
            avg_tat = round(sum(tat_by_id[t.id]['tat_mark'] for t in tt) / len(tt), 2) if tt else 100.0
            composite = round(avg_audit * 0.7 + avg_tat * 0.3, 2)
        else:
            avg_audit = None
            avg_tat = None
            composite = None

        tl_rows.append({
            'rank': None,
            'zone': z_code,
            'shift': sh,
            'username': uname,
            'display_name': tl_display[key],
            'audit_count': len(ta),
            'ticket_count': len(tt),
            'closed_tickets': sum(1 for t in tt if t.status == CAPA_STATUS_CLOSED or t.after_submitted_at is not None),
            'avg_audit_pct': avg_audit,
            'avg_tat_score': avg_tat,
            'composite_score': composite,
        })

    ranked_tls = sorted(
        [r for r in tl_rows if r['composite_score'] is not None],
        key=lambda r: (-r['composite_score'], -r['avg_audit_pct'], r['username']),
    )
    for idx, row in enumerate(ranked_tls, start=1):
        row['rank'] = idx
    unranked_tls = sorted(
        [r for r in tl_rows if r['composite_score'] is None],
        key=lambda r: (r['zone'], r['shift'], r['username']),
    )

    return {
        'month': month_str,
        'zones': zone_rows_sorted,
        'team_leaders': ranked_tls + unranked_tls,
    }


def neutralize_csv_cell(value) -> str:
    """Neutralize spreadsheet formula injection characters (=, +, -, @)."""
    text = '' if value is None else str(value)
    if text and text[0] in ('=', '+', '-', '@', '\t', '\r'):
        return f"'{text}"
    return text


def generate_daily_csv(*, user, target_date: date, shift_filter: str = 'ALL', now=None) -> str:
    now_utc = now or timezone.now()
    mfs_scope = _scope_mfs_list(user)
    shifts_scope = _scope_shifts_list(user)

    audits_qs = Audit.objects.filter(date=target_date).select_related('zone', 'sub_line').order_by('submitted_at')
    tickets_qs = CapaTicket.objects.filter(date=target_date).select_related('zone', 'sub_line').order_by('created_at')
    overrides_qs = GembaOverride.objects.filter(date=target_date).select_related('zone', 'sub_line').order_by('created_at')
    occ_qs = ScheduleOccurrence.objects.filter(due_date=target_date).select_related('schedule', 'schedule__zone', 'schedule__sub_line').order_by('due_time')

    if mfs_scope is not None:
        audits_qs = audits_qs.filter(zone__code__in=mfs_scope)
        tickets_qs = tickets_qs.filter(zone__code__in=mfs_scope)
        overrides_qs = overrides_qs.filter(zone__code__in=mfs_scope)
        occ_qs = occ_qs.filter(schedule__zone__code__in=mfs_scope)

    if shifts_scope is not None:
        audits_qs = audits_qs.filter(shift__in=shifts_scope)
        tickets_qs = tickets_qs.filter(shift__in=shifts_scope)
        overrides_qs = overrides_qs.filter(shift__in=shifts_scope)
        occ_qs = occ_qs.filter(shift__in=shifts_scope)

    if shift_filter and shift_filter != 'ALL':
        audits_qs = audits_qs.filter(shift=shift_filter)
        tickets_qs = tickets_qs.filter(shift=shift_filter)
        overrides_qs = overrides_qs.filter(shift=shift_filter)
        occ_qs = occ_qs.filter(shift=shift_filter)

    output = io.StringIO()
    writer = csv.writer(output)
    headers = [
        'SECTION',
        'RECORD_ID',
        'DATE',
        'ZONE',
        'SUB_LINE',
        'TYPE',
        'SHIFT',
        'ACTOR',
        'OWNER',
        'SCORE_OR_TAT',
        'STATUS',
        'REMARKS',
    ]
    writer.writerow(headers)

    def write_row(cells: list):
        writer.writerow([neutralize_csv_cell(c) for c in cells])

    for a in audits_qs:
        write_row([
            'AUDIT',
            a.code,
            a.date.isoformat(),
            a.zone.code,
            a.sub_line.code,
            a.audit_type,
            a.shift,
            a.auditor_display_name,
            (a.people_snapshot or {}).get('team_leader', {}).get('display_name', ''),
            f'{a.effective_score_pct}%',
            a.status,
            a.critical_gate_note or ('Gate passed' if a.critical_gate_passed else 'Gate failed'),
        ])

    for t in tickets_qs:
        tat = compute_ticket_tat(t, now=now_utc)
        write_row([
            'TICKET',
            t.code,
            t.date.isoformat(),
            t.zone.code,
            t.sub_line.code,
            t.source,
            t.shift,
            t.initiator_display_name,
            t.assigned_owner_display_name,
            f'{tat["tat_mark"]} ({tat["formatted_actual"]}/{tat["formatted_target"]})',
            t.status,
            t.escalation_reason or t.closure_notes or t.description,
        ])

    for o in overrides_qs:
        write_row([
            'GEMBA_OVERRIDE',
            o.code,
            o.date.isoformat(),
            o.zone.code,
            o.sub_line.code if o.sub_line else '',
            o.outcome,
            o.shift,
            o.plant_head_display_name,
            o.assignee_display_name,
            f'{o.points_deducted} pts deducted' if o.points_deducted else '0 pts deducted',
            o.outcome,
            o.remarks,
        ])

    for occ in occ_qs:
        write_row([
            'SCHEDULE',
            occ.schedule.code,
            occ.due_date.isoformat(),
            occ.schedule.zone.code,
            occ.schedule.sub_line.code,
            occ.schedule.frequency,
            occ.shift,
            occ.auditor_display_name,
            '',
            occ.due_time.strftime('%H:%M'),
            occ.status,
            f'Occurrence #{occ.id}',
        ])

    return '\ufeff' + output.getvalue()
