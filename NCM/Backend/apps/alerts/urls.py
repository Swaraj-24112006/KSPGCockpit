from django.urls import path

from apps.alerts.views import (
    ChangeEventsFeedView,
    DashboardStatsView,
    EscalateStagnantItemView,
    NotificationListView,
    NotificationMarkAllReadView,
    NotificationMarkReadView,
)

urlpatterns = [
    path("notifications/", NotificationListView.as_view(), name="ncm-notifications-list"),
    path(
        "notifications/read-all/",
        NotificationMarkAllReadView.as_view(),
        name="ncm-notifications-read-all",
    ),
    path(
        "notifications/<int:pk>/read/",
        NotificationMarkReadView.as_view(),
        name="ncm-notification-read",
    ),
    path("dashboard/stats/", DashboardStatsView.as_view(), name="ncm-dashboard-stats"),
    path("events/", ChangeEventsFeedView.as_view(), name="ncm-events-feed"),
    path(
        "items/<str:pk>/escalate/",
        EscalateStagnantItemView.as_view(),
        name="ncm-item-escalate",
    ),
]
