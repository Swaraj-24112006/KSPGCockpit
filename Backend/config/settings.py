"""
Kaizen Backend — Django Settings
=================================
Production-grade settings for the Kaizen management system.
All secrets loaded from environment variables via python-decouple.
"""

import os
import socket
import sys
from pathlib import Path
from datetime import timedelta
from decouple import config, Csv

PRIMARY_MINIO_ENDPOINT = '10.23.92.83:9000'
FALLBACK_MINIO_ENDPOINT = 'localhost:9000'


def _build_minio_candidates(raw_value: str) -> list[str]:
    parts = [p.strip() for p in str(raw_value or '').split(',') if p.strip()]
    if not parts or (len(parts) == 1 and parts[0].lower() in ('localhost:9000', '127.0.0.1:9000')):
        return [PRIMARY_MINIO_ENDPOINT, FALLBACK_MINIO_ENDPOINT]
    return parts


def resolve_minio_endpoint(raw_value: str, *, use_https: bool = False, timeout: float = 0.35) -> tuple[list[str], str]:
    candidates = _build_minio_candidates(raw_value)
    for candidate in candidates:
        host_port = candidate.split('://', 1)[-1].split('/', 1)[0]
        if ':' in host_port:
            host, port_str = host_port.rsplit(':', 1)
            port = int(port_str)
        else:
            host = host_port
            port = 443 if use_https else 80
        try:
            with socket.create_connection((host, port), timeout=timeout):
                return candidates, candidate
        except OSError:
            continue
    return candidates, candidates[-1]

if sys.platform == "win32":
    gtk_bin = r"C:\Program Files\GTK3-Runtime-Win64\bin"
    if os.path.exists(gtk_bin):
        os.add_dll_directory(gtk_bin)
        os.environ["PATH"] = gtk_bin + ";" + os.environ["PATH"]

import weasyprint

# =============================================================================
# Paths
# =============================================================================
BASE_DIR = Path(__file__).resolve().parent.parent

# =============================================================================
# Security
# =============================================================================
SECRET_KEY = config('SECRET_KEY', default='django-insecure-development-key-for-kaizen-sfc-2026')
DEBUG = config('DEBUG', default=True, cast=bool)
ALLOWED_HOSTS = config('ALLOWED_HOSTS', default='localhost,127.0.0.1,*', cast=Csv())

# =============================================================================
# Application Definition
# =============================================================================
INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',

    # Third-party
    'rest_framework',
    'rest_framework_simplejwt',
    'rest_framework_simplejwt.token_blacklist',
    'corsheaders',
    'django_filters',
    'storages',

    # Project apps
    'accounts',
    'kaizens',
    'workflow',
    'impact',
    'verification',
    'voting',
    'notifications',
    'audit',
    'reports',
    'cft_awards',
    'ppsr',
    'core',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'corsheaders.middleware.CorsMiddleware',
    # Unauthenticated rate limit middleware — catches IP flooding early
    'ppsr.middleware.PpsrUnauthenticatedRateLimitMiddleware',
    # Redis-backed session validation — must be AFTER CORS so preflight passes
    'core.session_middleware.SessionValidationMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    # Authenticated user backstop & response rate limit headers
    'ppsr.middleware.PpsrAuthenticatedBackstopMiddleware',
    'ppsr.middleware.PpsrRateLimitHeaderMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

# CORS Configuration
CORS_ALLOW_ALL_ORIGINS = True
CORS_ALLOW_CREDENTIALS = True

TEMPLATES = [
    {
        'BACKEND': 'django.template.backends.django.DjangoTemplates',
        'DIRS': [],
        'APP_DIRS': True,
        'OPTIONS': {
            'context_processors': [
                'django.template.context_processors.debug',
                'django.template.context_processors.request',
                'django.contrib.auth.context_processors.auth',
                'django.contrib.messages.context_processors.messages',
            ],
        },
    },
]

WSGI_APPLICATION = 'config.wsgi.application'

# =============================================================================
# Database — PostgreSQL
# =============================================================================
DATABASES = {
    'default': {
        'ENGINE': 'django.db.backends.postgresql',
        'NAME': config('DATABASE_NAME', default='kaizen_db'),
        'USER': config('DATABASE_USER', default='postgres'),
        'PASSWORD': config('DATABASE_PASSWORD', default='postgres'),
        'HOST': config('DATABASE_HOST', default='localhost'),
        'PORT': config('DATABASE_PORT', default='5432'),
        'OPTIONS': {
            'connect_timeout': 10,
            'options': config('DB_PG_OPTIONS', default='-c lock_timeout=5000 -c statement_timeout=60000'),
        },
        'CONN_MAX_AGE': 600,
    }
}

# =============================================================================
# Redis — Cache & Session Store
# =============================================================================
REDIS_HOST = config('REDIS_HOST', default='127.0.0.1')
REDIS_PORT = config('REDIS_PORT', default=6379, cast=int)
REDIS_USERNAME = config('REDIS_USERNAME', default='').strip()
REDIS_PASSWORD = config('REDIS_PASSWORD', default='').strip()
REDIS_DB = config('REDIS_DB', default=0, cast=int)

_redis_user_pass = ''
if REDIS_USERNAME and REDIS_PASSWORD:
    _redis_user_pass = f'{REDIS_USERNAME}:{REDIS_PASSWORD}@'
elif REDIS_PASSWORD:
    _redis_user_pass = f':{REDIS_PASSWORD}@'

REDIS_URL = config('REDIS_URL', default=f'redis://{_redis_user_pass}{REDIS_HOST}:{REDIS_PORT}/{REDIS_DB or 1}')

# Use FakeRedis by default for local development, caching, sessions, and rate-limiting
USE_FAKEREDIS = config('USE_FAKEREDIS', default=True, cast=bool)
if USE_FAKEREDIS:
    DJANGO_REDIS_CONNECTION_FACTORY = 'core.fakeredis_pool.FakeRedisConnectionFactory'

CACHES = {
    'default': {
        'BACKEND': 'django_redis.cache.RedisCache',
        'LOCATION': REDIS_URL,
        'OPTIONS': {
            'CLIENT_CLASS': 'django_redis.client.DefaultClient',
            'CONNECTION_FACTORY': 'core.fakeredis_pool.FakeRedisConnectionFactory' if USE_FAKEREDIS else 'django_redis.pool.ConnectionFactory',
            # Reconnect on failure rather than crashing the request
            'IGNORE_EXCEPTIONS': True,
            # Connection pool — keep alive for high-throughput periods (fail fast on hung Redis)
            'CONNECTION_POOL_KWARGS': {
                'max_connections': 20,
                'retry_on_timeout': True,
                **({} if USE_FAKEREDIS else {'socket_connect_timeout': 3, 'socket_timeout': 3}),
            },
            # Compress values larger than 10 KB (leaderboard JSON can be large)
            'COMPRESSOR': 'django_redis.compressors.zlib.ZlibCompressor',
            'COMPRESS_MIN_LEN': 10240,
        },
        # Key prefix — all PPSR keys are namespaced
        'KEY_PREFIX': 'ppsr',
        # Default TTL 5 minutes; overridden per view
        'TIMEOUT': 300,
        'VERSION': 1,
    }
}

# ── PPSR Cache TTL Configuration (seconds) ──────────────────────────────────
PPSR_CACHE_TTL_LEADERBOARD = config('PPSR_CACHE_TTL_LEADERBOARD', default=300 if not DEBUG else 60, cast=int)
PPSR_CACHE_TTL_SUMMARY     = config('PPSR_CACHE_TTL_SUMMARY',     default=120 if not DEBUG else 30, cast=int)
PPSR_CACHE_TTL_REGISTER    = config('PPSR_CACHE_TTL_REGISTER',    default=60  if not DEBUG else 30, cast=int)
PPSR_CACHE_TTL_SHEET       = config('PPSR_CACHE_TTL_SHEET',       default=300 if not DEBUG else 60, cast=int)
PPSR_CACHE_TTL_MEETINGS    = config('PPSR_CACHE_TTL_MEETINGS',    default=180 if not DEBUG else 60, cast=int)

# =============================================================================
# Celery Configuration (Async Task Processing via Redis Broker)
# =============================================================================
CELERY_BROKER_URL = config('CELERY_BROKER_URL', default=REDIS_URL)
CELERY_RESULT_BACKEND = config('CELERY_RESULT_BACKEND', default=REDIS_URL)
CELERY_ACCEPT_CONTENT = ['json']
CELERY_TASK_SERIALIZER = 'json'
CELERY_RESULT_SERIALIZER = 'json'
CELERY_TIMEZONE = 'Asia/Kolkata'
CELERY_TASK_TRACK_STARTED = True
CELERY_TASK_ALWAYS_EAGER = config('CELERY_TASK_ALWAYS_EAGER', default=False, cast=bool)

# =============================================================================
# Session Security — Redis-backed with HttpOnly / SameSite cookies
# =============================================================================
SESSION_COOKIE_AGE = config('SESSION_COOKIE_AGE', default=7200, cast=int)  # 120 min sliding base (2 hours)
MAX_CONCURRENT_SESSIONS = config('MAX_CONCURRENT_SESSIONS', default=5, cast=int)

# Session Hijacking & Timeout Controls
SESSION_IDLE_TIMEOUT_SECONDS = config('SESSION_IDLE_TIMEOUT_SECONDS', default=7200, cast=int)      # 2 hr idle timeout
SESSION_ABSOLUTE_TIMEOUT_SECONDS = config('SESSION_ABSOLUTE_TIMEOUT_SECONDS', default=43200, cast=int)  # 12 hr absolute timeout
SESSION_STRICT_DEVICE_CHECK = config('SESSION_STRICT_DEVICE_CHECK', default=True, cast=bool)       # User-Agent anomaly check
SESSION_STRICT_IP_CHECK = config('SESSION_STRICT_IP_CHECK', default=False, cast=bool)             # Strict IP binding

# Cookie security flags
SESSION_ENGINE = 'django.contrib.sessions.backends.cache'
SESSION_CACHE_ALIAS = 'default'
SESSION_COOKIE_NAME = 'kspg_session'
SESSION_COOKIE_HTTPONLY = True           # Not accessible via JavaScript
SESSION_COOKIE_SAMESITE = 'Lax'         # Prevents CSRF while allowing normal navigation
SESSION_COOKIE_SECURE = config('SESSION_COOKIE_SECURE', default=not DEBUG, cast=bool)
SESSION_COOKIE_PATH = '/'
SESSION_SAVE_EVERY_REQUEST = False       # We manage TTL manually in middleware

# Global Security Headers
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = 'DENY'
SECURE_REFERRER_POLICY = 'strict-origin-when-cross-origin'
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

# KSPG custom session cookie name (used by SessionValidationMiddleware)
KSPG_SESSION_COOKIE_NAME = 'kspg_sid'

# =============================================================================
# Auth
# =============================================================================
AUTH_USER_MODEL = 'accounts.CustomUser'

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator', 'OPTIONS': {'min_length': 8}},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

# =============================================================================
# =============================================================================
# Rate Limiting Configuration (django-ratelimit & Redis cache)
# =============================================================================
TESTING = 'test' in sys.argv
RATELIMIT_USE_CACHE = 'default'
RATELIMIT_FAIL_OPEN = False
RATELIMIT_ENABLE = config('RATELIMIT_ENABLE', default=(not TESTING), cast=bool)
RATELIMIT_VIEW = 'core.ratelimit.ratelimited_handler'

# =============================================================================
# REST Framework
# =============================================================================
REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': (
        'rest_framework_simplejwt.authentication.JWTAuthentication',
    ),
    # Authentication disabled for testing — all endpoints are publicly accessible
    'DEFAULT_PERMISSION_CLASSES': (
        'rest_framework.permissions.AllowAny',
    ),
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
    'DEFAULT_THROTTLE_CLASSES': [
        'core.ratelimit.NormalAPIRateThrottle',
    ],
    'DEFAULT_THROTTLE_RATES': {
        'anon': '120/min',
        'user': '200/min',
        'login_ip': '30/min',
        'login_user': '30/min',
        'password_reset': '60/min',
        'otp_verify': '60/min',
        'resend_otp': '60/min',
        'file_upload': '30/min',
        'admin_api': '60/min',
    },
    'EXCEPTION_HANDLER': 'ppsr.exceptions.ppsr_exception_handler',
    'DEFAULT_RENDERER_CLASSES': (
        'djangorestframework_camel_case.render.CamelCaseJSONRenderer',
        'djangorestframework_camel_case.render.CamelCaseBrowsableAPIRenderer',
    ),
    'DEFAULT_PARSER_CLASSES': (
        'djangorestframework_camel_case.parser.CamelCaseJSONParser',
        'rest_framework.parsers.FormParser',
        'rest_framework.parsers.MultiPartParser'
    ),
}


# =============================================================================
# JWT Settings
# =============================================================================
SIMPLE_JWT = {
    'ACCESS_TOKEN_LIFETIME': timedelta(
        minutes=config('ACCESS_TOKEN_LIFETIME_MINUTES', default=120, cast=int)
    ),
    'REFRESH_TOKEN_LIFETIME': timedelta(
        days=config('REFRESH_TOKEN_LIFETIME_DAYS', default=7, cast=int)
    ),
    'ROTATE_REFRESH_TOKENS': True,
    'BLACKLIST_AFTER_ROTATION': True,
    'UPDATE_LAST_LOGIN': True,
    'AUTH_HEADER_TYPES': ('Bearer',),
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
}

# =============================================================================
# CORS
# =============================================================================
CORS_ALLOWED_ORIGINS = config(
    'CORS_ALLOWED_ORIGINS',
    default='http://localhost:3000,http://localhost:5173',
    cast=Csv()
)
CORS_ALLOW_CREDENTIALS = True

# =============================================================================
# Internationalization
# =============================================================================
LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'Asia/Kolkata'
USE_I18N = True
USE_TZ = True

# =============================================================================
# Static & Media Files — Local Storage
# =============================================================================
STATIC_URL = 'static/'
STATIC_ROOT = BASE_DIR / 'staticfiles'

# Images are stored locally at: media/
# Served by Django dev server at: http://localhost:8000/media/<path>
MEDIA_URL = '/media/'
MEDIA_ROOT = BASE_DIR / 'media'

# =============================================================================
# File Upload Settings
# =============================================================================
MAX_UPLOAD_SIZE_MB = config('MAX_UPLOAD_SIZE_MB', default=10, cast=int)
MAX_UPLOAD_SIZE_BYTES = MAX_UPLOAD_SIZE_MB * 1024 * 1024
ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']
DATA_UPLOAD_MAX_MEMORY_SIZE = MAX_UPLOAD_SIZE_BYTES

# =============================================================================
# MinIO Object Storage Config
# =============================================================================
MINIO_USE_HTTPS = config('MINIO_USE_HTTPS', default=False, cast=bool)
_MINIO_ENDPOINT_RAW = config('MINIO_ENDPOINT', default=f'{PRIMARY_MINIO_ENDPOINT},{FALLBACK_MINIO_ENDPOINT}')
MINIO_ENDPOINTS, MINIO_ENDPOINT = resolve_minio_endpoint(_MINIO_ENDPOINT_RAW, use_https=MINIO_USE_HTTPS)
MINIO_ACCESS_KEY = config('MINIO_ACCESS_KEY', default='minioadmin')
MINIO_SECRET_KEY = config('MINIO_SECRET_KEY', default='minioadmin')
MINIO_BUCKET_NAME = config('MINIO_BUCKET_NAME', default='kaizenimages')
MINIO_REGION = config('MINIO_REGION', default='us-east-1')

# Modern Django 4.2+ STORAGES definition with MinIO Media Storage
STORAGES = {
    "default": {
        "BACKEND": "core.storage.MinioMediaStorage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}
# Note: DEFAULT_FILE_STORAGE is NOT set here because Django 4.2+ uses STORAGES["default"] above.
# Setting both causes ImproperlyConfigured: DEFAULT_FILE_STORAGE/STORAGES are mutually exclusive.


# =============================================================================
# Default Primary Key Field Type
# =============================================================================
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# =============================================================================
# Security Headers (enforced in production)
# =============================================================================
if not DEBUG:
    SECURE_BROWSER_XSS_FILTER = True
    SECURE_CONTENT_TYPE_NOSNIFF = True
    X_FRAME_OPTIONS = 'DENY'
    SECURE_HSTS_SECONDS = 31536000
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_HSTS_PRELOAD = True
    CSRF_COOKIE_SECURE = True
    SESSION_COOKIE_SECURE = True
    SECURE_SSL_REDIRECT = True

# =============================================================================
# Logging
# =============================================================================
LOGGING = {
    'version': 1,
    'disable_existing_loggers': False,
    'formatters': {
        'verbose': {
            'format': '{levelname} {asctime} {module} {process:d} {thread:d} {message}',
            'style': '{',
        },
        'simple': {
            'format': '{levelname} {asctime} {message}',
            'style': '{',
        },
    },
    'handlers': {
        'console': {
            'class': 'logging.StreamHandler',
            'formatter': 'simple',
        },
        'file': {
            'class': 'logging.FileHandler',
            'filename': BASE_DIR / 'logs' / 'kaizen_backend.log',
            'formatter': 'verbose',
        },
    },
    'root': {
        'handlers': ['console'],
        'level': 'INFO',
    },
    'loggers': {
        'django': {
            'handlers': ['console'],
            'level': 'INFO',
            'propagate': False,
        },
        'kaizen': {
            'handlers': ['console', 'file'] if not DEBUG else ['console'],
            'level': 'DEBUG' if DEBUG else 'INFO',
            'propagate': False,
        },
    },
}

# Create logs directory if it doesn't exist
LOGS_DIR = BASE_DIR / 'logs'
LOGS_DIR.mkdir(exist_ok=True)

# =============================================================================
# SMTP Email Configuration
# =============================================================================
EMAIL_BACKEND = 'django.core.mail.backends.smtp.EmailBackend'
EMAIL_HOST = config('EMAIL_HOST', default='smtp.gmail.com')
EMAIL_PORT = config('EMAIL_PORT', default=587, cast=int)
EMAIL_USE_TLS = config('EMAIL_USE_TLS', default=True, cast=bool)
EMAIL_HOST_USER = config('EMAIL_HOST_USER', default='')
EMAIL_HOST_PASSWORD = config('EMAIL_HOST_PASSWORD', default='').replace(' ', '')
EMAIL_TIMEOUT = config('EMAIL_TIMEOUT', default=5, cast=int)
DEFAULT_FROM_EMAIL = config('DEFAULT_FROM_EMAIL', default='KSPG Cockpit <no-reply@kspg.local>')

