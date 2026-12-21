from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.alerts.serializers import NcmNotificationSerializer
from apps.alerts.services import (
    escalate_stagnant_item,
    get_dashboard_stats,
    list_change_events,
    list_notifications,
    mark_all_notifications_read,
    mark_notification_read,
)
from apps.common.context import get_ncm_context
from apps.common.models import NcmRole
from apps.common.permissions import HasNcmRole, PlantScoped
from apps.common.services import get_client_ip
from apps.ncr.models import NcmItem
from apps.ncr.serializers import NcmItemSerializer
from apps.ncr.views import NcmItemViewSet


class NotificationListView(APIView):
    """Cursor-based, role-filtered notification feed with per-user read state."""

    permission_classes = [IsAuthenticated, PlantScoped]

    @extend_schema(
        summary="Poll role-filtered notifications (cursor-based)",
        parameters=[
            OpenApiParameter("since", str, description="Cursor from previous next_cursor"),
            OpenApiParameter("unread", bool, description="Filter to unread notifications only"),
            OpenApiParameter("limit", int, description="Page size (max 200)"),
        ],
        responses={200: NcmNotificationSerializer(many=True), 400: OpenApiResponse(description="Invalid cursor")},
    )
    def get(self, request):
        ctx = get_ncm_context(request)
        since = request.query_params.get("since")
        unread_param = (request.query_params.get("unread") or "").strip().lower()
        unread_only = unread_param in ("true", "1", "yes")
        try:
            limit = int(request.query_params.get("limit", 50))
        except ValueError:
            limit = 50

        data = list_notifications(
            ctx=ctx,
            since=since,
            unread_only=unread_only,
            limit=limit,
        )
        return Response(
            {
                "results": NcmNotificationSerializer(data["results"], many=True).data,
                "next_cursor": data["next_cursor"],
                "has_more": data["has_more"],
            },
            status=status.HTTP_200_OK,
        )


class NotificationMarkReadView(APIView):
    permission_classes = [IsAuthenticated, PlantScoped]

    @extend_schema(
        summary="Mark a notification read for current user",
        request=None,
        responses={200: OpenApiResponse(description="Marked read"), 404: OpenApiResponse(description="Not found")},
    )
    def post(self, request, pk: int):
        ctx = get_ncm_context(request)
        receipt = mark_notification_read(notification_id=pk, ctx=ctx)
        return Response(
            {
                "id": receipt.notification_id,
                "is_read": True,
                "read_at": receipt.read_at.isoformat(),
            },
            status=status.HTTP_200_OK,
        )


class NotificationMarkAllReadView(APIView):
    permission_classes = [IsAuthenticated, PlantScoped]

    @extend_schema(
        summary="Mark all visible notifications read for current user",
        request=None,
        responses={200: OpenApiResponse(description="Marked all read")},
    )
    def post(self, request):
        ctx = get_ncm_context(request)
        marked_count = mark_all_notifications_read(ctx=ctx)
        return Response({"marked_count": marked_count}, status=status.HTTP_200_OK)


class DashboardStatsView(APIView):
    """Aggregated ageing buckets, status counts, SLA breach counts, and value at risk."""

    permission_classes = [IsAuthenticated, PlantScoped]

    @extend_schema(
        summary="Dashboard ageing stats, status counts, SLA breach counts, and value at risk",
        responses={200: OpenApiResponse(description="Dashboard statistics")},
    )
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(get_dashboard_stats(ctx=ctx), status=status.HTTP_200_OK)


class ChangeEventsFeedView(APIView):
    """Lightweight polling change feed for Waitress-compatible live refresh."""

    permission_classes = [IsAuthenticated, PlantScoped]

    @extend_schema(
        summary="Lightweight polling change feed for near-realtime UI updates",
        parameters=[
            OpenApiParameter("since", str, description="Composite cursor <updated_at>|<id>"),
            OpenApiParameter("limit", int, description="Max events (default 100, max 500)"),
        ],
        responses={200: OpenApiResponse(description="Changed NCR items since cursor"), 400: OpenApiResponse(description="Invalid cursor")},
    )
    def get(self, request):
        ctx = get_ncm_context(request)
        since = request.query_params.get("since")
        try:
            limit = int(request.query_params.get("limit", 100))
        except ValueError:
            limit = 100
        return Response(
            list_change_events(ctx=ctx, since=since, limit=limit),
            status=status.HTTP_200_OK,
        )


class EscalateStagnantItemView(APIView):
    """Manual stagnation escalation endpoint (qa_lead / plant_manager)."""

    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.QA_LEAD, NcmRole.PLANT_MANAGER),
    ]

    @extend_schema(
        summary="Escalate a stagnant NCR item (qa_lead / plant_manager)",
        request=None,
        responses={200: NcmItemSerializer, 403: OpenApiResponse(description="Forbidden"), 404: OpenApiResponse(description="Not found")},
    )
    def post(self, request, pk: str):
        ctx = get_ncm_context(request)
        qs = NcmItem.objects.filter(active=True)
        if not ctx.is_superadmin and ctx.plant_id:
            qs = qs.filter(plant_id=ctx.plant_id)
        item = (
            qs.filter(pk=int(pk)).first()
            if pk.isdigit()
            else qs.filter(ncr_number__iexact=pk).first()
        )
        if item is None:
            return Response({"detail": "NCR item not found."}, status=status.HTTP_404_NOT_FOUND)

        updated, _ = escalate_stagnant_item(
            item_pk=item.pk,
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            actor_role=ctx.ncm_role,
            actor_department=ctx.department,
            actor_plant_id=ctx.plant_id,
            is_superadmin=ctx.is_superadmin,
            ip=get_client_ip(request),
        )
        refreshed = NcmItemViewSet.queryset.get(pk=updated.pk)
        return Response(NcmItemSerializer(refreshed).data, status=status.HTTP_200_OK)
