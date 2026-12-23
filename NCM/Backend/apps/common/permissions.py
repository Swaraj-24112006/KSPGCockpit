from rest_framework.permissions import BasePermission

from apps.common.context import _get_header, get_ncm_context
from apps.common.models import NcmRole


def HasNcmRole(*roles: str):
    """Permission factory requiring one of the specified NCM roles."""
    allowed_roles = set(roles)

    class _HasNcmRolePermission(BasePermission):
        message = "You do not have the required NCM role to perform this action."

        def has_permission(self, request, view) -> bool:
            ctx = get_ncm_context(request)
            return ctx.ncm_role in allowed_roles

    _HasNcmRolePermission.__name__ = f"HasNcmRole_{'_'.join(roles)}"
    return _HasNcmRolePermission


class IsQa(BasePermission):
    """Allows access only to users with the qa NCM role."""

    message = "Only QA can perform this action."

    def has_permission(self, request, view) -> bool:
        ctx = get_ncm_context(request)
        return ctx.ncm_role == NcmRole.QA


class PlantScoped(BasePermission):
    """Requires a valid NCM context and restricts object access to the user's plant."""

    message = "Access restricted to your assigned plant."

    def has_permission(self, request, view) -> bool:
        get_ncm_context(request)
        return True

    def has_object_permission(self, request, view, obj) -> bool:
        ctx = get_ncm_context(request)
        if ctx.is_superadmin:
            return True
        obj_plant = getattr(obj, "plant_id", None)
        if obj_plant is None:
            return True
        return str(obj_plant) == str(ctx.plant_id)


def scope_queryset_to_plant(queryset, request):
    """Filter a queryset to the caller's plant_id unless superadmin."""
    ctx = get_ncm_context(request)
    if ctx.is_superadmin:
        plant_override = _get_header(request, "X-NCM-Plant-Id")
        if plant_override:
            return queryset.filter(plant_id=plant_override)
        return queryset
    return queryset.filter(plant_id=ctx.plant_id)


class PlantScopedMixin:
    """ViewSet/GenericAPIView mixin that automatically filters querysets by plant_id."""

    def get_queryset(self):
        qs = super().get_queryset()
        return scope_queryset_to_plant(qs, self.request)


class IsCockpitAdminOrSuperadmin(BasePermission):
    """Allows Cockpit admin or superadmin (JWT claims) to manage NCM role assignments."""

    message = "Only Cockpit admin or superadmin can manage NCM role assignments."

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return False
        role_category = getattr(user, "role_category", "")
        return bool(
            getattr(user, "is_superadmin", False)
            or role_category in ("admin", "superadmin")
        )


class IsCoordinatorOrCockpitAdmin(BasePermission):
    """Allows NCM Coordinator or Cockpit admin/superadmin to view NCM audit logs."""

    message = "Only NCM Coordinator or Admin can view audit logs."

    def has_permission(self, request, view) -> bool:
        user = getattr(request, "user", None)
        if not user or not getattr(user, "is_authenticated", False):
            return False
        role_category = getattr(user, "role_category", "")
        if getattr(user, "is_superadmin", False) or role_category in ("admin", "superadmin"):
            return True
        ctx = get_ncm_context(request)
        return ctx.ncm_role == NcmRole.NCM_COORDINATOR
