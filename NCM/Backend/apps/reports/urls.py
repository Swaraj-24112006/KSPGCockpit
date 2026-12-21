from django.urls import path

from apps.reports.views import (
    AnalyticsAgeingBucketsView,
    AnalyticsCostByLineView,
    AnalyticsDefectParetoView,
    AnalyticsDwellByCategoryView,
    AnalyticsRepeatDefectLinesView,
    AnalyticsSummaryView,
    AuditCsvExportView,
    HoldTagPdfView,
    NcrReportPdfView,
)

urlpatterns = [
    path("items/<str:pk>/report.pdf", NcrReportPdfView.as_view(), name="ncr-report-pdf"),
    path("items/<str:pk>/hold-tag.pdf", HoldTagPdfView.as_view(), name="ncr-hold-tag-pdf"),
    path("export/audit.csv", AuditCsvExportView.as_view(), name="ncr-export-audit-csv"),
    path("analytics/summary/", AnalyticsSummaryView.as_view(), name="ncr-analytics-summary"),
    path(
        "analytics/ageing-buckets/",
        AnalyticsAgeingBucketsView.as_view(),
        name="ncr-analytics-ageing-buckets",
    ),
    path(
        "analytics/dwell-by-category/",
        AnalyticsDwellByCategoryView.as_view(),
        name="ncr-analytics-dwell-by-category",
    ),
    path(
        "analytics/defect-pareto/",
        AnalyticsDefectParetoView.as_view(),
        name="ncr-analytics-defect-pareto",
    ),
    path(
        "analytics/cost-by-line/",
        AnalyticsCostByLineView.as_view(),
        name="ncr-analytics-cost-by-line",
    ),
    path(
        "analytics/repeat-defect-lines/",
        AnalyticsRepeatDefectLinesView.as_view(),
        name="ncr-analytics-repeat-defect-lines",
    ),
]
