# Monolith Merge Guide — `executive_mis` (Daily-MD-report v43)

> **Audience**: The AI coding agent or senior Django engineer merging this standalone project into an existing Django monolith.
> **Source Repo**: `OmDeole/dailyMDreport5` (v43 parity with `Dailyreport18122026`, PostgreSQL + MinIO + 10-role RBAC).
> **Drop-in App**: `backend/executive_mis/` (zero imports from `config.*`, verified self-contained).

---

## 1. Golden Rules Before Touching Anything

1. **Copy ONLY `backend/executive_mis/`** into the monolith's apps directory.
   - **DO NOT copy** `backend/config/`, `backend/manage.py`, `backend/.env`, `backend/.venv/`, or `backend/local_dev.sqlite3`. Those exist strictly for standalone port-8006 operation.
2. **Never delete, rename, or strip non-MIS groups or permissions** in the monolith.
   - `setup_mis_roles` is already written to touch ONLY permissions whose `content_type__app_label == "executive_mis"`.
3. **Never write uploaded/generated files to local disk in production.**
   - Always configure `MIS_STORAGE_BACKEND = "minio"` (or S3-compatible endpoint). `local` storage is strictly for offline dev/unit tests.
4. **Never seed dummy operational data or demo accounts in production.**
   - Do **not** run `create_mis_demo_user` in production. A fresh PostgreSQL database cleanly returns HTTP `200` with empty arrays and `meta.missing_files` / `meta.missing_required_files`.
5. **Respect the monolith's existing `AUTH_USER_MODEL`, database, sessions, middleware, and `/api/` namespace.**
   - Read **§4 (Step 4 — URL Catch-All Warning)** and **§5 (Custom `AUTH_USER_MODEL`, SSO & CSRF)** carefully before modifying the monolith's `urls.py` or `settings.py`.

---

## 2. Repository Inventory (What to Take vs. Leave)

### Take into the Monolith Backend
```text
backend/executive_mis/
├── __init__.py
├── apps.py                 # AppConfig (name="executive_mis")
├── constants.py            # 25 file slots, 10 plant roles, 32 perms, period/MF/shift helpers
├── models.py               # 22 PostgreSQL models (all prefixed executive_mis_*, period_ym partitioned)
├── migrations/
│   ├── 0001_initial.py
│   ├── 0002_todayescalation_and_more.py
│   └── 0003_planrevisionmetadata_alter_inputfileupload_options_and_more.py
├── storage.py              # MinIO S3 client (boto3, s3v4, path-style, auto-creates bucket)
├── excel_io.py             # In-memory .xlsx/.xlsm/.xls/.csv parser & schema validator
├── engine.py               # Pure in-memory MIS compute engine (CRM rollover, MB51/52, RMPM, 10-role scoping)
├── v43_engine.py           # Pure in-memory Inventory Control Tower + Manpower Calc engine
├── biometric.py            # Direct (.xls/.xlsx) & CLMS (2-banner-row) biometric parser, 12h 1.5x, chronic streaks
├── todo_rules.py           # Split Report Day / MF 4M deviations, D+1 edit window, MF Manager final lock
├── exports.py              # Formatted 4M & Biometric .xlsx exporters + pure-Python A4 Landscape FF/LOG/001 PDF
├── data_hub.py             # 17 controlled Data Hub datasets (U1–U7, U9–U10, U17–U24) & templates
├── auth_service.py         # Dual auth (Bearer MisAuthToken + Django session), 21 groups, user directory
├── permissions.py          # Open/enforced mode gates, 10-role checks, per-slot upload RBAC
├── services.py             # Transactional upload pipeline (pg_advisory_xact_lock), CRUD, rollback, recompute
├── views.py                # 53 JSON/file HTTP views + mis_csrf_policy decorator
├── urls.py                 # app_name="executive_mis" routes (no trailing slashes)
├── admin.py                # All 22 models registered with filters, raw MinIO download, rollback & recompute
├── tests.py                # 19 offline unit/integration tests (all pass with 0 external services)
└── management/commands/
    ├── setup_mis_roles.py        # Idempotent 32 perms + 21 MIS_* groups (monolith-safe)
    ├── import_input_folder.py    # One-time migration from local Input/ folders & legacy SQLite DBs
    └── create_mis_demo_user.py   # Dev/staging ONLY — do NOT run in prod
```

### Take for Frontend Hosting / Reverse Proxy
- Frontend source: `index.html`, `package.json`, `vite.config.ts`, `tsconfig.json`, `public/` (includes `public/web.config` for IIS ARR), `src/`.
- Running `npm install && npm run build` emits `dist/` (including `dist/web.config` copied automatically from `public/web.config`).

### Do NOT Copy into the Monolith
- `backend/config/` (`settings.py`, `urls.py`, `wsgi.py`, `asgi.py`) — reference only.
- `backend/manage.py`, `backend/.env`, `backend/.venv/`, `backend/local_dev.sqlite3`.

---

## 3. Dependencies & Infrastructure Prerequisites

### Python Packages (`backend/requirements.txt`)
Ensure the monolith's Python environment includes:
```text
Django>=4.2,<6.0
psycopg[binary]>=3.1      # or psycopg2 if monolith already uses PostgreSQL
boto3>=1.34
openpyxl>=3.1
xlrd>=2.0.1               # required for legacy BIFF .xls biometric files (DailyAttendance.xls)
python-dotenv>=1.0        # optional if monolith already loads env vars differently
```
No C/system PDF libraries (WeasyPrint/ReportLab/wkhtmltopdf) are required — `exports.py` generates the `FF/LOG/001` Production Plan PDF in pure Python.

### Infrastructure
- **PostgreSQL**: Uses `JSONField` (JSONB) and transaction advisory lock `SELECT pg_advisory_xact_lock(847291045)` (automatically skipped on non-PostgreSQL backends like test SQLite). Verify lock ID `847291045` does not collide with any advisory locks already used by the monolith.
- **MinIO (S3-compatible)**: Internal network only (`http://<minio-host>:9000`). **Never expose ports `9000` or `9001` publicly** — Django streams all file downloads through `/api/download_input_file`. On first write, `MisObjectStorage` checks `head_bucket` and auto-creates `MIS_MINIO_BUCKET_NAME` on `404`/`NoSuchBucket`.

---

## 4. Step-by-Step Backend Merge Procedure

### Step 1 — Copy the App Package
Copy `backend/executive_mis/` into the monolith's Python package root (where other Django apps live), preserving the `migrations/` folder verbatim.

If the monolith places apps under a subpackage (e.g., `apps/executive_mis`), update `ExecutiveMisConfig.name` in `executive_mis/apps.py` to match the dotted path (e.g., `"apps.executive_mis"`) while keeping `label = "executive_mis"` so all permission codenames (`executive_mis.<perm>`) and table names (`executive_mis_*`) remain unchanged.

### Step 2 — Register in `INSTALLED_APPS`
Confirm the monolith already has `django.contrib.admin`, `django.contrib.auth`, `django.contrib.contenttypes`, and `django.contrib.sessions`, plus `SessionMiddleware`, `AuthenticationMiddleware`, and `CsrfViewMiddleware`. Then add:
```python
INSTALLED_APPS += [
    "executive_mis",  # or "apps.executive_mis" if nested
]
```

### Step 3 — Add `MIS_*` Settings & Upload Limits to Monolith `settings.py`
Copy the clearly marked `MIS_*` block from `backend/config/settings.py` into the monolith's `settings.py` and populate values via environment variables.

#### Complete Exhaustive Settings Matrix (every `settings.*` attribute read by `executive_mis`)

| Setting | Standalone Dev Default | **Recommended Monolith Production Value** | Notes |
| --- | --- | --- | --- |
| `MIS_STORAGE_BACKEND` | `"minio"` | `"minio"` | Never use `"local"` in prod |
| `MIS_MINIO_ENDPOINT_URL` | `"http://127.0.0.1:9000"` | Internal MinIO/S3 URL | Path-style, Signature v4 |
| `MIS_MINIO_ACCESS_KEY` | `"minioadmin"` | Vault / env secret | — |
| `MIS_MINIO_SECRET_KEY` | `"minioadmin"` | Vault / env secret | — |
| `MIS_MINIO_BUCKET_NAME` | `"executive-mis"` | Dedicated bucket (e.g. `"executive-mis"`) | Auto-created if missing |
| `MIS_MINIO_REGION` | `"us-east-1"` | `"us-east-1"` (or S3 region) | — |
| `MIS_MINIO_SECURE` | `False` | `True` if HTTPS endpoint, else `False` | — |
| `MIS_MINIO_OBJECT_PREFIX` | `"daily-md-report"` | `"daily-md-report"` | Object key prefix inside bucket |
| `MIS_LOCAL_STORAGE_DIR` | `<BASE_DIR>/local_minio_fallback` | *(unused when `minio`)* | Dev/test fallback only |
| `MIS_ENFORCE_AUTH` | `False` | **`True`** | Enforces authentication & RBAC on all endpoints |
| `MIS_ALLOW_ANONYMOUS_READ` | `True` | **`False`** | Prevents unauthenticated reads of plant data |
| `MIS_REQUIRE_CSRF` | `False` | **`False`** (or `True` — see §5.3) | Set `True` ONLY after updating SPA `apiFetch` to send `X-CSRFToken` |
| `MIS_PASSWORD_REQUIRED_AUTH` | `False` | `True` (implied when `MIS_ENFORCE_AUTH=True`) | Disables open-mode user dropdown & role-account seeding |
| `ADMIN_PASSCODE` | `""` | **`""` (empty)** | Leave empty in monolith; manage superusers via monolith admin |
| `MIS_DEFAULT_PERIOD_YM` | `""` | `""` | Empty = current plant month (`YYYY-MM`) |
| `MIS_DEFAULT_REF_DATE` | `""` | `""` | Leave empty so no dummy dates are injected |
| `TIME_ZONE` | `"Asia/Kolkata"` | Keep monolith TZ (or `"Asia/Kolkata"`) | Used for Team Leader "plant today" same-day lock (`constants.get_plant_today_iso`) |
| `DATA_UPLOAD_MAX_NUMBER_FILES` | `300` | `>= 300` | Folder upload supports up to 250 files |
| `DATA_UPLOAD_MAX_MEMORY_SIZE` | `120 MB` | `>= 120 * 1024 * 1024` | Bulk folder uploads |
| `FILE_UPLOAD_MAX_MEMORY_SIZE` | `30 MB` | `>= 30 * 1024 * 1024` | View rejects single files `> 30 MB` |
| `USE_X_FORWARDED_HOST` / `SECURE_PROXY_SSL_HEADER` | `True` / `("HTTP_X_FORWARDED_PROTO", "https")` | Match monolith proxy config | Required behind IIS ARR / Nginx |

### Step 4 — Mount URLs in Monolith `urls.py` (**CRITICAL CATCH-ALL WARNING**)

> **WARNING**: `executive_mis/urls.py` ends with:
> ```python
> re_path(r"^.*$", views.api_not_found, name="api_not_found"),
> ```
> If the monolith **already has other `/api/...` routes** and you place `path("api/", include("executive_mis.urls"))` **above** them, `api_not_found` will intercept and return HTTP `404 JSON` for the monolith's own APIs!

Choose the mounting strategy that matches the monolith's URL layout:

- **Strategy A — Monolith does NOT use `/api/`**:
  ```python
  urlpatterns += [
      path("api/", include("executive_mis.urls")),
  ]
  ```
  Zero frontend changes required.

- **Strategy B — Monolith ALREADY uses `/api/` (Recommended)**:
  1. Mount under a clean namespace in the monolith's `urls.py`:
     ```python
     path("mis/api/", include("executive_mis.urls")),
     ```
  2. In IIS (`public/web.config`) or Nginx for the MIS frontend host/path, rewrite frontend `/api/(.*)` → monolith `/mis/api/$1` (so the frontend bundle stays untouched!).
  - *Alternative*: If mounting directly on shared `/api/`, place `path("api/", include("executive_mis.urls"))` **after** all existing monolith `/api/` patterns, verify none of the 53 route paths below collide (especially `/api/users`, `/api/auth/*`, `/api/data`), and remove the trailing `re_path(r"^.*$", views.api_not_found)` line in `executive_mis/urls.py`.

#### Complete Route Surface (`executive_mis/urls.py` — 53 endpoints + catch-all, no trailing slashes)
- **Auth & Users**: `auth/status`, `auth/bootstrap`, `auth/login`, `auth/me`, `auth/logout`, `users`, `users/create`, `users/update`
- **Periods & Payload**: `periods`, `periods/create`, `data`
- **Deviations, Escalations, Prices & Exports**: `save_4m`, `delete_4m`, `report_day_deviations/save`, `report_day_deviations/delete`, `mf_4m_deviations/save`, `mf_4m_deviations/delete`, `todo/bulk-action`, `prices/save`, `4m/export-xlsx`, `save_today_esc`, `delete_today_esc`, `save_inv_esc`, `delete_inv_esc`, `save_callout`, `delete_callout`, `save_manpower_action`
- **Workflow**: `workflow/action`, `workflow/bulk-action`
- **CRM Rollover**: `crm/run_rollover`, `crm/download_xlsx`
- **Production Planner & PDF**: `planner/save`, `planner/delete`, `planner/upload`, `planner/export-pdf`
- **Team Leader**: `team_leader/save`
- **Files & Permissions**: `input_files`, `upload_input_files`, `download_input_file`, `me_permissions`
- **Data Hub (17 Datasets)**: `data-hub/catalog`, `data-hub/dataset`, `data-hub/dataset/save`, `data-hub/template`, `data-hub/upload`
- **Biometric Manpower v2**: `biometric-manpower`, `biometric-manpower/upload`, `biometric-manpower/line-manager-map`, `biometric-manpower/line-manager-map/save`, `biometric-manpower/line-manager-map/delete`, `biometric-manpower/followup`, `biometric-manpower/clear`, `biometric-manpower/export-xlsx`

### Step 5 — Run Migrations
```bash
python manage.py check
python manage.py makemigrations --check --dry-run
python manage.py migrate executive_mis
```

This creates **22 isolated PostgreSQL tables** (all prefixed `executive_mis_*`, partitioned by `period_ym CHAR(7)`):
`ReportingPeriod`, `InputFileUpload`, `ParsedWorkbookData`, `CrmRolloverOutput`, `DashboardSnapshot`, `Deviation4M`, `TodayEscalation`, `DashboardCallout`, `ManpowerAction`, `MisUserScope`, `MisAuthToken`, `DailyPlanEntry`, `ShiftActualEntry`, `WorkflowAuditLog`, `PartPriceOverride`, `InventoryEscalation`, `PlanRevisionMetadata`, `BiometricLineManagerMap`, `BiometricAttendanceRecord`, `BiometricUploadBatch`, `BiometricFollowupAction`, `ManpowerCalcSnapshot`.

All user foreign keys use `settings.AUTH_USER_MODEL` (`migrations.swappable_dependency(settings.AUTH_USER_MODEL)`), with `related_name="mis_*"` so there are zero reverse-accessor clashes on the monolith's User model.

### Step 6 — Seed RBAC Permissions & Groups
```bash
python manage.py setup_mis_roles
# Optional: custom group prefix if "MIS_" clashes with existing monolith group names:
# python manage.py setup_mis_roles --prefix MIS_
```

- Creates **32 permissions** anchored on `executive_mis.InputFileUpload` (25 per-slot `upload_*` perms + `upload_all_mis_files` + 6 action perms: `view_mis_dashboard`, `manage_mis_periods`, `manage_4m_deviations`, `manage_callouts`, `manage_manpower_actions`, `run_crm_rollover`).
- Creates **21 Django Groups**:
  - **10 Plant-Role Groups**: `MIS_Data_Admin`, `MIS_Plant_Head`, `MIS_Operation_Head`, `MIS_Production_Planner`, `MIS_Production_Coordinator`, `MIS_MF_Manager`, `MIS_Shift_Supervisor`, `MIS_Team_Leader`, `MIS_HR_Team`, `MIS_Procurement_Team`.
  - **11 Functional/Legacy Groups**: `MIS_Admin`, `MIS_Executive_Viewer`, `MIS_PPC_Planner`, `MIS_SAP_Inventory_Uploader`, `MIS_SCM_RMPM_Uploader`, `MIS_Finance_Uploader`, `MIS_HR_Manpower_Admin`, `MIS_MF1_Supervisor`, `MIS_MF2_Supervisor`, `MIS_MF3_Supervisor`, `MIS_Machining_Supervisor`.
- Safe to re-run on every deploy; never touches non-MIS permissions on existing groups.

### Step 7 — Assign Monolith Users to MIS Roles
There are two supported ways (can be combined):
1. **Explicit `MisUserScope` row in Django Admin** (**required** for MF-scoped roles `TEAM_LEADER`, `PRODUCTION_COORDINATOR`, and `MF_MANAGER`, which need `assigned_mf` set to `MF1`, `MF2`, `MF3`, or `Machining`).
2. **Group inference fallback (`auth_service.get_or_infer_user_scope`)** when a monolith user has no `MisUserScope` yet:
   - `user.is_superuser` or `*_Admin` / `*_Data_Admin` group → `DATA_ADMIN` (`ALL`)
   - `*_Plant_Head`, `*_Operation_Head`, `*_Production_Planner`/`*_PPC_Planner`, `*_MF_Manager`, `*_Production_Coordinator`, `*_Shift_Supervisor`, `*_Team_Leader`, `*_HR_Team`, `*_Procurement_Team` → matching plant role
   - `*_MF1_Supervisor` / `*_MF2_Supervisor` / `*_MF3_Supervisor` / `*_Machining_Supervisor` → `PRODUCTION_COORDINATOR` for that MF
   - **Any other monolith user** → **`EXECUTIVE_VIEWER`** (strictly read-only; never auto-elevated).

### Step 8 — (Optional) Historical Data Import
If migrating existing `Input/` folders or legacy per-month SQLite `executive_mis.db` files into PostgreSQL + MinIO:
```bash
python manage.py import_input_folder --input-dir /path/to/Input --period 2026-12
```
Supports flat `Input/` folders, `Input/Periods/YYYY-MM/` layouts, and legacy SQLite tables (including v43 `report_day_deviations`, `mf_4m_deviations`, `part_price_overrides`, `inventory_escalations`, `biometric_attendance_records`, `biometric_followup_actions`).

---

## 5. Critical Integration Points (Auth, SSO, Custom User Model & CSRF)

### 5.1 Dual Authentication (`auth_service.resolve_request_auth`)
Every request is resolved in this exact order:
1. **`Authorization: Bearer <token>`** (or `?token=` query param) → SHA-256 hashed lookup against unexpired `MisAuthToken` with `user.is_active=True` (12h TTL).
2. **Django Session Cookie (`request.user`)** → if `request.user.is_authenticated and request.user.is_active`, reads `request.session.get("mis_session_shift", "ALL")` and builds the user's scope via `get_or_infer_user_scope(request.user)`.

> **Important**: If the client sends an explicit `Authorization: Bearer <bad_or_expired_token>`, it returns `401` and does **not** fall back to the session cookie.

### 5.2 Seamless Monolith SSO (Auto-Dismissing the MIS Login Overlay)
- Backend `GET /api/auth/status` **already returns `session_user`** when the browser has a valid monolith Django session cookie.
- However, the unmodified upstream SPA (`src/dashboardEngine.ts` → `initAuthGate`, line ~10345) displays its login overlay on initial page load unless signed in via the SPA overlay.
- **If the monolith already authenticates users before they open the MIS SPA**, add this small check inside `initAuthGate` in `src/dashboardEngine.ts` right after `const st = await res.json();`:
  ```ts
  if (st.session_user && st.session_user.username) {
    const needsShift =
      (st.session_user.role === "TEAM_LEADER" || st.session_user.role === "SHIFT_SUPERVISOR") &&
      !["A", "B", "C"].includes(String(st.session_user.assigned_shift || "").toUpperCase());
    if (!needsShift) {
      applyRoleAccessUI(st.session_user);
      hideAuthOverlay();
      await loadAllDataFromServer();
      return;
    }
  }
  ```
- Note on **Shift Selection for `TEAM_LEADER` & `SHIFT_SUPERVISOR`**: These two roles require a shift (`A`, `B`, or `C`) stored in `request.session["mis_session_shift"]` (or `MisAuthToken.session_shift`). If they arrive via a plain monolith SSO login, they must pick their shift (either via the SPA login overlay or a tiny monolith endpoint setting `request.session["mis_session_shift"] = shift`).
- Note on **Logout**: `POST /api/auth/logout` deletes any `MisAuthToken` AND calls `django.contrib.auth.logout(request)`, which will log the user out of the monolith session as well. If the monolith handles logout globally, either remove the `django_logout(request)` call in `auth_service.logout_user` or redirect the SPA's Sign Out button to the monolith's logout URL.

### 5.3 CSRF Policy (`MIS_REQUIRE_CSRF`)
All views in `executive_mis/views.py` are wrapped in `@mis_csrf_policy` (outer `@csrf_exempt`, with manual `CsrfViewMiddleware.process_view` enforcement **only** when `settings.MIS_REQUIRE_CSRF = True`, returning HTTP `403 {"ok": false, "error": "CSRF verification failed."}`).

- **Default (`MIS_REQUIRE_CSRF = False`)**: Works immediately with the unmodified SPA (which does not send `X-CSRFToken`).
- **Recommended for Session-Cookie-Only Monolith Production (`MIS_REQUIRE_CSRF = True`)**:
  Update `apiFetch` in `src/dashboardEngine.ts` (around line 280) to read Django's `csrftoken` cookie on mutating methods and send `X-CSRFToken`:
  ```ts
  const method = String(init.method || "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS", "TRACE"].includes(method)) {
    const m = document.cookie.match(/(?:^|;\s*)csrftoken=([^;]+)/);
    if (m) headers.set("X-CSRFToken", decodeURIComponent(m[1]));
  }
  ```
  (Also ensure the monolith sets `CSRF_COOKIE_HTTPONLY = False` so JS can read `csrftoken`, and includes the MIS host in `CSRF_TRUSTED_ORIGINS` if served over HTTPS / reverse proxy.)

### 5.4 Custom `AUTH_USER_MODEL` Compatibility Check
Before running migrations, inspect the monolith's `AUTH_USER_MODEL`:
- **Standard Django `User` or `AbstractUser` subclass (has `username`, `email`, `is_active`, `is_superuser`, `groups`, `get_full_name()`)**: Works 100% out of the box.
- **Email-only custom `AbstractBaseUser` (NO `username` field)**:
  - Models, migrations, Django session auth, permissions, and scoping work automatically (they use `settings.AUTH_USER_MODEL`, `get_username()`, `is_active`, `is_superuser`, `groups`, `has_perm()`).
  - **Inspect & adapt these 4 places in `backend/executive_mis/auth_service.py`** if you plan to use `/api/auth/bootstrap`, `/api/auth/login`, or `/api/users/create` (otherwise disable SPA user creation and manage users in the monolith's admin):
    1. `auth_service.py:548` (`bootstrap_first_run_admin` → `User.objects.create_superuser(username=...)`)
    2. `auth_service.py:583` (`bootstrap_first_run_admin` → `User.objects.create_user(username=...)`)
    3. `auth_service.py:640` (`login_with_credentials` `ADMIN_PASSCODE` path — unused if `ADMIN_PASSCODE=""`)
    4. `auth_service.py:767` (`create_user_account` → `User.objects.create_user(username=...)`)
    - Also check `User.objects.filter(username__iexact=...)` lookups in `auth_service.py` — replace `"username__iexact"` with `f"{User.USERNAME_FIELD}__iexact"` if `USERNAME_FIELD != "username"`.

---

## 6. Frontend Build & Reverse-Proxy Integration

1. **Build the SPA**:
   ```bash
   npm install
   npm run lint
   npm run build
   ```
   Output goes to `dist/`. `public/web.config` is automatically copied to `dist/web.config`.
2. **IIS + ARR Hosting**:
   - Deploy `dist/` to the IIS site/virtual directory.
   - Update `dist/web.config` (`public/web.config`) target URLs if the monolith runs on a port other than `127.0.0.1:8006` or if `executive_mis.urls` is mounted under `/mis/api/` instead of `/api/`.
   - Ensure IIS ARR **Enable Proxy** and **Preserve Host Header** (`preserveHostHeader="true"`) are enabled.
   - Note: `maxAllowedContentLength` in `public/web.config` is `31457280` (30 MB). If operators upload full folders exceeding 30 MB in one HTTP request, raise `maxAllowedContentLength` to `125829120` (120 MB) to match Django's `DATA_UPLOAD_MAX_MEMORY_SIZE`.
3. **Serving Under a Sub-Path (e.g., `https://monolith.local/mis/`)**:
   - Currently `vite.config.ts` uses default `base: '/'` and `src/dashboardEngine.ts` fetches `/api/...`.
   - If hosting the SPA under `/mis/` on the same origin as the monolith, set `base: '/mis/'` in `vite.config.ts` and either proxy `/api/*` at the root or add a configurable `API_BASE` prefix in `apiFetch` (`src/dashboardEngine.ts`) and the 3 direct `fetch("/api/auth/...")` calls at lines `10347`, `10409`, `10456`.

---

## 7. Post-Merge Verification Checklist

Run these inside the monolith after completing §4–§6:

```bash
# 1. Django system & migration hygiene
python manage.py check
python manage.py makemigrations --check --dry-run

# 2. Full executive_mis test suite (19 tests; uses isolated test DB + temp local storage + mocked MinIO)
python manage.py test executive_mis -v 2

# 3. Verify roles/groups are idempotent and non-MIS monolith groups are untouched
python manage.py setup_mis_roles
```

### Live Smoke Tests (with Monolith Running)
1. **Unauthenticated guard** (`MIS_ENFORCE_AUTH=True`, `MIS_ALLOW_ANONYMOUS_READ=False`):
   - `GET /api/data` → HTTP `401 {"ok": false, "error": "Authentication required. Please sign in."}`
   - `GET /api/auth/status` → HTTP `200` with `password_required: true`, `login_users: []`
2. **Monolith session user (unmapped, no `MIS_*` group)**:
   - `GET /api/me_permissions` → role `EXECUTIVE_VIEWER`
   - `GET /api/data` → HTTP `200` (read-only)
   - `POST /api/periods/create` → HTTP `403`
3. **Role-assigned user (e.g., `DATA_ADMIN` / `MIS_Data_Admin`)**:
   - `GET /api/periods`, `GET /api/data-hub/catalog` (17 datasets), `GET /api/biometric-manpower` → HTTP `200`
   - Upload a workbook via `/api/upload_input_files` → verify raw object appears in MinIO under `{MIS_MINIO_OBJECT_PREFIX}/periods/{YYYY-MM}/inputs/...` and `GET /api/download_input_file` streams it back.
4. **Django Admin**:
   - Visit `/admin/executive_mis/` → all 22 models visible; `InputFileUpload` shows raw download link, **Rollback to selected version**, and **Force recompute** actions.
5. **Monolith regression check**:
   - Confirm existing monolith `/api/*` routes, login/logout, and non-MIS Django Groups are completely unaffected.

---

## 8. Common Merge Pitfalls & Instant Fixes

| Symptom | Root Cause | Fix |
| --- | --- | --- |
| Existing monolith `/api/*` routes return `{"ok": false, "error": "API endpoint not found."}` | `executive_mis/urls.py` catch-all `api_not_found` placed ahead of monolith routes | Mount under `/mis/api/` or move `executive_mis` after monolith routes and remove `api_not_found` |
| HTTP `401` on `/api/data` right after monolith login | Browser on a different subdomain/port not sending monolith `sessionid` cookie, or stale Bearer token | Host SPA on same site/cookie domain (or use `SESSION_COOKIE_DOMAIN`), and check §5.2 SSO snippet |
| HTTP `403 CSRF verification failed.` on POST | `MIS_REQUIRE_CSRF=True` without `X-CSRFToken` header in SPA | Either set `MIS_REQUIRE_CSRF=False` or apply the 4-line `apiFetch` CSRF header patch in §5.3 |
| HTTP `403` on upload for an authorized user | Missing per-slot `executive_mis.upload_*` perm or user has read-only role (`OPERATION_HEAD` / `EXECUTIVE_VIEWER`) | Run `setup_mis_roles` and assign the appropriate `MIS_*` group or `MisUserScope` |
| HTTP `413 Request Entity Too Large` on folder upload | IIS `maxAllowedContentLength` or Nginx `client_max_body_size` below upload size | Increase IIS/Nginx body limit up to 120 MB and confirm Django `DATA_UPLOAD_MAX_MEMORY_SIZE` |
| MinIO `ConnectionRefused` / `NoSuchBucket` / `403` | Wrong `MIS_MINIO_ENDPOINT_URL`, credentials, or `MIS_MINIO_SECURE` flag | Verify internal MinIO connectivity from Django host; bucket auto-creates when credentials have `s3:CreateBucket` |
| `TypeError: create_user() got an unexpected keyword argument 'username'` | Monolith uses email-only custom `AUTH_USER_MODEL` | See §5.4 (`auth_service.py` lines 548, 583, 640, 767) |
| Team Leader same-day lock off by 1 day | Monolith `TIME_ZONE` is `"UTC"` instead of `"Asia/Kolkata"` | Check `constants.get_plant_today_iso()` — uses `settings.TIME_ZONE` (set `TIME_ZONE = "Asia/Kolkata"` or override `DJANGO_TIME_ZONE`) |
