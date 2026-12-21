from rest_framework import serializers

from apps.masterdata.models import (
    CategoryAgeingThreshold,
    MaterialMasterItem,
    MinifactoryLine,
    PlantSite,
    QuarantineLocation,
)


class PlantSiteSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlantSite
        fields = [
            "id",
            "plant_id",
            "code",
            "name",
            "location",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {"plant_id": {"required": False, "allow_blank": True}}
        validators = []


class MinifactoryLineSerializer(serializers.ModelSerializer):
    class Meta:
        model = MinifactoryLine
        fields = [
            "id",
            "plant_id",
            "line_id",
            "code",
            "name",
            "supervisor",
            "current_cycle_rate",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "plant_id": {"required": False, "allow_blank": True},
            "line_id": {"required": False, "allow_blank": True},
        }
        validators = []


class MaterialMasterItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = MaterialMasterItem
        fields = [
            "id",
            "plant_id",
            "material_code",
            "material_description",
            "product_category",
            "default_line_id",
            "default_quarantine_location",
            "uom",
            "standard_cost_usd",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {"plant_id": {"required": False, "allow_blank": True}}
        validators = []


class QuarantineLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = QuarantineLocation
        fields = [
            "id",
            "plant_id",
            "name",
            "code",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {"plant_id": {"required": False, "allow_blank": True}}
        validators = []


class CategoryAgeingThresholdSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategoryAgeingThreshold
        fields = [
            "id",
            "plant_id",
            "category_id",
            "category_name",
            "warning_hours",
            "critical_hours",
            "auto_alert_enabled",
            "target_role",
            "description",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
        ]
        extra_kwargs = {
            "plant_id": {"required": False, "allow_blank": True},
            "category_name": {"required": False, "allow_blank": True},
        }
        validators = []


class MaterialBulkImportSerializer(serializers.Serializer):
    file = serializers.FileField(required=False)
    csv_content = serializers.CharField(required=False, allow_blank=False)
    plant_id = serializers.CharField(required=False, allow_blank=True)
    update_existing = serializers.BooleanField(required=False, default=False)
    dry_run = serializers.BooleanField(required=False, default=False)

    def validate(self, attrs):
        if not attrs.get("file") and not attrs.get("csv_content"):
            raise serializers.ValidationError(
                "Provide either a CSV 'file' upload or 'csv_content'."
            )
        return attrs
