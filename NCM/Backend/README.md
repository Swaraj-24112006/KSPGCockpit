# KSPG Cockpit — NCM (Non-Conformity Material) Backend

Django 5 + Django REST Framework backend for the NCM module (`ncm`), mounted under `/api/v1/ncm/` and served exclusively on port **`NCM_PORT=8007`**.

## Architecture Rules

- **Stateless Cockpit JWT Auth (HS256):** No local login/registration or `User` ForeignKeys. Tokens issued by the Cockpit are verified using `rest_framework_simplejwt` and the shared `SECRET_KEY`.
- **Single Port (`NCM_PORT=8007`):** Local dev, Waitress, NSSM, IIS rewrite, and OpenAPI docs all read `NCM_PORT=8007`.
- **Database:** PostgreSQL (`ncm_db`).
- **Object Storage:** MinIO via `django-storages` (`S3Storage`), bucket `kspg-media`, object keys prefixed with `ncm/`.
- **Service Layer:** Business rules live in `apps/<app>/services.py` using `transaction.atomic()` and `select_for_update()`.

## Running Locally on Port 8007

1. **Install dependencies:**

   ```powershell
   cd Backend
   python -m venv .venv
   .venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   ```

2. **Configure environment variables:**

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `DEBUG=True` for local dev and ensure `SECRET_KEY` matches the KSPG Cockpit signing key and `NCM_PORT=8007`.

3. **Start PostgreSQL and MinIO (creates bucket `kspg-media` automatically):**

   ```powershell
   docker compose -f docker-compose.dev.yml up -d
   ```

4. **Apply migrations and seed default masterdata:**

   ```powershell
   python manage.py migrate
   python manage.py seed_masterdata
   ```

5. **Check port 8007 and run the development server:**

   ```powershell
   .\deploy\check_port.ps1
   python manage.py runserver 127.0.0.1:8007
   ```

6. **Verify health check and OpenAPI docs:**

   ```powershell
   Invoke-RestMethod http://127.0.0.1:8007/api/v1/ncm/health/
   ```

   OpenAPI Schema: `http://127.0.0.1:8007/api/v1/ncm/schema/`  
   Swagger UI: `http://127.0.0.1:8007/api/v1/ncm/docs/`

## Production (Waitress via NSSM behind IIS)

1. Install services with `.\deploy\nssm_install.ps1` (registers `KSPG_NCM_Backend` bound to `127.0.0.1:8007` and `KSPG_NCM_SLA_Monitor`).
2. Add the IIS rewrite rule from [deploy/web.config.snippet.xml](deploy/web.config.snippet.xml) **before** the generic `^api/v1/(.*)` SFC rule.
3. Configure PostgreSQL backups via [deploy/pg_backup.ps1](deploy/pg_backup.ps1) and verify using [deploy/pg_restore_checklist.md](deploy/pg_restore_checklist.md).

## Running Tests

```powershell
pytest
```
