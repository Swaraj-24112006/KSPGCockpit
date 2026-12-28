"""
Standalone Django settings for Daily-MD-report (port 8006).

Only the `executive_mis` app and the clearly marked `MIS_*` settings block below
are needed when merging into an existing Django monolith.
"""
from __future__ import annotations

import os
import socket
from pathlib import Path

from dotenv import load_dotenv

PRIMARY_MIS_MINIO_URL = "http://10.23.92.83:9000"
FALLBACK_MIS_MINIO_URL = "http://localhost:9000"


def _build_mis_minio_candidates(raw_value: str) -> list[str]:
    parts = [p.strip() for p in str(raw_value or "").split(",") if p.strip()]
    if not parts or (
        len(parts) == 1
        and parts[0].rstrip("/").lower() in ("http://localhost:9000", "http://127.0.0.1:9000", "localhost:9000", "127.0.0.1:9000")
    ):
        return [PRIMARY_MIS_MINIO_URL, FALLBACK_MIS_MINIO_URL]
    return [p if "://" in p else f"http://{p}" for p in parts]


def _resolve_mis_minio_url(raw_value: str, timeout: float = 0.35) -> tuple[list[str], str]:
    candidates = _build_mis_minio_candidates(raw_value)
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
PROJECT_ROOT = BASE_DIR.parent
FRONTEND_DIST_DIR = PROJECT_ROOT / "dist"

# Load backend/.env without overriding explicit shell environment variables
load_dotenv(BASE_DIR / ".env", override=False)


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None or raw.strip() == "":
        return default
    return raw.strip().lower() in ("1", "true", "yes", "on")


def _env_int(name: str, default: int) -> int:
    raw = os.environ.get(name)
    if raw is None or raw.strip() == "":
        return default
    try:
        return int(raw.strip())
    except ValueError:
        return default


SECRET_KEY = os.environ.get("DJANGO_SECRET_KEY", "change-me-in-production")
COCKPIT_JWT_SECRET = os.environ.get("COCKPIT_JWT_SECRET", SECRET_KEY).strip() or SECRET_KEY
DEBUG = _env_bool("DJANGO_DEBUG", True)

_allowed_raw = os.environ.get("DJANGO_ALLOWED_HOSTS", "localhost,127.0.0.1,0.0.0.0,*")
ALLOWED_HOSTS = [h.strip() for h in _allowed_raw.split(",") if h.strip()]

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "executive_mis",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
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
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"

# Database: PostgreSQL by default; empty POSTGRES_DB falls back to local SQLite for offline dev/tests ONLY.
_pg_db = os.environ.get("POSTGRES_DB", "").strip()
if _pg_db:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.postgresql",
            "NAME": _pg_db,
            "USER": os.environ.get("POSTGRES_USER", "postgres"),
            "PASSWORD": os.environ.get("POSTGRES_PASSWORD", "postgres"),
            "HOST": os.environ.get("POSTGRES_HOST", "127.0.0.1"),
            "PORT": os.environ.get("POSTGRES_PORT", "5432"),
            "CONN_MAX_AGE": _env_int("POSTGRES_CONN_MAX_AGE", 60),
        }
    }
else:
    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "local_dev.sqlite3",
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator"},
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
    {"NAME": "django.contrib.auth.password_validation.NumericPasswordValidator"},
]

LANGUAGE_CODE = "en-us"
TIME_ZONE = os.environ.get("DJANGO_TIME_ZONE", "Asia/Kolkata")
USE_I18N = True
USE_TZ = True

STATIC_URL = "static/"
STATIC_ROOT = BASE_DIR / "staticfiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# IIS ARR / reverse proxy headers
USE_X_FORWARDED_HOST = True
SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")

# Upload limits (matched with view-level validation: <=30 MB/file, <=250 files)
DATA_UPLOAD_MAX_NUMBER_FILES = 300
DATA_UPLOAD_MAX_MEMORY_SIZE = 120 * 1024 * 1024  # 120 MB
FILE_UPLOAD_MAX_MEMORY_SIZE = 30 * 1024 * 1024   # 30 MB

# ==============================================================================
# COPY THIS BLOCK INTO THE MONOLITH settings.py
# ==============================================================================
# Storage (MinIO S3-compatible object store; "local" is dev-only fallback)
MIS_STORAGE_BACKEND = os.environ.get("MIS_STORAGE_BACKEND", "minio").strip().lower()
_MIS_MINIO_RAW = os.environ.get(
    "MIS_MINIO_ENDPOINT_URL",
    f"{PRIMARY_MIS_MINIO_URL},{FALLBACK_MIS_MINIO_URL}",
).strip()
MIS_MINIO_ENDPOINT_URLS, MIS_MINIO_ENDPOINT_URL = _resolve_mis_minio_url(_MIS_MINIO_RAW)
MIS_MINIO_ACCESS_KEY = os.environ.get("MIS_MINIO_ACCESS_KEY", "minioadmin").strip()
MIS_MINIO_SECRET_KEY = os.environ.get("MIS_MINIO_SECRET_KEY", "minioadmin").strip()
MIS_MINIO_BUCKET_NAME = os.environ.get("MIS_MINIO_BUCKET_NAME", "executive-mis").strip()
MIS_MINIO_REGION = os.environ.get("MIS_MINIO_REGION", "us-east-1").strip()
MIS_MINIO_SECURE = _env_bool("MIS_MINIO_SECURE", False)
MIS_MINIO_OBJECT_PREFIX = os.environ.get("MIS_MINIO_OBJECT_PREFIX", "daily-md-report").strip("/")
MIS_LOCAL_STORAGE_DIR = os.environ.get("MIS_LOCAL_STORAGE_DIR", "").strip() or str(
    BASE_DIR / "local_minio_fallback"
)

# Auth / RBAC / CSRF policy
MIS_ENFORCE_AUTH = _env_bool("MIS_ENFORCE_AUTH", False)
MIS_ALLOW_ANONYMOUS_READ = _env_bool("MIS_ALLOW_ANONYMOUS_READ", True)
MIS_REQUIRE_CSRF = _env_bool("MIS_REQUIRE_CSRF", False)
MIS_PASSWORD_REQUIRED_AUTH = _env_bool("MIS_PASSWORD_REQUIRED_AUTH", False)
ADMIN_PASSCODE = os.environ.get("ADMIN_PASSCODE", "").strip()

# Period & bootstrap defaults (leave MIS_DEFAULT_REF_DATE empty -> no dummy dates)
MIS_DEFAULT_PERIOD_YM = os.environ.get("MIS_DEFAULT_PERIOD_YM", "").strip()
MIS_DEFAULT_REF_DATE = os.environ.get("MIS_DEFAULT_REF_DATE", "").strip()
MIS_INITIAL_INPUT_DIR = os.environ.get("MIS_INITIAL_INPUT_DIR", "../Input").strip()
# ==============================================================================
# END MONOLITH COPY BLOCK
# ==============================================================================
