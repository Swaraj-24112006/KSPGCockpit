import io
import re
import json
import base64
import socket
import time
import boto3
from botocore.client import Config
from botocore.exceptions import ClientError
from django.conf import settings

_s3_client = None
_active_endpoint = None
_checked_at = 0.0
_storage_config = None
PRIMARY_MINIO_URL = 'http://10.23.92.83:9000'
FALLBACK_MINIO_URL = 'http://localhost:9000'


def _expand_endpoint_candidates(cfg: dict) -> list[str]:
    explicit = cfg.get('endpoints')
    if isinstance(explicit, list) and explicit:
        return [str(e).strip() for e in explicit if str(e).strip()]
    raw = str(cfg.get('endpoint', '') or '').strip()
    fallback = str(cfg.get('fallbackEndpoint', '') or '').strip()
    parts = [p.strip() for p in raw.split(',') if p.strip()]
    if fallback and fallback not in parts:
        parts.append(fallback)
    if not parts or (
        len(parts) == 1
        and parts[0].rstrip('/').lower() in ('http://localhost:9000', 'http://127.0.0.1:9000', 'localhost:9000', '127.0.0.1:9000')
    ):
        return [PRIMARY_MINIO_URL, FALLBACK_MINIO_URL]
    out = [p if '://' in p else f'http://{p}' for p in parts]
    if out == [PRIMARY_MINIO_URL]:
        out.append(FALLBACK_MINIO_URL)
    return out


def _resolve_active_endpoint(cfg: dict, force: bool = False) -> str:
    global _s3_client, _active_endpoint, _checked_at
    now = time.monotonic()
    if not force and _active_endpoint and (now - _checked_at < 30.0):
        return _active_endpoint

    candidates = _expand_endpoint_candidates(cfg)
    for candidate in candidates:
        host_port = candidate.split('://', 1)[-1].split('/', 1)[0]
        if ':' in host_port:
            host, port_str = host_port.rsplit(':', 1)
            port = int(port_str)
        else:
            host = host_port
            port = 443 if candidate.lower().startswith('https://') else 80
        try:
            with socket.create_connection((host, port), timeout=0.35):
                if _active_endpoint != candidate:
                    _s3_client = None
                _active_endpoint = candidate
                _checked_at = now
                return candidate
        except OSError:
            continue

    _active_endpoint = candidates[-1]
    _checked_at = now
    return candidates[-1]


def get_storage_config():
    global _storage_config
    if _storage_config is not None:
        return _storage_config

    try:
        with open(settings.MASTER_CONFIG_PATH, 'r') as f:
            cfg = json.load(f)
            _storage_config = cfg.get('storage', {})
    except Exception:
        _storage_config = {
            'endpoints': [PRIMARY_MINIO_URL, FALLBACK_MINIO_URL],
            'endpoint': PRIMARY_MINIO_URL,
            'fallbackEndpoint': FALLBACK_MINIO_URL,
            'bucket': 'tpm-evidence',
            'region': 'us-east-1',
            'accessKey': 'minioadmin',
            'secretKey': 'minioadmin',
            'publicBaseUrl': f'{PRIMARY_MINIO_URL}/tpm-evidence',
            'objectPrefix': 'evidence/',
        }
    return _storage_config


def get_s3_client():
    global _s3_client
    cfg = get_storage_config()
    endpoint = _resolve_active_endpoint(cfg)
    if _s3_client is not None:
        return _s3_client

    _s3_client = boto3.client(
        's3',
        endpoint_url=endpoint,
        aws_access_key_id=cfg.get('accessKey', 'minioadmin'),
        aws_secret_access_key=cfg.get('secretKey', 'minioadmin'),
        region_name=cfg.get('region', 'us-east-1'),
        config=Config(
            s3={'addressing_style': 'path'},
            signature_version='s3v4',
            connect_timeout=1,
            read_timeout=3,
            retries={'max_attempts': 1},
        ),
    )
    return _s3_client


def ensure_bucket_exists():
    client = get_s3_client()
    cfg = get_storage_config()
    bucket = cfg.get('bucket', 'tpm-evidence')

    try:
        client.head_bucket(Bucket=bucket)
        return False  # Already exists
    except ClientError as err:
        error_code = err.response.get('Error', {}).get('Code')
        if error_code in ['404', 'NoSuchBucket']:
            client.create_bucket(Bucket=bucket)
            # Set bucket policy to allow read if needed
            return True
        return False
    except Exception as e:
        print(f"Warning: MinIO ensure_bucket_exists failed: {e}")
        return False


def upload_evidence(object_key, data, content_type='image/jpeg', metadata=None):
    client = get_s3_client()
    cfg = get_storage_config()
    bucket = cfg.get('bucket', 'tpm-evidence')
    prefix = cfg.get('objectPrefix', 'evidence/')

    # Handle base64
    if isinstance(data, str):
        match = re.match(r'^data:[^;]+;base64,(.+)$', data)
        if match:
            raw_bytes = base64.b64decode(match.group(1))
        else:
            raw_bytes = base64.b64decode(data)
    else:
        raw_bytes = data

    if not object_key.startswith(prefix) and not object_key.startswith('reference/'):
        full_key = f"{prefix}{object_key}"
    else:
        full_key = object_key

    s3_meta = {}
    if metadata:
        for k, v in metadata.items():
            clean_k = re.sub(r'([A-Z])', r'-\1', k).lower()
            s3_meta[clean_k] = str(v)

    client.put_object(
        Bucket=bucket,
        Key=full_key,
        Body=raw_bytes,
        ContentType=content_type,
        Metadata=s3_meta,
    )

    active_ep = _resolve_active_endpoint(cfg).rstrip('/')
    public_base = f"{active_ep}/{bucket}"
    return {
        'key': full_key,
        'bucket': bucket,
        'url': f"{public_base}/{full_key}",
    }


def check_minio_health():
    client = get_s3_client()
    cfg = get_storage_config()
    bucket = cfg.get('bucket', 'tpm-evidence')
    active_ep = _resolve_active_endpoint(cfg, force=True)

    try:
        client.head_bucket(Bucket=bucket)
        # Count objects
        response = client.list_objects_v2(Bucket=bucket, MaxKeys=1000)
        object_count = response.get('KeyCount', 0)
        return {
            'connected': True,
            'bucket': bucket,
            'endpoint': active_ep,
            'objectCount': object_count,
        }
    except Exception as err:
        return {
            'connected': False,
            'bucket': bucket,
            'endpoint': active_ep,
            'error': str(err),
            'objectCount': 0,
        }
