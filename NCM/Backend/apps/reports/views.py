from django.http import HttpResponseRedirect, StreamingHttpResponse
from django.utils import timezone
from drf_spectacular.utils import OpenApiParameter, OpenApiResponse, extend_schema
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.context import get_ncm_context
from apps.common.models import NcmRole
from apps.common.permissions import HasNcmRole, PlantScoped
from apps.common.services import get_client_ip
from apps.reports.models import ReportType
from apps.reports.services import (
    generate_and_store_pdf,
    get_ageing_buckets_analytics,
    get_analytics_summary,
    get_cost_by_line_analytics,
    get_defect_pareto_analytics,
    get_dwell_by_category_analytics,
    get_repeat_defect_lines_analytics,
    resolve_item_for_report,
    stream_audit_csv,
)


class _BaseItemPdfView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]
    report_type: str = ReportType.NCR_REPORT

    def get(self, request, pk: str):
        ctx = get_ncm_context(request)
        item = resolve_item_for_report(pk, ctx)
        payload = generate_and_store_pdf(
            item_pk=item.pk,
            report_type=self.report_type,
            ctx=ctx,
            ip=get_client_ip(request),
        )
        if request.query_params.get("redirect") in ("1", "true", "yes"):
            return HttpResponseRedirect(payload["url"])
        return Response(payload, status=status.HTTP_200_OK)


class NcrReportPdfView(_BaseItemPdfView):
    report_type = ReportType.NCR_REPORT

    @extend_schema(
        summary="Generate versioned NCR PDF report in MinIO and return presigned URL",
        responses={
            200: OpenApiResponse(description="Presigned PDF URL & metadata"),
            302: OpenApiResponse(description="Redirect when ?redirect=1"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def get(self, request, pk: str):
        return super().get(request, pk)


class HoldTagPdfView(_BaseItemPdfView):
    report_type = ReportType.HOLD_TAG

    @extend_schema(
        summary="Generate versioned Quarantine Hold Tag PDF in MinIO and return presigned URL",
        responses={
            200: OpenApiResponse(description="Presigned PDF URL & metadata"),
            302: OpenApiResponse(description="Redirect when ?redirect=1"),
            404: OpenApiResponse(description="Not found"),
        },
    )
    def get(self, request, pk: str):
        return super().get(request, pk)


class AuditCsvExportView(APIView):
    """Streaming CSV export of NCM audit register (NCM Coordinator only, constant memory)."""

    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(
        summary="Stream NCM audit register CSV (role-gated, constant memory)",
        parameters=[
            OpenApiParameter("columns", str, description="Comma-separated column keys"),
            OpenApiParameter("status", str, description="Filter by status"),
            OpenApiParameter("severity", str, description="Filter by severity"),
        ],
        responses={
            200: OpenApiResponse(description="Streaming UTF-8 BOM CSV"),
            403: OpenApiResponse(description="Requires ncm_coordinator"),
        },
    )
    def get(self, request):
        ctx = get_ncm_context(request)
        params = dict(request.query_params.items())
        if "auditor_ref" not in params:
            params["auditor_ref"] = f"{ctx.username} ({ctx.badge_id} - {ctx.ncm_role})"

        stream = stream_audit_csv(ctx=ctx, params=params)
        date_str = timezone.now().date().isoformat()
        response = StreamingHttpResponse(stream, content_type="text/csv; charset=utf-8")
        response["Content-Disposition"] = (
            f'attachment; filename="VORTEX_NCM_Audit_Register_{date_str}.csv"'
        )
        response["Cache-Control"] = "no-store"
        return response


class AnalyticsAgeingBucketsView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Ageing buckets analytics", responses={200: OpenApiResponse(description="Ageing buckets")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_ageing_buckets_analytics(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )


class AnalyticsDwellByCategoryView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Dwell time by product category analytics", responses={200: OpenApiResponse(description="Category dwell metrics")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_dwell_by_category_analytics(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )


class AnalyticsDefectParetoView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Defect Pareto analytics", responses={200: OpenApiResponse(description="Defect Pareto distribution")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_defect_pareto_analytics(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )


class AnalyticsCostByLineView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Scrap and rework cost by line analytics", responses={200: OpenApiResponse(description="Cost by line")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_cost_by_line_analytics(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )


class AnalyticsRepeatDefectLinesView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Repeat-defect lines analytics", responses={200: OpenApiResponse(description="Repeat defect hotspots")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_repeat_defect_lines_analytics(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )


class AnalyticsSummaryView(APIView):
    permission_classes = [
        IsAuthenticated,
        PlantScoped,
        HasNcmRole(NcmRole.NCM_COORDINATOR),
    ]

    @extend_schema(summary="Combined analytics summary", responses={200: OpenApiResponse(description="All analytics datasets")})
    def get(self, request):
        ctx = get_ncm_context(request)
        return Response(
            get_analytics_summary(ctx=ctx, params=request.query_params),
            status=status.HTTP_200_OK,
        )
