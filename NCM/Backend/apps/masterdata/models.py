from django.db import models

from apps.common.models import NcmRole


class ProductCategory(models.TextChoices):
    POWER_ELECTRONICS = "Power Electronics & Inverters", "Power Electronics & Inverters"
    STATOR_ROTOR = "Stator & Rotor Powertrain", "Stator & Rotor Powertrain"
    BATTERY_PACKS = "Battery Packs & Busbars", "Battery Packs & Busbars"
    TRANSMISSION = "Transmission & E-Axle Gearboxes", "Transmission & E-Axle Gearboxes"
    STRUCTURAL_CASTINGS = "Structural Castings & Endplates", "Structural Castings & Endplates"


class UomChoices(models.TextChoices):
    EA = "EA", "EA"
    SET = "SET", "SET"
    ASY = "ASY", "ASY"
    PNL = "PNL", "PNL"


class ThresholdTargetRole(models.TextChoices):
    QA_LEAD = NcmRole.QA_LEAD, "QA Lead"
    LINE_OPERATOR = NcmRole.LINE_OPERATOR, "Line Operator"
    MFG_ENGINEER = NcmRole.MFG_ENGINEER, "Manufacturing Engineer"
    DESIGN_ENGINEER = NcmRole.DESIGN_ENGINEER, "Design Engineer"
    PLANT_MANAGER = NcmRole.PLANT_MANAGER, "Plant Manager"
    ALL = "all", "All Roles"


class SoftDeleteOnlyQuerySet(models.QuerySet):
    def delete(self, *args, **kwargs):
        raise PermissionError(
            "Hard delete is prohibited on masterdata; use active=False soft delete."
        )


class SoftDeleteOnlyManager(models.Manager):
    def get_queryset(self):
        return SoftDeleteOnlyQuerySet(self.model, using=self._db)


class MasterdataBaseModel(models.Model):
    plant_id = models.CharField(max_length=64, db_index=True)
    active = models.BooleanField(default=True, db_index=True)
    created_by_id = models.IntegerField(db_index=True, default=0)
    created_by_username = models.CharField(max_length=150, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = SoftDeleteOnlyManager()

    class Meta:
        abstract = True

    def delete(self, *args, **kwargs):
        raise PermissionError(
            "Hard delete is prohibited on masterdata; use active=False soft delete."
        )


class PlantSite(MasterdataBaseModel):
    plant_id = models.CharField(max_length=64, unique=True, db_index=True)
    code = models.CharField(max_length=32, unique=True)
    name = models.CharField(max_length=200)
    location = models.CharField(max_length=255, blank=True, default="")

    class Meta:
        db_table = "ncm_plant_sites"
        ordering = ["code"]

    def __str__(self) -> str:
        return f"{self.code} - {self.name}"


class MinifactoryLine(MasterdataBaseModel):
    line_id = models.CharField(max_length=64, db_index=True)
    code = models.CharField(max_length=32)
    name = models.CharField(max_length=200)
    supervisor = models.CharField(max_length=150, blank=True, default="")
    current_cycle_rate = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        db_table = "ncm_minifactory_lines"
        ordering = ["plant_id", "code"]
        constraints = [
            models.UniqueConstraint(
                fields=["plant_id", "line_id"],
                name="uniq_minifactory_line_id_per_plant",
            ),
            models.UniqueConstraint(
                fields=["plant_id", "code"],
                name="uniq_minifactory_code_per_plant",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.plant_id}:{self.code} - {self.name}"


class MaterialMasterItem(MasterdataBaseModel):
    material_code = models.CharField(max_length=64, db_index=True)
    material_description = models.CharField(max_length=255)
    product_category = models.CharField(max_length=64, choices=ProductCategory.choices)
    default_line_id = models.CharField(max_length=64, blank=True, default="")
    default_quarantine_location = models.CharField(max_length=255, blank=True, default="")
    uom = models.CharField(max_length=8, choices=UomChoices.choices, default=UomChoices.EA)
    standard_cost_usd = models.DecimalField(max_digits=12, decimal_places=2, default=0)

    class Meta:
        db_table = "ncm_material_master"
        ordering = ["plant_id", "material_code"]
        constraints = [
            models.UniqueConstraint(
                fields=["plant_id", "material_code"],
                name="uniq_material_code_per_plant",
            )
        ]

    def __str__(self) -> str:
        return f"{self.plant_id}:{self.material_code}"


class QuarantineLocation(MasterdataBaseModel):
    name = models.CharField(max_length=255)
    code = models.CharField(max_length=64, blank=True, default="")

    class Meta:
        db_table = "ncm_quarantine_locations"
        ordering = ["plant_id", "name"]
        constraints = [
            models.UniqueConstraint(
                fields=["plant_id", "name"],
                name="uniq_quarantine_location_name_per_plant",
            )
        ]

    def __str__(self) -> str:
        return f"{self.plant_id}:{self.name}"


class CategoryAgeingThreshold(MasterdataBaseModel):
    category_id = models.CharField(max_length=64, choices=ProductCategory.choices)
    category_name = models.CharField(max_length=128)
    warning_hours = models.PositiveIntegerField()
    critical_hours = models.PositiveIntegerField()
    auto_alert_enabled = models.BooleanField(default=True)
    target_role = models.CharField(
        max_length=32,
        choices=ThresholdTargetRole.choices,
        default=ThresholdTargetRole.QA_LEAD,
    )
    description = models.TextField(blank=True, default="")

    class Meta:
        db_table = "ncm_category_ageing_thresholds"
        ordering = ["plant_id", "category_id"]
        constraints = [
            models.UniqueConstraint(
                fields=["plant_id", "category_id"],
                name="uniq_ageing_threshold_category_per_plant",
            )
        ]

    def __str__(self) -> str:
        return f"{self.plant_id}:{self.category_id} ({self.warning_hours}h/{self.critical_hours}h)"
