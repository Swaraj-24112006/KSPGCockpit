"""Scoring, audit submission, and quick random ticket services."""

import uuid
from datetime import timedelta
from decimal import Decimal, ROUND_HALF_UP

from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from five_s.constants import SHIFT_CODES, normalize_factory_code
from five_s.models.audit import (
    AUDIT_TYPE_PLANNED,
    AUDIT_TYPE_RANDOM,
    CAPA_SOURCE_CRITICAL,
    CAPA_SOURCE_DEVIATION,
    CAPA_SOURCE_RANDOM_SPOT,
    CAPA_STATUS_OPEN,
    STATUS_AMBER,
    STATUS_GREEN,
    STATUS_RED,
    TIMING_MID_SHIFT,
    TIMING_SHIFT_END,
    TIMING_SHIFT_START,
    Audit,
    AuditItem,
    CapaTicket,
)
from five_s.models.master import (
    PILLAR_SET_IN_ORDER,
    PILLAR_SHINE,
    PILLAR_SORT,
    PILLAR_STANDARDIZE,
    PILLAR_SUSTAIN,
    ChecklistOption,
    ChecklistQuestion,
    SubLine,
    Zone,
)
from five_s.models.photo import (
    PHOTO_KIND_BEFORE,
    PHOTO_KIND_CRITICAL,
    PHOTO_KIND_OVERVIEW,
)
from five_s.models.schedule import OCC_COMPLETED, ScheduleOccurrence
from five_s.permissions import ensure_can_submit_audit, require_scope
from five_s.services.people import PeopleResolutionError, resolve_people
from five_s.services.photos import claim_photo
from five_s.services.time_utils import get_audit_date_for_shift
from five_s.services.workflow import WorkflowConflictError, record_ticket_created

CATEGORY_LABELS = {
    'CRITICAL_GATE': 'Critical Zero-Tolerance Gate',
    PILLAR_SORT: '1. Sort (Seiri)',
    PILLAR_SET_IN_ORDER: '2. Set in Order (Seiton)',
    PILLAR_SHINE: '3. Shine (Seiso)',
    PILLAR_STANDARDIZE: '4. Standardize (Seiketsu)',
    PILLAR_SUSTAIN: '5. Sustain (Shitsuke)',
}

VALID_TIMINGS = {TIMING_SHIFT_START, TIMING_SHIFT_END, TIMING_MID_SHIFT}
VALID_CATEGORIES = set(CATEGORY_LABELS.keys())


def compute_audit_percent(total_score: int, item_count: int) -> int:
    if item_count <= 0:
        raise ValidationError({'items': 'No active checklist questions are configured.'})
    max_points = Decimal(item_count * 5)
    raw = (Decimal(total_score) * Decimal(100)) / max_points
    return int(raw.quantize(Decimal('1'), rounding=ROUND_HALF_UP))


def compute_audit_status(effective_score_pct: int, critical_gate_passed: bool) -> str:
    if not critical_gate_passed or effective_score_pct < 75:
        return STATUS_RED
    if effective_score_pct >= 90:
        return STATUS_GREEN
    return STATUS_AMBER


def get_effective_questions_for_zone(zone: Zone) -> list[ChecklistQuestion]:
    globals_qs = ChecklistQuestion.objects.filter(zone__isnull=True, active=True).prefetch_related('options')
    overrides_qs = ChecklistQuestion.objects.filter(zone=zone, active=True).prefetch_related('options')
    override_by_code = {q.code: q for q in overrides_qs}
    merged: list[ChecklistQuestion] = []
    seen_codes: set[str] = set()
    for q in globals_qs.order_by('order', 'code'):
        merged.append(override_by_code.get(q.code, q))
        seen_codes.add(q.code)
    for code, q in override_by_code.items():
        if code not in seen_codes:
            merged.append(q)
    merged.sort(key=lambda item: (item.order, item.code))
    return merged


def _generate_code(prefix: str) -> str:
    return f'{prefix}-{uuid.uuid4().hex[:10].upper()}'


def _build_ticket_people_fields(people) -> dict:
    return {
        'assigned_owner_user_id': people.team_leader.user_id,
        'assigned_owner_username': people.team_leader.username,
        'assigned_owner_display_name': people.team_leader.display_name,
        'verifier_user_id': people.shift_supervisor.user_id,
        'verifier_username': people.shift_supervisor.username,
        'verifier_display_name': people.shift_supervisor.display_name,
        'mf_manager_user_id': people.mf_manager.user_id,
        'mf_manager_username': people.mf_manager.username,
        'mf_manager_display_name': people.mf_manager.display_name,
        'coordinator_user_id': people.coordinator.user_id,
        'coordinator_username': people.coordinator.username,
        'coordinator_display_name': people.coordinator.display_name,
    }


def _resolve_zone_and_subline(zone_code: str, sub_line_code: str) -> tuple[Zone, SubLine]:
    norm_zone = normalize_factory_code(zone_code)
    try:
        zone = Zone.objects.get(code=norm_zone, active=True)
    except Zone.DoesNotExist as exc:
        raise ValidationError({'zone': f'Unknown active zone "{zone_code}".'}) from exc

    try:
        sub_line = SubLine.objects.get(zone=zone, code=sub_line_code, active=True)
    except SubLine.DoesNotExist as exc:
        raise ValidationError({'sub_line': f'Unknown active sub-line "{sub_line_code}" in zone {zone.code}.'}) from exc

    return zone, sub_line


@transaction.atomic
def submit_audit(payload: dict, user, *, now=None) -> tuple[Audit, bool]:
    """Validate and store an audit, its items, and generated CAPA tickets atomically."""
    client_request_id = str(payload.get('client_request_id') or '').strip()
    if not client_request_id:
        raise ValidationError({'client_request_id': 'client_request_id is required for idempotent submission.'})

    existing = (
        Audit.objects.select_related('zone', 'sub_line', 'overview_photo', 'critical_gate_photo')
        .prefetch_related('items', 'tickets')
        .filter(auditor_username=user.username, client_request_id=client_request_id)
        .first()
    )
    if existing is not None:
        return existing, False

    audit_type = str(payload.get('audit_type') or '').strip().upper()
    if audit_type not in {AUDIT_TYPE_PLANNED, AUDIT_TYPE_RANDOM}:
        raise ValidationError({'audit_type': 'audit_type must be PLANNED or RANDOM.'})

    shift = str(payload.get('shift') or '').strip().upper()
    if shift not in SHIFT_CODES:
        raise ValidationError({'shift': 'shift must be A, B, or C.'})

    timing = str(payload.get('timing') or TIMING_MID_SHIFT).strip()
    if timing not in VALID_TIMINGS:
        raise ValidationError({'timing': f'Invalid timing "{timing}".'})

    zone, sub_line = _resolve_zone_and_subline(
        payload.get('zone', ''),
        payload.get('sub_line', ''),
    )

    now_utc = now or timezone.now()
    occurrence = None
    if audit_type == AUDIT_TYPE_PLANNED:
        occ_id = payload.get('schedule_occurrence_id')
        if not occ_id:
            raise ValidationError(
                {'schedule_occurrence_id': 'Planned audits must reference an open schedule_occurrence_id.'}
            )
        try:
            occurrence = (
                ScheduleOccurrence.objects.select_for_update()
                .select_related('schedule', 'schedule__zone', 'schedule__sub_line')
                .get(pk=occ_id)
            )
        except (ScheduleOccurrence.DoesNotExist, ValueError, TypeError) as exc:
            raise ValidationError({'schedule_occurrence_id': 'Schedule occurrence not found.'}) from exc

        if not occurrence.schedule.active:
            raise ValidationError({'schedule_occurrence_id': 'Cannot submit an audit against an inactive schedule.'})
        if occurrence.status == OCC_COMPLETED or occurrence.audit_id is not None:
            raise WorkflowConflictError('This scheduled audit occurrence has already been completed.')
        if occurrence.schedule.zone_id != zone.id or occurrence.schedule.sub_line_id != sub_line.id:
            raise ValidationError({'schedule_occurrence_id': 'Occurrence does not match the selected zone and sub-line.'})
        if occurrence.shift != shift:
            raise ValidationError({'schedule_occurrence_id': 'Occurrence shift does not match the audit shift.'})

        current_audit_date = get_audit_date_for_shift(shift, now_utc)
        if occurrence.due_date > current_audit_date:
            raise ValidationError(
                {
                    'schedule_occurrence_id': (
                        f'Cannot submit a planned audit before its scheduled due date ({occurrence.due_date.isoformat()}).'
                    )
                }
            )

        ensure_can_submit_audit(
            user,
            audit_type,
            zone.code,
            shift,
            schedule_auditor_username=occurrence.auditor_username,
        )
    else:
        ensure_can_submit_audit(user, audit_type, zone.code, shift)

    try:
        people = resolve_people(zone=zone, sub_line=sub_line, shift=shift)
    except PeopleResolutionError as exc:
        raise ValidationError({'assignments': str(exc)}) from exc

    critical_gate_passed = payload.get('critical_gate_passed')
    if not isinstance(critical_gate_passed, bool):
        raise ValidationError({'critical_gate_passed': 'critical_gate_passed must be a boolean.'})

    critical_gate_note = str(payload.get('critical_gate_note') or '').strip()
    critical_photo_id = payload.get('critical_gate_photo_id')
    if not critical_gate_passed:
        if len(critical_gate_note) < 5:
            raise ValidationError(
                {'critical_gate_note': 'A description of at least 5 characters is required when the gate fails.'}
            )
        if not critical_photo_id:
            raise ValidationError({'critical_gate_photo_id': 'A critical photo is required when the gate fails.'})

    raw_items = payload.get('items')
    if not isinstance(raw_items, list):
        raise ValidationError({'items': 'items must be a list of scored answers.'})

    active_questions = get_effective_questions_for_zone(zone)
    if not active_questions:
        raise ValidationError({'items': 'No active checklist questions exist for this zone.'})

    expected_by_id = {q.id: q for q in active_questions}
    submitted_by_id: dict[int, dict] = {}
    for entry in raw_items:
        if not isinstance(entry, dict):
            raise ValidationError({'items': 'Each item must be an object.'})
        try:
            q_id = int(entry.get('question_id'))
        except (TypeError, ValueError) as exc:
            raise ValidationError({'items': 'Each item must include an integer question_id.'}) from exc
        if q_id not in expected_by_id:
            raise ValidationError({'items': f'Question {q_id} is not active for zone {zone.code}.'})
        if q_id in submitted_by_id:
            raise ValidationError({'items': f'Duplicate answer for question {q_id}.'})
        submitted_by_id[q_id] = entry

    if set(submitted_by_id.keys()) != set(expected_by_id.keys()):
        missing = sorted(expected_by_id[qid].code for qid in set(expected_by_id.keys()) - set(submitted_by_id.keys()))
        raise ValidationError({'items': f'All active questions must be answered. Missing: {", ".join(missing)}.'})

    overview_photo = claim_photo(
        payload.get('overview_photo_id'),
        user=user,
        zone=zone,
        expected_kind=PHOTO_KIND_OVERVIEW,
    )

    critical_photo = None
    if not critical_gate_passed:
        critical_photo = claim_photo(
            critical_photo_id,
            user=user,
            zone=zone,
            expected_kind=PHOTO_KIND_CRITICAL,
        )

    validated_items = []
    total_score = 0
    for q in active_questions:
        entry = submitted_by_id[q.id]
        raw_score = entry.get('score')
        if isinstance(raw_score, bool) or not isinstance(raw_score, int) or not (1 <= raw_score <= 5):
            raise ValidationError({'items': f'Question {q.code} score must be an integer between 1 and 5.'})

        option = ChecklistOption.objects.filter(question=q, score=raw_score).first()
        option_label = option.label if option else str(raw_score)
        note = str(entry.get('note') or '').strip()
        before_photo = None
        if raw_score <= 3:
            if len(note) < 5:
                raise ValidationError(
                    {'items': f'Question {q.code} (score {raw_score}) requires a description of at least 5 characters.'}
                )
            before_photo_id = entry.get('before_photo_id')
            if not before_photo_id:
                raise ValidationError(
                    {'items': f'Question {q.code} (score {raw_score}) requires a before photo.'}
                )
            before_photo = claim_photo(
                before_photo_id,
                user=user,
                zone=zone,
                expected_kind=PHOTO_KIND_BEFORE,
            )

        total_score += raw_score
        validated_items.append((q, raw_score, option_label, note, before_photo))

    audit_date = get_audit_date_for_shift(shift, now_utc)
    raw_pct = compute_audit_percent(total_score, len(active_questions))
    status_val = compute_audit_status(raw_pct, critical_gate_passed)

    audit = Audit.objects.create(
        code=_generate_code('AUD'),
        date=audit_date,
        zone=zone,
        sub_line=sub_line,
        audit_type=audit_type,
        shift=shift,
        timing=timing,
        auditor_user_id=user.user_id,
        auditor_username=user.username,
        auditor_display_name=user.display_name,
        people_snapshot=people.as_dict(),
        overview_photo=overview_photo,
        critical_gate_passed=critical_gate_passed,
        critical_gate_note=critical_gate_note,
        critical_gate_photo=critical_photo,
        raw_score_pct=raw_pct,
        effective_score_pct=raw_pct,
        status=status_val,
        schedule_occurrence=occurrence,
        client_request_id=client_request_id,
        submitted_at=now_utc,
    )

    if occurrence is not None:
        occurrence.status = OCC_COMPLETED
        occurrence.audit = audit
        occurrence.updated_at = now_utc
        occurrence.save(update_fields=['status', 'audit', 'updated_at'])

    people_fields = _build_ticket_people_fields(people)
    if not critical_gate_passed and critical_photo is not None:
        gate_ticket = CapaTicket.objects.create(
            code=_generate_code('CAPA'),
            date=audit_date,
            zone=zone,
            sub_line=sub_line,
            audit=audit,
            audit_type=audit_type,
            shift=shift,
            source=CAPA_SOURCE_CRITICAL,
            category='CRITICAL_GATE',
            category_label=zone.critical_gate_title,
            score_given=0,
            description=critical_gate_note,
            initiator_user_id=user.user_id,
            initiator_username=user.username,
            initiator_display_name=user.display_name,
            target_tat_hours=2,
            target_closure_at=now_utc + timedelta(hours=2),
            created_at=now_utc,
            before_photo=critical_photo,
            status=CAPA_STATUS_OPEN,
            **people_fields,
        )
        record_ticket_created(gate_ticket)

    for q, score, option_label, note, before_photo in validated_items:
        AuditItem.objects.create(
            audit=audit,
            question=q,
            question_code=q.code,
            pillar=q.pillar,
            question_text_snapshot=q.text,
            score=score,
            option_label_snapshot=option_label,
            note=note,
            before_photo=before_photo,
        )
        if score <= 3 and before_photo is not None:
            target_hours = 4 if score <= 2 else 8
            dev_ticket = CapaTicket.objects.create(
                code=_generate_code('CAPA'),
                date=audit_date,
                zone=zone,
                sub_line=sub_line,
                audit=audit,
                audit_type=audit_type,
                shift=shift,
                source=CAPA_SOURCE_DEVIATION,
                category=q.pillar,
                category_label=f'{q.code} · {CATEGORY_LABELS.get(q.pillar, q.pillar)}',
                score_given=score,
                description=note,
                initiator_user_id=user.user_id,
                initiator_username=user.username,
                initiator_display_name=user.display_name,
                target_tat_hours=target_hours,
                target_closure_at=now_utc + timedelta(hours=target_hours),
                created_at=now_utc,
                before_photo=before_photo,
                status=CAPA_STATUS_OPEN,
                **people_fields,
            )
            record_ticket_created(dev_ticket)

    return audit, True


@transaction.atomic
def create_quick_ticket(payload: dict, user, *, now=None) -> tuple[CapaTicket, bool]:
    """Create a quick random spot ticket without an audit score."""
    client_request_id = str(payload.get('client_request_id') or '').strip() or None
    if client_request_id:
        existing = CapaTicket.objects.filter(
            initiator_username=user.username,
            client_request_id=client_request_id,
        ).first()
        if existing is not None:
            return existing, False

    shift = str(payload.get('shift') or '').strip().upper()
    if shift not in SHIFT_CODES:
        raise ValidationError({'shift': 'shift must be A, B, or C.'})

    zone, sub_line = _resolve_zone_and_subline(
        payload.get('zone', ''),
        payload.get('sub_line', ''),
    )
    require_scope(user, zone.code, shift)

    category = str(payload.get('category') or '').strip().upper()
    if category not in VALID_CATEGORIES:
        raise ValidationError({'category': f'Invalid category "{category}".'})

    description = str(payload.get('description') or '').strip()
    if len(description) < 5:
        raise ValidationError({'description': 'Description must be at least 5 characters.'})

    raw_hours = payload.get('target_tat_hours', 4)
    if isinstance(raw_hours, bool) or not isinstance(raw_hours, int) or not (1 <= raw_hours <= 24):
        raise ValidationError({'target_tat_hours': 'target_tat_hours must be an integer between 1 and 24.'})

    try:
        people = resolve_people(zone=zone, sub_line=sub_line, shift=shift)
    except PeopleResolutionError as exc:
        raise ValidationError({'assignments': str(exc)}) from exc

    before_photo = claim_photo(
        payload.get('before_photo_id'),
        user=user,
        zone=zone,
        expected_kind=PHOTO_KIND_BEFORE,
    )

    now_utc = now or timezone.now()
    ticket_date = get_audit_date_for_shift(shift, now_utc)
    ticket = CapaTicket.objects.create(
        code=_generate_code('CAPA'),
        date=ticket_date,
        zone=zone,
        sub_line=sub_line,
        audit=None,
        audit_type=AUDIT_TYPE_RANDOM,
        shift=shift,
        source=CAPA_SOURCE_RANDOM_SPOT,
        category=category,
        category_label=CATEGORY_LABELS[category],
        score_given=None,
        description=description,
        initiator_user_id=user.user_id,
        initiator_username=user.username,
        initiator_display_name=user.display_name,
        target_tat_hours=raw_hours,
        target_closure_at=now_utc + timedelta(hours=raw_hours),
        created_at=now_utc,
        before_photo=before_photo,
        status=CAPA_STATUS_OPEN,
        client_request_id=client_request_id,
        **_build_ticket_people_fields(people),
    )
    record_ticket_created(ticket)
    return ticket, True
