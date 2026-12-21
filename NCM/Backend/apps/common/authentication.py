from functools import cached_property
from rest_framework_simplejwt.models import TokenUser


class CockpitTokenUser(TokenUser):
    """Stateless user populated from verified KSPG Cockpit JWT claims."""

    @cached_property
    def user_id(self) -> int:
        return int(self.id)

    @cached_property
    def username(self) -> str:
        return str(self.token.get("username", ""))

    @cached_property
    def email(self) -> str:
        return str(self.token.get("email", ""))

    @cached_property
    def role_category(self) -> str:
        return str(self.token.get("role_category") or self.token.get("role") or "")

    @cached_property
    def plant_id(self) -> str:
        val = self.token.get("plant_id", "")
        return "" if val is None else str(val)

    @cached_property
    def ncm_role(self) -> str:
        return str(self.token.get("ncm_role", "") or "")

    @cached_property
    def is_superadmin(self) -> bool:
        return bool(
            self.token.get("is_superadmin", False)
            or self.token.get("is_superuser", False)
            or self.role_category == "superadmin"
        )
