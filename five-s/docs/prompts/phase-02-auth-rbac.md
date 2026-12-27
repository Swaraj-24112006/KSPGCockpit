# Phase 2: temporary login and permissions

## `devauth` (will be deleted at merge)
- Django's user model and password hashing, plus a profile with `five_s_role`, `five_s_mfs`, `five_s_shifts`.
- `POST /api/v1/auth/login/` and `/api/v1/auth/refresh/` using SimpleJWT, HS256.
- Token claims named as in spec section 1.2: `user_id`, `username`, `token_type`, plus the three `five_s_` claims.
- Users are created in Django admin or a seed command. No self-registration.
- The signing secret comes from `.env`.

## `five_s` permissions
Write a stateless JWT authentication class that builds the user from claims, with no database lookup
and no import from `devauth`. No token, a bad token or a refresh token gives 401.
Wrong role or out of factory/shift scope gives 403. `ALL` means every factory or shift.

Roles: coordinator, auditor, team_leader, shift_supervisor, mf_manager, plant_head.

| Action | Allowed |
|---|---|
| Submit planned audit | The assigned auditor |
| Submit random audit or quick ticket | Any 5S role |
| Upload after photo | Assigned team leader; that factory's manager once escalated |
| Approve or reject | Supervisor of the ticket's shift, never for their own upload |
| Escalate | That shift's supervisor, or the system |
| Sign off escalated ticket | Coordinator |
| Gemba override | Plant head |
| Schedules, questions, master data | Coordinator |

Done when: tests cover login, 401, refresh token rejection, 403 by role, factory and shift,
and a test proves `five_s` works with a hand-signed token and no user row.
