# Phase 8: Gemba checks, dashboards and export

## Gemba override (plant head)
`GembaOverride`: zone, date, outcome CONFIRMED or MISMATCH_PENALTY, category, counter photo, remarks, assignee, ticket.
On mismatch, in one transaction: deduct 20 points (not below 0) from that zone's latest audit of the day,
recompute status, and raise a 4-hour GEMBA_OVERRIDE ticket. With no audit that day, raise the ticket only.
Refuse a duplicate request.

## Dashboard APIs (scoped, with date and shift filters)
Floor map and heat map status per sub-line (PENDING when not audited), trends, radar by 5S group,
open and escalated counts.

## Leaderboard
By zone and by team leader: 70% average effective audit percent + 30% average turnaround score.
No audits: no rank. Audits but no tickets: turnaround score 100.

## Export
`GET reports/daily.csv?date=`: audits, tickets, overrides and schedules. Neutralise cells starting with = + - @.

Done when: totals match a hand-built fixture, scope tests pass and list queries have no N+1.
