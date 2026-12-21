from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.ncr.views import GateEventViewSet, GateExitScanView, NcmItemViewSet

router = DefaultRouter()
router.register(r"items", NcmItemViewSet, basename="ncr-item")
router.register(r"gate/events", GateEventViewSet, basename="ncr-gate-event")

urlpatterns = [
    path("gate/exit-scan/", GateExitScanView.as_view(), name="ncr-gate-exit-scan"),
    path("", include(router.urls)),
]
