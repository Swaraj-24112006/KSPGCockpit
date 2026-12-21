import io
import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command

from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.masterdata.models import (
    CategoryAgeingThreshold,
    MaterialMasterItem,
    MinifactoryLine,
    PlantSite,
    ProductCategory,
    QuarantineLocation,
)


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


@pytest.mark.django_db
def test_seed_masterdata_idempotent_and_audited():
    call_command("seed_masterdata")

    assert PlantSite.objects.count() == 1
    assert MinifactoryLine.objects.count() == 6
    assert list(
        MinifactoryLine.objects.order_by("code").values_list("code", flat=True)
    ) == ["MF-01", "MF-02", "MF-03", "MF-04", "MF-05", "MF-06"]
    assert QuarantineLocation.objects.count() == 7
    assert CategoryAgeingThreshold.objects.count() == 5
    assert MaterialMasterItem.objects.count() == 10

    battery_sla = CategoryAgeingThreshold.objects.get(
        plant_id="plant-1",
        category_id=ProductCategory.BATTERY_PACKS,
    )
    assert battery_sla.warning_hours == 8
    assert battery_sla.critical_hours == 18
    assert battery_sla.auto_alert_enabled is True
    assert battery_sla.target_role == NcmRole.QA_LEAD

    # Idempotent re-run
    out = io.StringIO()
    call_command("seed_masterdata", stdout=out)
    assert "created=0" in out.getvalue()
    assert PlantSite.objects.count() == 1
    assert AuditLog.objects.filter(action="SEED_CREATE").count() == 29


@pytest.mark.django_db
def test_masterdata_read_write_role_gating(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "op.user", NcmRole.LINE_OPERATOR, "plant-1")
    _assign(11, "eng.user", NcmRole.MFG_ENGINEER, "plant-1")
    _assign(12, "qa.user", NcmRole.QA_LEAD, "plant-1")
    _assign(13, "pm.user", NcmRole.PLANT_MANAGER, "plant-1")

    threshold = CategoryAgeingThreshold.objects.get(
        plant_id="plant-1",
        category_id=ProductCategory.POWER_ELECTRONICS,
    )
    material = MaterialMasterItem.objects.first()

    # Unassigned user -> 403 even on read
    unassigned_tok = jwt_factory(user_id=99, username="nobody", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {unassigned_tok}")
    assert api_client.get("/api/v1/ncm/masterdata/materials/").status_code == 403

    # Any NCM role can read all 5 endpoints
    op_tok = jwt_factory(user_id=10, username="op.user", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    for path in ("plants", "lines", "materials", "locations", "thresholds"):
        resp = api_client.get(f"/api/v1/ncm/masterdata/{path}/")
        assert resp.status_code == 200, f"Read failed on {path}"
        assert "results" in resp.json()

    # Line operator & mfg engineer cannot write materials or thresholds
    for uid, uname in ((10, "op.user"), (11, "eng.user")):
        tok = jwt_factory(user_id=uid, username=uname, plant_id="plant-1")
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")
        assert (
            api_client.post(
                "/api/v1/ncm/masterdata/locations/",
                {"name": "Bay Z"},
                format="json",
            ).status_code
            == 403
        )
        assert (
            api_client.patch(
                f"/api/v1/ncm/masterdata/thresholds/{threshold.pk}/",
                {"warning_hours": 10, "critical_hours": 20},
                format="json",
            ).status_code
            == 403
        )

    # QA lead CANNOT write materials/lines/locations/plants, CAN write thresholds
    qa_tok = jwt_factory(user_id=12, username="qa.user", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.patch(
            f"/api/v1/ncm/masterdata/materials/{material.pk}/",
            {"material_description": "Hacked"},
            format="json",
        ).status_code
        == 403
    )
    assert (
        api_client.post(
            "/api/v1/ncm/masterdata/locations/",
            {"name": "Bay Q"},
            format="json",
        ).status_code
        == 403
    )
    # Threshold validation: warning >= critical -> 400
    assert (
        api_client.patch(
            f"/api/v1/ncm/masterdata/thresholds/{threshold.pk}/",
            {"warning_hours": 24, "critical_hours": 24},
            format="json",
        ).status_code
        == 400
    )
    # Valid threshold update by QA lead -> 200 + audit
    resp_qa = api_client.patch(
        f"/api/v1/ncm/masterdata/thresholds/{threshold.pk}/",
        {"warning_hours": 10, "critical_hours": 22},
        format="json",
    )
    assert resp_qa.status_code == 200
    assert resp_qa.json()["warning_hours"] == 10
    assert AuditLog.objects.filter(
        entity_type="CategoryAgeingThreshold",
        entity_id=str(threshold.pk),
        action="UPDATE",
    ).exists()

    # Reset thresholds by QA lead -> 200
    resp_reset = api_client.post("/api/v1/ncm/masterdata/thresholds/reset/", {}, format="json")
    assert resp_reset.status_code == 200
    threshold.refresh_from_db()
    assert threshold.warning_hours == 12

    # Plant manager can create/update/soft-delete materials and lines
    pm_tok = jwt_factory(user_id=13, username="pm.user", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {pm_tok}")
    resp_mat = api_client.post(
        "/api/v1/ncm/masterdata/materials/",
        {
            "material_code": "NEW-100",
            "material_description": "Test Busbar",
            "product_category": ProductCategory.BATTERY_PACKS,
            "uom": "SET",
            "standard_cost_usd": "450.00",
        },
        format="json",
    )
    assert resp_mat.status_code == 201
    new_mat_id = resp_mat.json()["id"]

    # Cockpit admin can also write within their plant
    admin_tok = jwt_factory(
        user_id=14, username="plant1.admin", role_category="admin", plant_id="plant-1"
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_tok}")
    resp_loc = api_client.post(
        "/api/v1/ncm/masterdata/locations/",
        {"name": "Bay D · Rack 01", "code": "BAY-D-01"},
        format="json",
    )
    assert resp_loc.status_code == 201

    # Soft delete only (never hard delete)
    resp_del = api_client.delete(f"/api/v1/ncm/masterdata/materials/{new_mat_id}/")
    assert resp_del.status_code == 204
    deleted_obj = MaterialMasterItem.objects.get(pk=new_mat_id)
    assert deleted_obj.active is False
    assert AuditLog.objects.filter(
        entity_type="MaterialMasterItem",
        entity_id=str(new_mat_id),
        action="SOFT_DELETE",
    ).exists()


@pytest.mark.django_db
def test_masterdata_soft_delete_blocks_hard_delete_and_plant_scoping(
    api_client, jwt_factory
):
    call_command("seed_masterdata")
    mat = MaterialMasterItem.objects.first()

    with pytest.raises(PermissionError):
        mat.delete()
    with pytest.raises(PermissionError):
        MaterialMasterItem.objects.filter(pk=mat.pk).delete()

    # Superadmin creates material in plant-2 with same code as plant-1
    sa_tok = jwt_factory(
        user_id=1, username="super", role_category="superadmin", plant_id="", is_superadmin=True
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {sa_tok}")
    resp_p2 = api_client.post(
        "/api/v1/ncm/masterdata/materials/",
        {
            "plant_id": "plant-2",
            "material_code": mat.material_code,
            "material_description": "Plant 2 Variant",
            "product_category": mat.product_category,
            "uom": "EA",
            "standard_cost_usd": "100.00",
        },
        format="json",
    )
    assert resp_p2.status_code == 201
    p2_id = resp_p2.json()["id"]

    # Plant-1 admin cannot see or mutate plant-2 material
    admin_p1_tok = jwt_factory(
        user_id=20, username="p1.admin", role_category="admin", plant_id="plant-1"
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_p1_tok}")
    assert api_client.get(f"/api/v1/ncm/masterdata/materials/{p2_id}/").status_code == 404
    assert (
        api_client.post(
            "/api/v1/ncm/masterdata/materials/",
            {
                "plant_id": "plant-2",
                "material_code": "CROSS-PLANT",
                "material_description": "Blocked",
                "product_category": ProductCategory.POWER_ELECTRONICS,
            },
            format="json",
        ).status_code
        == 403
    )


@pytest.mark.django_db
def test_masterdata_search_and_filtering(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(30, "reader", NcmRole.DESIGN_ENGINEER, "plant-1")
    tok = jwt_factory(user_id=30, username="reader", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {tok}")

    resp_search = api_client.get("/api/v1/ncm/masterdata/materials/?search=PA-8840-E")
    assert resp_search.status_code == 200
    assert resp_search.json()["count"] == 1
    assert resp_search.json()["results"][0]["material_code"] == "PA-8840-E"

    resp_cat = api_client.get(
        "/api/v1/ncm/masterdata/materials/?product_category=Stator+%26+Rotor+Powertrain"
    )
    assert resp_cat.status_code == 200
    assert resp_cat.json()["count"] == 3


@pytest.mark.django_db
def test_material_csv_bulk_import_validation_report_and_upsert(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(40, "qa.lead", NcmRole.QA_LEAD, "plant-1")
    _assign(41, "pm.user", NcmRole.PLANT_MANAGER, "plant-1")

    # QA Lead denied bulk import
    qa_tok = jwt_factory(user_id=40, username="qa.lead", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
    assert (
        api_client.post(
            "/api/v1/ncm/masterdata/materials/bulk-import/",
            {"csv_content": "material_code,material_description,product_category\n"},
            format="json",
        ).status_code
        == 403
    )

    pm_tok = jwt_factory(user_id=41, username="pm.user", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {pm_tok}")

    csv_body = (
        "material_code,material_description,product_category,default_line_id,uom,standard_cost_usd\n"
        "CSV-100,Valid Inverter Module,Power Electronics & Inverters,line-mf03,EA,1500.50\n"
        "CSV-100,Duplicate In CSV,Power Electronics & Inverters,line-mf03,EA,100.00\n"
        ",Missing Code,Power Electronics & Inverters,line-mf03,EA,100.00\n"
        "CSV-101,Bad Category,Invalid Category,line-mf03,BADUOM,-5\n"
        "PA-8840-E,Already Exists In DB,Power Electronics & Inverters,line-mf04,EA,1499.00\n"
    )
    upload = SimpleUploadedFile("materials.csv", csv_body.encode("utf-8"), content_type="text/csv")
    resp = api_client.post(
        "/api/v1/ncm/masterdata/materials/bulk-import/",
        {"file": upload},
        format="multipart",
    )
    assert resp.status_code == 200
    data = resp.json()
    assert data["total_rows"] == 5
    assert data["created_count"] == 1
    assert data["updated_count"] == 0
    assert data["error_count"] == 4
    assert data["results"][0]["status"] == "created"
    assert "material_code" in data["results"][1]["errors"]
    assert "material_code" in data["results"][2]["errors"]
    assert "product_category" in data["results"][3]["errors"]
    assert "uom" in data["results"][3]["errors"]
    assert "standard_cost_usd" in data["results"][3]["errors"]
    assert "material_code" in data["results"][4]["errors"]

    assert MaterialMasterItem.objects.filter(
        plant_id="plant-1", material_code="CSV-100"
    ).exists()

    # Upsert mode updates existing PA-8840-E
    upsert_csv = (
        "material_code,material_description,product_category,default_line_id,uom,standard_cost_usd\n"
        "PA-8840-E,Updated 800V SiC Inverter,Power Electronics & Inverters,line-mf04,EA,1599.00\n"
    )
    resp_upsert = api_client.post(
        "/api/v1/ncm/masterdata/materials/bulk-import/",
        {"csv_content": upsert_csv, "update_existing": True},
        format="json",
    )
    assert resp_upsert.status_code == 200
    assert resp_upsert.json()["updated_count"] == 1
    pa = MaterialMasterItem.objects.get(plant_id="plant-1", material_code="PA-8840-E")
    assert pa.material_description == "Updated 800V SiC Inverter"
    assert AuditLog.objects.filter(
        entity_type="MaterialMasterItem",
        entity_id=str(pa.pk),
        action="BULK_IMPORT_UPDATE",
    ).exists()
