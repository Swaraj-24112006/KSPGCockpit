from rest_framework import serializers

from apps.alerts.models import NcmNotification


class NcmNotificationSerializer(serializers.ModelSerializer):
    is_read = serializers.BooleanField(read_only=True)

    class Meta:
        model = NcmNotification
        fields = [
            "id",
            "plant_id",
            "ncr_id",
            "title",
            "message",
            "severity",
            "is_read",
            "target_role",
            "action_type",
            "category",
            "breached_threshold_hours",
            "created_at",
        ]
        read_only_fields = fields
