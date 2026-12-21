from rest_framework.permissions import SAFE_METHODS, BasePermission

from apps.common.context import get_ncm_context
from apps.common.models import NcmRole


def _is_superadmin(user) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    return bool(
        getattr(user, "is_superadmin", False)
        or getattr(user, "role_category", "") == "superadmin"
    )


def _is_cockpit_admin(user) -> bool:
    if not user or not getattr(user, "is_authenticated", False):
        return False
    return getattr(user, "role_category", "") == "admin"


def resolve_masterdata_actor(request) -> tuple[int, str, str, bool]:
    """Return (actor_id, actor_username, actor_plant_id, is_superadmin).

    Cockpit admin/superadmin may operate without an NcmRoleAssignment;
    other users must have an active NcmRoleAssignment via get_ncm_context().
    """
    user = request.user
    if _is_superadmin(user):
        ctx = get_ncm_context(request)
        return (ctx.user_id, ctx.username, ctx.plant_id, True)
    if _is_cockpit_admin(user):
        return (
            int(getattr(user, "user_id", user.id)),
            str(getattr(user, "username", "") or ""),
            str(getattr(user, "plant_id", "") or ""),
            False,
        )
    ctx = get_ncm_context(request)
    return (ctx.user_id, ctx.username, ctx.plant_id, ctx.is_superadmin)


class MasterdataPermission(BasePermission):
    """Read: any NCM role (or Cockpit admin/superadmin).
    Write: plant_manager or Cockpit admin/superadmin.
    """

    allowed_write_roles = {NcmRole.PLANT_MANAGER}
    message = "You do not have permission to modify masterdata."

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return False

        if _is_superadmin(user):
            ctx = get_ncm_context(request)
            if request.method in SAFE_METHODS:
                return True
            if ctx.has_role_override:
                return ctx.ncm_role in self.allowed_write_roles
            return True

        if _is_cockpit_admin(user):
            return True

        ctx = get_ncm_context(request)
        if request.method in SAFE_METHODS:
            return True
        return ctx.ncm_role in self.allowed_write_roles

    def has_object_permission(self, request, view, obj) -> bool:
        _, _, actor_plant_id, is_superadmin = resolve_masterdata_actor(request)
        if is_superadmin:
            return True
        obj_plant = getattr(obj, "plant_id", None)
        if obj_plant is None or not actor_plant_id:
            return True
        return str(obj_plant) == str(actor_plant_id)


class ThresholdMasterdataPermission(MasterdataPermission):
    """Write: plant_manager, qa_lead, or Cockpit admin/superadmin."""

    allowed_write_roles = {NcmRole.PLANT_MANAGER, NcmRole.QA_LEAD}
    message = (
        "Custom Ageing SLA Thresholds may only be modified by "
        "QA Leads, Plant Managers, or Admins."
    )
