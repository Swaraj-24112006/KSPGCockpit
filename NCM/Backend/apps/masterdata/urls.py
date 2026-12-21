from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.masterdata.views import (
    CategoryAgeingThresholdViewSet,
    MaterialMasterItemViewSet,
    MinifactoryLineViewSet,
    PlantSiteViewSet,
    QuarantineLocationViewSet,
)

router = DefaultRouter()
router.register(r"plants", PlantSiteViewSet, basename="masterdata-plant")
router.register(r"lines", MinifactoryLineViewSet, basename="masterdata-line")
router.register(r"materials", MaterialMasterItemViewSet, basename="masterdata-material")
router.register(r"locations", QuarantineLocationViewSet, basename="masterdata-location")
router.register(
    r"thresholds",
    CategoryAgeingThresholdViewSet,
    basename="masterdata-threshold",
)

urlpatterns = [
    path("", include(router.urls)),
]
