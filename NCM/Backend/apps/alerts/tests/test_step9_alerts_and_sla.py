from datetime import timedelta
import io
import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.alerts.models import NcmNotification, NotificationActionType, NotificationRead
from apps.common.context import NcmContext
from apps.common.models import AuditLog, NcmRole, NcmRoleAssignment
from apps.ncr.models import CftMessage, NcmItem, NcmStatus
from apps.ncr.services import inward_scan_register


def _assign(user_id: int, username: str, role: str, plant_id: str = "plant-1"):
    return NcmRoleAssignment.objects.create(
        user_id=user_id,
        username=username,
        ncm_role=role,
        plant_id=plant_id,
        badge_id=f"B-{user_id}",
    )


@pytest.mark.django_db
def test_sla_monitor_dedupe_across_repeated_runs_and_escalation():
    call_command("seed_masterdata")
    ctx = NcmContext(
        user_id=10,
        username="scan.marcus",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-10",
    )

    # Power Electronics & Inverters has warning=12h, critical=24h, target_role=qa
    fresh_item = inward_scan_register(
        ctx=ctx,
        data={
            "serial_number": "SN-SLA-FRESH",
            "part_number": "PA-8840-E",
            "severity": "Minor",
            "defect_category": "Dimensional Variance",
        },
    )
    warn_item = inward_scan_register(
        ctx=ctx,
        data={
            "serial_number": "SN-SLA-WARN",
            "part_number": "PA-8840-E",
            "severity": "Major",
            "defect_category": "Dimensional Variance",
        },
    )
    crit_item = inward_scan_register(
        ctx=ctx,
        data={
            "serial_number": "SN-SLA-CRIT",
            "part_number": "PA-8840-E",
            "severity": "Major",
            "defect_category": "Dimensional Variance",
        },
    )

    now = timezone.now()
    NcmItem.objects.filter(pk=fresh_item.pk).update(
        quarantine_timestamp=now - timedelta(hours=2)
    )
    NcmItem.objects.filter(pk=warn_item.pk).update(
        quarantine_timestamp=now - timedelta(hours=15)
    )
    NcmItem.objects.filter(pk=crit_item.pk).update(
        quarantine_timestamp=now - timedelta(hours=30)
    )

    # Clear inward-scan notifications to isolate SLA monitor assertions
    NcmNotification.objects.all().delete()

    # First run creates 1 warning + 1 critical + 1 stagnation escalation
    out1 = io.StringIO()
    call_command("run_sla_monitor", once=True, stdout=out1)
    assert "warnings_created=1" in out1.getvalue() or "'warnings_created': 1" in out1.getvalue()
    assert "'criticals_created': 1" in out1.getvalue()
    assert "'escalated': 1" in out1.getvalue()

    warn_notif = NcmNotification.objects.get(
        ncr_id=warn_item.ncr_number,
        action_type=NotificationActionType.CATEGORY_SLA_BREACH,
    )
    assert warn_notif.dedupe_key == f"notif-warn-{warn_item.ncr_number}-12"
    assert warn_notif.severity == "Major"
    assert warn_notif.target_role == "qa"
    assert warn_notif.breached_threshold_hours == 12

    crit_notif = NcmNotification.objects.get(
        ncr_id=crit_item.ncr_number,
        action_type=NotificationActionType.CATEGORY_SLA_BREACH,
    )
    assert crit_notif.dedupe_key == f"notif-crit-{crit_item.ncr_number}-24"
    assert crit_notif.severity == "Critical"
    assert crit_notif.breached_threshold_hours == 24

    crit_item.refresh_from_db()
    assert crit_item.urgent_escalated is True
    assert CftMessage.objects.filter(ncr_item=crit_item).count() == 1
    assert AuditLog.objects.filter(
        entity_type="NcmItem", entity_id=crit_item.ncr_number, action="STAGNATION_ESCALATED"
    ).exists()
    assert NcmNotification.objects.filter(
        ncr_id=crit_item.ncr_number,
        action_type=NotificationActionType.STAGNATION_ALERT,
    ).count() == 1

    total_after_first = NcmNotification.objects.count()
    assert total_after_first == 3

    # Repeated runs produce 0 duplicates
    out2 = io.StringIO()
    call_command("run_sla_monitor", once=True, stdout=out2)
    call_command("run_sla_monitor", once=True)
    assert "'warnings_created': 0" in out2.getvalue()
    assert "'criticals_created': 0" in out2.getvalue()
    assert "'escalated': 0" in out2.getvalue()
    assert NcmNotification.objects.count() == total_after_first


@pytest.mark.django_db
def test_notifications_role_filtering_per_user_read_and_cursor(
    api_client, jwt_factory, django_assert_num_queries
):
    _assign(10, "scan.marcus", NcmRole.SCANNER, "plant-1")
    _assign(11, "qa.sarah", NcmRole.QA, "plant-1")
    _assign(12, "qa.two", NcmRole.QA, "plant-1")
    _assign(20, "qa.p2", NcmRole.QA, "plant-2")

    n_all = NcmNotification.objects.create(
        plant_id="plant-1",
        ncr_id="NCR-2026-0001",
        title="For All",
        message="Everyone",
        target_role="all",
        action_type="cft_review",
    )
    n_qa1 = NcmNotification.objects.create(
        plant_id="plant-1",
        ncr_id="NCR-2026-0002",
        title="QA Only 1",
        message="QA 1",
        target_role="qa",
        action_type="sign_off",
    )
    n_scan = NcmNotification.objects.create(
        plant_id="plant-1",
        ncr_id="NCR-2026-0003",
        title="Scanner Only",
        message="Scanner",
        target_role="scanner",
        action_type="gate_alert",
    )
    n_qa2 = NcmNotification.objects.create(
        plant_id="plant-1",
        ncr_id="NCR-2026-0004",
        title="QA Only 2",
        message="QA 2",
        target_role="qa",
        action_type="inspect",
    )
    NcmNotification.objects.create(
        plant_id="plant-2",
        ncr_id="NCR-2026-0005",
        title="Plant 2 QA",
        message="Other plant",
        target_role="qa",
        action_type="inspect",
    )

    # Scanner sees only 'all' and 'scanner' in plant-1
    scan_tok = jwt_factory(user_id=10, username="scan.marcus", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {scan_tok}")
    r_op = api_client.get("/api/v1/ncm/notifications/")
    assert r_op.status_code == 200
    assert {row["id"] for row in r_op.json()["results"]} == {n_all.pk, n_scan.pk}

    # QA 1 sees QA notifications (n_qa1, n_qa2) plus any 'all' alert matching QA-visible items
    qa1_tok = jwt_factory(user_id=11, username="qa.sarah", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa1_tok}")

    with django_assert_num_queries(2):
        # 1 query for NcmRoleAssignment (cached per request) + 1 annotated notification query
        p1 = api_client.get("/api/v1/ncm/notifications/?since=0&limit=1")
    assert p1.status_code == 200
    d1 = p1.json()
    assert [row["id"] for row in d1["results"]] == [n_qa1.pk]
    assert d1["has_more"] is True
    assert d1["next_cursor"] == str(n_qa1.pk)

    p2 = api_client.get(f"/api/v1/ncm/notifications/?since={d1['next_cursor']}&limit=2")
    assert p2.status_code == 200
    d2 = p2.json()
    assert [row["id"] for row in d2["results"]] == [n_qa2.pk]
    assert d2["has_more"] is False
    assert d2["next_cursor"] == str(n_qa2.pk)

    # Per-user read state: QA1 marks n_qa1 read; QA2 still sees it unread!
    assert api_client.post(f"/api/v1/ncm/notifications/{n_qa1.pk}/read/").status_code == 200
    r_qa1_unread = api_client.get("/api/v1/ncm/notifications/?unread=true")
    assert {row["id"] for row in r_qa1_unread.json()["results"]} == {n_qa2.pk}

    qa2_tok = jwt_factory(user_id=12, username="qa.two", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa2_tok}")
    r_qa2_unread = api_client.get("/api/v1/ncm/notifications/?unread=true")
    assert {row["id"] for row in r_qa2_unread.json()["results"]} == {
        n_qa1.pk,
        n_qa2.pk,
    }

    # read-all marks all visible unread notifications for QA1
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {qa1_tok}")
    r_all_read = api_client.post("/api/v1/ncm/notifications/read-all/")
    assert r_all_read.status_code == 200
    assert r_all_read.json()["marked_count"] == 1
    assert api_client.get("/api/v1/ncm/notifications/?unread=true").json()["results"] == []
    assert NotificationRead.objects.filter(user_id=11).count() == 2

    # New notification appears on next poll using previous cursor
    n_qa3 = NcmNotification.objects.create(
        plant_id="plant-1",
        ncr_id="NCR-2026-0006",
        title="QA Only 3",
        message="New",
        target_role="qa",
        action_type="sign_off",
    )
    p3 = api_client.get(f"/api/v1/ncm/notifications/?since={d2['next_cursor']}")
    assert [row["id"] for row in p3.json()["results"]] == [n_qa3.pk]


@pytest.mark.django_db
def test_dashboard_stats_and_events_polling_cursor(api_client, jwt_factory):
    call_command("seed_masterdata")
    _assign(10, "scan.marcus", NcmRole.SCANNER, "plant-1")
    _assign(12, "cft.elena", NcmRole.CFT_MEMBER, "plant-1")
    _assign(13, "coord.rajiv", NcmRole.NCM_COORDINATOR, "plant-1")
    _assign(20, "scan.p2", NcmRole.SCANNER, "plant-2")

    ctx_p1 = NcmContext(
        user_id=10,
        username="scan.marcus",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-1",
        badge_id="SC-10",
    )
    ctx_p2 = NcmContext(
        user_id=20,
        username="scan.p2",
        ncm_role=NcmRole.SCANNER,
        plant_id="plant-2",
        badge_id="SC-20",
    )

    i_fresh = inward_scan_register(
        ctx=ctx_p1,
        data={
            "serial_number": "SN-ST-01",
            "part_number": "PA-8840-E",
            "severity": "Minor",
            "defect_category": "Dimensional Variance",
            "unit_value_usd": "1000.00",
        },
    )
    i_warn = inward_scan_register(
        ctx=ctx_p1,
        data={
            "serial_number": "SN-ST-02",
            "part_number": "PA-8840-E",
            "severity": "Major",
            "defect_category": "Dimensional Variance",
            "unit_value_usd": "2000.00",
        },
    )
    i_closed = inward_scan_register(
        ctx=ctx_p1,
        data={
            "serial_number": "SN-ST-03",
            "part_number": "PA-8840-E",
            "severity": "Minor",
            "defect_category": "Dimensional Variance",
            "unit_value_usd": "5000.00",
        },
    )
    # Plant-2 item should be invisible to plant-1 stats and events
    inward_scan_register(
        ctx=ctx_p2,
        data={
            "serial_number": "SN-ST-P2",
            "part_number": "PA-8840-E",
            "severity": "Critical",
            "defect_category": "Dimensional Variance",
        },
    )

    now = timezone.now()
    NcmItem.objects.filter(pk=i_fresh.pk).update(
        quarantine_timestamp=now - timedelta(hours=2)
    )
    NcmItem.objects.filter(pk=i_warn.pk).update(
        quarantine_timestamp=now - timedelta(hours=30),
        urgent_escalated=True,
    )
    NcmItem.objects.filter(pk=i_closed.pk).update(
        status=NcmStatus.CLEARED_AND_ISSUED,
        quarantine_timestamp=now - timedelta(hours=60),
    )

    coord_tok = jwt_factory(user_id=13, username="coord.rajiv", plant_id="plant-1")
    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {coord_tok}")

    stats_resp = api_client.get("/api/v1/ncm/dashboard/stats/")
    assert stats_resp.status_code == 200
    s = stats_resp.json()
    assert s["total_active_count"] == 2
    assert s["fresh_count"] == 1
    assert s["warning_count"] == 1
    assert s["sla_critical_count"] == 1
    assert s["urgent_escalated_count"] == 1
    assert s["total_value_at_risk_usd"] == "3000.00"
    assert s["counts_by_status"][NcmStatus.INWARD_LOGGED] == 2
    assert s["counts_by_status"][NcmStatus.CLEARED_AND_ISSUED] == 1

    # Initial events feed returns all 3 plant-1 items and a composite cursor
    ev1 = api_client.get("/api/v1/ncm/events/")
    assert ev1.status_code == 200
    e1_data = ev1.json()
    assert len(e1_data["events"]) == 3
    cursor = e1_data["next_cursor"]
    assert "|" in cursor

    # Subsequent poll with no changes returns empty list
    ev2 = api_client.get("/api/v1/ncm/events/", {"since": cursor})
    assert ev2.status_code == 200
    assert ev2.json()["events"] == []

    # Coordinator assigns CFT member to i_fresh; change feed emits only i_fresh
    assert (
        api_client.put(
            f"/api/v1/ncm/items/{i_fresh.ncr_number}/cft-assignments/",
            {"members": [{"user_id": 12, "username": "cft.elena"}]},
            format="json",
        ).status_code
        == 200
    )

    ev3 = api_client.get("/api/v1/ncm/events/", {"since": cursor})
    assert ev3.status_code == 200
    e3_events = ev3.json()["events"]
    assert len(e3_events) == 1
    assert e3_events[0]["ncr_number"] == i_fresh.ncr_number
    assert e3_events[0]["status"] == NcmStatus.CFT_IN_REVIEW
    assert e3_events[0]["version"] == 2
