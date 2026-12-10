# amAIze Orbit — Multi-Company AI Social Media Agent System

**amAIze Orbit** is a multi-company AI social media automation platform. An operator onboards any company once (brand voice, assets / Google Drive folder, schedule, connected social channels), triggers post generation, reviews the rendered 9:16 video + platform captions, and approves publishing through **Zernio**.

---

## Architecture

```text
amaize-social-agents/
├── frontend/   # Next.js 16 (App Router) — Orbit Dashboard, Setup Modal, Review & Approval Modal
└── backend/    # NestJS 12 + Prisma (SQLite) + Groq AI + FFmpeg + Zernio v1
    ├── prisma/schema.prisma
    └── src/
        ├── agents/         # 6 Zod-validated agent services + GroqClientService
        ├── companies/      # Multi-company CRUD, local uploads, Google Drive import
        ├── media/          # StorageService (Local / S3-ready), DriveService, FfmpegVideoService
        ├── orchestrator/   # PipelineRunnerService (DB poller + atomic locks) & PostsController
        ├── publishing/     # SocialPublisher interface, ZernioPublisher, OAuth & webhook routes
        └── common/         # Zod validation helper & global exception filter
```

---

## Prerequisites

- **Node.js** 20+ and **npm**
- **FFmpeg / FFprobe**: bundled automatically in `backend/` via `ffmpeg-static` and `ffprobe-static` (no manual system install required).

---

## Environment Variables

Copy `backend/.env.example` to `backend/.env` and fill in your credentials (never commit `.env`):

| Variable | Required | Default | Purpose |
| --- | --- | --- | --- |
| `PORT` | No | `4000` | NestJS backend port |
| `FRONTEND_URL` | No | `http://localhost:3000` | Allowed CORS origin & Zernio OAuth redirect target |
| `DATABASE_URL` | Yes | `file:./dev.db` | Prisma SQLite connection string |
| `GROQ_API_KEY` | Yes (for AI copy) | — | Groq API key for Strategist & Copywriter agents |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Chat completion model supporting JSON mode |
| `GOOGLE_DRIVE_API_KEY` | Optional | — | Lists/downloads images from `"Anyone with the link"` Drive folders |
| `ZERNIO_API_KEY` | Yes (for social publish) | — | Zernio `/api/v1` Bearer key (`https://zernio.com/api/v1`) |
| `ZERNIO_WEBHOOK_SECRET` | Optional | — | Secret used to verify `X-Zernio-Signature` / Standard Webhooks HMAC |
| `MONTHLY_POST_LIMIT` | No | `100` | Monthly published post safety cap (also respects Zernio limits) |
| `STORAGE_DIR` | No | `./storage` | Local directory for uploaded assets and rendered MP4 videos |

Optional `frontend/.env.local`:

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `http://localhost:4000` | Base URL for the NestJS backend |

---

## Setup & Running Locally

### 1. Backend

```bash
cd backend
npm install
npx prisma generate
npx prisma migrate dev
npm run start:dev
```

Health check: `GET http://localhost:4000/api/health`

### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000` in Chrome/Edge.

---

## Running Tests & Checks

```bash
# Backend type-check, Nest build, and Vitest integration suite (Prisma, Companies, Pipeline, FFmpeg, Zernio)
cd backend
npm run type-check
npm run build
npm test

# Frontend type-check, ESLint, and Next.js production build
cd frontend
npm run type-check
npm run lint
npm run build
```

---

## How the 6-Agent Pipeline Works

1. **Company Onboarding (`POST /api/companies`, `/assets`, `/drive-import`, `/api/social/connect`)**
   - Save company details, brand voice/tones, CTA, guardrails, logo, and images (direct upload or public Google Drive folder).
   - Connect YouTube / Instagram / LinkedIn via Zernio OAuth (`/api/social/connect` → `/api/social/callback`).
2. **Trigger Generation (`POST /api/posts/generate`)**
   - Immediately creates a `Post` (`status: planned`) in SQLite and enqueues background execution so HTTP requests never block.
3. **Background State Machine (`PipelineRunnerService`)**
   - **BrandIntake** (`planned`): builds a validated `BrandBrief` from company profile + assets.
   - **Strategist** (`planned`): inspects up to 10 recent posts to avoid repeating topics, picks angle & hook.
   - **Copywriter** (`planned` → `written`): calls Groq JSON mode (`temperature: 0.25`, retries once on invalid JSON) for slide scripts, voiceover text, hashtags, CTA, and per-platform captions (YouTube, Instagram, LinkedIn).
   - **VideoProducer** (`written` → `rendering`): runs FFmpeg (`libx264`, `-preset veryfast`, `1080x1920`, `aac`) with Ken Burns pan/zoom, wrapped text overlays, optional watermark logo, and single/zero-image graceful fallbacks.
   - **QA** (`rendering` → `pending_approval`): checks caption bounds, hashtag count, script structure, guardrails, and MP4 readiness.
4. **Human Approval & Selective Revision (`PUT /api/posts/:id/captions`, `POST /api/posts/:id/approve`, `POST /api/posts/:id/reject`)**
   - Edit captions per platform directly.
   - **Reject routing**:
     - `target: "copywriter"` re-runs only **Copywriter → VideoProducer → QA** (skips BrandIntake & Strategist).
     - `target: "video_producer"` re-runs only **VideoProducer → QA** (skips Copywriter & planning).
5. **Idempotent Publishing (`approved` → `publishing` → `published`)**
   - `PipelineRunnerService` acquires an atomic SQLite lock (`updateMany` where `status = approved`) and assigns a unique `dispatchLockId`.
   - Even concurrent approve clicks or poller restarts cannot publish the same post twice.
   - `ZernioPublisher` checks monthly quota, uploads the MP4 via `POST /v1/media/presign`, calls `POST /v1/posts` with exponential backoff on `429`/`5xx`, and records live `publishedUrls`.

---

## Adding Admin Login Later (Auth Guard Guide)

Admin authentication routes are intentionally unguarded during pipeline setup. When ready to enforce login:

1. **Add env vars in `backend/.env`**:
   - `ADMIN_USERNAME`, `ADMIN_PASSWORD_HASH`, and `JWT_SECRET`.
2. **Create `AuthModule` in `backend/src/auth/`**:
   - `POST /api/auth/login` validates credentials and issues an HTTP-only signed session cookie or Bearer JWT.
   - Implement an `AdminAuthGuard` implementing `CanActivate` and register it globally via `APP_GUARD` in `AppModule`.
3. **Mark public integration routes with a `@Public()` decorator**:
   - Keep `GET /api/health`, `GET /api/social/callback`, `POST /api/social/webhook` (protected by `ZERNIO_WEBHOOK_SECRET` HMAC), and `GET /api/storage/:companyId/:filename` accessible without an admin cookie.
4. **Enforce session on frontend `/login`**:
   - Update `frontend/app/login/page.tsx` to call `POST /api/auth/login` with `credentials: "include"`, and redirect unauthenticated visits to `/login` in Next.js proxy/middleware or client session check.
