from datetime import timedelta
import jwt
import pytest
from django.conf import settings
from django.test.utils import override_settings
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.test import APIRequestFactory, force_authenticate
from rest_framework.views import APIView

from apps.common.authentication import CockpitTokenUser
from apps.common.context import get_ncm_context
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment, NcmSignoffPin
from apps.common.permissions import (
    HasNcmRole,
    IsQa,
    PlantScoped,
    PlantScopedMixin,
    scope_queryset_to_plant,
)
from apps.common.services import log_audit


class _QaOnlyView(APIView):
    permission_classes = [IsAuthenticated, IsQa]

    def get(self, request):
        return Response({"ok": True})


class _CftOnlyView(APIView):
    permission_classes = [
        IsAuthenticated,
        HasNcmRole(NcmRole.CFT_MEMBER),
    ]

    def get(self, request):
        return Response({"ok": True})


class _PlantObjectView(APIView):
    permission_classes = [IsAuthenticated, PlantScoped]

    def get(self, request, plant_id):
        class _DummyObj:
            def __init__(self, pid):
                self.plant_id = pid

        obj = _DummyObj(plant_id)
        self.check_object_permissions(request, obj)
        return Response({"plant_id": plant_id})


@pytest.mark.django_db
def test_context_resolution_caching_and_missing_assignment_403(
    api_client, jwt_factory, django_assert_num_queries
):
    # User without assignment -> 403
    token_no_role = jwt_factory(user_id=999, username="unassigned", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token_no_role}")
    resp = api_client.get("/api/v1/ncm/me/")
    assert resp.status_code == 403

    # Inactive assignment -> 403
    assignment = NcmRoleAssignment.objects.create(
        user_id=301,
        username="op.one",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-301",
        active=False,
    )
    token_op = jwt_factory(user_id=301, username="op.one", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token_op}")
    assert api_client.get("/api/v1/ncm/me/").status_code == 403

    # Activate assignment -> cached on request (only 1 DB query for repeated calls)
    assignment.active = True
    assignment.save()
    rf = APIRequestFactory()
    req = rf.get("/api/v1/ncm/me/")
    req.user = CockpitTokenUser(
        {
            "user_id": 301,
            "username": "op.one",
            "plant_id": "plant-1",
            "role_category": "initiator",
            "is_superadmin": False,
        }
    )
    with django_assert_num_queries(1):
        ctx1 = get_ncm_context(req)
        ctx2 = get_ncm_context(req)
    assert ctx1 is ctx2
    assert ctx1.ncm_role == NcmRole.SCANNER
    assert ctx1.badge_id == "SC-301"


@pytest.mark.django_db
def test_role_gating_and_superadmin_override(api_client, jwt_factory):
    NcmRoleAssignment.objects.create(
        user_id=401,
        username="qa.user",
        ncm_role=NcmRole.QA,
        plant_id="plant-1",
        badge_id="QA-401",
    )
    NcmRoleAssignment.objects.create(
        user_id=402,
        username="scan.op",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-402",
    )
    NcmRoleAssignment.objects.create(
        user_id=403,
        username="cft.eng",
        ncm_role=NcmRole.CFT_MEMBER,
        plant_id="plant-1",
        badge_id="CF-403",
    )
    NcmRoleAssignment.objects.create(
        user_id=404,
        username="coord.pm",
        ncm_role=NcmRole.NCM_COORDINATOR,
        plant_id="plant-1",
        badge_id="CO-404",
    )

    rf = APIRequestFactory()
    qa_view = _QaOnlyView.as_view()
    cft_view = _CftOnlyView.as_view()

    def _call(view, user_id, username, role_category="initiator", is_superadmin=False, headers=None):
        req = rf.get("/dummy/", **(headers or {}))
        force_authenticate(
            req,
            user=CockpitTokenUser(
                {
                    "user_id": user_id,
                    "username": username,
                    "plant_id": "plant-1",
                    "role_category": role_category,
                    "is_superadmin": is_superadmin,
                }
            ),
        )
        return view(req)

    assert _call(qa_view, 401, "qa.user").status_code == 200
    assert _call(qa_view, 402, "scan.op").status_code == 403
    assert _call(qa_view, 404, "coord.pm").status_code == 403
    assert _call(cft_view, 403, "cft.eng").status_code == 200
    assert _call(cft_view, 402, "scan.op").status_code == 403

    # Unassigned SuperAdmin defaults to ncm_coordinator (cannot bypass QA), and honors X-NCM-Role override
    assert _call(qa_view, 1, "super", role_category="superadmin", is_superadmin=True).status_code == 403
    assert (
        _call(
            qa_view,
            1,
            "super",
            role_category="superadmin",
            is_superadmin=True,
            headers={"HTTP_X_NCM_ROLE": "qa"},
        ).status_code
        == 200
    )
    assert (
        _call(
            cft_view,
            1,
            "super",
            role_category="superadmin",
            is_superadmin=True,
            headers={"HTTP_X_NCM_ROLE": "cft_member"},
        ).status_code
        == 200
    )


@pytest.mark.django_db
def test_plant_scoping_queryset_and_object_permission():
    NcmRoleAssignment.objects.create(
        user_id=501,
        username="plant1.user",
        ncm_role=NcmRole.QA,
        plant_id="plant-1",
    )
    NcmRoleAssignment.objects.create(
        user_id=502,
        username="plant2.user",
        ncm_role=NcmRole.QA,
        plant_id="plant-2",
    )

    rf = APIRequestFactory()
    plant_view = _PlantObjectView.as_view()

    req_p1 = rf.get("/dummy/")
    force_authenticate(
        req_p1,
        user=CockpitTokenUser(
            {
                "user_id": 501,
                "username": "plant1.user",
                "plant_id": "plant-1",
                "role_category": "initiator",
                "is_superadmin": False,
            }
        ),
    )

    assert plant_view(req_p1, plant_id="plant-1").status_code == 200
    assert plant_view(req_p1, plant_id="plant-2").status_code == 403

    scoped = scope_queryset_to_plant(NcmRoleAssignment.objects.all(), req_p1)
    assert list(scoped.values_list("plant_id", flat=True)) == ["plant-1"]

    # Superadmin sees all plants
    req_sa = rf.get("/dummy/")
    sa_user = CockpitTokenUser(
        {
            "user_id": 1,
            "username": "super",
            "plant_id": "",
            "role_category": "superadmin",
            "is_superadmin": True,
        }
    )
    force_authenticate(req_sa, user=sa_user)
    req_sa.user = sa_user
    scoped_sa = scope_queryset_to_plant(NcmRoleAssignment.objects.all(), req_sa)
    assert set(scoped_sa.values_list("plant_id", flat=True)) == {"plant-1", "plant-2"}

    # Verify PlantScopedMixin filters queryset automatically in a DRF GenericAPIView
    from rest_framework import generics
    from apps.common.serializers import NcmRoleAssignmentSerializer

    class _ScopedAssignmentListView(PlantScopedMixin, generics.ListAPIView):
        queryset = NcmRoleAssignment.objects.all()
        serializer_class = NcmRoleAssignmentSerializer
        permission_classes = [IsAuthenticated, PlantScoped]

    mixin_view = _ScopedAssignmentListView.as_view()
    resp_p1 = mixin_view(req_p1)
    assert resp_p1.status_code == 200
    assert [row["plant_id"] for row in resp_p1.data["results"]] == ["plant-1"]

    resp_sa = mixin_view(req_sa)
    assert resp_sa.status_code == 200
    assert {row["plant_id"] for row in resp_sa.data["results"]} == {"plant-1", "plant-2"}


@pytest.mark.django_db
def test_role_assignment_crud_restricted_to_admin_superadmin(api_client, jwt_factory):
    # Non-admin denied
    user_token = jwt_factory(user_id=601, username="regular", role_category="initiator")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {user_token}")
    assert api_client.get("/api/v1/ncm/role-assignments/").status_code == 403

    # Plant admin can create in own plant, blocked from other plant
    admin_token = jwt_factory(
        user_id=602, username="plant1.admin", role_category="admin", plant_id="plant-1"
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {admin_token}")

    resp_other = api_client.post(
        "/api/v1/ncm/role-assignments/",
        {
            "user_id": 701,
            "username": "worker",
            "ncm_role": "scanner",
            "plant_id": "plant-2",
            "badge_id": "W-701",
        },
        format="json",
    )
    assert resp_other.status_code == 403

    resp_create = api_client.post(
        "/api/v1/ncm/role-assignments/",
        {
            "user_id": 701,
            "username": "worker",
            "ncm_role": "scanner",
            "plant_id": "plant-1",
            "badge_id": "W-701",
            "department": "Assembly",
        },
        format="json",
    )
    assert resp_create.status_code == 201
    assignment_id = resp_create.json()["id"]

    # Duplicate (user_id, plant_id) rejected
    resp_dup = api_client.post(
        "/api/v1/ncm/role-assignments/",
        {
            "user_id": 701,
            "username": "worker",
            "ncm_role": "qa",
            "plant_id": "plant-1",
        },
        format="json",
    )
    assert resp_dup.status_code == 400

    # Update & audit trail
    resp_patch = api_client.patch(
        f"/api/v1/ncm/role-assignments/{assignment_id}/",
        {"ncm_role": "cft_member"},
        format="json",
    )
    assert resp_patch.status_code == 200
    assert resp_patch.json()["ncm_role"] == "cft_member"
    assert AuditLog.objects.filter(
        entity_type="NcmRoleAssignment", entity_id=str(assignment_id), action="UPDATE"
    ).exists()

    # Superadmin can manage any plant and delete
    sa_token = jwt_factory(
        user_id=1, username="super", role_category="superadmin", plant_id="", is_superadmin=True
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {sa_token}")
    assert api_client.delete(f"/api/v1/ncm/role-assignments/{assignment_id}/").status_code == 204
    assert AuditLog.objects.filter(
        entity_type="NcmRoleAssignment", entity_id=str(assignment_id), action="DELETE"
    ).exists()


@pytest.mark.django_db
def test_signoff_pin_set_change_and_5_failure_lockout(api_client, jwt_factory):
    NcmRoleAssignment.objects.create(
        user_id=801,
        username="qa.pin",
        ncm_role=NcmRole.QA,
        plant_id="plant-1",
        badge_id="QA-801",
    )
    token = jwt_factory(user_id=801, username="qa.pin", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")

    # Initial set -> 201
    resp_set = api_client.post("/api/v1/ncm/pin/", {"new_pin": "1234"}, format="json")
    assert resp_set.status_code == 201

    pin_row = NcmSignoffPin.objects.get(user_id=801)
    assert pin_row.pin_hash != "1234"

    # Change without current_pin -> 400
    resp_missing = api_client.put("/api/v1/ncm/pin/", {"new_pin": "5678"}, format="json")
    assert resp_missing.status_code == 400

    # Change with valid current_pin -> 200
    resp_change = api_client.put(
        "/api/v1/ncm/pin/",
        {"current_pin": "1234", "new_pin": "5678"},
        format="json",
    )
    assert resp_change.status_code == 200

    # 4 failed attempts -> 400, 5th failed attempt -> 423 Locked for 15 minutes
    for attempt in range(1, 5):
        r = api_client.post("/api/v1/ncm/pin/verify/", {"pin": "0000"}, format="json")
        assert r.status_code == 400, f"Expected 400 on attempt {attempt}, got {r.status_code}"

    r5 = api_client.post("/api/v1/ncm/pin/verify/", {"pin": "0000"}, format="json")
    assert r5.status_code == 423

    pin_row.refresh_from_db()
    assert pin_row.failed_attempts == 5
    assert pin_row.locked_until is not None
    assert pin_row.locked_until > timezone.now() + timedelta(minutes=14)

    # Even correct PIN is rejected while locked
    r_while_locked = api_client.post("/api/v1/ncm/pin/verify/", {"pin": "5678"}, format="json")
    assert r_while_locked.status_code == 423

    # After lockout expires, valid PIN succeeds and resets failed_attempts
    pin_row.locked_until = timezone.now() - timedelta(seconds=1)
    pin_row.save(update_fields=["locked_until"])

    r_after_unlock = api_client.post("/api/v1/ncm/pin/verify/", {"pin": "5678"}, format="json")
    assert r_after_unlock.status_code == 200
    pin_row.refresh_from_db()
    assert pin_row.failed_attempts == 0
    assert pin_row.locked_until is None


@pytest.mark.django_db
def test_audit_log_immutability():
    entry = log_audit(
        entity_type="NcrRecord",
        entity_id="NCR-2026-0001",
        action="CREATE",
        actor_id=101,
        actor_username="operator",
        before=None,
        after={"status": "inward_logged"},
        ip="127.0.0.1",
    )
    assert entry.pk is not None

    with pytest.raises(PermissionError):
        entry.action = "TAMPERED"
        entry.save()

    with pytest.raises(PermissionError):
        entry.delete()

    with pytest.raises(PermissionError):
        AuditLog.objects.filter(pk=entry.pk).update(action="TAMPERED")

    with pytest.raises(PermissionError):
        AuditLog.objects.filter(pk=entry.pk).delete()

    assert AuditLog.objects.get(pk=entry.pk).action == "CREATE"


@pytest.mark.django_db
def test_cockpit_jwt_claims_and_deactivated_override_guard(api_client):
    now = timezone.now()

    def make_token(extra: dict) -> str:
        payload = {
            "token_type": "access",
            "exp": int((now + timedelta(hours=1)).timestamp()),
            "iat": int(now.timestamp()),
            "jti": f"cockpit-test-{extra.get('user_id', 1)}-{int(now.timestamp() * 1000)}",
            **extra,
        }
        return jwt.encode(payload, settings.SECRET_KEY, algorithm="HS256")

    # 1. Legacy Cockpit superadmin claims (role="superadmin", is_superuser=True)
    super_token = make_token(
        {
            "user_id": 701,
            "username": "cockpit.root",
            "role": "superadmin",
            "is_superuser": True,
        }
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {super_token}")
    resp_super = api_client.get("/api/v1/ncm/me/")
    assert resp_super.status_code == 200
    assert resp_super.data["is_superadmin"] is True
    assert resp_super.data["ncm_role"] == NcmRole.NCM_COORDINATOR

    # 2. Cockpit UserModuleRole claim (ncm_role="cft_member") falls back to plant-1 if plant unknown
    eng_token = make_token(
        {
            "user_id": 702,
            "username": "cockpit.eng",
            "plant_id": "KSPG-CHAKAN",
            "ncm_role": NcmRole.CFT_MEMBER,
        }
    )
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {eng_token}")
    resp_eng = api_client.get("/api/v1/ncm/me/")
    assert resp_eng.status_code == 200
    assert resp_eng.data["ncm_role"] == NcmRole.CFT_MEMBER
    assert resp_eng.data["plant_id"] == "plant-1"
    assert resp_eng.data["badge_id"] == "COCKPIT-702"

    # 3. Inactive NcmRoleAssignment in ncm_db overrides/blocks JWT ncm_role claim with 403
    NcmRoleAssignment.objects.create(
        user_id=702,
        username="cockpit.eng",
        ncm_role=NcmRole.CFT_MEMBER,
        plant_id="plant-1",
        badge_id="OP-702",
        active=False,
    )
    resp_blocked = api_client.get("/api/v1/ncm/me/")
    assert resp_blocked.status_code == 403
