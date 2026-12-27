from django.db.models import BooleanField, Prefetch, Value
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import normalize_factory_code
from five_s.models.audit import Audit, CapaTicket
from five_s.permissions import HasAnyFiveSRole, require_scope
from five_s.serializers.audit import AuditSerializer, CapaTicketSerializer
from five_s.services.audits import create_quick_ticket, submit_audit
from five_s.services.visibility import can_view_audit, visible_audits, visible_tickets


def _tickets_prefetch_for_user(user) -> Prefetch:
    ticket_qs = (
        visible_tickets(
            user,
            CapaTicket.objects.select_related('zone', 'sub_line', 'audit', 'before_photo', 'after_photo')
            .annotate(can_view_audit=Value(True, output_field=BooleanField()))
            .order_by('id'),
        )
    )
    return Prefetch('tickets', queryset=ticket_qs, to_attr='visible_tickets_list')


class AuditListCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = (
            Audit.objects.select_related('zone', 'sub_line', 'overview_photo', 'critical_gate_photo')
            .prefetch_related(
                'items',
                'items__before_photo',
                _tickets_prefetch_for_user(request.user),
            )
            .order_by('-submitted_at', '-id')
        )
        qs = visible_audits(request.user, qs)

        date_param = request.query_params.get('date')
        if date_param:
            qs = qs.filter(date=date_param)
        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)
        sub_line_param = request.query_params.get('sub_line')
        if sub_line_param:
            qs = qs.filter(sub_line__code=sub_line_param)
        shift_param = request.query_params.get('shift')
        if shift_param and shift_param != 'ALL':
            clean_shift = shift_param.strip().upper()
            if not request.user.has_shift_scope(clean_shift):
                from rest_framework.exceptions import PermissionDenied
                raise PermissionDenied(f'Shift {clean_shift} is outside your scope.')
            qs = qs.filter(shift=clean_shift)
        audit_type = request.query_params.get('audit_type')
        if audit_type:
            qs = qs.filter(audit_type=audit_type.upper())
        status_param = request.query_params.get('status')
        if status_param:
            qs = qs.filter(status=status_param.upper())

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        serializer = AuditSerializer(page, many=True, context={'request': request})
        return paginator.get_paginated_response(serializer.data)

    def post(self, request):
        audit, created = submit_audit(request.data, request.user)
        return Response(
            AuditSerializer(audit, context={'request': request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class AuditDetailView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request, pk: int):
        try:
            audit = (
                Audit.objects.select_related('zone', 'sub_line', 'overview_photo', 'critical_gate_photo')
                .prefetch_related(
                    'items',
                    'items__before_photo',
                    _tickets_prefetch_for_user(request.user),
                )
                .get(pk=pk)
            )
        except Audit.DoesNotExist:
            return Response({'detail': 'Audit not found.'}, status=status.HTTP_404_NOT_FOUND)

        if not can_view_audit(request.user, audit.id):
            raise PermissionDenied('You do not have permission to view this audit.')
        return Response(AuditSerializer(audit, context={'request': request}).data)


class QuickTicketCreateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request):
        ticket, created = create_quick_ticket(request.data, request.user)
        return Response(
            CapaTicketSerializer(ticket, context={'request': request}).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
