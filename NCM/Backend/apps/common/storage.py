import socket
import time

from django.conf import settings
from storages.backends.s3 import S3Storage

PRIMARY_S3_ENDPOINT_URL = "http://10.23.92.83:9000"
FALLBACK_S3_ENDPOINT_URL = "http://localhost:9000"
_ENDPOINT_CACHE = {"url": None, "checked_at": 0.0}


def resolve_ncm_minio_endpoint(*, force: bool = False) -> str:
    """Resolve active MinIO endpoint, trying 10.23.92.83:9000 before localhost:9000."""
    now = time.monotonic()
    cached = _ENDPOINT_CACHE.get("url")
    if not force and isinstance(cached, str) and cached and (now - float(_ENDPOINT_CACHE.get("checked_at") or 0.0) < 30.0):
        return cached

    candidates = list(getattr(settings, "AWS_S3_ENDPOINT_URLS", []) or [])
    if not candidates:
        raw = str(getattr(settings, "AWS_S3_ENDPOINT_URL", "") or "").strip()
        if not raw or raw.rstrip("/").lower() in ("http://localhost:9000", "http://127.0.0.1:9000", "localhost:9000", "127.0.0.1:9000"):
            candidates = [PRIMARY_S3_ENDPOINT_URL, FALLBACK_S3_ENDPOINT_URL]
        elif "," in raw:
            candidates = [p.strip() if "://" in p else f"http://{p.strip()}" for p in raw.split(",") if p.strip()]
        elif raw.rstrip("/") == PRIMARY_S3_ENDPOINT_URL:
            candidates = [PRIMARY_S3_ENDPOINT_URL, FALLBACK_S3_ENDPOINT_URL]
        else:
            candidates = [raw]

    for candidate in candidates:
        host_port = candidate.split("://", 1)[-1].split("/", 1)[0]
        if ":" in host_port:
            host, port_str = host_port.rsplit(":", 1)
            port = int(port_str)
        else:
            host = host_port
            port = 443 if candidate.lower().startswith("https://") else 80
        try:
            with socket.create_connection((host, port), timeout=0.35):
                _ENDPOINT_CACHE["url"] = candidate
                _ENDPOINT_CACHE["checked_at"] = now
                return candidate
        except OSError:
            continue

    _ENDPOINT_CACHE["url"] = candidates[-1]
    _ENDPOINT_CACHE["checked_at"] = now
    return candidates[-1]


class NcmS3Storage(S3Storage):
    """MinIO/S3 storage backend enforcing the 'ncm/' key prefix."""

    location = settings.NCM_STORAGE_PREFIX.strip("/")
    file_overwrite = False

    @property
    def connection(self):
        resolved = resolve_ncm_minio_endpoint()
        if resolved != getattr(self, "endpoint_url", None):
            self.endpoint_url = resolved
            self._connections.connection = None
        return super().connection
