from django.urls import path

from five_s.views.audits import AuditDetailView, AuditListCreateView, QuickTicketCreateView
from five_s.views.auth_probe import me_view
from five_s.views.health import health_view
from five_s.views.master import (
    AssignmentCoverageView,
    ChecklistDetailView,
    ChecklistListCreateView,
    ShiftAssignmentDetailView,
    ShiftAssignmentListCreateView,
    SubLineDetailView,
    SubLineListCreateView,
    SyncUserFromCockpitView,
    ZoneDetailView,
    ZoneListCreateView,
    resolve_people_view,
)
from five_s.views.photos import PhotoDownloadView, PhotoUploadView
from five_s.views.reports import (
    DailyCsvReportView,
    DashboardAnalyticsView,
    DashboardSummaryView,
    GembaOverrideListCreateView,
    LeaderboardView,
)
from five_s.views.schedules import (
    AuditScheduleDetailView,
    AuditScheduleListCreateView,
    MyDueOccurrencesView,
    OccurrenceListView,
)
from five_s.views.tickets import (
    TicketApproveView,
    TicketDetailView,
    TicketEscalateView,
    TicketListView,
    TicketMyActionsView,
    TicketRejectView,
    TicketSubmitClosureView,
)

urlpatterns = [
    path('health/', health_view, name='five-s-health'),
    path('me/', me_view, name='five-s-me'),
    path('sync-user/', SyncUserFromCockpitView.as_view(), name='five-s-sync-user'),
    path('zones/', ZoneListCreateView.as_view(), name='five-s-zones'),
    path('zones/<path:code>/', ZoneDetailView.as_view(), name='five-s-zone-detail'),
    path('sub-lines/', SubLineListCreateView.as_view(), name='five-s-sub-lines'),
    path('sub-lines/<int:pk>/', SubLineDetailView.as_view(), name='five-s-sub-line-detail'),
    path('assignments/', ShiftAssignmentListCreateView.as_view(), name='five-s-assignments'),
    path('assignments/coverage/', AssignmentCoverageView.as_view(), name='five-s-assignment-coverage'),
    path('assignments/<int:pk>/', ShiftAssignmentDetailView.as_view(), name='five-s-assignment-detail'),
    path('checklist/', ChecklistListCreateView.as_view(), name='five-s-checklist'),
    path('checklist/<int:pk>/', ChecklistDetailView.as_view(), name='five-s-checklist-detail'),
    path('people/resolve/', resolve_people_view, name='five-s-resolve-people'),
    path('photos/', PhotoUploadView.as_view(), name='five-s-photo-upload'),
    path('photos/<uuid:photo_id>/', PhotoDownloadView.as_view(), name='five-s-photo-download'),
    path('audits/', AuditListCreateView.as_view(), name='five-s-audits'),
    path('audits/<int:pk>/', AuditDetailView.as_view(), name='five-s-audit-detail'),
    path('tickets/quick/', QuickTicketCreateView.as_view(), name='five-s-quick-ticket'),
    path('tickets/my-actions/', TicketMyActionsView.as_view(), name='five-s-ticket-my-actions'),
    path('tickets/', TicketListView.as_view(), name='five-s-tickets'),
    path('tickets/<int:pk>/', TicketDetailView.as_view(), name='five-s-ticket-detail'),
    path('tickets/<int:pk>/submit-closure/', TicketSubmitClosureView.as_view(), name='five-s-ticket-submit-closure'),
    path('tickets/<int:pk>/approve/', TicketApproveView.as_view(), name='five-s-ticket-approve'),
    path('tickets/<int:pk>/reject/', TicketRejectView.as_view(), name='five-s-ticket-reject'),
    path('tickets/<int:pk>/escalate/', TicketEscalateView.as_view(), name='five-s-ticket-escalate'),
    path('schedules/', AuditScheduleListCreateView.as_view(), name='five-s-schedules'),
    path('schedules/<int:pk>/', AuditScheduleDetailView.as_view(), name='five-s-schedule-detail'),
    path('occurrences/', OccurrenceListView.as_view(), name='five-s-occurrences'),
    path('occurrences/my-due/', MyDueOccurrencesView.as_view(), name='five-s-my-due-occurrences'),
    path('gemba-overrides/', GembaOverrideListCreateView.as_view(), name='five-s-gemba-overrides'),
    path('dashboard/summary/', DashboardSummaryView.as_view(), name='five-s-dashboard-summary'),
    path('dashboard/analytics/', DashboardAnalyticsView.as_view(), name='five-s-dashboard-analytics'),
    path('leaderboard/', LeaderboardView.as_view(), name='five-s-leaderboard'),
    path('reports/daily.csv', DailyCsvReportView.as_view(), name='five-s-daily-csv'),
]
