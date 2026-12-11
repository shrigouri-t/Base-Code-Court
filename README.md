# CodeCourt

CodeCourt analyzes public GitHub repositories and scores contributor contributions with
transparent work, survival, ownership, review, issue, and consistency signals.

The backend provides repository ingestion, Git analysis, GitHub activity collection,
scoring, persistence, background jobs, REST endpoints, and PDF/JSON report export.
The frontend can be developed separately against the API.

## Backend setup

```powershell
cd backend
py -3.11 -m venv .venv
.\\.venv\\Scripts\\Activate.ps1
pip install -r requirements.txt
Copy-Item ..\.env.example .env
$secret = py -c "import secrets; print(secrets.token_urlsafe(48))"
(Get-Content .env) -replace '^AUTH_SECRET=.*$', "AUTH_SECRET=$secret" | Set-Content .env
uvicorn app.main:app --reload
```

The API requires the `AUTH_SECRET` signing key and will stop at startup if it is
missing or shorter than 32 characters. Keep `.env` private. For production,
serve over HTTPS and set `AUTH_COOKIE_SECURE=true`.

Open http://localhost:8000/docs.

## Frontend setup

With the backend running, open a second terminal:

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Open the Vite URL (usually http://localhost:5173). The frontend defaults to the
backend at http://localhost:8000; keep the frontend and backend on the same host
(`localhost` or `127.0.0.1`) so the session cookie is sent during sign-in. Set
`VITE_API_BASE_URL` in `frontend/.env` to change it. The CodeCourt dashboard starts an analysis for a public GitHub
repository, tracks its progress, displays contributor rankings and analysis
details, and downloads the PDF report. See [frontend/README.md](./frontend/README.md)
for the UI workflow and validation commands. The landing, login, and signup
screens use server-backed email/password accounts. Passwords are stored as
PBKDF2 hashes; successful sign-in uses an HttpOnly session cookie. Analysis
history and results are scoped to the signed-in account. Downloaded report
history and workspace preferences remain stored in the current browser.

## Validation

```powershell
cd backend
python -m pytest -q
```
