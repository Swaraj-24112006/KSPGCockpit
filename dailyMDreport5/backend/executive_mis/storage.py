"""MinIO (S3-compatible) object storage client with dev-only local fallback."""
from __future__ import annotations

import logging
import mimetypes
import re
import socket
import uuid
from pathlib import Path, PurePosixPath
from typing import List, Optional, Tuple

import boto3
from botocore.config import Config
from botocore.exceptions import ClientError
from django.conf import settings

logger = logging.getLogger(__name__)

_STORAGE_SINGLETON: Optional["MisObjectStorage"] = None
_STORAGE_CONFIG_KEY: Optional[Tuple] = None
PRIMARY_MIS_MINIO_URL = "http://10.23.92.83:9000"
FALLBACK_MIS_MINIO_URL = "http://localhost:9000"


def _expand_minio_url_candidates(raw_value: str) -> List[str]:
    parts = [p.strip() for p in str(raw_value or "").split(",") if p.strip()]
    if not parts or (
        len(parts) == 1
        and parts[0].rstrip("/").lower() in ("http://localhost:9000", "http://127.0.0.1:9000", "localhost:9000", "127.0.0.1:9000")
    ):
        return [PRIMARY_MIS_MINIO_URL, FALLBACK_MIS_MINIO_URL]
    out = [p if "://" in p else f"http://{p}" for p in parts]
    if out == [PRIMARY_MIS_MINIO_URL]:
        out.append(FALLBACK_MIS_MINIO_URL)
    return out


def _resolve_active_minio_url(raw_value: str, timeout: float = 0.35) -> str:
    candidates = _expand_minio_url_candidates(raw_value)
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
                return candidate
        except OSError:
            continue
    return candidates[-1]


def guess_excel_content_type(filename: str) -> str:
    ext = PurePosixPath(str(filename or "")).suffix.lower()
    if ext == ".xlsx":
        return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    if ext == ".xlsm":
        return "application/vnd.ms-excel.sheet.macroEnabled.12"
    if ext == ".xls":
        return "application/vnd.ms-excel"
    if ext == ".csv":
        return "text/csv; charset=utf-8"
    guessed, _ = mimetypes.guess_type(filename or "")
    return guessed or "application/octet-stream"


def _sanitize_filename(filename: str) -> str:
    base = PurePosixPath(str(filename or "upload.xlsx").replace("\\", "/")).name
    cleaned = re.sub(r"[^a-zA-Z0-9._\-\s]", "_", base).strip()
    return cleaned or "upload.xlsx"


def build_object_key(
    period_ym: str,
    slot: str,
    filename: str,
    *,
    is_generated: bool = False,
    prefix: Optional[str] = None,
) -> str:
    pfx = (
        prefix
        if prefix is not None
        else str(getattr(settings, "MIS_MINIO_OBJECT_PREFIX", "daily-md-report") or "daily-md-report")
    ).strip("/")
    safe_slot = re.sub(r"[^a-zA-Z0-9_\-]", "_", str(slot or "misc"))
    safe_name = _sanitize_filename(filename)
    uid = uuid.uuid4().hex[:10]
    folder = "generated" if is_generated else "inputs"
    parts = [p for p in (pfx, "periods", period_ym, folder, safe_slot, f"{uid}_{safe_name}") if p]
    return "/".join(parts)


class MisObjectStorage:
    """Wrapper over MinIO S3 API with safe local filesystem fallback for offline dev/tests."""

    def __init__(
        self,
        *,
        backend: str = "minio",
        endpoint_url: str = f"{PRIMARY_MIS_MINIO_URL},{FALLBACK_MIS_MINIO_URL}",
        access_key: str = "minioadmin",
        secret_key: str = "minioadmin",
        bucket_name: str = "executive-mis",
        region: str = "us-east-1",
        secure: bool = False,
        local_dir: str = "",
    ) -> None:
        self.backend = (backend or "minio").strip().lower()
        self._endpoint_candidates = _expand_minio_url_candidates(endpoint_url)
        self.endpoint_url = _resolve_active_minio_url(endpoint_url)
        self.access_key = access_key
        self.secret_key = secret_key
        self.bucket_name = (bucket_name or "executive-mis").strip()
        self.region = (region or "us-east-1").strip()
        self.secure = bool(secure)
        default_local = Path(getattr(settings, "BASE_DIR", Path.cwd())) / "local_minio_fallback"
        self.local_root = Path(local_dir).resolve() if local_dir else default_local.resolve()
        self._client = None
        self._bucket_verified = False

    def _get_s3_client(self):
        if self._client is None:
            self.endpoint_url = _resolve_active_minio_url(",".join(self._endpoint_candidates))
            boto_cfg = Config(
                signature_version="s3v4",
                s3={"addressing_style": "path"},
                connect_timeout=5,
                read_timeout=30,
                retries={"max_attempts": 2, "mode": "standard"},
            )
            self._client = boto3.client(
                "s3",
                endpoint_url=self.endpoint_url,
                aws_access_key_id=self.access_key,
                aws_secret_access_key=self.secret_key,
                region_name=self.region,
                use_ssl=self.secure,
                config=boto_cfg,
            )
        return self._client

    def _resolve_local_path(self, key: str, bucket: Optional[str] = None) -> Path:
        bkt = (bucket or self.bucket_name).strip()
        if not bkt or ".." in Path(bkt).parts:
            raise ValueError("Invalid bucket name")
        clean_key = str(key or "").replace("\\", "/").lstrip("/")
        if not clean_key or ".." in PurePosixPath(clean_key).parts:
            raise ValueError("Invalid object key (path traversal blocked)")
        base = (self.local_root / bkt).resolve()
        try:
            base.relative_to(self.local_root)
        except ValueError as exc:
            raise ValueError("Invalid bucket path") from exc
        target = (base / clean_key).resolve()
        try:
            target.relative_to(base)
        except ValueError as exc:
            raise ValueError("Invalid object path (path traversal blocked)") from exc
        return target

    def ensure_bucket(self) -> None:
        if self.backend == "local":
            (self.local_root / self.bucket_name).mkdir(parents=True, exist_ok=True)
            self._bucket_verified = True
            return

        if self._bucket_verified:
            return

        client = self._get_s3_client()
        try:
            client.head_bucket(Bucket=self.bucket_name)
            self._bucket_verified = True
        except ClientError as exc:
            err_code = str(exc.response.get("Error", {}).get("Code", ""))
            status = exc.response.get("ResponseMetadata", {}).get("HTTPStatusCode")
            if status == 404 or err_code in ("404", "NoSuchBucket", "NotFound"):
                logger.info("Creating missing MinIO bucket %s", self.bucket_name)
                client.create_bucket(Bucket=self.bucket_name)
                self._bucket_verified = True
            else:
                raise

    def put_bytes(
        self,
        key: str,
        data: bytes,
        *,
        content_type: Optional[str] = None,
        bucket: Optional[str] = None,
    ) -> dict:
        bkt = (bucket or self.bucket_name).strip()
        ctype = content_type or guess_excel_content_type(key)
        if self.backend == "local":
            target = self._resolve_local_path(key, bucket=bkt)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            return {"backend": "local", "bucket": bkt, "key": key, "size": len(data)}

        self.ensure_bucket()
        client = self._get_s3_client()
        client.put_object(
            Bucket=bkt,
            Key=key,
            Body=data,
            ContentType=ctype,
        )
        return {"backend": "minio", "bucket": bkt, "key": key, "size": len(data)}

    def get_bytes(self, key: str, *, bucket: Optional[str] = None) -> bytes:
        bkt = (bucket or self.bucket_name).strip()
        if self.backend == "local":
            target = self._resolve_local_path(key, bucket=bkt)
            if not target.is_file():
                raise FileNotFoundError(f"Stored object not found: {key}")
            return target.read_bytes()

        client = self._get_s3_client()
        resp = client.get_object(Bucket=bkt, Key=key)
        body = resp["Body"]
        try:
            return body.read()
        finally:
            body.close()

    def exists(self, key: str, *, bucket: Optional[str] = None) -> bool:
        bkt = (bucket or self.bucket_name).strip()
        if self.backend == "local":
            try:
                return self._resolve_local_path(key, bucket=bkt).is_file()
            except ValueError:
                return False

        client = self._get_s3_client()
        try:
            client.head_object(Bucket=bkt, Key=key)
            return True
        except ClientError:
            return False

    def delete(self, key: str, *, bucket: Optional[str] = None) -> None:
        bkt = (bucket or self.bucket_name).strip()
        if self.backend == "local":
            target = self._resolve_local_path(key, bucket=bkt)
            if target.is_file():
                target.unlink()
            return

        client = self._get_s3_client()
        client.delete_object(Bucket=bkt, Key=key)


def _current_storage_config_key() -> Tuple:
    urls = list(getattr(settings, "MIS_MINIO_ENDPOINT_URLS", []) or [])
    raw_ep = ",".join(urls) if urls else str(
        getattr(settings, "MIS_MINIO_ENDPOINT_URL", f"{PRIMARY_MIS_MINIO_URL},{FALLBACK_MIS_MINIO_URL}") or ""
    ).strip()
    return (
        str(getattr(settings, "MIS_STORAGE_BACKEND", "minio") or "minio").strip().lower(),
        raw_ep,
        str(getattr(settings, "MIS_MINIO_ACCESS_KEY", "minioadmin") or "").strip(),
        str(getattr(settings, "MIS_MINIO_SECRET_KEY", "minioadmin") or "").strip(),
        str(getattr(settings, "MIS_MINIO_BUCKET_NAME", "executive-mis") or "executive-mis").strip(),
        str(getattr(settings, "MIS_MINIO_REGION", "us-east-1") or "us-east-1").strip(),
        bool(getattr(settings, "MIS_MINIO_SECURE", False)),
        str(getattr(settings, "MIS_LOCAL_STORAGE_DIR", "") or "").strip(),
    )


def reset_mis_storage_singleton() -> None:
    global _STORAGE_SINGLETON, _STORAGE_CONFIG_KEY
    _STORAGE_SINGLETON = None
    _STORAGE_CONFIG_KEY = None


def get_mis_storage() -> MisObjectStorage:
    global _STORAGE_SINGLETON, _STORAGE_CONFIG_KEY
    cfg_key = _current_storage_config_key()
    if _STORAGE_SINGLETON is None or _STORAGE_CONFIG_KEY != cfg_key:
        _STORAGE_SINGLETON = MisObjectStorage(
            backend=cfg_key[0],
            endpoint_url=cfg_key[1],
            access_key=cfg_key[2],
            secret_key=cfg_key[3],
            bucket_name=cfg_key[4],
            region=cfg_key[5],
            secure=cfg_key[6],
            local_dir=cfg_key[7],
        )
        _STORAGE_CONFIG_KEY = cfg_key
    return _STORAGE_SINGLETON
