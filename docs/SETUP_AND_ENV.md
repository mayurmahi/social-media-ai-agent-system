# Setup & Environment Guide

This guide covers everything needed to install, configure, run, and test **amAIze Orbit** locally.

---

## 1. Prerequisites

| Requirement | Version / Notes |
| --- | --- |
| **Node.js & npm** | Node 20+ (tested on Node 24) |
| **FFmpeg & FFprobe** | Bundled automatically inside `backend/node_modules` via `ffmpeg-static` (`5.3.0`) and `ffprobe-static` (`3.1.0`) — no manual system install needed |
| **Python + `edge-tts`** *(optional)* | Needed only if a company enables **AI voiceover** (`pip install edge-tts`). If missing or offline, `FfmpegVideoService` logs a warning and renders a silent video cleanly |

---

## 2. Environment Variables

### Backend (`backend/.env`)

Copy `backend/.env.example` to `backend/.env`. **Never commit `.env` to Git.**

| Variable | Required | Default | Description |
| --- | --- | --- | --- |
| `PORT` | No | `4000` | NestJS HTTP server port |
| `FRONTEND_URL` | No | `http://localhost:3000` | Allowed CORS origin (`credentials: true`) and OAuth redirect target after Zernio callback |
| `BACKEND_PUBLIC_URL` | Yes in prod / OAuth | `http://localhost:4000` | Public base URL of this backend (used for Zernio callback URL and public media URLs; use an HTTPS tunnel/domain outside localhost) |
| `DATABASE_URL` | Yes | `"file:./dev.db"` | Prisma SQLite connection string |
| `GROQ_API_KEY` | Yes (for AI copy/replies) | — | Groq API key (`https://api.groq.com/openai/v1/chat/completions`) |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Chat completion model used by `GroqClientService` |
| `GOOGLE_DRIVE_API_KEY` | Optional | — | Lists/downloads images from `"Anyone with the link"` Google Drive folders |
| `ZERNIO_API_KEY` | Yes (for social publish & comments) | — | Zernio v1 Bearer API key (`https://zernio.com/api/v1`) |
| `ZERNIO_WEBHOOK_SECRET` | Required for webhooks | — | HMAC verification secret for `POST /api/social/webhook`. If empty, webhooks reject with `401` (fail-closed) |
| `MONTHLY_POST_LIMIT` | No | `100` | Safety cap enforced before publishing |
| `STORAGE_DIR` | No | `./storage` | Local directory for uploaded company assets and rendered `.mp4` videos |
| `AUTOPILOT_ENABLED` | No | `false` | Set `true` to enable scheduled planning, rule-based auto-approve, comment sync, and metric polling |
| `AUTOPILOT_INTERVAL_MIN` | No | `10` | Interval in minutes between `AutopilotService` ticks |
| `ADMIN_USERNAME` | No | `admin@amaize.in` | Admin login username/email checked by `POST /api/auth/login` |
| `ADMIN_PASSWORD` | Recommended | *(empty)* | When set, `AuthGuard` enforces `orbit_session` cookie on all non-public `/api/*` routes. When empty, auth guard is bypassed |
| `AUTH_SECRET` | Recommended if auth on | falls back to `ADMIN_PASSWORD` | HMAC signing key for the `orbit_session` HTTP-only cookie |

Additional optional runtime env vars read in backend code:
- `ZERNIO_BASE_URL` (defaults to `https://zernio.com/api/v1`)
- `PYTHON_BIN` (defaults to `python` on Windows, `python3` on POSIX for `edge-tts`)
- `DISABLE_PIPELINE_POLLER=true` / `DISABLE_ENGAGE_POLLER=true` (used in tests or when running without background loops)

### Frontend (`frontend/.env.local`)

Copy `frontend/.env.example` to `frontend/.env.local` if the backend runs on another host/port:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL for backend API & `/api/storage/*` media URLs |

---

## 3. Database & First-Time Setup

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
```

This creates `backend/prisma/dev.db` (SQLite) and applies all schema migrations.

---

## 4. Running Locally

Start both services in separate terminals:

```bash
# Terminal 1 — Backend (watch mode on port 4000)
cd backend
npm run start:dev
```

Verify backend health:
```bash
curl http://localhost:4000/api/health
# Expected: {"ok":true,"db":"connected","service":"amaize-orbit-backend","timestamp":"..."}
```

```bash
# Terminal 2 — Frontend (Next.js dev server on port 3000)
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.
- If `ADMIN_PASSWORD` is set in `backend/.env`, sign in at `http://localhost:3000/login` using `ADMIN_USERNAME` and `ADMIN_PASSWORD`.

---

## 5. Verification, Build & Test Commands

### Backend (`backend/`)

```bash
npm run type-check   # tsc --noEmit
npm run build        # nest build -> backend/dist/
npm test             # vitest run (tests in backend/test/*.spec.ts)
```

Production start:
```bash
npm run build
npm run start:prod   # node dist/main
```

### Frontend (`frontend/`)

```bash
npm run type-check   # tsc --noEmit
npm run lint         # eslint
npm run build        # next build
npm run start        # next start
```
