import json
import logging
import socket
import subprocess
import yaml
import pytest
from django.conf import settings
from django.core.cache import cache
from django.test import override_settings

from apps.common.logging import JsonLogFormatter
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.common.throttles import GateScanThrottle, SignoffThrottle


@pytest.mark.django_db
def test_openapi_schema_and_docs_endpoints(api_client):
    resp_schema = api_client.get("/api/v1/ncm/schema/")
    assert resp_schema.status_code == 200
    spec = yaml.safe_load(resp_schema.content.decode("utf-8"))

    server_urls = [s["url"] for s in spec.get("servers", [])]
    assert "https://cockpit.company.com/api/v1/ncm/" in server_urls
    assert "http://localhost:8007/api/v1/ncm/" in server_urls
    assert any("inward-scan" in p for p in spec.get("paths", {}))
    assert any("exit-scan" in p for p in spec.get("paths", {}))
    assert any("signoff" in p for p in spec.get("paths", {}))

    resp_docs = api_client.get("/api/v1/ncm/docs/")
    assert resp_docs.status_code == 200


def test_security_settings_port_8007_and_json_log_formatter():
    assert settings.NCM_PORT == 8007
    assert settings.CORS_ALLOW_ALL_ORIGINS is False
    assert settings.SECURE_CONTENT_TYPE_NOSNIFF is True
    assert settings.X_FRAME_OPTIONS == "DENY"
    assert settings.DATA_UPLOAD_MAX_MEMORY_SIZE == 5 * 1024 * 1024

    formatter = JsonLogFormatter()
    rec = logging.LogRecord(
        name="apps.common.security",
        level=logging.WARNING,
        pathname=__file__,
        lineno=10,
        msg="Test security event",
        args=(),
        exc_info=None,
    )
    rec.user_id = 42
    rec.plant_id = "plant-1"
    parsed = json.loads(formatter.format(rec))
    assert parsed["level"] == "WARNING"
    assert parsed["message"] == "Test security event"
    assert parsed["user_id"] == 42
    assert parsed["plant_id"] == "plant-1"


@pytest.mark.django_db
def test_denied_attempts_create_security_audit_logs(api_client, jwt_factory):
    # 401 unauthenticated attempt -> AUTH_FAILED AuditLog
    r_401 = api_client.get("/api/v1/ncm/me/")
    assert r_401.status_code == 401
    assert AuditLog.objects.filter(
        entity_type="Security", entity_id="/api/v1/ncm/me/", action="AUTH_FAILED"
    ).exists()

    # 403 forbidden attempt -> ACCESS_DENIED AuditLog
    NcmRoleAssignment.objects.create(
        user_id=701,
        username="op.701",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-701",
    )
    op_tok = jwt_factory(user_id=701, username="op.701", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {op_tok}")
    r_403 = api_client.get("/api/v1/ncm/export/audit.csv")
    assert r_403.status_code == 403
    assert AuditLog.objects.filter(
        entity_type="Security",
        entity_id="/api/v1/ncm/export/audit.csv",
        action="ACCESS_DENIED",
        actor_id=701,
    ).exists()


@pytest.mark.django_db
def test_throttling_on_gate_and_signoff_endpoints(api_client, jwt_factory):
    NcmRoleAssignment.objects.create(
        user_id=702,
        username="qa.throttle",
        ncm_role=NcmRole.QA,
        plant_id="plant-1",
        badge_id="QA-702",
    )
    NcmRoleAssignment.objects.create(
        user_id=703,
        username="scan.throttle",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-703",
    )
    qa_tok = jwt_factory(user_id=702, username="qa.throttle", plant_id="plant-1")
    scan_tok = jwt_factory(user_id=703, username="scan.throttle", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")

    cache.clear()
    try:
        with override_settings(
            REST_FRAMEWORK={
                **settings.REST_FRAMEWORK,
                "DEFAULT_THROTTLE_RATES": {
                    "gate_scan": "2/min",
                    "signoff": "1/min",
                    "pin_verify": "5/min",
                },
            }
        ):
            # Force throttle classes to re-read overridden rates
            GateScanThrottle.THROTTLE_RATES = {"gate_scan": "2/min"}
            SignoffThrottle.THROTTLE_RATES = {"signoff": "1/min"}

            assert (
                api_client.post(
                    "/api/v1/ncm/gate/exit-scan/",
                    {"identifier": "SN-THROT-1"},
                    format="json",
                ).status_code
                == 404
            )
            assert (
                api_client.post(
                    "/api/v1/ncm/gate/exit-scan/",
                    {"identifier": "SN-THROT-2"},
                    format="json",
                ).status_code
                == 404
            )
            r_gate_429 = api_client.post(
                "/api/v1/ncm/gate/exit-scan/",
                {"identifier": "SN-THROT-3"},
                format="json",
            )
            assert r_gate_429.status_code == 429

            # Signoff throttle (1/min) -> 2nd call hits 429
            api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa_tok}")
            api_client.post(
                "/api/v1/ncm/items/NCR-MISSING/signoff/",
                {"pin": "1234", "signature": "x"},
                format="json",
            )
            r_so_429 = api_client.post(
                "/api/v1/ncm/items/NCR-MISSING/signoff/",
                {"pin": "1234", "signature": "x"},
                format="json",
            )
            assert r_so_429.status_code == 429
    finally:
        cache.clear()
        GateScanThrottle.THROTTLE_RATES = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
        SignoffThrottle.THROTTLE_RATES = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]


def test_port_conflict_check_script_detects_in_use_port():
    script_path = settings.BASE_DIR / "deploy" / "check_port.ps1"
    assert script_path.exists()

    # Rejects non-8007 port
    bad_port = subprocess.run(
        ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(script_path), "-Port", "8002"],
        capture_output=True,
        text=True,
        timeout=15,
    )
    assert bad_port.returncode != 0

    # Detects active listener on 8007 if bound
    sock = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
    try:
        sock.bind(("127.0.0.1", 8007))
        sock.listen(1)
        busy = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(script_path), "-Port", "8007"],
            capture_output=True,
            text=True,
            timeout=15,
        )
        assert busy.returncode != 0
        assert "PORT CONFLICT" in (busy.stderr + busy.stdout)
    except OSError:
        # If 8007 was already bound externally, check_port.ps1 must also report failure
        busy = subprocess.run(
            ["powershell", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", str(script_path), "-Port", "8007"],
            capture_output=True,
            text=True,
            timeout=15,
        )
        assert busy.returncode != 0
    finally:
        sock.close()
