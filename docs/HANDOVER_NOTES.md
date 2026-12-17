# Handover Notes, Limitations & Next Steps

This document summarizes the exact state of **amAIze Orbit** at internship handover so the next developer knows what works, what is constrained by free-tier tooling, and what to prioritize next.

---

## 1. What Works End-to-End Today

- **Multi-company isolation:** Multiple companies can be created and managed independently in SQLite (`Company`, `BrandProfile`, `CompanyAsset`, `SocialAccount`, `Post`, `CommentReply`), each with its own Zernio profile (`zernioProfileId`).
- **6-Agent Pipeline:** `BrandIntake` → `Strategist` → `Copywriter` (Groq JSON mode + retry) → `VideoProducer` (FFmpeg 1080x1920 MP4 + `edge-tts` voiceover) → `QA` → `Publisher` (Zernio presigned media upload + publish) with full `AgentLog` audit trail.
- **Idempotent publishing:** Atomic DB update + unique `dispatchLockId` prevents duplicate publishing.
- **Targeted rejection routing:** Rejecting to `copywriter` or `video_producer` skips earlier stages instead of restarting from scratch.
- **YouTube Shorts publishing & Comment Auto-Reply:** Tested live with Zernio; auto-syncs every 10 minutes + supports manual **Fetch new comments** and **Delete** in `/engage`.
- **Sticky global header & responsive SaaS UI:** Login, Setup, Orbit, Calendar, Post Studio, Analytics, and Engage all share a unified header (`AppHeader`).

---

## 2. Known Limitations & Honest Caveats

1. **Video Generation Uses FFmpeg Slideshows (Not AI Video Models):**
   - Paid AI video APIs (`fal.ai`, Runway, Kling, Veo) do not provide perpetual free API tiers.
   - `VideoProducerAgent` renders 9:16 MP4 reels using FFmpeg (`blurred backdrop + centered Ken Burns image + dark caption card + optional logo watermark + edge-tts voiceover`).
   - Quality depends heavily on uploading **clean product/project images** per company (avoid banners with baked-in text). When 0 images exist, it falls back to Pollinations.ai images.
2. **Analytics Page Uses Sample Charts + Live DB Counts (`frontend/app/analytics/page.tsx`):**
   - `Posts published (DB)` and `Connected accounts` come from real DB data; reach/format/weekly charts are clearly labeled **Sample metrics** because Zernio's free tier / current setup does not pull full cross-platform reach history.
3. **Database & Storage Are Local (Single-Instance):**
   - Prisma currently targets SQLite (`backend/prisma/dev.db`) and files are written to `backend/storage/`.
   - Both are abstracted cleanly (`PrismaService`, `StorageService`) for future migration to PostgreSQL and S3/R2.
4. **OAuth Callback & Webhooks on `localhost`:**
   - Zernio OAuth callback works locally when `BACKEND_PUBLIC_URL=http://localhost:4000`, whereas webhooks (`/api/social/webhook`) require a public HTTPS URL (e.g., ngrok/domain) and a configured `ZERNIO_WEBHOOK_SECRET`.
5. **Quota Limit:**
   - `MONTHLY_POST_LIMIT=100` (and Zernio workspace plan limits) caps total monthly posts across the workspace; verify Zernio account quota before onboarding high-volume clients.

---

## 3. Recommended Next Steps for Incoming Developer

1. **Production Database & Storage:** Switch `prisma/schema.prisma` `datasource` from `sqlite` to `postgresql` and implement an S3/R2 adapter behind `StorageService`.
2. **AI Video Upgrade (When Budget Approved):** Add a `VideoGenerator` adapter inside `VideoProducerAgent` (e.g., fal.ai LTX/Wan or Kling API) using `CompanyAsset` photos as image-to-video keyframes when an API key is configured, keeping FFmpeg as fallback.
3. **Real Analytics Sync:** Wire Zernio post metrics into `Post.script.metrics` via `AutopilotService.metrics()` and replace the sample charts in `frontend/app/analytics/page.tsx`.
4. **Role/Tenant Auth Enhancement:** `AuthGuard` currently uses a single admin login (`ADMIN_USERNAME` / `ADMIN_PASSWORD`). Add per-company user accounts (`User` model) if clients will log in directly.
5. **Automated E2E CI Check:** Run `cd backend && npm test` and `cd frontend && npm run type-check && npm run lint && npm run build` in CI before deploys.
