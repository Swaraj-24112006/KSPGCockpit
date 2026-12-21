import csv
import io
from decimal import Decimal, InvalidOperation
from django.db import IntegrityError, transaction
from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied, ValidationError

from apps.common.models import NcmRole
from apps.common.services import log_audit
from apps.masterdata.models import (
    CategoryAgeingThreshold,
    MaterialMasterItem,
    MinifactoryLine,
    PlantSite,
    ProductCategory,
    QuarantineLocation,
    UomChoices,
)

# Canonical defaults ported from Frontend/src/data/mockData.ts
DEFAULT_PLANTS = [
    {
        "plant_id": "plant-1",
        "code": "FAC-01",
        "name": "Vortex Central Manufacturing Facility",
        "location": "Industrial Campus · Building A",
    }
]

DEFAULT_MINIFACTORIES = [
    {
        "line_id": "line-mf01",
        "plant_id": "plant-1",
        "code": "MF-01",
        "name": "MF-01 Stator Stamping & Winding",
        "supervisor": "R. Kincaid",
        "current_cycle_rate": "48 units/hr",
    },
    {
        "line_id": "line-mf02",
        "plant_id": "plant-1",
        "code": "MF-02",
        "name": "MF-02 Rotor CNC & Dynamic Balance",
        "supervisor": "T. Vance",
        "current_cycle_rate": "36 units/hr",
    },
    {
        "line_id": "line-mf03",
        "plant_id": "plant-1",
        "code": "MF-03",
        "name": "MF-03 SMT Inverter PCB Assembly",
        "supervisor": "M. Zhang",
        "current_cycle_rate": "120 boards/hr",
    },
    {
        "line_id": "line-mf04",
        "plant_id": "plant-1",
        "code": "MF-04",
        "name": "MF-04 HV Cell Busbar Laser Weld",
        "supervisor": "K. Novak",
        "current_cycle_rate": "24 packs/hr",
    },
    {
        "line_id": "line-mf05",
        "plant_id": "plant-1",
        "code": "MF-05",
        "name": "MF-05 E-Axle Gearbox & Dyno Test",
        "supervisor": "H. Weber",
        "current_cycle_rate": "18 drives/hr",
    },
    {
        "line_id": "line-mf06",
        "plant_id": "plant-1",
        "code": "MF-06",
        "name": "MF-06 Structural Casting & Endplate",
        "supervisor": "L. Morales",
        "current_cycle_rate": "30 castings/hr",
    },
]

DEFAULT_QUARANTINE_LOCATIONS = [
    ("BAY-A-01", "Bay A · Rack 01 (HV Isolation Cage)"),
    ("BAY-A-02", "Bay A · Rack 02 (Powertrain Stator Pen)"),
    ("BAY-B-01", "Bay B · Rack 01 (ESD PCB Clean Cabinet)"),
    ("BAY-B-02", "Bay B · Rack 02 (Battery Busbar Vault)"),
    ("BAY-C-01", "Bay C · Rack 01 (E-Axle Gearbox Zone)"),
    ("BAY-C-02", "Bay C · Rack 02 (Heavy Casting Floor Pen)"),
    ("REW-R-01", "Rework Buffer · R-01 (Machining Bay)"),
]

DEFAULT_CATEGORY_THRESHOLDS = [
    {
        "category_id": ProductCategory.POWER_ELECTRONICS,
        "category_name": ProductCategory.POWER_ELECTRONICS,
        "warning_hours": 12,
        "critical_hours": 24,
        "auto_alert_enabled": True,
        "target_role": NcmRole.QA_LEAD,
        "description": "High-value SiC modules, gate driver boards, and DC link capacitors. Vulnerable to moisture and thermal oxidation.",
    },
    {
        "category_id": ProductCategory.BATTERY_PACKS,
        "category_name": ProductCategory.BATTERY_PACKS,
        "warning_hours": 8,
        "critical_hours": 18,
        "auto_alert_enabled": True,
        "target_role": NcmRole.QA_LEAD,
        "description": "High-voltage cell packs, laser-welded busbars, and BMS links. High safety criticality and cell balance degradation risks.",
    },
    {
        "category_id": ProductCategory.STATOR_ROTOR,
        "category_name": ProductCategory.STATOR_ROTOR,
        "warning_hours": 16,
        "critical_hours": 32,
        "auto_alert_enabled": True,
        "target_role": "all",
        "description": "Stator laminate cores, automated hairpins, and turned rotor shafts. Line bottleneck risk for motor dyno lines.",
    },
    {
        "category_id": ProductCategory.TRANSMISSION,
        "category_name": ProductCategory.TRANSMISSION,
        "warning_hours": 20,
        "critical_hours": 40,
        "auto_alert_enabled": True,
        "target_role": "all",
        "description": "Planetary gear carriers, differential pinions, and e-axle casings. High unit cost and floor storage footprint.",
    },
    {
        "category_id": ProductCategory.STRUCTURAL_CASTINGS,
        "category_name": ProductCategory.STRUCTURAL_CASTINGS,
        "warning_hours": 24,
        "critical_hours": 48,
        "auto_alert_enabled": True,
        "target_role": NcmRole.QA_LEAD,
        "description": "Die-cast crash structures, endplates, and stator housings. Supplier containment and metallurgy review dependent.",
    },
]

DEFAULT_MATERIAL_MASTER = [
    {
        "material_code": "PA-8840-E",
        "material_description": "800V SiC Power Inverter Enclosure",
        "product_category": ProductCategory.POWER_ELECTRONICS,
        "default_line_id": "line-mf04",
        "default_quarantine_location": "Bay A · Rack 01 (HV Isolation Cage)",
        "uom": UomChoices.EA,
        "standard_cost_usd": Decimal("1450.00"),
    },
    {
        "material_code": "ST-1100-W",
        "material_description": "Stator Core Laminate Assembly",
        "product_category": ProductCategory.STATOR_ROTOR,
        "default_line_id": "line-mf01",
        "default_quarantine_location": "Bay A · Rack 02 (Powertrain Stator Pen)",
        "uom": UomChoices.ASY,
        "standard_cost_usd": Decimal("680.00"),
    },
    {
        "material_code": "SH-4420-G",
        "material_description": "Dynamic Drive Rotor Shaft",
        "product_category": ProductCategory.STATOR_ROTOR,
        "default_line_id": "line-mf02",
        "default_quarantine_location": "Bay A · Rack 02 (Powertrain Stator Pen)",
        "uom": UomChoices.EA,
        "standard_cost_usd": Decimal("920.00"),
    },
    {
        "material_code": "CB-9020-X",
        "material_description": "Gate Driver High-Voltage Board",
        "product_category": ProductCategory.POWER_ELECTRONICS,
        "default_line_id": "line-mf03",
        "default_quarantine_location": "Bay B · Rack 01 (ESD PCB Clean Cabinet)",
        "uom": UomChoices.PNL,
        "standard_cost_usd": Decimal("1850.00"),
    },
    {
        "material_code": "EX-3300-T",
        "material_description": "Rear E-Axle Planetary Gearbox Subassembly",
        "product_category": ProductCategory.TRANSMISSION,
        "default_line_id": "line-mf05",
        "default_quarantine_location": "Bay C · Rack 01 (E-Axle Gearbox Zone)",
        "uom": UomChoices.ASY,
        "standard_cost_usd": Decimal("3400.00"),
    },
    {
        "material_code": "HV-7700-B",
        "material_description": "Battery Module Die-Cast Structural Endplate",
        "product_category": ProductCategory.STRUCTURAL_CASTINGS,
        "default_line_id": "line-mf06",
        "default_quarantine_location": "Bay C · Rack 02 (Heavy Casting Floor Pen)",
        "uom": UomChoices.EA,
        "standard_cost_usd": Decimal("2150.00"),
    },
    {
        "material_code": "RT-2200-S",
        "material_description": "Synchronous Rotor Core Subassembly",
        "product_category": ProductCategory.STATOR_ROTOR,
        "default_line_id": "line-mf02",
        "default_quarantine_location": "Bay A · Rack 02 (Powertrain Stator Pen)",
        "uom": UomChoices.ASY,
        "standard_cost_usd": Decimal("790.00"),
    },
    {
        "material_code": "BB-5520-C",
        "material_description": "Cell Pack Copper Busbar Terminal",
        "product_category": ProductCategory.BATTERY_PACKS,
        "default_line_id": "line-mf04",
        "default_quarantine_location": "Bay B · Rack 02 (Battery Busbar Vault)",
        "uom": UomChoices.SET,
        "standard_cost_usd": Decimal("2200.00"),
    },
    {
        "material_code": "INV-9400-M",
        "material_description": "Dual-Stage DC-Link Capacitor Bank",
        "product_category": ProductCategory.POWER_ELECTRONICS,
        "default_line_id": "line-mf03",
        "default_quarantine_location": "Bay B · Rack 01 (ESD PCB Clean Cabinet)",
        "uom": UomChoices.EA,
        "standard_cost_usd": Decimal("1320.00"),
    },
    {
        "material_code": "GB-6100-P",
        "material_description": "Helical Differential Pinion Carrier",
        "product_category": ProductCategory.TRANSMISSION,
        "default_line_id": "line-mf05",
        "default_quarantine_location": "Bay C · Rack 01 (E-Axle Gearbox Zone)",
        "uom": UomChoices.ASY,
        "standard_cost_usd": Decimal("2650.00"),
    },
]

SNAPSHOT_FIELDS = {
    PlantSite: ("id", "plant_id", "code", "name", "location", "active"),
    MinifactoryLine: (
        "id",
        "plant_id",
        "line_id",
        "code",
        "name",
        "supervisor",
        "current_cycle_rate",
        "active",
    ),
    MaterialMasterItem: (
        "id",
        "plant_id",
        "material_code",
        "material_description",
        "product_category",
        "default_line_id",
        "default_quarantine_location",
        "uom",
        "standard_cost_usd",
        "active",
    ),
    QuarantineLocation: ("id", "plant_id", "name", "code", "active"),
    CategoryAgeingThreshold: (
        "id",
        "plant_id",
        "category_id",
        "category_name",
        "warning_hours",
        "critical_hours",
        "auto_alert_enabled",
        "target_role",
        "description",
        "active",
    ),
}


def _snapshot(obj) -> dict:
    fields = SNAPSHOT_FIELDS[type(obj)]
    result = {}
    for field in fields:
        val = getattr(obj, field)
        if isinstance(val, Decimal):
            val = str(val)
        result[field] = val
    return result


def _resolve_target_plant(data: dict, actor_plant_id: str, is_superadmin: bool) -> str:
    requested = str(data.get("plant_id") or "").strip()
    if is_superadmin:
        if not requested and actor_plant_id:
            return actor_plant_id
        if not requested:
            raise ValidationError({"plant_id": "plant_id is required."})
        return requested
    if actor_plant_id:
        if requested and requested != actor_plant_id:
            raise PermissionDenied("Cannot create or modify masterdata for another plant.")
        return actor_plant_id
    if not requested:
        raise ValidationError({"plant_id": "plant_id is required."})
    return requested


def _enforce_existing_plant_scope(obj, actor_plant_id: str, is_superadmin: bool) -> None:
    if is_superadmin:
        return
    if actor_plant_id and str(obj.plant_id) != str(actor_plant_id):
        raise PermissionDenied("Cannot modify masterdata outside your assigned plant.")


def _prepare_entity_data(model, data: dict, existing=None) -> dict:
    cleaned = dict(data)
    if model is MinifactoryLine:
        if "code" in cleaned and cleaned["code"]:
            cleaned["code"] = cleaned["code"].strip().upper()
        if existing is None and not cleaned.get("line_id") and cleaned.get("code"):
            cleaned["line_id"] = f"line-{cleaned['code'].lower().replace('-', '')}"
    elif model is MaterialMasterItem:
        if "material_code" in cleaned and cleaned["material_code"]:
            cleaned["material_code"] = cleaned["material_code"].strip().upper()
    elif model is QuarantineLocation:
        if "name" in cleaned and cleaned["name"]:
            cleaned["name"] = cleaned["name"].strip()
    elif model is CategoryAgeingThreshold:
        warning = cleaned.get(
            "warning_hours", existing.warning_hours if existing else None
        )
        critical = cleaned.get(
            "critical_hours", existing.critical_hours if existing else None
        )
        if warning is not None and warning <= 0:
            raise ValidationError(
                {"warning_hours": "Threshold hours must be greater than zero."}
            )
        if critical is not None and critical <= 0:
            raise ValidationError(
                {"critical_hours": "Threshold hours must be greater than zero."}
            )
        if warning is not None and critical is not None and warning >= critical:
            raise ValidationError(
                {
                    "warning_hours": (
                        "Warning SLA threshold must be strictly less than Critical SLA threshold."
                    )
                }
            )
        if existing is None and not cleaned.get("category_name") and cleaned.get("category_id"):
            cleaned["category_name"] = cleaned["category_id"]
    return cleaned


def create_masterdata_item(
    model,
    *,
    data: dict,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
):
    payload = _prepare_entity_data(model, data)
    payload["plant_id"] = _resolve_target_plant(payload, actor_plant_id, is_superadmin)
    payload["created_by_id"] = actor_id
    payload["created_by_username"] = actor_username

    try:
        with transaction.atomic():
            obj = model.objects.create(**payload)
            log_audit(
                entity_type=model.__name__,
                entity_id=obj.pk,
                action="CREATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=None,
                after=_snapshot(obj),
                ip=ip,
            )
            return obj
    except IntegrityError as exc:
        raise ValidationError(
            {"non_field_errors": [f"Duplicate {model.__name__} entry for this plant."]}
        ) from exc


def update_masterdata_item(
    model,
    *,
    pk: int,
    data: dict,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
):
    try:
        with transaction.atomic():
            obj = get_object_or_404(model.objects.select_for_update(), pk=pk)
            _enforce_existing_plant_scope(obj, actor_plant_id, is_superadmin)
            if "plant_id" in data and data["plant_id"] != obj.plant_id:
                _enforce_existing_plant_scope(
                    type("Target", (), {"plant_id": data["plant_id"]})(),
                    actor_plant_id,
                    is_superadmin,
                )
            payload = _prepare_entity_data(model, data, existing=obj)
            before = _snapshot(obj)
            for field, val in payload.items():
                setattr(obj, field, val)
            obj.save()
            log_audit(
                entity_type=model.__name__,
                entity_id=obj.pk,
                action="UPDATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=before,
                after=_snapshot(obj),
                ip=ip,
            )
            return obj
    except IntegrityError as exc:
        raise ValidationError(
            {"non_field_errors": [f"Duplicate {model.__name__} entry for this plant."]}
        ) from exc


def soft_delete_masterdata_item(
    model,
    *,
    pk: int,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
):
    with transaction.atomic():
        obj = get_object_or_404(model.objects.select_for_update(), pk=pk)
        _enforce_existing_plant_scope(obj, actor_plant_id, is_superadmin)
        before = _snapshot(obj)
        if obj.active:
            obj.active = False
            obj.save(update_fields=["active", "updated_at"])
        log_audit(
            entity_type=model.__name__,
            entity_id=obj.pk,
            action="SOFT_DELETE",
            actor_id=actor_id,
            actor_username=actor_username,
            before=before,
            after=_snapshot(obj),
            ip=ip,
        )
        return obj


def reset_thresholds_to_defaults(
    *,
    plant_id: str | None,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
) -> list[CategoryAgeingThreshold]:
    target_plant = _resolve_target_plant(
        {"plant_id": plant_id} if plant_id else {},
        actor_plant_id,
        is_superadmin,
    )
    updated_rows: list[CategoryAgeingThreshold] = []
    with transaction.atomic():
        for default in DEFAULT_CATEGORY_THRESHOLDS:
            existing = (
                CategoryAgeingThreshold.objects.select_for_update()
                .filter(plant_id=target_plant, category_id=default["category_id"])
                .first()
            )
            if existing is None:
                obj = CategoryAgeingThreshold.objects.create(
                    plant_id=target_plant,
                    created_by_id=actor_id,
                    created_by_username=actor_username,
                    active=True,
                    **default,
                )
                log_audit(
                    entity_type="CategoryAgeingThreshold",
                    entity_id=obj.pk,
                    action="RESET_CREATE",
                    actor_id=actor_id,
                    actor_username=actor_username,
                    before=None,
                    after=_snapshot(obj),
                    ip=ip,
                )
            else:
                before = _snapshot(existing)
                for k, v in default.items():
                    setattr(existing, k, v)
                existing.active = True
                existing.save()
                obj = existing
                log_audit(
                    entity_type="CategoryAgeingThreshold",
                    entity_id=obj.pk,
                    action="RESET_UPDATE",
                    actor_id=actor_id,
                    actor_username=actor_username,
                    before=before,
                    after=_snapshot(obj),
                    ip=ip,
                )
            updated_rows.append(obj)
    return updated_rows


def bulk_import_materials_csv(
    *,
    csv_text: str,
    plant_id: str | None,
    update_existing: bool = False,
    dry_run: bool = False,
    actor_id: int,
    actor_username: str,
    actor_plant_id: str,
    is_superadmin: bool,
    ip: str | None = None,
) -> dict:
    target_plant = _resolve_target_plant(
        {"plant_id": plant_id} if plant_id else {},
        actor_plant_id,
        is_superadmin,
    )
    if not csv_text or not csv_text.strip():
        raise ValidationError({"file": "CSV content is empty."})

    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    if not reader.fieldnames:
        raise ValidationError({"file": "CSV header row is missing."})

    normalized_headers = {h.strip() for h in reader.fieldnames if h}
    required_headers = {"material_code", "material_description", "product_category"}
    missing_headers = sorted(required_headers - normalized_headers)
    if missing_headers:
        raise ValidationError(
            {"file": f"Missing required CSV columns: {', '.join(missing_headers)}"}
        )

    valid_categories = set(ProductCategory.values)
    valid_uoms = set(UomChoices.values)
    seen_codes: set[str] = set()

    results = []
    created_count = 0
    updated_count = 0
    error_count = 0
    total_rows = 0

    for idx, raw_row in enumerate(reader, start=1):
        total_rows += 1
        row = {
            (k.strip() if k else ""): (v.strip() if isinstance(v, str) else "")
            for k, v in raw_row.items()
        }
        errors: dict[str, list[str]] = {}

        code = row.get("material_code", "").upper()
        desc = row.get("material_description", "")
        category = row.get("product_category", "")
        default_line = row.get("default_line_id", "")
        default_loc = row.get("default_quarantine_location", "")
        uom = (row.get("uom") or UomChoices.EA).upper()
        cost_raw = row.get("standard_cost_usd") or "0"
        active_raw = (row.get("active") or "true").lower()

        if not code:
            errors.setdefault("material_code", []).append("This field is required.")
        elif code in seen_codes:
            errors.setdefault("material_code", []).append(
                "Duplicate material_code within CSV file."
            )
        else:
            seen_codes.add(code)

        if not desc:
            errors.setdefault("material_description", []).append("This field is required.")

        if category not in valid_categories:
            errors.setdefault("product_category", []).append(
                f"Invalid product_category '{category}'."
            )

        if uom not in valid_uoms:
            errors.setdefault("uom", []).append(
                f"Invalid uom '{uom}'. Must be one of: {', '.join(sorted(valid_uoms))}."
            )

        try:
            cost = Decimal(cost_raw)
            if cost < 0:
                errors.setdefault("standard_cost_usd", []).append(
                    "Standard cost must be >= 0."
                )
        except InvalidOperation:
            cost = Decimal("0")
            errors.setdefault("standard_cost_usd", []).append("Invalid decimal number.")

        if active_raw in ("true", "1", "yes"):
            active = True
        elif active_raw in ("false", "0", "no"):
            active = False
        else:
            active = True
            errors.setdefault("active", []).append("Must be true/false or 1/0.")

        if errors:
            error_count += 1
            results.append(
                {
                    "row": idx,
                    "material_code": code,
                    "status": "error",
                    "id": None,
                    "errors": errors,
                }
            )
            continue

        with transaction.atomic():
            existing = (
                MaterialMasterItem.objects.select_for_update()
                .filter(plant_id=target_plant, material_code=code)
                .first()
            )
            if existing is not None and not update_existing:
                error_count += 1
                results.append(
                    {
                        "row": idx,
                        "material_code": code,
                        "status": "error",
                        "id": existing.pk,
                        "errors": {
                            "material_code": [
                                f"Material code '{code}' already exists for plant '{target_plant}'."
                            ]
                        },
                    }
                )
                continue

            if dry_run:
                action_status = "would_update" if existing else "would_create"
                if existing:
                    updated_count += 1
                else:
                    created_count += 1
                results.append(
                    {
                        "row": idx,
                        "material_code": code,
                        "status": action_status,
                        "id": existing.pk if existing else None,
                        "errors": {},
                    }
                )
                continue

            if existing is not None:
                before = _snapshot(existing)
                existing.material_description = desc
                existing.product_category = category
                existing.default_line_id = default_line
                existing.default_quarantine_location = default_loc
                existing.uom = uom
                existing.standard_cost_usd = cost
                existing.active = active
                existing.save()
                log_audit(
                    entity_type="MaterialMasterItem",
                    entity_id=existing.pk,
                    action="BULK_IMPORT_UPDATE",
                    actor_id=actor_id,
                    actor_username=actor_username,
                    before=before,
                    after=_snapshot(existing),
                    ip=ip,
                )
                updated_count += 1
                results.append(
                    {
                        "row": idx,
                        "material_code": code,
                        "status": "updated",
                        "id": existing.pk,
                        "errors": {},
                    }
                )
            else:
                obj = MaterialMasterItem.objects.create(
                    plant_id=target_plant,
                    material_code=code,
                    material_description=desc,
                    product_category=category,
                    default_line_id=default_line,
                    default_quarantine_location=default_loc,
                    uom=uom,
                    standard_cost_usd=cost,
                    active=active,
                    created_by_id=actor_id,
                    created_by_username=actor_username,
                )
                log_audit(
                    entity_type="MaterialMasterItem",
                    entity_id=obj.pk,
                    action="BULK_IMPORT_CREATE",
                    actor_id=actor_id,
                    actor_username=actor_username,
                    before=None,
                    after=_snapshot(obj),
                    ip=ip,
                )
                created_count += 1
                results.append(
                    {
                        "row": idx,
                        "material_code": code,
                        "status": "created",
                        "id": obj.pk,
                        "errors": {},
                    }
                )

    return {
        "plant_id": target_plant,
        "dry_run": dry_run,
        "total_rows": total_rows,
        "created_count": created_count,
        "updated_count": updated_count,
        "error_count": error_count,
        "results": results,
    }


def seed_default_masterdata(
    *,
    actor_id: int = 0,
    actor_username: str = "system:seed_masterdata",
    reset: bool = False,
) -> dict:
    """Idempotently seed PlantSite, 6 lines, 7 locations, 5 thresholds, and 10 materials."""
    counts = {"created": 0, "updated": 0, "skipped": 0}

    def _upsert(model, lookup: dict, defaults: dict):
        obj = model.objects.select_for_update().filter(**lookup).first()
        if obj is None:
            obj = model.objects.create(
                **lookup,
                **defaults,
                created_by_id=actor_id,
                created_by_username=actor_username,
            )
            log_audit(
                entity_type=model.__name__,
                entity_id=obj.pk,
                action="SEED_CREATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=None,
                after=_snapshot(obj),
            )
            counts["created"] += 1
        elif reset:
            before = _snapshot(obj)
            for k, v in defaults.items():
                setattr(obj, k, v)
            obj.active = True
            obj.save()
            log_audit(
                entity_type=model.__name__,
                entity_id=obj.pk,
                action="SEED_UPDATE",
                actor_id=actor_id,
                actor_username=actor_username,
                before=before,
                after=_snapshot(obj),
            )
            counts["updated"] += 1
        else:
            counts["skipped"] += 1

    with transaction.atomic():
        for plant in DEFAULT_PLANTS:
            _upsert(
                PlantSite,
                {"plant_id": plant["plant_id"]},
                {
                    "code": plant["code"],
                    "name": plant["name"],
                    "location": plant["location"],
                },
            )

        for line in DEFAULT_MINIFACTORIES:
            _upsert(
                MinifactoryLine,
                {"plant_id": line["plant_id"], "line_id": line["line_id"]},
                {
                    "code": line["code"],
                    "name": line["name"],
                    "supervisor": line["supervisor"],
                    "current_cycle_rate": line["current_cycle_rate"],
                },
            )

        for code, loc_name in DEFAULT_QUARANTINE_LOCATIONS:
            _upsert(
                QuarantineLocation,
                {"plant_id": "plant-1", "name": loc_name},
                {"code": code},
            )

        for threshold in DEFAULT_CATEGORY_THRESHOLDS:
            _upsert(
                CategoryAgeingThreshold,
                {"plant_id": "plant-1", "category_id": threshold["category_id"]},
                {
                    "category_name": threshold["category_name"],
                    "warning_hours": threshold["warning_hours"],
                    "critical_hours": threshold["critical_hours"],
                    "auto_alert_enabled": threshold["auto_alert_enabled"],
                    "target_role": threshold["target_role"],
                    "description": threshold["description"],
                },
            )

        for material in DEFAULT_MATERIAL_MASTER:
            _upsert(
                MaterialMasterItem,
                {"plant_id": "plant-1", "material_code": material["material_code"]},
                {
                    "material_description": material["material_description"],
                    "product_category": material["product_category"],
                    "default_line_id": material["default_line_id"],
                    "default_quarantine_location": material["default_quarantine_location"],
                    "uom": material["uom"],
                    "standard_cost_usd": material["standard_cost_usd"],
                },
            )

    return counts
