# 5S standalone build prompts

Prompts for a coding agent (Claude Code, Cursor or similar). They build 5S as its own project, ready to merge into KSPG Cockpit later.

## How to use

1. Create an empty `five-s/` folder. Put this folder in `five-s/docs/prompts/` and `MODULE_INTEGRATION_SPEC.md` in `five-s/docs/`.
2. If you can, also copy Cockpit's `AGENTS.md`, `DESIGN_LANGUAGE.md` and `Frontend/src/ui/` into `five-s/docs/cockpit/`.
3. Check the "Working defaults" in `00-context.md`.
4. Run one phase per session, in order, from `five-s/`:
   `Read docs/prompts/00-context.md, then carry out docs/prompts/<phase file>.`
5. Review the diff and test output, then commit before the next phase.

## Phases

| File | Builds |
|---|---|
| `phase-00-discovery.md` | Review the prototype and tools |
| `phase-01-scaffold.md` | `Backend/` and `Frontend/` projects |
| `phase-02-auth-rbac.md` | Temporary login, roles, permissions |
| `phase-03-master-data.md` | Zones, people, checklist questions |
| `phase-04-photos.md` | MinIO photo storage |
| `phase-05-audits.md` | Planned and random audits |
| `phase-06-tickets.md` | Ticket (CAPA) workflow |
| `phase-07-schedules.md` | Schedules and escalation jobs |
| `phase-08-gemba-reports.md` | Gemba checks, dashboards, export |
| `phase-09-frontend.md` | Connect the 5S frontend to the backend |
| `phase-10-verification.md` | Check the standalone system |
| `phase-11-cockpit-merge.md` | Merge into Cockpit (run later, in the monorepo) |
