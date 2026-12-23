from django.db.models import Q
from rest_framework.exceptions import PermissionDenied

from apps.common.context import NcmContext
from apps.common.models import NcmRole
from apps.ncr.models import NcmCftAssignment, NcmItem, NcmStatus

QA_VISIBLE_STATUSES = (
    NcmStatus.PENDING_QA_SIGNOFF,
    NcmStatus.QA_APPROVED,
    NcmStatus.QA_HOLD,
    NcmStatus.QA_REJECTED,
    NcmStatus.CLEARED_AND_ISSUED,
)

CFT_EDITABLE_STATUSES = (
    NcmStatus.INWARD_LOGGED,
    NcmStatus.INSPECTION_ACTIVE,
    NcmStatus.CFT_IN_REVIEW,
)


def is_cft_member_assigned(item: NcmItem, ctx: NcmContext) -> bool:
    """Return True strictly when ctx holds CFT_MEMBER and is actively assigned to item."""
    if ctx.ncm_role != NcmRole.CFT_MEMBER:
        return False
    return NcmCftAssignment.objects.filter(
        ncr_item=item,
        user_id=ctx.user_id,
        active=True,
    ).exists()


def require_assigned_cft_member(item: NcmItem, ctx: NcmContext) -> None:
    """Raise 403 PermissionDenied unless ctx is an actively assigned CFT Member for item."""
    if ctx.ncm_role != NcmRole.CFT_MEMBER:
        raise PermissionDenied("Only assigned CFT Members may manage CFT meetings, observations, action items, or evidence.")
    if not is_cft_member_assigned(item, ctx):
        raise PermissionDenied(
            f"Access denied: you are not assigned as a CFT Member for {item.ncr_number}."
        )


def can_qa_access_item(item: NcmItem) -> bool:
    """Return True when item has been submitted for QA review or already has QA review history."""
    if item.status in QA_VISIBLE_STATUSES:
        return True
    return hasattr(item, "quality_sign_off") and item.quality_sign_off is not None


def enforce_item_case_access(item: NcmItem, ctx: NcmContext) -> None:
    """Enforce per-case access control on single-item retrieval/actions."""
    if not ctx.is_superadmin and ctx.plant_id and str(item.plant_id) != str(ctx.plant_id):
        raise PermissionDenied("Access restricted to your assigned plant.")
    if ctx.ncm_role == NcmRole.CFT_MEMBER and not is_cft_member_assigned(item, ctx):
        raise PermissionDenied(
            f"Access denied: you are not assigned as a CFT Member for {item.ncr_number}."
        )
    if ctx.ncm_role == NcmRole.QA and not can_qa_access_item(item):
        raise PermissionDenied(
            f"Access denied: {item.ncr_number} has not been submitted to QA review yet."
        )


def scope_ncm_items_for_context(qs, ctx: NcmContext):
    """Apply plant scoping plus strict role-based case visibility."""
    if not ctx.is_superadmin and ctx.plant_id:
        qs = qs.filter(plant_id=ctx.plant_id)

    if ctx.ncm_role == NcmRole.CFT_MEMBER:
        return qs.filter(
            cft_assignments__user_id=ctx.user_id,
            cft_assignments__active=True,
        ).distinct()

    if ctx.ncm_role == NcmRole.QA:
        return qs.filter(
            Q(status__in=QA_VISIBLE_STATUSES) | Q(quality_sign_off__isnull=False)
        ).distinct()

    # Scanner and NCM Coordinator see active items within plant scope
    # (Scanner field redaction happens at serializer level; Coordinator sees full records).
    return qs
