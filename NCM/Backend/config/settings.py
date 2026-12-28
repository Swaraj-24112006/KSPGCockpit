from pathlib import Path
import socket
import sys
from decouple import Config, Csv, RepositoryEnv, config as default_config
from django.core.exceptions import ImproperlyConfigured

PRIMARY_S3_ENDPOINT_URL = "http://10.23.92.83:9000"
FALLBACK_S3_ENDPOINT_URL = "http://localhost:9000"


def _build_s3_endpoint_candidates(raw_value: str) -> list[str]:
    parts = [p.strip() for p in str(raw_value or "").split(",") if p.strip()]
    if not parts or (
        len(parts) == 1
        and parts[0].rstrip("/").lower() in ("http://localhost:9000", "http://127.0.0.1:9000", "localhost:9000", "127.0.0.1:9000")
    ):
        return [PRIMARY_S3_ENDPOINT_URL, FALLBACK_S3_ENDPOINT_URL]
    return [p if "://" in p else f"http://{p}" for p in parts]


def _resolve_s3_endpoint_url(raw_value: str, timeout: float = 0.35) -> tuple[list[str], str]:
    candidates = _build_s3_endpoint_candidates(raw_value)
    for candidate in candidates:
        host_port = candidate.split("://", 1)[-1].split("/", 1)[0]
        if ":" in host_port:
            host, port_str = host_port.rsplit(":", 1)
            port = int(port_str)
        else:
            host = host_port
            port = 443 if candidate.lower().startswith("https://") else 80
        try:
            with socket.create_connection((host, port), timeout=timeout):
                return candidates, candidate
        except OSError:
            continue
    return candidates, candidates[-1]

BASE_DIR = Path(__file__).resolve().parent.parent

env_file = BASE_DIR / ".env"
env = Config(RepositoryEnv(str(env_file))) if env_file.exists() else default_config

DEBUG = env("DEBUG", default=False, cast=bool)
NCM_PORT = env("NCM_PORT", default=8007, cast=int)

_raw_secret_key = env("SECRET_KEY", default="")
if not _raw_secret_key:
    if DEBUG or "pytest" in sys.modules or "test" in sys.argv:
        _raw_secret_key = "dev-test-only-insecure-secret-key"
    else:
        raise ImproperlyConfigured(
            "SECRET_KEY environment variable must be set when DEBUG is False."
        )
SECRET_KEY = _raw_secret_key

ALLOWED_HOSTS = env("ALLOWED_HOSTS", default="localhost,127.0.0.1", cast=Csv())

INSTALLED_APPS = [
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.staticfiles",
    "corsheaders",
    "rest_framework",
    "drf_spectacular",
    "storages",
    "apps.common",
    "apps.masterdata",
    "apps.ncr",
    "apps.alerts",
    "apps.reports",
]

MIDDLEWARE = [
    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.security.SecurityMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

DATABASES = {
    "default": {
        "ENGINE": env("DB_ENGINE", default="django.db.backends.postgresql"),
        "NAME": env("DB_NAME", default="ncm_db"),
        "USER": env("DB_USER", default="ncm_user"),
        "PASSWORD": env("DB_PASSWORD", default="ncm_password"),
        "HOST": env("DB_HOST", default="localhost"),
        "PORT": env("DB_PORT", default="5432"),
    }
}
if DATABASES["default"]["ENGINE"] == "django.db.backends.sqlite3":
    DATABASES["default"]["OPTIONS"] = {
        "timeout": 30,
        "transaction_mode": "IMMEDIATE",
    }

LANGUAGE_CODE = "en-us"
TIME_ZONE = "UTC"
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# Strict CORS & Security Headers
CORS_ALLOW_ALL_ORIGINS = False
CORS_ALLOWED_ORIGINS = env(
    "CORS_ALLOWED_ORIGINS",
    default="http://localhost:5173,http://127.0.0.1:5173",
    cast=Csv(),
)
CORS_ALLOW_CREDENTIALS = env("CORS_ALLOW_CREDENTIALS", default=True, cast=bool)

DATA_UPLOAD_MAX_MEMORY_SIZE = env(
    "DATA_UPLOAD_MAX_MEMORY_SIZE", default=5 * 1024 * 1024, cast=int
)
FILE_UPLOAD_MAX_MEMORY_SIZE = env(
    "FILE_UPLOAD_MAX_MEMORY_SIZE", default=5 * 1024 * 1024, cast=int
)
SECURE_CONTENT_TYPE_NOSNIFF = True
X_FRAME_OPTIONS = "DENY"
SECURE_REFERRER_POLICY = "strict-origin-when-cross-origin"
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
if not DEBUG:
    SESSION_COOKIE_SECURE = True
    CSRF_COOKIE_SECURE = True
    SECURE_HSTS_SECONDS = env("SECURE_HSTS_SECONDS", default=31536000, cast=int)
    SECURE_HSTS_INCLUDE_SUBDOMAINS = True
    SECURE_SSL_REDIRECT = env("SECURE_SSL_REDIRECT", default=False, cast=bool)

# DRF & Cockpit Stateless JWT
REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTStatelessUserAuthentication",
    ),
    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),
    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
    "DEFAULT_PAGINATION_CLASS": "rest_framework.pagination.PageNumberPagination",
    "PAGE_SIZE": 25,
    "EXCEPTION_HANDLER": "apps.common.exceptions.ncm_exception_handler",
    "DEFAULT_THROTTLE_RATES": {
        "gate_scan": env("NCM_THROTTLE_GATE_SCAN", default="60/min"),
        "signoff": env("NCM_THROTTLE_SIGNOFF", default="20/min"),
        "pin_verify": env("NCM_THROTTLE_PIN_VERIFY", default="10/min"),
    },
}

SIMPLE_JWT = {
    "ALGORITHM": "HS256",
    "SIGNING_KEY": SECRET_KEY,
    "VERIFYING_KEY": None,
    "AUTH_HEADER_TYPES": ("Bearer",),
    "AUTH_HEADER_NAME": "HTTP_AUTHORIZATION",
    "USER_ID_CLAIM": "user_id",
    "AUTH_TOKEN_CLASSES": ("rest_framework_simplejwt.tokens.AccessToken",),
    "TOKEN_USER_CLASS": "apps.common.authentication.CockpitTokenUser",
}

SPECTACULAR_SETTINGS = {
    "TITLE": "KSPG Cockpit — NCM API",
    "DESCRIPTION": "Non-Conformity Material (NCM) Module REST API",
    "VERSION": "1.0.0",
    "SERVE_INCLUDE_SCHEMA": False,
    "SCHEMA_PATH_PREFIX": r"/api/v1/ncm",
    "SCHEMA_PATH_PREFIX_TRIM": True,
    "COMPONENT_SPLIT_REQUEST": True,
    "ENUM_NAME_OVERRIDES": {
        "NcmRoleEnum": "apps.common.models.NcmRole",
        "ProductCategoryEnum": "apps.masterdata.models.ProductCategory",
        "DispositionTypeEnum": "apps.ncr.models.DispositionType",
    },
    "SERVERS": [
        {
            "url": "https://cockpit.company.com/api/v1/ncm/",
            "description": "Production (IIS Reverse Proxy)",
        },
        {
            "url": f"http://localhost:{NCM_PORT}/api/v1/ncm/",
            "description": "Local Development",
        },
    ],
}

# MinIO / S3 Object Storage (tries http://10.23.92.83:9000 first, then http://localhost:9000)
AWS_ACCESS_KEY_ID = env("AWS_ACCESS_KEY_ID", default="minioadmin")
AWS_SECRET_ACCESS_KEY = env("AWS_SECRET_ACCESS_KEY", default="minioadmin")
AWS_STORAGE_BUCKET_NAME = env("AWS_STORAGE_BUCKET_NAME", default="kspg-media")
_RAW_S3_ENDPOINT_URL = env("AWS_S3_ENDPOINT_URL", default=f"{PRIMARY_S3_ENDPOINT_URL},{FALLBACK_S3_ENDPOINT_URL}")
AWS_S3_ENDPOINT_URLS, AWS_S3_ENDPOINT_URL = _resolve_s3_endpoint_url(_RAW_S3_ENDPOINT_URL)
AWS_S3_REGION_NAME = env("AWS_S3_REGION_NAME", default="us-east-1")
AWS_S3_USE_SSL = env("AWS_S3_USE_SSL", default=False, cast=bool)
AWS_S3_VERIFY = env("AWS_S3_VERIFY", default=False, cast=bool)
AWS_S3_ADDRESSING_STYLE = env("AWS_S3_ADDRESSING_STYLE", default="path")
AWS_DEFAULT_ACL = None
AWS_QUERYSTRING_AUTH = True
NCM_STORAGE_PREFIX = env("NCM_STORAGE_PREFIX", default="ncm/")

STORAGES = {
    "default": {
        "BACKEND": "apps.common.storage.NcmS3Storage",
    },
    "staticfiles": {
        "BACKEND": "django.contrib.staticfiles.storage.StaticFilesStorage",
    },
}

# Structured JSON Logging
LOGGING = {
    "version": 1,
    "disable_existing_loggers": False,
    "formatters": {
        "json": {
            "()": "apps.common.logging.JsonLogFormatter",
        },
    },
    "handlers": {
        "console": {
            "class": "logging.StreamHandler",
            "formatter": "json",
        },
    },
    "root": {
        "handlers": ["console"],
        "level": env("LOG_LEVEL", default="INFO"),
    },
    "loggers": {
        "django": {
            "handlers": ["console"],
            "level": env("DJANGO_LOG_LEVEL", default="INFO"),
            "propagate": False,
        },
        "apps": {
            "handlers": ["console"],
            "level": env("LOG_LEVEL", default="INFO"),
            "propagate": False,
        },
    },
}
