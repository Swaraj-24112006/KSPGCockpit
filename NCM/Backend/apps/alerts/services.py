from decimal import Decimal
from django.db import IntegrityError, transaction
from django.db.models import Count, Exists, OuterRef, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.alerts.models import NcmNotification, NotificationActionType, NotificationRead
from apps.common.context import NcmContext
from apps.common.models import NcmRole
from apps.common.services import log_audit
from apps.masterdata.models import CategoryAgeingThreshold
from apps.ncr.models import CftMessage, NcmItem, NcmStatus, SeverityLevel
from apps.ncr.scoping import scope_ncm_items_for_context


def emit_notification_with_status(
    *,
    plant_id: str,
    ncr_id: str,
    title: str,
    message: str,
    severity: str = "Major",
    target_role: str = NcmRole.NCM_COORDINATOR,
    action_type: str = "inspect",
    category: str = "",
    breached_threshold_hours: int | None = None,
    dedupe_key: str = "",
) -> tuple[NcmNotification, bool]:
    """Create a notification record idempotently when dedupe_key is provided."""
    clean_dedupe = dedupe_key.strip() if dedupe_key and dedupe_key.strip() else None
    defaults = {
        "plant_id": plant_id,
        "ncr_id": ncr_id,
        "title": title,
        "message": message,
        "severity": severity,
        "target_role": target_role,
        "action_type": action_type,
        "category": category,
        "breached_threshold_hours": breached_threshold_hours,
    }

    if clean_dedupe is not None:
        try:
            with transaction.atomic():
                obj, created = NcmNotification.objects.get_or_create(
                    dedupe_key=clean_dedupe,
                    defaults=defaults,
                )
                return obj, created
        except IntegrityError:
            existing = NcmNotification.objects.get(dedupe_key=clean_dedupe)
            return existing, False

    obj = NcmNotification.objects.create(dedupe_key=None, **defaults)
    return obj, True


def emit_notification(**kwargs) -> NcmNotification:
    obj, _ = emit_notification_with_status(**kwargs)
    return obj


def escalate_stagnant_item(
    *,
    item_pk: int,
    actor_id: int = 0,
    actor_username: str = "system:sla_monitor",
    actor_role: str = NcmRole.NCM_COORDINATOR,
    actor_department: str = "Quality Assurance",
    actor_plant_id: str = "",
    is_superadmin: bool = True,
    ip: str | None = None,
) -> tuple[NcmItem, bool]:
    """Port of escalateStagnantItem from NcmContext.tsx."""
    with transaction.atomic():
        item = get_object_or_404(
            NcmItem.objects.select_for_update(),
            pk=item_pk,
            active=True,
        )
        if not is_superadmin and actor_plant_id and str(item.plant_id) != str(actor_plant_id):
            raise PermissionDenied("Cannot escalate an NCR from another plant.")
        if item.status == NcmStatus.CLEARED_AND_ISSUED:
            return item, False

        already_escalated = item.urgent_escalated
        before = {
            "urgent_escalated": item.urgent_escalated,
            "version": item.version,
        }
        if not already_escalated:
            item.urgent_escalated = True
            item.version += 1
            item.save(update_fields=["urgent_escalated", "version", "updated_at"])

            CftMessage.objects.create(
                ncr_item=item,
                author_id=actor_id,
                author_username=actor_username,
                author_name=actor_username,
                role=actor_role,
                department=actor_department,
                message=(
                    "STAGNATION ESCALATION TRIGGERED: Product has exceeded quarantine "
                    "dwell threshold. Direct notification dispatched to Factory Operations "
                    "and Quality Leadership."
                ),
            )

            log_audit(
                entity_type="NcmItem",
                entity_id=item.ncr_number,
                action="STAGNATION_ESCALATED",
                actor_id=actor_id,
                actor_username=actor_username,
                before=before,
                after={
                    "urgent_escalated": item.urgent_escalated,
                    "version": item.version,
                },
                ip=ip,
            )

        emit_notification_with_status(
            plant_id=item.plant_id,
            ncr_id=item.ncr_number,
            title=f"URGENT ESCALATION: {item.ncr_number}",
            message=(
                "Product residence time exceeded quarantine threshold. "
                "Immediate disposition action required to prevent inventory stagnation."
            ),
            severity=SeverityLevel.CRITICAL,
            target_role="all",
            action_type=NotificationActionType.STAGNATION_ALERT,
            category=item.product_category,
            dedupe_key=f"notif-esc-{item.ncr_number}",
        )
        return item, not already_escalated


def evaluate_sla_thresholds(now=None) -> dict:
    """Evaluate open NCR items against CategoryAgeingThreshold and emit deduped alerts."""
    current_time = now or timezone.now()
    thresholds = {
        (t.plant_id, t.category_id): t
        for t in CategoryAgeingThreshold.objects.filter(
            active=True,
            auto_alert_enabled=True,
        )
    }
    open_items = list(
        NcmItem.objects.filter(active=True)
        .exclude(status=NcmStatus.CLEARED_AND_ISSUED)
        .only(
            "id",
            "ncr_number",
            "serial_number",
            "part_number",
            "part_name",
            "product_category",
            "plant_id",
            "quarantine_timestamp",
            "urgent_escalated",
            "status",
        )
    )

    warnings_created = 0
    criticals_created = 0
    escalated_count = 0

    for item in open_items:
        threshold = thresholds.get((item.plant_id, item.product_category))
        if threshold is None:
            continue

        dwell_hours = max(
            0.0,
            (current_time - item.quarantine_timestamp).total_seconds() / 3600.0,
        )

        if dwell_hours >= threshold.critical_hours:
            _, created = emit_notification_with_status(
                plant_id=item.plant_id,
                ncr_id=item.ncr_number,
                title=f"Custom SLA Breach: {item.product_category}",
                message=(
                    f"Product {item.serial_number} ({item.part_number} - {item.part_name}) "
                    f"has exceeded the {threshold.critical_hours}h critical threshold "
                    f"(Current Dwell: {dwell_hours:.1f}h)."
                ),
                severity=SeverityLevel.CRITICAL,
                target_role=threshold.target_role,
                action_type=NotificationActionType.CATEGORY_SLA_BREACH,
                category=item.product_category,
                breached_threshold_hours=threshold.critical_hours,
                dedupe_key=f"notif-crit-{item.ncr_number}-{threshold.critical_hours}",
            )
            if created:
                criticals_created += 1
            if not item.urgent_escalated:
                _, did_escalate = escalate_stagnant_item(item_pk=item.pk)
                if did_escalate:
                    escalated_count += 1
        elif dwell_hours >= threshold.warning_hours:
            _, created = emit_notification_with_status(
                plant_id=item.plant_id,
                ncr_id=item.ncr_number,
                title=f"Custom SLA Warning: {item.product_category}",
                message=(
                    f"Product {item.serial_number} ({item.part_number} - {item.part_name}) "
                    f"has exceeded the {threshold.warning_hours}h warning limit "
                    f"(Current Dwell: {dwell_hours:.1f}h)."
                ),
                severity=SeverityLevel.MAJOR,
                target_role=threshold.target_role,
                action_type=NotificationActionType.CATEGORY_SLA_BREACH,
                category=item.product_category,
                breached_threshold_hours=threshold.warning_hours,
                dedupe_key=f"notif-warn-{item.ncr_number}-{threshold.warning_hours}",
            )
            if created:
                warnings_created += 1

    return {
        "checked": len(open_items),
        "warnings_created": warnings_created,
        "criticals_created": criticals_created,
        "escalated": escalated_count,
    }


def _visible_notifications_queryset(ctx: NcmContext):
    qs = NcmNotification.objects.all()
    if not ctx.is_superadmin and ctx.plant_id:
        qs = qs.filter(plant_id=ctx.plant_id)
    qs = qs.filter(Q(target_role="all") | Q(target_role=ctx.ncm_role))
    if ctx.ncm_role == NcmRole.CFT_MEMBER:
        permitted_ncrs = scope_ncm_items_for_context(
            NcmItem.objects.filter(active=True),
            ctx,
        ).values_list("ncr_number", flat=True)
        qs = qs.filter(ncr_id__in=permitted_ncrs)
    elif ctx.ncm_role == NcmRole.QA:
        permitted_ncrs = scope_ncm_items_for_context(
            NcmItem.objects.filter(active=True),
            ctx,
        ).values_list("ncr_number", flat=True)
        qs = qs.filter(
            Q(target_role=NcmRole.QA) | Q(ncr_id__in=permitted_ncrs)
        )
    return qs


def _parse_iso_dt(raw: str):
    dt = parse_datetime(raw)
    if dt is None:
        return None
    return timezone.make_aware(dt) if timezone.is_naive(dt) else dt


def list_notifications(
    *,
    ctx: NcmContext,
    since: str | None = None,
    unread_only: bool = False,
    limit: int = 50,
) -> dict:
    """Return role-filtered notifications with per-user read state and cursor."""
    limit = max(1, min(limit, 200))
    qs = _visible_notifications_queryset(ctx).annotate(
        is_read=Exists(
            NotificationRead.objects.filter(
                notification_id=OuterRef("pk"),
                user_id=ctx.user_id,
            )
        )
    )
    if unread_only:
        qs = qs.filter(is_read=False)

    since_clean = (since or "").strip()
    if since_clean:
        if since_clean.isdigit():
            qs = qs.filter(id__gt=int(since_clean)).order_by("id")
        elif "|" in since_clean:
            ts_str, id_str = since_clean.split("|", 1)
            dt = _parse_iso_dt(ts_str)
            if dt is None or not id_str.isdigit():
                raise ValidationError({"since": "Invalid cursor format."})
            cid = int(id_str)
            qs = qs.filter(
                Q(created_at__gt=dt) | Q(created_at=dt, id__gt=cid)
            ).order_by("id")
        else:
            dt = _parse_iso_dt(since_clean)
            if dt is None:
                raise ValidationError({"since": "Invalid cursor format."})
            qs = qs.filter(created_at__gt=dt).order_by("id")
    else:
        qs = qs.order_by("-id")

    rows = list(qs[: limit + 1])
    has_more = len(rows) > limit
    rows = rows[:limit]

    if rows:
        max_id = max(r.pk for r in rows)
        next_cursor = str(max_id)
    else:
        next_cursor = since_clean or None

    return {
        "results": rows,
        "next_cursor": next_cursor,
        "has_more": has_more,
    }


def mark_notification_read(*, notification_id: int, ctx: NcmContext) -> NotificationRead:
    notif = get_object_or_404(_visible_notifications_queryset(ctx), pk=notification_id)
    receipt, _ = NotificationRead.objects.get_or_create(
        notification=notif,
        user_id=ctx.user_id,
    )
    return receipt


def mark_all_notifications_read(*, ctx: NcmContext) -> int:
    unread_ids = list(
        _visible_notifications_queryset(ctx)
        .annotate(
            is_read=Exists(
                NotificationRead.objects.filter(
                    notification_id=OuterRef("pk"),
                    user_id=ctx.user_id,
                )
            )
        )
        .filter(is_read=False)
        .values_list("id", flat=True)
    )
    if not unread_ids:
        return 0
    NotificationRead.objects.bulk_create(
        [NotificationRead(notification_id=nid, user_id=ctx.user_id) for nid in unread_ids],
        ignore_conflicts=True,
    )
    return len(unread_ids)


def get_dashboard_stats(*, ctx: NcmContext) -> dict:
    """Port of getAgeingStats + status counts and SLA breach counts."""
    base_qs = scope_ncm_items_for_context(NcmItem.objects.filter(active=True), ctx)

    counts_by_status = {status_val: 0 for status_val in NcmStatus.values}
    for row in base_qs.values("status").annotate(total=Count("id")):
        counts_by_status[row["status"]] = row["total"]

    threshold_qs = CategoryAgeingThreshold.objects.filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        threshold_qs = threshold_qs.filter(plant_id=ctx.plant_id)
    thresholds = {(t.plant_id, t.category_id): t for t in threshold_qs}

    now = timezone.now()
    fresh_count = 0
    review_count = 0
    warning_count = 0
    stagnant_count = 0
    sla_warning_count = 0
    sla_critical_count = 0
    urgent_escalated_count = 0
    total_value = Decimal("0.00")
    total_hours = 0.0
    total_active_count = 0

    open_rows = (
        base_qs.exclude(status=NcmStatus.CLEARED_AND_ISSUED)
        .only(
            "id",
            "plant_id",
            "product_category",
            "quarantine_timestamp",
            "unit_value_usd",
            "urgent_escalated",
        )
    )
    for item in open_rows:
        total_active_count += 1
        hours = max(0.0, (now - item.quarantine_timestamp).total_seconds() / 3600.0)
        total_hours += hours
        total_value += item.unit_value_usd or Decimal("0.00")
        if item.urgent_escalated:
            urgent_escalated_count += 1

        if hours < 4:
            fresh_count += 1
        elif hours <= 24:
            review_count += 1
        elif hours <= 48:
            warning_count += 1
        else:
            stagnant_count += 1

        threshold = thresholds.get((item.plant_id, item.product_category))
        if threshold is not None:
            if hours >= threshold.critical_hours:
                sla_critical_count += 1
            elif hours >= threshold.warning_hours:
                sla_warning_count += 1

    avg_ageing_hours = round(
        total_hours / total_active_count if total_active_count > 0 else 0.0,
        2,
    )

    return {
        "counts_by_status": counts_by_status,
        "total_active_count": total_active_count,
        "fresh_count": fresh_count,
        "review_count": review_count,
        "warning_count": warning_count,
        "stagnant_count": stagnant_count,
        "sla_warning_count": sla_warning_count,
        "sla_critical_count": sla_critical_count,
        "urgent_escalated_count": urgent_escalated_count,
        "avg_ageing_hours": avg_ageing_hours,
        "total_value_at_risk_usd": str(total_value.quantize(Decimal("0.01"))),
    }


def list_change_events(
    *,
    ctx: NcmContext,
    since: str | None = None,
    limit: int = 100,
) -> dict:
    """Lightweight change feed for 5-10s frontend polling without WebSockets."""
    limit = max(1, min(limit, 500))
    qs = scope_ncm_items_for_context(NcmItem.objects.filter(active=True), ctx).only(
        "id",
        "ncr_number",
        "status",
        "version",
        "urgent_escalated",
        "updated_at",
    )

    since_clean = (since or "").strip()
    if since_clean:
        if "|" in since_clean:
            ts_str, id_str = since_clean.split("|", 1)
            dt = _parse_iso_dt(ts_str)
            if dt is None or not id_str.isdigit():
                raise ValidationError({"since": "Invalid cursor format."})
            cid = int(id_str)
            qs = qs.filter(Q(updated_at__gt=dt) | Q(updated_at=dt, id__gt=cid))
        else:
            dt = _parse_iso_dt(since_clean)
            if dt is None:
                raise ValidationError({"since": "Invalid cursor format."})
            qs = qs.filter(updated_at__gt=dt)

    rows = list(qs.order_by("updated_at", "id")[: limit + 1])
    has_more = len(rows) > limit
    rows = rows[:limit]

    events = [
        {
            "id": row.pk,
            "ncr_number": row.ncr_number,
            "status": row.status,
            "version": row.version,
            "urgent_escalated": row.urgent_escalated,
            "updated_at": row.updated_at.isoformat(),
        }
        for row in rows
    ]
    next_cursor = (
        f"{rows[-1].updated_at.isoformat()}|{rows[-1].pk}"
        if rows
        else (since_clean or None)
    )
    return {
        "events": events,
        "next_cursor": next_cursor,
        "has_more": has_more,
    }
