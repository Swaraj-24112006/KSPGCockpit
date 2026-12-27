"""Django settings for standalone 5S backend (port 8009)."""

import os
import sys
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / '.env')


def _env_bool(name: str, default: bool = False) -> bool:
    raw = os.environ.get(name)
    if raw is None:
        return default
    return raw.strip().lower() in {'1', 'true', 'yes', 'on'}


SECRET_KEY = (
    os.environ.get('DJANGO_SECRET_KEY')
    or os.environ.get('SECRET_KEY')
    or 'dev-only-five-s-django-secret-key-not-for-prod'
)
JWT_SIGNING_KEY = (
    os.environ.get('JWT_SIGNING_KEY')
    or os.environ.get('COCKPIT_JWT_SECRET')
    or SECRET_KEY
)

DEBUG = _env_bool('DJANGO_DEBUG', default=_env_bool('DEBUG', default=True))
_hosts_raw = os.environ.get('DJANGO_ALLOWED_HOSTS') or os.environ.get('ALLOWED_HOSTS') or '127.0.0.1,localhost'
ALLOWED_HOSTS = [h.strip() for h in _hosts_raw.split(',') if h.strip()]

USE_X_FORWARDED_HOST = True
SECURE_PROXY_SSL_HEADER = ('HTTP_X_FORWARDED_PROTO', 'https')

INSTALLED_APPS = [
    'django.contrib.admin',
    'django.contrib.auth',
    'django.contrib.contenttypes',
    'django.contrib.sessions',
    'django.contrib.messages',
    'django.contrib.staticfiles',
    'rest_framework',
    'five_s',
]

MIDDLEWARE = [
    'django.middleware.security.SecurityMiddleware',
    'django.contrib.sessions.middleware.SessionMiddleware',
    'django.middleware.common.CommonMiddleware',
    'django.middleware.csrf.CsrfViewMiddleware',
    'django.contrib.auth.middleware.AuthenticationMiddleware',
    'django.contrib.messages.middleware.MessageMiddleware',
    'django.middleware.clickjacking.XFrameOptionsMiddleware',
]

ROOT_URLCONF = 'config.urls'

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

RUNNING_TESTS = (
    'test' in sys.argv
    or 'pytest' in sys.argv[0]
    or os.environ.get('DJANGO_USE_SQLITE_FOR_TESTS', '').strip() == '1'
)

if RUNNING_TESTS and os.environ.get('DJANGO_TEST_POSTGRES', '').strip() != '1':
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.sqlite3',
            'NAME': BASE_DIR / 'test_db.sqlite3',
        }
    }
else:
    DATABASES = {
        'default': {
            'ENGINE': 'django.db.backends.postgresql',
            'NAME': os.environ.get('DB_NAME') or os.environ.get('DATABASE_NAME', 'five_s'),
            'USER': os.environ.get('DB_USER') or os.environ.get('DATABASE_USER', 'postgres'),
            'PASSWORD': os.environ.get('DB_PASSWORD') or os.environ.get('DATABASE_PASSWORD', ''),
            'HOST': os.environ.get('DB_HOST') or os.environ.get('DATABASE_HOST', '127.0.0.1'),
            'PORT': os.environ.get('DB_PORT') or os.environ.get('DATABASE_PORT', '5432'),
        }
    }

AUTH_PASSWORD_VALIDATORS = [
    {'NAME': 'django.contrib.auth.password_validation.UserAttributeSimilarityValidator'},
    {'NAME': 'django.contrib.auth.password_validation.MinimumLengthValidator'},
    {'NAME': 'django.contrib.auth.password_validation.CommonPasswordValidator'},
    {'NAME': 'django.contrib.auth.password_validation.NumericPasswordValidator'},
]

LANGUAGE_CODE = 'en-us'
TIME_ZONE = 'UTC'
USE_I18N = True
USE_TZ = True
FIVE_S_LOCAL_TZ = 'Asia/Kolkata'

STATIC_URL = 'static/'
DEFAULT_AUTO_FIELD = 'django.db.models.BigAutoField'

# MinIO configuration
MINIO_ENDPOINT = os.environ.get('MINIO_ENDPOINT', '127.0.0.1:9000')
MINIO_ACCESS_KEY = os.environ.get('MINIO_ACCESS_KEY', 'minioadmin')
MINIO_SECRET_KEY = os.environ.get('MINIO_SECRET_KEY', 'minioadmin')
MINIO_SECURE = _env_bool('MINIO_SECURE', default=_env_bool('MINIO_USE_HTTPS', default=False))
MINIO_BUCKET_FIVE_S = os.environ.get('MINIO_BUCKET_FIVE_S', 'five-s-evidence')
MINIO_PUBLIC_URL = os.environ.get('MINIO_PUBLIC_URL', '').strip()

FIVE_S_MAX_PHOTO_BYTES = int(os.environ.get('FIVE_S_MAX_PHOTO_BYTES', str(8 * 1024 * 1024)))
FIVE_S_SERVICE_PORT = 8009

# Cockpit central directory integration (single source of truth for users/roles)
COCKPIT_API_URL = os.environ.get('COCKPIT_API_URL', 'http://127.0.0.1:8000/api/v1').rstrip('/')
FIVE_S_VERIFY_COCKPIT_DIRECTORY = _env_bool(
    'FIVE_S_VERIFY_COCKPIT_DIRECTORY',
    default=not RUNNING_TESTS,
)

SIMPLE_JWT = {
    'ALGORITHM': 'HS256',
    'SIGNING_KEY': JWT_SIGNING_KEY,
    'ACCESS_TOKEN_LIFETIME': timedelta(hours=8),
    'REFRESH_TOKEN_LIFETIME': timedelta(days=7),
    'USER_ID_FIELD': 'id',
    'USER_ID_CLAIM': 'user_id',
}

REST_FRAMEWORK = {
    'DEFAULT_AUTHENTICATION_CLASSES': [
        'five_s.authentication.StatelessJWTAuthentication',
    ],
    'DEFAULT_PERMISSION_CLASSES': [
        'rest_framework.permissions.IsAuthenticated',
    ],
    'DEFAULT_PAGINATION_CLASS': 'rest_framework.pagination.PageNumberPagination',
    'PAGE_SIZE': 50,
}
