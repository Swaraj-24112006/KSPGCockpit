"""
Core Rate Limiting Module — Kaizen Backend
===========================================
Enterprise rate limiting backed by Redis and django-ratelimit.

Rate limits configured:
- Login: 5 attempts/minute/IP + 5 attempts/minute/username
- Password Reset: 3 requests/minute/IP
- OTP Verification: 5 attempts/minute/user or IP
- Normal APIs: 100 requests/minute/user (60/minute/anon)
- File Uploads: 10 requests/minute/user
- Admin APIs: 30 requests/minute/user
"""

import ipaddress
import logging
from typing import Optional
from rest_framework.throttling import SimpleRateThrottle
from django.http import JsonResponse
from django.core.cache import cache
from django_ratelimit.decorators import ratelimit

logger = logging.getLogger('kaizen')


def normalize_ip_address(raw_ip: Optional[str]) -> Optional[str]:
    """
    Normalize a client IP candidate for PostgreSQL `inet` compatibility.
    Strips `:port` suffixes added by proxies like IIS ARR (e.g. `10.23.64.142:64985`,
    `[::1]:64985`) and IPv6 zone IDs (`%eth0`), returning a canonical IP string or None.
    """
    if not raw_ip:
        return None
    candidate = str(raw_ip).strip()
    if not candidate:
        return None

    # Handle bracketed IPv6 with optional :port -> `[2001:db8::1]:64985` or `[::1]`
    if candidate.startswith('['):
        bracket_end = candidate.find(']')
        if bracket_end > 1:
            candidate = candidate[1:bracket_end]
    # Handle IPv4 with :port -> `10.23.64.142:64985` (avoid splitting plain IPv6 colons)
    elif candidate.count(':') == 1:
        host, port = candidate.split(':', 1)
        if port.isdigit():
            candidate = host

    # Strip IPv6 zone index if present (`fe80::1%12` -> `fe80::1`) as Postgres `inet` rejects zones
    candidate = candidate.split('%', 1)[0].strip()
    if not candidate:
        return None

    try:
        return str(ipaddress.ip_address(candidate))
    except ValueError:
        return None


def get_client_ip(request) -> str:
    """
    Extract client IP address reliably behind proxies (IIS ARR / Nginx / X-Real-IP),
    stripping proxy-appended source ports (`ip:port` -> `ip`).
    """
    candidates = []
    x_forwarded_for = request.META.get('HTTP_X_FORWARDED_FOR')
    if x_forwarded_for:
        candidates.extend(part.strip() for part in str(x_forwarded_for).split(',') if part.strip())
    if request.META.get('HTTP_X_REAL_IP'):
        candidates.append(request.META.get('HTTP_X_REAL_IP'))
    if request.META.get('REMOTE_ADDR'):
        candidates.append(request.META.get('REMOTE_ADDR'))

    for raw in candidates:
        normalized = normalize_ip_address(raw)
        if normalized:
            return normalized
    return '127.0.0.1'


def get_user_or_ip(request) -> str:
    """
    Returns user ID if authenticated, otherwise returns client IP.
    """
    if getattr(request, 'user', None) and request.user.is_authenticated:
        return f"user_{request.user.pk}"
    return f"ip_{get_client_ip(request)}"


# ─── DRF Throttle Classes (Redis-Backed) ──────────────────────────────────────

class BaseKaizenThrottle(SimpleRateThrottle):
    """Base throttle that dynamically re-evaluates rate from api_settings."""
    def get_rate(self):
        from rest_framework.settings import api_settings
        rates = getattr(api_settings, 'DEFAULT_THROTTLE_RATES', {})
        if self.scope and self.scope in rates:
            return rates[self.scope]
        return super().get_rate()


class NormalAPIRateThrottle(BaseKaizenThrottle):
    """
    Normal APIs: 100 requests/minute/user, 60 requests/minute/anon.
    Backed by Redis cache.
    """
    scope = 'user'

    def get_cache_key(self, request, view):
        if request.user and request.user.is_authenticated:
            self.scope = 'user'
            self.rate = self.get_rate()
            return f"throttle_normal_user_{request.user.pk}"
        self.scope = 'anon'
        self.rate = self.get_rate()
        return f"throttle_normal_anon_{get_client_ip(request)}"


class LoginIPRateThrottle(BaseKaizenThrottle):
    """
    Login: 5 attempts/minute/IP.
    """
    scope = 'login_ip'

    def get_cache_key(self, request, view):
        ip = get_client_ip(request)
        return f"throttle_login_ip_{ip}"


class LoginUserRateThrottle(BaseKaizenThrottle):
    """
    Login Account: 5 attempts/minute/username (prevents account-targeted brute force).
    """
    scope = 'login_user'

    def get_cache_key(self, request, view):
        username = request.data.get('username') if hasattr(request, 'data') else None
        if not username:
            username = request.POST.get('username', '').strip()
        if username:
            return f"throttle_login_account_{username.strip().lower()}"
        return f"throttle_login_account_{get_client_ip(request)}"


class ForgotPasswordRateThrottle(BaseKaizenThrottle):
    """
    Forgot Password: 3 requests / 10 min / IP or account.
    """
    scope = 'password_reset'

    def get_cache_key(self, request, view):
        ip = get_client_ip(request)
        return f"throttle_forgot_pwd_{ip}"


class PasswordResetRateThrottle(BaseKaizenThrottle):
    """
    Password Reset: 5 requests / 10 min / IP.
    """
    scope = 'password_reset'

    def get_cache_key(self, request, view):
        ip = get_client_ip(request)
        return f"throttle_password_reset_{ip}"


class OTPVerifyRateThrottle(BaseKaizenThrottle):
    """
    OTP Verification: 5 attempts / 5 min / user or IP.
    """
    scope = 'otp_verify'

    def get_cache_key(self, request, view):
        ident = get_user_or_ip(request)
        return f"throttle_otp_{ident}"


class ResendOTPRateThrottle(BaseKaizenThrottle):
    """
    Resend OTP: 1 request / 60 seconds / IP or user.
    """
    scope = 'resend_otp'

    def get_cache_key(self, request, view):
        username = request.data.get('username') if hasattr(request, 'data') else None
        if username:
            return f"throttle_resend_otp_{username.strip().lower()}"
        return f"throttle_resend_otp_{get_client_ip(request)}"



class FileUploadRateThrottle(BaseKaizenThrottle):
    """
    File Uploads: 10 requests/minute/user.
    """
    scope = 'file_upload'

    def get_cache_key(self, request, view):
        ident = get_user_or_ip(request)
        return f"throttle_upload_{ident}"


class AdminAPIRateThrottle(BaseKaizenThrottle):
    """
    Admin APIs: 30 requests/minute/user.
    """
    scope = 'admin_api'

    def get_cache_key(self, request, view):
        ident = get_user_or_ip(request)
        return f"throttle_admin_{ident}"


def ratelimited_handler(request, exception=None):
    """
    Standard HTTP 429 response when django-ratelimit triggers on standard Django views.
    """
    return JsonResponse({
        'success': False,
        'error': {
            'code': 'RATE_LIMIT_EXCEEDED',
            'message': 'Too many requests. Rate limit exceeded. Please try again later.',
            'details': {
                'retry_after': 60,
            }
        }
    }, status=429)
