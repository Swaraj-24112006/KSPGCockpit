# Phase 11: merge into KSPG Cockpit (run later, in the monorepo)

Follow `MODULE_INTEGRATION_SPEC.md`. First inspect any existing 5S code in Core and report it.

1. Copy `five_s` to `Backend/five_s/` and the module to `Frontend/src/modules/five-s/`.
   Leave behind `devauth`, `config`, `src/dev/` and the local `src/ui/` and `src/lib/`.
2. Add `five_s` to `INSTALLED_APPS`, URLs and requirements.
3. In `accounts`: register the module and roles, emit `five_s_role`, `five_s_mfs`, `five_s_shifts`,
   and add SuperAdmin validation. Use Core's authentication if it provides the same claims.
4. Frontend: lazy route with `AuthGuard` and `ModuleGuard`, landing card, `rbac.ts`, env files.
5. Data, only if the standalone system holds real records: back up, map every username to a Cockpit user,
   move the `five_s` tables into the Core database, and update stored `user_id` values with a command
   that has a dry run. Stop if any username has no match. Keep the photo bucket.
6. Check the proxies, add the bucket to `web.config` if needed, and add `modules/five-s` to `migrated.txt`.
7. Run the full checklist in spec section 4.

Do not change production without the owner's approval.
