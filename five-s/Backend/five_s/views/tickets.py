from django.db.models import Case, Exists, IntegerField, OuterRef, Q, Value, When
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from five_s.constants import (
    ROLE_COORDINATOR,
    ROLE_MF_MANAGER,
    ROLE_PLANT_HEAD,
    ROLE_SHIFT_SUPERVISOR,
    ROLE_TEAM_LEADER,
    normalize_factory_code,
)
from five_s.models.audit import (
    CAPA_STATUS_CLOSED,
    CAPA_STATUS_ESCALATED,
    CAPA_STATUS_OPEN,
    CAPA_STATUS_PENDING_VERIFY,
    Audit,
    CapaTicket,
)
from five_s.permissions import HasAnyFiveSRole, require_scope
from five_s.serializers.audit import CapaTicketDetailSerializer, CapaTicketSerializer
from five_s.services.visibility import can_view_ticket, visible_audits, visible_tickets
from five_s.services.workflow import (
    approve_ticket,
    escalate_ticket,
    reject_ticket,
    submit_ticket_closure,
)


def _with_visible_audit_flag(qs, user):
    return qs.annotate(
        can_view_audit=Exists(
            visible_audits(user, Audit.objects.filter(pk=OuterRef('audit_id')))
        )
    )


class TicketListView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        qs = (
            CapaTicket.objects.select_related('zone', 'sub_line', 'audit', 'before_photo', 'after_photo')
            .annotate(
                status_rank=Case(
                    When(status=CAPA_STATUS_ESCALATED, then=Value(0)),
                    When(status=CAPA_STATUS_OPEN, then=Value(1)),
                    When(status=CAPA_STATUS_PENDING_VERIFY, then=Value(2)),
                    default=Value(3),
                    output_field=IntegerField(),
                )
            )
            .order_by('status_rank', '-created_at', '-id')
        )
        qs = _with_visible_audit_flag(visible_tickets(request.user, qs), request.user)

        zone_param = request.query_params.get('zone')
        if zone_param:
            norm = normalize_factory_code(zone_param)
            require_scope(request.user, norm)
            qs = qs.filter(zone__code=norm)

        shift_param = request.query_params.get('shift')
        if shift_param and shift_param != 'ALL':
            clean_shift = shift_param.strip().upper()
            if not request.user.has_shift_scope(clean_shift):
                raise PermissionDenied(f'Shift {clean_shift} is outside your scope.')
            qs = qs.filter(shift=clean_shift)

        status_param = request.query_params.get('status')
        if status_param and status_param != 'ALL':
            if status_param == 'OVERDUE':
                qs = qs.filter(
                    after_submitted_at__isnull=True,
                    target_closure_at__lt=timezone.now(),
                ).exclude(status=CAPA_STATUS_CLOSED)
            else:
                qs = qs.filter(status=status_param)

        date_param = request.query_params.get('date')
        if date_param:
            qs = qs.filter(date=date_param)

        sub_line_param = request.query_params.get('sub_line')
        if sub_line_param:
            qs = qs.filter(sub_line__code=sub_line_param)

        owner_param = request.query_params.get('assigned_owner')
        if owner_param:
            qs = qs.filter(assigned_owner_username=owner_param)

        paginator = PageNumberPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        return paginator.get_paginated_response(
            CapaTicketSerializer(page, many=True, context={'request': request}).data
        )


class TicketDetailView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request, pk: int):
        try:
            ticket = (
                CapaTicket.objects.select_related('zone', 'sub_line', 'audit', 'before_photo', 'after_photo')
                .prefetch_related('events', 'events__photo')
                .get(pk=pk)
            )
        except CapaTicket.DoesNotExist:
            return Response({'detail': 'Ticket not found.'}, status=404)

        if not can_view_ticket(request.user, ticket.id):
            raise PermissionDenied('You do not have permission to view this ticket.')
        return Response(CapaTicketDetailSerializer(ticket, context={'request': request}).data)


class TicketMyActionsView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def get(self, request):
        user = request.user
        qs = _with_visible_audit_flag(
            visible_tickets(
                user,
                CapaTicket.objects.select_related('zone', 'sub_line', 'audit', 'before_photo', 'after_photo'),
            ),
            user,
        )
        role = user.five_s_role
        if role == ROLE_TEAM_LEADER:
            qs = qs.filter(status=CAPA_STATUS_OPEN, assigned_owner_username=user.username)
        elif role == ROLE_SHIFT_SUPERVISOR:
            qs = qs.filter(
                Q(status=CAPA_STATUS_PENDING_VERIFY) | Q(status=CAPA_STATUS_OPEN),
                verifier_username=user.username,
            )
        elif role == ROLE_MF_MANAGER:
            qs = qs.filter(
                status=CAPA_STATUS_ESCALATED,
                after_submitted_at__isnull=True,
                mf_manager_username=user.username,
            )
        elif role in {ROLE_COORDINATOR, ROLE_PLANT_HEAD}:
            qs = qs.filter(status=CAPA_STATUS_ESCALATED)
        else:
            qs = qs.filter(initiator_username=user.username).exclude(status=CAPA_STATUS_CLOSED)

        qs = qs.order_by('-created_at', '-id')
        return Response(CapaTicketSerializer(qs, many=True, context={'request': request}).data)


class TicketSubmitClosureView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request, pk: int):
        ticket = submit_ticket_closure(
            pk,
            photo_id=request.data.get('after_photo_id'),
            closure_notes=request.data.get('closure_notes', ''),
            user=request.user,
        )
        return Response(CapaTicketDetailSerializer(ticket, context={'request': request}).data)


class TicketApproveView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request, pk: int):
        ticket = approve_ticket(
            pk,
            note=request.data.get('note', ''),
            user=request.user,
        )
        return Response(CapaTicketDetailSerializer(ticket, context={'request': request}).data)


class TicketRejectView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request, pk: int):
        ticket = reject_ticket(
            pk,
            reason=request.data.get('reason', ''),
            user=request.user,
        )
        return Response(CapaTicketDetailSerializer(ticket, context={'request': request}).data)


class TicketEscalateView(APIView):
    permission_classes = [HasAnyFiveSRole]

    def post(self, request, pk: int):
        ticket = escalate_ticket(
            pk,
            reason=request.data.get('reason', ''),
            user=request.user,
        )
        return Response(CapaTicketDetailSerializer(ticket, context={'request': request}).data)
