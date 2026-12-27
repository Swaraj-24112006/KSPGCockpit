from django.db import models
from django.db.models import Q

from five_s.constants import (
    FACTORY_CHOICES,
    FIVE_S_ROLE_CHOICES,
    SCOPE_ALL,
    SHIFT_A,
    SHIFT_B,
    SHIFT_C,
)

PILLAR_SORT = 'SORT'
PILLAR_SET_IN_ORDER = 'SET_IN_ORDER'
PILLAR_SHINE = 'SHINE'
PILLAR_STANDARDIZE = 'STANDARDIZE'
PILLAR_SUSTAIN = 'SUSTAIN'

PILLAR_CHOICES = [
    (PILLAR_SORT, 'Sort (Seiri)'),
    (PILLAR_SET_IN_ORDER, 'Set in Order (Seiton)'),
    (PILLAR_SHINE, 'Shine (Seiso)'),
    (PILLAR_STANDARDIZE, 'Standardize (Seiketsu)'),
    (PILLAR_SUSTAIN, 'Sustain (Shitsuke)'),
]

ASSIGNMENT_SHIFT_CHOICES = [
    (SHIFT_A, 'Shift A'),
    (SHIFT_B, 'Shift B'),
    (SHIFT_C, 'Shift C'),
    (SCOPE_ALL, 'All Shifts'),
]


class Zone(models.Model):
    code = models.CharField(max_length=16, unique=True, choices=FACTORY_CHOICES)
    short_name = models.CharField(max_length=32)
    name = models.CharField(max_length=120)
    lines_summary = models.CharField(max_length=255, blank=True, default='')
    is_esd_zone = models.BooleanField(default=False)
    golden_standard_photo = models.CharField(max_length=255, blank=True, default='')
    golden_standard_caption = models.TextField(blank=True, default='')
    golden_standard_cues = models.JSONField(default=list, blank=True)
    critical_gate_title = models.CharField(max_length=200)
    critical_gate_question = models.TextField()
    critical_failure_banner = models.CharField(max_length=255)
    mandatory_overview_label = models.CharField(max_length=255, blank=True, default='')
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.code} - {self.name}'


class SubLine(models.Model):
    zone = models.ForeignKey(Zone, related_name='sub_lines', on_delete=models.CASCADE)
    slug = models.CharField(max_length=64, unique=True)
    code = models.CharField(max_length=64, unique=True)
    name = models.CharField(max_length=160)
    is_esd_zone = models.BooleanField(default=False)
    map_x = models.IntegerField(default=0)
    map_y = models.IntegerField(default=0)
    map_w = models.IntegerField(default=60)
    map_h = models.IntegerField(default=40)
    critical_gate_title = models.CharField(max_length=200, blank=True, default='')
    critical_gate_question = models.TextField(blank=True, default='')
    active = models.BooleanField(default=True)

    class Meta:
        ordering = ['zone_id', 'id']

    def __str__(self) -> str:
        return f'{self.code} ({self.zone.code})'


class ShiftAssignment(models.Model):
    zone = models.ForeignKey(
        Zone,
        related_name='assignments',
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )
    sub_line = models.ForeignKey(
        SubLine,
        related_name='assignments',
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )
    shift = models.CharField(max_length=8, choices=ASSIGNMENT_SHIFT_CHOICES, default=SCOPE_ALL)
    role = models.CharField(max_length=32, choices=FIVE_S_ROLE_CHOICES)
    user_id = models.PositiveIntegerField(null=True, blank=True)
    username = models.CharField(max_length=150)
    display_name = models.CharField(max_length=150)
    active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['zone_id', 'shift', 'role', 'username']
        indexes = [
            models.Index(fields=['role', 'shift', 'active']),
            models.Index(fields=['username', 'active']),
        ]

    def __str__(self) -> str:
        z = self.zone.code if self.zone else 'PLANT'
        return f'{z} Sh-{self.shift} {self.role}: {self.username}'


class ChecklistQuestion(models.Model):
    code = models.CharField(max_length=32)
    pillar = models.CharField(max_length=24, choices=PILLAR_CHOICES)
    text = models.TextField()
    order = models.PositiveIntegerField(default=1)
    active = models.BooleanField(default=True)
    zone = models.ForeignKey(
        Zone,
        related_name='checklist_questions',
        null=True,
        blank=True,
        on_delete=models.CASCADE,
    )

    class Meta:
        ordering = ['order', 'code', 'id']
        constraints = [
            models.UniqueConstraint(
                fields=['code'],
                condition=Q(zone__isnull=True),
                name='uniq_global_checklist_code',
            ),
            models.UniqueConstraint(
                fields=['code', 'zone'],
                condition=Q(zone__isnull=False),
                name='uniq_zone_checklist_code',
            ),
        ]

    def __str__(self) -> str:
        scope = self.zone.code if self.zone else 'GLOBAL'
        return f'{self.code} [{scope}] ({self.pillar})'


class ChecklistOption(models.Model):
    question = models.ForeignKey(
        ChecklistQuestion,
        related_name='options',
        on_delete=models.CASCADE,
    )
    score = models.PositiveSmallIntegerField()
    label = models.TextField()

    class Meta:
        ordering = ['score']
        constraints = [
            models.UniqueConstraint(
                fields=['question', 'score'],
                name='uniq_question_option_score',
            ),
            models.CheckConstraint(
                condition=Q(score__gte=1, score__lte=5),
                name='chk_option_score_1_to_5',
            ),
        ]

    def __str__(self) -> str:
        return f'{self.question.code} #{self.score}: {self.label[:40]}'
