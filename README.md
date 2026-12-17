# amAIze Orbit — Multi-Company AI Social Media Agent Platform

**amAIze Orbit** is a multi-company AI social media automation platform built with **Next.js 16**, **NestJS 12**, **Prisma (SQLite)**, **Groq**, **FFmpeg**, and **Zernio**.

An operator sets up a company once (website autofill, brand voice, product details, logo & photos, schedule, and social accounts). From there, a 6-agent pipeline plans topics, writes platform-specific scripts & captions, renders 9:16 vertical videos, runs automated QA checks, waits for human approval (or auto-approves under Autopilot rules), publishes via Zernio, and auto-syncs & replies to viewer comments.

---

## Repository Structure

```text
amaize-social-agents/
├── frontend/                   # Next.js 16 (App Router, React 19, TypeScript)
│   ├── app/
│   │   ├── page.tsx            # Orbit live agent orchestrator dashboard
│   │   ├── login/page.tsx      # Admin sign-in (cookie-based via /api/auth/login)
│   │   ├── setup/page.tsx      # Company onboarding, brand kit, assets & social connect
│   │   ├── posts/[id]/page.tsx # Post Studio (video preview, captions, approve/reject/schedule)
│   │   ├── calendar/page.tsx   # IST content calendar & day-level scheduling
│   │   ├── analytics/page.tsx  # DB post/account metrics + labeled sample reach charts
│   │   └── engage/page.tsx     # Comment inbox, auto-reply & manual sync/delete
│   ├── components/             # AppHeader, OrbitDashboard, OrbitIcons, orbitData
│   └── lib/                    # Typed API client (api.ts) & schedule helpers
├── backend/                    # NestJS 12 + Prisma + Vitest
│   ├── prisma/schema.prisma    # SQLite schema (7 models, 4 enums)
│   ├── storage/                # Local uploaded assets & rendered MP4 reels
│   ├── src/
│   │   ├── agents/             # BrandIntake, Strategist, Copywriter, VideoProducer, QA, Publisher, Engage
│   │   ├── autopilot/          # Scheduled planning, auto-approve, comment sync & metrics
│   │   ├── common/             # AuthGuard, AuthController, Zod parser, exception filter
│   │   ├── companies/          # Multi-company CRUD, URL autofill, uploads, Drive import
│   │   ├── database/           # PrismaService
│   │   ├── engage/             # Comment sync (10-min timer + manual), auto-reply & delete
│   │   ├── media/              # StorageService, DriveService, FfmpegVideoService, edge-tts helper
│   │   ├── orchestrator/       # PipelineRunnerService (atomic locks) & PostsController
│   │   └── publishing/         # SocialPublisher interface & ZernioPublisherService
│   └── test/                   # Vitest unit/integration suites
└── docs/                       # Detailed handover documentation for new developers
```

---

## Documentation Index

| Document | Audience | Contents |
| --- | --- | --- |
| [Setup & Environment Guide](docs/SETUP_AND_ENV.md) | Developers | Prerequisites, `.env` variables, Prisma setup, running locally, running tests |
| [Architecture & Agents](docs/ARCHITECTURE_AND_AGENTS.md) | Developers | Data model, state machine, 6-agent pipeline + Engage, FFmpeg/Pollinations/TTS, Autopilot |
| [API & Integrations](docs/API_AND_INTEGRATIONS.md) | Developers | Full REST API reference, AuthGuard, Zernio v1, Groq JSON mode, Google Drive |
| [Operator & Demo Guide](docs/OPERATOR_GUIDE.md) | Non-tech / PM / QA | Step-by-step usage: onboarding a company, generating & publishing reels, Engage inbox |
| [Handover Notes & Next Steps](docs/HANDOVER_NOTES.md) | Engineering Lead / New Joiner | What works today, known limitations, security/deployment notes, priority roadmap |

---

## 5-Minute Quick Start

```bash
# 1. Backend
cd backend
npm install
cp .env.example .env            # fill GROQ_API_KEY, ZERNIO_API_KEY, ADMIN_PASSWORD
npx prisma generate
npx prisma migrate dev
npm run start:dev               # http://localhost:4000/api/health

# 2. Frontend (in a second terminal)
cd frontend
npm install
npm run dev                     # http://localhost:3000
```

See [Setup & Environment Guide](docs/SETUP_AND_ENV.md) for full details, optional `edge-tts` voiceover setup, and test commands.
