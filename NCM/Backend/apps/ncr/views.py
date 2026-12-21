from datetime import datetime, time
from django.http import Http404
from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from drf_spectacular.utils import OpenApiExample, OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import filters, mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.context import get_ncm_context
from apps.common.models import NcmRole
from apps.common.permissions import (
    HasNcmRole,
    IsQaLead,
    PlantScoped,
    PlantScopedMixin,
)
from apps.common.services import get_client_ip
from apps.common.throttles import GateScanThrottle, SignoffThrottle
from apps.ncr.models import GateEvent, NcmItem
from apps.ncr.serializers import (
    BulkDispositionSerializer,
    BulkExitSerializer,
    BulkInspectionSerializer,
    BulkSignoffSerializer,
    CreateCftMessageSerializer,
    ExitScanSerializer,
    GateEventSerializer,
    InwardScanSerializer,
    NcmItemSerializer,
    RecordInspectionSerializer,
    SaveDispositionSerializer,
    SignoffSerializer,
)
from apps.ncr.services import (
    add_cft_message,
    bulk_disposition_items,
    bulk_exit_items,
    bulk_inspection_items,
    bulk_signoff_items,
    inward_scan_register,
    process_exit_scan,
    record_inspection,
    save_final_disposition,
    signoff_ncm_item,
    soft_delete_ncm_item,
    verify_signoff_integrity,
)


def _parse_date_bound(value: str, *, is_end: bool):
    dt = parse_datetime(value)
    if dt is not None:
        return timezone.make_aware(dt) if timezone.is_naive(dt) else dt
    d = parse_date(value)
    if d is not None:
        bound_time = time.max if is_end else time.min
        return timezone.make_aware(datetime.combine(d, bound_time))
    return None


@extend_schema_view(
    list=extend_schema(summary="List NCR items (plant-scoped, filtered)", responses={200: NcmItemSerializer(many=True), 401: OpenApiResponse(description="Unauthorized"), 403: OpenApiResponse(description="No active NCM role")}),
    retrieve=extend_schema(summary="Retrieve NCR item by id or NCR number", responses={200: NcmItemSerializer, 404: OpenApiResponse(description="Not found")}),
    destroy=extend_schema(summary="Soft-delete NCR item", responses={204: OpenApiResponse(description="Soft-deleted"), 403: OpenApiResponse(description="Forbidden"), 404: OpenApiResponse(description="Not found")}),
)
class NcmItemViewSet(
    PlantScopedMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """NCR Item list/detail, inward scan registration, workflow transitions, and soft-delete."""

    queryset = (
        NcmItem.objects.select_related(
            "inspection",
            "final_disposition",
            "quality_sign_off",
            "exit_record",
        )
        .prefetch_related("cft_messages")
        .all()
    )
    serializer_class = NcmItemSerializer
    permission_classes = [IsAuthenticated, PlantScoped]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = (
        "ncr_number",
        "serial_number",
        "part_number",
        "part_name",
        "lot_batch",
        "defect_description",
        "quarantine_location",
    )
    ordering_fields = (
        "quarantine_timestamp",
        "severity",
        "status",
        "unit_value_usd",
        "created_at",
        "ncr_number",
    )
    ordering = ("-quarantine_timestamp", "-id")

    def get_throttles(self):
        if self.action in ("signoff", "bulk_signoff"):
            return [SignoffThrottle()]
        if self.action == "bulk_exit":
            return [GateScanThrottle()]
        return super().get_throttles()

    def get_permissions(self):
        if self.action in ("inspection", "bulk_inspection"):
            perms = [
                IsAuthenticated,
                PlantScoped,
                HasNcmRole(NcmRole.QA_LEAD, NcmRole.MFG_ENGINEER),
            ]
        elif self.action == "cft_messages":
            perms = [
                IsAuthenticated,
                PlantScoped,
                HasNcmRole(*NcmRole.values),
            ]
        elif self.action in ("disposition", "bulk_disposition"):
            perms = [
                IsAuthenticated,
                PlantScoped,
                HasNcmRole(
                    NcmRole.QA_LEAD,
                    NcmRole.MFG_ENGINEER,
                    NcmRole.PLANT_MANAGER,
                ),
            ]
        elif self.action in ("signoff", "bulk_signoff"):
            perms = [
                IsAuthenticated,
                PlantScoped,
                IsQaLead,
            ]
        elif self.action == "bulk_exit":
            perms = [
                IsAuthenticated,
                PlantScoped,
                HasNcmRole(
                    NcmRole.LINE_OPERATOR,
                    NcmRole.QA_LEAD,
                    NcmRole.PLANT_MANAGER,
                ),
            ]
        elif self.action == "signoff_verify":
            perms = [
                IsAuthenticated,
                PlantScoped,
                HasNcmRole(*NcmRole.values),
            ]
        else:
            perms = self.permission_classes
        return [p() for p in perms]

    def get_object(self):
        lookup = self.kwargs.get(self.lookup_url_kwarg or self.lookup_field)
        qs = self.filter_queryset(self.get_queryset())
        if lookup is not None and not str(lookup).isdigit():
            obj = qs.filter(ncr_number=str(lookup)).first()
            if obj is None:
                raise Http404("NCR item not found.")
            self.check_object_permissions(self.request, obj)
            return obj
        return super().get_object()

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        active_param = params.get("active", "true").strip().lower()
        if active_param in ("true", "1", "yes"):
            qs = qs.filter(active=True)
        elif active_param in ("false", "0", "no"):
            qs = qs.filter(active=False)

        status_param = params.get("status")
        if status_param:
            statuses = [s.strip() for s in status_param.split(",") if s.strip()]
            if len(statuses) == 1:
                qs = qs.filter(status=statuses[0])
            elif statuses:
                qs = qs.filter(status__in=statuses)

        severity = params.get("severity")
        if severity:
            qs = qs.filter(severity=severity)

        line_id = params.get("line_id") or params.get("line")
        if line_id:
            qs = qs.filter(line_id=line_id)

        category = params.get("product_category") or params.get("category")
        if category:
            qs = qs.filter(product_category=category)

        defect_category = params.get("defect_category")
        if defect_category:
            qs = qs.filter(defect_category=defect_category)

        urgent = params.get("urgent_escalated")
        if urgent is not None:
            if urgent.strip().lower() in ("true", "1", "yes"):
                qs = qs.filter(urgent_escalated=True)
            elif urgent.strip().lower() in ("false", "0", "no"):
                qs = qs.filter(urgent_escalated=False)

        date_from = params.get("date_from") or params.get("created_after")
        if date_from:
            dt_from = _parse_date_bound(date_from, is_end=False)
            if dt_from is not None:
                qs = qs.filter(quarantine_timestamp__gte=dt_from)

        date_to = params.get("date_to") or params.get("created_before")
        if date_to:
            dt_to = _parse_date_bound(date_to, is_end=True)
            if dt_to is not None:
                qs = qs.filter(quarantine_timestamp__lte=dt_to)

        return qs

    @extend_schema(
        summary="Log inward quarantine scan",
        request=InwardScanSerializer,
        responses={
            201: NcmItemSerializer,
            400: OpenApiResponse(description="Invalid QR or missing fields"),
            403: OpenApiResponse(description="No active NCM role / cross-plant"),
            409: OpenApiResponse(description="Serial already has an open NCR"),
        },
        examples=[
            OpenApiExample(
                "QR Inward Scan",
                value={
                    "qr_code": "VORTEX:SN-88219:PA-8840-E:LOT-04B:PLANT1:MF04",
                    "defect_category": "Electrical & Insulation Fail",
                    "defect_description": "HiPot insulation breakdown",
                    "severity": "Critical",
                },
                request_only=True,
            )
        ],
    )
    @action(detail=False, methods=["post"], url_path="inward-scan")
    def inward_scan(self, request):
        serializer = InwardScanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        item = inward_scan_register(
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        return Response(NcmItemSerializer(item).data, status=status.HTTP_201_CREATED)

    @extend_schema(
        summary="Record QC inspection (inward_logged -> inspection_active)",
        request=RecordInspectionSerializer,
        responses={
            200: NcmItemSerializer,
            403: OpenApiResponse(description="Requires qa_lead or mfg_engineer"),
            409: OpenApiResponse(description="Invalid state transition or stale version"),
        },
    )
    @action(detail=True, methods=["post"], url_path="inspection")
    def inspection(self, request, pk=None):
        item = self.get_object()
        serializer = RecordInspectionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        updated = record_inspection(
            item_pk=item.pk,
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        refreshed = self.get_queryset().get(pk=updated.pk)
        return Response(NcmItemSerializer(refreshed).data, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Add CFT discussion message (inspection_active -> cft_in_review)",
        request=CreateCftMessageSerializer,
        responses={
            201: NcmItemSerializer,
            403: OpenApiResponse(description="Forbidden"),
            409: OpenApiResponse(description="Invalid state transition or stale version"),
        },
    )
    @action(detail=True, methods=["post"], url_path="cft-messages")
    def cft_messages(self, request, pk=None):
        item = self.get_object()
        serializer = CreateCftMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        updated, _msg = add_cft_message(
            item_pk=item.pk,
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        refreshed = self.get_queryset().get(pk=updated.pk)
        return Response(NcmItemSerializer(refreshed).data, status=status.HTTP_201_CREATED)

    @extend_schema(
        summary="Save final disposition (cft_in_review -> pending_qa_signoff)",
        request=SaveDispositionSerializer,
        responses={
            200: NcmItemSerializer,
            403: OpenApiResponse(description="Requires qa_lead, mfg_engineer, or plant_manager; or immutable after signoff"),
            409: OpenApiResponse(description="Invalid state transition or stale version"),
        },
    )
    @action(detail=True, methods=["put"], url_path="disposition")
    def disposition(self, request, pk=None):
        item = self.get_object()
        serializer = SaveDispositionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        updated = save_final_disposition(
            item_pk=item.pk,
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        refreshed = self.get_queryset().get(pk=updated.pk)
        return Response(NcmItemSerializer(refreshed).data, status=status.HTTP_200_OK)

    @extend_schema(
        summary="QA Lead digital sign-off (pending_qa_signoff -> qa_approved)",
        request=SignoffSerializer,
        responses={
            200: NcmItemSerializer,
            400: OpenApiResponse(description="Invalid or missing PNG signature"),
            403: OpenApiResponse(description="Requires qa_lead and valid PIN"),
            409: OpenApiResponse(description="Invalid state or stale version"),
            423: OpenApiResponse(description="PIN locked for 15 minutes"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    @action(detail=True, methods=["post"], url_path="signoff")
    def signoff(self, request, pk=None):
        item = self.get_object()
        serializer = SignoffSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        updated = signoff_ncm_item(
            item_pk=item.pk,
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        refreshed = self.get_queryset().get(pk=updated.pk)
        return Response(NcmItemSerializer(refreshed).data, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Verify QA sign-off SHA-256 certificate integrity",
        responses={
            200: OpenApiResponse(description="Integrity verification result"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    @action(detail=True, methods=["get"], url_path="signoff/verify")
    def signoff_verify(self, request, pk=None):
        item = self.get_object()
        ctx = get_ncm_context(request)
        report = verify_signoff_integrity(
            item_pk=item.pk,
            ctx=ctx,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Bulk record QC inspection (max 100 items)",
        request=BulkInspectionSerializer,
        responses={200: OpenApiResponse(description="Per-item batch results"), 400: OpenApiResponse(description=">100 ids or invalid payload"), 403: OpenApiResponse(description="Forbidden")},
    )
    @action(detail=False, methods=["post"], url_path="bulk/inspection")
    def bulk_inspection(self, request):
        serializer = BulkInspectionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        report = bulk_inspection_items(
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Bulk save final disposition (max 100 items)",
        request=BulkDispositionSerializer,
        responses={200: OpenApiResponse(description="Per-item batch results"), 400: OpenApiResponse(description=">100 ids or invalid payload"), 403: OpenApiResponse(description="Forbidden")},
    )
    @action(detail=False, methods=["post"], url_path="bulk/disposition")
    def bulk_disposition(self, request):
        serializer = BulkDispositionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        report = bulk_disposition_items(
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Bulk QA Lead sign-off (max 100 items, individual SHA-256 cert per item)",
        request=BulkSignoffSerializer,
        responses={
            200: OpenApiResponse(description="Per-item batch results"),
            400: OpenApiResponse(description=">100 ids or invalid PNG signature"),
            403: OpenApiResponse(description="Requires qa_lead and valid PIN"),
            423: OpenApiResponse(description="PIN locked"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    @action(detail=False, methods=["post"], url_path="bulk/signoff")
    def bulk_signoff(self, request):
        serializer = BulkSignoffSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        report = bulk_signoff_items(
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)

    @extend_schema(
        summary="Bulk gate exit clearance (max 100 items, never auto-signs unsigned items)",
        request=BulkExitSerializer,
        responses={200: OpenApiResponse(description="Per-item batch results"), 403: OpenApiResponse(description="Forbidden"), 429: OpenApiResponse(description="Rate limit exceeded")},
    )
    @action(detail=False, methods=["post"], url_path="bulk/exit")
    def bulk_exit(self, request):
        serializer = BulkExitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        report = bulk_exit_items(
            ctx=ctx,
            data=serializer.validated_data,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)

    def perform_destroy(self, instance):
        ctx = get_ncm_context(self.request)
        soft_delete_ncm_item(
            item_pk=instance.pk,
            ctx=ctx,
            ip=get_client_ip(self.request),
        )


class GateExitScanView(APIView):
    """Outward gate exit verification & gate-pass issuance."""

    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(
            NcmRole.LINE_OPERATOR,
            NcmRole.QA_LEAD,
            NcmRole.PLANT_MANAGER,
        ),
    ]
    throttle_classes = [GateScanThrottle]

    @extend_schema(
        summary="Verify QA sign-off and issue outward gate pass",
        request=ExitScanSerializer,
        responses={
            200: OpenApiResponse(
                description="Exit allowed or idempotent duplicate scan",
                examples=[
                    OpenApiExample(
                        "Allowed",
                        value={
                            "result": "allowed",
                            "success": True,
                            "gate_pass_id": "GATEPASS-2026-0001",
                            "destination": "Rework Buffer · R-01 (Machining Bay)",
                            "message": "EXIT CLEARED: NCR-2026-0001 authorized.",
                        },
                    )
                ],
            ),
            403: OpenApiResponse(description="GATE INTERLOCK TRIGGERED (unsigned/unapproved)"),
            404: OpenApiResponse(description="GATE ACCESS DENIED: Unknown Item"),
            429: OpenApiResponse(description="Rate limit exceeded"),
        },
    )
    def post(self, request):
        serializer = ExitScanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ctx = get_ncm_context(request)
        payload, http_status = process_exit_scan(
            ctx=ctx,
            identifier=serializer.validated_data["identifier"],
            notes=serializer.validated_data.get("notes", ""),
            ip=get_client_ip(request),
        )
        item_pk = payload.pop("item_pk", None)
        if item_pk is not None:
            item_obj = NcmItemViewSet.queryset.get(pk=item_pk)
            payload["item"] = NcmItemSerializer(item_obj).data
        else:
            payload["item"] = None
        return Response(payload, status=http_status)


@extend_schema_view(
    list=extend_schema(summary="List outward gate scan events", responses={200: GateEventSerializer(many=True)}),
)
class GateEventViewSet(PlantScopedMixin, mixins.ListModelMixin, viewsets.GenericViewSet):
    """Read-only plant-scoped list of outward gate scan events."""

    queryset = GateEvent.objects.all()
    serializer_class = GateEventSerializer
    permission_classes = [IsAuthenticated, PlantScoped]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ("ncr_number", "identifier", "gate_pass_id", "actor_username")
    ordering = ("-created_at", "-id")

    def get_queryset(self):
        qs = super().get_queryset()
        outcome = self.request.query_params.get("outcome")
        if outcome:
            qs = qs.filter(outcome=outcome)
        ncr_number = self.request.query_params.get("ncr_number")
        if ncr_number:
            qs = qs.filter(ncr_number=ncr_number)
        return qs
