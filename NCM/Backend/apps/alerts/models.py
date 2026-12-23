from django.db import models


class NotificationActionType(models.TextChoices):
    INSPECT = "inspect", "Inspect"
    CFT_REVIEW = "cft_review", "CFT Review"
    SIGN_OFF = "sign_off", "Sign Off"
    STAGNATION_ALERT = "stagnation_alert", "Stagnation Alert"
    GATE_ALERT = "gate_alert", "Gate Alert"
    CATEGORY_SLA_BREACH = "category_sla_breach", "Category SLA Breach"


class NcmNotification(models.Model):
    plant_id = models.CharField(max_length=64, db_index=True)
    ncr_id = models.CharField(max_length=32, db_index=True)
    title = models.CharField(max_length=255)
    message = models.TextField()
    severity = models.CharField(max_length=16, default="Major")
    target_role = models.CharField(max_length=32, default="ncm_coordinator", db_index=True)
    action_type = models.CharField(
        max_length=32,
        choices=NotificationActionType.choices,
        default=NotificationActionType.INSPECT,
    )
    category = models.CharField(max_length=64, blank=True, default="")
    breached_threshold_hours = models.PositiveIntegerField(null=True, blank=True)
    dedupe_key = models.CharField(
        max_length=128,
        unique=True,
        null=True,
        blank=True,
        default=None,
    )
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "ncm_notifications"
        ordering = ["-created_at", "-id"]
        indexes = [
            models.Index(
                fields=["plant_id", "target_role", "id"],
                name="idx_notif_plant_role_id",
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.target_role}] {self.title}"


class NotificationRead(models.Model):
    """Per-user read receipt for notifications (no User FK)."""

    notification = models.ForeignKey(
        NcmNotification,
        on_delete=models.CASCADE,
        related_name="reads",
    )
    user_id = models.IntegerField(db_index=True)
    read_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ncm_notification_reads"
        constraints = [
            models.UniqueConstraint(
                fields=["notification", "user_id"],
                name="uniq_notification_read_per_user",
            )
        ]

    def __str__(self) -> str:
        return f"Read(notif={self.notification_id}, user={self.user_id})"
