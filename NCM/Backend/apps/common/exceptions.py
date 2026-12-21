import logging
from rest_framework.views import exception_handler as drf_exception_handler

from apps.common.services import get_client_ip, log_audit

logger = logging.getLogger("apps.common.security")


def ncm_exception_handler(exc, context):
    """Wrap DRF's exception handler to emit structured logs and AuditLog rows for denied attempts."""
    response = drf_exception_handler(exc, context)
    if response is None:
        return None

    if response.status_code in (401, 403, 429):
        request = context.get("request")
        user = getattr(request, "user", None) if request is not None else None
        is_auth = bool(user and getattr(user, "is_authenticated", False))
        actor_id = int(getattr(user, "user_id", getattr(user, "id", 0)) or 0) if is_auth else 0
        actor_username = str(getattr(user, "username", "") or "anonymous") if is_auth else "anonymous"
        plant_id = str(getattr(user, "plant_id", "") or "") if is_auth else ""
        path = request.path[:100] if request is not None else "unknown"
        method = request.method if request is not None else ""
        ip = get_client_ip(request) if request is not None else None

        action_map = {
            401: "AUTH_FAILED",
            403: "ACCESS_DENIED",
            429: "RATE_LIMITED",
        }
        action = action_map[response.status_code]

        logger.warning(
            "Security event %s on %s %s (status=%s, user_id=%s)",
            action,
            method,
            path,
            response.status_code,
            actor_id,
            extra={
                "user_id": actor_id,
                "plant_id": plant_id,
                "path": path,
                "method": method,
                "status_code": response.status_code,
            },
        )

        # Avoid duplicate audit entry if the service already recorded SIGNOFF_PIN_FAILED
        if not (
            response.status_code == 403
            and path.endswith("/signoff/")
            and isinstance(response.data, dict)
            and "remaining_attempts" in response.data
        ):
            try:
                log_audit(
                    entity_type="Security",
                    entity_id=path,
                    action=action,
                    actor_id=actor_id,
                    actor_username=actor_username,
                    after={
                        "method": method,
                        "status_code": response.status_code,
                        "detail": str(response.data),
                    },
                    ip=ip,
                )
            except Exception:
                logger.exception("Failed to persist security AuditLog entry.")

    return response
