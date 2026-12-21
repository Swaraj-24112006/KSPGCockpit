# NCM Near-Realtime Polling Contract

Production runs under **Waitress** via **NSSM** behind **IIS**. Because Waitress is a synchronous WSGI server, **WebSockets / SSE are not used**. The frontend achieves live updates by polling two lightweight, cursor-based endpoints every **5–10 seconds**.

## 1. Change Feed: `GET /api/v1/ncm/events/`

Returns lightweight item state transitions ordered by `(updated_at, id)`.

- **Query params:**
  - `since` (optional): Opaque cursor returned by the previous response (`<iso_updated_at>|<id>`), or an ISO-8601 timestamp.
  - `limit` (optional, default `100`, max `500`).
- **Response (`200 OK`):**
  ```json
  {
    "events": [
      {
        "id": 42,
        "ncr_number": "NCR-2026-0042",
        "status": "qa_approved",
        "version": 5,
        "urgent_escalated": false,
        "updated_at": "2026-12-13T08:15:22.104512+00:00"
      }
    ],
    "next_cursor": "2026-12-13T08:15:22.104512+00:00|42",
    "has_more": false
  }
  ```
- **Client loop:**
  1. On initial load, fetch `GET /api/v1/ncm/items/` and `GET /api/v1/ncm/events/` to capture `next_cursor`.
  2. Every 5–10s, poll `GET /api/v1/ncm/events/?since=<next_cursor>`.
  3. If `events` is non-empty, store the new `next_cursor` and refresh affected items / `GET /api/v1/ncm/dashboard/stats/`.
  4. If `has_more` is `true`, immediately fetch the next page with `since=<next_cursor>`.

## 2. Notifications Feed: `GET /api/v1/ncm/notifications/`

Returns plant- and role-filtered notifications (`target_role == user_role` or `"all"`) with per-user read status (`NotificationRead`).

- **Query params:**
  - `since` (optional): Numeric cursor (`next_cursor` from prior response) or `<iso_created_at>|<id>`.
  - `unread` (optional): `true` to filter only unread notifications for the authenticated user.
  - `limit` (optional, default `50`, max `200`).
- **Response (`200 OK`):**
  ```json
  {
    "results": [
      {
        "id": 18,
        "plant_id": "plant-1",
        "ncr_id": "NCR-2026-0042",
        "title": "Mandatory QA Sign-Off Required",
        "message": "CFT has proposed [REWORK] for NCR-2026-0042. Quality sign-off required to finalize.",
        "severity": "Critical",
        "is_read": false,
        "target_role": "qa_lead",
        "action_type": "sign_off",
        "category": "Power Electronics & Inverters",
        "breached_threshold_hours": null,
        "created_at": "2026-12-13T08:14:10.000000+00:00"
      }
    ],
    "next_cursor": "18",
    "has_more": false
  }
  ```
- **Read receipts:**
  - `POST /api/v1/ncm/notifications/{id}/read/` marks a single notification read for the current `user_id`.
  - `POST /api/v1/ncm/notifications/read-all/` marks all visible unread notifications read for the current `user_id`.

## 3. Background SLA Monitor (NSSM Service)

Run `python manage.py run_sla_monitor --interval 60` as a standalone NSSM Windows service (separate from the Waitress HTTP service). It evaluates open NCR dwell hours against `CategoryAgeingThreshold`, creates deduped warning/critical notifications (`notif-warn-<ncr>-<hours>`, `notif-crit-<ncr>-<hours>`), and triggers `escalateStagnantItem` on critical breaches.
