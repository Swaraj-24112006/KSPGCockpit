from rest_framework import serializers

from five_s.models.audit import Audit, AuditItem, CapaEvent, CapaTicket
from five_s.services.visibility import can_view_audit, visible_tickets
from five_s.services.workflow import compute_ticket_tat


class AuditItemSerializer(serializers.ModelSerializer):
    before_photo_id = serializers.UUIDField(source='before_photo.id', read_only=True, allow_null=True)

    class Meta:
        model = AuditItem
        fields = [
            'id',
            'question_id',
            'question_code',
            'pillar',
            'question_text_snapshot',
            'score',
            'option_label_snapshot',
            'note',
            'before_photo_id',
        ]


class CapaEventSerializer(serializers.ModelSerializer):
    photo_id = serializers.UUIDField(source='photo.id', read_only=True, allow_null=True)

    class Meta:
        model = CapaEvent
        fields = [
            'id',
            'actor_user_id',
            'actor_username',
            'actor_display_name',
            'action',
            'from_status',
            'to_status',
            'note',
            'photo_id',
            'created_at',
        ]


class CapaTicketSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    sub_line = serializers.CharField(source='sub_line.code', read_only=True)
    audit_id = serializers.SerializerMethodField()
    audit_code = serializers.SerializerMethodField()
    before_photo_id = serializers.UUIDField(source='before_photo.id', read_only=True)
    after_photo_id = serializers.UUIDField(source='after_photo.id', read_only=True, allow_null=True)
    tat = serializers.SerializerMethodField()

    class Meta:
        model = CapaTicket
        fields = [
            'id',
            'code',
            'date',
            'zone',
            'sub_line',
            'audit_id',
            'audit_code',
            'audit_type',
            'shift',
            'source',
            'category',
            'category_label',
            'score_given',
            'description',
            'initiator_user_id',
            'initiator_username',
            'initiator_display_name',
            'assigned_owner_user_id',
            'assigned_owner_username',
            'assigned_owner_display_name',
            'verifier_user_id',
            'verifier_username',
            'verifier_display_name',
            'mf_manager_user_id',
            'mf_manager_username',
            'mf_manager_display_name',
            'coordinator_user_id',
            'coordinator_username',
            'coordinator_display_name',
            'target_tat_hours',
            'target_closure_at',
            'created_at',
            'before_photo_id',
            'status',
            'after_photo_id',
            'after_submitted_at',
            'after_uploaded_by_username',
            'after_uploaded_by_display_name',
            'closure_notes',
            'verified_at',
            'verified_by_username',
            'verified_by_display_name',
            'verification_notes',
            'escalated_at',
            'escalated_by_username',
            'escalated_by_display_name',
            'escalation_reason',
            'rework_count',
            'tat',
        ]

    def _is_audit_visible(self, obj: CapaTicket) -> bool:
        if not obj.audit_id:
            return False
        annotated = getattr(obj, 'can_view_audit', None)
        if annotated is not None:
            return bool(annotated)
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user is None:
            return False
        return can_view_audit(user, obj.audit_id)

    def get_audit_id(self, obj: CapaTicket) -> int | None:
        return obj.audit_id if self._is_audit_visible(obj) else None

    def get_audit_code(self, obj: CapaTicket) -> str | None:
        if not obj.audit or not self._is_audit_visible(obj):
            return None
        return obj.audit.code

    def get_tat(self, obj: CapaTicket) -> dict:
        return compute_ticket_tat(obj)


class CapaTicketDetailSerializer(CapaTicketSerializer):
    events = CapaEventSerializer(many=True, read_only=True)

    class Meta(CapaTicketSerializer.Meta):
        fields = CapaTicketSerializer.Meta.fields + ['events']


class AuditSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    sub_line = serializers.CharField(source='sub_line.code', read_only=True)
    overview_photo_id = serializers.UUIDField(source='overview_photo.id', read_only=True)
    critical_gate_photo_id = serializers.UUIDField(
        source='critical_gate_photo.id', read_only=True, allow_null=True
    )
    items = AuditItemSerializer(many=True, read_only=True)
    tickets = serializers.SerializerMethodField()

    def get_tickets(self, obj: Audit):
        prefetched = getattr(obj, 'visible_tickets_list', None)
        if prefetched is not None:
            qs = prefetched
        else:
            qs = (
                obj.tickets.select_related('zone', 'sub_line', 'audit', 'before_photo', 'after_photo')
                .order_by('id')
            )
            request = self.context.get('request')
            user = getattr(request, 'user', None)
            if user is not None:
                qs = visible_tickets(user, qs)
            else:
                qs = qs.none()
        return CapaTicketSerializer(qs, many=True, context=self.context).data

    class Meta:
        model = Audit
        fields = [
            'id',
            'code',
            'date',
            'zone',
            'sub_line',
            'audit_type',
            'shift',
            'timing',
            'auditor_user_id',
            'auditor_username',
            'auditor_display_name',
            'people_snapshot',
            'overview_photo_id',
            'critical_gate_passed',
            'critical_gate_note',
            'critical_gate_photo_id',
            'raw_score_pct',
            'effective_score_pct',
            'status',
            'schedule_occurrence_id',
            'client_request_id',
            'submitted_at',
            'items',
            'tickets',
        ]
