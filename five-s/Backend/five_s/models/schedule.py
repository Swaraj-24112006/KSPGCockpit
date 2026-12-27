from django.db import models
from django.utils import timezone

from five_s.constants import SCOPE_ALL, SHIFT_A, SHIFT_B, SHIFT_C, SHIFT_CHOICES
from five_s.models.master import SubLine, Zone

FREQ_SHIFT_WISE = 'Shift-Wise'
FREQ_DAILY = 'Daily'
FREQ_WEEKLY = 'Weekly'
FREQ_BI_WEEKLY = 'Bi-Weekly'

FREQUENCY_CHOICES = [
    (FREQ_SHIFT_WISE, 'Shift-Wise'),
    (FREQ_DAILY, 'Daily'),
    (FREQ_WEEKLY, 'Weekly'),
    (FREQ_BI_WEEKLY, 'Bi-Weekly'),
]

SCHEDULE_SHIFT_CHOICES = [
    (SHIFT_A, 'Shift A'),
    (SHIFT_B, 'Shift B'),
    (SHIFT_C, 'Shift C'),
    (SCOPE_ALL, 'All Shifts'),
]

OCC_UPCOMING = 'UPCOMING'
OCC_DUE_TODAY = 'DUE_TODAY'
OCC_OVERDUE = 'OVERDUE'
OCC_COMPLETED = 'COMPLETED'

OCCURRENCE_STATUS_CHOICES = [
    (OCC_UPCOMING, 'Upcoming'),
    (OCC_DUE_TODAY, 'Due Today'),
    (OCC_OVERDUE, 'Overdue'),
    (OCC_COMPLETED, 'Completed'),
]


class AuditSchedule(models.Model):
    code = models.CharField(max_length=40, unique=True)
    zone = models.ForeignKey(Zone, related_name='schedules', on_delete=models.PROTECT)
    sub_line = models.ForeignKey(SubLine, related_name='schedules', on_delete=models.PROTECT)
    auditor_user_id = models.PositiveIntegerField(null=True, blank=True)
    auditor_username = models.CharField(max_length=150)
    auditor_display_name = models.CharField(max_length=150)
    frequency = models.CharField(max_length=24, choices=FREQUENCY_CHOICES)
    shift = models.CharField(max_length=8, choices=SCHEDULE_SHIFT_CHOICES, default=SHIFT_A)
    due_time = models.TimeField()
    start_date = models.DateField()
    active = models.BooleanField(default=True)
    generated_through = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['id']

    def __str__(self) -> str:
        return f'{self.code} ({self.sub_line.code} · {self.frequency})'


class ScheduleOccurrence(models.Model):
    schedule = models.ForeignKey(
        AuditSchedule,
        related_name='occurrences',
        on_delete=models.CASCADE,
    )
    due_date = models.DateField(db_index=True)
    due_time = models.TimeField()
    due_at = models.DateTimeField(db_index=True)
    shift = models.CharField(max_length=8, choices=SHIFT_CHOICES)
    auditor_user_id = models.PositiveIntegerField(null=True, blank=True)
    auditor_username = models.CharField(max_length=150, blank=True, default='', db_index=True)
    auditor_display_name = models.CharField(max_length=150, blank=True, default='')
    status = models.CharField(
        max_length=16,
        choices=OCCURRENCE_STATUS_CHOICES,
        default=OCC_UPCOMING,
        db_index=True,
    )
    audit = models.OneToOneField(
        'five_s.Audit',
        related_name='completed_occurrence',
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
    )
    updated_at = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ['due_date', 'due_time', 'id']
        constraints = [
            models.UniqueConstraint(
                fields=['schedule', 'due_date', 'shift'],
                name='uniq_occurrence_per_schedule_date_shift',
            ),
        ]
        indexes = [
            models.Index(fields=['status', 'due_date']),
        ]

    def __str__(self) -> str:
        return f'{self.schedule.code} {self.due_date} Sh-{self.shift} ({self.status})'

    def save(self, *args, **kwargs):
        if self.pk is None and not self.auditor_username and self.schedule_id:
            self.auditor_user_id = self.schedule.auditor_user_id
            self.auditor_username = self.schedule.auditor_username
            self.auditor_display_name = self.schedule.auditor_display_name
        super().save(*args, **kwargs)
