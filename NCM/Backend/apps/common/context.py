from dataclasses import dataclass
from rest_framework.exceptions import PermissionDenied

from apps.common.models import NcmRole, NcmRoleAssignment


@dataclass(frozen=True)
class NcmContext:
    user_id: int
    username: str
    ncm_role: str
    plant_id: str
    badge_id: str
    department: str = ""
    email: str = ""
    role_category: str = ""
    is_superadmin: bool = False
    has_role_override: bool = False


def _get_header(request, header_name: str) -> str:
    if hasattr(request, "headers") and request.headers:
        val = request.headers.get(header_name)
        if val:
            return str(val).strip()
    meta_key = "HTTP_" + header_name.upper().replace("-", "_")
    val = getattr(request, "META", {}).get(meta_key, "")
    return str(val).strip() if val else ""


def get_ncm_context(request) -> NcmContext:
    """Resolve and per-request cache the active NCM user context from Cockpit JWT + DB."""
    raw_request = getattr(request, "_request", request)
    cached = getattr(raw_request, "_ncm_context", None) or getattr(
        request, "_ncm_context", None
    )
    if cached is not None:
        return cached

    user = getattr(request, "user", None)
    if not user or not getattr(user, "is_authenticated", False):
        raise PermissionDenied("Authentication credentials were not provided.")

    user_id = int(getattr(user, "user_id", user.id))
    username = str(getattr(user, "username", "") or "")
    email = str(getattr(user, "email", "") or "")
    role_category = str(getattr(user, "role_category", "") or "")
    jwt_plant_id = str(getattr(user, "plant_id", "") or "")
    jwt_ncm_role = str(getattr(user, "ncm_role", "") or "").strip()
    is_superadmin = bool(
        getattr(user, "is_superadmin", False)
        or getattr(user, "is_superuser", False)
        or role_category == "superadmin"
    )

    role_override = _get_header(request, "X-NCM-Role")
    plant_override = _get_header(request, "X-NCM-Plant-Id")

    if is_superadmin:
        if role_override and role_override not in NcmRole.values:
            raise PermissionDenied(f"Invalid NCM role '{role_override}'.")

        qs = NcmRoleAssignment.objects.filter(user_id=user_id, active=True)
        target_plant = plant_override or jwt_plant_id
        assignment = (
            qs.filter(plant_id=target_plant).first()
            if target_plant
            else qs.order_by("id").first()
        )
        if assignment is None and not target_plant:
            assignment = qs.order_by("id").first()

        ctx = NcmContext(
            user_id=user_id,
            username=username or (assignment.username if assignment else ""),
            ncm_role=role_override
            or (assignment.ncm_role if assignment else NcmRole.NCM_COORDINATOR),
            plant_id=target_plant or (assignment.plant_id if assignment else ""),
            badge_id=assignment.badge_id if assignment else "SUPERADMIN",
            department=(
                assignment.department if assignment else "Cockpit Administration"
            ),
            email=email,
            role_category=role_category,
            is_superadmin=True,
            has_role_override=bool(role_override),
        )
    else:
        qs = NcmRoleAssignment.objects.filter(user_id=user_id, active=True)
        if plant_override:
            if jwt_plant_id and plant_override != jwt_plant_id:
                raise PermissionDenied("Cannot switch outside your assigned plant.")
            qs = qs.filter(plant_id=plant_override)
        elif jwt_plant_id:
            qs = qs.filter(plant_id=jwt_plant_id)

        assignment = qs.order_by("id").first()
        if assignment is not None:
            ctx = NcmContext(
                user_id=user_id,
                username=username or assignment.username,
                ncm_role=assignment.ncm_role,
                plant_id=assignment.plant_id,
                badge_id=assignment.badge_id,
                department=assignment.department,
                email=email,
                role_category=role_category,
                is_superadmin=False,
                has_role_override=False,
            )
        elif jwt_ncm_role in NcmRole.values:
            # Allow Cockpit SSO users assigned via SuperAdmin UserModuleRole when no
            # explicit NcmRoleAssignment override exists in NCM's database.
            if NcmRoleAssignment.objects.filter(user_id=user_id, active=False).exists():
                raise PermissionDenied("User has no active NCM role assignment.")
            from apps.masterdata.models import PlantSite

            resolved_plant = jwt_plant_id or "plant-1"
            if resolved_plant != "plant-1" and not PlantSite.objects.filter(
                plant_id=resolved_plant, active=True
            ).exists():
                resolved_plant = "plant-1"

            ctx = NcmContext(
                user_id=user_id,
                username=username,
                ncm_role=jwt_ncm_role,
                plant_id=resolved_plant,
                badge_id=f"COCKPIT-{user_id}",
                department="Cockpit SSO",
                email=email,
                role_category=role_category,
                is_superadmin=False,
                has_role_override=False,
            )
        else:
            raise PermissionDenied("User has no active NCM role assignment.")

    setattr(raw_request, "_ncm_context", ctx)
    setattr(request, "_ncm_context", ctx)
    return ctx
