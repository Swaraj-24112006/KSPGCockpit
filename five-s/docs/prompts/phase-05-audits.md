# Phase 5: audits and quick tickets

## Models
- `Audit`: date, zone, sub-line, type PLANNED or RANDOM, shift, timing (Shift-Start, Shift-End, Mid-Shift Spot),
  auditor, people snapshot, overview photo, gate result, note and photo, raw and effective percent,
  status, client_request_id (unique per user), submitted_at, optional schedule occurrence (added in Phase 7).
- `AuditItem`: audit, question, question text snapshot, score, option label snapshot, note, before photo.
- `CapaTicket`: create the model now with all workflow fields; Phase 6 adds the transitions.

## Endpoints
`POST audits/`, `GET audits/` (filters, paged, scoped), `GET audits/{id}/`, `POST tickets/quick/`.

## Rules (all on the server, in one transaction)
- Require overview photo, gate answer and every active question exactly once, score 1-5.
- Failed gate, or any score of 3 or less, needs a photo and a description of at least 5 characters.
- Percent = total / (item count x 5) x 100, rounded half up. 16 items gives a maximum of 80.
- Status: RED if the gate failed or percent < 75; GREEN if 90 or more; otherwise AMBER.
- One ticket per failure: failed gate 2 hours, score 1-2 4 hours, score 3 8 hours.
- Source is CRITICAL_GATE or AUDIT_DEVIATION. Status starts OPEN_PENDING_CLOSURE.
- Quick ticket: category, photo, description, target hours (1-24, default 4). Source RANDOM_SPOT, no score.
- A repeated client_request_id returns the first result without creating anything.
- Ignore any score, status, auditor or assignee sent by the client.

Done when: tests cover the boundaries 74, 75, 89, 90, gate failure, missing evidence, rollback,
repeated submit and a Shift C audit after midnight.
