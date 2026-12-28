"""MinIO private bucket storage wrapper for five_s evidence photos."""

import io
import socket
import time
from dataclasses import dataclass

from django.conf import settings
from minio import Minio
import urllib3

PRIMARY_MINIO_ENDPOINT = '10.23.92.83:9000'
FALLBACK_MINIO_ENDPOINT = 'localhost:9000'
_ENDPOINT_CACHE: dict[str, object] = {'endpoint': None, 'checked_at': 0.0}


def _resolve_active_minio_endpoint() -> str:
    now = time.monotonic()
    cached = _ENDPOINT_CACHE.get('endpoint')
    if isinstance(cached, str) and cached and (now - float(_ENDPOINT_CACHE.get('checked_at') or 0.0) < 30.0):
        return cached

    candidates = list(getattr(settings, 'MINIO_ENDPOINTS', []) or [])
    if not candidates:
        raw = str(getattr(settings, 'MINIO_ENDPOINT', '') or '').strip()
        if not raw or raw.lower() in ('localhost:9000', '127.0.0.1:9000'):
            candidates = [PRIMARY_MINIO_ENDPOINT, FALLBACK_MINIO_ENDPOINT]
        elif ',' in raw:
            candidates = [p.strip() for p in raw.split(',') if p.strip()]
        elif raw == PRIMARY_MINIO_ENDPOINT:
            candidates = [PRIMARY_MINIO_ENDPOINT, FALLBACK_MINIO_ENDPOINT]
        else:
            candidates = [raw]

    secure = bool(getattr(settings, 'MINIO_SECURE', False))
    for candidate in candidates:
        host_port = candidate.split('://', 1)[-1].split('/', 1)[0]
        if ':' in host_port:
            host, port_str = host_port.rsplit(':', 1)
            port = int(port_str)
        else:
            host = host_port
            port = 443 if secure else 80
        try:
            with socket.create_connection((host, port), timeout=0.35):
                _ENDPOINT_CACHE['endpoint'] = candidate
                _ENDPOINT_CACHE['checked_at'] = now
                return candidate
        except OSError:
            continue

    _ENDPOINT_CACHE['endpoint'] = candidates[-1]
    _ENDPOINT_CACHE['checked_at'] = now
    return candidates[-1]


class StorageBackendError(RuntimeError):
    """Raised when object storage fails."""


@dataclass
class MinioStorageBackend:
    client: Minio
    bucket: str

    def ensure_bucket(self) -> None:
        if not self.client.bucket_exists(self.bucket):
            self.client.make_bucket(self.bucket)

    def put_object(self, object_key: str, data: bytes, content_type: str) -> None:
        self.ensure_bucket()
        stream = io.BytesIO(data)
        self.client.put_object(
            self.bucket,
            object_key,
            stream,
            length=len(data),
            content_type=content_type,
        )

    def get_object_bytes(self, object_key: str) -> bytes:
        response = self.client.get_object(self.bucket, object_key)
        try:
            return response.read()
        finally:
            response.close()
            response.release_conn()

    def delete_object(self, object_key: str) -> None:
        self.client.remove_object(self.bucket, object_key)


def get_storage_backend() -> MinioStorageBackend:
    http_client = urllib3.PoolManager(
        timeout=urllib3.Timeout(connect=0.5, read=2.0),
        retries=urllib3.Retry(total=0, connect=0, read=0, status=0),
        maxsize=10,
    )
    client = Minio(
        _resolve_active_minio_endpoint(),
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        secure=settings.MINIO_SECURE,
        http_client=http_client,
    )
    return MinioStorageBackend(client=client, bucket=settings.MINIO_BUCKET_FIVE_S)
