# Daily-MD-report Backend Implementation Checklist (`executive_mis`)

- [x] Standalone Django project wrapper (`backend/config/`, `backend/manage.py`, `backend/requirements.txt`, `backend/.env.example`, `backend/web.config.example`) on port `8006`
- [x] PostgreSQL configuration with `CONN_MAX_AGE`, `Asia/Kolkata` timezone, IIS proxy headers, upload limits, and clearly marked monolith `MIS_*` copy block
- [x] Drop-in `executive_mis` app using `settings.AUTH_USER_MODEL` / `get_user_model()` exclusively
- [x] File slots (`constants.py`), 11-card standard grid metadata, strict filename/relPath matcher, role & scope helpers
- [x] MinIO S3-compatible object storage (`storage.py`, path-style, `s3v4`, bucket auto-create on 404/NoSuchBucket) with traversal-guarded local fallback
- [x] In-memory Excel/CSV parser, date normalizer, per-slot schema validator, and xlsx exporter (`excel_io.py`)
- [x] PostgreSQL models partitioned by `period_ym` (`models.py`, incl. `TodayEscalation`) + clean migrations (`0001_initial.py`, `0002_todayescalation_and_more.py`)
- [x] Pure in-memory 1:1 port of analytics engine (`engine.py`): SAP Germany CET/CEST → IST + `07:30` shift-day engine (`TZ_Config` + A/B/C shift actuals), CRM Plan-row rollover, MB51 101/102, Production Plan shift merge/split, Product catalog & Machining pro-rata, SAP vs TL reconciliation, RMPM 4-sheet parser + MB52 stock, Manpower attendance parser, and 8-role RBAC payload scoping
- [x] Data Hub PostgreSQL + MinIO backend (`data_hub.py` + `/api/data-hub/*` endpoints) enforcing the 15-dataset + Bulk Upload RBAC matrix with zero local disk writes
- [x] Dual authentication (Bearer `MisAuthToken` + Django session), bootstrap, shift-enforced login, open-mode default role accounts, scope inference (`EXECUTIVE_VIEWER` safe default), and `DATA_ADMIN`-only user directory CRUD (`auth_service.py`)
- [x] Authoritative RBAC Documentation enforcement across all 8 roles, Actions `A1–A10`, 15 controlled datasets + Bulk Upload, legacy `/api/input_files` / `/api/upload_input_files` / `/api/download_input_file`, and `/api/me_permissions` (`permissions.py`, `views.py`)
- [x] Atomic upload pipeline with PostgreSQL transaction advisory lock (`847291045`), versioned rollback, 4M (with `norm_dev_iso_date`), Today's Plan Escalations (`/api/save_today_esc`, `/api/delete_today_esc`), callout/manpower CRUD, Production Planner sync, Team Leader same-day & status locks, and Workflow Hub transitions (`services.py`, `views.py`, `urls.py`)
- [x] Django Admin registrations for all models (incl. `TodayEscalation`) with filters, raw MinIO download link, version rollback action, and force recompute action (`admin.py`)
- [x] Idempotent management commands: `setup_mis_roles`, `import_input_folder` (incl. legacy `today_escalations`), and `create_mis_demo_user` (`DATA_ADMIN`)
- [x] Frontend synced to upstream `835297c` + SQLite/internal path wording cleaned + Vite `/api` proxy to `127.0.0.1:8006`
- [x] Comprehensive automated test suite (`executive_mis/tests.py`), `manage.py check`, `npm run lint`, and `npm run build`
