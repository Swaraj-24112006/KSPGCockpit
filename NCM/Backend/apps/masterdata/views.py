from drf_spectacular.utils import OpenApiResponse, extend_schema, extend_schema_view
from rest_framework import filters, status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.common.services import get_client_ip
from apps.masterdata.models import (
    CategoryAgeingThreshold,
    MaterialMasterItem,
    MinifactoryLine,
    PlantSite,
    QuarantineLocation,
)
from apps.masterdata.permissions import (
    MasterdataPermission,
    ThresholdMasterdataPermission,
    resolve_masterdata_actor,
)
from apps.masterdata.serializers import (
    CategoryAgeingThresholdSerializer,
    MaterialBulkImportSerializer,
    MaterialMasterItemSerializer,
    MinifactoryLineSerializer,
    PlantSiteSerializer,
    QuarantineLocationSerializer,
)
from apps.masterdata.services import (
    bulk_import_materials_csv,
    create_masterdata_item,
    reset_thresholds_to_defaults,
    soft_delete_masterdata_item,
    update_masterdata_item,
)


class BaseMasterdataViewSet(viewsets.ModelViewSet):
    """Shared plant-scoped, soft-delete, audited masterdata ViewSet."""

    permission_classes = [IsAuthenticated, MasterdataPermission]
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    exact_filter_fields: tuple[str, ...] = ("plant_id",)

    def get_queryset(self):
        qs = super().get_queryset()
        _, _, actor_plant_id, is_superadmin = resolve_masterdata_actor(self.request)
        if not is_superadmin and actor_plant_id:
            qs = qs.filter(plant_id=actor_plant_id)

        active_param = self.request.query_params.get("active")
        if active_param is not None:
            val = active_param.strip().lower()
            if val in ("true", "1", "yes"):
                qs = qs.filter(active=True)
            elif val in ("false", "0", "no"):
                qs = qs.filter(active=False)

        for field in self.exact_filter_fields:
            param = self.request.query_params.get(field)
            if param:
                qs = qs.filter(**{field: param})
        return qs

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        actor_id, actor_username, actor_plant_id, is_superadmin = resolve_masterdata_actor(
            request
        )
        obj = create_masterdata_item(
            self.queryset.model,
            data=serializer.validated_data,
            actor_id=actor_id,
            actor_username=actor_username,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
            ip=get_client_ip(request),
        )
        return Response(self.get_serializer(obj).data, status=status.HTTP_201_CREATED)

    def perform_update(self, serializer):
        actor_id, actor_username, actor_plant_id, is_superadmin = resolve_masterdata_actor(
            self.request
        )
        obj = update_masterdata_item(
            self.queryset.model,
            pk=serializer.instance.pk,
            data=serializer.validated_data,
            actor_id=actor_id,
            actor_username=actor_username,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
            ip=get_client_ip(self.request),
        )
        serializer.instance = obj

    def perform_destroy(self, instance):
        actor_id, actor_username, actor_plant_id, is_superadmin = resolve_masterdata_actor(
            self.request
        )
        soft_delete_masterdata_item(
            self.queryset.model,
            pk=instance.pk,
            actor_id=actor_id,
            actor_username=actor_username,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
            ip=get_client_ip(self.request),
        )


@extend_schema_view(
    list=extend_schema(summary="List plant sites", responses={200: PlantSiteSerializer(many=True)}),
    retrieve=extend_schema(summary="Retrieve plant site", responses={200: PlantSiteSerializer, 404: OpenApiResponse(description="Not found")}),
    create=extend_schema(summary="Create plant site (plant_manager/admin)", responses={201: PlantSiteSerializer, 403: OpenApiResponse(description="Forbidden")}),
    partial_update=extend_schema(summary="Update plant site", responses={200: PlantSiteSerializer, 403: OpenApiResponse(description="Forbidden")}),
    destroy=extend_schema(summary="Soft-delete plant site", responses={204: OpenApiResponse(description="Deactivated"), 403: OpenApiResponse(description="Forbidden")}),
)
class PlantSiteViewSet(BaseMasterdataViewSet):
    queryset = PlantSite.objects.all()
    serializer_class = PlantSiteSerializer
    exact_filter_fields = ("plant_id", "code")
    search_fields = ("plant_id", "code", "name", "location")
    ordering_fields = ("code", "name", "created_at")


@extend_schema_view(
    list=extend_schema(summary="List minifactory lines"),
    retrieve=extend_schema(summary="Retrieve minifactory line"),
    create=extend_schema(summary="Create minifactory line"),
    partial_update=extend_schema(summary="Update minifactory line"),
    destroy=extend_schema(summary="Soft-delete minifactory line"),
)
class MinifactoryLineViewSet(BaseMasterdataViewSet):
    queryset = MinifactoryLine.objects.all()
    serializer_class = MinifactoryLineSerializer
    exact_filter_fields = ("plant_id", "line_id", "code")
    search_fields = ("line_id", "code", "name", "supervisor")
    ordering_fields = ("code", "name", "created_at")


@extend_schema_view(
    list=extend_schema(summary="List material master items"),
    retrieve=extend_schema(summary="Retrieve material master item"),
    create=extend_schema(summary="Create material master item"),
    partial_update=extend_schema(summary="Update material master item"),
    destroy=extend_schema(summary="Soft-delete material master item"),
)
class MaterialMasterItemViewSet(BaseMasterdataViewSet):
    queryset = MaterialMasterItem.objects.all()
    serializer_class = MaterialMasterItemSerializer
    exact_filter_fields = ("plant_id", "product_category", "uom", "default_line_id")
    search_fields = (
        "material_code",
        "material_description",
        "product_category",
        "default_quarantine_location",
    )
    ordering_fields = ("material_code", "standard_cost_usd", "created_at")

    @extend_schema(
        summary="Bulk import material master items from CSV",
        request=MaterialBulkImportSerializer,
        responses={
            200: OpenApiResponse(description="Row-level import validation report"),
            400: OpenApiResponse(description="Missing file or invalid CSV headers"),
            403: OpenApiResponse(description="Requires plant_manager or admin"),
        },
    )
    @action(detail=False, methods=["post"], url_path="bulk-import")
    def bulk_import(self, request):
        serializer = MaterialBulkImportSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        uploaded = serializer.validated_data.get("file")
        if uploaded is not None:
            csv_text = uploaded.read().decode("utf-8-sig")
        else:
            csv_text = serializer.validated_data["csv_content"]

        actor_id, actor_username, actor_plant_id, is_superadmin = resolve_masterdata_actor(
            request
        )
        report = bulk_import_materials_csv(
            csv_text=csv_text,
            plant_id=serializer.validated_data.get("plant_id") or None,
            update_existing=serializer.validated_data.get("update_existing", False),
            dry_run=serializer.validated_data.get("dry_run", False),
            actor_id=actor_id,
            actor_username=actor_username,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
            ip=get_client_ip(request),
        )
        return Response(report, status=status.HTTP_200_OK)


@extend_schema_view(
    list=extend_schema(summary="List quarantine locations"),
    retrieve=extend_schema(summary="Retrieve quarantine location"),
    create=extend_schema(summary="Create quarantine location"),
    partial_update=extend_schema(summary="Update quarantine location"),
    destroy=extend_schema(summary="Soft-delete quarantine location"),
)
class QuarantineLocationViewSet(BaseMasterdataViewSet):
    queryset = QuarantineLocation.objects.all()
    serializer_class = QuarantineLocationSerializer
    exact_filter_fields = ("plant_id", "code")
    search_fields = ("name", "code")
    ordering_fields = ("name", "code", "created_at")


@extend_schema_view(
    list=extend_schema(summary="List category ageing SLA thresholds"),
    retrieve=extend_schema(summary="Retrieve category ageing SLA threshold"),
    create=extend_schema(summary="Create category ageing SLA threshold"),
    partial_update=extend_schema(summary="Update category ageing SLA threshold (qa_lead/plant_manager/admin)"),
    destroy=extend_schema(summary="Soft-delete category ageing SLA threshold"),
)
class CategoryAgeingThresholdViewSet(BaseMasterdataViewSet):
    queryset = CategoryAgeingThreshold.objects.all()
    serializer_class = CategoryAgeingThresholdSerializer
    permission_classes = [IsAuthenticated, ThresholdMasterdataPermission]
    exact_filter_fields = ("plant_id", "category_id", "target_role")
    search_fields = ("category_id", "category_name", "description")
    ordering_fields = ("category_id", "warning_hours", "critical_hours")

    def get_queryset(self):
        qs = super().get_queryset()
        auto_param = self.request.query_params.get("auto_alert_enabled")
        if auto_param is not None:
            val = auto_param.strip().lower()
            if val in ("true", "1", "yes"):
                qs = qs.filter(auto_alert_enabled=True)
            elif val in ("false", "0", "no"):
                qs = qs.filter(auto_alert_enabled=False)
        return qs

    @extend_schema(
        summary="Reset category ageing thresholds to defaults",
        responses={200: CategoryAgeingThresholdSerializer(many=True), 403: OpenApiResponse(description="Forbidden")},
    )
    @action(detail=False, methods=["post"], url_path="reset")
    def reset_defaults(self, request):
        actor_id, actor_username, actor_plant_id, is_superadmin = resolve_masterdata_actor(
            request
        )
        rows = reset_thresholds_to_defaults(
            plant_id=request.data.get("plant_id"),
            actor_id=actor_id,
            actor_username=actor_username,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
            ip=get_client_ip(request),
        )
        return Response(
            self.get_serializer(rows, many=True).data,
            status=status.HTTP_200_OK,
        )
