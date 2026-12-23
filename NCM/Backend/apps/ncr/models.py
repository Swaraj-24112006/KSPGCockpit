from django.db import models
from django.db.models import Q
from django.utils import timezone

from apps.common.models import NcmRole
from apps.masterdata.models import ProductCategory, SoftDeleteOnlyManager


class NcmStatus(models.TextChoices):
    INWARD_LOGGED = "inward_logged", "Inward Logged"
    INSPECTION_ACTIVE = "inspection_active", "Inspection Active"
    CFT_IN_REVIEW = "cft_in_review", "CFT In Review"
    PENDING_QA_SIGNOFF = "pending_qa_signoff", "Pending QA Sign-off"
    QA_APPROVED = "qa_approved", "QA Approved"
    QA_HOLD = "qa_hold", "QA Hold"
    QA_REJECTED = "qa_rejected", "QA Rejected"
    CLEARED_AND_ISSUED = "cleared_and_issued", "Cleared & Issued"


class QaDecision(models.TextChoices):
    APPROVE = "approve", "Approve"
    REJECT = "reject", "Reject"
    HOLD = "hold", "Hold"
    RETURN_TO_CFT = "return_to_cft", "Return to CFT"


class CftActionStatus(models.TextChoices):
    OPEN = "open", "Open"
    IN_PROGRESS = "in_progress", "In Progress"
    COMPLETED = "completed", "Completed"


class SeverityLevel(models.TextChoices):
    MINOR = "Minor", "Minor"
    MAJOR = "Major", "Major"
    CRITICAL = "Critical", "Critical"


class DefectCategory(models.TextChoices):
    DIMENSIONAL_VARIANCE = "Dimensional Variance", "Dimensional Variance"
    WELDING_LASER_BONDING = "Welding & Laser Bonding", "Welding & Laser Bonding"
    ELECTRICAL_INSULATION = "Electrical & Insulation Fail", "Electrical & Insulation Fail"
    SURFACE_POROSITY = "Surface Defect & Porosity", "Surface Defect & Porosity"
    COMPONENT_MISSING = "Component Incorrect/Missing", "Component Incorrect/Missing"
    FASTENER_TORQUE = "Fastener & Torque Spec", "Fastener & Torque Spec"


class DispositionType(models.TextChoices):
    REWORK = "rework", "Rework"
    SCRAP = "scrap", "Scrap"
    RETURN_TO_PROCESS = "return_to_process", "Return to Process"
    RETURN_TO_VENDOR = "return_to_vendor", "Return to Vendor"


class NcrYearCounter(models.Model):
    """Per-year atomic sequence counter for concurrency-safe NCR-YYYY-NNNN numbering."""

    year = models.PositiveIntegerField(primary_key=True)
    last_seq = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "ncm_ncr_year_counters"


class CapaYearCounter(models.Model):
    """Per-year atomic sequence counter for concurrency-safe CAPA-YYYY-NNNN numbering."""

    year = models.PositiveIntegerField(primary_key=True)
    last_seq = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "ncm_capa_year_counters"


class GatePassYearCounter(models.Model):
    """Per-year atomic sequence counter for concurrency-safe GATEPASS-YYYY-NNNN numbering."""

    year = models.PositiveIntegerField(primary_key=True)
    last_seq = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "ncm_gatepass_year_counters"


class NcmItem(models.Model):
    ncr_number = models.CharField(max_length=32, unique=True, db_index=True)
    qr_code = models.TextField()
    serial_number = models.CharField(max_length=128, db_index=True)
    part_number = models.CharField(max_length=64, db_index=True)
    part_name = models.CharField(max_length=255)
    product_category = models.CharField(
        max_length=64,
        choices=ProductCategory.choices,
        default=ProductCategory.POWER_ELECTRONICS,
        db_index=True,
    )
    lot_batch = models.CharField(max_length=128, blank=True, default="")
    plant_id = models.CharField(max_length=64, db_index=True)
    plant_name = models.CharField(max_length=200, blank=True, default="")
    line_id = models.CharField(max_length=64, db_index=True)
    line_name = models.CharField(max_length=200, blank=True, default="")
    quarantine_location = models.CharField(max_length=255, blank=True, default="")
    quarantine_timestamp = models.DateTimeField(default=timezone.now, db_index=True)
    quarantined_by = models.CharField(max_length=200, blank=True, default="")
    defect_category = models.CharField(
        max_length=64,
        choices=DefectCategory.choices,
        db_index=True,
    )
    defect_code = models.CharField(max_length=64, blank=True, default="")
    defect_description = models.TextField(blank=True, default="")
    severity = models.CharField(
        max_length=16,
        choices=SeverityLevel.choices,
        db_index=True,
    )
    status = models.CharField(
        max_length=32,
        choices=NcmStatus.choices,
        default=NcmStatus.INWARD_LOGGED,
        db_index=True,
    )
    unit_value_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    urgent_escalated = models.BooleanField(default=False, db_index=True)
    version = models.PositiveIntegerField(default=1)
    source_module = models.CharField(max_length=64, blank=True, default="")
    source_id = models.CharField(max_length=128, blank=True, default="")
    active = models.BooleanField(default=True, db_index=True)
    created_by_id = models.IntegerField(db_index=True, default=0)
    created_by_username = models.CharField(max_length=150, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = SoftDeleteOnlyManager()

    class Meta:
        db_table = "ncm_items"
        ordering = ["-quarantine_timestamp", "-id"]
        indexes = [
            models.Index(
                fields=["plant_id", "updated_at", "id"],
                name="idx_ncm_plant_updated_id",
            ),
            models.Index(
                fields=["plant_id", "active", "status"],
                name="idx_ncm_plant_active_status",
            ),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["plant_id", "serial_number"],
                condition=Q(active=True) & ~Q(status=NcmStatus.CLEARED_AND_ISSUED),
                name="uniq_open_ncr_per_serial_plant",
            )
        ]

    def delete(self, *args, **kwargs):
        raise PermissionError(
            "Hard delete is prohibited on NCR records; use active=False soft delete."
        )

    def __str__(self) -> str:
        return f"{self.ncr_number} ({self.serial_number})"


class InspectionRecord(models.Model):
    ncr_item = models.OneToOneField(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="inspection",
    )
    inspected_at = models.DateTimeField(default=timezone.now)
    inspector_id = models.IntegerField(db_index=True, default=0)
    inspector_name = models.CharField(max_length=150)
    inspector_badge = models.CharField(max_length=64, blank=True, default="")
    visual_defect_confirmed = models.BooleanField(default=True)
    measured_variance = models.CharField(max_length=255)
    containment_action = models.TextField(blank=True, default="")
    notes = models.TextField(blank=True, default="")
    defect_category = models.CharField(max_length=64, choices=DefectCategory.choices)
    severity = models.CharField(max_length=16, choices=SeverityLevel.choices)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_inspection_records"


class CftMessage(models.Model):
    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="cft_messages",
    )
    author_id = models.IntegerField(db_index=True, default=0)
    author_username = models.CharField(max_length=150, blank=True, default="")
    author_name = models.CharField(max_length=150)
    role = models.CharField(max_length=32, choices=NcmRole.choices)
    department = models.CharField(max_length=128, blank=True, default="")
    message = models.TextField()
    proposed_disposition = models.CharField(
        max_length=32,
        choices=DispositionType.choices,
        blank=True,
        default="",
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "ncm_cft_messages"
        ordering = ["created_at", "id"]


class FinalDispositionQuerySet(models.QuerySet):
    def update(self, *args, **kwargs):
        if QualitySignOff.objects.filter(
            ncr_item_id__in=self.values_list("ncr_item_id", flat=True),
            signed=True,
        ).exists():
            raise PermissionError("FinalDisposition is immutable after QA sign-off.")
        return super().update(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if QualitySignOff.objects.filter(
            ncr_item_id__in=self.values_list("ncr_item_id", flat=True),
            signed=True,
        ).exists():
            raise PermissionError("FinalDisposition cannot be deleted after QA sign-off.")
        return super().delete(*args, **kwargs)


class FinalDispositionManager(models.Manager):
    def get_queryset(self):
        return FinalDispositionQuerySet(self.model, using=self._db)


class FinalDisposition(models.Model):
    ncr_item = models.OneToOneField(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="final_disposition",
    )
    disposition_type = models.CharField(max_length=32, choices=DispositionType.choices)
    target_destination = models.CharField(max_length=255)
    routing_instructions = models.TextField(blank=True, default="")
    estimated_hours = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    estimated_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    requires_capa_8d = models.BooleanField(default=False)
    deviation_permit_number = models.CharField(max_length=128, blank=True, default="")
    approved_by_cft = models.BooleanField(default=False)
    proposed_by_id = models.IntegerField(db_index=True, default=0)
    proposed_by_username = models.CharField(max_length=150, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = FinalDispositionManager()

    class Meta:
        db_table = "ncm_final_dispositions"

    def _is_locked_by_signoff(self) -> bool:
        return QualitySignOff.objects.filter(
            ncr_item_id=self.ncr_item_id, signed=True
        ).exists()

    def save(self, *args, **kwargs):
        if not self._state.adding and self._is_locked_by_signoff():
            raise PermissionError("FinalDisposition is immutable after QA sign-off.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self._is_locked_by_signoff():
            raise PermissionError("FinalDisposition cannot be deleted after QA sign-off.")
        return super().delete(*args, **kwargs)


class QualitySignOffQuerySet(models.QuerySet):
    def update(self, *args, **kwargs):
        if self.filter(signed=True).exists():
            raise PermissionError("QualitySignOff is immutable once signed.")
        return super().update(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.filter(signed=True).exists():
            raise PermissionError("QualitySignOff cannot be deleted once signed.")
        return super().delete(*args, **kwargs)


class QualitySignOffManager(models.Manager):
    def get_queryset(self):
        return QualitySignOffQuerySet(self.model, using=self._db)


class QualitySignOff(models.Model):
    ncr_item = models.OneToOneField(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="quality_sign_off",
    )
    decision = models.CharField(
        max_length=24,
        choices=QaDecision.choices,
        default=QaDecision.APPROVE,
    )
    qa_remarks = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    reviewed_by = models.CharField(max_length=150, blank=True, default="")
    reviewed_by_id = models.IntegerField(db_index=True, default=0)
    decision_history = models.JSONField(default=list, blank=True)
    signed = models.BooleanField(default=False)
    signed_at = models.DateTimeField(null=True, blank=True)
    signed_by = models.CharField(max_length=150, blank=True, default="")
    signed_by_id = models.IntegerField(db_index=True, default=0)
    badge_id = models.CharField(max_length=64, blank=True, default="")
    digital_certificate_hash = models.CharField(max_length=128, blank=True, default="")
    approval_rationale = models.TextField(blank=True, default="")
    capa_case_number = models.CharField(max_length=128, blank=True, default="")
    signature_storage_key = models.CharField(max_length=512, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = QualitySignOffManager()

    class Meta:
        db_table = "ncm_quality_signoffs"

    def save(self, *args, **kwargs):
        if not self._state.adding and self.pk is not None:
            if QualitySignOff.objects.filter(pk=self.pk, signed=True).exists():
                raise PermissionError("QualitySignOff is immutable once signed.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        if self.pk is not None and QualitySignOff.objects.filter(
            pk=self.pk, signed=True
        ).exists():
            raise PermissionError("QualitySignOff cannot be deleted once signed.")
        return super().delete(*args, **kwargs)


class ExitRecord(models.Model):
    ncr_item = models.OneToOneField(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="exit_record",
    )
    exited = models.BooleanField(default=False)
    exited_at = models.DateTimeField(null=True, blank=True)
    scanned_by = models.CharField(max_length=150, blank=True, default="")
    scanned_by_id = models.IntegerField(db_index=True, default=0)
    gate_pass_id = models.CharField(max_length=64, blank=True, default="")
    cleared_destination = models.CharField(max_length=255, blank=True, default="")
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_exit_records"


class GateEventOutcome(models.TextChoices):
    ALLOWED = "allowed", "Allowed"
    DENIED = "denied", "Denied"
    DUPLICATE = "duplicate", "Duplicate"
    UNKNOWN = "unknown", "Unknown"


class GateEvent(models.Model):
    """Append-only audit log of every physical exit-gate scan attempt."""

    plant_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        null=True,
        blank=True,
        related_name="gate_events",
    )
    ncr_number = models.CharField(max_length=32, blank=True, default="", db_index=True)
    identifier = models.TextField()
    outcome = models.CharField(
        max_length=16,
        choices=GateEventOutcome.choices,
        db_index=True,
    )
    gate_pass_id = models.CharField(max_length=64, blank=True, default="")
    reason = models.TextField()
    actor_id = models.IntegerField(db_index=True)
    actor_username = models.CharField(max_length=150)
    actor_role = models.CharField(max_length=32)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "ncm_gate_events"
        ordering = ["-created_at", "-id"]


class NcmCftAssignment(models.Model):
    """Assigned CFT Member per NCM case (managed solely by NCM Coordinator)."""

    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="cft_assignments",
    )
    user_id = models.IntegerField(db_index=True)
    username = models.CharField(max_length=150)
    full_name = models.CharField(max_length=200, blank=True, default="")
    department = models.CharField(max_length=128, blank=True, default="")
    assigned_by_id = models.IntegerField(db_index=True, default=0)
    assigned_by_username = models.CharField(max_length=150, blank=True, default="")
    active = models.BooleanField(default=True, db_index=True)
    assigned_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_cft_assignments"
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(
                fields=["ncr_item", "user_id"],
                name="uniq_cft_assignment_per_item_user",
            )
        ]


class NcmCftMeeting(models.Model):
    """Structured CFT meeting record & findings per NCM case (managed by assigned CFT Members)."""

    ncr_item = models.OneToOneField(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="cft_meeting",
    )
    meeting_date = models.DateTimeField(default=timezone.now)
    attendees = models.TextField(blank=True, default="")
    observations = models.TextField(blank=True, default="")
    root_cause = models.TextField(blank=True, default="")
    recommendation = models.CharField(
        max_length=32,
        choices=DispositionType.choices,
        blank=True,
        default="",
    )
    meeting_notes = models.TextField(blank=True, default="")
    recorded_by_id = models.IntegerField(db_index=True, default=0)
    recorded_by_username = models.CharField(max_length=150, blank=True, default="")
    submitted_to_qa_at = models.DateTimeField(null=True, blank=True)
    submitted_by_id = models.IntegerField(null=True, blank=True)
    submitted_by_username = models.CharField(max_length=150, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_cft_meetings"


class NcmCftActionItem(models.Model):
    """Action item managed by assigned CFT Members during CFT meeting/review."""

    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="cft_action_items",
    )
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default="")
    owner_name = models.CharField(max_length=150, blank=True, default="")
    due_date = models.DateField(null=True, blank=True)
    status = models.CharField(
        max_length=24,
        choices=CftActionStatus.choices,
        default=CftActionStatus.OPEN,
        db_index=True,
    )
    completion_notes = models.TextField(blank=True, default="")
    created_by_id = models.IntegerField(db_index=True, default=0)
    created_by_username = models.CharField(max_length=150, blank=True, default="")
    active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_cft_action_items"
        ordering = ["id"]


class NcmCftEvidence(models.Model):
    """Evidence attachment stored in MinIO/S3 by assigned CFT Members."""

    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="cft_evidence",
    )
    title = models.CharField(max_length=255)
    notes = models.TextField(blank=True, default="")
    file_name = models.CharField(max_length=255)
    content_type = models.CharField(
        max_length=128,
        blank=True,
        default="application/octet-stream",
    )
    byte_size = models.PositiveIntegerField(default=0)
    sha256 = models.CharField(max_length=64, blank=True, default="")
    storage_key = models.CharField(max_length=512, unique=True)
    uploaded_by_id = models.IntegerField(db_index=True, default=0)
    uploaded_by_username = models.CharField(max_length=150, blank=True, default="")
    active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ncm_cft_evidence"
        ordering = ["id"]
