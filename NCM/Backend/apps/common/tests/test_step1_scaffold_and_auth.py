from unittest.mock import MagicMock, patch
import pytest
from django.conf import settings
from django.core.files.storage import default_storage


@pytest.mark.django_db
def test_health_endpoint_ok(api_client):
    mock_s3 = MagicMock()
    with patch("apps.common.services.boto3.client", return_value=mock_s3):
        resp = api_client.get("/api/v1/ncm/health/")

    assert resp.status_code == 200
    assert resp.json() == {
        "status": "ok",
        "module": "ncm",
        "db": "ok",
        "storage": "ok",
    }
    mock_s3.head_bucket.assert_called_once_with(Bucket=settings.AWS_STORAGE_BUCKET_NAME)


@pytest.mark.django_db
def test_health_endpoint_storage_degraded(api_client):
    mock_s3 = MagicMock()
    mock_s3.head_bucket.side_effect = RuntimeError("MinIO unreachable")
    with patch("apps.common.services.boto3.client", return_value=mock_s3):
        resp = api_client.get("/api/v1/ncm/health/")

    assert resp.status_code == 503
    assert resp.json()["status"] == "degraded"
    assert resp.json()["db"] == "ok"
    assert resp.json()["storage"] == "error"


@pytest.mark.django_db
def test_jwt_auth_valid_vs_wrong_secret_and_unauthenticated(api_client, jwt_factory):
    from apps.common.models import NcmRole, NcmRoleAssignment

    NcmRoleAssignment.objects.create(
        user_id=201,
        username="qa.user",
        ncm_role=NcmRole.QA_LEAD,
        plant_id="plant-1",
        badge_id="QA-01",
    )

    # No token -> 401
    resp_anon = api_client.get("/api/v1/ncm/me/")
    assert resp_anon.status_code == 401

    # Wrong secret -> 401
    bad_token = jwt_factory(user_id=201, username="qa.user", secret_key="wrong-secret-key")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {bad_token}")
    resp_bad = api_client.get("/api/v1/ncm/me/")
    assert resp_bad.status_code == 401

    # Shared SECRET_KEY -> 200
    good_token = jwt_factory(user_id=201, username="qa.user")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {good_token}")
    resp_ok = api_client.get("/api/v1/ncm/me/")
    assert resp_ok.status_code == 200
    assert resp_ok.json()["user_id"] == 201
    assert resp_ok.json()["ncm_role"] == "qa_lead"


def test_storage_prefix_and_cors_settings():
    normalized = default_storage._normalize_name("evidence/photo.png")
    assert normalized.startswith("ncm/")
    assert "http://localhost:5173" in settings.CORS_ALLOWED_ORIGINS
    assert "http://127.0.0.1:5173" in settings.CORS_ALLOWED_ORIGINS
    assert settings.CORS_ALLOW_CREDENTIALS is True
