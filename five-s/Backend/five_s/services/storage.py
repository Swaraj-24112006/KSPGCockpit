"""MinIO private bucket storage wrapper for five_s evidence photos."""

import io
from dataclasses import dataclass

from django.conf import settings
from minio import Minio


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
    client = Minio(
        settings.MINIO_ENDPOINT,
        access_key=settings.MINIO_ACCESS_KEY,
        secret_key=settings.MINIO_SECRET_KEY,
        secure=settings.MINIO_SECURE,
    )
    return MinioStorageBackend(client=client, bucket=settings.MINIO_BUCKET_FIVE_S)
