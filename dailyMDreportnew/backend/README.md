# Daily-MD-report — Django + PostgreSQL + MinIO Backend (`executive_mis`)

Production-grade Django backend for the **Executive Production Summary II, CRM Weekly Rollover, RMPM Monitoring, 4M Escalation Register, Manpower Attendance Cockpit, and 6-Stage Approval Workflow**.

Designed as a standalone service on port `8006` today and a drop-in Django app (`backend/executive_mis/`) ready to merge into an existing Django monolith tomorrow.

---

## 1. Architecture & Ports

| Component | Address / Port | Notes |
| --- | --- | --- |
| Vite dev server (frontend) | `http://localhost:5173` | `vite.config.ts` proxies `/api` → `VITE_API_TARGET` (default `http://127.0.0.1:8006`) |
| Django backend | `0.0.0.0:8006` | `python manage.py runserver 0.0.0.0:8006` (production: Waitress on `127.0.0.1:8006` behind IIS ARR) |
| PostgreSQL | `127.0.0.1:5433` (`.env.example`), default `5432` | DB `daily_md_report`, user/pass `postgres/postgres` locally |
| MinIO S3 API | `http://127.0.0.1:9000` | Path-style addressing, Signature v4, bucket auto-created |
| MinIO Console | `http://127.0.0.1:9001` | Internal only — never expose publicly; Django streams downloads |
| Django Admin | `http://127.0.0.1:8006/admin/` | Full model registry, raw file downloads, rollback & recompute actions |
| Built SPA (optional) | `http://127.0.0.1:8006/` | `config/urls.py` serves `../dist/` with `index.html` fallback |

### Data Flow
- Raw uploaded Excel/CSV files are versioned in **MinIO** (`{prefix}/periods/{YYYY-MM}/inputs/{slot}/{uuid10}_{filename}`) and never deleted on re-upload.
- Parsed workbook sheets (AoA) are persisted in PostgreSQL (`ParsedWorkbookData.sheets_aoa` JSONB), so snapshot recomputes never re-read MinIO.
- All uploads run schema validation on every file before touching MinIO or PostgreSQL, and persist atomically under a PostgreSQL transaction advisory lock (`pg_advisory_xact_lock(847291045)`).
- No dummy data is ever seeded into PostgreSQL. A fresh database returns HTTP 200 with empty arrays plus `meta.missing_files` / `meta.missing_required_files`.

---

## 2. Environment Variables (`backend/.env`)

Copy `backend/.env.example` to `backend/.env` and customize:

| Variable | Default | Description |
| --- | --- | --- |
| `DJANGO_SECRET_KEY` | `change-me-in-production` | **Change in production** |
| `DJANGO_DEBUG` | `True` | Set `False` in production |
| `DJANGO_ALLOWED_HOSTS` | `localhost,127.0.0.1,0.0.0.0,*` | Comma-separated allowed hostnames |
| `DJANGO_TIME_ZONE` | `Asia/Kolkata` | Timezone used for "plant today" same-day Team Leader lock |
| `POSTGRES_DB` | `daily_md_report` | Empty string falls back to `backend/local_dev.sqlite3` (offline dev/tests only) |
| `POSTGRES_USER` | `postgres` | PostgreSQL username |
| `POSTGRES_PASSWORD` | `postgres` | PostgreSQL password |
| `POSTGRES_HOST` | `127.0.0.1` | PostgreSQL host |
| `POSTGRES_PORT` | `5433` (`.env.example`) / `5432` (settings default) | PostgreSQL port |
| `POSTGRES_CONN_MAX_AGE` | `60` | Persistent DB connection lifetime (seconds) |
| `MIS_STORAGE_BACKEND` | `minio` | `minio` or `local` (`backend/local_minio_fallback/<bucket>/<key>`) |
| `MIS_MINIO_ENDPOINT_URL` | `http://127.0.0.1:9000` | MinIO S3 endpoint |
| `MIS_MINIO_ACCESS_KEY` | `minioadmin` | MinIO access key |
| `MIS_MINIO_SECRET_KEY` | `minioadmin` | MinIO secret key |
| `MIS_MINIO_BUCKET_NAME` | `executive-mis` | Bucket name (auto-created on 404/NoSuchBucket) |
| `MIS_MINIO_REGION` | `us-east-1` | S3 region |
| `MIS_MINIO_SECURE` | `False` | `True` for HTTPS MinIO endpoints |
| `MIS_MINIO_OBJECT_PREFIX` | `daily-md-report` | Key prefix inside bucket |
| `MIS_LOCAL_STORAGE_DIR` | *(empty)* | Optional override for local fallback directory |
| `MIS_ENFORCE_AUTH` | `False` | `False` = standalone open mode; `True` = monolith/password mode |
| `MIS_ALLOW_ANONYMOUS_READ` | `True` | Allow anonymous GETs even when `MIS_ENFORCE_AUTH=True` |
| `MIS_REQUIRE_CSRF` | `False` | Set `True` only if the SPA sends `X-CSRFToken` |
| `MIS_PASSWORD_REQUIRED_AUTH` | `False` | Force password login even in standalone mode |
| `ADMIN_PASSCODE` | *(empty)* | Optional passcode allowing `admin`/`data_admin`/`ophead` superuser Data Admin login |
| `MIS_DEFAULT_PERIOD_YM` | *(empty)* | Optional `YYYY-MM`; defaults to current plant month |
| `MIS_DEFAULT_REF_DATE` | *(empty)* | Optional fallback ref date; leave empty so no dummy dates are used |
| `MIS_INITIAL_INPUT_DIR` | `../Input` | Default directory for `manage.py import_input_folder` |

---

## 3. Standalone Local Setup & Run Commands

```bash
# 1. Create virtualenv and install Python dependencies
cd backend
python3 -m venv .venv
.venv/bin/pip install -r requirements.txt

# 2. Configure environment (ensure PostgreSQL & MinIO are running, or clear POSTGRES_DB / set MIS_STORAGE_BACKEND=local for offline dev)
cp .env.example .env

# 3. Run migrations & create RBAC groups/permissions
.venv/bin/python manage.py migrate
.venv/bin/python manage.py setup_mis_roles

# 4. Create the idempotent full-access demo user (demo / demo1234 -> Data Admin)
.venv/bin/python manage.py create_mis_demo_user

# 5. (Optional) Import existing local Input/ folder (supports Input/Periods/YYYY-MM/ and legacy executive_mis.db)
.venv/bin/python manage.py import_input_folder --input-dir ../Input --period 2026-12

# 6. Start Django backend on port 8006
.venv/bin/python manage.py runserver 0.0.0.0:8006
```

In a second terminal at the repository root:

```bash
npm install
npm run dev       # http://localhost:5173 (proxies /api -> http://127.0.0.1:8006)
```

### Offline Verification & Tests

```bash
# Django system check
POSTGRES_DB="" backend/.venv/bin/python backend/manage.py check

# Full test suite (in-memory SQLite + temp local storage + mocked MinIO)
POSTGRES_DB="" backend/.venv/bin/python backend/manage.py test executive_mis -v 2

# Frontend typecheck & production build
npm run lint && npm run build
```

---

## 4. Roles, Groups & Per-File Upload Permissions

Run `python manage.py setup_mis_roles` (idempotent; supports `--prefix`; never deletes or modifies non-MIS permissions on existing monolith groups).

### Per-File Upload Permissions (anchored on `InputFileUpload`)
- `executive_mis.upload_calendar`, `upload_crm`, `upload_demand`, `upload_exchange`, `upload_master`, `upload_mb51`, `upload_mb52`, `upload_price`, `upload_prod_plan`, `upload_rmpm`, `upload_manpower_req`, `upload_deviation_log`
- `executive_mis.upload_manpower_mf1`, `upload_manpower_mf2`, `upload_manpower_mf3`, `upload_manpower_machining`
- Master override: `executive_mis.upload_all_mis_files`

### Action Permissions
- `executive_mis.view_mis_dashboard`, `manage_mis_periods`, `manage_4m_deviations`, `manage_callouts`, `manage_manpower_actions`, `run_crm_rollover`

### Plant Roles & RBAC Enforcement (10 Roles, Actions A1–A10, 17 Datasets + Bulk)
- **`DATA_ADMIN`**: Full system & user administration (`A1–A10`, all 17 datasets, bulk upload, missing price, inline price save, To-Do `UNLOCK`, Biometric `clear`).
- **`PLANT_HEAD`**: Plant-wide write across operations (`A1–A9`, all 17 datasets, bulk upload, missing price, inline price save, Biometric upload; **no** Users & Roles `A10` or Biometric `clear`).
- **`OPERATION_HEAD`**: Plant-wide **read-only oversight** (missing price, biometric & manpower calc stripped; no write/upload/workflow actions).
- **`PRODUCTION_PLANNER`**: Plant-wide read + `A1`, `A2`, `A3` + planning & v43 master datasets (`U1–U4`, `U6–U7`, `U10`, `U19–U24`; **no** `MB51`, `MB52`, Biometric, or Bulk Upload; workflow audit, biometric, manpower calc & missing price stripped).
- **`MF_MANAGER`**: Assigned Mini Factory only; `A4`, `A5`, `A6` (within D+1 before final lock), `A9`, To-Do Final `ACCEPT`/`REJECT` (sets `MF_Manager_Locked`), Today/Inventory Escalations (own MF), Manpower Calc (`mp_calc`) + uploads `U22–U24` (`mp_routing`, `line_policy`, `emp_tenure`).
- **`PRODUCTION_COORDINATOR`**: Assigned Mini Factory only; `A4`, `A5`, `A6` (within D+1 before final lock), `A9`, To-Do `ACCEPT`/`REJECT`, Today/Inventory Escalations (own MF), MF-scoped Biometric follow-ups.
- **`SHIFT_SUPERVISOR`**: Plant-wide MFs scoped to login Shift (`A`/`B`/`C`) on shift actuals, 4M issues, and audit logs; `A4` (own shift), `A5`, To-Do `ACK`, Today Escalations save; **no** delete, RMPM, CRM, Biometric, Inventory, or uploads.
- **`TEAM_LEADER`**: Assigned MF and login Shift only; `A4` (same-day + status lock, incl. inline 4M deviations) and `A5` only.
- **`HR_TEAM`**: Plant-wide Biometric Manpower v2 (`GET /api/biometric-manpower`, uploads `U17` `DailyAttendance.xls/.xlsx` & `U18` `DailyAttendanceForCLMS.xlsx`, Line Manager → MF mapping, chronic absenteeism follow-ups & 2-sheet Excel export).
- **`PROCUREMENT_TEAM`**: Plant-wide RMPM Monitoring & v43 Inventory Control Tower (`U2`, `U9`, `U10`, `U19` `RM_Part_Master`, `U20` `BOM_Master`, `U21` `Open_PO_GIT`, Inventory Escalation CRUD).

### Groups Created
- **Functional / Legacy**: `MIS_Admin`, `MIS_Executive_Viewer`, `MIS_PPC_Planner`, `MIS_SAP_Inventory_Uploader`, `MIS_SCM_RMPM_Uploader`, `MIS_Finance_Uploader`, `MIS_HR_Manpower_Admin`, `MIS_MF1_Supervisor`, `MIS_MF2_Supervisor`, `MIS_MF3_Supervisor`, `MIS_Machining_Supervisor`
- **10 Plant Roles**: `MIS_Data_Admin`, `MIS_Plant_Head`, `MIS_Operation_Head`, `MIS_Production_Planner`, `MIS_Production_Coordinator`, `MIS_MF_Manager`, `MIS_Shift_Supervisor`, `MIS_Team_Leader`, `MIS_HR_Team`, `MIS_Procurement_Team`

Users can hold multiple groups or individual `upload_*` permissions directly in Django Admin. For MF-scoped roles (`TEAM_LEADER`, `PRODUCTION_COORDINATOR`, `MF_MANAGER`), assign `MisUserScope.assigned_mf` (`MF1`, `MF2`, `MF3`, `Machining`) in Django Admin.

---

## 5. Merging `executive_mis` into an Existing Django Monolith

> **Full Agent / Engineer Handoff Runbook**: See [`../MONOLITH_MERGE_GUIDE.md`](../MONOLITH_MERGE_GUIDE.md) for the complete merge specification (exhaustive `settings.*` matrix, `/api/` catch-all routing strategies, monolith SSO + CSRF patches, custom `AUTH_USER_MODEL` notes, and post-merge verification checklist).

Quick summary:
1. Copy the `backend/executive_mis/` folder into your monolith project.
2. Add `"executive_mis"` to `INSTALLED_APPS`.
3. Copy the clearly marked `MIS_*` settings block from `backend/config/settings.py` into your monolith's `settings.py` and `.env`.
   - Set `MIS_ENFORCE_AUTH = True`.
   - Keep `MIS_REQUIRE_CSRF = False` unless the SPA is updated to send `X-CSRFToken`.
   - Database, `AUTH_USER_MODEL`, sessions, and middleware come from the monolith (`executive_mis` uses `settings.AUTH_USER_MODEL` and `get_user_model()` everywhere).
4. Mount the API routes in your monolith's `urls.py`:
   ```python
   path("api/", include("executive_mis.urls")),
   ```
   *(If mounting under a prefix like `path("mis/api/", ...)`, update your Vite proxy / IIS rewrite rule to match.)*
5. Run migrations and role seeding:
   ```bash
   python manage.py migrate executive_mis
   python manage.py setup_mis_roles
   ```
6. Assign existing monolith users to `MIS_*` groups or create `MisUserScope` rows in Django Admin. Existing Django session cookies authenticate automatically without changing the SPA, while Bearer tokens remain available for SPA-native login. Unmapped monolith users default safely to read-only `EXECUTIVE_VIEWER`.
7. *(Optional)* Run `python manage.py import_input_folder --input-dir <path>` once to migrate historical months and legacy per-month SQLite databases.

---

## 6. Windows Server + IIS Production Deployment

1. Build the frontend (`npm run build`) and deploy `dist/` to the IIS site root.
2. `public/web.config` (matching `backend/web.config.example`) is automatically copied to `dist/web.config` during `npm run build` — it enables the 30 MB request limit and ARR URL Rewrite rules `Proxy_MIS_API_to_Django`, `Proxy_Django_Admin`, and `React_SPA_Fallback` while preserving `Host`.
3. Run Django behind Waitress on localhost:
   ```bash
   waitress-serve --listen=127.0.0.1:8006 config.wsgi:application
   ```
4. Set `DJANGO_DEBUG=False`, a strong `DJANGO_SECRET_KEY`, strict `DJANGO_ALLOWED_HOSTS`, and keep PostgreSQL and MinIO bound internally only.
