"""Photo upload validation, claiming, and orphan cleanup services."""

import io
import uuid
from datetime import timedelta

from django.conf import settings
from django.db import transaction
from django.utils import timezone
from PIL import Image, UnidentifiedImageError
from rest_framework.exceptions import PermissionDenied, ValidationError

from five_s.constants import SHIFT_CODES, normalize_factory_code
from five_s.models.master import Zone
from five_s.models.photo import PHOTO_KINDS, Photo
from five_s.services.storage import get_storage_backend

FORMAT_TO_MIME = {
    'JPEG': ('image/jpeg', '.jpg'),
    'PNG': ('image/png', '.png'),
    'WEBP': ('image/webp', '.webp'),
}


def validate_and_inspect_image(uploaded_file) -> tuple[bytes, str, str]:
    """Validate uploaded file bytes and actual image format (JPEG, PNG, WebP)."""
    max_bytes = getattr(settings, 'FIVE_S_MAX_PHOTO_BYTES', 8 * 1024 * 1024)
    if uploaded_file is None:
        raise ValidationError({'file': 'Photo file is required.'})

    if getattr(uploaded_file, 'size', 0) > max_bytes:
        raise ValidationError({'file': f'Photo exceeds maximum allowed size of {max_bytes} bytes.'})

    raw = uploaded_file.read()
    if not raw:
        raise ValidationError({'file': 'Uploaded photo file is empty.'})
    if len(raw) > max_bytes:
        raise ValidationError({'file': f'Photo exceeds maximum allowed size of {max_bytes} bytes.'})

    try:
        with Image.open(io.BytesIO(raw)) as img:
            img_format = (img.format or '').upper()
            img.verify()
    except (UnidentifiedImageError, OSError, SyntaxError) as exc:
        raise ValidationError({'file': 'Invalid or corrupted image content.'}) from exc

    if img_format not in FORMAT_TO_MIME:
        raise ValidationError({'file': 'Only JPEG, PNG, and WebP images are allowed.'})

    content_type, ext = FORMAT_TO_MIME[img_format]
    return raw, content_type, ext


def create_photo_upload(*, uploaded_file, kind: str, zone_code: str, shift: str, user) -> Photo:
    clean_kind = str(kind or '').strip().lower()
    if clean_kind not in PHOTO_KINDS:
        raise ValidationError({'kind': f'Invalid photo kind "{kind}".'})

    clean_shift = str(shift or '').strip().upper()
    if clean_shift not in SHIFT_CODES:
        raise ValidationError({'shift': f'Invalid shift "{shift}".'})

    norm_zone = normalize_factory_code(zone_code)
    try:
        zone = Zone.objects.get(code=norm_zone, active=True)
    except Zone.DoesNotExist as exc:
        raise ValidationError({'zone': f'Unknown zone "{zone_code}".'}) from exc

    raw, content_type, ext = validate_and_inspect_image(uploaded_file)

    now = timezone.now()
    photo_id = uuid.uuid4()
    safe_zone = zone.code.replace('/', '_')
    object_key = f'five-s/{safe_zone}/{clean_kind}/{now:%Y/%m}/{photo_id}{ext}'

    storage = get_storage_backend()
    storage.put_object(object_key, raw, content_type)

    try:
        return Photo.objects.create(
            id=photo_id,
            object_key=object_key,
            kind=clean_kind,
            uploader_user_id=user.user_id,
            uploader_username=user.username,
            zone=zone,
            shift=clean_shift,
            content_type=content_type,
            size_bytes=len(raw),
        )
    except Exception:
        try:
            storage.delete_object(object_key)
        except Exception:
            pass
        raise


def claim_photo(photo_id, *, user, zone: Zone, expected_kind: str) -> Photo:
    """Attach a previously uploaded photo inside an active DB transaction."""
    if not photo_id:
        raise ValidationError({'photo': f'A {expected_kind} photo is required.'})

    try:
        photo = Photo.objects.select_for_update().get(id=photo_id)
    except (Photo.DoesNotExist, ValueError) as exc:
        raise ValidationError({'photo': f'Photo "{photo_id}" does not exist.'}) from exc

    if photo.consumed_at is not None:
        raise ValidationError({'photo': 'Photo has already been attached and cannot be reused.'})

    if photo.uploader_username != user.username:
        raise PermissionDenied('You can only attach photos that you uploaded.')

    if photo.zone_id != zone.id:
        raise ValidationError({'photo': f'Photo zone ({photo.zone.code}) does not match {zone.code}.'})

    if photo.kind != expected_kind:
        raise ValidationError({'photo': f'Photo kind ({photo.kind}) does not match expected kind "{expected_kind}".'})

    photo.consumed_at = timezone.now()
    photo.save(update_fields=['consumed_at'])
    return photo


def purge_orphan_photos(*, older_than_hours: int = 24, dry_run: bool = False) -> int:
    cutoff = timezone.now() - timedelta(hours=older_than_hours)
    qs = Photo.objects.filter(consumed_at__isnull=True, created_at__lt=cutoff).order_by('created_at')
    count = 0
    storage = None if dry_run else get_storage_backend()
    for photo in qs:
        if dry_run:
            count += 1
            continue
        with transaction.atomic():
            locked = Photo.objects.select_for_update().filter(id=photo.id, consumed_at__isnull=True).first()
            if locked is None:
                continue
            storage.delete_object(locked.object_key)
            locked.delete()
            count += 1
    return count
