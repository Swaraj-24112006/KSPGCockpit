from django.db import transaction
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import (
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    SCOPE_ALL,
    SHIFT_CODES,
    normalize_factory_code,
)
from five_s.models.master import SubLine
from five_s.models.schedule import (
    FREQ_SHIFT_WISE,
    OCC_COMPLETED,
    OCC_DUE_TODAY,
    OCC_OVERDUE,
    AuditSchedule,
    ScheduleOccurrence,
)
from five_s.permissions import HasAnyFiveSRole, IsCoordinatorOrReadOnlyFiveS, require_scope
from five_s.services.people import PeopleResolutionError, resolve_auditor_for_schedule
from five_s.services.schedules import (
    generate_occurrences,
    prune_future_uncompleted_occurrences,
    reassign_uncompleted_occurrences,
)
from five_s.services.time_utils import to_local_dt


class AuditScheduleSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    sub_line = serializers.SlugRelatedField(slug_field='code', queryset=SubLine.objects.select_related('zone').filter(active=True))
    completed_count_this_month = serializers.SerializerMethodField()
    planned_count_this_month = serializers.SerializerMethodField()

    class Meta:
        model = AuditSchedule
        fields = [
            'id',
            'code',
            'zone',
            'sub_line',
            'auditor_user_id',
            'auditor_username',
            'auditor_display_name',
            'frequency',
            'shift',
            'due_time',
            'start_date',
            'active',
            'generated_through',
            'completed_count_this_month',
            'planned_count_this_month',
        ]
        read_only_fields = ['code', 'zone', 'auditor_user_id', 'auditor_display_name', 'generated_through']

    def validate(self, attrs):
        sub_line = attrs.get('sub_line', getattr(self.instance, 'sub_line', None))
        frequency = attrs.get('frequency', getattr(self.instance, 'frequency', None))
        shift = attrs.get('shift', getattr(self.instance, 'shift', None))
        auditor_username = str(
            attrs.get('auditor_username', getattr(self.instance, 'auditor_username', '')) or ''
        ).strip()
        active = attrs.get('active', getattr(self.instance, 'active', True))

        if sub_line is None:
            raise serializers.ValidationError({'sub_line': 'Sub-line is required.'})

        is_deactivating_existing = (
            self.instance is not None
            and active is False
            and (
                'auditor_username' not in attrs
                or auditor_username == self.instance.auditor_username
            )
        )
        if is_deactivating_existing:
            return attrs

        if frequency == FREQ_SHIFT_WISE:
            attrs['shift'] = SCOPE_ALL
            needed_shifts = SHIFT_CODES
        else:
            clean_shift = str(shift or '').strip().upper()
            if clean_shift not in SHIFT_CODES:
                raise serializers.ValidationError(
                    {'shift': 'Shift must be A, B, or C for non-Shift-Wise schedules.'}
                )
            attrs['shift'] = clean_shift
            needed_shifts = (clean_shift,)

        try:
            matched = resolve_auditor_for_schedule(
                username=auditor_username,
                zone=sub_line.zone,
                sub_line=sub_line,
                shifts_needed=needed_shifts,
            )
        except PeopleResolutionError as exc:
            raise serializers.ValidationError({'auditor_username': str(exc)}) from exc

        attrs['auditor_username'] = matched.username
        attrs['auditor_user_id'] = matched.user_id
        attrs['auditor_display_name'] = matched.display_name

        return attrs

    def _month_bounds(self):
        today = to_local_dt(timezone.now()).date()
        return today.year, today.month

    def get_completed_count_this_month(self, obj: AuditSchedule) -> int:
        year, month = self._month_bounds()
        return obj.occurrences.filter(
            due_date__year=year,
            due_date__month=month,
            status=OCC_COMPLETED,
        ).count()

    def get_planned_count_this_month(self, obj: AuditSchedule) -> int:
        year, month = self._month_bounds()
        return obj.occurrences.filter(
            due_date__year=year,
            due_date__month=month,
        ).count()


class ScheduleOccurrenceSerializer(serializers.ModelSerializer):
    schedule_id = serializers.IntegerField(source='schedule.id', read_only=True)
    schedule_code = serializers.CharField(source='schedule.code', read_only=True)
    zone = serializers.CharField(source='schedule.zone.code', read_only=True)
    sub_line = serializers.CharField(source='schedule.sub_line.code', read_only=True)
    sub_line_name = serializers.CharField(source='schedule.sub_line.name', read_only=True)
    frequency = serializers.CharField(source='schedule.frequency', read_only=True)
    audit_id = serializers.SerializerMethodField()

    class Meta:
        model = ScheduleOccurrence
        fields = [
            'id',
            'schedule_id',
            'schedule_code',
            'zone',
            'sub_line',
            'sub_line_name',
            'frequency',
            'auditor_user_id',
            'auditor_username',
            'auditor_display_name',
            'due_date',
            'due_time',
            'due_at',
            'shift',
            'status',
            'audit_id',
        ]

    def get_audit_id(self, obj: ScheduleOccurrence) -> int | None:
        if not obj.audit_id:
            return None
        request = self.context.get('request')
        user = getattr(request, 'user', None)
        if user is None:
            return obj.audit_id
        if getattr(user, 'five_s_role', '') in {ROLE_COORDINATOR, ROLE_PLANT_HEAD, ROLE_MF_MANAGER}:
            return obj.audit_id
        if obj.auditor_username == getattr(user, 'username', ''):
            return obj.audit_id
        if obj.audit and obj.audit.auditor_username == getattr(user, 'username', ''):
            return obj.audit_id
        return None


def _scope_occurrence_qs(qs, user):
    if SCOPE_ALL not in user.five_s_mfs:
        qs = qs.filter(schedule__zone__code__in=list(user.five_s_mfs))
    if SCOPE_ALL not in user.five_s_shifts:
        qs = qs.filter(shift__in=list(user.five_s_shifts))
    return qs


class AuditScheduleListCreateView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get(self, request):
        qs = AuditSchedule.objects.select_related('zone', 'sub_line').prefetch_related('occurrences').order_by('id')
        if request.query_params.get('include_inactive') != '1':
            qs = qs.filter(active=True)
        if SCOPE_ALL not in request.user.five_s_mfs:
            qs = qs.filter(zone__code__in=list(request.user.five_s_mfs))
        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        return Response(AuditScheduleSerializer(qs, many=True).data)

    @transaction.atomic
    def post(self, request):
        serializer = AuditScheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        sub_line = serializer.validated_data['sub_line']
        next_num = (AuditSchedule.objects.order_by('-id').values_list('id', flat=True).first() or 0) + 1
        schedule = serializer.save(
            code=f'PLN-{next_num:03d}',
            zone=sub_line.zone,
        )
        generate_occurrences(
            now=timezone.now(),
            schedules_qs=AuditSchedule.objects.filter(pk=schedule.pk),
        )
        schedule.refresh_from_db()
        return Response(AuditScheduleSerializer(schedule).data, status=status.HTTP_201_CREATED)


class AuditScheduleDetailView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    @transaction.atomic
    def patch(self, request, pk: int):
        try:
            schedule = AuditSchedule.objects.select_related('zone', 'sub_line').get(pk=pk)
        except AuditSchedule.DoesNotExist:
            return Response({'detail': 'Schedule not found.'}, status=status.HTTP_404_NOT_FOUND)

        now_utc = timezone.now()
        old_active = schedule.active
        old_auditor = schedule.auditor_username
        old_signature = (
            schedule.frequency,
            schedule.shift,
            schedule.due_time,
            schedule.start_date,
            schedule.sub_line_id,
        )

        serializer = AuditScheduleSerializer(schedule, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        sub_line = serializer.validated_data.get('sub_line', schedule.sub_line)
        schedule = serializer.save(zone=sub_line.zone)

        new_signature = (
            schedule.frequency,
            schedule.shift,
            schedule.due_time,
            schedule.start_date,
            schedule.sub_line_id,
        )

        if old_auditor != schedule.auditor_username:
            reassign_uncompleted_occurrences(schedule)

        if old_active and not schedule.active:
            prune_future_uncompleted_occurrences(schedule, now=now_utc)
            schedule.generated_through = None
            schedule.save(update_fields=['generated_through'])
        elif not old_active and schedule.active:
            if old_signature != new_signature:
                prune_future_uncompleted_occurrences(schedule, now=now_utc)
            schedule.generated_through = None
            schedule.save(update_fields=['generated_through'])
            generate_occurrences(
                now=now_utc,
                schedules_qs=AuditSchedule.objects.filter(pk=schedule.pk),
            )
        elif old_signature != new_signature:
            prune_future_uncompleted_occurrences(schedule, now=now_utc)
            schedule.generated_through = None
            schedule.save(update_fields=['generated_through'])
            if schedule.active:
                generate_occurrences(
                    now=now_utc,
                    schedules_qs=AuditSchedule.objects.filter(pk=schedule.pk),
                )

        schedule.refresh_from_db()
        return Response(AuditScheduleSerializer(schedule).data)


class OccurrenceListView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = ScheduleOccurrence.objects.select_related(
            'schedule', 'schedule__zone', 'schedule__sub_line', 'audit'
        ).order_by('due_date', 'due_time', 'id')
        qs = _scope_occurrence_qs(qs, request.user)

        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(schedule__zone__code=norm)

        shift_param = request.query_params.get('shift')
        if shift_param and shift_param != 'ALL':
            clean_shift = shift_param.strip().upper()
            if not request.user.has_shift_scope(clean_shift):
                raise PermissionDenied(f'Shift {clean_shift} is outside your scope.')
            qs = qs.filter(shift=clean_shift)

        status_param = request.query_params.get('status')
        if status_param and status_param != 'ALL':
            qs = qs.filter(status=status_param.upper())

        due_date = request.query_params.get('due_date')
        if due_date:
            qs = qs.filter(due_date=due_date)

        if request.query_params.get('mine') == '1':
            qs = qs.filter(auditor_username=request.user.username)

        return Response(ScheduleOccurrenceSerializer(qs, many=True, context={'request': request}).data)


class MyDueOccurrencesView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = ScheduleOccurrence.objects.select_related(
            'schedule', 'schedule__zone', 'schedule__sub_line', 'audit'
        ).filter(
            schedule__active=True,
            auditor_username=request.user.username,
            status__in=[OCC_OVERDUE, OCC_DUE_TODAY],
        )
        qs = _scope_occurrence_qs(qs, request.user).order_by('due_date', 'due_time', 'id')
        return Response(ScheduleOccurrenceSerializer(qs, many=True, context={'request': request}).data)
