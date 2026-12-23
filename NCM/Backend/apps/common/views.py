from dataclasses import asdict
from drf_spectacular.utils import OpenApiExample, OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import status, viewsets
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.context import get_ncm_context
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.common.permissions import (
    HasNcmRole,
    IsCockpitAdminOrSuperadmin,
    IsCoordinatorOrCockpitAdmin,
    scope_queryset_to_plant,
)
from apps.common.serializers import (
    AuditLogSerializer,
    NcmRoleAssignmentSerializer,
    SetOrChangePinSerializer,
    VerifyPinSerializer,
)
from apps.common.services import (
    check_health,
    create_role_assignment,
    delete_role_assignment,
    get_client_ip,
    set_or_change_signoff_pin,
    update_role_assignment,
    verify_signoff_pin,
)
from apps.common.throttles import PinVerifyThrottle


class HealthCheckView(APIView):
    """Public health check verifying PostgreSQL and MinIO connectivity."""

    authentication_classes = []
    permission_classes = [AllowAny]

    @extend_schema(
        summary="Health check",
        description="Checks PostgreSQL and MinIO bucket connectivity.",
        responses={
            200: OpenApiResponse(
                description="Database and MinIO storage healthy",
                examples=[
                    OpenApiExample(
                        "Healthy",
                        value={"status": "ok", "module": "ncm", "db": "ok", "storage": "ok"},
                    )
                ],
            ),
            503: OpenApiResponse(description="Database or MinIO storage unavailable"),
        },
    )
    def get(self, request):
        payload = check_health()
        http_status = (
            status.HTTP_200_OK
            if payload["status"] == "ok"
            else status.HTTP_503_SERVICE_UNAVAILABLE
        )
        return Response(payload, status=http_status)


class NcmMeView(APIView):
    """Returns the resolved NCM context for the authenticated Cockpit user."""

    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Resolve current NCM user context",
        responses={
            200: OpenApiResponse(
                description="Resolved NCM context",
                examples=[
                    OpenApiExample(
                        "QA Context",
                        value={
                            "user_id": 11,
                            "username": "qa.sarah",
                            "ncm_role": "qa",
                            "plant_id": "plant-1",
                            "badge_id": "QA-8821",
                            "department": "Quality Control & Audit",
                            "email": "qa.sarah@kspg.local",
                            "role_category": "coordinator",
                            "is_superadmin": False,
                            "has_role_override": False,
                        },
                    )
                ],
            ),
            401: OpenApiResponse(description="Missing or invalid Cockpit JWT"),
            403: OpenApiResponse(description="No active NCM role assignment"),
        },
    )
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(asdict(ctx), status=status.HTTP_200_OK)


@extend_schema_view(
    list=extend_schema(summary="List NCM role assignments", responses={200: NcmRoleAssignmentSerializer(many=True), 401: OpenApiResponse(description="Unauthorized"), 403: OpenApiResponse(description="Admin/superadmin required")}),
    retrieve=extend_schema(summary="Get NCM role assignment", responses={200: NcmRoleAssignmentSerializer, 403: OpenApiResponse(description="Forbidden"), 404: OpenApiResponse(description="Not found")}),
    create=extend_schema(summary="Assign NCM role to Cockpit user", responses={201: NcmRoleAssignmentSerializer, 400: OpenApiResponse(description="Duplicate or invalid"), 403: OpenApiResponse(description="Forbidden")}),
    partial_update=extend_schema(summary="Update NCM role assignment", responses={200: NcmRoleAssignmentSerializer, 403: OpenApiResponse(description="Forbidden")}),
    destroy=extend_schema(summary="Delete NCM role assignment", responses={204: OpenApiResponse(description="Deleted"), 403: OpenApiResponse(description="Forbidden")}),
)
class NcmRoleAssignmentViewSet(viewsets.ModelViewSet):
    """CRUD for NCM role assignments, restricted to Cockpit admin/superadmin."""

    queryset = NcmRoleAssignment.objects.all()
    serializer_class = NcmRoleAssignmentSerializer
    permission_classes = [IsAuthenticated, IsCockpitAdminOrSuperadmin]

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user
        if not getattr(user, "is_superadmin", False):
            plant_id = getattr(user, "plant_id", "")
            if plant_id:
                qs = qs.filter(plant_id=plant_id)
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_role_assignment(
            data=serializer.validated_data,
            actor_id=int(request.user.user_id),
            actor_username=request.user.username,
            actor_plant_id=request.user.plant_id,
            is_superadmin=request.user.is_superadmin,
            ip=get_client_ip(request),
        )
        out = self.get_serializer(instance)
        return Response(out.data, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        instance = update_role_assignment(
            assignment_id=serializer.instance.pk,
            data=serializer.validated_data,
            actor_id=int(self.request.user.user_id),
            actor_username=self.request.user.username,
            actor_plant_id=self.request.user.plant_id,
            is_superadmin=self.request.user.is_superadmin,
            ip=get_client_ip(self.request),
        )
        serializer.instance = instance

    def perform_destroy(self, instance):
        delete_role_assignment(
            assignment_id=instance.pk,
            actor_id=int(self.request.user.user_id),
            actor_username=self.request.user.username,
            actor_plant_id=self.request.user.plant_id,
            is_superadmin=self.request.user.is_superadmin,
            ip=get_client_ip(self.request),
        )


class SignoffPinView(APIView):
    """Set or change the authenticated QA user's digital sign-off PIN."""

    permission_classes = [IsAuthenticated, HasNcmRole(NcmRole.QA)]
    throttle_classes = [PinVerifyThrottle]

    @extend_schema(
        summary="Set initial digital sign-off PIN",
        request=SetOrChangePinSerializer,
        responses={
            201: OpenApiResponse(description="PIN configured"),
            400: OpenApiResponse(description="Invalid PIN or missing current_pin"),
            401: OpenApiResponse(description="Unauthorized"),
            423: OpenApiResponse(description="PIN locked for 15 minutes"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    def post(self, request):
        return self._handle(request)

    @extend_schema(
        summary="Change existing digital sign-off PIN",
        request=SetOrChangePinSerializer,
        responses={
            200: OpenApiResponse(description="PIN updated"),
            400: OpenApiResponse(description="Invalid current_pin"),
            423: OpenApiResponse(description="PIN locked for 15 minutes"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    def put(self, request):
        return self._handle(request)

    def _handle(self, request):
        serializer = SetOrChangePinSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        pin_obj, created = set_or_change_signoff_pin(
            user_id=int(request.user.user_id),
            username=request.user.username,
            new_pin=serializer.validated_data["new_pin"],
            current_pin=serializer.validated_data.get("current_pin") or None,
            ip=get_client_ip(request),
        )
        return Response(
            {
                "configured": True,
                "created": created,
                "updated_at": pin_obj.updated_at.isoformat(),
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


class SignoffPinVerifyView(APIView):
    """Verify the authenticated QA user's digital sign-off PIN (enforces 5-attempt lockout)."""

    permission_classes = [IsAuthenticated, HasNcmRole(NcmRole.QA)]
    throttle_classes = [PinVerifyThrottle]

    @extend_schema(
        summary="Verify digital sign-off PIN",
        request=VerifyPinSerializer,
        responses={
            200: OpenApiResponse(description="PIN verified", examples=[OpenApiExample("OK", value={"verified": True})]),
            400: OpenApiResponse(description="Invalid or unconfigured PIN"),
            423: OpenApiResponse(description="PIN locked for 15 minutes"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    def post(self, request):
        serializer = VerifyPinSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        verify_signoff_pin(
            user_id=int(request.user.user_id),
            username=request.user.username,
            raw_pin=serializer.validated_data["pin"],
            ip=get_client_ip(request),
        )
        return Response({"verified": True}, status=status.HTTP_200_OK)


@extend_schema_view(
    list=extend_schema(summary="List immutable audit log entries", responses={200: AuditLogSerializer(many=True), 403: OpenApiResponse(description="Coordinator or Admin required")}),
    retrieve=extend_schema(summary="Retrieve audit log entry", responses={200: AuditLogSerializer, 403: OpenApiResponse(description="Forbidden")}),
)
class AuditLogViewSet(viewsets.ReadOnlyModelViewSet):
    """Read-only endpoint for inspecting append-only audit logs."""

    queryset = AuditLog.objects.all()
    serializer_class = AuditLogSerializer
    permission_classes = [IsAuthenticated, IsCoordinatorOrCockpitAdmin]


class NcmCftDirectoryView(APIView):
    """List active CFT Members in caller's plant for CFT assignment by NCM Coordinator."""

    permission_classes = [IsAuthenticated, HasNcmRole(NcmRole.NCM_COORDINATOR)]

    @extend_schema(
        summary="List assignable CFT members",
        responses={200: NcmRoleAssignmentSerializer(many=True), 403: OpenApiResponse(description="NCM Coordinator required")},
    )
    def get(self, request):
        qs = scope_queryset_to_plant(
            NcmRoleAssignment.objects.filter(
                active=True,
                ncm_role=NcmRole.CFT_MEMBER,
            ),
            request,
        ).order_by("username")
        serializer = NcmRoleAssignmentSerializer(qs, many=True)
        return Response({"results": serializer.data}, status=status.HTTP_200_OK)
