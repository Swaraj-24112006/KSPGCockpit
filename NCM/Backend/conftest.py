from datetime import timedelta
import jwt
import pytest
from django.conf import settings
from django.utils import timezone
from rest_framework.test import APIClient


def build_cockpit_jwt(
    *,
    user_id: int = 101,
    username: str = "j.doe",
    email: str = "j.doe@kspg.local",
    role_category: str = "initiator",
    plant_id: str = "plant-1",
    is_superadmin: bool = False,
    secret_key: str | None = None,
) -> str:
    now = timezone.now()
    payload = {
        "token_type": "access",
        "exp": int((now + timedelta(hours=1)).timestamp()),
        "iat": int(now.timestamp()),
        "jti": f"test-jti-{user_id}-{int(now.timestamp() * 1000)}",
        "user_id": user_id,
        "username": username,
        "email": email,
        "role_category": role_category,
        "plant_id": plant_id,
        "is_superadmin": is_superadmin,
    }
    return jwt.encode(payload, secret_key or settings.SECRET_KEY, algorithm="HS256")


@pytest.fixture
def api_client() -> APIClient:
    return APIClient()


@pytest.fixture
def jwt_factory():
    return build_cockpit_jwt
