import uuid
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import models

from five_s.constants import SHIFT_CHOICES
from five_s.models.master import Zone

PHOTO_KIND_OVERVIEW = 'overview'
PHOTO_KIND_CRITICAL = 'critical'
PHOTO_KIND_BEFORE = 'before'
PHOTO_KIND_AFTER = 'after'
PHOTO_KIND_OVERRIDE = 'override'

PHOTO_KINDS = (
    PHOTO_KIND_OVERVIEW,
    PHOTO_KIND_CRITICAL,
    PHOTO_KIND_BEFORE,
    PHOTO_KIND_AFTER,
    PHOTO_KIND_OVERRIDE,
)

PHOTO_KIND_CHOICES = [
    (PHOTO_KIND_OVERVIEW, 'Overview'),
    (PHOTO_KIND_CRITICAL, 'Critical Gate'),
    (PHOTO_KIND_BEFORE, 'Before'),
    (PHOTO_KIND_AFTER, 'After'),
    (PHOTO_KIND_OVERRIDE, 'Gemba Override'),
]


class Photo(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    object_key = models.CharField(max_length=255, unique=True)
    kind = models.CharField(max_length=16, choices=PHOTO_KIND_CHOICES)
    uploader_user_id = models.PositiveIntegerField()
    uploader_username = models.CharField(max_length=150)
    zone = models.ForeignKey(Zone, related_name='photos', on_delete=models.PROTECT)
    shift = models.CharField(max_length=8, choices=SHIFT_CHOICES)
    content_type = models.CharField(max_length=64)
    size_bytes = models.PositiveIntegerField()
    created_at = models.DateTimeField(auto_now_add=True)
    consumed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['consumed_at', 'created_at']),
            models.Index(fields=['zone', 'shift']),
        ]

    @property
    def display_timestamp(self) -> str:
        tz_name = getattr(settings, 'FIVE_S_LOCAL_TZ', 'Asia/Kolkata')
        local_dt = self.created_at.astimezone(ZoneInfo(tz_name))
        return local_dt.strftime('%Y-%m-%d %H:%M:%S')

    def __str__(self) -> str:
        return f'{self.kind} {self.id} ({self.zone.code} Sh-{self.shift})'
