from django.db import models

from apps.ncr.models import NcmItem


class ReportType(models.TextChoices):
    NCR_REPORT = "ncr_report", "Official NCR Report"
    HOLD_TAG = "hold_tag", "Quarantine Hold Tag"


class NcrReportArtifact(models.Model):
    """Versioned PDF artifacts generated for an NCR and stored in MinIO under ncm/reports/."""

    plant_id = models.CharField(max_length=64, db_index=True)
    ncr_item = models.ForeignKey(
        NcmItem,
        on_delete=models.PROTECT,
        related_name="report_artifacts",
    )
    ncr_number = models.CharField(max_length=32, db_index=True)
    report_type = models.CharField(max_length=24, choices=ReportType.choices)
    item_version = models.PositiveIntegerField()
    artifact_version = models.PositiveIntegerField()
    storage_key = models.CharField(max_length=512, unique=True)
    sha256 = models.CharField(max_length=64)
    byte_size = models.PositiveIntegerField(default=0)
    created_by_id = models.IntegerField(db_index=True, default=0)
    created_by_username = models.CharField(max_length=150, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ncm_report_artifacts"
        ordering = ["-created_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["ncr_item", "report_type", "artifact_version"],
                name="uniq_ncr_report_artifact_version",
            )
        ]

    def __str__(self) -> str:
        return f"{self.ncr_number} {self.report_type} v{self.artifact_version}"
