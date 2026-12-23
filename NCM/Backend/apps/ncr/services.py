import base64
import binascii
from datetime import timezone as dt_timezone
import hashlib
import hmac
import json
import re
import secrets
import uuid
from decimal import Decimal
from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import IntegrityError, transaction
from django.db.models import Case, Q, When
from django.http import Http404
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import APIException, PermissionDenied, ValidationError

from apps.alerts.services import emit_notification
from apps.common.context import NcmContext
from apps.common.models import NcmRole
from apps.common.services import InvalidPinError, log_audit, verify_signoff_pin
from apps.masterdata.models import (
    MaterialMasterItem,
    MinifactoryLine,
    PlantSite,
    ProductCategory,
)
from apps.ncr.models import (
    CapaYearCounter,
    CftMessage,
    DefectCategory,
    ExitRecord,
    FinalDisposition,
    GateEvent,
    GateEventOutcome,
    GatePassYearCounter,
    InspectionRecord,
    NcmCftMeeting,
    NcmItem,
    NcmStatus,
    NcrYearCounter,
    QaDecision,
    QualitySignOff,
    SeverityLevel,
)
from apps.ncr.scoping import require_assigned_cft_member


class DuplicateOpenNcrError(APIException):
    status_code = 409
    default_detail = "An open NCR already exists for this serial number."
    default_code = "duplicate_open_ncr"


class InvalidTransitionError(APIException):
    status_code = 409
    default_detail = "Invalid NCR workflow transition."
    default_code = "invalid_transition"


class StaleVersionError(APIException):
    status_code = 409
    default_detail = "NCR item was modified concurrently (stale version)."
    default_code = "stale_version"


# Single authoritative NCR state-machine transition table
ALLOWED_TRANSITIONS: dict[str, set[str]] = {
    NcmStatus.INWARD_LOGGED: {NcmStatus.INSPECTION_ACTIVE, NcmStatus.CFT_IN_REVIEW},
    NcmStatus.INSPECTION_ACTIVE: {NcmStatus.CFT_IN_REVIEW, NcmStatus.PENDING_QA_SIGNOFF},
    NcmStatus.CFT_IN_REVIEW: {NcmStatus.PENDING_QA_SIGNOFF},
    NcmStatus.PENDING_QA_SIGNOFF: {
        NcmStatus.QA_APPROVED,
        NcmStatus.QA_REJECTED,
        NcmStatus.QA_HOLD,
        NcmStatus.CFT_IN_REVIEW,
    },
    NcmStatus.QA_HOLD: {
        NcmStatus.QA_APPROVED,
        NcmStatus.QA_REJECTED,
        NcmStatus.CFT_IN_REVIEW,
    },
    NcmStatus.QA_APPROVED: {NcmStatus.CLEARED_AND_ISSUED},
    NcmStatus.QA_REJECTED: set(),
    NcmStatus.CLEARED_AND_ISSUED: set(),
}


def _lock_and_check_item(
    *,
    item_pk: int,
    ctx: NcmContext,
    expected_version: int | None,
) -> NcmItem:
    item = get_object_or_404(
        NcmItem.objects.select_for_update(),
        pk=item_pk,
        active=True,
    )
    if not ctx.is_superadmin and str(item.plant_id) != str(ctx.plant_id):
        raise PermissionDenied("Cannot modify an NCR from another plant.")
    if expected_version is not None and item.version != expected_version:
        raise StaleVersionError(
            detail={
                "detail": (
                    f"Stale version for {item.ncr_number}: "
                    f"expected {expected_version}, current is {item.version}."
                ),
                "expected_version": expected_version,
                "current_version": item.version,
            }
        )
    return item


def _transition_status(item: NcmItem, target_status: str) -> str:
    allowed = ALLOWED_TRANSITIONS.get(item.status, set())
    if target_status not in allowed:
        raise InvalidTransitionError(
            detail={
                "detail": (
                    f"Cannot transition {item.ncr_number} from "
                    f"'{item.status}' to '{target_status}'."
                ),
                "current_status": item.status,
                "target_status": target_status,
                "allowed_targets": sorted(allowed),
            }
        )
    previous_status = item.status
    item.status = target_status
    item.version += 1
    return previous_status


def _extract_digits(text: str) -> str:
    return "".join(ch for ch in text if ch.isdigit())


def parse_qr_payload(raw: str, default_plant_id: str = "plant-1") -> dict:
    """Port of parseScannedQrString from src/utils/qrHelper.ts without Math.random."""
    trimmed = (raw or "").strip()
    if not trimmed:
        raise ValidationError({"qr_code": "QR payload cannot be empty."})

    # 1. JSON formatted QR codes
    if trimmed.startswith("{") and trimmed.endswith("}"):
        try:
            data = json.loads(trimmed)
            if isinstance(data, dict):
                return {
                    "serial_number": str(
                        data.get("serialNumber")
                        or data.get("sn")
                        or f"SN-{secrets.token_hex(3).upper()}"
                    ).strip(),
                    "part_number": str(
                        data.get("partNumber") or data.get("pn") or "PN-UNKNOWN"
                    )
                    .strip()
                    .upper(),
                    "part_name": str(
                        data.get("partName")
                        or data.get("name")
                        or "Component Assembly"
                    ).strip(),
                    "lot_batch": str(
                        data.get("lotBatch")
                        or data.get("lot")
                        or f"LOT-{timezone.now().year}-{secrets.token_hex(2).upper()}"
                    ).strip(),
                    "plant_id": str(
                        data.get("plantId") or data.get("plant_id") or default_plant_id
                    ).strip(),
                    "line_id": str(
                        data.get("lineId") or data.get("line_id") or "line-mf01"
                    ).strip(),
                    "defect_category": data.get("defectCategory")
                    or data.get("defect_category"),
                    "defect_description": data.get("defectDescription")
                    or data.get("defect_description"),
                    "severity": data.get("severity") or SeverityLevel.MAJOR,
                    "raw_string": raw,
                }
        except (ValueError, TypeError):
            pass

    # 2. Pipe/colon delimited QR formats:
    #    e.g. "VORTEX:SN-88219:PN-STATOR-80:LOT-04B:PLANT1:MF02"
    #    or   "VORTEX:SN-44910:HV-7700-B:LOT-24A:FAC01:MF06:POROSITY_STAGNANT"
    if ":" in trimmed or "|" in trimmed:
        delimiter = "|" if "|" in trimmed else ":"
        parts = [p.strip() for p in trimmed.split(delimiter) if p.strip()]

        sn = ""
        pn = ""
        lot = ""
        plant = default_plant_id or "plant-1"
        line = "line-mf01"
        unmatched: list[str] = []

        for part in parts:
            upper = part.upper()
            if upper in ("VORTEX", "KSPG", "NCM"):
                continue
            if upper.startswith("SN-") or upper.startswith("SN:"):
                sn = f"SN-{re.sub(r'^SN[-:]', '', part, flags=re.IGNORECASE)}"
            elif upper.startswith("PN-") or upper.startswith("PN:"):
                pn = f"PN-{re.sub(r'^PN[-:]', '', part, flags=re.IGNORECASE)}".upper()
            elif upper.startswith("LOT-") or upper.startswith("LOT:"):
                lot = f"LOT-{re.sub(r'^LOT[-:]', '', part, flags=re.IGNORECASE)}"
            elif upper.startswith("PLANT") or upper.startswith("FAC"):
                digits = _extract_digits(upper)
                plant = f"plant-{int(digits)}" if digits else (default_plant_id or "plant-1")
            elif upper.startswith("MF") or upper.startswith("LINE"):
                digits = _extract_digits(upper)
                line = f"line-mf{int(digits):02d}" if digits else "line-mf01"
            else:
                unmatched.append(part)

        # Support bare material codes like HV-7700-B or PA-8840-E when no PN- prefix exists
        if not pn and unmatched:
            for candidate in unmatched:
                if re.match(r"^[A-Z0-9]{2,}-[A-Z0-9-]+$", candidate.upper()):
                    pn = candidate.upper()
                    break

        return {
            "serial_number": sn or f"SN-{secrets.token_hex(3).upper()}",
            "part_number": pn or f"PN-MOD-{secrets.token_hex(2).upper()}",
            "part_name": "",
            "lot_batch": lot or f"LOT-{timezone.now().year}-{secrets.token_hex(2).upper()}",
            "plant_id": plant,
            "line_id": line,
            "defect_category": None,
            "defect_description": None,
            "severity": None,
            "raw_string": raw,
        }

    # 3. Plain alphanumeric serial
    upper_trimmed = trimmed.upper()
    serial = upper_trimmed if upper_trimmed.startswith("SN-") else f"SN-{upper_trimmed}"
    return {
        "serial_number": serial,
        "part_number": "PN-4480-DRV",
        "part_name": "Power Electronics Inverter Unit",
        "lot_batch": f"LOT-{timezone.now().year}-03C",
        "plant_id": default_plant_id or "plant-1",
        "line_id": "line-mf03",
        "defect_category": None,
        "defect_description": None,
        "severity": None,
        "raw_string": raw,
    }


def _allocate_yearly_sequence(
    *,
    counter_model,
    existing_qs,
    existing_field: str,
    prefix_base: str,
    year: int | None = None,
) -> str:
    """Allocate <prefix_base>-<year>-<seq:04d> using a row-locked counter per year."""
    target_year = year or timezone.now().year
    counter = counter_model.objects.select_for_update().filter(year=target_year).first()
    if counter is None:
        try:
            with transaction.atomic():
                prefix = f"{prefix_base}-{target_year}-"
                existing_max = 0
                for val in existing_qs.filter(
                    **{f"{existing_field}__startswith": prefix}
                ).values_list(existing_field, flat=True):
                    suffix = val[len(prefix) :]
                    if suffix.isdigit():
                        existing_max = max(existing_max, int(suffix))
                counter_model.objects.create(year=target_year, last_seq=existing_max)
        except IntegrityError:
            pass
        counter = counter_model.objects.select_for_update().get(year=target_year)

    counter.last_seq += 1
    counter.save(update_fields=["last_seq"])
    return f"{prefix_base}-{target_year}-{counter.last_seq:04d}"


def allocate_ncr_number(year: int | None = None) -> str:
    """Allocate the next NCR-<year>-<seq> using a row-locked counter per year."""
    return _allocate_yearly_sequence(
        counter_model=NcrYearCounter,
        existing_qs=NcmItem.objects,
        existing_field="ncr_number",
        prefix_base="NCR",
        year=year,
    )


def allocate_capa_number(year: int | None = None) -> str:
    """Allocate the next CAPA-<year>-<seq> using a row-locked counter per year."""
    return _allocate_yearly_sequence(
        counter_model=CapaYearCounter,
        existing_qs=QualitySignOff.objects,
        existing_field="capa_case_number",
        prefix_base="CAPA",
        year=year,
    )


def allocate_gate_pass_number(year: int | None = None) -> str:
    """Allocate the next GATEPASS-<year>-<seq> using a row-locked counter per year."""
    return _allocate_yearly_sequence(
        counter_model=GatePassYearCounter,
        existing_qs=ExitRecord.objects,
        existing_field="gate_pass_id",
        prefix_base="GATEPASS",
        year=year,
    )


def _snapshot_ncm_item(item: NcmItem) -> dict:
    return {
        "id": item.pk,
        "ncr_number": item.ncr_number,
        "serial_number": item.serial_number,
        "part_number": item.part_number,
        "product_category": item.product_category,
        "plant_id": item.plant_id,
        "line_id": item.line_id,
        "quarantine_location": item.quarantine_location,
        "defect_category": item.defect_category,
        "severity": item.severity,
        "status": item.status,
        "urgent_escalated": item.urgent_escalated,
        "version": item.version,
        "active": item.active,
    }


def inward_scan_register(
    *,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Register a quarantined non-conforming item from QR scan or manual inward entry."""
    if ctx.ncm_role != NcmRole.SCANNER:
        raise PermissionDenied("Only Scanner may perform inward scanning.")
    raw_qr = (data.get("qr_code") or "").strip()
    parsed = (
        parse_qr_payload(raw_qr, default_plant_id=ctx.plant_id or "plant-1")
        if raw_qr
        else {}
    )

    requested_plant = (data.get("plant_id") or "").strip()
    if not ctx.is_superadmin:
        if requested_plant and ctx.plant_id and requested_plant != ctx.plant_id:
            raise PermissionDenied("Cannot log inward scan for another plant.")
        plant_id = ctx.plant_id or parsed.get("plant_id") or "plant-1"
    else:
        plant_id = requested_plant or ctx.plant_id or parsed.get("plant_id") or "plant-1"

    serial_number = (data.get("serial_number") or parsed.get("serial_number") or "").strip()
    part_number = (data.get("part_number") or parsed.get("part_number") or "").strip().upper()
    if not serial_number:
        raise ValidationError({"serial_number": "Serial number is required."})
    if not part_number:
        raise ValidationError({"part_number": "Part number is required."})

    effective_qr = raw_qr or f"MANUAL:{serial_number}:{part_number}"

    try:
        with transaction.atomic():
            # Lock any open NCR for this (plant_id, serial_number) and reject duplicates (409)
            existing_open = (
                NcmItem.objects.select_for_update()
                .filter(
                    plant_id=plant_id,
                    serial_number__iexact=serial_number,
                    active=True,
                )
                .exclude(status=NcmStatus.CLEARED_AND_ISSUED)
                .first()
            )
            if existing_open is not None:
                raise DuplicateOpenNcrError(
                    detail={
                        "detail": (
                            f"Serial '{serial_number}' already has an open NCR "
                            f"({existing_open.ncr_number})."
                        ),
                        "existing_ncr_number": existing_open.ncr_number,
                    }
                )

            master = MaterialMasterItem.objects.filter(
                plant_id=plant_id,
                material_code__iexact=part_number,
                active=True,
            ).first()

            plant_obj = PlantSite.objects.filter(plant_id=plant_id, active=True).first()
            plant_name = (
                plant_obj.name
                if plant_obj
                else (data.get("plant_name") or plant_id)
            )

            line_id = (
                (data.get("line_id") or "").strip()
                or parsed.get("line_id")
                or (master.default_line_id if master else "")
                or "line-mf01"
            )
            line_obj = MinifactoryLine.objects.filter(
                plant_id=plant_id, line_id=line_id, active=True
            ).first()
            if line_obj is None:
                line_obj = MinifactoryLine.objects.filter(
                    plant_id=plant_id, active=True
                ).order_by("code").first()
                if line_obj is not None and not data.get("line_id") and not parsed.get("line_id"):
                    line_id = line_obj.line_id

            line_name = line_obj.name if line_obj else line_id
            line_code = line_obj.code if line_obj else line_id

            part_name = (
                (data.get("part_name") or "").strip()
                or (master.material_description if master else "")
                or parsed.get("part_name")
                or "Manufactured Subassembly"
            )
            product_category = (
                (data.get("product_category") or "").strip()
                or (master.product_category if master else "")
                or parsed.get("product_category")
                or ProductCategory.POWER_ELECTRONICS
            )
            lot_batch = (
                (data.get("lot_batch") or "").strip()
                or parsed.get("lot_batch")
                or f"LOT-{timezone.now().year}-01A"
            )
            quarantine_location = (
                (data.get("quarantine_location") or "").strip()
                or (master.default_quarantine_location if master else "")
                or "Bay A · Rack 01 (HV Isolation Cage)"
            )
            defect_category = (
                (data.get("defect_category") or "").strip()
                or parsed.get("defect_category")
                or DefectCategory.DIMENSIONAL_VARIANCE
            )
            defect_description = (
                (data.get("defect_description") or "").strip()
                or parsed.get("defect_description")
                or ""
            )
            severity = (
                (data.get("severity") or "").strip()
                or parsed.get("severity")
                or SeverityLevel.MAJOR
            )

            raw_unit_val = data.get("unit_value_usd")
            if raw_unit_val is not None:
                unit_value_usd = Decimal(str(raw_unit_val))
            elif master is not None:
                unit_value_usd = master.standard_cost_usd
            else:
                unit_value_usd = Decimal("1200.00")

            defect_code = (data.get("defect_code") or "").strip()
            if not defect_code:
                cat_prefix = re.sub(r"[^A-Z0-9]", "", defect_category.upper())[:4] or "GEN"
                defect_code = f"DEF-{cat_prefix}-{secrets.randbelow(90) + 10}"

            ncr_number = allocate_ncr_number()
            urgent_escalated = severity == SeverityLevel.CRITICAL

            item = NcmItem.objects.create(
                ncr_number=ncr_number,
                qr_code=effective_qr,
                serial_number=serial_number,
                part_number=part_number,
                part_name=part_name,
                product_category=product_category,
                lot_batch=lot_batch,
                plant_id=plant_id,
                plant_name=plant_name,
                line_id=line_id,
                line_name=line_name,
                quarantine_location=quarantine_location,
                quarantine_timestamp=timezone.now(),
                quarantined_by=f"{ctx.username} ({ctx.ncm_role})",
                defect_category=defect_category,
                defect_code=defect_code,
                defect_description=defect_description,
                severity=severity,
                status=NcmStatus.INWARD_LOGGED,
                unit_value_usd=unit_value_usd,
                urgent_escalated=urgent_escalated,
                version=1,
                source_module=(data.get("source_module") or "").strip(),
                source_id=(data.get("source_id") or "").strip(),
                created_by_id=ctx.user_id,
                created_by_username=ctx.username,
            )

            log_audit(
                entity_type="NcmItem",
                entity_id=item.ncr_number,
                action="INWARD_SCAN",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                before=None,
                after=_snapshot_ncm_item(item),
                ip=ip,
            )

            emit_notification(
                plant_id=plant_id,
                ncr_id=item.ncr_number,
                title=f"CFT Assignment Required: {item.serial_number}",
                message=(
                    f"Inward scan logged at {item.quarantine_location}. "
                    f"Material {item.part_number} ({item.part_name}) from {line_code} awaits CFT assignment."
                ),
                severity=item.severity,
                target_role=NcmRole.NCM_COORDINATOR,
                action_type="inspect",
                category=item.product_category,
            )

            return item
    except IntegrityError as exc:
        raise DuplicateOpenNcrError(
            detail={"detail": f"Serial '{serial_number}' already has an open NCR."}
        ) from exc


def soft_delete_ncm_item(
    *,
    item_pk: int,
    ctx: NcmContext,
    ip: str | None = None,
) -> NcmItem:
    with transaction.atomic():
        item = get_object_or_404(NcmItem.objects.select_for_update(), pk=item_pk)
        if not ctx.is_superadmin and str(item.plant_id) != str(ctx.plant_id):
            raise PermissionDenied("Cannot delete an NCR from another plant.")
        before = _snapshot_ncm_item(item)
        if item.active:
            item.active = False
            item.version += 1
            item.save(update_fields=["active", "version", "updated_at"])
        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="SOFT_DELETE",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after=_snapshot_ncm_item(item),
            ip=ip,
        )
        return item


def record_inspection(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Record CFT containment/inspection findings on an assigned case."""
    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data.get("version"),
        )
        require_assigned_cft_member(item, ctx)
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise PermissionDenied("Final disposition is immutable after QA sign-off.")
        before = _snapshot_ncm_item(item)
        if item.status == NcmStatus.INWARD_LOGGED:
            _transition_status(item, NcmStatus.INSPECTION_ACTIVE)
        elif item.status in (NcmStatus.INSPECTION_ACTIVE, NcmStatus.CFT_IN_REVIEW):
            item.version += 1
        else:
            _transition_status(item, NcmStatus.INSPECTION_ACTIVE)

        defect_category = data.get("defect_category") or item.defect_category
        severity = data.get("severity") or item.severity
        inspected_at = data.get("inspected_at") or timezone.now()

        InspectionRecord.objects.update_or_create(
            ncr_item=item,
            defaults={
                "inspected_at": inspected_at,
                "inspector_id": ctx.user_id,
                "inspector_name": ctx.username,
                "inspector_badge": ctx.badge_id,
                "visual_defect_confirmed": data.get("visual_defect_confirmed", True),
                "measured_variance": data["measured_variance"].strip(),
                "containment_action": (data.get("containment_action") or "").strip(),
                "notes": (data.get("notes") or "").strip(),
                "defect_category": defect_category,
                "severity": severity,
            },
        )

        item.defect_category = defect_category
        item.severity = severity
        if severity == SeverityLevel.CRITICAL:
            item.urgent_escalated = True
        item.save(
            update_fields=[
                "status",
                "version",
                "defect_category",
                "severity",
                "urgent_escalated",
                "updated_at",
            ]
        )

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="RECORD_INSPECTION",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after=_snapshot_ncm_item(item),
            ip=ip,
        )

        emit_notification(
            plant_id=item.plant_id,
            ncr_id=item.ncr_number,
            title=f"CFT Review Active: {item.ncr_number}",
            message="Containment & inspection recorded by CFT. Complete meeting notes and actions.",
            severity=item.severity,
            target_role=NcmRole.CFT_MEMBER,
            action_type="cft_review",
            category=item.product_category,
        )

        return item


def add_cft_message(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> tuple[NcmItem, CftMessage]:
    """Post a CFT observation/note (assigned CFT Member only)."""
    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data["version"],
        )
        require_assigned_cft_member(item, ctx)
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise PermissionDenied("Final disposition is immutable after QA sign-off.")
        before = _snapshot_ncm_item(item)

        first_cft_transition = False
        if item.status in (NcmStatus.INWARD_LOGGED, NcmStatus.INSPECTION_ACTIVE):
            _transition_status(item, NcmStatus.CFT_IN_REVIEW)
            first_cft_transition = True
        elif item.status == NcmStatus.CFT_IN_REVIEW:
            item.version += 1
        else:
            raise InvalidTransitionError(
                detail={
                    "detail": (
                        f"Cannot post CFT messages when {item.ncr_number} "
                        f"is in status '{item.status}'."
                    ),
                    "current_status": item.status,
                }
            )

        cft_msg = CftMessage.objects.create(
            ncr_item=item,
            author_id=ctx.user_id,
            author_username=ctx.username,
            author_name=ctx.username,
            role=ctx.ncm_role,
            department=ctx.department,
            message=data["message"].strip(),
            proposed_disposition=data.get("proposed_disposition") or "",
        )
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="CFT_REVIEW_STARTED" if first_cft_transition else "CFT_MESSAGE",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={
                **_snapshot_ncm_item(item),
                "cft_message_id": cft_msg.pk,
                "proposed_disposition": cft_msg.proposed_disposition,
            },
            ip=ip,
        )

        if first_cft_transition:
            emit_notification(
                plant_id=item.plant_id,
                ncr_id=item.ncr_number,
                title=f"CFT Review Initiated: {item.ncr_number}",
                message="CFT investigation initiated for disposition recommendation.",
                severity=item.severity,
                target_role=NcmRole.CFT_MEMBER,
                action_type="cft_review",
                category=item.product_category,
            )

        return item, cft_msg


def save_final_disposition(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Save CFT disposition & submit completed CFT outcome to QA (cft_in_review -> pending_qa_signoff)."""
    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=data.get("version"),
        )
        require_assigned_cft_member(item, ctx)
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise PermissionDenied("Final disposition is immutable after QA sign-off.")
        before = _snapshot_ncm_item(item)
        _transition_status(item, NcmStatus.PENDING_QA_SIGNOFF)

        disposition_type = data["type"]
        disposition, _ = FinalDisposition.objects.update_or_create(
            ncr_item=item,
            defaults={
                "disposition_type": disposition_type,
                "target_destination": data["target_destination"].strip(),
                "routing_instructions": (data.get("routing_instructions") or "").strip(),
                "estimated_hours": data.get("estimated_hours", Decimal("0")),
                "estimated_cost": data.get("estimated_cost", Decimal("0")),
                "requires_capa_8d": data.get("requires_capa_8d", False),
                "deviation_permit_number": (
                    data.get("deviation_permit_number") or ""
                ).strip(),
                "approved_by_cft": data.get("approved_by_cft", True),
                "proposed_by_id": ctx.user_id,
                "proposed_by_username": ctx.username,
            },
        )
        now = timezone.now()
        meeting = NcmCftMeeting.objects.filter(ncr_item=item).first()
        if meeting is not None:
            meeting.submitted_to_qa_at = now
            meeting.submitted_by_id = ctx.user_id
            meeting.submitted_by_username = ctx.username
            if not meeting.recommendation:
                meeting.recommendation = disposition_type
            meeting.save(
                update_fields=[
                    "submitted_to_qa_at",
                    "submitted_by_id",
                    "submitted_by_username",
                    "recommendation",
                    "updated_at",
                ]
            )
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="CFT_SUBMITTED_TO_QA",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={
                **_snapshot_ncm_item(item),
                "disposition_type": disposition.disposition_type,
                "target_destination": disposition.target_destination,
            },
            ip=ip,
        )

        emit_notification(
            plant_id=item.plant_id,
            ncr_id=item.ncr_number,
            title="Mandatory QA Decision Required",
            message=(
                f"CFT submitted [{disposition.disposition_type.upper()}] recommendation for "
                f"{item.ncr_number}. QA decision required."
            ),
            severity=SeverityLevel.CRITICAL,
            target_role=NcmRole.QA,
            action_type="sign_off",
            category=item.product_category,
        )

        return item


MAX_SIGNATURE_BYTES = 2 * 1024 * 1024  # 2 MiB
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
SIGNATURE_URL_TTL_SECONDS = 300


def decode_and_validate_png_signature(data_url: str) -> bytes:
    """Decode and strictly validate a base64 PNG data URL for QA sign-off."""
    if not isinstance(data_url, str) or not data_url.strip():
        raise ValidationError({"signature": "Mandatory QA signature PNG is required."})

    raw = data_url.strip()
    if "," not in raw:
        raise ValidationError(
            {"signature": "Signature must be a valid base64 PNG data URL."}
        )
    header, b64_part = raw.split(",", 1)
    if header.lower() != "data:image/png;base64":
        raise ValidationError(
            {"signature": "Signature must be encoded as 'data:image/png;base64,...'."}
        )

    try:
        png_bytes = base64.b64decode(b64_part, validate=True)
    except (binascii.Error, ValueError) as exc:
        raise ValidationError({"signature": "Invalid base64 signature payload."}) from exc

    if len(png_bytes) < 24:
        raise ValidationError({"signature": "Signature PNG payload is empty or truncated."})
    if len(png_bytes) > MAX_SIGNATURE_BYTES:
        raise ValidationError(
            {"signature": f"Signature PNG exceeds maximum size ({MAX_SIGNATURE_BYTES} bytes)."}
        )
    if not png_bytes.startswith(PNG_MAGIC) or png_bytes[12:16] != b"IHDR":
        raise ValidationError({"signature": "Uploaded signature is not a valid PNG image."})
    return png_bytes


def build_signoff_canonical_payload(
    *,
    item: NcmItem,
    disposition: FinalDisposition,
    signed_by_id: int,
    badge_id: str,
    signed_at,
    comments: str,
) -> dict:
    """Build deterministic canonical JSON structure for QA sign-off hashing."""
    signed_at_utc = signed_at.astimezone(dt_timezone.utc).replace(microsecond=0)
    return {
        "item_id": item.pk,
        "ncr_number": item.ncr_number,
        "serial_number": item.serial_number,
        "disposition": {
            "type": disposition.disposition_type,
            "target_destination": disposition.target_destination,
            "routing_instructions": disposition.routing_instructions,
            "estimated_hours": f"{Decimal(str(disposition.estimated_hours)):.2f}",
            "estimated_cost": f"{Decimal(str(disposition.estimated_cost)):.2f}",
            "requires_capa_8d": bool(disposition.requires_capa_8d),
            "deviation_permit_number": disposition.deviation_permit_number,
        },
        "signer": {
            "user_id": int(signed_by_id),
            "badge_id": str(badge_id),
        },
        "signed_at": signed_at_utc.isoformat(),
        "comments": str(comments),
    }


def compute_signoff_hash(
    *,
    item: NcmItem,
    disposition: FinalDisposition,
    signed_by_id: int,
    badge_id: str,
    signed_at,
    comments: str,
) -> str:
    payload = build_signoff_canonical_payload(
        item=item,
        disposition=disposition,
        signed_by_id=signed_by_id,
        badge_id=badge_id,
        signed_at=signed_at,
        comments=comments,
    )
    canonical_json = json.dumps(
        payload,
        sort_keys=True,
        separators=(",", ":"),
        ensure_ascii=False,
    )
    digest = hashlib.sha256(canonical_json.encode("utf-8")).hexdigest()
    return f"SHA256:{digest}"


def generate_signature_presigned_url(
    storage_key: str,
    *,
    expire_seconds: int = SIGNATURE_URL_TTL_SECONDS,
) -> str:
    """Generate a short-lived presigned URL for a private MinIO signature object."""
    if not storage_key:
        return ""
    prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
    rel_name = (
        storage_key[len(prefix) :]
        if storage_key.startswith(prefix)
        else storage_key.lstrip("/")
    )
    try:
        return default_storage.url(rel_name, expire=expire_seconds)
    except TypeError:
        return default_storage.url(rel_name)


def _verify_pin_for_signoff(
    *,
    ctx: NcmContext,
    raw_pin: str,
    audit_entity_id: str,
    ip: str | None = None,
) -> None:
    """Verify QA Lead PIN and convert invalid/unconfigured errors to 403 + AuditLog."""
    try:
        verify_signoff_pin(
            user_id=ctx.user_id,
            username=ctx.username,
            raw_pin=raw_pin,
            ip=ip,
        )
    except InvalidPinError as exc:
        log_audit(
            entity_type="NcmItem",
            entity_id=audit_entity_id,
            action="SIGNOFF_PIN_FAILED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            after={"reason": "invalid_pin"},
            ip=ip,
        )
        raise PermissionDenied(detail=exc.detail) from exc
    except ValidationError as exc:
        log_audit(
            entity_type="NcmItem",
            entity_id=audit_entity_id,
            action="SIGNOFF_PIN_FAILED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            after={"reason": "pin_not_configured"},
            ip=ip,
        )
        raise PermissionDenied(
            detail={"detail": "Sign-off PIN is not configured for this user."}
        ) from exc


def _finalize_signoff_with_png_bytes(
    *,
    item_pk: int,
    ctx: NcmContext,
    png_bytes: bytes,
    comments: str,
    capa_case: str = "",
    expected_version: int | None = None,
    ip: str | None = None,
) -> NcmItem:
    """Upload PNG signature to MinIO and atomically record QualitySignOff + SHA-256 hash."""
    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=expected_version,
        )
        before = _snapshot_ncm_item(item)
        _transition_status(item, NcmStatus.QA_APPROVED)

        disposition = FinalDisposition.objects.select_for_update().filter(
            ncr_item=item
        ).first()
        if disposition is None:
            raise InvalidTransitionError(
                detail={"detail": "Final disposition must be saved before QA sign-off."}
            )
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise InvalidTransitionError(
                detail={"detail": f"{item.ncr_number} has already been signed off."}
            )

        rel_key = f"signatures/{item.ncr_number}/{uuid.uuid4().hex}.png"
        saved_rel = default_storage.save(rel_key, ContentFile(png_bytes))
        prefix = f"{settings.NCM_STORAGE_PREFIX.strip('/')}/"
        object_key = (
            saved_rel
            if saved_rel.startswith(prefix)
            else f"{prefix}{saved_rel.lstrip('/')}"
        )

        try:
            resolved_capa = (capa_case or "").strip()
            if not resolved_capa and disposition.requires_capa_8d:
                resolved_capa = allocate_capa_number()

            signed_at = timezone.now().replace(microsecond=0)
            resolved_comments = (
                (comments or "").strip()
                or "Disposition approved per Quality Compliance specification."
            )
            cert_hash = compute_signoff_hash(
                item=item,
                disposition=disposition,
                signed_by_id=ctx.user_id,
                badge_id=ctx.badge_id,
                signed_at=signed_at,
                comments=resolved_comments,
            )

            signoff_existing = QualitySignOff.objects.select_for_update().filter(
                ncr_item=item
            ).first()
            history = list(signoff_existing.decision_history or []) if signoff_existing else []
            history.append(
                {
                    "decision": QaDecision.APPROVE,
                    "remarks": resolved_comments,
                    "actor_id": ctx.user_id,
                    "actor_username": ctx.username,
                    "decided_at": signed_at.isoformat(),
                }
            )
            signoff, _ = QualitySignOff.objects.update_or_create(
                ncr_item=item,
                defaults={
                    "decision": QaDecision.APPROVE,
                    "qa_remarks": resolved_comments,
                    "reviewed_at": signed_at,
                    "reviewed_by": f"{ctx.username} (QA)",
                    "reviewed_by_id": ctx.user_id,
                    "decision_history": history,
                    "signed": True,
                    "signed_at": signed_at,
                    "signed_by": f"{ctx.username} (QA)",
                    "signed_by_id": ctx.user_id,
                    "badge_id": ctx.badge_id,
                    "digital_certificate_hash": cert_hash,
                    "approval_rationale": resolved_comments,
                    "capa_case_number": resolved_capa,
                    "signature_storage_key": object_key,
                },
            )

            item.save(update_fields=["status", "version", "updated_at"])

            log_audit(
                entity_type="NcmItem",
                entity_id=item.ncr_number,
                action="QA_APPROVED",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                before=before,
                after={
                    **_snapshot_ncm_item(item),
                    "decision": QaDecision.APPROVE,
                    "digital_certificate_hash": signoff.digital_certificate_hash,
                    "capa_case_number": signoff.capa_case_number,
                    "signature_storage_key": signoff.signature_storage_key,
                },
                ip=ip,
            )

            for notify_role in (NcmRole.SCANNER, NcmRole.NCM_COORDINATOR):
                emit_notification(
                    plant_id=item.plant_id,
                    ncr_id=item.ncr_number,
                    title=f"QA Approved — Ready for Outward Scan: {item.ncr_number}",
                    message=(
                        f"Disposition [{disposition.disposition_type.upper()}] approved by QA "
                        f"({ctx.username}). Material ready for outward gate release."
                    ),
                    severity=item.severity,
                    target_role=notify_role,
                    action_type="gate_alert",
                    category=item.product_category,
                )

            return item
        except Exception:
            try:
                default_storage.delete(saved_rel)
            except Exception:
                pass
            raise


def _record_qa_non_approval_decision(
    *,
    item_pk: int,
    ctx: NcmContext,
    decision: str,
    remarks: str,
    expected_version: int | None = None,
    ip: str | None = None,
) -> NcmItem:
    """Record QA Reject, Hold, or Return to CFT decision without unlocking exit gate."""
    decision_map = {
        QaDecision.REJECT: (NcmStatus.QA_REJECTED, "QA_REJECTED"),
        QaDecision.HOLD: (NcmStatus.QA_HOLD, "QA_HOLD"),
        QaDecision.RETURN_TO_CFT: (NcmStatus.CFT_IN_REVIEW, "QA_RETURNED_TO_CFT"),
    }
    target_status, audit_action = decision_map[decision]

    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=expected_version,
        )
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise InvalidTransitionError(
                detail={"detail": f"{item.ncr_number} has already been approved."}
            )
        before = _snapshot_ncm_item(item)
        _transition_status(item, target_status)

        now = timezone.now().replace(microsecond=0)
        existing_so = QualitySignOff.objects.select_for_update().filter(
            ncr_item=item
        ).first()
        history = list(existing_so.decision_history or []) if existing_so else []
        history.append(
            {
                "decision": decision,
                "remarks": remarks,
                "actor_id": ctx.user_id,
                "actor_username": ctx.username,
                "decided_at": now.isoformat(),
            }
        )

        QualitySignOff.objects.update_or_create(
            ncr_item=item,
            defaults={
                "decision": decision,
                "qa_remarks": remarks,
                "reviewed_at": now,
                "reviewed_by": f"{ctx.username} (QA)",
                "reviewed_by_id": ctx.user_id,
                "decision_history": history,
                "signed": False,
                "badge_id": ctx.badge_id,
                "approval_rationale": remarks,
            },
        )
        item.save(update_fields=["status", "version", "updated_at"])

        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action=audit_action,
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={
                **_snapshot_ncm_item(item),
                "decision": decision,
                "qa_remarks": remarks,
            },
            ip=ip,
        )

        notify_roles = (
            (NcmRole.CFT_MEMBER, NcmRole.NCM_COORDINATOR)
            if decision == QaDecision.RETURN_TO_CFT
            else (NcmRole.NCM_COORDINATOR,)
        )
        label = dict(QaDecision.choices).get(decision, decision.upper())
        for notify_role in notify_roles:
            emit_notification(
                plant_id=item.plant_id,
                ncr_id=item.ncr_number,
                title=f"QA Decision [{label}]: {item.ncr_number}",
                message=f"QA ({ctx.username}) recorded {label}. Remarks: {remarks}",
                severity=SeverityLevel.CRITICAL if decision == QaDecision.REJECT else item.severity,
                target_role=notify_role,
                action_type="cft_review" if decision == QaDecision.RETURN_TO_CFT else "sign_off",
                category=item.product_category,
            )
        return item


def signoff_ncm_item(
    *,
    item_pk: int,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> NcmItem:
    """Execute strict QA final decision (Approve, Reject, Hold, Return to CFT) with PIN check."""
    if ctx.ncm_role != NcmRole.QA:
        raise PermissionDenied("Only QA may record the final quality decision.")

    decision = data.get("decision") or QaDecision.APPROVE
    remarks = (data.get("remarks") or data.get("comments") or "").strip()
    raw_sig = (data.get("signature") or "").strip()
    expected_version = data.get("version")

    png_bytes = None
    if decision == QaDecision.APPROVE:
        png_bytes = decode_and_validate_png_signature(raw_sig)
    else:
        if not remarks:
            raise ValidationError(
                {"comments": "Remarks are required for Reject, Hold, or Return to CFT decisions."}
            )
        if raw_sig:
            png_bytes = decode_and_validate_png_signature(raw_sig)

    target_status = {
        QaDecision.APPROVE: NcmStatus.QA_APPROVED,
        QaDecision.REJECT: NcmStatus.QA_REJECTED,
        QaDecision.HOLD: NcmStatus.QA_HOLD,
        QaDecision.RETURN_TO_CFT: NcmStatus.CFT_IN_REVIEW,
    }[decision]

    # Phase A: verify item state and saved disposition under lock before PIN check
    with transaction.atomic():
        item = _lock_and_check_item(
            item_pk=item_pk,
            ctx=ctx,
            expected_version=expected_version,
        )
        allowed = ALLOWED_TRANSITIONS.get(item.status, set())
        if target_status not in allowed or item.status not in (
            NcmStatus.PENDING_QA_SIGNOFF,
            NcmStatus.QA_HOLD,
        ):
            raise InvalidTransitionError(
                detail={
                    "detail": (
                        f"Cannot record QA decision '{decision}' when {item.ncr_number} "
                        f"is in status '{item.status}'."
                    ),
                    "current_status": item.status,
                    "target_status": target_status,
                }
            )
        if not FinalDisposition.objects.filter(ncr_item=item).exists():
            raise InvalidTransitionError(
                detail={"detail": "Completed CFT disposition must be submitted before QA decision."}
            )
        if QualitySignOff.objects.filter(ncr_item=item, signed=True).exists():
            raise InvalidTransitionError(
                detail={"detail": f"{item.ncr_number} has already been approved."}
            )
        ncr_number_for_audit = item.ncr_number

    # Phase B: verify sign-off PIN (commits failed_attempts & lockout independently)
    _verify_pin_for_signoff(
        ctx=ctx,
        raw_pin=data["pin"],
        audit_entity_id=ncr_number_for_audit,
        ip=ip,
    )

    # Phase C: execute decision atomically
    if decision == QaDecision.APPROVE:
        return _finalize_signoff_with_png_bytes(
            item_pk=item_pk,
            ctx=ctx,
            png_bytes=png_bytes,
            comments=remarks,
            capa_case=data.get("capa_case") or "",
            expected_version=expected_version,
            ip=ip,
        )

    return _record_qa_non_approval_decision(
        item_pk=item_pk,
        ctx=ctx,
        decision=decision,
        remarks=remarks,
        expected_version=expected_version,
        ip=ip,
    )


def verify_signoff_integrity(
    *,
    item_pk: int,
    ctx: NcmContext,
    ip: str | None = None,
) -> dict:
    """Recompute the SHA-256 certificate hash and report whether stored records match."""
    item = get_object_or_404(NcmItem, pk=item_pk, active=True)
    if not ctx.is_superadmin and str(item.plant_id) != str(ctx.plant_id):
        raise PermissionDenied("Cannot verify an NCR from another plant.")

    signoff = QualitySignOff.objects.filter(ncr_item=item, signed=True).first()
    disposition = FinalDisposition.objects.filter(ncr_item=item).first()
    if signoff is None or disposition is None:
        return {
            "ncr_number": item.ncr_number,
            "signed": False,
            "verified": False,
            "tampered": False,
            "detail": "NCR item has not been signed off.",
        }

    computed_hash = compute_signoff_hash(
        item=item,
        disposition=disposition,
        signed_by_id=signoff.signed_by_id,
        badge_id=signoff.badge_id,
        signed_at=signoff.signed_at,
        comments=signoff.approval_rationale,
    )
    is_match = hmac.compare_digest(computed_hash, signoff.digital_certificate_hash)

    log_audit(
        entity_type="NcmItem",
        entity_id=item.ncr_number,
        action="SIGNOFF_VERIFIED" if is_match else "SIGNOFF_TAMPER_DETECTED",
        actor_id=ctx.user_id,
        actor_username=ctx.username,
        after={
            "verified": is_match,
            "stored_hash": signoff.digital_certificate_hash,
            "computed_hash": computed_hash,
        },
        ip=ip,
    )

    return {
        "ncr_number": item.ncr_number,
        "signed": True,
        "verified": is_match,
        "tampered": not is_match,
        "stored_hash": signoff.digital_certificate_hash,
        "computed_hash": computed_hash,
        "signed_at": signoff.signed_at.isoformat() if signoff.signed_at else None,
        "signed_by": signoff.signed_by,
        "badge_id": signoff.badge_id,
        "capa_case_number": signoff.capa_case_number,
        "signature_url": generate_signature_presigned_url(signoff.signature_storage_key),
    }


def _resolve_gate_item_for_update(*, identifier: str, ctx: NcmContext) -> NcmItem | None:
    """Resolve and row-lock an NcmItem by NCR number, serial, QR string, or numeric id."""
    raw = identifier.strip()
    base_qs = NcmItem.objects.select_for_update().filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        base_qs = base_qs.filter(plant_id=ctx.plant_id)

    priority_order = Case(
        When(~Q(status=NcmStatus.CLEARED_AND_ISSUED), then=0),
        default=1,
    )

    exact_q = (
        Q(ncr_number__iexact=raw)
        | Q(serial_number__iexact=raw)
        | Q(qr_code__iexact=raw)
    )
    if raw.isdigit():
        exact_q |= Q(pk=int(raw))

    item = base_qs.filter(exact_q).order_by(priority_order, "-id").first()
    if item is not None:
        return item

    # If a full QR payload was scanned, try matching its extracted serial_number
    if ":" in raw or "|" in raw or (raw.startswith("{") and raw.endswith("}")):
        try:
            parsed = parse_qr_payload(raw, default_plant_id=ctx.plant_id or "plant-1")
            sn = parsed.get("serial_number", "")
            if sn:
                item = (
                    base_qs.filter(serial_number__iexact=sn)
                    .order_by(priority_order, "-id")
                    .first()
                )
                if item is not None:
                    return item
        except ValidationError:
            pass

    return base_qs.filter(qr_code__icontains=raw).order_by(priority_order, "-id").first()


def _emit_gate_denial_alerts(
    *,
    plant_id: str,
    ncr_id: str,
    title: str,
    message: str,
) -> None:
    for role in (NcmRole.QA, NcmRole.NCM_COORDINATOR):
        emit_notification(
            plant_id=plant_id,
            ncr_id=ncr_id,
            title=title,
            message=message,
            severity=SeverityLevel.CRITICAL,
            target_role=role,
            action_type="gate_alert",
        )


def process_exit_scan(
    *,
    ctx: NcmContext,
    identifier: str,
    notes: str = "",
    ip: str | None = None,
) -> tuple[dict, int]:
    """Verify QA sign-off and process NCM outward gate exit scan atomically."""
    if ctx.ncm_role != NcmRole.SCANNER:
        raise PermissionDenied("Only Scanner may perform outward gate scanning.")
    raw = (identifier or "").strip()
    if not raw:
        raise ValidationError({"identifier": "Scanned identifier is required."})

    with transaction.atomic():
        item = _resolve_gate_item_for_update(identifier=raw, ctx=ctx)

        # 1. Unknown item -> 404
        if item is None:
            msg = (
                f"GATE ACCESS DENIED: Unknown Item. "
                f"Scanned identifier [{raw}] does not exist in NCM database."
            )
            event = GateEvent.objects.create(
                plant_id=ctx.plant_id or "",
                ncr_item=None,
                ncr_number="",
                identifier=raw,
                outcome=GateEventOutcome.UNKNOWN,
                reason=msg,
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                actor_role=ctx.ncm_role,
            )
            log_audit(
                entity_type="GateEvent",
                entity_id=event.pk,
                action="GATE_EXIT_UNKNOWN",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                after={"identifier": raw, "outcome": GateEventOutcome.UNKNOWN},
                ip=ip,
            )
            _emit_gate_denial_alerts(
                plant_id=ctx.plant_id or "",
                ncr_id="UNKNOWN",
                title="Gate Access Denied: Unknown Item",
                message=msg,
            )
            return (
                {
                    "result": GateEventOutcome.UNKNOWN,
                    "success": False,
                    "message": msg,
                    "reason": msg,
                    "event_id": event.pk,
                    "item_pk": None,
                },
                404,
            )

        existing_exit = ExitRecord.objects.select_for_update().filter(
            ncr_item=item
        ).first()

        # 2. Already cleared -> 200 idempotent duplicate
        if item.status == NcmStatus.CLEARED_AND_ISSUED or (
            existing_exit is not None and existing_exit.exited
        ):
            gp_id = existing_exit.gate_pass_id if existing_exit else ""
            dest = existing_exit.cleared_destination if existing_exit else ""
            exited_time = (
                existing_exit.exited_at.isoformat()
                if existing_exit and existing_exit.exited_at
                else ""
            )
            msg = (
                f"DUPLICATE EXIT SCAN: Product [{item.serial_number}] was already issued "
                f"and cleared from NCM area at {exited_time} (Gate Pass: {gp_id})."
            )
            event = GateEvent.objects.create(
                plant_id=item.plant_id,
                ncr_item=item,
                ncr_number=item.ncr_number,
                identifier=raw,
                outcome=GateEventOutcome.DUPLICATE,
                gate_pass_id=gp_id,
                reason=msg,
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                actor_role=ctx.ncm_role,
            )
            log_audit(
                entity_type="NcmItem",
                entity_id=item.ncr_number,
                action="GATE_EXIT_DUPLICATE",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                after={
                    "identifier": raw,
                    "outcome": GateEventOutcome.DUPLICATE,
                    "gate_pass_id": gp_id,
                },
                ip=ip,
            )
            return (
                {
                    "result": GateEventOutcome.DUPLICATE,
                    "success": False,
                    "idempotent": True,
                    "message": msg,
                    "reason": msg,
                    "gate_pass_id": gp_id,
                    "destination": dest,
                    "event_id": event.pk,
                    "item_pk": item.pk,
                },
                200,
            )

        # 3. Not qa_approved or no valid sign-off -> 403 interlock
        signoff = QualitySignOff.objects.filter(ncr_item=item, signed=True).first()
        if item.status != NcmStatus.QA_APPROVED or signoff is None:
            msg = "GATE INTERLOCK TRIGGERED: Mandatory Quality sign-off MISSING!"
            reason = (
                f"Product {item.serial_number} ({item.part_number} - {item.part_name}) "
                f"has NOT received formal sign-off from Quality Control. "
                f"Current status is [{item.status.replace('_', ' ').upper()}]. "
                f"Physical removal from NCM Quarantine area is STRICTLY PROHIBITED."
            )
            event = GateEvent.objects.create(
                plant_id=item.plant_id,
                ncr_item=item,
                ncr_number=item.ncr_number,
                identifier=raw,
                outcome=GateEventOutcome.DENIED,
                reason=f"{msg} {reason}",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                actor_role=ctx.ncm_role,
            )
            log_audit(
                entity_type="NcmItem",
                entity_id=item.ncr_number,
                action="GATE_EXIT_DENIED",
                actor_id=ctx.user_id,
                actor_username=ctx.username,
                after={
                    "identifier": raw,
                    "outcome": GateEventOutcome.DENIED,
                    "status": item.status,
                },
                ip=ip,
            )
            _emit_gate_denial_alerts(
                plant_id=item.plant_id,
                ncr_id=item.ncr_number,
                title=f"GATE INTERLOCK TRIGGERED: {item.ncr_number}",
                message=reason,
            )
            return (
                {
                    "result": GateEventOutcome.DENIED,
                    "success": False,
                    "message": msg,
                    "reason": reason,
                    "event_id": event.pk,
                    "item_pk": item.pk,
                },
                403,
            )

        # 4. Success: issue unique gate pass & clear item
        disposition = FinalDisposition.objects.filter(ncr_item=item).first()
        destination = (
            disposition.target_destination
            if disposition and disposition.target_destination
            else "Designated Material Route"
        )
        gate_pass_id = allocate_gate_pass_number()
        exited_at = timezone.now()
        before = _snapshot_ncm_item(item)
        _transition_status(item, NcmStatus.CLEARED_AND_ISSUED)

        exit_notes = (notes or "").strip() or (
            f"Physical exit scan verified at NCM Outward Gate. "
            f"Operator: {ctx.username}. Route: {destination}."
        )
        ExitRecord.objects.create(
            ncr_item=item,
            exited=True,
            exited_at=exited_at,
            scanned_by=f"{ctx.username} ({ctx.ncm_role})",
            scanned_by_id=ctx.user_id,
            gate_pass_id=gate_pass_id,
            cleared_destination=destination,
            notes=exit_notes,
        )
        item.save(update_fields=["status", "version", "updated_at"])

        msg = (
            f"EXIT CLEARED: {item.ncr_number} ({item.serial_number}) "
            f"authorized for {destination} via {gate_pass_id}."
        )
        event = GateEvent.objects.create(
            plant_id=item.plant_id,
            ncr_item=item,
            ncr_number=item.ncr_number,
            identifier=raw,
            outcome=GateEventOutcome.ALLOWED,
            gate_pass_id=gate_pass_id,
            reason=msg,
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            actor_role=ctx.ncm_role,
        )
        log_audit(
            entity_type="NcmItem",
            entity_id=item.ncr_number,
            action="GATE_EXIT_ALLOWED",
            actor_id=ctx.user_id,
            actor_username=ctx.username,
            before=before,
            after={
                **_snapshot_ncm_item(item),
                "gate_pass_id": gate_pass_id,
                "cleared_destination": destination,
            },
            ip=ip,
        )

        return (
            {
                "result": GateEventOutcome.ALLOWED,
                "success": True,
                "message": msg,
                "reason": msg,
                "gate_pass_id": gate_pass_id,
                "destination": destination,
                "event_id": event.pk,
                "item_pk": item.pk,
            },
            200,
        )


def _resolve_batch_item(raw_id: int | str, ctx: NcmContext) -> NcmItem | None:
    qs = NcmItem.objects.filter(active=True)
    if not ctx.is_superadmin and ctx.plant_id:
        qs = qs.filter(plant_id=ctx.plant_id)
    raw_str = str(raw_id).strip()
    if raw_str.isdigit():
        return qs.filter(pk=int(raw_str)).first()
    return qs.filter(ncr_number__iexact=raw_str).first()


def _extract_error_detail(exc: APIException) -> str:
    detail = exc.detail
    if isinstance(detail, dict):
        return str(detail.get("detail") or detail)
    if isinstance(detail, list) and detail:
        return str(detail[0])
    return str(detail)


def _run_batch_item_operation(
    *,
    ids: list,
    ctx: NcmContext,
    handler,
) -> dict:
    """Execute a per-item operation across up to 100 IDs without all-or-nothing rollback."""
    results = []
    succeeded_count = 0
    skipped_count = 0
    error_count = 0

    for raw_id in ids:
        item = _resolve_batch_item(raw_id, ctx)
        if item is None:
            error_count += 1
            results.append(
                {
                    "id": raw_id,
                    "ncr_number": None,
                    "status": "error",
                    "error_code": "not_found",
                    "http_status": 404,
                    "detail": f"NCR item '{raw_id}' not found.",
                }
            )
            continue

        try:
            entry = handler(item)
            if entry["status"] == "skipped":
                skipped_count += 1
            else:
                succeeded_count += 1
            results.append(entry)
        except (APIException, Http404) as exc:
            error_count += 1
            code = getattr(exc, "default_code", "error")
            http_code = getattr(exc, "status_code", 400)
            results.append(
                {
                    "id": item.pk,
                    "ncr_number": item.ncr_number,
                    "status": "error",
                    "error_code": str(code),
                    "http_status": http_code,
                    "detail": (
                        _extract_error_detail(exc)
                        if isinstance(exc, APIException)
                        else str(exc)
                    ),
                }
            )

    return {
        "total_requested": len(ids),
        "succeeded_count": succeeded_count,
        "skipped_count": skipped_count,
        "error_count": error_count,
        "results": results,
    }


def bulk_inspection_items(
    *,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> dict:
    """Batch-record QC inspection per item via record_inspection()."""
    payload = {
        k: v
        for k, v in data.items()
        if k
        in (
            "visual_defect_confirmed",
            "measured_variance",
            "containment_action",
            "notes",
            "defect_category",
            "severity",
            "inspected_at",
        )
    }
    versions = data.get("versions") or {}

    def _handle(item: NcmItem) -> dict:
        item_payload = dict(payload)
        if str(item.pk) in versions:
            item_payload["version"] = versions[str(item.pk)]
        elif item.ncr_number in versions:
            item_payload["version"] = versions[item.ncr_number]
        updated = record_inspection(
            item_pk=item.pk,
            ctx=ctx,
            data=item_payload,
            ip=ip,
        )
        return {
            "id": updated.pk,
            "ncr_number": updated.ncr_number,
            "status": "success",
            "ncm_status": updated.status,
            "version": updated.version,
        }

    return _run_batch_item_operation(ids=data["ids"], ctx=ctx, handler=_handle)


def bulk_disposition_items(
    *,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> dict:
    """Batch-save final disposition per item via save_final_disposition()."""
    payload = {
        k: v
        for k, v in data.items()
        if k
        in (
            "type",
            "target_destination",
            "routing_instructions",
            "estimated_hours",
            "estimated_cost",
            "requires_capa_8d",
            "deviation_permit_number",
            "approved_by_cft",
        )
    }
    versions = data.get("versions") or {}

    def _handle(item: NcmItem) -> dict:
        item_payload = dict(payload)
        if str(item.pk) in versions:
            item_payload["version"] = versions[str(item.pk)]
        elif item.ncr_number in versions:
            item_payload["version"] = versions[item.ncr_number]
        updated = save_final_disposition(
            item_pk=item.pk,
            ctx=ctx,
            data=item_payload,
            ip=ip,
        )
        return {
            "id": updated.pk,
            "ncr_number": updated.ncr_number,
            "status": "success",
            "ncm_status": updated.status,
            "version": updated.version,
        }

    return _run_batch_item_operation(ids=data["ids"], ctx=ctx, handler=_handle)


def bulk_signoff_items(
    *,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> dict:
    """Batch QA decision: validates PIN (and PNG signature for approve) once, updates each item."""
    if ctx.ncm_role != NcmRole.QA:
        raise PermissionDenied("Only QA may record batch quality decisions.")

    decision = data.get("decision") or QaDecision.APPROVE
    comments = (data.get("remarks") or data.get("comments") or "").strip()
    raw_sig = (data.get("signature") or "").strip()

    png_bytes = None
    if decision == QaDecision.APPROVE:
        png_bytes = decode_and_validate_png_signature(raw_sig)
    elif not comments:
        raise ValidationError(
            {"comments": "Remarks are required for batch Reject, Hold, or Return to CFT decisions."}
        )

    _verify_pin_for_signoff(
        ctx=ctx,
        raw_pin=data["pin"],
        audit_entity_id="BATCH_SIGNOFF",
        ip=ip,
    )
    versions = data.get("versions") or {}
    capa_case = data.get("capa_case") or ""

    def _handle(item: NcmItem) -> dict:
        expected_version = versions.get(
            str(item.pk), versions.get(item.ncr_number, None)
        )
        if decision == QaDecision.APPROVE:
            updated = _finalize_signoff_with_png_bytes(
                item_pk=item.pk,
                ctx=ctx,
                png_bytes=png_bytes,
                comments=comments,
                capa_case=capa_case,
                expected_version=expected_version,
                ip=ip,
            )
            signoff = updated.quality_sign_off
            return {
                "id": updated.pk,
                "ncr_number": updated.ncr_number,
                "status": "success",
                "ncm_status": updated.status,
                "version": updated.version,
                "digital_certificate_hash": signoff.digital_certificate_hash,
                "capa_case_number": signoff.capa_case_number,
                "signature_storage_key": signoff.signature_storage_key,
            }

        updated = _record_qa_non_approval_decision(
            item_pk=item.pk,
            ctx=ctx,
            decision=decision,
            remarks=comments,
            expected_version=expected_version,
            ip=ip,
        )
        return {
            "id": updated.pk,
            "ncr_number": updated.ncr_number,
            "status": "success",
            "ncm_status": updated.status,
            "version": updated.version,
        }

    return _run_batch_item_operation(ids=data["ids"], ctx=ctx, handler=_handle)


def bulk_exit_items(
    *,
    ctx: NcmContext,
    data: dict,
    ip: str | None = None,
) -> dict:
    """Batch gate exit: delegates to process_exit_scan() with NO auto-sign path."""
    notes = data.get("notes") or ""
    results = []
    succeeded_count = 0
    skipped_count = 0
    error_count = 0

    for raw_id in data["ids"]:
        payload, http_status = process_exit_scan(
            ctx=ctx,
            identifier=str(raw_id),
            notes=notes,
            ip=ip,
        )
        result_code = payload["result"]
        if result_code == GateEventOutcome.ALLOWED:
            succeeded_count += 1
            results.append(
                {
                    "id": payload["item_pk"],
                    "ncr_number": NcmItem.objects.filter(pk=payload["item_pk"])
                    .values_list("ncr_number", flat=True)
                    .first(),
                    "status": "success",
                    "result": result_code,
                    "gate_pass_id": payload["gate_pass_id"],
                    "destination": payload["destination"],
                    "message": payload["message"],
                }
            )
        elif result_code in (GateEventOutcome.DENIED, GateEventOutcome.DUPLICATE):
            skipped_count += 1
            results.append(
                {
                    "id": payload["item_pk"],
                    "ncr_number": NcmItem.objects.filter(pk=payload["item_pk"])
                    .values_list("ncr_number", flat=True)
                    .first(),
                    "status": "skipped",
                    "result": result_code,
                    "error_code": (
                        "gate_interlock"
                        if result_code == GateEventOutcome.DENIED
                        else "duplicate_exit"
                    ),
                    "http_status": http_status,
                    "gate_pass_id": payload.get("gate_pass_id", ""),
                    "reason": payload["reason"],
                    "detail": payload["message"],
                }
            )
        else:
            error_count += 1
            results.append(
                {
                    "id": raw_id,
                    "ncr_number": None,
                    "status": "error",
                    "result": result_code,
                    "error_code": "not_found",
                    "http_status": http_status,
                    "detail": payload["message"],
                }
            )

    return {
        "total_requested": len(data["ids"]),
        "succeeded_count": succeeded_count,
        "skipped_count": skipped_count,
        "error_count": error_count,
        "results": results,
    }
