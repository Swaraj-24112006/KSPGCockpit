# KSPG Cockpit — External Module Integration Specification & Agent Contract

> **Target Audience:** Autonomous coding agents and engineers merging existing apps or building new modules (e.g., *Daily MD Report*, *NCM Quarantine*, *Checklist*, *MPS*, *Safety*, *Red Flag*, *Ford Traceability*) into the **KSPG Cockpit** monorepo.
>
> **Architectural Paradigm:** **Monolithic Unified Frontend + Independent Microservice Backends**  
> Single React 19 + TypeScript + Vite 6 + Tailwind CSS 4 SPA (`Frontend/`) backed by decoupled Django microservices, routed via Vite (development), Express/Node (`Frontend/server.ts`), and Microsoft IIS URL Rewrite + ARR 3.0 (`Frontend/public/web.config` in production).

> [!CAUTION]
> **MANDATORY PORT ASSIGNMENT RULE:**  
> **ALWAYS build, configure, bind, proxy, and document every module's backend ONLY on the specific port explicitly given by the user/project owner (`{{BACKEND_PORT}}`).**  
> - **NEVER** auto-select the next port (`8001+`), reuse an occupied port, keep a legacy standalone port (e.g. `8006` or `3000`/`5000`), or merge a standalone module's Django app into Core `Backend/` (`8000`) unless the user explicitly instructs you to do so.  
> - If a new integration request does **not** specify a backend port, **stop and ask the user to assign one** from the free range (`8009+`) before writing configuration, proxy rules, `.env`, or startup entries.

---

## 1. High-Level Architecture & Port Allocation Registry

Every operational domain renders inside the unified Cockpit shell (`Frontend/`) while persisting business state in its own isolated Django backend + PostgreSQL database/schema and shared MinIO S3 storage.

```mermaid
graph TD
    subgraph Client ["Client Browser (Unified React 19 SPA)"]
        Landing["Cockpit Landing (Plant operations / SCM)"]
        Modules["Lazy Modules in Frontend/src/modules/*"]
    end

    subgraph Gateway ["Reverse Proxy Gateway"]
        Vite["Dev: Vite Proxy (:5173)"]
        IIS["Prod: Microsoft IIS + ARR 3.0 (web.config)"]
    end

    subgraph Backends ["Independent Django Microservices"]
        Core["Core Cockpit / Auth / SFC / Kaizen / PPSR (:8000)"]
        ModN["Module Backend N (STRICTLY user-specified port)"]
        Redis[("Shared Redis (:6379)")]
    end

    subgraph Storage ["Decoupled Persistence"]
        PG_Core[("Core DB (PostgreSQL :5432)")]
        PG_ModN[("Module N DB (PostgreSQL :5432)")]
        MinIO[("MinIO S3 (:9000 / Console :9001)")]
    end

    Landing --> Modules
    Modules -->|"/api/v1/*"| Vite
    Modules -->|"/api/<module_slug>/*"| Vite
    Vite --> Gateway
    IIS --> Core
    IIS --> ModN

    Core --> PG_Core
    ModN --> PG_ModN
    Core --> MinIO
    ModN --> MinIO
    Core <--> Redis
    ModN <--> Redis
```

### 1.1 Active Port Allocation Matrix (Do Not Collide)

| Service / Module | Repo Location | Assigned Port | Frontend Env / Proxy Prefix | Status |
|---|---|---|---|---|
| **Unified Cockpit Frontend** | `Frontend/` | `5173` (Vite Dev) / IIS (Prod) | `/` (HashRouter `#/...`) | Active |
| **Core Cockpit (Auth, SuperAdmin, Kaizen, PPSR)** | `Backend/` | `8000` | `/api/v1/` | Active |
| **MPS Supply Chain** | `MPS/Backend/` | `8001` | `/api/mps` (`VITE_MPS_API_URL`) | Active |
| **Checklist / DWM** | `Checklist-main/backend/` | `8002` | `/api/v1/checklist` (`VITE_CHECKLIST_API_URL`) | Active |
| **Red Flag Quality Portal** | `SFC-Final/backend/` | `8003` | `/api/redflags` (`VITE_REDFLAG_API_URL`) | Active |
| **Safety Desk** | `Safety/backend/` | `8004` | `/api/safety`, `/api/safetyincidents` | Active |
| **Ford FG Traceability** | `Ford/backend/` | `8005` | Direct `http://localhost:8005/api/v1` (`VITE_TRACEABILITY_API_URL`) | Active |
| *Legacy Daily MD Standalone* | *(Deprecated)* | `8006` | *(Reserved — do not allocate without explicit instruction)* | Deprecated |
| **NCM Quarantine Control** | `NCM/Backend/` | `8007` | `/api/v1/ncm` (`VITE_NCM_API_URL`) | Active |
| **Daily MD Report & Executive MIS** | `dailyMDreportnew/backend/` | `8008` | `/api/daily-md` (`VITE_DAILY_MD_API_URL`) | Active |
| **5S Central Auditing & CAPA** | `five-s/Backend/` | `8009` | `/api/v1/five-s` (`VITE_FIVE_S_API_URL`) | Active |
| **Next New Module(s)** | `<Project>/backend/` | **`{{BACKEND_PORT}}` (`8010+` ONLY as assigned by user)** | `/api/<route_slug>` or `/api/v1/<route_slug>` | User-Assigned Only |
| **MinIO S3 Storage** | `MINIO_EXE` (`9000` / `9001`) | `9000` (API) / `9001` (Console) | `/kaizenimages`, bucket-mapped via IIS | Active |
| **PostgreSQL / Redis** | Windows Services | `5432` / `6379` | Backend DB & cache | Running |

---

## 2. The 4 Non-Negotiable Integration Pillars

Every merged or newly created module **MUST** satisfy all four pillars below.

---

### Pillar 1: Cockpit Single Sign-On (SSO) & RBAC Alignment

Users authenticate **once** on KSPG Cockpit (`/login` -> Core `Backend/` on `8000`). **Never** keep standalone `#auth-overlay` modals, duplicate login pages, or self-registration screens inside an integrated frontend module.

#### 1.1 Shared Cryptographic Secret & HS256 Verification
- Both `Backend/.env` and `<module>/backend/.env` must share the exact same `SECRET_KEY` (or `DJANGO_SECRET_KEY` / `COCKPIT_JWT_SECRET` read from the same `HS256` signing secret).
- **Never** hardcode real secrets or copy `.env` values into Git. Keep `.env` gitignored and update `.env.example`.

#### 1.2 Cockpit Enriched JWT Payload (`Backend/accounts/views.py`)
`issue_tokens_for_user` (`_build_sso_claims`) embeds global identity plus per-module role and factory/shift scope claims:

```json
{
  "token_type": "access",
  "exp": 1774167300,
  "user_id": 14,
  "username": "supervisor_mf1",
  "email": "supervisor@kspg.local",
  "role": "Module User",
  "role_category": "initiator",
  "plant_id": "plant-1",
  "mini_factory": "MF1",
  "mps_role": "demand_planner",
  "checklist_role": "initiator",
  "redflag_role": "action_owner",
  "safety_desk_role": "",
  "daily_md_role": "shift_supervisor",
  "daily_md_mf": "MF1,MF2",
  "daily_md_mfs": ["MF1", "MF2"],
  "daily_md_shift": "A",
  "daily_md_shifts": ["A"],
  "ncm_role": "ncm_coordinator",
  "ncm_mf": "MF1",
  "is_superadmin": false,
  "is_superuser": false,
  "is_staff": false
}
```

#### 1.3 Microservice Authorization Rules (Fail-Closed)
1. **Verify JWT Bearer tokens directly (`HS256`):** Standard DRF microservices use `rest_framework_simplejwt.authentication.JWTAuthentication`; custom Django JSON backends (like `dailyMDreportnew/backend/executive_mis/auth_service.py`) verify the Bearer token with `PyJWT` using `COCKPIT_JWT_SECRET` / `SECRET_KEY`, reject `"token_type": "refresh"`, sync a local user/scope projection if needed, and **fail closed (`401`)** when unauthenticated.
2. **Never create cross-DB SQL ForeignKeys** to `Backend`'s `CustomUser`. Store `user_id` integer or `username` string references locally.
3. **Server-side RBAC enforcement (`401` / `403`):** Always resolve role, factory (`MF1`/`MF2`/`MF3`/`M/C`/`ALL`), and shift (`A`/`B`/`C`/`ALL`) from server-verified identity/JWT claims — never trust role or scope fields sent in request bodies/query params.
4. **SuperAdmin & Cockpit RBAC Integration (when introducing new module roles):**
   - `Backend/accounts/models.py`: register `<module_code>` in `UserModuleRole.MODULE_CHOICES`, add any new role keys in `ROLE_CHOICES` (+ `makemigrations accounts`).
   - `Backend/accounts/views.py` (`_build_sso_claims`) & `Backend/accounts/superadmin_views.py`: emit `<module>_role` (and any `<module>_mf`/`<module>_shift` claims) and enforce validation/self-edit protections.
   - `Frontend/src/lib/rbac.ts`, `Frontend/src/shell/ModuleGuard.tsx`, `Frontend/src/modules/superadmin/`: add module access checks (`hasModuleAccess`) and SuperAdmin management controls.
   - Frontend tokens live in `sessionStorage` via `Frontend/src/lib/auth.ts` (`getAccessToken()`, `getUser()`, `logout()`) — **do not** store auth tokens in `localStorage`.

---

### Pillar 2: Strict Port Binding, 3-Layer Proxy Routing & Launcher Wiring

Suppose the user assigns `BACKEND_PORT = {{BACKEND_PORT}}`, `ROUTE_SLUG = {{ROUTE_SLUG}}`, `API_PREFIX = /api/<route_slug>` (or `/api/v1/<route_slug>`), and `ENV_VAR_PREFIX = <MOD>`.

Every layer below **MUST** route explicitly to `127.0.0.1:{{BACKEND_PORT}}` and be ordered **above** generic `/api` or `/api/v1` catch-all rules:

#### 2.1 URL Prefix & Trailing-Slash Alignment
Match your proxy rewrite rule to how your microservice `urls.py` mounts endpoints:
- **Subpath style (e.g. NCM `/api/v1/ncm/...`, Checklist `/api/v1/checklist/...`):** keep the prefix intact (`http://127.0.0.1:{{BACKEND_PORT}}/api/v1/<slug>/{R:1}`), no Vite `rewrite` needed unless stripping prefix.
- **Root `/api/...` style (e.g. Daily MD `dailyMDreportnew/backend`, MPS `/api/mps` -> `/api`):** strip `/api/<route_slug>` down to `/api`:
  - Vite: `rewrite: (p) => p.replace(/^\/api\/<route_slug>/, '/api')`
  - Express proxy: `pathRewrite: { '^/api/<route_slug>': '/api' }`
  - IIS ARR: `<match url="^api/<route_slug>(?:/(.*))?$" />` -> `url="http://127.0.0.1:{{BACKEND_PORT}}/api/{R:1}"`
  - Note whether your Django `urls.py` expects trailing slashes (DRF `DefaultRouter`) or no trailing slashes (`dailyMDreportnew`).

#### 2.2 Required Files Across the 4 Routing Layers
1. **Frontend Env Files:**
   - `Frontend/.env` & `Frontend/.env.production`: set `VITE_<MOD>_API_URL=/api/<route_slug>` (or `/api/v1/<route_slug>`).
2. **Vite Dev Proxy (`Frontend/vite.config.ts`):**
   ```ts
   '/api/<route_slug>': {
     target: process.env.VITE_<MOD>_API_TARGET || 'http://127.0.0.1:{{BACKEND_PORT}}',
     changeOrigin: true,
     secure: false,
     cookieDomainRewrite: 'localhost',
     // include rewrite only if backend mounts at /api/* instead of /api/<route_slug>/*
   },
   ```
   Must appear **before** `/api/v1` and `/api`.
3. **Express Server (`Frontend/server.ts`):**
   - Bypass `express.json` / `express.urlencoded` for `/api/<route_slug>` paths so streaming/multipart bodies aren't consumed before proxying.
   - Add `createProxyMiddleware` in `startServer()` production branch (`pathFilter: "/api/<route_slug>"`, `target: process.env.VITE_<MOD>_API_TARGET || "http://127.0.0.1:{{BACKEND_PORT}}"`, `changeOrigin: true`).
4. **IIS Production Gateway (`Frontend/public/web.config`):**
   - Add `{{BACKEND_PORT}} = <Module Name>` to the Port Map comment.
   - Insert `<rule name="ReverseProxy_<ModulePascal>API" stopProcessing="true">` **before** `ReverseProxy_DjangoAPI` (`^api/(.*)`).
   - Ensure `<httpErrors existingResponse="PassThrough" />` remains set so JSON `401`/`403` errors are not overwritten by IIS error pages.
   - Add any dedicated MinIO bucket name to both `ReverseProxy_MinIO_Buckets` and the `React_SPA_Routes` exclusion pattern.
   - Validate XML well-formedness (`python -c "import xml.etree.ElementTree as ET; ET.parse('Frontend/public/web.config')"`). Never put `--` inside XML comments.
5. **Local Full-Stack Launcher (`start_all.py`):**
   - Add a `ServiceSpec` entry to `build_backend_specs()` in [`start_all.py`](file:///c:/Users/Swaraj%20Matre/OneDrive/Desktop/structure/start_all.py) bound strictly to `0.0.0.0:{{BACKEND_PORT}} --noreload` with its readiness `health_url`.

---

### Pillar 3: Database Isolation, MinIO Storage & Clean Package Drop-In

1. **Dedicated PostgreSQL Database:** Each microservice uses its own Postgres database on `127.0.0.1:5432` (never perform cross-DB SQL joins). Support offline SQLite test fallback cleanly only for `manage.py test`.
2. **MinIO S3 Isolation (`127.0.0.1:9000`):** Store module objects in a dedicated bucket (e.g., `executive-mis`, `tpm-evidence`, `safety-media`, `mps-uploads`) or strict key prefix matching `web.config` `ReverseProxy_MinIO_Buckets`.
3. **Handling Standalone Drop-In Repos (e.g., Vite + Express/Bun templates):**
   - Delete nested `.git/` before committing so the parent monorepo doesn't create a submodule/gitlink.
   - **Ignore/do not wire** standalone Node/Bun backend shims (`server.ts`, `server/`, `bun.lock`, standalone `src/main.tsx`) into Cockpit runtime — extract UI & engine code into `Frontend/src/modules/<slug>/` and keep all backend endpoints in `<Module>/backend/` on `{{BACKEND_PORT}}`.
   - Ensure `.gitignore` excludes `.env`, `*.sqlite3*`, `*.db`, `*.db-shm`, `*.db-wal`, `node_modules/`, `dist/`, and `*.log`.

---

### Pillar 4: Unified Frontend Architecture & Design Language (`AGENTS.md` & `DESIGN_LANGUAGE.md`)

> [!IMPORTANT]
> **Legacy dark glassmorphism (`#0E1626`, `#191B40`, `backdrop-blur`, `#4C7FFF`, raw Tailwind palette classes) is DEPRECATED and BANNED.** Every module added or modified inside `Frontend/src/` must obey [`AGENTS.md`](file:///c:/Users/Swaraj%20Matre/OneDrive/Desktop/structure/AGENTS.md) and [`DESIGN_LANGUAGE.md`](file:///c:/Users/Swaraj%20Matre/OneDrive/Desktop/structure/DESIGN_LANGUAGE.md).

#### 4.1 Frontend Module Structure
Place all frontend code for a module inside `Frontend/src/modules/<slug>/`:

```text
Frontend/src/modules/<slug>/
├── api/                  # Client calls using getAccessToken() from ../../lib/auth
├── components/           # Sub-500-line visual sections built from ../../ui/
├── hooks/
├── types/
└── <ModulePascal>Module.tsx   # Lazy-loaded top-level route wrapper
```

- Modules **may import only** from `../../ui/`, `../../lib/`, and their own folder — **never** across sibling `src/modules/*`.
- Use `src/ui/` primitives (`PageHeader`, `Button`, `Field`, `Card`, `Badge`, `Table`, `Dialog`, `Tabs`, `Stat`, `Banner`, `Toast`, `EmptyState`).
- **Semantic tokens only:** `bg-canvas`, `bg-surface`, `bg-sunken`, `border-line`, `text-ink`, `text-ink-muted`, `bg-brand`, `bg-ok-tint`, `text-danger-ink`, etc. **No** hex colors, **no** `bg-emerald-600`, **no** `[#...]` classes.
- **Banned styles:** gradients, blur, glow blobs, `rounded-*` > `8px` (except circular status dots/avatars), font weight > `600`, text < `12px`, ALL CAPS / tracked labels, `font-mono` for labels (reserve `font-code` for IDs/part numbers), pulsing decoration, sparkle/bot/brain icons.
- **Copy:** Sentence case everywhere; buttons are verb phrases (`"Save changes"`).
- **Adapted Legacy Engines:** If porting an imperative DOM dashboard (like `daily-md`), keep the JSX shell in `<ModulePascal>Module.tsx` strictly compliant with `src/ui/` and semantic tokens (`PageHeader` / `Go to cockpit` / role `Badge` / `SuperAdmin` shortcut), strip standalone login overlays, scope custom CSS inside a dedicated root class (e.g. `.daily-md-root`) without leaking `@import "tailwindcss"` or global `:root`/`*` resets, and keep wrapper `.tsx` files under ~500 lines.

#### 4.2 Router, Guard, Landing & SuperAdmin Wiring
1. **Route Registration (`Frontend/src/shell/routes.tsx`):**
   - Lazy-load `<ModulePascal>Module` with `React.lazy(...)`.
   - Wrap inside `<AuthGuard>` and `<ModuleGuard module="<module_code>" label="<Display Name>">`.
   - Pass standard navigation callbacks (`currentUser`, `onBackToLanding={() => navigate('/')}`, `onLogout`, `onNavigateToSuperadmin`).
2. **Landing Page (`Frontend/src/modules/landing/LandingPage.tsx`):**
   - Register the workspace card under `'operations'` (*Plant operations*) or `'scm'` (*SCM*) with `permitted`, `countLabel`, `toolsSummary`, and launcher handler.

---

## 3. Windows Server Production Deployment (IIS + Waitress + NSSM)

Do **not** use `wfastcgi`. Run each microservice on its **explicitly assigned `{{BACKEND_PORT}}`** with **Waitress** supervised by **NSSM**:

```powershell
# Example for a module assigned port {{BACKEND_PORT}}
pip install waitress

nssm install KSPG_<Module>_Backend "C:\path\to\python.exe" "-m waitress --listen=127.0.0.1:{{BACKEND_PORT}} config.wsgi:application"
nssm set KSPG_<Module>_Backend AppDirectory "C:\inetpub\kspg_cockpit\<ModuleDir>\backend"
nssm set KSPG_<Module>_Backend Start SERVICE_AUTO_START
nssm start KSPG_<Module>_Backend
```

Ensure every Django backend configures `USE_X_FORWARDED_HOST = True`, `SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")`, and includes your IIS hostname/IP in `DJANGO_ALLOWED_HOSTS` / `ALLOWED_HOSTS`.

---

## 4. Mandatory Integration Verification Checklist

Before completing any module merge or creation, run **all** relevant checks and report exact results:

1. **Frontend (`Frontend/`):**
   - Add `<slug>` (or `modules/<slug>`) to `Frontend/src/design/migrated.txt`.
   - Run `node scripts/design-guard.mjs` (`0` violations).
   - Run `npx tsc --noEmit` (`0` errors in all touched/created files; leave unrelated pre-existing `src/modules/mps/` errors untouched).
   - Run `npm run build` (exit `0`).
2. **IIS Proxy (`Frontend/public/web.config`):**
   - Validate XML syntax cleanly and confirm the new `ReverseProxy_<Module>API` targets `http://127.0.0.1:{{BACKEND_PORT}}` before `ReverseProxy_DjangoAPI`.
3. **Module Backend (`<Module>/backend/`):**
   - Run `python manage.py check` (`0` issues) and `python manage.py migrate --noinput` against its dedicated PostgreSQL DB.
   - Run `python manage.py test` including tests verifying Cockpit SSO JWT decoding, `401` when unauthenticated, `403` for unauthorized roles/scopes, and CRUD/upload isolation on `{{BACKEND_PORT}}`.
4. **Core Cockpit Backend (`Backend/` if `accounts` updated):**
   - Run `python manage.py check`, `python manage.py migrate accounts`, and `python manage.py test accounts.tests_superadmin`.
5. **End-to-End Smoke Check:**
   - Start services via `python start_all.py` (or `python start_all.py --verify-once`), sign in once via Cockpit (`/api/v1/auth/login/`), navigate to `#/<route_slug>`, and confirm requests flow through Vite/IIS -> `127.0.0.1:{{BACKEND_PORT}}` -> PostgreSQL + MinIO with `200 OK` (and zero console/401/403 surprises).
