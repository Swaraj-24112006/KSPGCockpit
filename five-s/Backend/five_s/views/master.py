from rest_framework import status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import SCOPE_ALL, normalize_factory_code
from five_s.models.master import ChecklistQuestion, ShiftAssignment, SubLine, Zone
from five_s.permissions import (
    HasAnyFiveSRole,
    IsCoordinator,
    IsCoordinatorOrReadOnlyFiveS,
    require_scope,
)
from five_s.serializers.master import (
    ChecklistQuestionSerializer,
    ShiftAssignmentSerializer,
    SubLineSerializer,
    ZoneSerializer,
)
from five_s.services.cockpit_sync import (
    CockpitSyncValidationError,
    compute_assignment_coverage,
    sync_user_assignments,
)
from five_s.services.people import PeopleResolutionError, resolve_people


def _scope_zone_queryset(qs, user, zone_field: str = 'code'):
    if SCOPE_ALL in user.five_s_mfs:
        return qs
    return qs.filter(**{f'{zone_field}__in': list(user.five_s_mfs)})


def _get_effective_checklist_for_zone(zone: Zone | None, *, include_inactive: bool = False):
    globals_qs = ChecklistQuestion.objects.filter(zone__isnull=True).prefetch_related('options')
    if not include_inactive:
        globals_qs = globals_qs.filter(active=True)

    if zone is None:
        return list(globals_qs.order_by('order', 'code'))

    overrides_qs = ChecklistQuestion.objects.filter(zone=zone).prefetch_related('options')
    if not include_inactive:
        overrides_qs = overrides_qs.filter(active=True)

    override_by_code = {q.code: q for q in overrides_qs}
    merged = []
    seen_codes = set()
    for q in globals_qs.order_by('order', 'code'):
        merged.append(override_by_code.get(q.code, q))
        seen_codes.add(q.code)
    for code, q in override_by_code.items():
        if code not in seen_codes:
            merged.append(q)
    merged.sort(key=lambda item: (item.order, item.code))
    return merged


class ZoneListCreateView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get(self, request):
        qs = Zone.objects.prefetch_related('sub_lines').order_by('id')
        if request.query_params.get('include_inactive') != '1':
            qs = qs.filter(active=True)
        qs = _scope_zone_queryset(qs, request.user, 'code')
        return Response(ZoneSerializer(qs, many=True).data)

    def post(self, request):
        serializer = ZoneSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ZoneDetailView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get_object(self, code: str) -> Zone:
        norm = normalize_factory_code(code)
        return Zone.objects.prefetch_related('sub_lines').get(code=norm)

    def get(self, request, code: str):
        try:
            zone = self.get_object(code)
        except Zone.DoesNotExist:
            return Response({'detail': 'Zone not found.'}, status=status.HTTP_404_NOT_FOUND)
        require_scope(request.user, zone.code)
        return Response(ZoneSerializer(zone).data)

    def patch(self, request, code: str):
        try:
            zone = self.get_object(code)
        except Zone.DoesNotExist:
            return Response({'detail': 'Zone not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ZoneSerializer(zone, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class SubLineListCreateView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get(self, request):
        qs = SubLine.objects.select_related('zone').order_by('zone_id', 'id')
        if request.query_params.get('include_inactive') != '1':
            qs = qs.filter(active=True)
        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        else:
            qs = _scope_zone_queryset(qs, request.user, 'zone__code')
        return Response(SubLineSerializer(qs, many=True).data)

    def post(self, request):
        serializer = SubLineSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class SubLineDetailView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def patch(self, request, pk: int):
        try:
            sub_line = SubLine.objects.select_related('zone').get(pk=pk)
        except SubLine.DoesNotExist:
            return Response({'detail': 'Sub-line not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = SubLineSerializer(sub_line, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class ShiftAssignmentListCreateView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get(self, request):
        qs = ShiftAssignment.objects.select_related('zone', 'sub_line').order_by('zone_id', 'shift', 'role')
        if request.query_params.get('include_inactive') != '1':
            qs = qs.filter(active=True)
        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        elif SCOPE_ALL not in request.user.five_s_mfs:
            qs = qs.filter(zone__code__in=list(request.user.five_s_mfs))
        return Response(ShiftAssignmentSerializer(qs, many=True).data)

    def post(self, request):
        serializer = ShiftAssignmentSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ShiftAssignmentDetailView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def patch(self, request, pk: int):
        try:
            assignment = ShiftAssignment.objects.get(pk=pk)
        except ShiftAssignment.DoesNotExist:
            return Response({'detail': 'Assignment not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ShiftAssignmentSerializer(
            assignment,
            data=request.data,
            partial=True,
            context={'request': request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class AssignmentCoverageView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        return Response(compute_assignment_coverage(request.user))


class SyncUserFromCockpitView(APIView):
    permission_classes = [IsCoordinator]

    def post(self, request):
        try:
            stats = sync_user_assignments(request.data or {})
        except CockpitSyncValidationError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        return Response(stats, status=status.HTTP_200_OK)


class ChecklistListCreateView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def get(self, request):
        include_inactive = request.query_params.get('include_inactive') == '1'
        zone_param = request.query_params.get('zone')
        zone = None
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            try:
                zone = Zone.objects.get(code=norm)
            except Zone.DoesNotExist:
                return Response({'detail': 'Zone not found.'}, status=status.HTTP_404_NOT_FOUND)
        questions = _get_effective_checklist_for_zone(zone, include_inactive=include_inactive)
        return Response(ChecklistQuestionSerializer(questions, many=True).data)

    def post(self, request):
        serializer = ChecklistQuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class ChecklistDetailView(APIView):
    permission_classes = [IsCoordinatorOrReadOnlyFiveS]

    def patch(self, request, pk: int):
        try:
            question = ChecklistQuestion.objects.prefetch_related('options').get(pk=pk)
        except ChecklistQuestion.DoesNotExist:
            return Response({'detail': 'Checklist question not found.'}, status=status.HTTP_404_NOT_FOUND)
        serializer = ChecklistQuestionSerializer(question, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


@api_view(['GET'])
@permission_classes([HasAnyFiveSRole])
def resolve_people_view(request):
    zone_param = request.query_params.get('zone', '')
    shift = request.query_params.get('shift', '')
    sub_line_param = request.query_params.get('sub_line', '')

    norm = normalize_factory_code(zone_param)
    if not norm:
        return Response({'detail': 'zone query parameter is required.'}, status=status.HTTP_400_BAD_REQUEST)
    require_scope(request.user, norm, shift or None)

    try:
        zone = Zone.objects.get(code=norm, active=True)
    except Zone.DoesNotExist:
        return Response({'detail': f'Unknown zone "{zone_param}".'}, status=status.HTTP_404_NOT_FOUND)

    sub_line = None
    if sub_line_param:
        sub_line = SubLine.objects.filter(zone=zone, code=sub_line_param, active=True).first()
        if sub_line is None:
            return Response({'detail': f'Unknown sub-line "{sub_line_param}".'}, status=status.HTTP_404_NOT_FOUND)

    try:
        resolved = resolve_people(zone=zone, sub_line=sub_line, shift=shift)
    except PeopleResolutionError as exc:
        return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

    return Response(resolved.as_dict())
