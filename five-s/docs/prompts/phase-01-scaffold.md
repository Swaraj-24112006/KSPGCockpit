# Phase 1: scaffold

## Backend (PowerShell, from `five-s/`)
```powershell
git init
mkdir Backend
cd Backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install django djangorestframework djangorestframework-simplejwt "psycopg[binary]" minio pillow python-dotenv
django-admin startproject config .
python manage.py startapp five_s
python manage.py startapp devauth
pip freeze > requirements.txt
cd ..
```
Use versions matching Cockpit's Core backend if the owner provides them.

- In `five_s`, create packages `models/`, `serializers/`, `views/`, `services/`, `tests/`, `management/commands/`,
  plus `urls.py` and `permissions.py`. Remove the single-file `models.py`, `views.py` and `tests.py`.
- Configure PostgreSQL and MinIO from `.env`, with `.env.example`. SQLite is allowed only for tests.
- Add `GET /api/v1/five-s/health/`.

## Frontend
Copy the prototype into `Frontend/` without `.git`. Set it to React 19, TypeScript, Vite 6 and Tailwind CSS 4.
Remove unused server and Gemini packages. Do not change behaviour yet.
Add the `/api/v1` proxy to `http://127.0.0.1:8000`, so CORS is not needed.

## Also
Add `.gitignore` covering `.env`, `.venv`, `node_modules/`, `dist/`, `*.log` and SQLite files.

Done when: `check` passes, the health test passes and `npm run build` succeeds.
