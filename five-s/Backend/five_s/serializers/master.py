from django.db import transaction
from rest_framework import serializers

from five_s.constants import SCOPE_ALL, normalize_factory_code
from five_s.models.master import (
    ChecklistOption,
    ChecklistQuestion,
    ShiftAssignment,
    SubLine,
    Zone,
)
from five_s.services.cockpit_sync import (
    CockpitSyncValidationError,
    enforce_single_active_role_for_username,
    verify_assignment_against_cockpit,
)


class SubLineSerializer(serializers.ModelSerializer):
    zone_code = serializers.CharField(source='zone.code', read_only=True)
    zone = serializers.SlugRelatedField(slug_field='code', queryset=Zone.objects.all())

    class Meta:
        model = SubLine
        fields = [
            'id',
            'zone',
            'zone_code',
            'slug',
            'code',
            'name',
            'is_esd_zone',
            'map_x',
            'map_y',
            'map_w',
            'map_h',
            'critical_gate_title',
            'critical_gate_question',
            'active',
        ]

    def to_internal_value(self, data):
        mutable = dict(data)
        if 'zone' in mutable and isinstance(mutable['zone'], str):
            mutable['zone'] = normalize_factory_code(mutable['zone'])
        return super().to_internal_value(mutable)


class ZoneSerializer(serializers.ModelSerializer):
    sub_lines = SubLineSerializer(many=True, read_only=True)

    class Meta:
        model = Zone
        fields = [
            'id',
            'code',
            'short_name',
            'name',
            'lines_summary',
            'is_esd_zone',
            'golden_standard_photo',
            'golden_standard_caption',
            'golden_standard_cues',
            'critical_gate_title',
            'critical_gate_question',
            'critical_failure_banner',
            'mandatory_overview_label',
            'active',
            'sub_lines',
        ]


class ShiftAssignmentSerializer(serializers.ModelSerializer):
    zone = serializers.SlugRelatedField(
        slug_field='code',
        queryset=Zone.objects.all(),
        allow_null=True,
        required=False,
    )
    sub_line = serializers.SlugRelatedField(
        slug_field='code',
        queryset=SubLine.objects.all(),
        allow_null=True,
        required=False,
    )
    display_name = serializers.CharField(max_length=150, required=False, allow_blank=True)

    class Meta:
        model = ShiftAssignment
        fields = [
            'id',
            'zone',
            'sub_line',
            'shift',
            'role',
            'user_id',
            'username',
            'display_name',
            'active',
            'created_at',
            'updated_at',
        ]

    def to_internal_value(self, data):
        mutable = dict(data)
        if mutable.get('zone'):
            mutable['zone'] = normalize_factory_code(mutable['zone'])
        return super().to_internal_value(mutable)

    def validate(self, attrs):
        zone = attrs.get('zone', getattr(self.instance, 'zone', None))
        sub_line = attrs.get('sub_line', getattr(self.instance, 'sub_line', None))
        if sub_line is not None and zone is not None and sub_line.zone_id != zone.id:
            raise serializers.ValidationError({'sub_line': 'Sub-line does not belong to the selected zone.'})
        if sub_line is not None and zone is None:
            zone = sub_line.zone
            attrs['zone'] = zone

        username = str(attrs.get('username', getattr(self.instance, 'username', '')) or '').strip()
        if username:
            attrs['username'] = username
        role = str(attrs.get('role', getattr(self.instance, 'role', '')) or '').strip()
        shift = str(attrs.get('shift', getattr(self.instance, 'shift', SCOPE_ALL)) or SCOPE_ALL).strip().upper()
        active = attrs.get('active', getattr(self.instance, 'active', True))

        if active and username and role:
            try:
                enforce_single_active_role_for_username(
                    username=username,
                    role=role,
                    exclude_id=self.instance.pk if self.instance is not None else None,
                )
                request = self.context.get('request')
                auth_header = request.META.get('HTTP_AUTHORIZATION', '') if request is not None else ''
                verified = verify_assignment_against_cockpit(
                    auth_header,
                    zone=zone,
                    shift=shift,
                    role=role,
                    username=username,
                )
            except CockpitSyncValidationError as exc:
                raise serializers.ValidationError({'username': str(exc)}) from exc

            if verified is not None:
                if verified.get('user_id') is not None:
                    attrs['user_id'] = verified['user_id']
                attrs['display_name'] = verified['display_name']

        if not str(attrs.get('display_name', getattr(self.instance, 'display_name', '')) or '').strip():
            attrs['display_name'] = username

        return attrs


class ChecklistOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = ChecklistOption
        fields = ['id', 'score', 'label']


class ChecklistQuestionSerializer(serializers.ModelSerializer):
    zone = serializers.SlugRelatedField(
        slug_field='code',
        queryset=Zone.objects.all(),
        allow_null=True,
        required=False,
    )
    options = ChecklistOptionSerializer(many=True)

    class Meta:
        model = ChecklistQuestion
        fields = ['id', 'code', 'pillar', 'text', 'order', 'active', 'zone', 'options']
        extra_kwargs = {
            'code': {'validators': []},
        }

    def validate(self, attrs):
        code = attrs.get('code', getattr(self.instance, 'code', None))
        zone = attrs.get('zone', getattr(self.instance, 'zone', None))
        qs = ChecklistQuestion.objects.filter(code=code, zone=zone)
        if self.instance is not None:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError(
                {'code': 'A checklist question with this code already exists for this scope.'}
            )
        return attrs

    def to_internal_value(self, data):
        mutable = dict(data)
        if mutable.get('zone'):
            mutable['zone'] = normalize_factory_code(mutable['zone'])
        return super().to_internal_value(mutable)

    def validate_text(self, value):
        cleaned = str(value or '').strip()
        if len(cleaned) < 3:
            raise serializers.ValidationError('Question text must be at least 3 characters.')
        return cleaned

    def validate_options(self, options):
        if len(options) != 5:
            raise serializers.ValidationError('Exactly 5 options (scores 1 to 5) are required.')
        scores = sorted(opt['score'] for opt in options)
        if scores != [1, 2, 3, 4, 5]:
            raise serializers.ValidationError('Options must cover exact scores 1, 2, 3, 4, and 5.')
        cleaned = []
        for opt in options:
            label = str(opt.get('label', '') or '').strip()
            if not label:
                raise serializers.ValidationError(f"Option label for score {opt['score']} cannot be blank.")
            cleaned.append({'score': opt['score'], 'label': label})
        return cleaned

    @transaction.atomic
    def create(self, validated_data):
        options_data = validated_data.pop('options')
        question = ChecklistQuestion.objects.create(**validated_data)
        for opt in options_data:
            ChecklistOption.objects.create(question=question, **opt)
        return question

    @transaction.atomic
    def update(self, instance, validated_data):
        options_data = validated_data.pop('options', None)
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        if options_data is not None:
            for opt in options_data:
                ChecklistOption.objects.update_or_create(
                    question=instance,
                    score=opt['score'],
                    defaults={'label': opt['label']},
                )
            if hasattr(instance, '_prefetched_objects_cache'):
                instance._prefetched_objects_cache.clear()
        return instance
