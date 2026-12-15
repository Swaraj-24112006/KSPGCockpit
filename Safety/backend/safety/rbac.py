"""
Role-Based Access Control (RBAC) Module for Safety Desk.
Supports verified Cockpit JWT Bearer tokens, Django session groups, and X-Persona-Role fallback.
Canonical Safety roles:
  - 'initiator'        (Role 1: Safety Initiator; aliases: 'operator')
  - 'committee'        (Role 2: Safety Reviewer / Review Committee; aliases: 'reviewer')
  - 'coordinator'      (Role 3: Safety Coordinator; aliases: 'manager', 'admin', 'superadmin')
  - 'medical_officer'  (Role 4: Medical Officer; aliases: 'doctor')
  - 'none'             (No access)
"""

from dataclasses import dataclass
from django.conf import settings
import jwt


ROLE_ALIASES = {
    'initiator': 'initiator',
    'operator': 'initiator',
    'committee': 'committee',
    'reviewer': 'committee',
    'coordinator': 'coordinator',
    'manager': 'coordinator',
    'admin': 'coordinator',
    'superadmin': 'coordinator',
    'medical_officer': 'medical_officer',
    'doctor': 'medical_officer',
    'none': 'none',
}

CANONICAL_ROLES = {'initiator', 'committee', 'coordinator', 'medical_officer', 'none'}


@dataclass
class RequestAuthContext:
    role: str
    username: str
    user_id: str
    display_name: str
    is_superuser: bool
    authenticated: bool
    source: str


def normalize_safety_role(raw_role: str | None) -> str:
    if not raw_role:
        return 'none'
    cleaned = str(raw_role).lower().strip()
    return ROLE_ALIASES.get(cleaned, 'none')


def _decode_jwt_from_request(request) -> dict | None:
    auth_header = request.headers.get('Authorization') or request.META.get('HTTP_AUTHORIZATION') or ''
    if not auth_header.startswith('Bearer '):
        return None
    token = auth_header.split(' ', 1)[1].strip()
    if not token:
        return None
    secret = getattr(settings, 'AUTH_JWT_SECRET_KEY', settings.SECRET_KEY)
    try:
        return jwt.decode(token, secret, algorithms=['HS256'])
    except jwt.PyJWTError:
        return None


def get_request_auth(request) -> RequestAuthContext:
    """
    Resolve verified identity & Safety role for this request.
    When authenticated with a Cockpit JWT:
      - Non-superusers CANNOT escalate via X-Persona-Role.
      - Superusers may optionally pass X-Persona-Role to preview a persona, defaulting to 'coordinator'.
    """
    header_role_raw = request.headers.get('x-persona-role') or request.META.get('HTTP_X_PERSONA_ROLE')
    header_actor = (
        request.headers.get('x-actor-username')
        or request.META.get('HTTP_X_ACTOR_USERNAME')
        or ''
    ).strip()

    # 1. Verified Cockpit JWT Bearer Token
    payload = _decode_jwt_from_request(request)
    if payload is not None:
        is_su = bool(payload.get('is_superuser') or payload.get('is_superadmin'))
        username = str(payload.get('username') or payload.get('email') or f"user_{payload.get('user_id', '')}")
        user_id = str(payload.get('user_id') or '')
        display_name = str(payload.get('full_name') or payload.get('name') or username)
        token_role = normalize_safety_role(payload.get('safety_desk_role'))

        if is_su:
            effective = normalize_safety_role(header_role_raw) if header_role_raw else 'coordinator'
            if effective == 'none':
                effective = 'coordinator'
        else:
            effective = token_role

        return RequestAuthContext(
            role=effective,
            username=username,
            user_id=user_id,
            display_name=display_name,
            is_superuser=is_su,
            authenticated=True,
            source='jwt',
        )

    # 2. Authenticated Django Session User
    if getattr(request, 'user', None) and request.user.is_authenticated:
        is_su = bool(request.user.is_superuser)
        username = request.user.username
        user_id = str(request.user.id)
        display_name = request.user.get_full_name() or username
        if is_su:
            effective = normalize_safety_role(header_role_raw) if header_role_raw else 'coordinator'
            if effective == 'none':
                effective = 'coordinator'
            return RequestAuthContext(effective, username, user_id, display_name, True, True, 'session')

        user_groups = set(request.user.groups.values_list('name', flat=True))
        if 'Doctor' in user_groups or 'Medical Officer' in user_groups:
            effective = 'medical_officer'
        elif 'Safety Coordinator' in user_groups or 'Manager BI Desk' in user_groups or 'Manager' in user_groups:
            effective = 'coordinator'
        elif 'Committee Reviewer' in user_groups:
            effective = 'committee'
        elif 'Operator' in user_groups or 'Safety Initiator' in user_groups:
            effective = 'initiator'
        else:
            effective = 'none'

        return RequestAuthContext(effective, username, user_id, display_name, False, True, 'session')

    # 3. Unauthenticated intranet / test header fallback
    if header_role_raw:
        role = normalize_safety_role(header_role_raw)
    else:
        role = 'coordinator'

    username = header_actor or f"demo_{role}"
    return RequestAuthContext(
        role=role,
        username=username,
        user_id='',
        display_name=username,
        is_superuser=False,
        authenticated=False,
        source='header_fallback',
    )


def get_current_user_role(request) -> str:
    return get_request_auth(request).role


def is_medical_officer(request) -> bool:
    ctx = get_request_auth(request)
    return ctx.role == 'medical_officer' or ctx.is_superuser


def is_doctor(request) -> bool:
    return is_medical_officer(request)


def is_coordinator(request) -> bool:
    ctx = get_request_auth(request)
    return ctx.role == 'coordinator' or ctx.is_superuser


def is_committee(request) -> bool:
    ctx = get_request_auth(request)
    return ctx.role == 'committee'


def is_initiator(request) -> bool:
    ctx = get_request_auth(request)
    return ctx.role == 'initiator'
