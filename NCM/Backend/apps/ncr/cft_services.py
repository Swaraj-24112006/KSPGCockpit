import hashlib
import os
import uuid
from decimal import Decimal
from django.conf import settings
from django.core.files.base import ContentFile
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.alerts.services import emit_notification
from apps.common.context import NcmContext
from apps.common.models import NcmRole, NcmRoleAssignment
from apps.common.services import log_audit
from apps.ncr import services as ncr_services
from apps.ncr.models import (
    DispositionType,
    FinalDisposition,
    NcmCftActionItem,
    NcmCftAssignment,
    NcmCftEvidence,
    NcmCftMeeting,
    NcmItem,
    NcmStatus,
    QualitySignOff,
)
from apps.ncr.scoping import CFT_EDITABLE_STATUSES, require_assigned_cft_member

MAX_EVIDENCE_BYTES = 5 * 1024 * 1024  # 5 MiB


def _ensure_cft_editable_status(item: NcmItem) -> None:
    if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
        raise PermissionDenied("CFT records are immutable after QA approval.")
    if item.status not in CFT_EDITABLE_STATUSES:
        raise ncr_services.InvalidTransitionError(
            detail={
                "detail": (
                    f"{item.ncr_number} is currently in status '{item.status}' "
                    f"and cannot be modified by CFT unless in CFT review or returned by QA."
                ),
                "current_status": item.status,
            }
        )


def assign_cft_members(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Assign active CFT Members to an NCM case (NCM Coordinator only)."""
    if ctx.ncm_role != NcmRole.NCM_COORDINATOR:
        raise PermissionDenied("Only NCM Coordinator may assign CFT members.")

    members = data["members"]
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data.get("version"),
        )
        if item.status not in CFT_EDITABLE_STATUSES:
            raise ncr_services.InvalidTransitionError(
                detail={
                    "detail": (
                        f"Cannot assign CFT members when {item.ncr_number} "
                        f"is in status '{item.status}'."
                    ),
                    "current_status": item.status,
                }
            )

        before = ncr_services._snapshot_ncm_item(item)
        previous_user_ids = list(
            NcmCftAssignment.objects.filter(ncr_item=item, active=True).values_list(
                "user_id", flat=True
            )
        )

        validated_members = []
        seen_ids: set[int] = set()
        for entry in members:
            uid = int(entry["user_id"])
            if uid in seen_ids:
                continue
            seen_ids.add(uid)
            role_row = NcmRoleAssignment.objects.filter(
                plant_id=item.plant_id, user_id=uid
            ).first()
            if role_row is not None and (
                not role_row.active or role_row.ncm_role != NcmRole.CFT_MEMBER
            ):
                raise ValidationError(
                    {
                        "members": (
                            f"User '{entry.get('username') or role_row.username}' "
                            f"does not hold an active CFT Member role."
                        )
                    }
                )
            uname = (entry.get("username") or "").strip() or (
                role_row.username if role_row else f"user-{uid}"
            )
            dept = (entry.get("department") or "").strip() or (
                role_row.department if role_row else ""
            )
            full_name = (entry.get("full_name") or "").strip() or uname
            validated_members.append(
                {
                    "user_id": uid,
                    "username": uname,
                    "full_name": full_name,
                    "department": dept,
                }
            )

        NcmCftAssignment.objects.filter(ncr_item=item).exclude(user_id__in=seen_ids).update(
            active=False, updated_at=timezone.now()
        )

        for m in validated_members:
            NcmCftAssignment.objects.update_or_create(
                ncr_item=item,
                user_id=m["user_id"],
                defaults={
                    "username": m["username"],
                    "full_name": m["full_name"],
                    "department": m["department"],
                    "assigned_by_id": ctx.user_id,
                    "assigned_by_username": ctx.username,
                    "active": True,
                },
            )

        if item.status == NcmStatus.INWARD_LOGGED:
            ncr_services._transition_status(item, NcmStatus.CFT_IN_REVIEW)
        else:
            item.version += 1
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="CFT_ASSIGNED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before={**before, "cft_user_ids": previous_user_ids},
            after={
                **ncr_services._snapshot_ncm_item(item),
                "cft_user_ids": sorted(seen_ids),
                "cft_usernames": [m["username"] for m in validated_members],
            },
            ip=ip,
        )

        emit_notification(
            plant_id=item.plant_id,
            ncr_id=item.ncr_number,
            title=f"CFT Case Assigned: {item.ncr_number}",
            message=(
                f"You have been assigned to CFT investigation for {item.ncr_number} "
                f"({item.part_number} - {item.part_name})."
            ),
            severity=item.severity,
            target_role=NcmRole.CFT_MEMBER,
            action_type="cft_review",
            category=item.product_category,
        )
        return item


def save_cft_meeting(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Record or update CFT meeting observations, attendees, root cause, and recommendation."""
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data.get("version"),
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)
        before = ncr_services._snapshot_ncm_item(item)

        if item.status in (NcmStatus.INWARD_LOGGED, NcmStatus.INSPECTION_ACTIVE):
            ncr_services._transition_status(item, NcmStatus.CFT_IN_REVIEW)
        else:
            item.version += 1

        meeting, created = NcmCftMeeting.objects.update_or_create(
            ncr_item=item,
            defaults={
                "meeting_date": data.get("meeting_date") or timezone.now(),
                "attendees": (data.get("attendees") or "").strip(),
                "observations": data["observations"].strip(),
                "root_cause": (data.get("root_cause") or "").strip(),
                "recommendation": data.get("recommendation") or "",
                "meeting_notes": (data.get("meeting_notes") or "").strip(),
                "recorded_by_id": ctx.user_id,
                "recorded_by_username": ctx.username,
            },
        )
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="CFT_MEETING_RECORDED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={
                **ncr_services._snapshot_ncm_item(item),
                "cft_meeting_id": meeting.pk,
                "created": created,
                "recommendation": meeting.recommendation,
            },
            ip=ip,
        )
        return item


def create_cft_action_item(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> tuple[NcmItem, NcmCftActionItem]:
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk, ctx=ctx, expected_version=None
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)

        if item.status in (NcmStatus.INWARD_LOGGED, NcmStatus.INSPECTION_ACTIVE):
            ncr_services._transition_status(item, NcmStatus.CFT_IN_REVIEW)
        else:
            item.version += 1

        action_item = NcmCftActionItem.objects.create(
            ncr_item=item,
            title=data["title"].strip(),
            description=(data.get("description") or "").strip(),
            owner_name=(data.get("owner_name") or "").strip() or ctx.username,
            due_date=data.get("due_date"),
            status=data.get("status") or "open",
            completion_notes=(data.get("completion_notes") or "").strip(),
            created_by_id=ctx.user_id,
            created_by_username=ctx.username,
        )
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmCftActionItem",
            entity_id=f"{item.ncr_number}:{action_item.pk}",
            action="CFT_ACTION_CREATED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            after={
                "ncr_number": item.ncr_number,
                "action_id": action_item.pk,
                "title": action_item.title,
                "status": action_item.status,
            },
            ip=ip,
        )
        return item, action_item


def update_cft_action_item(
    *,
    item_pk: int,
    action_id: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk, ctx=ctx, expected_version=None
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)

        action_item = get_object_or_404(
            NcmCftActionItem.objects.select_for_update(),
            pk=action_id,
            ncr_item=item,
            active=True,
        )
        before = {"title": action_item.title, "status": action_item.status}
        for field in ("title", "description", "owner_name", "due_date", "status", "completion_notes"):
            if field in data:
                val = data[field]
                if isinstance(val, str):
                    val = val.strip()
                setattr(action_item, field, val)
        action_item.save()

        item.version += 1
        item.save(update_fields=["version", "updated_at"])

        log_audit(
            entity_type="NcmCftActionItem",
            entity_id=f"{item.ncr_number}:{action_item.pk}",
            action="CFT_ACTION_UPDATED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={"title": action_item.title, "status": action_item.status},
            ip=ip,
        )
        return item


def delete_cft_action_item(
    *,
    item_pk: int,
    action_id: int,
    ctx: NcmContext,
    ip: str | None = None,
) -> NcmItem:
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk, ctx=ctx, expected_version=None
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)

        action_item = get_object_or_404(
            NcmCftActionItem.objects.select_for_update(),
            pk=action_id,
            ncr_item=item,
            active=True,
        )
        action_item.active = False
        action_item.save(update_fields=["active", "updated_at"])

        item.version += 1
        item.save(update_fields=["version", "updated_at"])

        log_audit(
            entity_type="NcmCftActionItem",
            entity_id=f"{item.ncr_number}:{action_item.pk}",
            action="CFT_ACTION_DELETED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before={"title": action_item.title, "active": True},
            after={"title": action_item.title, "active": False},
            ip=ip,
        )
        return item


def upload_cft_evidence(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> tuple[NcmItem, NcmCftEvidence]:
    uploaded_file = data["file"]
    raw_bytes = uploaded_file.read()
    if not raw_bytes:
        raise ValidationError({"file": "Uploaded evidence file is empty."})
    if len(raw_bytes) > MAX_EVIDENCE_BYTES:
        raise ValidationError(
            {"file": f"Evidence file exceeds maximum size of {MAX_EVIDENCE_BYTES // (1024 * 1024)} MB."}
        )

    orig_name = os.path.basename(getattr(uploaded_file, "name", "") or "evidence.bin")
    safe_name = "".join(c if c.isalnum() or c in "._-" else "_" for c in orig_name)[:120] or "evidence.bin"
    content_type = getattr(uploaded_file, "content_type", "") or "application/octet-stream"
    title = (data.get("title") or "").strip() or orig_name
    notes = (data.get("notes") or "").strip()
    digest = hashlib.sha256(raw_bytes).hexdigest()

    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk, ctx=ctx, expected_version=None
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)

        rel_key = f"evidence/{item.ncr_number}/{uuid.uuid4().hex}-{safe_name}"
        saved_rel = ncr_services.default_storage.save(rel_key, ContentFile(raw_bytes))
        prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
        object_key = (
            saved_rel
            if saved_rel.startswith(prefix)
            else f"{prefix}{saved_rel.lstrip('/')}"
        )

        try:
            evidence = NcmCftEvidence.objects.create(
                ncr_item=item,
                title=title,
                notes=notes,
                file_name=orig_name,
                content_type=content_type[:128],
                byte_size=len(raw_bytes),
                sha256=digest,
                storage_key=object_key,
                uploaded_by_id=ctx.user_id,
                uploaded_by_username=ctx.username,
            )
            if item.status in (NcmStatus.INWARD_LOGGED, NcmStatus.INSPECTION_ACTIVE):
                ncr_services._transition_status(item, NcmStatus.CFT_IN_REVIEW)
            else:
                item.version += 1
            item.save(update_fields=["status", "version", "updated_at"])

            log_audit(
                entity_type="NcmCftEvidence",
                entity_id=f"{item.ncr_number}:{evidence.pk}",
                action="CFT_EVIDENCE_UPLOADED",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                after={
                    "ncr_number": item.ncr_number,
                    "evidence_id": evidence.pk,
                    "file_name": evidence.file_name,
                    "sha256": evidence.sha256,
                },
                ip=ip,
            )
            return item, evidence
        except Exception:
            try:
                ncr_services.default_storage.delete(saved_rel)
            except Exception:
                pass
            raise


def delete_cft_evidence(
    *,
    item_pk: int,
    evidence_id: int,
    ctx: NcmContext,
    ip: str | None = None,
) -> NcmItem:
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk, ctx=ctx, expected_version=None
        )
        require_assigned_cft_member(item, ctx)
        _ensure_cft_editable_status(item)

        ev = get_object_or_404(
            NcmCftEvidence.objects.select_for_update(),
            pk=evidence_id,
            ncr_item=item,
            active=True,
        )
        ev.active = False
        ev.save(update_fields=["active"])

        item.version += 1
        item.save(update_fields=["version", "updated_at"])

        log_audit(
            entity_type="NcmCftEvidence",
            entity_id=f"{item.ncr_number}:{ev.pk}",
            action="CFT_EVIDENCE_DELETED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before={"file_name": ev.file_name, "active": True},
            after={"file_name": ev.file_name, "active": False},
            ip=ip,
        )
        return item


def submit_cft_to_qa(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Submit completed CFT meeting outcome and recommendation to QA for final decision."""
    with transaction.atomic():
        item = ncr_services._lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data.get("version"),
        )
        require_assigned_cft_member(item, ctx)
        existing_disp = FinalDisposition.objects.filter(ncr_item=item).first()
        meeting = NcmCftMeeting.objects.filter(ncr_item=item).first()

        disp_type = (
            data.get("type")
            or (existing_disp.disposition_type if existing_disp else "")
            or (meeting.recommendation if meeting else "")
        )
        target_dest = (
            (data.get("target_destination") or "").strip()
            or (existing_disp.target_destination if existing_disp else "")
        )
        if not disp_type:
            disp_type = DispositionType.REWORK
        if not target_dest:
            target_dest = "Pending QA routing confirmation"

        merged_payload = {
            "version": data.get("version"),
            "type": disp_type,
            "target_destination": target_dest,
            "routing_instructions": (
                data.get("routing_instructions")
                if "routing_instructions" in data
                else (
                    existing_disp.routing_instructions
                    if existing_disp
                    else (meeting.observations if meeting else "")
                )
            ),
            "estimated_hours": data.get(
                "estimated_hours",
                existing_disp.estimated_hours if existing_disp else Decimal("0"),
            ),
            "estimated_cost": data.get(
                "estimated_cost",
                existing_disp.estimated_cost if existing_disp else Decimal("0"),
            ),
            "requires_capa_8d": data.get(
                "requires_capa_8d",
                existing_disp.requires_capa_8d if existing_disp else False,
            ),
            "deviation_permit_number": data.get(
                "deviation_permit_number",
                existing_disp.deviation_permit_number if existing_disp else "",
            ),
            "approved_by_cft": True,
        }

    return ncr_services.save_final_disposition(
        item_pk=item_pk,
        ctx=ctx,
        data=merged_payload,
        ip=ip,
    )
