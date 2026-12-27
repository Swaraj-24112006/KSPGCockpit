# Phase 10: verify the standalone system

1. Run and report exact output: `check`, `migrate --noinput` (PostgreSQL), `makemigrations --check`,
   `test`, `npx tsc --noEmit`, `npm run build`.
2. Add an end-to-end API test: planned audit, tickets, closure, rejection, escalation, sign-off.
3. List every endpoint with its authentication, role and scope rule.
4. Confirm `five_s` imports nothing from `devauth` or `config`, and the frontend module imports
   nothing from `src/dev/`.
5. Write `README.md`: setup, environment variables, seed, scheduled tasks, backup.

If it is used by real users before the merge, first set `DEBUG=False`, allowed hosts, HTTPS and backups,
and agree the deployment with the owner.
