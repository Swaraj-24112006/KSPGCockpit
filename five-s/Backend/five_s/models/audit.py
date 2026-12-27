from django.db import models
from django.db.models import Q
from django.utils import timezone

from five_s.constants import SHIFT_CHOICES
from five_s.models.master import ChecklistQuestion, SubLine, Zone
from five_s.models.photo import Photo

AUDIT_TYPE_PLANNED = 'PLANNED'
AUDIT_TYPE_RANDOM = 'RANDOM'
AUDIT_TYPE_CHOICES = [
    (AUDIT_TYPE_PLANNED, 'Planned'),
    (AUDIT_TYPE_RANDOM, 'Random'),
]

TIMING_SHIFT_START = 'Shift-Start'
TIMING_SHIFT_END = 'Shift-End'
TIMING_MID_SHIFT = 'Mid-Shift Spot'
AUDIT_TIMING_CHOICES = [
    (TIMING_SHIFT_START, 'Shift-Start'),
    (TIMING_SHIFT_END, 'Shift-End'),
    (TIMING_MID_SHIFT, 'Mid-Shift Spot'),
]

STATUS_GREEN = 'GREEN'
STATUS_AMBER = 'AMBER'
STATUS_RED = 'RED'
AUDIT_STATUS_CHOICES = [
    (STATUS_GREEN, 'Green'),
    (STATUS_AMBER, 'Amber'),
    (STATUS_RED, 'Red'),
]

CAPA_STATUS_OPEN = 'OPEN_PENDING_CLOSURE'
CAPA_STATUS_PENDING_VERIFY = 'PENDING_VERIFICATION'
CAPA_STATUS_ESCALATED = 'ESCALATED_TO_MANAGER'
CAPA_STATUS_CLOSED = 'VERIFIED_CLOSED'
CAPA_STATUS_CHOICES = [
    (CAPA_STATUS_OPEN, 'Open Pending Closure'),
    (CAPA_STATUS_PENDING_VERIFY, 'Pending Verification'),
    (CAPA_STATUS_ESCALATED, 'Escalated to Manager'),
    (CAPA_STATUS_CLOSED, 'Verified Closed'),
]

CAPA_SOURCE_DEVIATION = 'AUDIT_DEVIATION'
CAPA_SOURCE_CRITICAL = 'CRITICAL_GATE'
CAPA_SOURCE_GEMBA = 'GEMBA_OVERRIDE'
CAPA_SOURCE_RANDOM_SPOT = 'RANDOM_SPOT'
CAPA_SOURCE_CHOICES = [
    (CAPA_SOURCE_DEVIATION, 'Audit Deviation'),
    (CAPA_SOURCE_CRITICAL, 'Critical Gate'),
    (CAPA_SOURCE_GEMBA, 'Gemba Override'),
    (CAPA_SOURCE_RANDOM_SPOT, 'Random Spot'),
]


class Audit(models.Model):
    code = models.CharField(max_length=48, unique=True)
    date = models.DateField(db_index=True)
    zone = models.ForeignKey(Zone, related_name='audits', on_delete=models.PROTECT)
    sub_line = models.ForeignKey(SubLine, related_name='audits', on_delete=models.PROTECT)
    audit_type = models.CharField(max_length=16, choices=AUDIT_TYPE_CHOICES)
    shift = models.CharField(max_length=8, choices=SHIFT_CHOICES)
    timing = models.CharField(max_length=24, choices=AUDIT_TIMING_CHOICES)

    auditor_user_id = models.PositiveIntegerField()
    auditor_username = models.CharField(max_length=150)
    auditor_display_name = models.CharField(max_length=150)
    people_snapshot = models.JSONField(default=dict)

    overview_photo = models.OneToOneField(
        Photo,
        related_name='overview_audit',
        on_delete=models.PROTECT,
    )
    critical_gate_passed = models.BooleanField()
    critical_gate_note = models.TextField(blank=True, default='')
    critical_gate_photo = models.OneToOneField(
        Photo,
        related_name='critical_gate_audit',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )

    raw_score_pct = models.PositiveSmallIntegerField()
    effective_score_pct = models.PositiveSmallIntegerField()
    status = models.CharField(max_length=16, choices=AUDIT_STATUS_CHOICES)
    schedule_occurrence = models.OneToOneField(
        'five_s.ScheduleOccurrence',
        related_name='linked_audit',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )
    client_request_id = models.CharField(max_length=128)
    submitted_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['-submitted_at', '-id']
        constraints = [
            models.UniqueConstraint(
                fields=['auditor_username', 'client_request_id'],
                name='uniq_audit_client_request_per_user',
            ),
        ]
        indexes = [
            models.Index(fields=['date', 'zone', 'shift']),
            models.Index(fields=['sub_line', 'date']),
        ]

    def __str__(self) -> str:
        return f'{self.code} ({self.sub_line.code} {self.effective_score_pct}%)'


class AuditItem(models.Model):
    audit = models.ForeignKey(Audit, related_name='items', on_delete=models.CASCADE)
    question = models.ForeignKey(
        ChecklistQuestion,
        related_name='audit_items',
        on_delete=models.PROTECT,
    )
    question_code = models.CharField(max_length=32)
    pillar = models.CharField(max_length=24)
    question_text_snapshot = models.TextField()
    score = models.PositiveSmallIntegerField()
    option_label_snapshot = models.TextField()
    note = models.TextField(blank=True, default='')
    before_photo = models.OneToOneField(
        Photo,
        related_name='audit_item_before',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )

    class Meta:
        ordering = ['id']
        constraints = [
            models.UniqueConstraint(
                fields=['audit', 'question'],
                name='uniq_audit_question_item',
            ),
            models.CheckConstraint(
                condition=Q(score__gte=1, score__lte=5),
                name='chk_audit_item_score_1_to_5',
            ),
        ]


class CapaTicket(models.Model):
    code = models.CharField(max_length=48, unique=True)
    date = models.DateField(db_index=True)
    zone = models.ForeignKey(Zone, related_name='tickets', on_delete=models.PROTECT)
    sub_line = models.ForeignKey(SubLine, related_name='tickets', on_delete=models.PROTECT)
    audit = models.ForeignKey(
        Audit,
        related_name='tickets',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    audit_type = models.CharField(max_length=16, choices=AUDIT_TYPE_CHOICES)
    shift = models.CharField(max_length=8, choices=SHIFT_CHOICES)
    source = models.CharField(max_length=24, choices=CAPA_SOURCE_CHOICES)
    category = models.CharField(max_length=32)
    category_label = models.CharField(max_length=120)
    score_given = models.PositiveSmallIntegerField(null=True, blank=True)
    description = models.TextField()

    initiator_user_id = models.PositiveIntegerField(null=True, blank=True)
    initiator_username = models.CharField(max_length=150)
    initiator_display_name = models.CharField(max_length=150)

    assigned_owner_user_id = models.PositiveIntegerField(null=True, blank=True)
    assigned_owner_username = models.CharField(max_length=150)
    assigned_owner_display_name = models.CharField(max_length=150)

    verifier_user_id = models.PositiveIntegerField(null=True, blank=True)
    verifier_username = models.CharField(max_length=150)
    verifier_display_name = models.CharField(max_length=150)

    mf_manager_user_id = models.PositiveIntegerField(null=True, blank=True)
    mf_manager_username = models.CharField(max_length=150)
    mf_manager_display_name = models.CharField(max_length=150)

    coordinator_user_id = models.PositiveIntegerField(null=True, blank=True)
    coordinator_username = models.CharField(max_length=150)
    coordinator_display_name = models.CharField(max_length=150)

    target_tat_hours = models.PositiveSmallIntegerField()
    target_closure_at = models.DateTimeField()
    created_at = models.DateTimeField(default=timezone.now)

    before_photo = models.ForeignKey(
        Photo,
        related_name='before_tickets',
        on_delete=models.PROTECT,
    )
    status = models.CharField(
        max_length=32,
        choices=CAPA_STATUS_CHOICES,
        default=CAPA_STATUS_OPEN,
        db_index=True,
    )

    after_photo = models.ForeignKey(
        Photo,
        related_name='after_tickets',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )
    after_submitted_at = models.DateTimeField(null=True, blank=True)
    after_uploaded_by_user_id = models.PositiveIntegerField(null=True, blank=True)
    after_uploaded_by_username = models.CharField(max_length=150, blank=True, default='')
    after_uploaded_by_display_name = models.CharField(max_length=150, blank=True, default='')
    closure_notes = models.TextField(blank=True, default='')

    verified_at = models.DateTimeField(null=True, blank=True)
    verified_by_user_id = models.PositiveIntegerField(null=True, blank=True)
    verified_by_username = models.CharField(max_length=150, blank=True, default='')
    verified_by_display_name = models.CharField(max_length=150, blank=True, default='')
    verification_notes = models.TextField(blank=True, default='')

    escalated_at = models.DateTimeField(null=True, blank=True)
    escalated_by_username = models.CharField(max_length=150, blank=True, default='')
    escalated_by_display_name = models.CharField(max_length=150, blank=True, default='')
    escalation_reason = models.TextField(blank=True, default='')

    tl_submitted_at = models.DateTimeField(null=True, blank=True)
    escalated_unverified_by_supervisor = models.BooleanField(default=False)

    rework_count = models.PositiveSmallIntegerField(default=0)
    client_request_id = models.CharField(max_length=128, null=True, blank=True)

    class Meta:
        ordering = ['-created_at', '-id']
        constraints = [
            models.UniqueConstraint(
                fields=['initiator_username', 'client_request_id'],
                condition=Q(client_request_id__isnull=False),
                name='uniq_ticket_client_request_per_user',
            ),
        ]
        indexes = [
            models.Index(fields=['zone', 'shift', 'status']),
            models.Index(fields=['assigned_owner_username', 'status']),
        ]

    def __str__(self) -> str:
        return f'{self.code} ({self.sub_line.code} {self.status})'


class CapaEvent(models.Model):
    """Append-only audit trail for every ticket status transition."""

    ticket = models.ForeignKey(CapaTicket, related_name='events', on_delete=models.CASCADE)
    actor_user_id = models.PositiveIntegerField(null=True, blank=True)
    actor_username = models.CharField(max_length=150)
    actor_display_name = models.CharField(max_length=150)
    action = models.CharField(max_length=32)
    from_status = models.CharField(max_length=32, blank=True, default='')
    to_status = models.CharField(max_length=32)
    note = models.TextField(blank=True, default='')
    photo = models.ForeignKey(
        Photo,
        related_name='capa_events',
        null=True,
        blank=True,
        on_delete=models.PROTECT,
    )
    created_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['created_at', 'id']

    def save(self, *args, **kwargs):
        if self.pk is not None:
            raise ValueError('CapaEvent records are immutable and cannot be edited.')
        super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise ValueError('CapaEvent records cannot be deleted.')
