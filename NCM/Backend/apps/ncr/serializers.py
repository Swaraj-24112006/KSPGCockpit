from decimal import Decimal
from django.utils import timezone
from rest_framework import serializers

from apps.common.models import NcmRole
from apps.masterdata.models import ProductCategory
from apps.ncr.models import (
    CftActionStatus,
    CftMessage,
    DefectCategory,
    DispositionType,
    ExitRecord,
    FinalDisposition,
    GateEvent,
    InspectionRecord,
    NcmCftActionItem,
    NcmCftAssignment,
    NcmCftEvidence,
    NcmCftMeeting,
    NcmItem,
    NcmStatus,
    QaDecision,
    QualitySignOff,
    SeverityLevel,
)


class InspectionRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = InspectionRecord
        fields = [
            "id",
            "inspected_at",
            "inspector_id",
            "inspector_name",
            "inspector_badge",
            "visual_defect_confirmed",
            "measured_variance",
            "containment_action",
            "notes",
            "defect_category",
            "severity",
        ]


class CftMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = CftMessage
        fields = [
            "id",
            "author_id",
            "author_username",
            "author_name",
            "role",
            "department",
            "message",
            "proposed_disposition",
            "created_at",
        ]


class FinalDispositionSerializer(serializers.ModelSerializer):
    type = serializers.CharField(source="disposition_type", read_only=True)

    class Meta:
        model = FinalDisposition
        fields = [
            "id",
            "type",
            "disposition_type",
            "target_destination",
            "routing_instructions",
            "estimated_hours",
            "estimated_cost",
            "requires_capa_8d",
            "deviation_permit_number",
            "approved_by_cft",
            "proposed_by_id",
            "proposed_by_username",
            "created_at",
            "updated_at",
        ]


class QualitySignOffSerializer(serializers.ModelSerializer):
    signature_url = serializers.SerializerMethodField()

    class Meta:
        model = QualitySignOff
        fields = [
            "id",
            "decision",
            "qa_remarks",
            "reviewed_at",
            "reviewed_by",
            "reviewed_by_id",
            "decision_history",
            "signed",
            "signed_at",
            "signed_by",
            "signed_by_id",
            "badge_id",
            "digital_certificate_hash",
            "approval_rationale",
            "capa_case_number",
            "signature_storage_key",
            "signature_url",
        ]

    def get_signature_url(self, obj: QualitySignOff) -> str:
        if not obj.signature_storage_key:
            return ""
        from apps.ncr.services import generate_signature_presigned_url

        return generate_signature_presigned_url(obj.signature_storage_key)


class NcmCftAssignmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = NcmCftAssignment
        fields = [
            "id",
            "user_id",
            "username",
            "full_name",
            "department",
            "assigned_by_id",
            "assigned_by_username",
            "active",
            "assigned_at",
            "updated_at",
        ]


class NcmCftMeetingSerializer(serializers.ModelSerializer):
    class Meta:
        model = NcmCftMeeting
        fields = [
            "id",
            "meeting_date",
            "attendees",
            "observations",
            "root_cause",
            "recommendation",
            "meeting_notes",
            "recorded_by_id",
            "recorded_by_username",
            "submitted_to_qa_at",
            "submitted_by_id",
            "submitted_by_username",
            "created_at",
            "updated_at",
        ]


class NcmCftActionItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = NcmCftActionItem
        fields = [
            "id",
            "title",
            "description",
            "owner_name",
            "due_date",
            "status",
            "completion_notes",
            "created_by_id",
            "created_by_username",
            "active",
            "created_at",
            "updated_at",
        ]


class NcmCftEvidenceSerializer(serializers.ModelSerializer):
    file_url = serializers.SerializerMethodField()

    class Meta:
        model = NcmCftEvidence
        fields = [
            "id",
            "title",
            "notes",
            "file_name",
            "content_type",
            "byte_size",
            "sha256",
            "storage_key",
            "file_url",
            "uploaded_by_id",
            "uploaded_by_username",
            "active",
            "created_at",
        ]

    def get_file_url(self, obj: NcmCftEvidence) -> str:
        if not obj.storage_key:
            return ""
        from apps.ncr.services import generate_signature_presigned_url

        return generate_signature_presigned_url(obj.storage_key)


class ExitRecordSerializer(serializers.ModelSerializer):
    class Meta:
        model = ExitRecord
        fields = [
            "id",
            "exited",
            "exited_at",
            "scanned_by",
            "scanned_by_id",
            "gate_pass_id",
            "cleared_destination",
            "notes",
        ]


class NcmItemSerializer(serializers.ModelSerializer):
    ageing_hours = serializers.SerializerMethodField()
    inspection = InspectionRecordSerializer(read_only=True)
    cft_assignments = serializers.SerializerMethodField()
    cft_meeting = NcmCftMeetingSerializer(read_only=True)
    cft_action_items = serializers.SerializerMethodField()
    cft_evidence = serializers.SerializerMethodField()
    cft_messages = CftMessageSerializer(many=True, read_only=True)
    final_disposition = FinalDispositionSerializer(read_only=True)
    quality_sign_off = QualitySignOffSerializer(read_only=True)
    exit_record = ExitRecordSerializer(read_only=True)

    class Meta:
        model = NcmItem
        fields = [
            "id",
            "ncr_number",
            "qr_code",
            "serial_number",
            "part_number",
            "part_name",
            "product_category",
            "lot_batch",
            "plant_id",
            "plant_name",
            "line_id",
            "line_name",
            "quarantine_location",
            "quarantine_timestamp",
            "quarantined_by",
            "defect_category",
            "defect_code",
            "defect_description",
            "severity",
            "status",
            "unit_value_usd",
            "urgent_escalated",
            "version",
            "ageing_hours",
            "source_module",
            "source_id",
            "active",
            "created_by_id",
            "created_by_username",
            "created_at",
            "updated_at",
            "inspection",
            "cft_assignments",
            "cft_meeting",
            "cft_action_items",
            "cft_evidence",
            "cft_messages",
            "final_disposition",
            "quality_sign_off",
            "exit_record",
        ]
        read_only_fields = fields

    def get_cft_assignments(self, obj: NcmItem) -> list[dict]:
        qs = [a for a in obj.cft_assignments.all() if a.active]
        return NcmCftAssignmentSerializer(qs, many=True).data

    def get_cft_action_items(self, obj: NcmItem) -> list[dict]:
        qs = [a for a in obj.cft_action_items.all() if a.active]
        return NcmCftActionItemSerializer(qs, many=True).data

    def get_cft_evidence(self, obj: NcmItem) -> list[dict]:
        qs = [e for e in obj.cft_evidence.all() if e.active]
        return NcmCftEvidenceSerializer(qs, many=True).data

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Scanner sees material details, inward/outward scan status, and exit gate history only.
        if self.context.get("ncm_role") == NcmRole.SCANNER:
            data["inspection"] = None
            data["cft_assignments"] = []
            data["cft_meeting"] = None
            data["cft_action_items"] = []
            data["cft_evidence"] = []
            data["cft_messages"] = []
            if data.get("quality_sign_off"):
                data["quality_sign_off"] = {
                    "signed": bool(data["quality_sign_off"].get("signed")),
                    "decision": data["quality_sign_off"].get("decision"),
                    "signed_at": data["quality_sign_off"].get("signed_at"),
                }
        return data

    def get_ageing_hours(self, obj: NcmItem) -> float:
        end_time = timezone.now()
        if obj.status == NcmStatus.CLEARED_AND_ISSUED:
            exit_rec = getattr(obj, "exit_record", None)
            if exit_rec and exit_rec.exited_at:
                end_time = exit_rec.exited_at
        elapsed_hours = max(0.0, (end_time - obj.quarantine_timestamp).total_seconds() / 3600.0)
        return round(elapsed_hours, 2)


class InwardScanSerializer(serializers.Serializer):
    qr_code = serializers.CharField(required=False, allow_blank=True, default="")
    serial_number = serializers.CharField(required=False, allow_blank=True, max_length=128)
    part_number = serializers.CharField(required=False, allow_blank=True, max_length=64)
    part_name = serializers.CharField(required=False, allow_blank=True, max_length=255)
    product_category = serializers.ChoiceField(
        choices=ProductCategory.choices,
        required=False,
    )
    lot_batch = serializers.CharField(required=False, allow_blank=True, max_length=128)
    plant_id = serializers.CharField(required=False, allow_blank=True, max_length=64)
    plant_name = serializers.CharField(required=False, allow_blank=True, max_length=200)
    line_id = serializers.CharField(required=False, allow_blank=True, max_length=64)
    quarantine_location = serializers.CharField(
        required=False, allow_blank=True, max_length=255
    )
    defect_category = serializers.ChoiceField(
        choices=DefectCategory.choices,
        required=False,
    )
    defect_code = serializers.CharField(required=False, allow_blank=True, max_length=64)
    defect_description = serializers.CharField(required=False, allow_blank=True)
    severity = serializers.ChoiceField(choices=SeverityLevel.choices, required=False)
    unit_value_usd = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, min_value=Decimal("0")
    )
    source_module = serializers.CharField(required=False, allow_blank=True, max_length=64)
    source_id = serializers.CharField(required=False, allow_blank=True, max_length=128)

    def validate(self, attrs):
        has_qr = bool((attrs.get("qr_code") or "").strip())
        has_manual = bool((attrs.get("serial_number") or "").strip()) and bool(
            (attrs.get("part_number") or "").strip()
        )
        if not has_qr and not has_manual:
            raise serializers.ValidationError(
                "Provide 'qr_code' or both 'serial_number' and 'part_number'."
            )
        return attrs


class RecordInspectionSerializer(serializers.Serializer):
    version = serializers.IntegerField(min_value=1, required=True)
    visual_defect_confirmed = serializers.BooleanField(required=False, default=True)
    measured_variance = serializers.CharField(
        required=True, allow_blank=False, max_length=255
    )
    containment_action = serializers.CharField(
        required=False, allow_blank=True, default=""
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    defect_category = serializers.ChoiceField(
        choices=DefectCategory.choices, required=False
    )
    severity = serializers.ChoiceField(choices=SeverityLevel.choices, required=False)
    inspected_at = serializers.DateTimeField(required=False)


class CreateCftMessageSerializer(serializers.Serializer):
    version = serializers.IntegerField(min_value=1, required=True)
    message = serializers.CharField(required=True, allow_blank=False)
    proposed_disposition = serializers.ChoiceField(
        choices=DispositionType.choices,
        required=False,
        allow_blank=True,
        default="",
    )


class SaveDispositionSerializer(serializers.Serializer):
    version = serializers.IntegerField(min_value=1, required=True)
    type = serializers.ChoiceField(choices=DispositionType.choices, required=True)
    target_destination = serializers.CharField(
        required=True, allow_blank=False, max_length=255
    )
    routing_instructions = serializers.CharField(
        required=False, allow_blank=True, default=""
    )
    estimated_hours = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
        default=Decimal("0"),
    )
    estimated_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
        default=Decimal("0"),
    )
    requires_capa_8d = serializers.BooleanField(required=False, default=False)
    deviation_permit_number = serializers.CharField(
        required=False, allow_blank=True, max_length=128, default=""
    )
    approved_by_cft = serializers.BooleanField(required=False, default=True)


class CftMemberEntrySerializer(serializers.Serializer):
    user_id = serializers.IntegerField(min_value=1)
    username = serializers.CharField(required=False, allow_blank=True, max_length=150, default="")
    full_name = serializers.CharField(required=False, allow_blank=True, max_length=200, default="")
    department = serializers.CharField(required=False, allow_blank=True, max_length=128, default="")


class AssignCftMembersSerializer(serializers.Serializer):
    version = serializers.IntegerField(
        min_value=1, required=False, default=None, allow_null=True
    )
    members = serializers.ListField(
        child=CftMemberEntrySerializer(),
        min_length=1,
        max_length=50,
    )


class SaveCftMeetingSerializer(serializers.Serializer):
    version = serializers.IntegerField(
        min_value=1, required=False, default=None, allow_null=True
    )
    meeting_date = serializers.DateTimeField(required=False)
    attendees = serializers.CharField(required=False, allow_blank=True, default="")
    observations = serializers.CharField(required=True, allow_blank=False)
    root_cause = serializers.CharField(required=False, allow_blank=True, default="")
    recommendation = serializers.ChoiceField(
        choices=DispositionType.choices,
        required=False,
        allow_blank=True,
        default="",
    )
    meeting_notes = serializers.CharField(required=False, allow_blank=True, default="")


class CreateCftActionItemSerializer(serializers.Serializer):
    title = serializers.CharField(required=True, allow_blank=False, max_length=255)
    description = serializers.CharField(required=False, allow_blank=True, default="")
    owner_name = serializers.CharField(required=False, allow_blank=True, max_length=150, default="")
    due_date = serializers.DateField(required=False, allow_null=True, default=None)
    status = serializers.ChoiceField(
        choices=CftActionStatus.choices,
        required=False,
        default=CftActionStatus.OPEN,
    )
    completion_notes = serializers.CharField(required=False, allow_blank=True, default="")


class UpdateCftActionItemSerializer(serializers.Serializer):
    title = serializers.CharField(required=False, allow_blank=False, max_length=255)
    description = serializers.CharField(required=False, allow_blank=True)
    owner_name = serializers.CharField(required=False, allow_blank=True, max_length=150)
    due_date = serializers.DateField(required=False, allow_null=True)
    status = serializers.ChoiceField(choices=CftActionStatus.choices, required=False)
    completion_notes = serializers.CharField(required=False, allow_blank=True)


class UploadCftEvidenceSerializer(serializers.Serializer):
    title = serializers.CharField(required=False, allow_blank=True, max_length=255, default="")
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    file = serializers.FileField(required=True)


class SubmitToQaSerializer(serializers.Serializer):
    version = serializers.IntegerField(
        min_value=1, required=False, default=None, allow_null=True
    )
    type = serializers.ChoiceField(choices=DispositionType.choices, required=False)
    target_destination = serializers.CharField(
        required=False, allow_blank=True, max_length=255
    )
    routing_instructions = serializers.CharField(
        required=False, allow_blank=True, default=""
    )
    estimated_hours = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
    )
    estimated_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
    )
    requires_capa_8d = serializers.BooleanField(required=False)
    deviation_permit_number = serializers.CharField(
        required=False, allow_blank=True, max_length=128
    )


class SignoffSerializer(serializers.Serializer):
    version = serializers.IntegerField(
        min_value=1, required=False, default=None, allow_null=True
    )
    decision = serializers.ChoiceField(
        choices=QaDecision.choices,
        required=False,
        default=QaDecision.APPROVE,
    )
    comments = serializers.CharField(required=False, allow_blank=True, default="")
    remarks = serializers.CharField(required=False, allow_blank=True, default="")
    pin = serializers.CharField(
        required=True,
        allow_blank=False,
        write_only=True,
        style={"input_type": "password"},
    )
    capa_case = serializers.CharField(
        required=False, allow_blank=True, max_length=128, default=""
    )
    signature = serializers.CharField(
        required=False, allow_blank=True, default="", write_only=True
    )


class ExitScanSerializer(serializers.Serializer):
    identifier = serializers.CharField(required=True, allow_blank=False)
    notes = serializers.CharField(required=False, allow_blank=True, default="")


class GateEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = GateEvent
        fields = [
            "id",
            "plant_id",
            "ncr_number",
            "identifier",
            "outcome",
            "gate_pass_id",
            "reason",
            "actor_id",
            "actor_username",
            "actor_role",
            "created_at",
        ]
        read_only_fields = fields


class _BaseBulkIdsSerializer(serializers.Serializer):
    ids = serializers.ListField(
        child=serializers.CharField(allow_blank=False),
        min_length=1,
        max_length=100,
    )
    versions = serializers.DictField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        default=dict,
    )


class BulkInspectionSerializer(_BaseBulkIdsSerializer):
    visual_defect_confirmed = serializers.BooleanField(required=False, default=True)
    measured_variance = serializers.CharField(
        required=False,
        allow_blank=False,
        max_length=255,
        default="Batch QC Verification Active",
    )
    containment_action = serializers.CharField(
        required=False,
        allow_blank=True,
        default="Batch quarantine tag verified & segregated in NCM bay.",
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
    defect_category = serializers.ChoiceField(
        choices=DefectCategory.choices, required=False
    )
    severity = serializers.ChoiceField(choices=SeverityLevel.choices, required=False)


class BulkDispositionSerializer(_BaseBulkIdsSerializer):
    type = serializers.ChoiceField(choices=DispositionType.choices, required=True)
    target_destination = serializers.CharField(
        required=True, allow_blank=False, max_length=255
    )
    routing_instructions = serializers.CharField(
        required=False, allow_blank=True, default=""
    )
    estimated_hours = serializers.DecimalField(
        max_digits=8,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
        default=Decimal("0"),
    )
    estimated_cost = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        min_value=Decimal("0"),
        default=Decimal("0"),
    )
    requires_capa_8d = serializers.BooleanField(required=False, default=False)
    deviation_permit_number = serializers.CharField(
        required=False, allow_blank=True, max_length=128, default=""
    )
    approved_by_cft = serializers.BooleanField(required=False, default=True)


class BulkSignoffSerializer(_BaseBulkIdsSerializer):
    decision = serializers.ChoiceField(
        choices=QaDecision.choices,
        required=False,
        default=QaDecision.APPROVE,
    )
    comments = serializers.CharField(required=False, allow_blank=True, default="")
    remarks = serializers.CharField(required=False, allow_blank=True, default="")
    pin = serializers.CharField(
        required=True,
        allow_blank=False,
        write_only=True,
        style={"input_type": "password"},
    )
    capa_case = serializers.CharField(
        required=False, allow_blank=True, max_length=128, default=""
    )
    signature = serializers.CharField(
        required=False, allow_blank=True, default="", write_only=True
    )


class BulkExitSerializer(serializers.Serializer):
    ids = serializers.ListField(
        child=serializers.CharField(allow_blank=False),
        min_length=1,
        max_length=100,
    )
    notes = serializers.CharField(required=False, allow_blank=True, default="")
