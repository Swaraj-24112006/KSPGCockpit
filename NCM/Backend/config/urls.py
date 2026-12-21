from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.permissions import AllowAny

from apps.common.views import HealthCheckView

urlpatterns = [
    path("api/v1/ncm/health/", HealthCheckView.as_view(), name="ncm-health"),
    path(
        "api/v1/ncm/schema/",
        SpectacularAPIView.as_view(permission_classes=[AllowAny]),
        name="ncm-schema",
    ),
    path(
        "api/v1/ncm/docs/",
        SpectacularSwaggerView.as_view(
            url_name="ncm-schema",
            permission_classes=[AllowAny],
        ),
        name="ncm-docs",
    ),
    path("api/v1/ncm/", include("apps.common.urls")),
    path("api/v1/ncm/", include("apps.ncr.urls")),
    path("api/v1/ncm/", include("apps.alerts.urls")),
    path("api/v1/ncm/", include("apps.reports.urls")),
    path("api/v1/ncm/masterdata/", include("apps.masterdata.urls")),
]
