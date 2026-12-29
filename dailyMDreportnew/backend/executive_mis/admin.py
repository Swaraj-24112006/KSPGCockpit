"""Django Admin configuration for all executive_mis models with download, rollback, and recompute actions."""
from __future__ import annotations

from pathlib import PurePosixPath

from django.contrib import admin, messages
from django.http import Http404, HttpRequest, HttpResponse
from django.urls import path, reverse
from django.utils.html import format_html

from . import services
from .models import (
    BiometricAttendanceRecord,
    BiometricFollowupAction,
    BiometricLineManagerMap,
    BiometricUploadBatch,
    CrmRolloverOutput,
    DailyPlanEntry,
    DashboardCallout,
    DashboardSnapshot,
    Deviation4M,
    InputFileUpload,
    InventoryEscalation,
    ManpowerAction,
    ManpowerCalcSnapshot,
    MisAuthToken,
    MisUserScope,
    ParsedWorkbookData,
    PartPriceOverride,
    PlanRevisionMetadata,
    ReportingPeriod,
    ShiftActualEntry,
    TodayEscalation,
    WorkflowAuditLog,
)
from .storage import get_mis_storage, guess_excel_content_type


@admin.register(ReportingPeriod)
class ReportingPeriodAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "label",
        "file_count",
        "has_crm_rollover",
        "has_data",
        "created_by",
        "updated_at",
    )
    list_filter = ("year", "has_data", "has_crm_rollover")
    search_fields = ("period_ym", "label")
    actions = ["action_force_recompute"]

    @admin.action(description="Force recompute CRM rollover & dashboard snapshot")
    def action_force_recompute(self, request: HttpRequest, queryset) -> None:
        count = 0
        for period in queryset:
            services.compute_and_store_crm_rollover(
                period.period_ym, trigger_source="SYSTEM", user=request.user
            )
            services.recompute_period_snapshot(period.period_ym, user=request.user)
            count += 1
        self.message_user(
            request, f"Recomputed snapshot for {count} period(s).", level=messages.SUCCESS
        )


@admin.register(InputFileUpload)
class InputFileUploadAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "file_slot",
        "rel_path",
        "original_filename",
        "is_active",
        "is_generated",
        "storage_backend",
        "file_size",
        "row_count",
        "uploaded_by",
        "uploaded_at",
        "download_link",
    )
    list_filter = ("period_ym", "file_slot", "is_active", "is_generated", "storage_backend")
    search_fields = ("period_ym", "rel_path", "original_filename", "minio_object_key", "sha256")
    readonly_fields = (
        "id",
        "sha256",
        "minio_bucket",
        "minio_object_key",
        "storage_backend",
        "file_size",
        "sheet_names",
        "row_count",
        "uploaded_at",
    )
    actions = ["action_rollback_selected_version", "action_force_recompute"]

    def get_urls(self):
        urls = super().get_urls()
        custom = [
            path(
                "<uuid:upload_id>/download/",
                self.admin_site.admin_view(self.download_upload_view),
                name="executive_mis_inputfileupload_download",
            ),
        ]
        return custom + urls

    def download_link(self, obj: InputFileUpload) -> str:
        url = reverse("admin:executive_mis_inputfileupload_download", args=[obj.pk])
        return format_html('<a href="{}">Download</a>', url)

    download_link.short_description = "Raw File"

    def download_upload_view(self, request: HttpRequest, upload_id) -> HttpResponse:
        obj = InputFileUpload.objects.filter(pk=upload_id).first()
        if obj is None:
            raise Http404("Upload version not found")
        storage = get_mis_storage()
        raw = storage.get_bytes(obj.minio_object_key, bucket=obj.minio_bucket)
        fname = PurePosixPath(obj.original_filename or "download.xlsx").name.replace('"', "")
        resp = HttpResponse(raw, content_type=guess_excel_content_type(fname))
        resp["Content-Disposition"] = f'attachment; filename="{fname}"'
        return resp

    @admin.action(description="Rollback to selected version")
    def action_rollback_selected_version(self, request: HttpRequest, queryset) -> None:
        selected = list(queryset)
        if len(selected) != 1:
            self.message_user(
                request,
                "Please select exactly one upload version to roll back to.",
                level=messages.WARNING,
            )
            return
        target = selected[0]
        try:
            services.rollback_upload_version(target.pk, user=request.user)
            self.message_user(
                request,
                f"Rolled back [{target.period_ym}] {target.file_slot} ({target.rel_path}) to version {target.pk} and recomputed snapshot.",
                level=messages.SUCCESS,
            )
        except Exception as exc:
            self.message_user(request, f"Rollback failed: {exc}", level=messages.ERROR)

    @admin.action(description="Force recompute snapshot for selected period(s)")
    def action_force_recompute(self, request: HttpRequest, queryset) -> None:
        periods = sorted(set(queryset.values_list("period_ym", flat=True)))
        for ym in periods:
            services.compute_and_store_crm_rollover(ym, trigger_source="SYSTEM", user=request.user)
            services.recompute_period_snapshot(ym, user=request.user)
        self.message_user(
            request,
            f"Forced recompute for {len(periods)} period(s): {', '.join(periods)}.",
            level=messages.SUCCESS,
        )


@admin.register(ParsedWorkbookData)
class ParsedWorkbookDataAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "file_slot", "rel_path", "upload", "parsed_at")
    list_filter = ("period_ym", "file_slot")
    search_fields = ("period_ym", "file_slot", "rel_path")


@admin.register(CrmRolloverOutput)
class CrmRolloverOutputAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "ref_date", "active_week", "row_count", "updated_by", "updated_at")
    list_filter = ("period_ym", "active_week")
    search_fields = ("period_ym", "ref_date")


@admin.register(DashboardSnapshot)
class DashboardSnapshotAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "default_ref_date",
        "products_count",
        "deviations_count",
        "triggered_by",
        "computed_at",
    )
    list_filter = ("period_ym",)
    actions = ["action_force_recompute"]

    @admin.action(description="Force recompute selected snapshot(s)")
    def action_force_recompute(self, request: HttpRequest, queryset) -> None:
        for snap in queryset:
            services.compute_and_store_crm_rollover(
                snap.period_ym, trigger_source="SYSTEM", user=request.user
            )
            services.recompute_period_snapshot(snap.period_ym, user=request.user)
        self.message_user(
            request, f"Recomputed {queryset.count()} snapshot(s).", level=messages.SUCCESS
        )


@admin.register(Deviation4M)
class Deviation4MAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "entry_id",
        "deviation_type",
        "mini_factory",
        "shift",
        "product_number",
        "category_4m",
        "department",
        "status",
        "workflow_status",
        "mf_manager_locked",
        "escalation",
        "updated_at_display",
    )
    list_filter = (
        "period_ym",
        "deviation_type",
        "mini_factory",
        "category_4m",
        "department",
        "status",
        "workflow_status",
        "mf_manager_locked",
        "shift",
    )
    search_fields = ("entry_id", "key", "product_number", "product_name", "issues", "responsible", "department")


@admin.register(TodayEscalation)
class TodayEscalationAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "esc_id",
        "plan_date",
        "mini_factory",
        "product_number",
        "risk_category",
        "priority",
        "status",
        "escalated_to",
        "action_owner",
        "updated_at_display",
    )
    list_filter = ("period_ym", "mini_factory", "priority", "status", "risk_category")
    search_fields = (
        "esc_id",
        "product_number",
        "product_name",
        "issue_bottleneck",
        "management_intervention",
        "escalated_to",
        "action_owner",
    )


@admin.register(DashboardCallout)
class DashboardCalloutAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "callout_id", "section", "mf", "line", "date", "created_by")
    list_filter = ("period_ym", "section", "mf")
    search_fields = ("callout_id", "text", "line")


@admin.register(ManpowerAction)
class ManpowerActionAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "emp_uid", "unit", "emp_no", "hr_status", "updated_by", "updated_at")
    list_filter = ("period_ym", "unit")
    search_fields = ("emp_uid", "emp_no", "hr_status", "supervisor_action")


@admin.register(MisUserScope)
class MisUserScopeAdmin(admin.ModelAdmin):
    list_display = ("user", "full_name", "role", "assigned_mf", "assigned_shift", "updated_at")
    list_filter = ("role", "assigned_mf", "assigned_shift")
    search_fields = ("user__username", "full_name")


@admin.register(MisAuthToken)
class MisAuthTokenAdmin(admin.ModelAdmin):
    list_display = ("token_hash_short", "user", "session_shift", "created_at", "expires_at")
    list_filter = ("session_shift",)
    search_fields = ("user__username", "token_hash")

    def token_hash_short(self, obj: MisAuthToken) -> str:
        return f"{obj.token_hash[:12]}..."

    token_hash_short.short_description = "Token Hash"


@admin.register(DailyPlanEntry)
class DailyPlanEntryAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "date",
        "mf",
        "line",
        "part",
        "shift_a",
        "shift_b",
        "shift_c",
        "total_qty",
        "source",
    )
    list_filter = ("period_ym", "mf", "source", "date")
    search_fields = ("plan_key", "part", "name", "line")


@admin.register(ShiftActualEntry)
class ShiftActualEntryAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "date",
        "mf",
        "shift",
        "part",
        "plan_qty",
        "actual_qty",
        "workflow_status",
        "is_unplanned",
        "team_leader",
    )
    list_filter = ("period_ym", "mf", "shift", "workflow_status", "is_unplanned")
    search_fields = ("entry_key", "part", "name", "team_leader", "remarks")


@admin.register(WorkflowAuditLog)
class WorkflowAuditLogAdmin(admin.ModelAdmin):
    list_display = (
        "created_at_iso",
        "period_ym",
        "item_type",
        "mf",
        "shift",
        "part",
        "action",
        "from_status",
        "to_status",
        "actor_username",
        "actor_role",
    )
    list_filter = ("period_ym", "item_type", "mf", "shift", "action", "actor_role")
    search_fields = ("item_key", "part", "actor_username", "actor_name", "remark")


@admin.register(PartPriceOverride)
class PartPriceOverrideAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "part_no", "product_name", "unit_price", "updated_by_name", "updated_at_iso")
    list_filter = ("period_ym",)
    search_fields = ("part_no", "product_name", "updated_by_name")


@admin.register(InventoryEscalation)
class InventoryEscalationAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "esc_id",
        "rm_part",
        "supplier",
        "mini_factory",
        "reason_category",
        "severity",
        "eta_date",
        "status",
        "action_owner",
        "updated_at_display",
    )
    list_filter = ("period_ym", "mini_factory", "severity", "status", "reason_category")
    search_fields = ("esc_id", "rm_part", "description", "supplier", "action_plan", "action_owner")


@admin.register(PlanRevisionMetadata)
class PlanRevisionMetadataAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "revision_no",
        "last_revised_at",
        "last_revised_by",
        "last_revised_role",
        "last_revised_source",
    )
    list_filter = ("last_revised_source",)
    search_fields = ("period_ym", "last_revised_by", "last_change_summary")


@admin.register(BiometricLineManagerMap)
class BiometricLineManagerMapAdmin(admin.ModelAdmin):
    list_display = ("line_manager_name", "mapped_mf", "line_manager_key", "updated_by_name", "updated_at_iso")
    list_filter = ("mapped_mf",)
    search_fields = ("line_manager_name", "line_manager_key", "mapped_mf")


@admin.register(BiometricAttendanceRecord)
class BiometricAttendanceRecordAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "attendance_date",
        "source_type",
        "emp_no",
        "name",
        "mapped_mf",
        "attendance_status",
        "primary_shift",
        "is_12h_shift",
        "shift_equivalent",
        "is_blue_collar",
    )
    list_filter = ("period_ym", "source_type", "mapped_mf", "attendance_status", "is_blue_collar", "is_12h_shift")
    search_fields = ("record_key", "emp_no", "name", "line_manager", "cost_centre")


@admin.register(BiometricUploadBatch)
class BiometricUploadBatchAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "id",
        "source_type",
        "filename",
        "parsed_rows",
        "blue_collar_count",
        "excluded_count",
        "min_date",
        "max_date",
        "uploaded_by_name",
        "uploaded_at_iso",
    )
    list_filter = ("period_ym", "source_type")
    search_fields = ("filename", "uploaded_by_name")


@admin.register(BiometricFollowupAction)
class BiometricFollowupActionAdmin(admin.ModelAdmin):
    list_display = (
        "period_ym",
        "emp_key",
        "source_type",
        "mapped_mf",
        "hr_status",
        "owner",
        "target_date",
        "updated_by_name",
    )
    list_filter = ("period_ym", "source_type", "mapped_mf", "hr_status")
    search_fields = ("emp_key", "emp_no", "owner", "supervisor_action")


@admin.register(ManpowerCalcSnapshot)
class ManpowerCalcSnapshotAdmin(admin.ModelAdmin):
    list_display = ("period_ym", "updated_by_name", "updated_at")
    search_fields = ("period_ym", "updated_by_name")
