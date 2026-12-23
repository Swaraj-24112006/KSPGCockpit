from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.common.views import (
    AuditLogViewSet,
    NcmCftDirectoryView,
    NcmMeView,
    NcmRoleAssignmentViewSet,
    SignoffPinVerifyView,
    SignoffPinView,
)

router = DefaultRouter()
router.register(r"role-assignments", NcmRoleAssignmentViewSet, basename="role-assignment")
router.register(r"audit-logs", AuditLogViewSet, basename="audit-log")

urlpatterns = [
    path("me/", NcmMeView.as_view(), name="ncm-me"),
    path("cft-directory/", NcmCftDirectoryView.as_view(), name="ncm-cft-directory"),
    path("pin/", SignoffPinView.as_view(), name="ncm-pin"),
    path("pin/verify/", SignoffPinVerifyView.as_view(), name="ncm-pin-verify"),
    path("", include(router.urls)),
]
