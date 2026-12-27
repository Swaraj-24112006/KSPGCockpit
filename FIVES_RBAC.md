# 5S Module: Roles and Access Control (for the KSPG cockpit merge)

Matches `Swaraj-24112006/FiveS` at commit `6fac193`. The backend enforces these rules.

## 1. Roles

| Role key | Name | Level | Purpose |
|---|---|---|---|
| `coordinator` | 5S Coordinator | Plant | Runs the 5S system: setup, schedules, final sign-off on escalations |
| `plant_head` | Plant Head | Plant | Oversight and Gemba override |
| `mf_manager` | Minifactory Manager | Factory | Owns one minifactory; closes escalated tickets |
| `shift_supervisor` | Shift Supervisor | Shift | Verifies, rejects or escalates closures |
| `team_leader` | Team Leader | Line or shift | Fixes findings and uploads the closure photo |
| `auditor` | Auditor | Assigned audits | Performs planned audits |

Each user holds **one** 5S role.

## 2. What the cockpit must send

Access token (HS256) claims:

| Claim | Value |
|---|---|
| `token_type` | `access` |
| `user_id` | Integer |
| `username` | Must match the username in 5S assignments exactly |
| `display_name` | Full name |
| `five_s_role` | One role key from section 1 |
| `five_s_mfs` | `MF1`, `MF2`, `MF3`, `M/C`, or `ALL` |
| `five_s_shifts` | `A`, `B`, `C`, or `ALL` |

| Role | `five_s_mfs` to issue | `five_s_shifts` to issue | Backend override |
|---|---|---|---|
| `coordinator` | `ALL` | `ALL` | Always forced to all |
| `plant_head` | `ALL` | `ALL` | Always forced to all |
| `mf_manager` | Own factory | `ALL` | Shifts forced to all |
| `shift_supervisor` | Own factory | Own shift | None |
| `team_leader` | Own factory | Own shift | None |
| `auditor` | Factories they audit | Shifts they audit | None |

**Warning:** a Team Leader or Supervisor issued `ALL` factories gets every factory's dashboard. A missing or empty factory or shift list gives no data (except where forced above).

## 3. Viewing access

| Data | Coordinator, Plant Head | MF Manager | Shift Supervisor | Team Leader | Auditor |
|---|---|---|---|---|---|
| Audit details | All | Own factory | Own submitted | Own submitted | Own submitted or assigned |
| Tickets | All | Own factory | Verifies or raised | Owns or raised | Raised, or from their audits |
| Dashboard | All | Own factory | Own factory and shift | Own factory and shift | No |
| Leaderboard, CSV export | All | Own factory | No | No | No |

- Everything below Coordinator and Plant Head is also limited by token factory and shift.
- Every role can read zones, sub-lines, checklists, assignments, schedules and audit dates within its factory.
- Photos are visible to the uploader and to anyone who can see the record they belong to.
- Gemba overrides are visible when the related factory, audit or ticket is visible to the user.

## 4. Actions

| Action | Who | Extra condition |
|---|---|---|
| Random audit, quick ticket | All six roles | Within factory and shift scope |
| Planned audit | `auditor` | Must be the assigned auditor, on or after the due date, schedule active |
| Upload closure photo | `team_leader` | Must be the ticket's assigned owner |
| Approve or reject closure | `shift_supervisor` | Must be the ticket's verifier |
| Escalate to manager | `shift_supervisor` | Must be the ticket's verifier |
| Upload closure photo on escalated ticket | `mf_manager` | Must be the ticket's assigned manager |
| Sign off or reject escalated ticket | `coordinator` | |
| Gemba override | `plant_head` | |
| Create or edit zones, sub-lines, checklists, assignments, schedules | `coordinator` | |

Nobody can approve or reject their own closure photo.

## 5. Assignments needed inside 5S

A token role alone is not enough. The Coordinator must also record people in 5S assignments:

- Each factory and shift needs a `team_leader`, `shift_supervisor`, `mf_manager` and `coordinator`. Without all four, the system cannot resolve who owns a finding.
- Each planned audit needs an `auditor` assignment covering that factory and shift.
- `plant_head` needs no assignment for its permissions.

## 6. Cockpit role mapping (to fill in)

| Cockpit role or designation | 5S role | Factory | Shift |
|---|---|---|---|
| | `coordinator` | ALL | ALL |
| | `plant_head` | ALL | ALL |
| | `mf_manager` | | ALL |
| | `shift_supervisor` | | |
| | `team_leader` | | |
| | `auditor` | | |

Decide before merging:

1. Which system is the source of truth for factory and shift: cockpit profiles or 5S assignments? They are not synchronised today.
2. What happens to a person who holds two 5S roles?
3. What does a cockpit user with no 5S role see? The 5S API returns 403, so hide the menu entry.
4. Remove the test endpoints `auth-check/coordinator/` and `auth-check/scope/` if the cockpit does not need them. `health/` is public.
