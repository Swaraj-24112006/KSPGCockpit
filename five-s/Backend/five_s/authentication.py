"""Stateless JWT authentication for five_s (no DB lookup, no devauth import)."""

from dataclasses import dataclass

import jwt
from django.conf import settings
from rest_framework.authentication import BaseAuthentication, get_authorization_header
from rest_framework.exceptions import AuthenticationFailed

from five_s.constants import (
    FIVE_S_ROLES,
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    SCOPE_ALL,
    normalize_factory_code,
    normalize_scope_list,
)


@dataclass(frozen=True)
class StatelessJWTUser:
    """In-memory principal built solely from verified JWT claims."""

    user_id: int
    username: str
    display_name: str
    five_s_role: str
    five_s_mfs: tuple[str, ...]
    five_s_shifts: tuple[str, ...]

    @property
    def id(self) -> int:
        return self.user_id

    @property
    def pk(self) -> int:
        return self.user_id

    @property
    def is_authenticated(self) -> bool:
        return True

    @property
    def is_anonymous(self) -> bool:
        return False

    @property
    def is_active(self) -> bool:
        return True

    def has_five_s_role(self) -> bool:
        return self.five_s_role in FIVE_S_ROLES

    def has_role(self, *roles: str) -> bool:
        return self.five_s_role in roles

    def has_factory_scope(self, factory_code: str) -> bool:
        if SCOPE_ALL in self.five_s_mfs:
            return True
        return normalize_factory_code(factory_code) in self.five_s_mfs

    def has_shift_scope(self, shift: str) -> bool:
        if SCOPE_ALL in self.five_s_shifts:
            return True
        return str(shift).strip().upper() in self.five_s_shifts

    def has_scope(self, factory_code: str, shift: str | None = None) -> bool:
        if not self.has_factory_scope(factory_code):
            return False
        if shift is not None and not self.has_shift_scope(shift):
            return False
        return True


class StatelessJWTAuthentication(BaseAuthentication):
    """Verify HS256 Bearer access token and build StatelessJWTUser from claims."""

    keyword = 'Bearer'

    def authenticate_header(self, request) -> str:
        return f'{self.keyword} realm="five-s"'

    def authenticate(self, request):
        auth_header = get_authorization_header(request).split()
        if not auth_header:
            return None

        if len(auth_header) != 2 or auth_header[0].decode('utf-8', errors='ignore').lower() != 'bearer':
            raise AuthenticationFailed('Invalid Authorization header format.')

        raw_token = auth_header[1].decode('utf-8', errors='ignore')
        signing_key = getattr(settings, 'JWT_SIGNING_KEY', settings.SECRET_KEY)

        try:
            payload = jwt.decode(raw_token, signing_key, algorithms=['HS256'])
        except jwt.ExpiredSignatureError as exc:
            raise AuthenticationFailed('Token has expired.') from exc
        except jwt.InvalidTokenError as exc:
            raise AuthenticationFailed('Invalid authentication token.') from exc

        token_type = payload.get('token_type')
        if token_type != 'access':
            raise AuthenticationFailed('Only access tokens are accepted.')

        raw_user_id = payload.get('user_id')
        username = str(payload.get('username') or '').strip()
        if raw_user_id is None or not username:
            raise AuthenticationFailed('Token missing required identity claims.')

        try:
            user_id = int(raw_user_id)
        except (TypeError, ValueError) as exc:
            raise AuthenticationFailed('Token user_id claim must be an integer.') from exc

        role = str(payload.get('five_s_role') or '').strip()
        is_super = bool(
            payload.get('is_superadmin')
            or payload.get('is_superuser')
            or str(payload.get('role_category') or '').strip().lower() == 'superadmin'
            or str(payload.get('role') or '').strip().lower() == 'superadmin'
        )
        if not role and is_super:
            role = ROLE_COORDINATOR
        display_name = str(payload.get('display_name') or username).strip()
        mfs = normalize_scope_list(payload.get('five_s_mfs'), is_factory=True)
        shifts = normalize_scope_list(payload.get('five_s_shifts'), is_factory=False)

        if role in {ROLE_COORDINATOR, ROLE_PLANT_HEAD}:
            mfs = (SCOPE_ALL,)
            shifts = (SCOPE_ALL,)
        elif role == ROLE_MF_MANAGER:
            shifts = (SCOPE_ALL,)

        user = StatelessJWTUser(
            user_id=user_id,
            username=username,
            display_name=display_name,
            five_s_role=role,
            five_s_mfs=mfs,
            five_s_shifts=shifts,
        )
        return (user, payload)
