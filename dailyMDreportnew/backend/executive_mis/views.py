"""JSON HTTP API views implementing the exact frontend /api/* contract."""
from __future__ import annotations

import functools
import json
import logging
from pathlib import PurePosixPath
from typing import Any, Callable, Dict, List, Optional, Tuple

from django.conf import settings
from django.http import HttpRequest, HttpResponse, JsonResponse
from django.middleware.csrf import CsrfViewMiddleware
from django.views.decorators.csrf import csrf_exempt

from . import auth_service, permissions, services
from .biometric import compute_absenteeism_stats, compute_employee_summaries, round1
from .constants import (
    ALLOWED_EXCEL_EXTS,
    ISO_DATE_RE,
    MAX_UPLOAD_FILE_BYTES,
    MAX_UPLOAD_FILE_COUNT,
    format_period_label,
    get_default_period_ym,
    get_plant_today_iso,
    is_valid_period_ym,
    mf_matches,
    normalize_mf_scope_list,
    normalize_period_ym,
    normalize_shift_scope_list,
    shift_matches,
)
from .data_hub import can_actor_bulk_upload, can_actor_edit_dataset, get_dataset_spec
from .engine import build_scoped_data_for_user, merge_production_plan_rows
from .exports import (
    build_formatted_4m_excel_bytes,
    build_formatted_biometric_excel_bytes,
    build_plan_pdf_line_groups,
    build_production_plan_pdf_bytes,
    resolve_plan_pdf_dates,
    sanitize_filename_segment,
)
from .storage import get_mis_storage, guess_excel_content_type

logger = logging.getLogger(__name__)


def _dummy_get_response(_request: HttpRequest) -> HttpResponse:
    return HttpResponse()


def mis_csrf_policy(view_func: Callable) -> Callable:
    """Wrap view with @csrf_exempt and enforce Django CSRF manually only when MIS_REQUIRE_CSRF=True."""

    @csrf_exempt
    @functools.wraps(view_func)
    def wrapped(request: HttpRequest, *args, **kwargs):
        if bool(getattr(settings, "MIS_REQUIRE_CSRF", False)) and request.method not in (
            "GET", "HEAD", "OPTIONS", "TRACE"
        ):
            mw = CsrfViewMiddleware(_dummy_get_response)
            reason = mw.process_view(request, view_func, args, kwargs)
            if reason is not None:
                return JsonResponse(
                    {"ok": False, "error": "CSRF verification failed."},
                    status=403,
                )
        return view_func(request, *args, **kwargs)

    return wrapped


def _json_error(message: str, status: int = 400, **extra: Any) -> JsonResponse:
    body: Dict[str, Any] = {"ok": False, "error": message}
    body.update(extra)
    return JsonResponse(body, status=status)


def _parse_json_body(request: HttpRequest) -> Tuple[Optional[Dict[str, Any]], Optional[JsonResponse]]:
    if not request.body:
        return {}, None
    try:
        parsed = json.loads(request.body.decode("utf-8"))
        if isinstance(parsed, dict):
            return parsed, None
        return {}, None
    except Exception:
        return None, _json_error("Invalid JSON request body.", status=400)


def _method_guard(request: HttpRequest, allowed: Tuple[str, ...]) -> Optional[JsonResponse]:
    if request.method not in allowed:
        return _json_error(f"Method {request.method} not allowed.", status=405)
    return None


def _resolve_period(request: HttpRequest, body: Optional[Dict[str, Any]] = None) -> str:
    raw = None
    if body and body.get("period"):
        raw = body.get("period")
    elif request.POST.get("period"):
        raw = request.POST.get("period")
    elif request.GET.get("period"):
        raw = request.GET.get("period")
    return normalize_period_ym(raw)


def _scoped_workflow_slices(period_ym: str, actor: Dict[str, Any]) -> Dict[str, Any]:
    mf_scope = actor.get("assigned_mfs") or actor.get("assigned_mf") or "ALL"
    sh_scope = actor.get("assigned_shifts") or actor.get("assigned_shift") or "ALL"
    all_actuals = services.get_shift_actuals(period_ym)
    all_rep_devs = services.get_report_day_deviations(period_ym)
    all_mf_devs = services.get_mf_4m_deviations(period_ym)
    all_devs = sorted(
        all_rep_devs + all_mf_devs,
        key=lambda d: str(d.get("Updated At") or ""),
        reverse=True,
    )
    all_audit = services.get_workflow_audit_log(period_ym)

    dev_pred = lambda d: (
        mf_matches(mf_scope, d.get("Mini Factory", ""))
        and (not d.get("Shift") or d.get("Shift") == "ALL" or shift_matches(sh_scope, d.get("Shift", "")))
    )
    scoped_actuals = [
        a for a in all_actuals
        if mf_matches(mf_scope, a.get("mf", "")) and shift_matches(sh_scope, a.get("shift", ""))
    ]
    scoped_audit = [
        lg for lg in all_audit
        if mf_matches(mf_scope, lg.get("mf", ""))
        and (not lg.get("shift") or lg.get("shift") == "ALL" or shift_matches(sh_scope, lg.get("shift", "")))
    ]
    return {
        "team_leader_actuals": scoped_actuals,
        "deviations": [d for d in all_devs if dev_pred(d)],
        "report_day_deviations": [d for d in all_rep_devs if dev_pred(d)],
        "mf_4m_deviations": [d for d in all_mf_devs if dev_pred(d)],
        "workflow_audit_log": scoped_audit,
    }


# ==============================================================================
# AUTHENTICATION & USER DIRECTORY
# ==============================================================================
@mis_csrf_policy
def auth_status(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    try:
        return JsonResponse(auth_service.get_auth_status(request))
    except Exception as exc:
        logger.exception("Error in /api/auth/status")
        return _json_error(str(exc) or "Auth status check failed.", status=500)


@mis_csrf_policy
def auth_bootstrap(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    try:
        status, data = auth_service.bootstrap_first_run_admin(
            request,
            username=str(body.get("username") or ""),
            full_name=str(body.get("full_name") or ""),
            password=str(body.get("password") or ""),
            seed_plant_roles=bool(body.get("seed_plant_roles")),
            directory_password=(
                str(body.get("directory_password"))
                if body.get("directory_password") is not None
                else None
            ),
        )
        return JsonResponse(data, status=status)
    except Exception as exc:
        logger.exception("Error in /api/auth/bootstrap")
        return _json_error(str(exc) or "Bootstrap failed.", status=500)


@mis_csrf_policy
def auth_login(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    try:
        status, data = auth_service.login_with_credentials(
            request,
            username_raw=str(body.get("username") or ""),
            password_raw=str(body.get("password") or ""),
            shift_raw=str(body.get("shift")) if body.get("shift") is not None else None,
        )
        return JsonResponse(data, status=status)
    except Exception as exc:
        logger.exception("Error in /api/auth/login")
        return _json_error(str(exc) or "Login failed.", status=500)


@mis_csrf_policy
def auth_me(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    user, safe_user, _ = auth_service.resolve_request_auth(request)
    if user is None or safe_user is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    return JsonResponse({"ok": True, "user": safe_user})


@mis_csrf_policy
def auth_logout(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    user, safe_user, _ = auth_service.resolve_request_auth(request)
    if user is None or safe_user is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    auth_service.logout_user(request)
    return JsonResponse({"ok": True})


@mis_csrf_policy
def users_list(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    # RBAC PDF A10: Strictly restricted to DATA_ADMIN only
    status, err_payload, _, _ = permissions.check_plant_roles(request, ("DATA_ADMIN",))
    if err_payload:
        return JsonResponse(err_payload, status=status)
    return JsonResponse({"ok": True, "users": auth_service.list_all_users()})


@mis_csrf_policy
def users_create(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # RBAC PDF A10: Strictly restricted to DATA_ADMIN only
    status, err_payload, _, _ = permissions.check_plant_roles(request, ("DATA_ADMIN",))
    if err_payload:
        return JsonResponse(err_payload, status=status)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    try:
        st, data = auth_service.create_user_account(
            username=str(body.get("username") or ""),
            full_name=str(body.get("full_name") or ""),
            role=str(body.get("role") or ""),
            assigned_mf=body.get("assigned_mf") or "ALL",
            assigned_shift=body.get("assigned_shift") or "ALL",
            assigned_mfs=body.get("assigned_mfs"),
            assigned_shifts=body.get("assigned_shifts"),
            password=str(body.get("password") or ""),
        )
        return JsonResponse(data, status=st)
    except Exception as exc:
        logger.exception("Error in /api/users/create")
        return _json_error(str(exc) or "Failed to create user.", status=500)


@mis_csrf_policy
def users_update(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # RBAC PDF A10: Strictly restricted to DATA_ADMIN only
    status, err_payload, _, actor = permissions.check_plant_roles(request, ("DATA_ADMIN",))
    if err_payload:
        return JsonResponse(err_payload, status=status)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    try:
        raw_active = body.get("is_active")
        is_active = raw_active if isinstance(raw_active, bool) else None
        st, data = auth_service.update_user_account(
            user_id=str(body.get("user_id") or ""),
            actor_user_id=str((actor or {}).get("user_id") or ""),
            new_password=str(body.get("new_password")) if "new_password" in body and body.get("new_password") is not None else None,
            is_active=is_active,
            full_name=str(body.get("full_name")) if "full_name" in body and body.get("full_name") is not None else None,
            role=str(body.get("role")) if "role" in body and body.get("role") is not None else None,
            assigned_mf=body.get("assigned_mf") if "assigned_mf" in body and body.get("assigned_mf") is not None else None,
            assigned_shift=body.get("assigned_shift") if "assigned_shift" in body and body.get("assigned_shift") is not None else None,
            assigned_mfs=body.get("assigned_mfs") if "assigned_mfs" in body and body.get("assigned_mfs") is not None else None,
            assigned_shifts=body.get("assigned_shifts") if "assigned_shifts" in body and body.get("assigned_shifts") is not None else None,
        )
        return JsonResponse(data, status=st)
    except Exception as exc:
        logger.exception("Error in /api/users/update")
        return _json_error(str(exc) or "Failed to update user.", status=500)


# ==============================================================================
# REPORTING PERIODS & DASHBOARD DATA
# ==============================================================================
@mis_csrf_policy
def periods_list(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload = permissions.check_read_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)
    return JsonResponse({
        "ok": True,
        "default_period": get_default_period_ym(),
        "periods": services.list_all_periods(),
    })


@mis_csrf_policy
def periods_create(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, _ = permissions.check_period_create_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    raw_period = str(body.get("period") or "").strip()
    if not is_valid_period_ym(raw_period):
        return _json_error("Invalid period format. Expected YYYY-MM.", status=400)
    try:
        rec = services.register_period(raw_period, created_by=user_obj)
        rec = services.update_period_stats(raw_period)
        return JsonResponse({
            "ok": True,
            "period": rec.to_frontend_dict(),
            "periods": services.list_all_periods(),
        })
    except Exception as exc:
        logger.exception("Error in /api/periods/create")
        return _json_error(str(exc) or "Failed to create reporting period.", status=500)


@mis_csrf_policy
def dashboard_data(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload = permissions.check_read_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)
    _, safe_user, _, is_open_anon = permissions.get_request_actor(request)
    period_ym = _resolve_period(request)
    try:
        payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if is_open_anon else safe_user
        )
        return JsonResponse(payload)
    except Exception as exc:
        logger.exception("Error in /api/data")
        return _json_error(str(exc) or "Failed to build dashboard payload.", status=500)


# ==============================================================================
# 4M DEVIATIONS (SPLIT REPORT_DAY & MF_4M), TODO BULK, PRICES, EXPORT, INV ESC
# ==============================================================================
def _handle_save_deviation(request: HttpRequest, forced_type: Optional[str] = None) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_action_permission(
        request,
        "manage_4m_deviations",
        allowed_roles=permissions.DEVIATION_WRITE_ROLES,
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    entry = dict(body)
    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    assigned_shifts = normalize_shift_scope_list((actor or {}).get("assigned_shift"), (actor or {}).get("assigned_shifts"))
    has_mf_limit = "ALL" not in assigned_mfs
    has_sh_limit = "ALL" not in assigned_shifts
    mf_label = ",".join(assigned_mfs)
    sh_label = ",".join(assigned_shifts)
    target_mf = str(entry.get("Mini Factory") or "").strip()

    if role in ("TEAM_LEADER", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR") and has_mf_limit:
        if not mf_matches(assigned_mfs, target_mf):
            return _json_error(f"You can only log/edit 4M issues for {mf_label}.", status=403)
        entry["Mini Factory"] = normalize_mf_scope_list(target_mf)[0] if target_mf else assigned_mfs[0]
    if role in ("TEAM_LEADER", "SHIFT_SUPERVISOR") and has_sh_limit:
        target_shift = str(entry.get("Shift") or "").strip().upper()
        if target_shift and target_shift != "ALL" and not shift_matches(assigned_shifts, target_shift):
            return _json_error(f"You can only log/edit 4M issues for Shift {sh_label}.", status=403)
        entry["Shift"] = target_shift if (target_shift in ("A", "B", "C") and shift_matches(assigned_shifts, target_shift)) else assigned_shifts[0]

    try:
        res_status, result = services.save_deviation(
            period_ym, entry, forced_type=forced_type, actor=actor, user_obj=user_obj
        )
        if res_status != 200:
            return JsonResponse(result, status=res_status)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **result,
            "deviations": scoped_payload.get("deviations", []),
            "report_day_deviations": scoped_payload.get("report_day_deviations", []),
            "mf_4m_deviations": scoped_payload.get("mf_4m_deviations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error saving 4M deviation")
        return _json_error(str(exc) or "Error saving 4M entry.", status=500)


def _handle_delete_deviation(request: HttpRequest, forced_type: Optional[str] = None) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_action_permission(
        request,
        "manage_4m_deviations",
        allowed_roles=permissions.DEVIATION_DELETE_ROLES,
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    entry_id = str(body.get("Entry_ID") or "").strip()

    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and "ALL" not in assigned_mfs:
        found = next((d for d in services.get_deviations(period_ym) if d["Entry_ID"] == entry_id), None)
        if found and not mf_matches(assigned_mfs, found.get("Mini Factory", "")):
            return _json_error(f"You can only delete 4M entries for {','.join(assigned_mfs)}.", status=403)

    try:
        del_status, res = services.delete_deviation(
            period_ym, entry_id, forced_type=forced_type, actor=actor, user_obj=user_obj
        )
        if del_status != 200:
            return JsonResponse(res, status=del_status)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **res,
            "deviations": scoped_payload.get("deviations", []),
            "report_day_deviations": scoped_payload.get("report_day_deviations", []),
            "mf_4m_deviations": scoped_payload.get("mf_4m_deviations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error deleting 4M deviation")
        return _json_error(str(exc) or "Error deleting 4M entry.", status=500)


@mis_csrf_policy
def save_4m(request: HttpRequest) -> JsonResponse:
    return _handle_save_deviation(request, forced_type=None)


@mis_csrf_policy
def delete_4m(request: HttpRequest) -> JsonResponse:
    return _handle_delete_deviation(request, forced_type=None)


@mis_csrf_policy
def save_report_day_deviation(request: HttpRequest) -> JsonResponse:
    return _handle_save_deviation(request, forced_type="REPORT_DAY")


@mis_csrf_policy
def delete_report_day_deviation(request: HttpRequest) -> JsonResponse:
    return _handle_delete_deviation(request, forced_type="REPORT_DAY")


@mis_csrf_policy
def save_mf_4m_deviation(request: HttpRequest) -> JsonResponse:
    return _handle_save_deviation(request, forced_type="MF_4M")


@mis_csrf_policy
def delete_mf_4m_deviation(request: HttpRequest) -> JsonResponse:
    return _handle_delete_deviation(request, forced_type="MF_4M")


@mis_csrf_policy
def todo_bulk_action(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.TODO_BULK_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    raw_items = body.get("items") if isinstance(body.get("items"), list) else []
    if not raw_items or len(raw_items) > 500:
        return _json_error("Select between 1 and 500 items.", status=400)
    items = [
        {
            "entry_id": str(it.get("entry_id") or it.get("Entry_ID") or "").strip(),
            "deviation_type": str(it.get("deviation_type") or it.get("Deviation_Type") or "").strip(),
        }
        for it in raw_items
        if isinstance(it, dict) and str(it.get("entry_id") or it.get("Entry_ID") or "").strip()
    ]
    if not items:
        return _json_error("No valid deviation IDs supplied.", status=400)

    try:
        res = services.apply_todo_bulk_action(
            period_ym,
            items=items,
            action=str(body.get("action") or ""),
            remark=str(body.get("remark") or ""),
            actor=actor or {},
            user_obj=user_obj,
        )
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        out = {**res, "payload": scoped_payload}
        if not res.get("ok"):
            out["error"] = res["errors"][0] if res.get("errors") else "Action could not be applied."
        return JsonResponse(out, status=200 if res.get("ok") else 400)
    except Exception as exc:
        logger.exception("Error in /api/todo/bulk-action")
        return _json_error(str(exc) or "Failed to execute bulk action.", status=500)


@mis_csrf_policy
def prices_save(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.PRICES_SAVE_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    raw_entries = body.get("entries") if isinstance(body.get("entries"), list) else []
    if not raw_entries or len(raw_entries) > 500:
        return _json_error("Provide between 1 and 500 price entries.", status=400)

    try:
        res_st, res = services.save_bulk_price_overrides(
            period_ym,
            raw_entries,
            actor_name=str((actor or {}).get("full_name") or (actor or {}).get("username") or ""),
            user=user_obj,
        )
        if res_st != 200:
            return JsonResponse(res, status=res_st)
        scoped_payload = build_scoped_data_for_user(
            res["full_payload"],
            None if user_obj is None else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        return JsonResponse({"ok": True, "saved_count": res["saved_count"], "payload": scoped_payload})
    except Exception as exc:
        logger.exception("Error in /api/prices/save")
        return _json_error(str(exc) or "Failed to save unit prices.", status=500)


@mis_csrf_policy
def export_4m_xlsx(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.EXPORT_4M_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    ids_raw = [
        str(x or "").strip()
        for x in (body.get("entry_ids") if isinstance(body.get("entry_ids"), list) else [])
        if str(x or "").strip()
    ]
    dept_filter = str(body.get("department") or "ALL").strip()

    try:
        scoped = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        all_devs = list(scoped.get("report_day_deviations") or []) + list(scoped.get("mf_4m_deviations") or [])
        id_set = set(ids_raw)
        target_rows = [d for d in all_devs if str(d.get("Entry_ID") or "") in id_set] if id_set else all_devs

        raw_bytes = build_formatted_4m_excel_bytes(
            target_rows,
            period_label=format_period_label(period_ym),
            server_today=get_plant_today_iso(),
            department_filter=dept_filter,
            exported_by=f"{(actor or {}).get('full_name', '')} ({(actor or {}).get('role_label', '')})".strip(),
        )
        dept_slug = sanitize_filename_segment(dept_filter if dept_filter and dept_filter != "ALL" else "All_Depts")[:28]
        fname = f"4M_Escalation_Tracker_{period_ym}_{dept_slug}.xlsx"
        resp = HttpResponse(
            raw_bytes,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = f'attachment; filename="{fname}"'
        return resp
    except Exception as exc:
        logger.exception("Error in /api/4m/export-xlsx")
        return _json_error(str(exc) or "Failed to generate Excel workbook.", status=500)


@mis_csrf_policy
def save_inv_esc(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.INV_ESC_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    entry = dict(body)
    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    target_mf = str(entry.get("Mini_Factory") or "").strip()

    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and "ALL" not in assigned_mfs:
        if target_mf:
            if not mf_matches(assigned_mfs, target_mf):
                return _json_error(f"You can only log/edit inventory escalations for {','.join(assigned_mfs)}.", status=403)
            entry["Mini_Factory"] = normalize_mf_scope_list(target_mf)[0]
        elif len(assigned_mfs) == 1:
            entry["Mini_Factory"] = assigned_mfs[0]

    try:
        res_st, res = services.save_inventory_escalation(
            period_ym, entry, actor=actor, user_obj=user_obj
        )
        if res_st != 200:
            return JsonResponse(res, status=res_st)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **res,
            "escalations": (scoped_payload.get("inventory") or {}).get("escalations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/save_inv_esc")
        return _json_error(str(exc) or "Error saving inventory escalation.", status=500)


@mis_csrf_policy
def delete_inv_esc(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.INV_ESC_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    esc_id = str(body.get("Esc_ID") or "").strip()
    if not esc_id:
        return _json_error("Missing Esc_ID.", status=400)

    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and "ALL" not in assigned_mfs:
        found = next((e for e in services.get_inventory_escalations(period_ym) if e["Esc_ID"] == esc_id), None)
        if found and found.get("Mini_Factory") and not mf_matches(assigned_mfs, found["Mini_Factory"]):
            return _json_error(f"You can only delete inventory escalations for {','.join(assigned_mfs)}.", status=403)

    try:
        res = services.delete_inventory_escalation(period_ym, esc_id, user_obj=user_obj)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **res,
            "escalations": (scoped_payload.get("inventory") or {}).get("escalations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/delete_inv_esc")
        return _json_error(str(exc) or "Error deleting inventory escalation.", status=500)


@mis_csrf_policy
def save_today_esc(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # Daily Report write roles: DATA_ADMIN, PLANT_HEAD, PRODUCTION_COORDINATOR, MF_MANAGER, SHIFT_SUPERVISOR
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    entry = dict(body)
    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    target_mf = str(entry.get("Mini Factory") or "").strip()

    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER", "SHIFT_SUPERVISOR") and "ALL" not in assigned_mfs:
        if target_mf and not mf_matches(assigned_mfs, target_mf):
            return _json_error(f"You can only log/edit morning escalations for {','.join(assigned_mfs)}.", status=403)
        if target_mf:
            entry["Mini Factory"] = normalize_mf_scope_list(target_mf)[0]
        elif len(assigned_mfs) == 1:
            entry["Mini Factory"] = assigned_mfs[0]

    try:
        res_status, result = services.save_today_escalation(
            period_ym, entry, actor=actor, user_obj=user_obj
        )
        if res_status != 200:
            return JsonResponse(result, status=res_status)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **result,
            "today_escalations": scoped_payload.get("today_escalations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/save_today_esc")
        return _json_error(str(exc) or "Error saving today's escalation.", status=500)


@mis_csrf_policy
def delete_today_esc(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    esc_id = str(body.get("Esc_ID") or "").strip()
    if not esc_id:
        return _json_error("Missing Esc_ID.", status=400)

    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and "ALL" not in assigned_mfs:
        found = next((e for e in services.get_today_escalations(period_ym) if e["Esc_ID"] == esc_id), None)
        if found and not mf_matches(assigned_mfs, found.get("Mini Factory", "")):
            return _json_error(f"You can only delete morning escalations for {','.join(assigned_mfs)}.", status=403)

    try:
        res = services.delete_today_escalation(period_ym, esc_id)
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({
            **res,
            "today_escalations": scoped_payload.get("today_escalations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/delete_today_esc")
        return _json_error(str(exc) or "Error deleting today's escalation.", status=500)


@mis_csrf_policy
def save_callout(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # RBAC PDF A8: Strictly DATA_ADMIN and PLANT_HEAD only
    st, err_payload, user_obj, _ = permissions.check_action_permission(
        request,
        "manage_callouts",
        allowed_roles=("DATA_ADMIN", "PLANT_HEAD"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    try:
        return JsonResponse(services.save_callout(period_ym, body, user_obj=user_obj))
    except Exception as exc:
        logger.exception("Error in /api/save_callout")
        return _json_error(str(exc) or "Error saving callout.", status=500)


@mis_csrf_policy
def delete_callout(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # RBAC PDF A8: Strictly DATA_ADMIN and PLANT_HEAD only
    st, err_payload, _, _ = permissions.check_action_permission(
        request,
        "manage_callouts",
        allowed_roles=("DATA_ADMIN", "PLANT_HEAD"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    cid = str(body.get("id") or "").strip()
    try:
        return JsonResponse(services.delete_callout(period_ym, cid))
    except Exception as exc:
        logger.exception("Error in /api/delete_callout")
        return _json_error(str(exc) or "Error deleting callout.", status=500)


@mis_csrf_policy
def save_manpower_action(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    # RBAC A9: DATA_ADMIN, PLANT_HEAD, PRODUCTION_COORDINATOR, MF_MANAGER, HR_TEAM
    st, err_payload, user_obj, actor = permissions.check_action_permission(
        request,
        "manage_manpower_actions",
        allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_COORDINATOR", "MF_MANAGER", "HR_TEAM"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and "ALL" not in assigned_mfs:
        uid = str(body.get("emp_uid") or body.get("emp_key") or "").strip()
        target_unit = str(body.get("unit") or (uid.split("::", 1)[0] if "::" in uid else "")).strip()
        if target_unit and not mf_matches(assigned_mfs, target_unit):
            return _json_error(f"You can only update manpower actions for {','.join(assigned_mfs)}.", status=403)

    period_ym = _resolve_period(request, body)
    try:
        res = services.save_manpower_action(period_ym, body, user_obj=user_obj)
        return JsonResponse(res, status=200 if res.get("ok") else 400)
    except Exception as exc:
        logger.exception("Error in /api/save_manpower_action")
        return _json_error(str(exc) or "Error saving manpower action.", status=500)


# ==============================================================================
# 6-STAGE WORKFLOW ACTIONS (RBAC PDF A7: DATA_ADMIN & PLANT_HEAD ONLY)
# ==============================================================================
@mis_csrf_policy
def workflow_action(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    item_type = str(body.get("item_type") or "").strip().upper()
    if item_type not in ("SHIFT_ACTUAL", "DEVIATION_4M"):
        return _json_error("item_type must be SHIFT_ACTUAL or DEVIATION_4M.", status=400)

    mf_update = body.get("mf_4m_update") if isinstance(body.get("mf_4m_update"), dict) else None
    try:
        res = services.apply_workflow_transition(
            period_ym,
            item_type=item_type,
            item_key=str(body.get("item_key") or ""),
            action=str(body.get("action") or ""),
            remark=str(body.get("remark") or ""),
            actor=actor or {},
            mf_4m_update=mf_update,
            user=user_obj,
        )
        if not res.get("ok"):
            return JsonResponse(res, status=400)

        slices = _scoped_workflow_slices(period_ym, actor or {})
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({**res, **slices, "payload": scoped_payload})
    except Exception as exc:
        logger.exception("Error in /api/workflow/action")
        return _json_error(str(exc) or "Failed to apply workflow action.", status=500)


@mis_csrf_policy
def workflow_bulk_action(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    raw_items = body.get("items") if isinstance(body.get("items"), list) else []
    if not raw_items or len(raw_items) > 500:
        return _json_error("Select between 1 and 500 items for bulk verification.", status=400)

    items: List[Dict[str, str]] = []
    for it in raw_items:
        if not isinstance(it, dict):
            continue
        t = str(it.get("item_type") or "").strip().upper()
        k = str(it.get("item_key") or "").strip()
        if t in ("SHIFT_ACTUAL", "DEVIATION_4M") and k:
            items.append({"item_type": t, "item_key": k})
    if not items:
        return _json_error("No valid items provided.", status=400)

    try:
        res = services.apply_bulk_workflow_transitions(
            period_ym,
            items=items,
            action=str(body.get("action") or ""),
            remark=str(body.get("remark") or ""),
            actor=actor or {},
            user=user_obj,
        )
        if not res.get("ok"):
            err_msg = res["errors"][0] if res.get("errors") else "Bulk action failed."
            return JsonResponse({**res, "ok": False, "error": err_msg}, status=400)

        slices = _scoped_workflow_slices(period_ym, actor or {})
        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if user_obj is None else actor
        )
        return JsonResponse({**res, **slices, "payload": scoped_payload})
    except Exception as exc:
        logger.exception("Error in /api/workflow/bulk-action")
        return _json_error(str(exc) or "Failed to apply bulk workflow action.", status=500)


# ==============================================================================
# CRM ROLLOVER APIs (RBAC PDF A2: DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER)
# ==============================================================================
@mis_csrf_policy
def crm_run_rollover(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_action_permission(
        request,
        "run_crm_rollover",
        allowed_roles=("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    ref_date = str(body.get("ref_date") or "").strip() or None
    try:
        res_rollover = services.compute_and_store_crm_rollover(
            period_ym, ref_date_iso=ref_date, trigger_source="MANUAL", user=user_obj
        )
        full_payload = services.recompute_period_snapshot(period_ym, user=user_obj)
        scoped_payload = build_scoped_data_for_user(
            full_payload, None if user_obj is None else actor
        )
        return JsonResponse({
            "ok": True,
            "stored_in_db": True,
            "rollover": res_rollover,
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/crm/run_rollover")
        return _json_error(str(exc) or "Failed to compute CRM rollover.", status=500)


@mis_csrf_policy
def crm_download_xlsx(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, _, _ = permissions.check_tab_access(request, "crm", min_level="R")
    if err_payload:
        return JsonResponse(err_payload, status=st)
    period_ym = _resolve_period(request)
    try:
        raw = services.build_crm_rollover_xlsx_bytes(period_ym)
        if not raw:
            return _json_error("No CRM rollover data available for this period.", status=404)
        resp = HttpResponse(
            raw,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = f'attachment; filename="CRM_Weekly_Rollover_{period_ym}.xlsx"'
        return resp
    except Exception as exc:
        logger.exception("Error in /api/crm/download_xlsx")
        return _json_error(str(exc) or "Failed to generate CRM rollover workbook.", status=500)


# ==============================================================================
# PRODUCTION PLANNER APIs (RBAC PDF A3: DATA_ADMIN, PLANT_HEAD, PRODUCTION_PLANNER)
# ==============================================================================
@mis_csrf_policy
def planner_save(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    rows = body.get("rows") if isinstance(body.get("rows"), list) else []
    if not rows or len(rows) > 2000:
        return _json_error("Provide between 1 and 2000 valid plan rows.", status=400)

    try:
        saved_count, full_payload = services.save_planner_rows(period_ym, rows, user=user_obj, actor=actor)
        scoped_payload = build_scoped_data_for_user(
            full_payload,
            None if user_obj is None else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        return JsonResponse({"ok": True, "saved_count": saved_count, "payload": scoped_payload})
    except Exception as exc:
        logger.exception("Error in /api/planner/save")
        return _json_error(str(exc) or "Failed to save production plan entries.", status=500)


@mis_csrf_policy
def planner_delete(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    date_s = str(body.get("date") or "").strip()
    mf_s = str(body.get("mf") or "").strip()
    part_s = str(body.get("part") or "").strip()
    if not ISO_DATE_RE.match(date_s) or not mf_s or not part_s:
        return _json_error("Valid date (YYYY-MM-DD), mf, and part are required.", status=400)

    try:
        full_payload = services.delete_planner_row(period_ym, date_s, mf_s, part_s, user=user_obj, actor=actor)
        scoped_payload = build_scoped_data_for_user(
            full_payload,
            None if user_obj is None else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        return JsonResponse({"ok": True, "payload": scoped_payload})
    except Exception as exc:
        logger.exception("Error in /api/planner/delete")
        return _json_error(str(exc) or "Failed to delete production plan row.", status=500)


@mis_csrf_policy
def planner_upload(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request,
        ("DATA_ADMIN", "PLANT_HEAD", "PRODUCTION_PLANNER"),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    period_ym = _resolve_period(request)
    up_file = request.FILES.get("file")
    if up_file is None or up_file.size == 0:
        return _json_error("Please select a valid Production Plan Excel file (.xlsx).", status=400)
    if up_file.size > MAX_UPLOAD_FILE_BYTES:
        return _json_error("Uploaded file exceeds 30 MB limit.", status=400)
    ext = PurePosixPath(up_file.name or "").suffix.lower()
    if ext not in (".xlsx", ".xls", ".xlsm"):
        return _json_error(
            "Only Excel workbooks (.xlsx, .xls, .xlsm) are supported for Production Plan upload.",
            status=400,
        )

    try:
        status, res = services.upload_planner_workbook(
            period_ym, up_file.name, up_file.read(), user=user_obj, actor=actor
        )
        if status != 200:
            return JsonResponse(res, status=status)
        scoped_payload = build_scoped_data_for_user(
            res["full_payload"],
            None if user_obj is None else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        return JsonResponse({
            "ok": True,
            "file_name": res["file_name"],
            "imported_count": res["imported_count"],
            "payload": scoped_payload,
        })
    except ValueError as exc:
        return _json_error(str(exc), status=400)
    except Exception as exc:
        logger.exception("Error in /api/planner/upload")
        return _json_error(str(exc) or "Failed to import Production Plan workbook.", status=500)


@mis_csrf_policy
def planner_export_pdf(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, _user_obj, actor = permissions.check_plant_roles(
        request,
        (
            "DATA_ADMIN",
            "PLANT_HEAD",
            "OPERATION_HEAD",
            "PRODUCTION_PLANNER",
            "PRODUCTION_COORDINATOR",
            "MF_MANAGER",
            "SHIFT_SUPERVISOR",
            "TEAM_LEADER",
        ),
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    period_ym = _resolve_period(request)
    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    requested_mf = str(request.GET.get("mf") or "").strip()
    is_mf_locked = role in ("TEAM_LEADER", "PRODUCTION_COORDINATOR", "MF_MANAGER")
    if is_mf_locked and "ALL" not in assigned_mfs:
        if requested_mf and requested_mf.upper() != "ALL":
            if not mf_matches(assigned_mfs, requested_mf):
                return _json_error(f"You can only print Production Plan PDFs for {','.join(assigned_mfs)}.", status=403)
            effective_mf = normalize_mf_scope_list(requested_mf)[0]
        else:
            effective_mf = assigned_mfs[0]
    else:
        effective_mf = requested_mf

    if not effective_mf or effective_mf.upper() == "ALL":
        return _json_error(
            "Please select a specific Mini Factory (MF1, MF2, MF3, or Machining) to print its Production Plan PDF.",
            status=400,
        )

    try:
        bundle = services.load_workbook_bundle_for_period(period_ym)
        all_plan_rows = merge_production_plan_rows(
            bundle.singletons.get("prod_plan"), services.get_daily_plan_entries(period_ym)
        )
        scoped_plan = [r for r in all_plan_rows if mf_matches(effective_mf, r.get("mf", ""))]
        avail_dates = sorted({r["date"] for r in scoped_plan if ISO_DATE_RE.match(str(r.get("date") or ""))})
        fallback_dt = avail_dates[-1] if avail_dates else get_plant_today_iso()
        req_date = str(request.GET.get("date") or fallback_dt).strip()
        req_date2 = str(request.GET.get("date2") or request.GET.get("day2") or "").strip()
        include_zero = str(request.GET.get("include_zero") or "").strip().lower() in ("1", "true", "yes")

        date_pair = resolve_plan_pdf_dates(req_date, avail_dates, req_date2)
        d1_rows = [r for r in scoped_plan if r.get("date") == date_pair["day1"]]
        d2_rows = [r for r in scoped_plan if r.get("date") == date_pair["day2"]]

        master_specs = services.load_master_routing_specs(period_ym)
        scoped_cat = [m for m in master_specs if not m.get("mf") or mf_matches(effective_mf, m["mf"])]
        groups = build_plan_pdf_line_groups(d1_rows, d2_rows, scoped_cat, include_zero=include_zero)
        revision = services.get_plan_revision_meta(period_ym)

        pdf_bytes = build_production_plan_pdf_bytes(
            mf_label=effective_mf,
            date_pair=date_pair,
            groups=groups,
            revision=revision,
            printed_by=str((actor or {}).get("full_name") or (actor or {}).get("username") or ""),
        )
        safe_mf = sanitize_filename_segment(effective_mf)
        fname = f"Production_Plan_{safe_mf}_{date_pair['day1']}_to_{date_pair['day2']}.pdf"
        resp = HttpResponse(pdf_bytes, content_type="application/pdf")
        resp["Content-Disposition"] = f'attachment; filename="{fname}"'
        resp["Cache-Control"] = "no-store"
        return resp
    except Exception as exc:
        logger.exception("Error in /api/planner/export-pdf")
        return _json_error(str(exc) or "Failed to generate Production Plan PDF.", status=500)


# ==============================================================================
# TEAM LEADER SHIFT ACTUALS API (RBAC PDF A4)
# ==============================================================================
@mis_csrf_policy
def team_leader_save(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err

    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    if actor is None:
        return _json_error("Authentication required. Please sign in.", status=401)

    role = str(actor.get("role") or "").upper()
    if not is_open_anon:
        is_super = permissions.is_unrestricted_superuser(user_obj, actor)
        # RBAC PDF A4: DATA_ADMIN, PLANT_HEAD, PRODUCTION_COORDINATOR, MF_MANAGER, SHIFT_SUPERVISOR, TEAM_LEADER
        allowed_roles = {
            "DATA_ADMIN",
            "PLANT_HEAD",
            "PRODUCTION_COORDINATOR",
            "MF_MANAGER",
            "SHIFT_SUPERVISOR",
            "TEAM_LEADER",
        }
        if not is_super and role not in allowed_roles:
            return _json_error(
                f"Access denied for role {actor.get('role_label', role)}.",
                status=403,
            )

    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    entries = body.get("entries") if isinstance(body.get("entries"), list) else []
    if not entries or len(entries) > 2000:
        return _json_error("Provide between 1 and 2000 shift production entries.", status=400)

    assigned_mfs = normalize_mf_scope_list(actor.get("assigned_mf"), actor.get("assigned_mfs"))
    assigned_shifts = normalize_shift_scope_list(actor.get("assigned_shift"), actor.get("assigned_shifts"))
    has_mf_limit = "ALL" not in assigned_mfs
    has_sh_limit = "ALL" not in assigned_shifts
    mf_lbl = ",".join(assigned_mfs)
    sh_lbl = ",".join(assigned_shifts)
    sanitized_entries: List[Dict[str, Any]] = []
    for raw_e in entries:
        if not isinstance(raw_e, dict):
            continue
        e = dict(raw_e)
        row_mf = str(e.get("mf") or "").strip()
        row_shift = str(e.get("shift") or "").strip().upper()
        if not is_open_anon:
            if role == "TEAM_LEADER":
                if (has_mf_limit and not mf_matches(assigned_mfs, row_mf)) or (has_sh_limit and not shift_matches(assigned_shifts, row_shift)):
                    return _json_error(
                        f"Team Leader can only submit entries for {mf_lbl} — Shift {sh_lbl}.",
                        status=403,
                    )
                if not row_mf and len(assigned_mfs) == 1:
                    e["mf"] = assigned_mfs[0]
                elif row_mf:
                    e["mf"] = normalize_mf_scope_list(row_mf)[0]
                e["shift"] = row_shift if (row_shift in ("A", "B", "C") and shift_matches(assigned_shifts, row_shift)) else assigned_shifts[0]
                e["team_leader"] = actor.get("full_name", "")
            elif role == "SHIFT_SUPERVISOR":
                if has_mf_limit and not mf_matches(assigned_mfs, row_mf):
                    return _json_error(f"Shift Supervisor can only submit entries for {mf_lbl}.", status=403)
                if has_sh_limit and not shift_matches(assigned_shifts, row_shift):
                    return _json_error(f"Shift Supervisor can only submit entries for Shift {sh_lbl}.", status=403)
                if has_sh_limit:
                    e["shift"] = row_shift if (row_shift in ("A", "B", "C") and shift_matches(assigned_shifts, row_shift)) else assigned_shifts[0]
            elif role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and has_mf_limit:
                if not mf_matches(assigned_mfs, row_mf):
                    return _json_error(
                        f"You can only update entries for {mf_lbl}.",
                        status=403,
                    )
        sanitized_entries.append(e)

    try:
        actual_entries = [e for e in sanitized_entries if not e.get("skip_actual")]
        save_res = (
            services.save_shift_actuals(period_ym, actual_entries, actor=actor, user=user_obj)
            if actual_entries
            else {
                "ok": True,
                "saved_count": 0,
                "skipped_locked": 0,
                "skipped_past_day": 0,
                "server_today": get_plant_today_iso(),
            }
        )

        # Atomically persist any inline 4M deviations submitted alongside shift actuals
        saved_4m_count = 0
        dup_4m_count = 0
        dev_errors: List[str] = []
        for e in sanitized_entries:
            dev = e.get("deviation")
            if not isinstance(dev, dict):
                continue
            cat = str(dev.get("category") or "").strip()
            issues = str(dev.get("issues") or "").strip()
            if not cat and not issues:
                continue
            if not issues:
                dev_errors.append(
                    f"{e.get('part') or e.get('name') or 'Item'}: Please enter a brief 4M Reason / Issue description for category \"{cat}\"."
                )
                continue
            entry_dt = str(e.get("date") or save_res["server_today"] or get_plant_today_iso()).strip()
            dev_mf = str(e.get("mf") or (assigned_mfs[0] if len(assigned_mfs) == 1 else "")).strip()
            dev_shift = str(e.get("shift") or (assigned_shifts[0] if len(assigned_shifts) == 1 else "ALL")).strip().upper()
            dev_part = str(e.get("part") or "ALL").strip()
            dev_name = str(e.get("name") or dev_part).strip()
            dev_entry = {
                "Entry_ID": str(dev.get("entry_id") or "").strip(),
                "Deviation_Type": "REPORT_DAY",
                "Key": f"PART::{dev_mf}::{dev_part}",
                "Level": "MF" if dev_part == "ALL" else "PART",
                "Mini Factory": dev_mf,
                "Product Number": dev_part,
                "Product Name": dev_name,
                "4M Category": cat or "Machine",
                "Recoverable": str(dev.get("recoverable") or "Yes"),
                "Issues": issues,
                "Action Taken": str(dev.get("action_taken") or "").strip(),
                "Responsible": str(dev.get("responsible") or actor.get("full_name") or "").strip(),
                "Target Date": str(dev.get("target_date") or entry_dt).strip(),
                "Department": str(dev.get("department") or "Production").strip(),
                "Escalation": str(dev.get("escalation") or "No").strip(),
                "Status": str(dev.get("status") or "Open").strip(),
                "Report_Date": entry_dt,
                "Shift": dev_shift,
                "Entry_Date": entry_dt,
            }
            d_st, d_res = services.save_deviation(
                period_ym, dev_entry, forced_type="REPORT_DAY", actor=actor, user_obj=user_obj
            )
            if d_st == 200 and d_res.get("ok"):
                if d_res.get("duplicate_prevented"):
                    dup_4m_count += 1
                else:
                    saved_4m_count += 1
            else:
                dev_errors.append(f"{dev_part}: {d_res.get('error') or 'Failed to save 4M issue'}")

        if save_res["saved_count"] == 0 and saved_4m_count == 0 and dup_4m_count == 0 and save_res["skipped_past_day"] > 0:
            return _json_error(
                f"Entries can only be added or edited for today ({save_res['server_today']}). "
                "Past or future day entries are locked.",
                status=400,
                skipped_past_day=save_res["skipped_past_day"],
                server_today=save_res["server_today"],
            )

        scoped_payload = services.get_live_dashboard_payload(
            period_ym, safe_user=None if is_open_anon else actor
        )
        actuals_out = (
            scoped_payload.get("team_leader_actuals", [])
            if (not is_open_anon and role in ("TEAM_LEADER", "SHIFT_SUPERVISOR", "PRODUCTION_COORDINATOR", "MF_MANAGER"))
            else services.get_shift_actuals(period_ym)
        )
        return JsonResponse({
            "ok": True,
            "saved_count": save_res["saved_count"],
            "saved_4m_count": saved_4m_count,
            "duplicate_4m_count": dup_4m_count,
            "deviation_errors": dev_errors,
            "skipped_locked": save_res["skipped_locked"],
            "skipped_past_day": save_res["skipped_past_day"],
            "server_today": save_res["server_today"],
            "team_leader_actuals": actuals_out,
            "deviations": scoped_payload.get("deviations", []),
            "report_day_deviations": scoped_payload.get("report_day_deviations", []),
            "payload": scoped_payload,
        })
    except Exception as exc:
        logger.exception("Error in /api/team_leader/save")
        return _json_error(str(exc) or "Failed to save Team Leader shift entries.", status=500)


# ==============================================================================
# INPUT FILES STATUS, MULTI-FILE UPLOAD, DOWNLOAD STREAM & PERMISSIONS
# ==============================================================================
@mis_csrf_policy
def input_files(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, user_obj, actor, is_open_anon = permissions.check_legacy_input_files_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)
    period_ym = _resolve_period(request)
    try:
        status = services.build_input_files_status(
            period_ym,
            user_obj=user_obj,
            safe_user=actor,
            is_open_mode=is_open_anon,
        )
        return JsonResponse(status)
    except Exception as exc:
        logger.exception("Error in /api/input_files")
        return _json_error(str(exc) or "Failed to inspect input files.", status=500)


@mis_csrf_policy
def upload_input_files(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err

    st, err_payload, user_obj, actor, is_open_anon = permissions.check_legacy_input_files_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)

    # RBAC PDF §5: Bulk folder upload is strictly restricted to DATA_ADMIN & PLANT_HEAD
    is_bulk = str(request.POST.get("isBulk") or "").strip().lower() in ("1", "true", "yes")
    if is_bulk and not can_actor_bulk_upload(user_obj, actor, is_open_mode=is_open_anon):
        return _json_error(
            "Access denied: Bulk folder upload is restricted to Data Admin and Plant Head.",
            status=403,
        )

    period_ym = _resolve_period(request)
    uploaded_files = request.FILES.getlist("files")
    if not uploaded_files:
        # Support single-file fallback key "file" as well
        single = request.FILES.get("file")
        if single is not None:
            uploaded_files = [single]

    if not uploaded_files:
        return _json_error("No files provided in upload request.", status=400)
    if len(uploaded_files) > MAX_UPLOAD_FILE_COUNT:
        return _json_error(f"Too many files (max {MAX_UPLOAD_FILE_COUNT}).", status=400)

    rel_paths: List[str] = []
    raw_rel = request.POST.get("relPaths")
    if raw_rel:
        try:
            parsed_rel = json.loads(raw_rel)
            if isinstance(parsed_rel, list):
                rel_paths = [str(p or "") for p in parsed_rel]
        except Exception:
            rel_paths = []
    explicit_subfolder = str(request.POST.get("subfolder") or "").strip()

    raw_items: List[Tuple[str, bytes, str, str]] = []
    for idx, fobj in enumerate(uploaded_files):
        if fobj.size > MAX_UPLOAD_FILE_BYTES:
            return _json_error(
                f"File '{fobj.name}' exceeds the 30 MB per-file size limit.",
                status=400,
            )
        rel_p = rel_paths[idx] if idx < len(rel_paths) else (fobj.name or "")
        raw_items.append((fobj.name or "", fobj.read(), rel_p, explicit_subfolder))

    def perm_checker(matched_pairs: List[Tuple[str, str]]) -> Optional[Tuple[int, Dict[str, Any]]]:
        p_st, p_err, _, _ = permissions.check_upload_slots_access(request, matched_pairs)
        if p_err:
            return p_st or 403, p_err
        return None

    try:
        st, res = services.ingest_uploaded_files(
            period_ym,
            raw_items,
            user=user_obj,
            permission_checker=perm_checker,
        )
        if st != 200:
            return JsonResponse(res, status=st)

        scoped_payload = build_scoped_data_for_user(
            res["full_payload"], None if is_open_anon else actor
        )
        folder_status = services.build_input_files_status(
            period_ym,
            user_obj=user_obj,
            safe_user=actor,
            is_open_mode=is_open_anon,
        )
        return JsonResponse({
            "ok": True,
            "period_ym": res["period_ym"],
            "uploaded_count": res["uploaded_count"],
            "skipped_count": res["skipped_count"],
            "uploaded": res["uploaded"],
            "skipped": res["skipped"],
            "crm_rollover": res["crm_rollover"],
            "folder_status": folder_status,
            "payload": scoped_payload,
        })
    except ValueError as exc:
        return _json_error(str(exc), status=400)
    except Exception as exc:
        logger.exception("Error in /api/upload_input_files")
        return _json_error(str(exc) or "Failed to process uploaded input files.", status=500)


@mis_csrf_policy
def download_input_file(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, user_obj, actor, is_open_anon = permissions.check_legacy_input_files_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)

    period_ym = _resolve_period(request)
    rel = str(request.GET.get("path") or request.GET.get("name") or "").strip()
    if not rel:
        return _json_error("Missing path query parameter.", status=400)

    try:
        upload_rec = services.find_downloadable_upload(period_ym, rel)
    except ValueError as exc:
        return _json_error(str(exc), status=400)

    if upload_rec is None:
        return _json_error("File not found.", status=404)

    # Enforce per-file dataset permission on download (RBAC PDF §5 Legacy API Note)
    if not permissions.actor_can_access_slot(
        user_obj, actor, upload_rec.file_slot, is_open_anon=is_open_anon
    ):
        return _json_error(
            f"Access denied: {actor.get('role_label', '') if actor else 'User'} is not authorized to download this file.",
            status=403,
        )

    try:
        storage = get_mis_storage()
        raw = storage.get_bytes(upload_rec.minio_object_key, bucket=upload_rec.minio_bucket)
        fname = PurePosixPath(upload_rec.original_filename or "download.xlsx").name.replace('"', "")
        resp = HttpResponse(raw, content_type=guess_excel_content_type(fname))
        resp["Content-Disposition"] = f'attachment; filename="{fname}"'
        return resp
    except FileNotFoundError:
        return _json_error("Stored object not found in object storage.", status=404)
    except Exception as exc:
        logger.exception("Error streaming file %s", upload_rec.minio_object_key)
        return _json_error(str(exc) or "Error downloading file.", status=500)


@mis_csrf_policy
def me_permissions(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    return JsonResponse(permissions.get_user_permissions_summary(request))


# ==============================================================================
# DATA HUB APIs (SUPPORTS EXISTING SPA DATA HUB TAB VIA POSTGRESQL + MINIO)
# ==============================================================================
@mis_csrf_policy
def data_hub_catalog(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload = permissions.check_read_access(request)
    if err_payload:
        return JsonResponse(err_payload, status=st)
    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    period_ym = _resolve_period(request)
    try:
        cat = services.get_data_hub_catalog_for_actor(
            period_ym, user_obj=user_obj, safe_user=actor, is_open_mode=is_open_anon
        )
        return JsonResponse({"ok": True, **cat})
    except Exception as exc:
        logger.exception("Error in /api/data-hub/catalog")
        return _json_error(str(exc) or "Failed to load Data Hub catalog.", status=500)


@mis_csrf_policy
def data_hub_dataset(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    if actor is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    period_ym = _resolve_period(request)
    ds_id = str(request.GET.get("id") or "").strip()
    sheet = str(request.GET.get("sheet") or "").strip() or None
    spec = get_dataset_spec(ds_id)
    if not spec:
        return _json_error("Dataset not found.", status=404)
    if not can_actor_edit_dataset(user_obj, actor, ds_id, is_open_mode=is_open_anon):
        return _json_error(
            f"Access denied: {actor.get('role_label', '')} is not authorized to view or edit {spec.title}.",
            status=403,
        )
    try:
        dataset = services.read_data_hub_dataset(period_ym, ds_id, requested_sheet=sheet)
        return JsonResponse({
            "ok": True,
            "canEdit": not bool(spec.upload_only),
            "canUpload": True,
            "uploadOnly": bool(spec.upload_only),
            "dataset": dataset,
        })
    except Exception as exc:
        logger.exception("Error in /api/data-hub/dataset")
        return _json_error(str(exc) or "Failed to read dataset.", status=500)


@mis_csrf_policy
def data_hub_dataset_save(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    if actor is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err
    period_ym = _resolve_period(request, body)
    ds_id = str(body.get("id") or "").strip()
    spec = get_dataset_spec(ds_id)
    if not spec:
        return _json_error("Dataset not found.", status=404)
    if not can_actor_edit_dataset(user_obj, actor, ds_id, is_open_mode=is_open_anon):
        return _json_error(
            f"Access denied: {actor.get('role_label', '')} cannot modify {spec.title}.",
            status=403,
        )
    if spec.upload_only:
        return _json_error(f"{spec.title} is updated via Excel upload (.xls / .xlsx) only.", status=400)
    rows = body.get("rows") if isinstance(body.get("rows"), list) else []
    if len(rows) > 5000:
        return _json_error("Too many rows in one save request (max 5000).", status=400)

    sheet = str(body.get("sheet") or "").strip() or None
    date_cols = body.get("dateCols") if isinstance(body.get("dateCols"), list) else None
    mode = "replace" if body.get("mode") == "replace" else "upsert"

    try:
        res = services.save_data_hub_dataset(
            period_ym,
            ds_id,
            rows,
            user=user_obj,
            actor=actor,
            sheet=sheet,
            date_cols=[str(d) for d in date_cols] if date_cols else None,
            mode=mode,
        )
        scoped_payload = build_scoped_data_for_user(
            res["full_payload"],
            None if is_open_anon else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        catalog = services.get_data_hub_catalog_for_actor(
            period_ym, user_obj=user_obj, safe_user=actor, is_open_mode=is_open_anon
        )
        return JsonResponse({
            "ok": True,
            "saved_count": res["saved_count"],
            "crm_rollover": res["crm_rollover"],
            "dataset": res["dataset"],
            "catalog": catalog,
            "payload": scoped_payload,
        })
    except ValueError as exc:
        return _json_error(str(exc), status=400)
    except Exception as exc:
        logger.exception("Error in /api/data-hub/dataset/save")
        return _json_error(str(exc) or "Failed to save dataset.", status=500)


@mis_csrf_policy
def data_hub_template(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    if actor is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    period_ym = _resolve_period(request)
    ds_id = str(request.GET.get("id") or "").strip()
    spec = get_dataset_spec(ds_id)
    if not spec:
        return _json_error("Dataset not found.", status=404)
    if not can_actor_edit_dataset(user_obj, actor, ds_id, is_open_mode=is_open_anon):
        return _json_error(
            f"Access denied: {actor.get('role_label', '')} is not authorized to access {spec.file_name}.",
            status=403,
        )
    try:
        fname, raw = services.build_data_hub_template(period_ym, ds_id)
        safe_fn = fname.replace('"', "").replace("\r", "").replace("\n", "")
        resp = HttpResponse(
            raw,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = f'attachment; filename="{safe_fn}"'
        return resp
    except Exception as exc:
        logger.exception("Error in /api/data-hub/template")
        return _json_error(str(exc) or "Failed to generate template.", status=500)


@mis_csrf_policy
def data_hub_upload(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    user_obj, actor, _, is_open_anon = permissions.get_request_actor(request)
    if actor is None:
        return _json_error("Authentication required. Please sign in.", status=401)
    period_ym = _resolve_period(request)
    ds_id = str(request.POST.get("id") or request.GET.get("id") or "").strip()
    spec = get_dataset_spec(ds_id)
    if not spec:
        return _json_error("Dataset not found.", status=404)
    if not can_actor_edit_dataset(user_obj, actor, ds_id, is_open_mode=is_open_anon):
        return _json_error(
            f"Access denied: {actor.get('role_label', '')} cannot upload {spec.file_name}.",
            status=403,
        )

    up_file = request.FILES.get("file")
    if up_file is None or up_file.size == 0:
        return _json_error("Please select a valid Excel or CSV file.", status=400)
    if up_file.size > MAX_UPLOAD_FILE_BYTES:
        return _json_error("Uploaded file exceeds 30 MB limit.", status=400)
    ext = PurePosixPath(up_file.name or "").suffix.lower()
    if ext not in ALLOWED_EXCEL_EXTS:
        return _json_error("Only .xlsx, .xls, .xlsm, or .csv files are accepted.", status=400)

    try:
        st, res = services.upload_data_hub_file(
            period_ym, ds_id, up_file.name, up_file.read(), user=user_obj, actor=actor
        )
        if st != 200:
            return JsonResponse(res, status=st)

        scoped_payload = build_scoped_data_for_user(
            res["full_payload"],
            None if is_open_anon else actor,
            biometric_summary_provider=lambda mf: services.build_biometric_summary(period_ym, mf_filter=mf),
        )
        dataset = services.read_data_hub_dataset(period_ym, ds_id)
        catalog = services.get_data_hub_catalog_for_actor(
            period_ym, user_obj=user_obj, safe_user=actor, is_open_mode=is_open_anon
        )
        out_resp: Dict[str, Any] = {
            "ok": True,
            "file_name": res["file_name"],
            "crm_rollover": res["crm_rollover"],
            "dataset": dataset,
            "catalog": catalog,
            "payload": scoped_payload,
        }
        if "biometric_summary" in res:
            out_resp["biometric_summary"] = res["biometric_summary"]
        return JsonResponse(out_resp)
    except ValueError as exc:
        return _json_error(str(exc), status=400)
    except Exception as exc:
        logger.exception("Error in /api/data-hub/upload")
        return _json_error(str(exc) or "Failed to upload Excel file.", status=500)


# ==============================================================================
# BIOMETRIC MANPOWER & ABSENTEEISM v2 APIs
# ==============================================================================
@mis_csrf_policy
def biometric_manpower_get(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, _u, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_READ_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    period_ym = _resolve_period(request)
    try:
        return JsonResponse(services.build_biometric_payload_for_user(period_ym, actor))
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower")
        return _json_error(str(exc) or "Failed to load biometric manpower data.", status=500)


@mis_csrf_policy
def biometric_manpower_upload(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_UPLOAD_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)

    period_ym = _resolve_period(request)
    up_file = request.FILES.get("file")
    if up_file is None or up_file.size == 0:
        return _json_error("Please select an Excel file (.xlsx or .xls) to upload.", status=400)
    if up_file.size > MAX_UPLOAD_FILE_BYTES:
        return _json_error("Uploaded file exceeds 30 MB limit.", status=400)

    ext = PurePosixPath(up_file.name or "").suffix.lower()
    if ext not in (".xlsx", ".xls"):
        return _json_error("Only .xlsx and .xls biometric attendance files are supported.", status=400)

    raw_src = str(request.POST.get("source_type") or "").strip().upper()
    low_name = (up_file.name or "").lower()
    source_type = (
        "CONTRACT"
        if raw_src == "CONTRACT" or (not raw_src and ("clms" in low_name or "attendancec" in low_name))
        else "DIRECT"
    )

    try:
        res_st, res = services.ingest_biometric_upload(
            period_ym, up_file.name, up_file.read(), source_type, actor=actor, user=user_obj
        )
        if res_st != 200:
            return JsonResponse(res, status=res_st)
        return JsonResponse({
            "ok": True,
            "source_type": res["source_type"],
            "filename": res["filename"],
            "saved_batch": res["saved_batch"],
            "parse_summary": res["parse_summary"],
            "data": services.build_biometric_payload_for_user(period_ym, actor),
        })
    except ValueError as exc:
        return _json_error(str(exc), status=400)
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/upload")
        return _json_error(str(exc) or "Failed to ingest biometric workbook.", status=500)


@mis_csrf_policy
def biometric_line_manager_map_get(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("GET",))
    if err:
        return err
    st, err_payload, _, _ = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_READ_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    period_ym = _resolve_period(request)
    return JsonResponse({
        "ok": True,
        "entries": services.get_line_manager_map(),
        "discovered": services.get_discovered_line_managers(period_ym),
    })


@mis_csrf_policy
def biometric_line_manager_map_save(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_UPLOAD_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    raw_entries = body.get("entries") if isinstance(body.get("entries"), list) else []
    actor_label = f"{(actor or {}).get('full_name', '')} ({(actor or {}).get('username', '')})".strip()
    try:
        saved = services.save_line_manager_mappings(raw_entries, actor_name=actor_label, user=user_obj)
        reapplied = services.reapply_line_manager_map_for_period(period_ym)
        ds_id = str(body.get("dataset_id") or "bio_direct").strip()
        dataset = (
            services.read_data_hub_dataset(period_ym, ds_id)
            if ds_id in ("bio_direct", "bio_contract")
            else None
        )
        return JsonResponse({
            "ok": True,
            "saved_count": saved["saved"],
            "removed_count": saved["removed"],
            "entries": saved["entries"],
            "discovered": services.get_discovered_line_managers(period_ym),
            "reapplied": reapplied,
            "dataset": dataset,
            "data": services.build_biometric_payload_for_user(period_ym, actor),
        })
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/line-manager-map/save")
        return _json_error(str(exc) or "Failed to save line manager mapping.", status=500)


@mis_csrf_policy
def biometric_line_manager_map_delete(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, _user_obj, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_UPLOAD_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    key = str(body.get("line_manager_key") or "").strip()
    try:
        del_res = services.delete_line_manager_mapping(key)
        if not del_res.get("ok"):
            return JsonResponse(del_res, status=400)
        reapplied = services.reapply_line_manager_map_for_period(period_ym)
        ds_id = str(body.get("dataset_id") or "bio_direct").strip()
        dataset = (
            services.read_data_hub_dataset(period_ym, ds_id)
            if ds_id in ("bio_direct", "bio_contract")
            else None
        )
        return JsonResponse({
            "ok": True,
            "entries": del_res["entries"],
            "discovered": services.get_discovered_line_managers(period_ym),
            "reapplied": reapplied,
            "dataset": dataset,
            "data": services.build_biometric_payload_for_user(period_ym, actor),
        })
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/line-manager-map/delete")
        return _json_error(str(exc) or "Failed to delete line manager mapping.", status=500)


@mis_csrf_policy
def biometric_manpower_followup(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, user_obj, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_FOLLOWUP_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    role = str((actor or {}).get("role") or "").upper()
    assigned_mfs = normalize_mf_scope_list((actor or {}).get("assigned_mf"), (actor or {}).get("assigned_mfs"))
    mapped_mf = str(body.get("mapped_mf") or "").strip()

    if role in ("PRODUCTION_COORDINATOR", "MF_MANAGER") and mapped_mf and "ALL" not in assigned_mfs:
        if not mf_matches(assigned_mfs, mapped_mf):
            return _json_error(f"Cannot update follow-up outside {','.join(assigned_mfs)}.", status=403)

    try:
        fu_st, res = services.save_biometric_followup(
            period_ym,
            {
                **body,
                "mapped_mf": mapped_mf,
                "updated_by": f"{(actor or {}).get('full_name', '')} ({(actor or {}).get('role_label', '')})".strip(),
            },
            user=user_obj,
        )
        return JsonResponse(res, status=fu_st)
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/followup")
        return _json_error(str(exc) or "Failed to save follow-up note.", status=500)


@mis_csrf_policy
def biometric_manpower_clear(request: HttpRequest) -> JsonResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, _user_obj, actor = permissions.check_plant_roles(request, ("DATA_ADMIN",))
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    src = str(body.get("source_type") or "").strip().upper() or None
    try:
        cleared = services.clear_biometric_source(period_ym, source_type=src)
        return JsonResponse({**cleared, "data": services.build_biometric_payload_for_user(period_ym, actor)})
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/clear")
        return _json_error(str(exc) or "Failed to clear biometric records.", status=500)


@mis_csrf_policy
def biometric_manpower_export_xlsx(request: HttpRequest) -> HttpResponse:
    err = _method_guard(request, ("POST",))
    if err:
        return err
    st, err_payload, _user_obj, actor = permissions.check_plant_roles(
        request, permissions.BIOMETRIC_READ_ROLES
    )
    if err_payload:
        return JsonResponse(err_payload, status=st)
    body, parse_err = _parse_json_body(request)
    if parse_err:
        return parse_err

    period_ym = _resolve_period(request, body)
    start_date = str(body.get("start_date") or "").strip()
    end_date = str(body.get("end_date") or "").strip()
    workforce = str(body.get("workforce") or "ALL").strip().upper()
    mf_filter = str(body.get("mf") or "ALL").strip()

    try:
        payload = services.build_biometric_payload_for_user(period_ym, actor)
        filtered = []
        for r in payload.get("records") or []:
            if start_date and r.get("attendance_date", "") < start_date:
                continue
            if end_date and r.get("attendance_date", "") > end_date:
                continue
            if workforce in ("DIRECT", "CONTRACT") and r.get("source_type") != workforce:
                continue
            if mf_filter and mf_filter != "ALL" and r.get("mapped_mf", "").lower() != mf_filter.lower():
                continue
            filtered.append(r)

        active_dates = sorted({r["attendance_date"] for r in filtered if r.get("attendance_date")})
        working_days = max(
            1,
            sum(
                1 for d in active_dates
                if any(
                    r.get("attendance_date") == d and r.get("attendance_status") not in ("WO", "SCHEDULED")
                    for r in filtered
                )
            ),
        )
        mfs_to_export = [mf_filter] if (mf_filter and mf_filter != "ALL") else list(payload.get("allowed_mfs") or [])
        plan_by_mf = payload.get("plan_by_mf") or {}

        mf_rows: List[Dict[str, Any]] = []
        for mf in mfs_to_export:
            rows_mf = [r for r in filtered if r.get("mapped_mf", "").lower() == mf.lower()]
            stats = compute_absenteeism_stats(rows_mf)
            plan_daily = float(plan_by_mf.get(mf, 0) or 0)
            avg_eq = round1(stats["shift_eq_total"] / working_days)
            avg_heads = round1(stats["physical_present"] / working_days)
            avg_direct = round1(stats["direct_eq"] / working_days)
            avg_contract = round1(stats["contract_eq"] / working_days)
            mf_rows.append({
                "mf": mf,
                "plan": plan_daily,
                "actual_eq": avg_eq,
                "physical_present": avg_heads,
                "direct_eq": avg_direct,
                "contract_eq": avg_contract,
                "delta_eq": round1(avg_eq - plan_daily),
                "fulfillment_pct": round1((avg_eq / plan_daily) * 100.0) if plan_daily > 0 else 0.0,
                "eq_shift_a": round1(stats["shift_eq_a"] / working_days),
                "eq_shift_b": round1(stats["shift_eq_b"] / working_days),
                "eq_shift_c": round1(stats["shift_eq_c"] / working_days),
                "shift_12h_count": stats["shift_12h_count"],
                "absent_total": stats["absent_total"],
                "absenteeism_pct": stats["absenteeism_pct"],
            })

        emp_summaries = compute_employee_summaries(filtered)
        raw_bytes = build_formatted_biometric_excel_bytes(
            mf_rows,
            emp_summaries,
            payload.get("followups") or {},
            period_label=format_period_label(period_ym),
            date_range_label=(
                f"{start_date} to {end_date} ({working_days} day(s))"
                if (start_date and end_date)
                else f"{working_days} working day(s)"
            ),
            workforce_filter="Direct + Contract (Blue Collar)" if workforce == "ALL" else workforce,
            exported_by=f"{(actor or {}).get('full_name', '')} ({(actor or {}).get('role_label', '')})".strip(),
        )
        resp = HttpResponse(
            raw_bytes,
            content_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        )
        resp["Content-Disposition"] = f'attachment; filename="Biometric_Manpower_{period_ym}.xlsx"'
        return resp
    except Exception as exc:
        logger.exception("Error in /api/biometric-manpower/export-xlsx")
        return _json_error(str(exc) or "Failed to generate Excel export.", status=500)


@mis_csrf_policy
def api_not_found(request: HttpRequest) -> JsonResponse:
    return _json_error("API route not found.", status=404)
