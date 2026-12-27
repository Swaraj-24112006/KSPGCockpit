# Phase 0: Discovery & Setup Findings

Date: 2026-12-25
Prototype Reference: `C:\Users\Swaraj Matre\OneDrive\Desktop\New folder\FiveS` (Git origin `https://github.com/kumbalpuri/FiveS`, branch `main`)

---

## 1. Prototype Screens (`src/App.tsx`, `src/components/`)

| Tab / Modal | Component(s) | Purpose |
|---|---|---|
| Top Shell & Sidebar | `App.tsx` | Steel-blue header (`5S Central`), user switcher dropdown (to remove), action queue counter, date/shift filters, CSV export, light/dark toggle, collapsible left sidebar, 6-item mobile bottom nav |
| Dashboard & Analytics | `CommandDashboard.tsx`, `PlantVisualAnalytics.tsx`, `MinifactoryHeatMap.tsx` | 5 analytics views (`FLOOR_MAP` 760x630 SVG + dual-column 28-cell ranking, `BAR_STATUS`, `HEAT_MAP`, `RADAR`, `MNG_TREND`), 6 KPI cards, Critical Gate failure banners, Zone Rollup & Gemba Override table, Before-vs-After CAPA table, Captured Evidence filter/sort table, Daily Shift Audit Ledger |
| Leaderboard | `LeaderboardView.tsx` | Monthly Minifactory leaderboard (4 zones) & Shift Team leaderboard (12 zone x shift teams), Shift A/B/C comparison, sortable by Composite (`70% 5S + 30% TAT`), 5S %, or CAPA Speed |
| Start Audit / Spot | `AuditWizard.tsx`, `LiveCameraCapture.tsx` | `FULL_AUDIT` (Planned/Random, Overview photo, Critical Gate, 5S scoring) and `QUICK_BEFORE_ISSUE` (10s random spot ticket) |
| Planned Schedule | `PlannedScheduleView.tsx` | MTD adherence KPIs, scheduled audit list, inline Add Schedule form, Auditor Accountability Scoreboard |
| CAPA & TAT Queue | `CapaTracker.tsx`, `CapaClosureModal.tsx`, `StatusBadge.tsx` | Governance chain banner, personal action queues, Escalated Oversight table, TL & Manager Scorecard, Master CAPA Register with Supervisor Escalation modal and After-photo closure modal |
| Golden Standards | `StandardsConfigView.tsx` | 4 Zone Golden Standard cards + zone-specific editable checkpoint criteria |
| Overlays | `GembaOverrideModal.tsx`, `PhotoLightbox.tsx` | Plant Head floor check (`CONFIRMED` / `MISMATCH_PENALTY -20 pts`) and full-resolution watermarked photo viewer |

---

## 2. Prototype Data Types (`src/types/audit.ts`)

- **Enums / Unions**: `ZoneId` (`MF1 | MF2 | MF3 | MACH`), `ShiftCode` (`A | B | C`), `AuditTiming` (`Shift-Start | Shift-End | Mid-Shift Spot`), `AuditType` (`PLANNED | RANDOM`), `AuditFrequency` (`Shift-Wise | Daily | Weekly | Bi-Weekly`), `ZoneStatus` (`GREEN | AMBER | RED | PENDING`), `PlantRole` (`COORDINATOR_5S | MF_MANAGER | SHIFT_SUPERVISOR | TEAM_LEADER | AUDITOR_INITIATOR | PLANT_HEAD`), `FiveSCategory` (`CRITICAL_GATE | SORT | SET_IN_ORDER | SHINE | STANDARDIZE | SUSTAIN`), `CapaWorkflowStatus` (`OPEN_PENDING_CLOSURE | PENDING_VERIFICATION | ESCALATED_TO_MANAGER | VERIFIED_CLOSED`), `CapaSource` (`AUDIT_DEVIATION | CRITICAL_GATE | GEMBA_OVERRIDE | RANDOM_SPOT`), `TatBand` (`EXPRESS | ON_TIME | DELAYED | CRITICAL_BREACH | IN_PROGRESS | ESCALATED`).
- **Interfaces**: `PlantUser`, `SubLineConfig`, `ZoneConfig`, `FiveSChecklistItem`, `CapturedPhoto`, `AuditItemScore`, `PlannedAuditSchedule`, `AuditRecord`, `CapaTicket`, `GembaOverrideRecord`, `CustomChecklistPrompts`, `TatMetrics`.

---

## 3. Prototype Business Rules & Gaps to Fix

- **Zones & Sub-Lines (`src/data/zones.ts`)**: 4 factory zones (`MF1`, `MF2`, `MF3` [ESD], `MACH` -> Cockpit `M/C`), 28 sub-lines mapped to `760x630` SVG coordinates.
- **Shifts**: `A` (`06:00–14:30`), `B` (`14:30–22:30`), `C` (`22:30–06:00`). Prototype uses browser local time and lacks Shift C post-midnight `Asia/Kolkata` prior-day date attribution.
- **Camera & Watermarking (`src/utils/cameraWatermark.ts`, `LiveCameraCapture.tsx`)**: Burns header + footer metadata into JPEG pixels (`960px` max width), restricts file picker with `capture="environment"`, and includes a `DEMO_LENS` button that must be removed in Phase 9.
- **Audit & Ticket Rules**:
  - Mandatory overview photo + critical gate answer + all scored items.
  - Critical gate failure -> `RED` status + 2h target `CRITICAL_GATE` ticket.
  - Score `<= 3` (`< 4`) requires Before photo + description (`>= 5` chars) + spawns `AUDIT_DEVIATION` ticket (`4h` for score `1–2`, `8h` for score `3`).
  - Status bands: `RED` if gate failed or `< 75%`, `GREEN` if `>= 90%`, else `AMBER`.
- **TAT Scoring (`computeTicketTat`)**: Actual minutes from `createdAt` to `afterSubmittedAt` (or `now`). Escalated & unsubmitted = `45`; not submitted & not overdue = `90`; otherwise `<=0.5x` target = `100`, `<=1.0x` = `90`, `<=1.5x` = `65`, `>1.5x` = `30`; `-15` per `reworkCount`, `-10` if `escalatedAt` set; clamped `0–100`.
- **Gemba Override**: `MISMATCH_PENALTY` deducts `20` points (clamped `>= 0`) from latest same-day audit, recomputes status, and raises a `4h` `GEMBA_OVERRIDE` ticket.
- **Composite Leaderboard**: `70%` average effective audit score + `30%` average TAT mark.
- **Prototype Security & Integrity Gaps**:
  - No auth/RBAC; user dropdown lets anyone impersonate any role.
  - Scores, timestamps, and assignees are computed on the client.
  - Escalated tickets can be closed by the coordinator even if the Minifactory Manager never uploaded a post-escalation photo.
  - No idempotency guard (`client_request_id`) on audit/override submission.
  - Client CSV export does not neutralize formula-injection prefixes (`=`, `+`, `-`, `@`).

---

## 4. Browser Storage Usage (`src/utils/storage.ts`)

Every persistence call in the prototype must be replaced in Phase 9 (except optional UI theme preference):

| Storage Mechanism | Key / Store | Used For | Functions |
|---|---|---|---|
| `localStorage` | `sf5s_audits_v5` | All audit records | `loadStoredAudits`, `saveStoredAudits` |
| `localStorage` | `sf5s_capas_v5` | All CAPA tickets | `loadStoredCapas`, `saveStoredCapas` |
| `localStorage` | `sf5s_overrides_v5` | Gemba override records | `loadStoredOverrides`, `saveStoredOverrides` |
| `localStorage` | `sf5s_schedules_v5` | Planned schedules | `loadStoredSchedules`, `saveStoredSchedules` |
| `localStorage` | `sf5s_custom_prompts_v5` | Zone-specific checkpoint text | `loadStoredPrompts`, `saveStoredPrompts` |
| `localStorage` | `sf5s_seeded_v5` | First-load seed marker | `initializePlantData` |
| `localStorage` | `sf5s_theme_v5` | Light/dark preference (UI only) | `loadThemePreference`, `saveThemePreference` |
| `localStorage` | `sf5s_photo_<id>` | Fallback if IndexedDB fails | `savePhotoToVault`, `loadAllPhotosFromVault` |
| `IndexedDB` | DB `shopfloor_5s_photo_vault_v5`, store `photos` | Watermarked photo data URLs | `openPhotoDb`, `savePhotoToVault`, `loadAllPhotosFromVault` |

---

## 5. Local Toolchain Check

| Tool | Result | Notes |
|---|---|---|
| Python | `3.12.10` | Global site-packages already include `Django 5.1.15`, `djangorestframework 3.15.2`, `djangorestframework-simplejwt 5.3.1`, `psycopg 3.3.6`, `minio 7.2.20`, `pillow 11.2.1`, `python-dotenv 1.2.3`, `waitress 3.0.2`. |
| Node / npm | `v22.18.0` / `10.9.3` | Prototype `package.json` uses React `19.0.1`, Vite `8.3.0`, `@tailwindcss/vite 4.3.3`, `lucide-react 0.546.0`. |
| PostgreSQL | `psql 17.6` | Windows services `postgresql-x64-16`, `postgresql-x64-17`, `postgresql-x64-18` running on port `5432`. Password required (`psql -w -U postgres` fails with `fe_sendauth: no password supplied`). |
| MinIO | Not installed natively | `minio` not on PATH; Docker Desktop installed (`C:\Program Files\Docker\Docker\resources\bin\docker.exe`) but daemon is stopped. |

---

## 6. Cockpit Docs Check (`docs/cockpit/`)

- `docs/cockpit/` is **not present** in the workspace (`AGENTS.md`, `DESIGN_LANGUAGE.md`, and Cockpit `Frontend/src/ui/` are absent).
- Per `phase-09-frontend.md`, Phase 9 will build minimal compatible components in `Frontend/src/ui/` and `Frontend/src/lib/auth.ts` using semantic CSS tokens.

---

## 7. Conflicts with `00-context.md` & Confirmed Owner Decisions

1. **Backend Port (`8009` vs `8000`)**: `00-context.md` and `phase-01-scaffold.md` list port `8000`. **Confirmed by owner: backend runs on port `8009`** (and Vite `/api/v1` proxy targets `http://127.0.0.1:8009`).
2. **Checklist Questions & Max Score (`11` items / `55` pts vs `16` items / `80` pts)**: `00-context.md` working default lists `16` items (5 existing + 11 new = `80` max). **Confirmed by owner: replace the 5 overlapping items with the 11 new questions only (`11 x 5 = 55` max)**, keeping all question and option text verbatim and all items compulsory (no N/A). Each question still carries its 5S pillar (`SORT`, `SET_IN_ORDER`, `SHINE`, `STANDARDIZE`, `SUSTAIN`) for radar/category analytics.
3. **Random Audit Role Access**: Confirmed — any user with a `five_s` role may submit a random audit or quick ticket.
4. **Escalation & Alerts**: Confirmed — overdue open tickets auto-escalate at shift end to Minifactory Manager & 5S Coordinator; no email or WhatsApp alerts.
5. **People & Assignments**: Confirmed — real Team Leaders, Supervisors, Managers, and Coordinators will receive Cockpit accounts later; `seed_five_s` supports loading assignments from an owner-supplied CSV without inventing people.
6. **Live Postgres & MinIO Verification**: Pending owner-provided local PostgreSQL credentials and running MinIO service for Phase 10 live `migrate --noinput` verification; unit tests run on SQLite with mocked MinIO storage.
