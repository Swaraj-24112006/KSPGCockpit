from datetime import date

from django.db.models import Exists, OuterRef
from django.http import HttpResponse
from django.utils import timezone
from rest_framework import serializers, status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import normalize_factory_code
from five_s.models.audit import Audit
from five_s.models.gemba import GembaOverride
from five_s.permissions import HasAnyFiveSRole, IsDashboardFiveS, IsManagementFiveS, require_scope
from five_s.services.analytics import build_dashboard_analytics
from five_s.services.reports import (
    build_dashboard_summary,
    build_leaderboard,
    generate_daily_csv,
    submit_gemba_override,
)
from five_s.services.time_utils import get_current_shift_and_date
from five_s.services.visibility import (
    can_view_audit,
    visible_audits,
    visible_gemba_overrides,
)


class GembaOverrideSerializer(serializers.ModelSerializer):
    zone = serializers.CharField(source='zone.code', read_only=True)
    sub_line = serializers.CharField(source='sub_line.code', read_only=True, allow_null=True)
    counter_photo_id = serializers.UUIDField(source='counter_photo.id', read_only=True)
    audit_id = serializers.SerializerMethodField()
    audit_code = serializers.SerializerMethodField()
    ticket_code = serializers.CharField(source='ticket.code', read_only=True, allow_null=True)

    class Meta:
        model = GembaOverride
        fields = [
            'id',
            'code',
            'zone',
            'sub_line',
            'date',
            'shift',
            'audit_id',
            'audit_code',
            'outcome',
            'category',
            'points_deducted',
            'counter_photo_id',
            'remarks',
            'plant_head_username',
            'plant_head_display_name',
            'assignee_username',
            'assignee_display_name',
            'ticket_id',
            'ticket_code',
            'created_at',
        ]

    def _is_audit_visible(self, obj: GembaOverride) -> bool:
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

    def get_audit_id(self, obj: GembaOverride) -> int | None:
        return obj.audit_id if self._is_audit_visible(obj) else None

    def get_audit_code(self, obj: GembaOverride) -> str | None:
        if not obj.audit or not self._is_audit_visible(obj):
            return None
        return obj.audit.code


def _parse_date_and_shift(request) -> tuple[date, str]:
    raw_date = request.query_params.get('date')
    if raw_date:
        try:
            target_date = date.fromisoformat(raw_date)
        except ValueError as exc:
            raise ValidationError({'date': 'date must be YYYY-MM-DD.'}) from exc
    else:
        _, target_date = get_current_shift_and_date(timezone.now())

    shift_param = (request.query_params.get('shift') or 'ALL').strip().upper()
    if shift_param != 'ALL' and not request.user.has_shift_scope(shift_param):
        raise PermissionDenied(f'Shift {shift_param} is outside your scope.')
    return target_date, shift_param


class GembaOverrideListCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = (
            GembaOverride.objects.select_related(
                'zone', 'sub_line', 'audit', 'counter_photo', 'ticket'
            )
            .annotate(
                can_view_audit=Exists(
                    visible_audits(request.user, Audit.objects.filter(pk=OuterRef('audit_id')))
                )
            )
            .order_by('-created_at', '-id')
        )
        qs = visible_gemba_overrides(request.user, qs)

        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        date_param = request.query_params.get('date')
        if date_param:
            qs = qs.filter(date=date_param)

        return Response(GembaOverrideSerializer(qs, many=True, context={'request': request}).data)

    def post(self, request):
        override = submit_gemba_override(request.data, request.user)
        return Response(
            GembaOverrideSerializer(override, context={'request': request}).data,
            status=status.HTTP_201_CREATED,
        )


class DashboardSummaryView(APIView):
    permission_classes = [IsDashboardFiveS]

    def get(self, request):
        target_date, shift_param = _parse_date_and_shift(request)
        data = build_dashboard_summary(
            user=request.user,
            target_date=target_date,
            shift_filter=shift_param,
        )
        return Response(data)


class DashboardAnalyticsView(APIView):
    permission_classes = [IsDashboardFiveS]

    def get(self, request):
        data = build_dashboard_analytics(
            user=request.user,
            month_str=request.query_params.get('month'),
            shift_filter=request.query_params.get('shift'),
            zone_filter=request.query_params.get('zone'),
            audit_type_filter=request.query_params.get('audit_type'),
        )
        return Response(data)


class LeaderboardView(APIView):
    permission_classes = [IsManagementFiveS]

    def get(self, request):
        month_param = request.query_params.get('month')
        zone_param = request.query_params.get('zone', 'ALL')
        if zone_param != 'ALL':
            require_scope(request.user, zone_param)
        shift_param = (request.query_params.get('shift') or 'ALL').strip().upper()
        if shift_param != 'ALL' and not request.user.has_shift_scope(shift_param):
            raise PermissionDenied(f'Shift {shift_param} is outside your scope.')
        data = build_leaderboard(
            user=request.user,
            month_str=month_param,
            zone_filter=zone_param,
            shift_filter=shift_param,
        )
        return Response(data)


class DailyCsvReportView(APIView):
    permission_classes = [IsManagementFiveS]

    def get(self, request):
        target_date, shift_param = _parse_date_and_shift(request)
        csv_body = generate_daily_csv(
            user=request.user,
            target_date=target_date,
            shift_filter=shift_param,
        )
        response = HttpResponse(csv_body, content_type='text/csv; charset=utf-8')
        response['Content-Disposition'] = f'attachment; filename="five_s_daily_report_{target_date.isoformat()}.csv"'
        return response
