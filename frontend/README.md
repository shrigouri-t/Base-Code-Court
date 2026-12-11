# CodeCourt frontend

CodeCourt is a responsive GitHub contribution analysis dashboard built with React
and Vite. Its palette pairs a deep slate/indigo workspace (`#121c2c`) with mint
accents (`#72dfb7`), soft neutrals, and restrained gold highlights.

## Run locally

Start the backend first (see the repository's main README), then from this
directory:

```powershell
npm install
Copy-Item .env.example .env
npm run dev
```

By default, the UI calls `http://localhost:8000`. Keep the frontend and backend
on the same host (`localhost` or `127.0.0.1`) so the session cookie is sent
during sign-in. Set `VITE_API_BASE_URL` in `.env` if the backend is hosted
elsewhere. The backend must allow the frontend's origin through CORS.

## What it does

- Accepts a public GitHub URL or `owner/repository` and starts `POST /analyze`.
- Polls `GET /analyses/{analysis_id}` until analysis succeeds or fails.
- Shows the contributor ranking, score, commit and survival data, weekly
  contribution timeline, directory ownership, and anomaly notes.
- Downloads the completed report from `GET /reports/{analysis_id}/pdf`.
- Provides an Overview page at `/`, Analyze at `/analyze`, and History at
  `/history`; history links back to recent analyses from `GET /analyses`.
- Explains the six scoring signals with interactive visual examples.
- Provides a Data Collection Explorer at `/data-explorer`, documenting the
  GitHub API sources, local Git analysis, processing stages, and collection limits.
- Provides an ML Scoring Engine Explorer at `/ml-engine`, explaining the ordered
  model inputs, prediction and fallback paths, anomaly flags, and model limitations.
- Opens a contributor-specific breakdown from the analysis results.
- Preserves legacy report links at `/?analysis=<analysis_id>` by redirecting
  them to the Analyze page.

Accounts use backend-stored email/password credentials, PBKDF2 password hashes,
and HTTP-only session cookies. The backend database must be writable. Set a
persistent random `AUTH_SECRET` for deployments and use
`AUTH_COOKIE_SECURE=true` behind HTTPS. Email verification and password-reset
email are not configured. Repository analysis and report requests continue to
use the CodeCourt backend API.

## Checks

```powershell
npm run lint
npm run build
```
