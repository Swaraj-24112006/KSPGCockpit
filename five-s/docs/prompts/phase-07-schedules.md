# Phase 7: schedules and automatic jobs

## Models
- `AuditSchedule`: sub-line, auditor, frequency (Shift-Wise, Daily, Weekly, Bi-Weekly), shift, due time, start, active.
- `ScheduleOccurrence`: schedule, due date and time, shift, status UPCOMING, DUE_TODAY, OVERDUE or COMPLETED, audit.
  Unique per schedule, date and shift.

## Commands (each safe to run repeatedly, with a `--now` option for tests)
- `generate_occurrences`: next 14 days. Shift-Wise means shifts A, B and C every day.
- `mark_overdue`: refresh statuses.
- `escalate_overdue`: escalate OPEN_PENDING_CLOSURE tickets once both the shift end and the target time have passed.
  Record the actor as system.

A planned audit must name an open occurrence assigned to that user, and completes only that one.
Coordinator manages schedules. Add endpoints to list own due audits and all occurrences.
Document a Windows Task Scheduler entry running the commands every 10 minutes.

Done when: fixed-clock tests pass for shift ends, midnight and month ends, and reruns change nothing.
