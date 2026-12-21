from django.db import models


class NcmRole(models.TextChoices):
    QA_LEAD = "qa_lead", "QA Lead"
    LINE_OPERATOR = "line_operator", "Line Operator"
    MFG_ENGINEER = "mfg_engineer", "Manufacturing Engineer"
    DESIGN_ENGINEER = "design_engineer", "Design Engineer"
    PLANT_MANAGER = "plant_manager", "Plant Manager"


class NcmRoleAssignment(models.Model):
    """Maps a Cockpit user_id to an NCM module role for a specific plant."""

    user_id = models.IntegerField(db_index=True)
    username = models.CharField(max_length=150)
    ncm_role = models.CharField(max_length=32, choices=NcmRole.choices)
    plant_id = models.CharField(max_length=64, db_index=True)
    badge_id = models.CharField(max_length=64, blank=True, default="")
    department = models.CharField(max_length=128, blank=True, default="")
    active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_role_assignments"
        ordering = ["plant_id", "username"]
        constraints = [
            models.UniqueConstraint(
                fields=["user_id", "plant_id"],
                name="uniq_ncm_role_assignment_user_plant",
            )
        ]

    def __str__(self) -> str:
        return f"{self.username} ({self.user_id}) -> {self.ncm_role} @ {self.plant_id}"


class NcmSignoffPin(models.Model):
    """Hashed digital sign-off PIN per user_id with brute-force lockout."""

    user_id = models.IntegerField(unique=True)
    pin_hash = models.CharField(max_length=255)
    failed_attempts = models.PositiveSmallIntegerField(default=0)
    locked_until = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "ncm_signoff_pins"

    def __str__(self) -> str:
        return f"SignoffPin(user_id={self.user_id})"


class AuditLogQuerySet(models.QuerySet):
    """Blocks bulk update/delete on append-only audit logs."""

    def update(self, *args, **kwargs):
        raise PermissionError("AuditLog entries are append-only and cannot be updated.")

    def delete(self, *args, **kwargs):
        raise PermissionError("AuditLog entries are append-only and cannot be deleted.")


class AuditLogManager(models.Manager):
    def get_queryset(self):
        return AuditLogQuerySet(self.model, using=self._db)


class AuditLog(models.Model):
    """Append-only audit trail for NCM state changes and security events."""

    entity_type = models.CharField(max_length=100, db_index=True)
    entity_id = models.CharField(max_length=100, db_index=True)
    action = models.CharField(max_length=64, db_index=True)
    actor_id = models.IntegerField(db_index=True)
    actor_username = models.CharField(max_length=150)
    before = models.JSONField(null=True, blank=True)
    after = models.JSONField(null=True, blank=True)
    ip = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    objects = AuditLogManager()

    class Meta:
        db_table = "ncm_audit_logs"
        ordering = ["-created_at", "-id"]

    def save(self, *args, **kwargs):
        if not self._state.adding or self.pk is not None:
            raise PermissionError("AuditLog entries are append-only and cannot be updated.")
        return super().save(*args, **kwargs)

    def delete(self, *args, **kwargs):
        raise PermissionError("AuditLog entries are append-only and cannot be deleted.")

    def __str__(self) -> str:
        return f"[{self.created_at}] {self.action} {self.entity_type}:{self.entity_id}"
