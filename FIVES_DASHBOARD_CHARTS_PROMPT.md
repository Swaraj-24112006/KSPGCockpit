# Task: add the weekly-assessment charts to the 5S dashboard

**Repo:** `Swaraj-24112006/FiveS`, starting from commit `6fac193`.
**Source of the chart designs:** `5S-Weekly_assessment-W4.xlsx` (attach it with this prompt, or place it in the repo's `docs/`).

## 0. Rules

- Read `CommandDashboard.tsx`, `PlantVisualAnalytics.tsx`, `TrendChart.tsx`, `TargetRadarChart.tsx` and `services/reports.py` before writing code.
- Change only `Backend/five_s/` and `Frontend/src/modules/five-s/`. This module will be merged into the KSPG cockpit.
- Draw charts as SVG, like the existing ones. Add no chart library.
- Keep the existing dashboard, charts, RBAC rules and tests working.
- Compute all scores on the backend. Never invent or hardcode score data; show an empty state.
- The workbook has broken references (`#REF!`, `#VALUE!`) and hand-typed values. Copy the chart **intent**, not those errors.

## 1. Where it goes

In `CommandDashboard.tsx`, add one new card titled **"5S score analytics"** directly after the "Zone rollup" card and before the CAPA tickets card. Put it in new components under `components/analytics/`. Do not add more tabs to `PlantVisualAnalytics`.

The card has three sub-tabs and its own filters: **Month** (month and year), **Zone**, and **Audit type** (All, Planned, Random). It also follows the dashboard's existing shift filter. Its month filter is independent of the dashboard's date filter.

## 2. Charts

| ID | Sub-tab | Chart | What it shows | Excel source |
|---|---|---|---|---|
| C1 | Weekly | Line-wise radar | One axis per sub-line, one series per week of the month | `5s Score Linewise` radar |
| C2 | Weekly | Plant level by week | Bars for W1 to W5 and the month average | `5s Score Linewise` "PLANT LEVEL" |
| C3 | Weekly | Line-wise small charts | One bar chart per sub-line: W1 to W5 and month average, with target lines | `5s Score Linewise` per-line charts |
| C4 | Weekly | Area ranking | Sub-lines sorted high to low for a chosen week or the whole month | `Sheet1`, `SCORE` area charts |
| C5 | Monthly | Zone-wise radar | One axis per zone, one series per month | `5s Score Zonal wise` radar |
| C6 | Monthly | Plant level by month | Bars for January to December and the year average | `5s Score Zonal wise` "PLANT LEVEL" |
| C7 | Monthly | Zone-wise small charts | One bar chart per zone: 12 months, with target lines | `5s Score Zonal wise` per-area charts |
| C8 | Checkpoints | Checkpoint score | Q1 to Q11 average percentage for a chosen week or month | `SCORE` "Check point score" |
| C9 | Checkpoints | Single audit vs maximum | Q1 to Q11 scores of one audit as bars, with a max line at 5 | `SCORE` score vs "Max Score" charts |

Display rules:

- Radars: allow toggling series in the legend; show the latest three by default. For C1, if more than 12 sub-lines are in scope, require a zone and default to the first one.
- Use short axis labels (`Q1`, sub-line code) with the full text in a tooltip and in a legend or table.
- Each chart shows values, handles no data, scrolls inside its own container on narrow screens, and works in the existing theme.

## 3. Calculation rules

- **Audit score:** `Audit.effective_score_pct`.
- **Week of month**, by `Audit.date`: W1 = days 1-7, W2 = 8-14, W3 = 15-21, W4 = 22-28, W5 = 29-31.
- **Sub-line week:** mean of its audits in that week.
- **Sub-line month:** mean of its weekly values that have data.
- **Plant week (C2):** mean of sub-line values for that week.
- **Plant month in C2:** mean of sub-line month values.
- **Zone month (C5, C7):** mean of the month values of its sub-lines.
- **Plant month (C6):** mean of zone month values. **Year average:** mean of months with data.
- **Checkpoint percentage (C8):** `sum(score) / (count * 5) * 100`, grouped by the question code of `AuditItem`.
- Missing data is `null`, never `0`, and is left out of every average. Round only in the final response, to one decimal.

## 4. Targets

Define these once in the backend and return them in the API.

| Used by | 0% | 100% | 200% |
|---|---|---|---|
| Sub-line charts (C1 to C4) | 70 | 90 | 92 |
| Zone and plant monthly charts (C5 to C7) | 56 | 92 | 96 |

Colour bands: below 0% target red; from 0% to below 100% amber; from 100% to below 200% light green; 200% and above dark green. C8 and C9 have no target bands.

## 5. Backend

Add `GET /api/v1/five-s/dashboard/analytics/?month=YYYY-MM&shift=&zone=&audit_type=` (new `services/analytics.py`).

- Permission: `IsDashboardFiveS`. Apply the same token factory and shift scoping as `build_dashboard_summary`. A requested zone or shift outside scope returns 403.
- Return `targets`, `weekly` (per sub-line and plant), `monthly` (the selected year, per zone and plant) and `checkpoints` (per week and month).
- Return aggregates only: no audit IDs, auditor names or photos.
- Use a bounded number of queries (no query per sub-line, week or month).
- **C9 needs no new endpoint.** Use the audits the user can already open (the `audits` list on the dashboard, with an audit selector). Check that the items are in that response; if not, fetch the audit detail.

Frontend: add types in `types/index.ts` and the call in `api/fiveSApi.ts`. Load it when the card is used, so a failure here does not break the rest of the dashboard.

## 6. Out of scope (the app has no data for these)

- "Self Assessment" series: there is no self-assessment audit type.
- "Avg 2022" and the per-area baseline targets: no historical data.
- Support areas such as QA, Warehouse, Utility and Office as separate zones, and the `5s Score MGI` department charts. The app has four zones: MF1, MF2, MF3 and M/C.

Do not fake any of these.

## 7. Tests and acceptance

- Sub-line weekly scores 95, 93, 93, 91 give a month value of 93.0, and W5 is `null`.
- Item scores 4, 4, 5, 5 on one question give 90.0%.
- Days 7, 8, 28 and 29 fall in the correct weeks.
- Zone and shift scoping: an MF1 Team Leader gets no MF2 data; an Auditor gets 403.
- Audit type filter and year boundary work.
- `python manage.py test five_s`, `npx tsc --noEmit` and `npm run build` pass.
- Check each chart in the browser with data for at least two months, and with no data.

## 8. Final report

List changed files, the new API response shape, tests and results, anything not done, and screenshots of C1 to C9.
