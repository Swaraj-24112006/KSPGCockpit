# 5S Central — Standalone Project

Standalone Django REST + React/Vite implementation of the ShopFloor 5S Command & Visual Audit system (Phases 0–10), structured for clean future integration into KSPG Cockpit.

## Architecture Overview

- **Backend**: `Backend/` (Django `5.1`, DRF `3.15`, SimpleJWT HS256, PostgreSQL via `psycopg`, MinIO object storage) running on port **`8009`**.
  - `config/`: Django project configuration (`settings.py`, `urls.py`, `wsgi.py`).
  - `devauth/`: Temporary standalone JWT login/refresh endpoints (`/api/v1/auth/login/`, `/api/v1/auth/refresh/`) deleted during Cockpit merge.
  - `five_s/`: Self-contained 5S business app (`/api/v1/five-s/`). Never imports from `devauth` or `config`, and stores `user_id` + `username` snapshots with no user foreign keys.
- **Frontend**: `Frontend/` (React `19`, TypeScript, Vite `6`, Tailwind CSS `4`, `react-router-dom` `HashRouter`) running on port **`5173`** with `/api/v1` proxied to `http://127.0.0.1:8009`.
  - `src/modules/five-s/`: Self-contained module importing only from itself, `src/ui/`, and `src/lib/`.
  - `src/dev/`: Temporary login page (`#/login`) and shell (`#/five-s`) outside the module.

---

## Environment Variables

Copy `Backend/.env.example` to `Backend/.env` and update secrets before starting:

| Variable | Default / Example | Purpose |
|---|---|---|
| `DJANGO_SECRET_KEY` | *(required)* | Django cryptographic secret |
| `DJANGO_DEBUG` | `True` (set `False` in prod) | Debug mode |
| `DJANGO_ALLOWED_HOSTS` | `127.0.0.1,localhost` | Comma-separated allowed hosts |
| `JWT_SIGNING_KEY` | *(required, >=32 bytes)* | HS256 JWT signing key shared by `devauth` and `five_s` |
| `DB_NAME` | `five_s` | PostgreSQL database name |
| `DB_USER` | `postgres` | PostgreSQL user |
| `DB_PASSWORD` | *(required)* | PostgreSQL password |
| `DB_HOST` | `127.0.0.1` | PostgreSQL host |
| `DB_PORT` | `5432` | PostgreSQL port |
| `MINIO_ENDPOINT` | `127.0.0.1:9000` | MinIO S3 endpoint |
| `MINIO_ACCESS_KEY` | `minioadmin` | MinIO access key |
| `MINIO_SECRET_KEY` | `minioadmin` | MinIO secret key |
| `MINIO_SECURE` | `False` (`True` with TLS) | HTTPS toggle for MinIO |
| `MINIO_BUCKET_FIVE_S` | `five-s-evidence` | Private bucket for audit/CAPA photos |
| `FIVE_S_MAX_PHOTO_BYTES` | `8388608` | Max photo upload size (8 MB) |

Frontend (`Frontend/.env.example`):

| Variable | Value | Purpose |
|---|---|---|
| `VITE_FIVE_S_API_URL` | `/api/v1/five-s` | API base prefix |

---

## Local Setup & Seeding

### 1. Backend (`Backend/`)

```powershell
cd Backend
.\.venv\Scripts\Activate.ps1
python manage.py migrate --noinput
python manage.py seed_five_s
# Optional: load real owner-supplied shift assignments CSV
python manage.py seed_five_s --assignments path\to\assignments.csv
# Optional: seed temporary devauth test users for local UI testing
python manage.py seed_dev_users
python manage.py runserver 127.0.0.1:8009
```

Expected CSV columns for `--assignments`:
`zone,sub_line,shift,role,user_id,username,display_name,active`
(Use `PLANT` for plant-wide `shift_supervisor` or `coordinator`; `M/C` or `MACH` for Machining.)

### 2. Frontend (`Frontend/`)

```powershell
cd Frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173/#/login`.

### 3. Testing Phone Cameras over HTTPS

Browsers disable `navigator.mediaDevices.getUserMedia` on non-`localhost` plain HTTP origins (`window.isSecureContext === false`). To test live rear-camera capture from a phone on the plant/office LAN:

1. Generate a local trusted certificate (for example with `mkcert <your-lan-ip> localhost 127.0.0.1`).
2. Serve Vite over HTTPS (using Vite `server.https` or a local Caddy/Nginx TLS reverse proxy in front of `5173` and `/api/v1 -> 127.0.0.1:8009`).
3. Open `https://<your-lan-ip>:5173/#/five-s` on the phone (with the `mkcert` root CA trusted on the device).

---

## Scheduled Jobs (Windows Task Scheduler — Every 10 Minutes)

Register the automated 10-minute maintenance task (runs `generate_occurrences`, `mark_overdue`, `escalate_overdue`, and orphan photo cleanup via `run_five_s_jobs --with-purge`):

```powershell
powershell -ExecutionPolicy Bypass -File .\Backend\scripts\register_tasks.ps1
```

Or run manually from `Backend/`:

```powershell
python manage.py run_five_s_jobs --with-purge
```

The individual commands (`generate_occurrences`, `mark_overdue`, `escalate_overdue`, and `purge_orphan_photos`) are also idempotent and safe to run directly.

---

## Backups & Pre-Merge Production Hardening

If deployed to real users before merging into KSPG Cockpit:
1. Set `DJANGO_DEBUG=False`, configure exact `DJANGO_ALLOWED_HOSTS`, and serve behind HTTPS (Waitress + IIS/Nginx TLS).
2. Schedule automated PostgreSQL dumps (`pg_dump -Fc -d five_s -f five_s_YYYYMMDD.dump`) and MinIO bucket mirror backups (`mc mirror minio/five-s-evidence backup/five-s-evidence`).
3. Never commit `.env` or real credentials to Git.

---

## Endpoint Access Matrix

Every `/api/v1/five-s/*` endpoint (except `health/`) uses `StatelessJWTAuthentication` (HS256 access token required; refresh, malformed, expired, or missing tokens return `401`). All endpoints enforcing zone/shift scope check `five_s_mfs` (`MF1`, `MF2`, `MF3`, `M/C`, `ALL`) and `five_s_shifts` (`A`, `B`, `C`, `ALL`) and return `403` when out of scope.

| Method & Path | Authentication | Allowed Role(s) | Scope / Ownership Rule |
|---|---|---|---|
| `POST /api/v1/auth/login/` | AllowAny (`devauth`) | Active user | Issues HS256 access + refresh JWT |
| `POST /api/v1/auth/refresh/` | AllowAny (`devauth`) | Valid refresh token | Re-issues HS256 access JWT |
| `GET /api/v1/five-s/health/` | AllowAny | Any | Public health check (`port: 8009`) |
| `GET /api/v1/five-s/me/` | Bearer Access JWT | Any 5S role | Claims echo from verified token |
| `GET /api/v1/five-s/zones/` | Bearer Access JWT | Any 5S role | Filtered to user's `five_s_mfs` |
| `POST /api/v1/five-s/zones/`, `PATCH /zones/{code}/` | Bearer Access JWT | `coordinator` | Master data management |
| `GET /api/v1/five-s/sub-lines/` | Bearer Access JWT | Any 5S role | Filtered to user's `five_s_mfs` |
| `POST /api/v1/five-s/sub-lines/`, `PATCH /sub-lines/{id}/` | Bearer Access JWT | `coordinator` | Master data management |
| `GET /api/v1/five-s/assignments/` | Bearer Access JWT | Any 5S role | Filtered to user's `five_s_mfs` |
| `POST /api/v1/five-s/assignments/`, `PATCH /assignments/{id}/` | Bearer Access JWT | `coordinator` | Assignment management |
| `GET /api/v1/five-s/checklist/` | Bearer Access JWT | Any 5S role | Factory scope if `?zone=` provided |
| `POST /api/v1/five-s/checklist/`, `PATCH /checklist/{id}/` | Bearer Access JWT | `coordinator` | Question/option edits |
| `GET /api/v1/five-s/people/resolve/` | Bearer Access JWT | Any 5S role | Factory + shift scope required |
| `POST /api/v1/five-s/photos/` | Bearer Access JWT | Any 5S role | Factory + shift scope required |
| `GET /api/v1/five-s/photos/{id}/` | Bearer Access JWT | Any 5S role | Photo zone + shift in user scope |
| `GET /api/v1/five-s/audits/`, `GET /audits/{id}/` | Bearer Access JWT | Any 5S role | Filtered/checked by factory + shift scope |
| `POST /api/v1/five-s/audits/` | Bearer Access JWT | `PLANNED`: `auditor` (assigned); `RANDOM`: any 5S role | Factory + shift scope; occurrence owner for `PLANNED` |
| `POST /api/v1/five-s/tickets/quick/` | Bearer Access JWT | Any 5S role | Factory + shift scope required |
| `GET /api/v1/five-s/tickets/`, `GET /tickets/{id}/`, `GET /tickets/my-actions/` | Bearer Access JWT | Any 5S role | Filtered/checked by factory + shift scope |
| `POST /api/v1/five-s/tickets/{id}/submit-closure/` | Bearer Access JWT | `OPEN`: assigned `team_leader`; `ESCALATED`: zone `mf_manager` | Factory + shift scope + matching owner |
| `POST /api/v1/five-s/tickets/{id}/approve/` | Bearer Access JWT | `PENDING_VERIFICATION`: shift `shift_supervisor`; `ESCALATED`: `coordinator` | Scope + non-self-approval; escalated requires post-escalation manager photo |
| `POST /api/v1/five-s/tickets/{id}/reject/` | Bearer Access JWT | `PENDING_VERIFICATION`: shift `shift_supervisor`; `ESCALATED`: `coordinator` | Scope + non-self-approval + reason >= 5 chars |
| `POST /api/v1/five-s/tickets/{id}/escalate/` | Bearer Access JWT | Shift `shift_supervisor` | Factory + shift scope + matching verifier |
| `GET /api/v1/five-s/schedules/` | Bearer Access JWT | Any 5S role | Filtered to user's `five_s_mfs` |
| `POST /api/v1/five-s/schedules/`, `PATCH /schedules/{id}/` | Bearer Access JWT | `coordinator` | Schedule management |
| `GET /api/v1/five-s/occurrences/`, `GET /occurrences/my-due/` | Bearer Access JWT | Any 5S role | Factory + shift scope (`my-due` matches `username`) |
| `GET /api/v1/five-s/gemba-overrides/` | Bearer Access JWT | Any 5S role | Factory + shift scope |
| `POST /api/v1/five-s/gemba-overrides/` | Bearer Access JWT | `plant_head` | Factory scope + duplicate `client_request_id` refused (409) |
| `GET /api/v1/five-s/dashboard/summary/` | Bearer Access JWT | Any 5S role | Factory + shift scope |
| `GET /api/v1/five-s/leaderboard/` | Bearer Access JWT | Any 5S role | Factory + shift scope |
| `GET /api/v1/five-s/reports/daily.csv` | Bearer Access JWT | Any 5S role | Factory + shift scope; formula cells neutralized |
