from datetime import timedelta
import boto3
from botocore.config import Config as BotoConfig
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.db import IntegrityError, connections, transaction
from django.utils import timezone
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from apps.common.models import AuditLog, NcmRoleAssignment, NcmSignoffPin

PIN_MAX_FAILURES = 5
PIN_LOCKOUT_MINUTES = 15


class PinLockedError(APIException):
    status_code = 423
    default_detail = "Sign-off PIN is locked for 15 minutes after too many failed attempts."
    default_code = "pin_locked"


class InvalidPinError(APIException):
    status_code = 400
    default_detail = "Invalid sign-off PIN."
    default_code = "invalid_pin"


def get_client_ip(request) -> str | None:
    if request is None:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip() or None
    remote = request.META.get("REMOTE_ADDR")
    return str(remote).strip() if remote else None


def log_audit(
    *,
    entity_type: str,
    entity_id: str | int,
    action: str,
    actor_id: int,
    actor_username: str,
    before: dict | None = None,
    after: dict | None = None,
    ip: str | None = None,
) -> AuditLog:
    """Append an immutable audit log entry."""
    return AuditLog.objects.create(
        entity_type=entity_type,
        entity_id=str(entity_id),
        action=action,
        actor_id=actor_id,
        actor_username=actor_username,
        before=before,
        after=after,
        ip=ip,
    )


def _assignment_snapshot(obj: NcmRoleAssignment) -> dict:
    return {
        "id": obj.id,
        "user_id": obj.user_id,
        "username": obj.username,
        "ncm_role": obj.ncm_role,
        "plant_id": obj.plant_id,
        "badge_id": obj.badge_id,
        "department": obj.department,
        "active": obj.active,
    }


def _enforce_admin_plant_scope(
    *,
    target_plant_id: str,
    actor_plant_id: str,
    is_superadmin: bool,
) -> None:
    if is_superadmin:
        return
    if actor_plant_id and str(target_plant_id) != str(actor_plant_id):
        raise PermissionDenied("Admins can only manage role assignments within their own plant.")


def create_role_assignment(
    *,
    data: dict,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
) -> NcmRoleAssignment:
    _enforce_admin_plant_scope(
        target_plant_id=data["plant_id"],
        actor_plant_id=actor_plant_id,
        is_superadmin=is_superadmin,
    )
    try:
        with transaction.atomic():
            obj = NcmRoleAssignment.objects.create(**data)
            log_audit(
                entity_type="NcmRoleAssignment",
                entity_id=obj.id,
                action="CREATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=None,
                after=_assignment_snapshot(obj),
                ip=ip,
            )
            return obj
    except IntegrityError as exc:
        raise ValidationError(
            {"non_field_errors": ["A role assignment already exists for this user and plant."]}
        ) from exc


def update_role_assignment(
    *,
    assignment_id: int,
    data: dict,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
) -> NcmRoleAssignment:
    try:
        with transaction.atomic():
            obj = NcmRoleAssignment.objects.select_for_update().get(pk=assignment_id)
            _enforce_admin_plant_scope(
                target_plant_id=obj.plant_id,
                actor_plant_id=actor_plant_id,
                is_superadmin=is_superadmin,
            )
            if "plant_id" in data:
                _enforce_admin_plant_scope(
                    target_plant_id=data["plant_id"],
                    actor_plant_id=actor_plant_id,
                    is_superadmin=is_superadmin,
                )
            before = _assignment_snapshot(obj)
            for field, value in data.items():
                setattr(obj, field, value)
            obj.save()
            log_audit(
                entity_type="NcmRoleAssignment",
                entity_id=obj.id,
                action="UPDATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=before,
                after=_assignment_snapshot(obj),
                ip=ip,
            )
            return obj
    except IntegrityError as exc:
        raise ValidationError(
            {"non_field_errors": ["A role assignment already exists for this user and plant."]}
        ) from exc


def delete_role_assignment(
    *,
    assignment_id: int,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
) -> None:
    with transaction.atomic():
        obj = NcmRoleAssignment.objects.select_for_update().get(pk=assignment_id)
        _enforce_admin_plant_scope(
            target_plant_id=obj.plant_id,
            actor_plant_id=actor_plant_id,
            is_superadmin=is_superadmin,
        )
        before = _assignment_snapshot(obj)
        entity_id = obj.id
        obj.delete()
        log_audit(
            entity_type="NcmRoleAssignment",
            entity_id=entity_id,
            action="DELETE",
            actor_id=actor_id,
            actor_username=actor_username,
            before=before,
            after=None,
            ip=ip,
        )


def _validate_pin_value(pin: str, field_name: str = "new_pin") -> str:
    if not isinstance(pin, str):
        raise ValidationError({field_name: "PIN must be a string."})
    cleaned = pin.strip()
    if len(cleaned) < 4 or len(cleaned) > 32 or any(ch.isspace() for ch in cleaned):
        raise ValidationError(
            {field_name: "PIN must be 4 to 32 non-whitespace characters."}
        )
    return cleaned


def set_or_change_signoff_pin(
    *,
    user_id: int,
    username: str,
    new_pin: str,
    current_pin: str | None = None,
    ip: str | None = None,
) -> tuple[NcmSignoffPin, bool]:
    """Set initial PIN or change existing PIN. Locks for 15 min after 5 bad current PINs."""
    validated_new_pin = _validate_pin_value(new_pin, field_name="new_pin")
    now = timezone.now()
    error_info: tuple[str, object] | None = None
    created = False

    with transaction.atomic():
        pin_obj = NcmSignoffPin.objects.select_for_update().filter(user_id=user_id).first()
        if pin_obj is None:
            pin_obj = NcmSignoffPin.objects.create(
                user_id=user_id,
                pin_hash=make_password(validated_new_pin),
            )
            created = True
            log_audit(
                entity_type="NcmSignoffPin",
                entity_id=user_id,
                action="PIN_SET",
                actor_id=user_id,
                actor_username=username,
                after={"configured": True},
                ip=ip,
            )
        elif pin_obj.locked_until and pin_obj.locked_until > now:
            error_info = ("locked", pin_obj.locked_until)
        elif not current_pin:
            error_info = ("missing_current", None)
        elif not check_password(current_pin, pin_obj.pin_hash):
            pin_obj.failed_attempts += 1
            if pin_obj.failed_attempts >= PIN_MAX_FAILURES:
                pin_obj.locked_until = now + timedelta(minutes=PIN_LOCKOUT_MINUTES)
            pin_obj.save(update_fields=["failed_attempts", "locked_until", "updated_at"])
            log_audit(
                entity_type="NcmSignoffPin",
                entity_id=user_id,
                action="PIN_CHANGE_FAILED",
                actor_id=user_id,
                actor_username=username,
                after={
                    "failed_attempts": pin_obj.failed_attempts,
                    "locked_until": (
                        pin_obj.locked_until.isoformat() if pin_obj.locked_until else None
                    ),
                },
                ip=ip,
            )
            if pin_obj.locked_until and pin_obj.locked_until > now:
                error_info = ("locked", pin_obj.locked_until)
            else:
                error_info = ("invalid", PIN_MAX_FAILURES - pin_obj.failed_attempts)
        else:
            pin_obj.pin_hash = make_password(validated_new_pin)
            pin_obj.failed_attempts = 0
            pin_obj.locked_until = None
            pin_obj.save(
                update_fields=["pin_hash", "failed_attempts", "locked_until", "updated_at"]
            )
            log_audit(
                entity_type="NcmSignoffPin",
                entity_id=user_id,
                action="PIN_CHANGED",
                actor_id=user_id,
                actor_username=username,
                after={"configured": True},
                ip=ip,
            )

    if error_info is not None:
        kind, extra = error_info
        if kind == "locked":
            raise PinLockedError(
                detail={
                    "detail": "Sign-off PIN is locked due to too many failed attempts.",
                    "locked_until": extra.isoformat() if extra else None,
                }
            )
        if kind == "missing_current":
            raise ValidationError(
                {"current_pin": "Current PIN is required to change an existing PIN."}
            )
        raise InvalidPinError(
            detail={
                "detail": "Current PIN is incorrect.",
                "remaining_attempts": extra,
            }
        )

    return pin_obj, created


def verify_signoff_pin(
    *,
    user_id: int,
    username: str,
    raw_pin: str,
    ip: str | None = None,
) -> bool:
    """Verify a user's sign-off PIN, locking for 15 minutes after 5 consecutive failures."""
    if not raw_pin:
        raise ValidationError({"pin": "PIN is required."})

    now = timezone.now()
    error_info: tuple[str, object] | None = None

    with transaction.atomic():
        pin_obj = NcmSignoffPin.objects.select_for_update().filter(user_id=user_id).first()
        if pin_obj is None:
            error_info = ("not_configured", None)
        elif pin_obj.locked_until and pin_obj.locked_until > now:
            error_info = ("locked", pin_obj.locked_until)
        elif check_password(raw_pin, pin_obj.pin_hash):
            if pin_obj.failed_attempts != 0 or pin_obj.locked_until is not None:
                pin_obj.failed_attempts = 0
                pin_obj.locked_until = None
                pin_obj.save(update_fields=["failed_attempts", "locked_until", "updated_at"])
            log_audit(
                entity_type="NcmSignoffPin",
                entity_id=user_id,
                action="PIN_VERIFIED",
                actor_id=user_id,
                actor_username=username,
                ip=ip,
            )
        else:
            pin_obj.failed_attempts += 1
            if pin_obj.failed_attempts >= PIN_MAX_FAILURES:
                pin_obj.locked_until = now + timedelta(minutes=PIN_LOCKOUT_MINUTES)
            pin_obj.save(update_fields=["failed_attempts", "locked_until", "updated_at"])
            log_audit(
                entity_type="NcmSignoffPin",
                entity_id=user_id,
                action="PIN_VERIFY_FAILED",
                actor_id=user_id,
                actor_username=username,
                after={
                    "failed_attempts": pin_obj.failed_attempts,
                    "locked_until": (
                        pin_obj.locked_until.isoformat() if pin_obj.locked_until else None
                    ),
                },
                ip=ip,
            )
            if pin_obj.locked_until and pin_obj.locked_until > now:
                error_info = ("locked", pin_obj.locked_until)
            else:
                error_info = ("invalid", PIN_MAX_FAILURES - pin_obj.failed_attempts)

    if error_info is not None:
        kind, extra = error_info
        if kind == "not_configured":
            raise ValidationError({"pin": "No sign-off PIN configured for this user."})
        if kind == "locked":
            raise PinLockedError(
                detail={
                    "detail": "Sign-off PIN is locked due to too many failed attempts.",
                    "locked_until": extra.isoformat() if extra else None,
                }
            )
        raise InvalidPinError(
            detail={
                "detail": "Invalid sign-off PIN.",
                "remaining_attempts": extra,
            }
        )

    return True


def check_health() -> dict:
    """Check PostgreSQL and MinIO connectivity for the readiness/health endpoint."""
    db_status = "ok"
    storage_status = "ok"

    try:
        with connections["default"].cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except Exception:
        db_status = "error"

    from apps.common.storage import resolve_ncm_minio_endpoint

    try:
        endpoint_url = resolve_ncm_minio_endpoint(force=True)
        s3_client = boto3.client(
            "s3",
            endpoint_url=endpoint_url,
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_S3_REGION_NAME,
            use_ssl=settings.AWS_S3_USE_SSL,
            verify=settings.AWS_S3_VERIFY,
            config=BotoConfig(
                s3={"addressing_style": settings.AWS_S3_ADDRESSING_STYLE},
                connect_timeout=2,
                read_timeout=2,
                retries={"max_attempts": 1},
            ),
        )
        s3_client.head_bucket(Bucket=settings.AWS_STORAGE_BUCKET_NAME)
    except Exception:
        storage_status = "error"

    overall = "ok" if db_status == "ok" and storage_status == "ok" else "degraded"
    return {
        "status": overall,
        "module": "ncm",
        "db": db_status,
        "storage": storage_status,
    }
