import csv
import io
from django.conf import settings
from django.db import transaction
from django.db.models import Q
from django.http import Http404, StreamingHttpResponse
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BOMFGHeader, LineCapacityConfig, LineCapacityMaster, LineSundayOverride, WeekDefinition
from .pagination import StandardResultsSetPagination
from .serializers import (
    LineCapacityConfigSerializer,
    LineCapacityMasterSerializer,
    LineSundayOverrideSerializer,
)
from .services.audit_log_service import AuditLogService
from .services.line_capacity_service import LineCapacityService, normalize_line_name


class _Echo:
    """File-like write buffer for StreamingHttpResponse CSV generation."""

    def write(self, value):
        return value


def _extract_actor_role(request) -> str:
    header_role = request.headers.get('X-MPS-Role')
    if header_role:
        return str(header_role).strip()

    try:
        if hasattr(request, 'data') and hasattr(request.data, 'get'):
            body_role = request.data.get('user_role')
            if body_role:
                return str(body_role).strip()
    except Exception:
        pass

    qp_role = request.query_params.get('user_role') if hasattr(request, 'query_params') else None
    if qp_role:
        return str(qp_role).strip()

    user = getattr(request, 'user', None)
    if user and getattr(user, 'is_authenticated', False):
        mps_role = getattr(user, 'mps_role', '') or getattr(user, 'role', '')
        if mps_role:
            return str(mps_role).strip()

    return ''


def _actor_display(request) -> str:
    user = getattr(request, 'user', None)
    username = user.username if user and getattr(user, 'is_authenticated', False) else 'system'
    role = _extract_actor_role(request) or 'production'
    if username and username != 'system':
        return f"{username} ({role})"
    return role


def _enforce_production_write(request):
    """
    Production-only write guard (Phase 0 decision):
    All four MPS roles may read, while only 'production' may mutate capacity data
    or config. In production (DEBUG=False), an explicit 'production' role is always required.
    """
    actor_role = _extract_actor_role(request)
    if actor_role:
        if actor_role.lower() != 'production':
            return Response(
                {
                    'error': (
                        f"Role '{actor_role}' has read-only access to Line Capacity. "
                        "Only the 'production' role can create, update, delete, or upload capacity data."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )
    elif not settings.DEBUG:
        return Response(
            {'error': "Only the 'production' role can modify Line Capacity data or configuration."},
            status=status.HTTP_403_FORBIDDEN,
        )
    return None


def _filtered_capacity_queryset(request):
    qs = LineCapacityMaster.objects.select_related('fg').all().order_by('fg__line', 'fg__fg_code')

    is_active = request.query_params.get('is_active')
    if is_active is not None:
        if is_active.lower() in ('true', '1'):
            qs = qs.filter(fg__is_active=True)
        elif is_active.lower() in ('false', '0'):
            qs = qs.filter(fg__is_active=False)

    mini_factory = request.query_params.get('mini_factory')
    if mini_factory:
        mf_clean = ' '.join(mini_factory.strip().split())
        if mf_clean.lower() == 'unassigned':
            qs = qs.filter(Q(fg__mini_factory='') | Q(fg__mini_factory__iexact='unassigned'))
        else:
            qs = qs.filter(
                Q(fg__mini_factory__iexact=mf_clean)
                | Q(fg__mini_factory__iexact=mf_clean.replace(' ', '_'))
                | Q(fg__mini_factory__iexact=mf_clean.replace('_', ' '))
            )

    line = request.query_params.get('line')
    if line:
        qs = qs.filter(fg__line__iexact=line.strip())

    search = request.query_params.get('search')
    if search:
        query = search.strip()
        qs = qs.filter(
            Q(fg__fg_code__icontains=query)
            | Q(fg__fg_description__icontains=query)
            | Q(fg__line__icontains=query)
            | Q(fg__mini_factory__icontains=query)
        )

    return qs


class LineCapacityMasterListCreateView(generics.ListCreateAPIView):
    """
    GET /api/capacity/master/
    Lists LineCapacityMaster records with mini_factory and line derived from BOMFGHeader.
    Supports ?line=, ?mini_factory=, ?is_active=, ?search=, ?paginate=false.

    POST /api/capacity/master/
    Creates a new LineCapacityMaster record for an existing BOMFGHeader fg_code.
    """
    serializer_class = LineCapacityMasterSerializer
    pagination_class = StandardResultsSetPagination
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def get_queryset(self):
        return _filtered_capacity_queryset(self.request)

    def create(self, request, *args, **kwargs):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied
        response = super().create(request, *args, **kwargs)
        if response.status_code == status.HTTP_201_CREATED:
            data = response.data
            AuditLogService.log_capacity_change(
                reference_id='LINE_CAPACITY_MASTER',
                target_code=data.get('fg_code', ''),
                field_changed='Line Capacity Rate Created',
                old_value='None',
                new_value=f"{data.get('max_output_per_hr')}/hr @ eff={data.get('effective_efficiency')}%",
                changed_by=_actor_display(request),
                reason='Line capacity master record created.',
                description=data.get('fg_description', ''),
                label=data.get('line') or 'Production Line Capacity',
            )
        return response


class LineCapacityMasterDetailView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET /api/capacity/master/{fg_code}/
    PATCH/PUT /api/capacity/master/{fg_code}/
    DELETE /api/capacity/master/{fg_code}/
    """
    queryset = LineCapacityMaster.objects.select_related('fg').all()
    serializer_class = LineCapacityMasterSerializer
    lookup_field = 'fg__fg_code'
    lookup_url_kwarg = 'fg_code'
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def get_object(self):
        lookup_val = (self.kwargs.get(self.lookup_url_kwarg) or '').strip()
        qs = self.get_queryset()
        obj = qs.filter(fg__fg_code=lookup_val).first()
        if obj is None and lookup_val.isdigit():
            obj = qs.filter(pk=int(lookup_val)).first()
        if obj is None:
            raise Http404(f"LineCapacityMaster for '{lookup_val}' not found.")
        self.check_object_permissions(self.request, obj)
        return obj

    def update(self, request, *args, **kwargs):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied
        instance = self.get_object()
        old_out = instance.max_output_per_hr
        old_eff = instance.efficiency
        response = super().update(request, *args, **kwargs)
        if response.status_code == status.HTTP_200_OK:
            instance.refresh_from_db()
            actor = _actor_display(request)
            reason = (
                request.data.get('reason')
                or request.data.get('reason_for_change')
                or 'Line capacity master record updated.'
            )
            if old_out != instance.max_output_per_hr:
                AuditLogService.log_capacity_change(
                    reference_id='LINE_CAPACITY_MASTER',
                    target_code=instance.fg_id,
                    field_changed='Output/Hr',
                    old_value=old_out,
                    new_value=instance.max_output_per_hr,
                    changed_by=actor,
                    reason=reason,
                    description=instance.fg_description,
                    label=instance.line or 'Production Line Capacity',
                )
            if old_eff != instance.efficiency:
                AuditLogService.log_capacity_change(
                    reference_id='LINE_CAPACITY_MASTER',
                    target_code=instance.fg_id,
                    field_changed='Line Efficiency (%)',
                    old_value='Default (80%)' if old_eff is None else old_eff,
                    new_value='Default (80%)' if instance.efficiency is None else instance.efficiency,
                    changed_by=actor,
                    reason=reason,
                    description=instance.fg_description,
                    label=instance.line or 'Production Line Capacity',
                )
        return response

    def destroy(self, request, *args, **kwargs):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied
        instance = self.get_object()
        fg_code = instance.fg_id
        fg_desc = instance.fg_description
        line_name = instance.line or 'Production Line Capacity'
        old_val = f"{instance.max_output_per_hr}/hr @ eff={instance.effective_efficiency}%"
        self.perform_destroy(instance)
        AuditLogService.log_capacity_change(
            reference_id='LINE_CAPACITY_MASTER',
            target_code=fg_code,
            field_changed='Line Capacity Rate Deleted',
            old_value=old_val,
            new_value='Deleted',
            changed_by=_actor_display(request),
            reason='Line capacity master record deleted.',
            description=fg_desc,
            label=line_name,
        )
        return Response(
            {'message': f"Line capacity record for '{fg_code}' deleted successfully."},
            status=status.HTTP_200_OK,
        )


class LineCapacityCSVUploadView(APIView):
    """
    POST /api/capacity/master/upload-csv/
    Bulk upserts LineCapacityMaster from Excel (.xlsx/.xlsm) or CSV with columns:
    MF, Lines, Part no., Description, Output/Hr, Line Efficiency.
    """
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def post(self, request):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied

        file_obj = request.FILES.get('file')
        file_name = None

        if file_obj is not None:
            file_name = file_obj.name
            if not file_name.lower().endswith(('.csv', '.xlsx', '.xlsm')):
                return Response(
                    {'error': 'Invalid file format. Only .csv, .xlsx, and .xlsm files are supported.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            payload = file_obj
        else:
            csv_text = request.data.get('csv_content') or request.data.get('csv_text')
            if not csv_text:
                return Response(
                    {'error': "No file uploaded. Provide an Excel/CSV file in 'file' or text in 'csv_content'."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            payload = str(csv_text)
            file_name = 'direct_line_capacity_upload.csv'

        username = (
            request.user.username
            if getattr(request, 'user', None) and request.user.is_authenticated
            else 'system'
        )

        try:
            result = LineCapacityService.upload_csv(
                payload,
                uploaded_by=username,
                file_name=file_name,
            )
            if result.get('imported_rows', 0) > 0:
                AuditLogService.log_capacity_change(
                    reference_id='LINE_CAPACITY_CSV',
                    target_code=file_name,
                    field_changed='Bulk Line Capacity Upload',
                    old_value='Prior Capacity Rates',
                    new_value=f"Imported {result['imported_rows']} FG rate(s) (errors={result.get('error_rows', 0)})",
                    changed_by=_actor_display(request),
                    reason=f"Excel/CSV bulk capacity upload ({file_name}).",
                    description='Bulk Line Capacity Upload',
                    label='Production Line Capacity',
                )
            return Response(result, status=status.HTTP_201_CREATED)
        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)


class LineCapacityCSVExportView(APIView):
    """
    GET /api/capacity/master/export-csv/
    Exports LineCapacityMaster as CSV with columns:
    MF, Lines, Part no., Description, Output/Hr, Line Efficiency.
    """
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def get(self, request):
        qs = _filtered_capacity_queryset(request)
        pseudo_buffer = _Echo()
        writer = csv.writer(pseudo_buffer)

        def row_generator():
            yield writer.writerow(LineCapacityService.EXPORT_HEADERS)
            for item in qs.iterator(chunk_size=500):
                yield writer.writerow([
                    item.mini_factory,
                    item.line,
                    item.fg_code,
                    item.fg_description,
                    float(item.max_output_per_hr),
                    float(item.efficiency) if item.efficiency is not None else '',
                ])

        timestamp = timezone.now().strftime('%Y%m%d_%H%M%S')
        response = StreamingHttpResponse(row_generator(), content_type='text/csv')
        response['Content-Disposition'] = f'attachment; filename="line_capacity_master_{timestamp}.csv"'
        return response


class LineCapacityTemplateView(APIView):
    """
    GET /api/capacity/master/template/
    Downloads a CSV template with columns:
    MF, Lines, Part no., Description, Output/Hr, Line Efficiency.
    """
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def get(self, request):
        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(LineCapacityService.EXPORT_HEADERS)

        fg_headers = BOMFGHeader.objects.select_related('capacity_master').filter(is_active=True).order_by('line', 'fg_code')
        if fg_headers.exists():
            for fg in fg_headers:
                cap = getattr(fg, 'capacity_master', None)
                writer.writerow([
                    fg.mini_factory or 'MF-1',
                    fg.line or 'Line-1',
                    fg.fg_code,
                    fg.fg_description,
                    float(cap.max_output_per_hr) if cap else 100,
                    float(cap.efficiency) if (cap and cap.efficiency is not None) else '',
                ])
        else:
            writer.writerow(['Pumps_Division', 'Line-1', '7.06496.03.0', 'Vacuum Pump Panther 2.0L', 120, 80])
            writer.writerow(['Pumps_Division', 'Line-2', '7.09629.01.0', 'FAM B Tandem Vacuum Pump', 95, ''])

        response = StreamingHttpResponse(iter([output.getvalue()]), content_type='text/csv')
        response['Content-Disposition'] = 'attachment; filename="line_capacity_master_template.csv"'
        return response


def _build_config_payload(config_obj: LineCapacityConfig, week_code: str = '', month: str = '') -> dict:
    config_data = LineCapacityConfigSerializer(config_obj).data

    known_lines_set = {
        normalize_line_name(line_val)
        for line_val in BOMFGHeader.objects.filter(is_active=True).exclude(line='').values_list('line', flat=True)
        if normalize_line_name(line_val) and normalize_line_name(line_val) != 'Unassigned'
    }

    overrides_qs = LineSundayOverride.objects.select_related('week').all().order_by('week__week_code', 'line')
    if week_code:
        overrides_qs = overrides_qs.filter(week_id=week_code)
    elif month:
        overrides_qs = overrides_qs.filter(week__month=month)

    overrides_list = list(overrides_qs)
    for ov in overrides_list:
        if ov.line and ov.line != 'Unassigned':
            known_lines_set.add(ov.line)

    known_lines = sorted(known_lines_set)

    sunday_toggles = {line_name: False for line_name in known_lines} if week_code else {}
    sunday_toggles_by_week = {}
    for ov in overrides_list:
        sunday_toggles_by_week.setdefault(ov.week_id, {})[ov.line] = bool(ov.sunday_enabled)
        if week_code and ov.week_id == week_code:
            sunday_toggles[ov.line] = bool(ov.sunday_enabled)

    return {
        **config_data,
        'week_code': week_code or None,
        'month': month or None,
        'known_lines': known_lines,
        'sunday_toggles': sunday_toggles,
        'sunday_toggles_by_week': sunday_toggles_by_week,
        'sunday_overrides': LineSundayOverrideSerializer(overrides_list, many=True).data,
    }


def _apply_sunday_override(line_name: str, week_obj: WeekDefinition, enabled: bool, actor: str, reason: str):
    norm_line = normalize_line_name(line_name)
    if not norm_line:
        raise ValueError("Line name cannot be empty for Sunday toggle.")

    existing = LineSundayOverride.objects.filter(line=norm_line, week=week_obj).first()
    old_enabled = bool(existing.sunday_enabled) if existing else False

    override, _ = LineSundayOverride.objects.update_or_create(
        line=norm_line,
        week=week_obj,
        defaults={
            'sunday_enabled': bool(enabled),
            'updated_by': actor,
        },
    )

    if existing is None or old_enabled != bool(enabled):
        AuditLogService.log_capacity_change(
            reference_id='CAPACITY_CONFIG',
            target_code=f"{week_obj.week_code} | {norm_line}",
            field_changed=f"Sunday Running ({week_obj.week_code} | {norm_line})",
            old_value='ON' if old_enabled else 'OFF',
            new_value='ON' if enabled else 'OFF',
            changed_by=actor,
            reason=reason,
            description=f"Per-week Sunday running toggle for {norm_line} ({week_obj.week_code})",
            label=norm_line,
        )
    return override


class LineCapacityConfigView(APIView):
    """
    GET /api/capacity/config/?week_code=&month=
    PUT/PATCH /api/capacity/config/
    Reads and updates global shift/efficiency defaults and per-line, per-week Sunday toggles.
    """
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def get(self, request):
        config_obj = LineCapacityConfig.get_solo()
        week_code = (request.query_params.get('week_code') or '').strip()
        month = (request.query_params.get('month') or '').strip()
        return Response(_build_config_payload(config_obj, week_code=week_code, month=month), status=status.HTTP_200_OK)

    def put(self, request):
        return self._update(request)

    def patch(self, request):
        return self._update(request)

    def _update(self, request):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied

        config_obj = LineCapacityConfig.get_solo()
        actor = _actor_display(request)
        reason = (
            request.data.get('reason')
            or request.data.get('reason_for_change')
            or 'Updated line capacity configuration.'
        )

        # 1. Validate global scalar fields if supplied
        scalar_keys = ('default_efficiency', 'hours_per_shift', 'shifts_per_day')
        scalar_payload = {k: request.data[k] for k in scalar_keys if k in request.data}

        old_eff = config_obj.default_efficiency
        old_hours = config_obj.hours_per_shift
        old_shifts = config_obj.shifts_per_day

        serializer = None
        if scalar_payload:
            serializer = LineCapacityConfigSerializer(config_obj, data=scalar_payload, partial=True)
            serializer.is_valid(raise_exception=True)

        # 2. Prepare Sunday toggles/overrides updates before committing
        week_code = (request.data.get('week_code') or request.query_params.get('week_code') or '').strip()
        month = (request.data.get('month') or request.query_params.get('month') or '').strip()
        sunday_toggles = request.data.get('sunday_toggles')
        sunday_overrides = request.data.get('sunday_overrides')

        pending_overrides = []
        if sunday_toggles is not None:
            if not isinstance(sunday_toggles, dict):
                return Response(
                    {'error': 'sunday_toggles must be an object mapping line names to booleans.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if not week_code:
                return Response(
                    {'error': 'week_code is required when updating sunday_toggles.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            week_obj = WeekDefinition.objects.filter(week_code=week_code).first()
            if not week_obj:
                return Response(
                    {'error': f"Week '{week_code}' not found in WeekDefinition."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for line_name, enabled in sunday_toggles.items():
                pending_overrides.append((line_name, week_obj, bool(enabled)))

        if sunday_overrides is not None:
            if not isinstance(sunday_overrides, list):
                return Response(
                    {'error': 'sunday_overrides must be a list of {line, week_code, sunday_enabled} objects.'},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for item in sunday_overrides:
                if not isinstance(item, dict):
                    return Response(
                        {'error': 'Each item in sunday_overrides must be an object.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                item_line = item.get('line', '')
                item_week_code = (item.get('week_code') or week_code or '').strip()
                if not item_line or not item_week_code:
                    return Response(
                        {'error': 'Each sunday_overrides entry requires line and week_code.'},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                week_obj = WeekDefinition.objects.filter(week_code=item_week_code).first()
                if not week_obj:
                    return Response(
                        {'error': f"Week '{item_week_code}' not found in WeekDefinition."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                pending_overrides.append((item_line, week_obj, bool(item.get('sunday_enabled', False))))

        with transaction.atomic():
            if serializer is not None:
                config_obj = serializer.save(updated_by=actor)
                if old_eff != config_obj.default_efficiency:
                    AuditLogService.log_capacity_change(
                        reference_id='CAPACITY_CONFIG',
                        target_code='GLOBAL',
                        field_changed='Default Efficiency',
                        old_value=f"{float(old_eff)} ({round(float(old_eff) * 100, 2)}%)",
                        new_value=f"{float(config_obj.default_efficiency)} ({config_obj.default_efficiency_pct}%)",
                        changed_by=actor,
                        reason=reason,
                    )
                if old_hours != config_obj.hours_per_shift:
                    AuditLogService.log_capacity_change(
                        reference_id='CAPACITY_CONFIG',
                        target_code='GLOBAL',
                        field_changed='Hours Per Shift',
                        old_value=float(old_hours),
                        new_value=float(config_obj.hours_per_shift),
                        changed_by=actor,
                        reason=reason,
                    )
                if old_shifts != config_obj.shifts_per_day:
                    AuditLogService.log_capacity_change(
                        reference_id='CAPACITY_CONFIG',
                        target_code='GLOBAL',
                        field_changed='Shifts Per Day',
                        old_value=old_shifts,
                        new_value=config_obj.shifts_per_day,
                        changed_by=actor,
                        reason=reason,
                    )

            for line_name, week_obj, enabled in pending_overrides:
                try:
                    _apply_sunday_override(line_name, week_obj, enabled, actor, reason)
                except ValueError as exc:
                    return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(_build_config_payload(config_obj, week_code=week_code, month=month), status=status.HTTP_200_OK)


class LineSundayToggleView(APIView):
    """
    POST / PUT / PATCH /api/capacity/config/sunday-toggle/
    Toggles Sunday running for a single (line, week_code) pair.
    """
    permission_classes = [AllowAny] if settings.DEBUG else [IsAuthenticated]

    def post(self, request):
        return self._toggle(request)

    def put(self, request):
        return self._toggle(request)

    def patch(self, request):
        return self._toggle(request)

    def _toggle(self, request):
        denied = _enforce_production_write(request)
        if denied is not None:
            return denied

        line_name = (request.data.get('line') or '').strip()
        week_code = (request.data.get('week_code') or '').strip()
        if not line_name or not week_code:
            return Response(
                {'error': 'Both line and week_code are required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if 'sunday_enabled' not in request.data:
            return Response(
                {'error': 'sunday_enabled (boolean) is required.'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        week_obj = WeekDefinition.objects.filter(week_code=week_code).first()
        if not week_obj:
            return Response(
                {
                    'error': (
                        f"Week '{week_code}' has no calendar definition in WeekDefinition. "
                        "Define weeks for this month before toggling Sunday operation."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        actor = _actor_display(request)
        reason = (
            request.data.get('reason')
            or request.data.get('reason_for_change')
            or f"Toggled Sunday running for {line_name} in {week_code}."
        )

        try:
            with transaction.atomic():
                override = _apply_sunday_override(
                    line_name,
                    week_obj,
                    bool(request.data.get('sunday_enabled')),
                    actor,
                    reason,
                )
        except ValueError as exc:
            return Response({'error': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(LineSundayOverrideSerializer(override).data, status=status.HTTP_200_OK)

