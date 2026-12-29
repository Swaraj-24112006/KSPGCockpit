"""URL routing for executive_mis (mounted under /api/ without trailing slashes)."""
from __future__ import annotations

from django.urls import path, re_path

from . import views

app_name = "executive_mis"

urlpatterns = [
    # Auth & User Directory
    path("auth/status", views.auth_status, name="auth_status"),
    path("auth/bootstrap", views.auth_bootstrap, name="auth_bootstrap"),
    path("auth/login", views.auth_login, name="auth_login"),
    path("auth/me", views.auth_me, name="auth_me"),
    path("auth/logout", views.auth_logout, name="auth_logout"),
    path("users", views.users_list, name="users_list"),
    path("users/create", views.users_create, name="users_create"),
    path("users/update", views.users_update, name="users_update"),

    # Periods & Dashboard Payload
    path("periods", views.periods_list, name="periods_list"),
    path("periods/create", views.periods_create, name="periods_create"),
    path("data", views.dashboard_data, name="dashboard_data"),

    # 4M Deviations (Split Report Day & MF 4M), To-Do Bulk, Inline Prices, Export, Escalations, Callouts & Manpower Actions
    path("save_4m", views.save_4m, name="save_4m"),
    path("delete_4m", views.delete_4m, name="delete_4m"),
    path("report_day_deviations/save", views.save_report_day_deviation, name="save_report_day_deviation"),
    path("report_day_deviations/delete", views.delete_report_day_deviation, name="delete_report_day_deviation"),
    path("mf_4m_deviations/save", views.save_mf_4m_deviation, name="save_mf_4m_deviation"),
    path("mf_4m_deviations/delete", views.delete_mf_4m_deviation, name="delete_mf_4m_deviation"),
    path("todo/bulk-action", views.todo_bulk_action, name="todo_bulk_action"),
    path("prices/save", views.prices_save, name="prices_save"),
    path("4m/export-xlsx", views.export_4m_xlsx, name="export_4m_xlsx"),
    path("save_today_esc", views.save_today_esc, name="save_today_esc"),
    path("delete_today_esc", views.delete_today_esc, name="delete_today_esc"),
    path("save_inv_esc", views.save_inv_esc, name="save_inv_esc"),
    path("delete_inv_esc", views.delete_inv_esc, name="delete_inv_esc"),
    path("save_callout", views.save_callout, name="save_callout"),
    path("delete_callout", views.delete_callout, name="delete_callout"),
    path("save_manpower_action", views.save_manpower_action, name="save_manpower_action"),

    # 6-Stage Escalation & Approval Workflow
    path("workflow/action", views.workflow_action, name="workflow_action"),
    path("workflow/bulk-action", views.workflow_bulk_action, name="workflow_bulk_action"),

    # CRM Rollover
    path("crm/run_rollover", views.crm_run_rollover, name="crm_run_rollover"),
    path("crm/download_xlsx", views.crm_download_xlsx, name="crm_download_xlsx"),

    # Production Planner + Controlled PDF Export
    path("planner/save", views.planner_save, name="planner_save"),
    path("planner/delete", views.planner_delete, name="planner_delete"),
    path("planner/upload", views.planner_upload, name="planner_upload"),
    path("planner/export-pdf", views.planner_export_pdf, name="planner_export_pdf"),

    # Team Leader Shift Production Entry
    path("team_leader/save", views.team_leader_save, name="team_leader_save"),

    # Input Files, Upload, Download & Permissions
    path("input_files", views.input_files, name="input_files"),
    path("upload_input_files", views.upload_input_files, name="upload_input_files"),
    path("download_input_file", views.download_input_file, name="download_input_file"),
    path("me_permissions", views.me_permissions, name="me_permissions"),

    # Data Hub
    path("data-hub/catalog", views.data_hub_catalog, name="data_hub_catalog"),
    path("data-hub/dataset", views.data_hub_dataset, name="data_hub_dataset"),
    path("data-hub/dataset/save", views.data_hub_dataset_save, name="data_hub_dataset_save"),
    path("data-hub/template", views.data_hub_template, name="data_hub_template"),
    path("data-hub/upload", views.data_hub_upload, name="data_hub_upload"),

    # Biometric Manpower & Absenteeism v2
    path("biometric-manpower", views.biometric_manpower_get, name="biometric_manpower_get"),
    path("biometric-manpower/upload", views.biometric_manpower_upload, name="biometric_manpower_upload"),
    path("biometric-manpower/line-manager-map", views.biometric_line_manager_map_get, name="biometric_line_manager_map_get"),
    path("biometric-manpower/line-manager-map/save", views.biometric_line_manager_map_save, name="biometric_line_manager_map_save"),
    path("biometric-manpower/line-manager-map/delete", views.biometric_line_manager_map_delete, name="biometric_line_manager_map_delete"),
    path("biometric-manpower/followup", views.biometric_manpower_followup, name="biometric_manpower_followup"),
    path("biometric-manpower/clear", views.biometric_manpower_clear, name="biometric_manpower_clear"),
    path("biometric-manpower/export-xlsx", views.biometric_manpower_export_xlsx, name="biometric_manpower_export_xlsx"),

    # Never fall through unmatched /api/* routes to SPA HTML
    re_path(r"^.*$", views.api_not_found, name="api_not_found"),
]
