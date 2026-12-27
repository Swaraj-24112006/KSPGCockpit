from django.db import models
from django.utils import timezone

from five_s.constants import SHIFT_CHOICES
from five_s.models.audit import Audit, CapaTicket
from five_s.models.master import SubLine, Zone
from five_s.models.photo import Photo

GEMBA_CONFIRMED = 'CONFIRMED'
GEMBA_MISMATCH = 'MISMATCH_PENALTY'
GEMBA_OUTCOME_CHOICES = [
    (GEMBA_CONFIRMED, 'Confirmed'),
    (GEMBA_MISMATCH, 'Mismatch Penalty (-20 pts)'),
]


class GembaOverride(models.Model):
    code = models.CharField(max_length=40, unique=True)
    zone = models.ForeignKey(Zone, related_name='gemba_overrides', on_delete=models.PROTECT)
    sub_line = models.ForeignKey(
        SubLine,
        related_name='gemba_overrides',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )
    date = models.DateField(db_index=True)
    shift = models.CharField(max_length=8, choices=SHIFT_CHOICES)
    audit = models.ForeignKey(
        Audit,
        related_name='gemba_overrides',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    outcome = models.CharField(max_length=24, choices=GEMBA_OUTCOME_CHOICES)
    category = models.CharField(max_length=32, blank=True, default='')
    points_deducted = models.PositiveSmallIntegerField(default=0)
    counter_photo = models.OneToOneField(
        Photo,
        related_name='gemba_override',
        on_delete=models.PROTECT,
    )
    remarks = models.TextField()

    plant_head_user_id = models.PositiveIntegerField()
    plant_head_username = models.CharField(max_length=150)
    plant_head_display_name = models.CharField(max_length=150)

    assignee_user_id = models.PositiveIntegerField(null=True, blank=True)
    assignee_username = models.CharField(max_length=150, blank=True, default='')
    assignee_display_name = models.CharField(max_length=150, blank=True, default='')

    ticket = models.OneToOneField(
        CapaTicket,
        related_name='gemba_override',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    client_request_id = models.CharField(max_length=128)
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [
            models.UniqueConstraint(
                fields=['plant_head_username', 'client_request_id'],
                name='uniq_gemba_override_request_per_user',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.code} ({self.zone.code} {self.outcome})'
