from rest_framework import serializers

from apps.common.models import AuditLog, NcmRoleAssignment


class NcmRoleAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = NcmRoleAssignment
        fields = [
            "id",
            "user_id",
            "username",
            "ncm_role",
            "plant_id",
            "badge_id",
            "department",
            "active",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]


class SetOrChangePinSerializer(serializers.Serializer):
    current_pin = serializers.CharField(
        required=False,
        allow_blank=True,
        write_only=True,
        style={"input_type": "password"},
    )
    new_pin = serializers.CharField(
        required=True,
        min_length=4,
        max_length=32,
        write_only=True,
        style={"input_type": "password"},
    )


class VerifyPinSerializer(serializers.Serializer):
    pin = serializers.CharField(
        required=True,
        write_only=True,
        style={"input_type": "password"},
    )


class AuditLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AuditLog
        fields = [
            "id",
            "entity_type",
            "entity_id",
            "action",
            "actor_id",
            "actor_username",
            "before",
            "after",
            "ip",
            "created_at",
        ]
        read_only_fields = fields
