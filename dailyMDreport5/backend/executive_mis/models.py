"""PostgreSQL data models for executive_mis, partitioned by period_ym (YYYY-MM)."""
from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional

from django.conf import settings
from django.db import models

from .constants import (
    ALL_INPUT_MODEL_PERMISSIONS,
    EXECUTIVE_VIEWER_ROLE,
    ROLE_LABELS,
    normalize_mf_scope_list,
    normalize_shift_scope,
    normalize_shift_scope_list,
    role_requires_login_shift,
)


def _iso_or_empty(dt: Any) -> str:
    if not dt:
        return ""
    try:
        return dt.isoformat()
    except Exception:
        return str(dt)


class ReportingPeriod(models.Model):
    period_ym = models.CharField(max_length=7, unique=True, db_index=True)
    year = models.PositiveIntegerField()
    month = models.PositiveSmallIntegerField()
    label = models.CharField(max_length=32)
    file_count = models.PositiveIntegerField(default=0)
    has_crm_rollover = models.BooleanField(default=False)
    has_data = models.BooleanField(default=False)
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_created_periods",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-year", "-month"]
        verbose_name = "Reporting Period"
        verbose_name_plural = "Reporting Periods"

    def __str__(self) -> str:
        return f"{self.period_ym} ({self.label})"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "period_ym": self.period_ym,
            "year": int(self.year),
            "month": int(self.month),
            "label": self.label,
            "created_at": _iso_or_empty(self.created_at),
            "updated_at": _iso_or_empty(self.updated_at),
            "file_count": int(self.file_count),
            "has_crm_rollover": 1 if self.has_crm_rollover else 0,
            "has_data": 1 if self.has_data else 0,
        }


class InputFileUpload(models.Model):
    """Versioned raw Excel/CSV uploads stored in MinIO; permission anchor for executive_mis."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    period_ym = models.CharField(max_length=7, db_index=True)
    file_slot = models.CharField(max_length=64, db_index=True)
    subfolder = models.CharField(max_length=128, blank=True, default="")
    rel_path = models.CharField(max_length=255, db_index=True)
    original_filename = models.CharField(max_length=255)
    storage_backend = models.CharField(max_length=32, default="minio")
    minio_bucket = models.CharField(max_length=128, blank=True, default="")
    minio_object_key = models.CharField(max_length=512)
    file_size = models.BigIntegerField(default=0)
    sha256 = models.CharField(max_length=64, blank=True, default="", db_index=True)
    sheet_names = models.JSONField(default=list, blank=True)
    row_count = models.PositiveIntegerField(default=0)
    is_active = models.BooleanField(default=True, db_index=True)
    is_generated = models.BooleanField(default=False, db_index=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_input_uploads",
    )
    uploaded_at = models.DateTimeField(auto_now_add=True, db_index=True)
    notes = models.TextField(blank=True, default="")

    class Meta:
        ordering = ["-uploaded_at"]
        verbose_name = "Input File Upload"
        verbose_name_plural = "Input File Uploads"
        permissions = ALL_INPUT_MODEL_PERMISSIONS
        indexes = [
            models.Index(fields=["period_ym", "file_slot", "is_active"]),
            models.Index(fields=["period_ym", "rel_path", "is_active"]),
        ]

    def __str__(self) -> str:
        state = "ACTIVE" if self.is_active else "archived"
        return f"[{self.period_ym}] {self.rel_path} ({state})"


class ParsedWorkbookData(models.Model):
    """Parsed JSONB AoA representation of an uploaded workbook so recomputes never re-read MinIO."""

    upload = models.OneToOneField(
        InputFileUpload,
        on_delete=models.CASCADE,
        related_name="parsed_data",
    )
    period_ym = models.CharField(max_length=7, db_index=True)
    file_slot = models.CharField(max_length=64, db_index=True)
    rel_path = models.CharField(max_length=255)
    sheets_aoa = models.JSONField(default=dict, blank=True)
    parsed_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Parsed Workbook Data"
        verbose_name_plural = "Parsed Workbook Data"
        indexes = [
            models.Index(fields=["period_ym", "file_slot"]),
        ]

    def __str__(self) -> str:
        return f"Parsed [{self.period_ym}] {self.file_slot} ({self.rel_path})"


class CrmRolloverOutput(models.Model):
    period_ym = models.CharField(max_length=7, unique=True, db_index=True)
    ref_date = models.CharField(max_length=16, blank=True, default="")
    active_week = models.PositiveSmallIntegerField(default=1)
    row_count = models.PositiveIntegerField(default=0)
    meta_json = models.JSONField(default=dict, blank=True)
    summary_rows_json = models.JSONField(default=list, blank=True)
    daily_plan_rows_json = models.JSONField(default=list, blank=True)
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_crm_rollovers",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-period_ym"]
        verbose_name = "CRM Rollover Output"
        verbose_name_plural = "CRM Rollover Outputs"

    def __str__(self) -> str:
        return f"CRM Rollover [{self.period_ym}] WK0{self.active_week} ({self.row_count} rows)"


class DashboardSnapshot(models.Model):
    period_ym = models.CharField(max_length=7, unique=True, db_index=True)
    payload = models.JSONField(default=dict, blank=True)
    default_ref_date = models.CharField(max_length=16, blank=True, default="")
    products_count = models.PositiveIntegerField(default=0)
    deviations_count = models.PositiveIntegerField(default=0)
    computed_at = models.DateTimeField(auto_now=True)
    triggered_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_snapshots",
    )

    class Meta:
        ordering = ["-period_ym"]
        verbose_name = "Dashboard Snapshot"
        verbose_name_plural = "Dashboard Snapshots"

    def __str__(self) -> str:
        return f"Snapshot [{self.period_ym}] ({self.products_count} products)"


class Deviation4M(models.Model):
    period_ym = models.CharField(max_length=7, db_index=True)
    entry_id = models.CharField(max_length=128)
    key = models.CharField(max_length=255)
    level = models.CharField(max_length=32, default="PART")
    mini_factory = models.CharField(max_length=64, db_index=True)
    product_number = models.CharField(max_length=128, blank=True, default="ALL")
    product_name = models.CharField(max_length=255, blank=True, default="")
    category_4m = models.CharField(max_length=64, default="Machine")
    issues = models.TextField(blank=True, default="")
    action_taken = models.TextField(blank=True, default="")
    responsible = models.CharField(max_length=255, blank=True, default="")
    target_date = models.CharField(max_length=32, blank=True, default="")
    recoverable = models.CharField(max_length=32, default="Yes")
    escalation = models.CharField(max_length=128, default="None")
    status = models.CharField(max_length=64, default="Open", db_index=True)
    updated_at_display = models.CharField(max_length=32, blank=True, default="")
    report_date = models.CharField(max_length=32, blank=True, default="")
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_deviations_updated",
    )
    # 6-stage workflow fields
    shift = models.CharField(max_length=16, default="ALL")
    entry_date = models.CharField(max_length=32, blank=True, default="")
    workflow_status = models.CharField(
        max_length=64, default="PENDING_MF_MANAGER", db_index=True
    )
    created_by = models.CharField(max_length=128, blank=True, default="")
    created_by_role = models.CharField(max_length=64, blank=True, default="")
    supervisor_by = models.CharField(max_length=128, blank=True, default="")
    supervisor_remark = models.TextField(blank=True, default="")
    coordinator_decision = models.CharField(max_length=32, blank=True, default="")
    coordinator_by = models.CharField(max_length=128, blank=True, default="")
    coordinator_remark = models.TextField(blank=True, default="")
    mf_manager_by = models.CharField(max_length=128, blank=True, default="")
    mf_manager_remark = models.TextField(blank=True, default="")
    plant_head_by = models.CharField(max_length=128, blank=True, default="")
    plant_head_remark = models.TextField(blank=True, default="")
    op_head_by = models.CharField(max_length=128, blank=True, default="")
    op_head_remark = models.TextField(blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at_display", "-id"]
        verbose_name = "4M Deviation"
        verbose_name_plural = "4M Deviations"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "entry_id"], name="uniq_mis_deviation_period_entry"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.entry_id} ({self.mini_factory} / {self.product_number})"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "Entry_ID": self.entry_id,
            "Key": self.key,
            "Level": self.level,
            "Mini Factory": self.mini_factory,
            "Product Number": self.product_number,
            "Product Name": self.product_name,
            "4M Category": self.category_4m,
            "Issues": self.issues,
            "Action Taken": self.action_taken,
            "Responsible": self.responsible,
            "Target Date": self.target_date,
            "Recoverable": self.recoverable,
            "Escalation": self.escalation,
            "Status": self.status,
            "Updated At": self.updated_at_display,
            "Report_Date": self.report_date or self.entry_date or "",
            "Shift": self.shift or "ALL",
            "Entry_Date": self.entry_date or "",
            "Workflow_Status": self.workflow_status or "PENDING_MF_MANAGER",
            "Created_By": self.created_by or "",
            "Created_By_Role": self.created_by_role or "",
            "Supervisor_By": self.supervisor_by or "",
            "Supervisor_Remark": self.supervisor_remark or "",
            "Coordinator_Decision": self.coordinator_decision or "",
            "Coordinator_By": self.coordinator_by or "",
            "Coordinator_Remark": self.coordinator_remark or "",
            "MF_Manager_By": self.mf_manager_by or "",
            "MF_Manager_Remark": self.mf_manager_remark or "",
            "Plant_Head_By": self.plant_head_by or "",
            "Plant_Head_Remark": self.plant_head_remark or "",
            "Op_Head_By": self.op_head_by or "",
            "Op_Head_Remark": self.op_head_remark or "",
        }


class TodayEscalation(models.Model):
    """Daily morning-meeting production plan escalations (partitioned by period_ym)."""

    period_ym = models.CharField(max_length=7, db_index=True)
    esc_id = models.CharField(max_length=128)
    plan_date = models.CharField(max_length=16, db_index=True)
    level = models.CharField(max_length=16, default="PART")
    mini_factory = models.CharField(max_length=64, db_index=True)
    product_number = models.CharField(max_length=128, blank=True, default="ALL")
    product_name = models.CharField(max_length=255, blank=True, default="")
    risk_category = models.CharField(max_length=64, default="Material")
    priority = models.CharField(max_length=32, default="High", db_index=True)
    issue_bottleneck = models.TextField(blank=True, default="")
    management_intervention = models.TextField(blank=True, default="")
    escalated_to = models.CharField(max_length=255, blank=True, default="")
    action_owner = models.CharField(max_length=255, blank=True, default="")
    target_time = models.CharField(max_length=64, blank=True, default="")
    status = models.CharField(max_length=32, default="Escalated", db_index=True)
    updated_at_display = models.CharField(max_length=32, blank=True, default="")
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_today_escalations_updated",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at_display", "-id"]
        verbose_name = "Today Production Plan Escalation"
        verbose_name_plural = "Today Production Plan Escalations"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "esc_id"], name="uniq_mis_today_esc_period_id"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.esc_id} ({self.plan_date} / {self.mini_factory})"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "Esc_ID": self.esc_id,
            "Plan_Date": self.plan_date,
            "Level": self.level or "PART",
            "Mini Factory": self.mini_factory,
            "Product Number": self.product_number or "ALL",
            "Product Name": self.product_name or "",
            "Risk Category": self.risk_category or "Material",
            "Priority": self.priority or "High",
            "Issue / Bottleneck": self.issue_bottleneck or "",
            "Management Intervention": self.management_intervention or "",
            "Escalated To": self.escalated_to or "",
            "Action Owner": self.action_owner or "",
            "Target Time": self.target_time or "",
            "Status": self.status or "Escalated",
            "Updated At": self.updated_at_display or "",
        }


class DashboardCallout(models.Model):
    period_ym = models.CharField(max_length=7, db_index=True)
    callout_id = models.CharField(max_length=128)
    section = models.CharField(max_length=128, default="chart-deu-plant")
    mf = models.CharField(max_length=64, default="ALL")
    line = models.CharField(max_length=128, default="ALL")
    date = models.CharField(max_length=32, blank=True, default="")
    text = models.TextField(blank=True, default="")
    created_at_iso = models.CharField(max_length=64, blank=True, default="")
    created_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_callouts",
    )

    class Meta:
        ordering = ["-created_at_iso", "-id"]
        verbose_name = "Dashboard Callout"
        verbose_name_plural = "Dashboard Callouts"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "callout_id"], name="uniq_mis_callout_period_id"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.callout_id} ({self.section})"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "id": self.callout_id,
            "section": self.section,
            "mf": self.mf,
            "line": self.line,
            "date": self.date,
            "text": self.text,
            "created_at": self.created_at_iso,
        }


class ManpowerAction(models.Model):
    period_ym = models.CharField(max_length=7, db_index=True)
    emp_uid = models.CharField(max_length=255)
    unit = models.CharField(max_length=64, default="MF1", db_index=True)
    emp_no = models.CharField(max_length=64, blank=True, default="")
    hr_status = models.CharField(max_length=255, blank=True, default="")
    supervisor_action = models.TextField(blank=True, default="")
    updated_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="mis_manpower_actions",
    )
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["unit", "emp_no"]
        verbose_name = "Manpower Action"
        verbose_name_plural = "Manpower Actions"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "emp_uid"], name="uniq_mis_mp_action_period_uid"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.emp_uid}"


class MisUserScope(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mis_scope",
    )
    full_name = models.CharField(max_length=150, blank=True, default="")
    role = models.CharField(max_length=64, default=EXECUTIVE_VIEWER_ROLE, db_index=True)
    assigned_mf = models.CharField(max_length=64, default="ALL")
    assigned_mfs = models.JSONField(default=list, blank=True)
    assigned_shift = models.CharField(max_length=16, default="ALL")
    assigned_shifts = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "MIS User Scope"
        verbose_name_plural = "MIS User Scopes"

    def __str__(self) -> str:
        return f"{self.user.get_username()} ({self.role} / {', '.join(self.get_assigned_mfs())})"

    def get_assigned_mfs(self) -> List[str]:
        raw = self.assigned_mfs if isinstance(self.assigned_mfs, list) and self.assigned_mfs else self.assigned_mf
        return normalize_mf_scope_list(raw)

    def get_assigned_shifts(self) -> List[str]:
        raw = self.assigned_shifts if isinstance(self.assigned_shifts, list) and self.assigned_shifts else self.assigned_shift
        return normalize_shift_scope_list(raw)

    def to_safe_user(self, session_shift: Optional[str] = None) -> Dict[str, Any]:
        display_name = (
            (self.full_name or "").strip()
            or (self.user.get_full_name() or "").strip()
            or self.user.get_username()
        )
        mfs = self.get_assigned_mfs()
        primary_mf = "ALL" if "ALL" in mfs else ",".join(mfs)

        base_shifts = self.get_assigned_shifts()
        if role_requires_login_shift(self.role):
            if session_shift is not None:
                norm_sh = normalize_shift_scope(session_shift)
                effective_shifts = [norm_sh] if norm_sh in ("A", "B", "C") else list(base_shifts)
            else:
                effective_shifts = list(base_shifts)
        else:
            effective_shifts = ["ALL"]
        primary_shift = "ALL" if "ALL" in effective_shifts else ",".join(effective_shifts)

        return {
            "user_id": f"USR_{self.user_id}",
            "username": self.user.get_username(),
            "full_name": display_name,
            "role": self.role,
            "role_label": ROLE_LABELS.get(self.role, self.role),
            "assigned_mf": primary_mf,
            "assigned_mfs": mfs,
            "assigned_shift": primary_shift,
            "assigned_shifts": effective_shifts,
            "is_active": 1 if self.user.is_active else 0,
            "created_at": _iso_or_empty(self.created_at),
            "updated_at": _iso_or_empty(self.updated_at),
        }


class MisAuthToken(models.Model):
    token_hash = models.CharField(max_length=64, primary_key=True)
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="mis_auth_tokens",
    )
    session_shift = models.CharField(max_length=16, default="ALL")
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField(db_index=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "MIS Auth Token"
        verbose_name_plural = "MIS Auth Tokens"

    def __str__(self) -> str:
        return f"Token({self.token_hash[:8]}…) for {self.user.get_username()}"


class DailyPlanEntry(models.Model):
    period_ym = models.CharField(max_length=7, db_index=True)
    plan_key = models.CharField(max_length=255)
    date = models.CharField(max_length=16, db_index=True)
    mf = models.CharField(max_length=64, db_index=True)
    line = models.CharField(max_length=128, blank=True, default="")
    part = models.CharField(max_length=128, db_index=True)
    name = models.CharField(max_length=255, blank=True, default="")
    shift_a = models.FloatField(default=0.0)
    shift_b = models.FloatField(default=0.0)
    shift_c = models.FloatField(default=0.0)
    total_qty = models.FloatField(default=0.0)
    source = models.CharField(max_length=32, default="MANUAL")
    updated_at_iso = models.CharField(max_length=64, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["date", "mf", "part"]
        verbose_name = "Daily Plan Entry"
        verbose_name_plural = "Daily Plan Entries"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "plan_key"], name="uniq_mis_daily_plan_period_key"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.plan_key} = {self.total_qty}"

    def to_frontend_dict(self) -> Dict[str, Any]:
        tot = round(float(self.total_qty or 0.0), 2)
        return {
            "plan_key": self.plan_key,
            "date": self.date,
            "mf": self.mf,
            "line": self.line,
            "part": self.part,
            "name": self.name,
            "shift_a": round(float(self.shift_a or 0.0), 2),
            "shift_b": round(float(self.shift_b or 0.0), 2),
            "shift_c": round(float(self.shift_c or 0.0), 2),
            "total_qty": tot,
            "plan_qty": tot,
            "source": self.source or "MANUAL",
            "updated_at": self.updated_at_iso,
        }


class ShiftActualEntry(models.Model):
    period_ym = models.CharField(max_length=7, db_index=True)
    entry_key = models.CharField(max_length=255)
    date = models.CharField(max_length=16, db_index=True)
    mf = models.CharField(max_length=64, db_index=True)
    line = models.CharField(max_length=128, blank=True, default="")
    part = models.CharField(max_length=128, db_index=True)
    name = models.CharField(max_length=255, blank=True, default="")
    shift = models.CharField(max_length=8, db_index=True)
    plan_qty = models.FloatField(default=0.0)
    actual_qty = models.FloatField(default=0.0)
    scrap_qty = models.FloatField(default=0.0)
    downtime_mins = models.FloatField(default=0.0)
    team_leader = models.CharField(max_length=128, blank=True, default="")
    remarks = models.TextField(blank=True, default="")
    workflow_status = models.CharField(
        max_length=64, default="PENDING_SUPERVISOR", db_index=True
    )
    submitted_by = models.CharField(max_length=128, blank=True, default="")
    is_unplanned = models.BooleanField(default=False)
    created_on_date = models.CharField(max_length=16, blank=True, default="")

    supervisor_by = models.CharField(max_length=128, blank=True, default="")
    supervisor_at = models.CharField(max_length=64, blank=True, default="")
    supervisor_remark = models.TextField(blank=True, default="")

    coordinator_by = models.CharField(max_length=128, blank=True, default="")
    coordinator_at = models.CharField(max_length=64, blank=True, default="")
    coordinator_decision = models.CharField(max_length=32, blank=True, default="")
    coordinator_remark = models.TextField(blank=True, default="")

    mf_manager_by = models.CharField(max_length=128, blank=True, default="")
    mf_manager_at = models.CharField(max_length=64, blank=True, default="")
    mf_manager_remark = models.TextField(blank=True, default="")

    plant_head_by = models.CharField(max_length=128, blank=True, default="")
    plant_head_at = models.CharField(max_length=64, blank=True, default="")
    plant_head_remark = models.TextField(blank=True, default="")

    op_head_by = models.CharField(max_length=128, blank=True, default="")
    op_head_at = models.CharField(max_length=64, blank=True, default="")
    op_head_remark = models.TextField(blank=True, default="")

    updated_at_iso = models.CharField(max_length=64, blank=True, default="")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-date", "mf", "shift", "part"]
        verbose_name = "Shift Actual Entry"
        verbose_name_plural = "Shift Actual Entries"
        constraints = [
            models.UniqueConstraint(
                fields=["period_ym", "entry_key"], name="uniq_mis_shift_actual_period_key"
            ),
        ]

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.entry_key} ({self.workflow_status})"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "entry_key": self.entry_key,
            "date": self.date,
            "mf": self.mf,
            "line": self.line,
            "part": self.part,
            "name": self.name,
            "shift": self.shift,
            "plan_qty": round(float(self.plan_qty or 0.0), 2),
            "actual_qty": round(float(self.actual_qty or 0.0), 2),
            "scrap_qty": round(float(self.scrap_qty or 0.0), 2),
            "downtime_mins": round(float(self.downtime_mins or 0.0), 2),
            "team_leader": self.team_leader,
            "remarks": self.remarks,
            "workflow_status": self.workflow_status or "PENDING_SUPERVISOR",
            "submitted_by": self.submitted_by,
            "is_unplanned": 1 if self.is_unplanned else 0,
            "created_on_date": self.created_on_date,
            "supervisor_by": self.supervisor_by,
            "supervisor_at": self.supervisor_at,
            "supervisor_remark": self.supervisor_remark,
            "coordinator_by": self.coordinator_by,
            "coordinator_at": self.coordinator_at,
            "coordinator_decision": self.coordinator_decision,
            "coordinator_remark": self.coordinator_remark,
            "mf_manager_by": self.mf_manager_by,
            "mf_manager_at": self.mf_manager_at,
            "mf_manager_remark": self.mf_manager_remark,
            "plant_head_by": self.plant_head_by,
            "plant_head_at": self.plant_head_at,
            "plant_head_remark": self.plant_head_remark,
            "op_head_by": self.op_head_by,
            "op_head_at": self.op_head_at,
            "op_head_remark": self.op_head_remark,
            "updated_at": self.updated_at_iso,
        }


class WorkflowAuditLog(models.Model):
    id = models.CharField(max_length=64, primary_key=True)
    period_ym = models.CharField(max_length=7, db_index=True)
    item_type = models.CharField(max_length=32, db_index=True)
    item_key = models.CharField(max_length=255, db_index=True)
    entry_date = models.CharField(max_length=32, blank=True, default="")
    mf = models.CharField(max_length=64, blank=True, default="", db_index=True)
    shift = models.CharField(max_length=16, blank=True, default="")
    part = models.CharField(max_length=128, blank=True, default="")
    from_status = models.CharField(max_length=64, blank=True, default="")
    to_status = models.CharField(max_length=64, blank=True, default="")
    action = models.CharField(max_length=64)
    actor_username = models.CharField(max_length=150, blank=True, default="")
    actor_name = models.CharField(max_length=150, blank=True, default="")
    actor_role = models.CharField(max_length=64, blank=True, default="")
    remark = models.CharField(max_length=500, blank=True, default="")
    created_at_iso = models.CharField(max_length=64, blank=True, default="", db_index=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ["-created_at_iso", "-created_at"]
        verbose_name = "Workflow Audit Log"
        verbose_name_plural = "Workflow Audit Logs"

    def __str__(self) -> str:
        return f"[{self.period_ym}] {self.action} {self.item_type} {self.item_key}"

    def to_frontend_dict(self) -> Dict[str, Any]:
        return {
            "id": self.id,
            "item_type": self.item_type,
            "item_key": self.item_key,
            "entry_date": self.entry_date,
            "mf": self.mf,
            "shift": self.shift,
            "part": self.part,
            "from_status": self.from_status,
            "to_status": self.to_status,
            "action": self.action,
            "actor_username": self.actor_username,
            "actor_name": self.actor_name,
            "actor_role": self.actor_role,
            "remark": self.remark,
            "created_at": self.created_at_iso or _iso_or_empty(self.created_at),
        }
