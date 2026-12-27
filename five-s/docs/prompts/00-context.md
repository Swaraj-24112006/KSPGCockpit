# Shared context (read first in every phase)

## Project
Build the 5S audit system as a standalone project `five-s/` with two folders:
- `Backend/`: Django project `config`, business app `five_s`, temporary login app `devauth`.
- `Frontend/`: React app, with the module in `src/modules/five-s/`.

It will later be merged into KSPG Cockpit. `docs/MODULE_INTEGRATION_SPEC.md` describes that target.
Its monorepo steps (proxy files, `start_all.py`, Core `accounts`) apply only in phase 11.

Behaviour reference: the prototype https://github.com/kumbalpuri/FiveS, mainly `src/types/audit.ts`,
`src/data/zones.ts`, `src/components/AuditWizard.tsx` and `src/App.tsx`.
It has no backend or access control, so do not copy its gaps.

## Rules that keep the merge easy
- `five_s` never imports `devauth` and has no foreign key to a user table. It stores `user_id` and `username`,
  and matches people by `username`, because user IDs will differ in Cockpit.
- `five_s` learns identity, role, factory and shift only from verified JWT claims.
- API prefix `/api/v1/five-s/`. Login path `/api/v1/auth/login/`, as in Cockpit.
- Local backend port 8000 (5S joins Core on 8000 later). Frontend dev port 5173 with a `/api/v1` proxy.
- Own PostgreSQL database `five_s`. MinIO bucket `five-s-evidence`. Module code `five_s`.
- Environment variable `VITE_FIVE_S_API_URL=/api/v1/five-s`.

## Domain facts
- Factory codes `MF1`, `MF2`, `MF3`, `M/C` (the prototype's `MACH`). Shifts `A` 06:00-14:30, `B` 14:30-22:30, `C` 22:30-06:00.
- Store times in UTC. Shift and date logic uses Asia/Kolkata. A Shift C record belongs to the date the shift started.

## Working defaults (not yet confirmed by the owner)
- 16 scored checklist items: 5 existing (Sort to Sustain) plus 11 new questions.
- Option wording stays as supplied. No "Not applicable" answer.
- A random check is open to any user with a 5S role.
- Overdue open tickets escalate automatically. No email or WhatsApp alerts.

## Working rules
- Work only on the phase you were given. Inspect existing code first and extend it.
- Never trust role or scope sent in a request body or query string.
- Business rules live in `five_s/services/`; views stay thin.
- Write tests with the code. Never commit secrets or `.env`.
- Finish by running `python manage.py check` and `python manage.py test` (frontend phases: `npx tsc --noEmit`, `npm run build`).
  Report files changed, exact results, and anything left undone or assumed.
