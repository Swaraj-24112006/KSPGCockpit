# Phase 6: ticket workflow

Add `CapaEvent` (ticket, actor, action, from, to, note, photo, time). Events are never edited or deleted.
All status changes go through `services/workflow.py`, with a row lock.

| From | Action | To |
|---|---|---|
| OPEN_PENDING_CLOSURE | Team leader submits after photo and notes | PENDING_VERIFICATION |
| PENDING_VERIFICATION | Supervisor approves | VERIFIED_CLOSED |
| PENDING_VERIFICATION | Supervisor rejects with reason | OPEN_PENDING_CLOSURE, rework +1 |
| OPEN or PENDING | Escalate with reason | ESCALATED_TO_MANAGER |
| ESCALATED | Manager submits a new after photo | ESCALATED, awaiting sign-off |
| ESCALATED | Coordinator approves | VERIFIED_CLOSED |
| ESCALATED | Coordinator rejects with reason | ESCALATED, needs a new photo, rework +1 |

Any other move returns 409. The coordinator may approve only if the manager's photo was uploaded after
`escalated_at`. Old photos stay in the history.

## Turnaround score
Clock runs from creation to after-photo submission (or now). Rejection restarts it from the original creation time.
- Escalated and not submitted: 45.
- Not submitted and not yet due: 90.
- Otherwise by actual/target: up to 0.5 = 100, up to 1.0 = 90, up to 1.5 = 65, above = 30.
Then subtract 15 per rework and 10 if ever escalated. Keep within 0-100.

## Endpoints
`GET tickets/`, `GET tickets/{id}/` (with history), `GET tickets/my-actions/`,
`POST tickets/{id}/submit-closure|approve|reject|escalate/`.

Done when: tests cover every allowed move, refused moves, self-approval, wrong shift, and score boundaries.
