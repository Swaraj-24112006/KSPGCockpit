from django.conf import settings
from storages.backends.s3 import S3Storage


class NcmS3Storage(S3Storage):
    """MinIO/S3 storage backend enforcing the 'ncm/' key prefix."""

    location = settings.NCM_STORAGE_PREFIX.strip("/")
    file_overwrite = False
