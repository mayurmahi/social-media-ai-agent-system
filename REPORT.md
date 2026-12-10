# amAIze Orbit — Technical Audit Report

**Audit Date:** 2026-12-10
**Audited Repository:** `C:\Users\welcome\Desktop\frontend\amaize-social-agents` (separate from sibling folder `C:\Users\welcome\Desktop\frontend\qnexus-frontend`)
**Scope:** Read-only code, database, git, build, test, and live server/API audit. No source code modified.

---

## 1. SUMMARY

1. `amAIze Orbit` is a split NestJS 12 + Prisma/SQLite backend and Next.js 16 frontend intended as a multi-company AI social media automation platform using Groq, FFmpeg, and Zernio (`zernio.com/api/v1`).
2. **Does a full end-to-end run work today?** **PARTIAL / NO for full multi-company Blaze-style automation; YES-WITH-CAVEATS for a single manual YouTube Shorts run.** Proof in `backend/prisma/dev.db`: Company `amAIze` (`cmxh2f8r00000w68sbrbnb52y`) generated Post `cmxh2rd930001w63ceamjpi8s`, rendered a silent `1080x1920` H.264/AAC MP4 (`/api/storage/.../1796878002212-reel-cmxh2rd930001w63ceamjpi8s.mp4`), passed approval, published via Zernio to YouTube (`https://www.youtube.com/watch?v=LNubc0wA-Ic`), and replied once to a comment (`cmxh4adw70001w6t8t18yw3yj`).
3. **Why full Blaze-style end-to-end is NOT ready:** There is **zero backend authentication** (all API routes are public; `/login` is client-side `localStorage` only), **zero TTS voiceover or Whisper subtitles** (rendered MP4 uses silent `anullsrc` audio despite UI claiming `"AI Voice + Captions"`), and **Google Drive import fails (`400`)** because `GOOGLE_DRIVE_API_KEY` is unset.
4. Uploaded video clips (`AssetType.video`) are saved to disk by `/companies/:id/assets` and **completely ignored** by `BrandIntakeAgent` and `FfmpegVideoService`.
5. Multiple onboarding options (`postingFrequency`, `format` `1:1`/`16:9`, `videoGate` `"Auto-post (Trusted)"`, `replyGate` `"Monitor only"`, target `channels`, website URL scan) are stored or displayed in UI with **no backend automation implementing them**.
6. Only **YouTube** publishing & comment reply on one company (`amAIze`) has real execution records in SQLite; **Instagram, LinkedIn, and Facebook** OAuth/publishing/comments are **unverified (`WORKS-UNTESTED`)**, and `setup/page.tsx` lacks a Facebook OAuth button.
7. `ZERNIO_WEBHOOK_SECRET` is unset in `backend/.env`, causing `verifyWebhookSignature()` to **fail open (`return true`)**, verified via `POST /api/social/webhook` returning `200 OK` without a signature.
8. There is **no Redis/BullMQ queue** (uses `setImmediate` + 2s SQLite polling, which permanently stalls if a process crashes mid-step leaving `AgentLog.status = started`), **no scheduled cron**, and **no analytics/learning loop**.
9. The repository working tree is **dirty/uncommitted**: old root-level Next.js files are tracked as deleted (`D`) while the split `backend/` and `frontend/` directories are completely untracked (`??`) in git.
10. Frontend contains **6 unreferenced dead components** and an unused `1,621`-line HTML prototype (`frontend/public/agent-layer.html`), plus leftover `"Make.com"` text in `frontend/components/orbitData.ts`.

---

## 2. TECH STACK AND HOW TO RUN

| Layer | Technology / Version (from `package.json`) | Notes / Reality |
| --- | --- | --- |
| Backend framework | `@nestjs/common`, `@nestjs/core`, `@nestjs/platform-express` `^12.0.1`, `@nestjs/config` `^12.0.1`, TypeScript `^5.9.3` | Global prefix `/api` (`backend/src/main.ts:10`), `rawBody: true`, CORS origin `FRONTEND_URL \|\| http://localhost:3000`. |
| Validation | `zod` `^3.25.0` | `parseWithZod()` helper (`backend/src/common/zod-validation.ts:4-16`). |
| Database & ORM | SQLite (`file:./dev.db`), `prisma` / `@prisma/client` `^6.19.0` | WAL/locking defaults only; 2 migrations applied in `backend/prisma/migrations/`. |
| Queue / Background | None (Node `setImmediate` + `setInterval` 2000ms SQLite poll) | `PipelineRunnerService` (`backend/src/orchestrator/pipeline-runner.service.ts:41-106`). No Redis/BullMQ. |
| AI / LLM | Groq HTTP API (`https://api.groq.com/openai/v1/chat/completions`), model `openai/gpt-oss-20b` via `axios` `^1.13.2` | No Groq SDK; direct Axios calls with `reasoning_effort: 'low'` (`backend/src/agents/groq-client.service.ts:78`). |
| Video / Media | `ffmpeg-static` `^5.3.0`, `ffprobe-static` `^3.1.0` | CommonJS `require()` (`backend/src/media/ffmpeg-video.service.ts:10-12`). Silent `anullsrc` audio only. |
| Social Publishing | Zernio REST API (`https://zernio.com/api/v1`) via `axios` | No official SDK; wrapped behind `SocialPublisher` abstract class (`ZernioPublisher`). |
| Storage | Local filesystem (`LocalStorageService` extending abstract `StorageService`) | `backend/storage/<companyId>/` (`backend/src/media/storage.service.ts:30-94`). No S3 implementation exists yet. |
| Frontend | `next` `16.2.9` (App Router + Turbopack), `react` / `react-dom` `19.2.4`, `tailwindcss` `^4` | Installed `framer-motion` `^12.42.2`, `lucide-react` `^1.22.0`, `next-themes` `^0.4.6`, `react-icons` `^5.6.0` (custom CSS in `globals.css` drives main UI). |
| Backend Tests | `vitest` `^4.1.2` (`npm test` runs `vitest run`) | 6 test files, 10 tests pass (`10/10` on 2026-12-10), using Axios mocks for Groq/Zernio/Drive. |

### Exact Run Commands (Verified Working 2026-12-10)
- **Backend build + migrate + start:**
  ```powershell
  cd C:\Users\welcome\Desktop\frontend\amaize-social-agents\backend
  npx prisma generate
  npx prisma migrate status
  npm run build          # nest build -> exit 0
  node dist/main         # or npm run start:dev (listens on http://localhost:4000/api)
  npm test               # vitest run -> 6 files, 10 tests passed
  ```
- **Frontend build + start:**
  ```powershell
  cd C:\Users\welcome\Desktop\frontend\amaize-social-agents\frontend
  npm run type-check     # tsc --noEmit -> exit 0
  npm run lint           # eslint -> exit 0
  npm run build          # next build -> exit 0
  npm run start          # or npm run dev (listens on http://localhost:3000)
  ```
- **Note on local curl testing:** If `HTTP_PROXY`/`HTTPS_PROXY` is set in the shell, `curl.exe http://localhost:4000/...` returns `403 Port 4000 not allowed for HTTP` unless invoked with `curl.exe --noproxy "*"`.

### Environment Variable Status (Names Only — No Secret Values)
**`backend/.env` vs `backend/.env.example`:**
- `PORT`: `SET`
- `FRONTEND_URL`: `SET`
- `DATABASE_URL`: `SET`
- `GROQ_API_KEY`: `SET`
- `GROQ_MODEL`: `SET` (`openai/gpt-oss-20b` confirmed available via live `GET /openai/v1/models`)
- `GOOGLE_DRIVE_API_KEY`: `EMPTY_OR_PLACEHOLDER` (Drive import blocked)
- `ZERNIO_API_KEY`: `SET`
- `ZERNIO_WEBHOOK_SECRET`: `EMPTY_OR_PLACEHOLDER` (webhook verification disabled / fails open)
- `MONTHLY_POST_LIMIT`: `SET`
- `STORAGE_DIR`: `SET`
- `BACKEND_PUBLIC_URL` (referenced in `backend/src/publishing/zernio-publisher.service.ts:179`): `MISSING` from `.env` and `.env.example` (falls back to `http://localhost:4000`)
- `DISABLE_PIPELINE_POLLER` (referenced in `backend/src/orchestrator/pipeline-runner.service.ts:44`): `MISSING` (optional)

**`frontend/.env.local` vs `frontend/.env.example`:**
- `frontend/.env.local`: **MISSING** (file does not exist; `frontend/lib/api.ts:7` falls back to `http://localhost:4000`)
- `NEXT_PUBLIC_API_URL` (in `frontend/.env.example`): `SET`

---

## 3. DATABASE

**Schema file:** `backend/prisma/schema.prisma` (SQLite datasource)
**Migrations (`npx prisma migrate status` run 2026-12-10):**
- `20261209112429_init`
- `20261210052342_add_comment_replies`
- Output: `Database schema is up to date!` (2/2 migrations applied).

**Live Row Counts in `backend/prisma/dev.db` (2026-12-10):**
`Company: 1`, `CompanyAsset: 1`, `BrandProfile: 1`, `SocialAccount: 1`, `Post: 3` (`1 published`, `2 failed`), `AgentLog: 15`, `CommentReply: 1` (`replied`).

### Enums (`backend/prisma/schema.prisma:10-41`)
- `AssetType`: `logo | image | video | drive_link`
- `PostStatus`: `planned | written | rendering | pending_approval | approved | publishing | published | failed | rejected`
- `AgentLogStatus`: `started | completed | failed | skipped`
- `CommentReplyStatus`: `pending_approval | replied | ignored | failed`

### Models & Relations
| Model | Fields | Relations / Indexes | Direct `companyId`? |
| --- | --- | --- | --- |
| `Company` (`L43-57`) | `id` (cuid PK), `name`, `website?`, `industry?`, `zernioProfileId?`, `createdAt`, `updatedAt` | `1:N` `assets`, `1:1` `brandProfile`, `1:N` `socialAccounts`, `1:N` `posts`, `1:N` `commentReplies` | Root entity |
| `CompanyAsset` (`L59-71`) | `id`, `companyId`, `type` (`AssetType`), `urlOrPath`, `filename?`, `mimeType?`, `createdAt` | `N:1 Company` (`onDelete: Cascade`); `@@index([companyId])` | Yes |
| `BrandProfile` (`L73-95`) | `id`, `companyId` (`@unique`), `tone` (`Json`), `language` (`"English"`), `colors` (`Json`), `usp?`, `audience?`, `products?`, `postingFrequency` (`"3x / week"`), `preferredTime` (`"18:00"`), `format` (`"9:16 Reels / Shorts"`), `cta?`, `watermark` (`true`), `videoGate` (`"Ask my OK first"`), `replyGate` (`"AI drafts, I approve"`), `voiceover` (`"AI Voice + Captions"`), `guard?`, `createdAt`, `updatedAt` | `1:1 Company` (`onDelete: Cascade`) | Yes |
| `SocialAccount` (`L97-113`) | `id`, `companyId`, `platform`, `provider` (`"zernio"`), `externalProfileId?`, `externalAccountId`, `accountName?`, `status` (`"connected"`), `createdAt`, `updatedAt` | `N:1 Company` (`onDelete: Cascade`); `@@unique([companyId, platform, externalAccountId])`; `@@index([companyId])` | Yes |
| `Post` (`L115-137`) | `id`, `companyId`, `status` (`PostStatus`), `topic?`, `script` (`Json?`), `captions` (`Json?`), `videoPath?`, `approvalNote?`, `rejectTarget?`, `publishedUrls` (`Json?`), `externalPostId?`, `dispatchLockId?` (`@unique`), `error?`, `scheduledFor?`, `createdAt`, `updatedAt` | `N:1 Company` (`onDelete: Cascade`), `1:N AgentLog`; `@@index([companyId, status])` | Yes |
| `AgentLog` (`L139-153`) | `id`, `postId`, `agent`, `input` (`Json?`), `output` (`Json?`), `status` (`AgentLogStatus`), `durationMs?`, `error?`, `createdAt` | `N:1 Post` (`onDelete: Cascade`); `@@index([postId, createdAt])` | **No** (linked indirectly via `postId -> Post.companyId`) |
| `CommentReply` (`L155-178`) | `id`, `companyId`, `externalAccountId`, `externalPostId`, `externalCommentId` (`@unique`), `platform`, `postTitle?`, `authorName`, `authorPicture?`, `commentText`, `commentUrl?`, `draftReply`, `status` (`CommentReplyStatus`), `externalReplyId?`, `error?`, `repliedAt?`, `createdAt`, `updatedAt` | `N:1 Company` (`onDelete: Cascade`); `@@index([companyId, status])` | Yes |

**Schema Observations:** `BrandProfile` has **no `channels` field** even though `/setup` renders a `"Target channels"` selector (`setup/page.tsx:605`). `PostStatus.rejected` exists in the enum (`L26`) but is **never written** in code (`rejectPost` directly sets `written` or `planned`).

---

## 4. BACKEND API

All routes have global prefix `/api` (`backend/src/main.ts:10`). **Every single route has `Auth/Guard: No`.**

| Method | Route | Purpose | Auth/Guard | `companyId` Scoped | Status Tag | Evidence (Code + Curl Run 2026-12-10) |
| --- | --- | --- | --- | --- | --- | --- |
| `GET` | `/api/health` | SQLite connectivity check | No | No | `WORKS-VERIFIED` | `app.controller.ts:8-17`; curl `200 OK` `{"ok":true,"db":"connected"}` |
| `GET` | `/api/companies` | List all companies + profiles/assets/accounts | No | No (returns all companies) | `WORKS-VERIFIED` | `companies.controller.ts:22-25`; curl `200 OK` returned `amAIze` |
| `GET` | `/api/companies/:id` | Get single company | No | Yes (path `:id`) | `WORKS-VERIFIED` | `companies.controller.ts:27-30`; curl `200 OK` |
| `POST` | `/api/companies` | Create company + brandProfile + driveLink | No | Creates `Company` | `PARTIAL` | `companies.controller.ts:32-36`; curl `{}` returned `400 Validation failed: name: Required`; drops UI `channels`, tested create in `companies.spec.ts` |
| `PUT` | `/api/companies/:id` | Update company + upsert brandProfile + replace driveLink | No | Yes (path `:id`) | `PARTIAL` | `companies.controller.ts:38-42`; curl `{}` returned `400`; `companies.spec.ts` covers update; drops `channels` |
| `POST` | `/api/companies/:id/assets` | Multipart upload (`logo`/`image`/`video`, max 15 files, 50MB) | No | Yes (path `:id`) | `PARTIAL` | `companies.controller.ts:44-56`; curl empty returned `400 Select at least one file to upload`; `video` assets saved to DB but unused in pipeline |
| `POST` | `/api/companies/:id/drive-import` | Import public Google Drive folder images/videos | No | Yes (path `:id`) | `BROKEN` (in current env) / `PARTIAL` | `companies.controller.ts:58-62`; curl `{"driveLink":...}` returned `400 GOOGLE_DRIVE_API_KEY is not configured in backend/.env`; only tested mocked in `companies.spec.ts` |
| `DELETE` | `/api/companies/:id/assets/:assetId` | Delete asset from storage & DB | No | Yes (`{ id: assetId, companyId }`) | `WORKS-VERIFIED` | `companies.controller.ts:64-70`; curl missing ID returned `404 Asset not found`; delete flow passes in `companies.spec.ts` |
| `GET` | `/api/storage/:companyId/:filename` | Serve local uploaded assets & rendered MP4s | No (unauthenticated public file server) | Path-scoped | `WORKS-VERIFIED` | `media.controller.ts:17-49`; curl `-I` on real MP4 returned `200 OK Content-Type: video/mp4` |
| `POST` | `/api/posts/generate` | Create `Post` (`planned`) & enqueue pipeline | No | Yes (`body.companyId`) | `WORKS-VERIFIED` (for YouTube co) / `PARTIAL` | `posts.controller.ts:23-27`; curl `{}` returned `400`; DB proves real run created `cmxh2rd930001w63ceamjpi8s` |
| `GET` | `/api/posts` | List up to 20 posts (`?companyId=`) | No | Optional query (`companyId?`) | `WORKS-VERIFIED` | `posts.controller.ts:29-32`; curl `200 OK` returned 3 real posts with `logs` |
| `GET` | `/api/posts/:id` | Get post details + logs | No | No (lookup by `:id` only) | `WORKS-VERIFIED` | `posts.controller.ts:34-37`; curl `200 OK` on `cmxh2rd930001w63ceamjpi8s` |
| `PUT` | `/api/posts/:id/captions` | Update YT/IG/LI captions | No | No (by post `:id`) | `WORKS-UNTESTED` | `posts.controller.ts:39-43`; curl `{}` returned `400 Validation failed: captions: Required`; live edit not curl-tested with valid body |
| `POST` | `/api/posts/:id/approve` | Approve post for immediate (`now`) or scheduled (`schedule`) publish | No | No (by post `:id`) | `WORKS-VERIFIED` (`now`) / `WORKS-UNTESTED` (`schedule`) | `posts.controller.ts:45-49`; curl on published post returned `201` idempotently without re-publishing; `schedule` never live-run in DB |
| `POST` | `/api/posts/:id/reject` | Re-route post back to `copywriter` or `video_producer` | No | No (by post `:id`) | `WORKS-UNTESTED` | `posts.controller.ts:51-55`; curl on published post returned `400 Cannot reject...`; reject loop tested in `pipeline.spec.ts` |
| `POST` | `/api/posts/:id/retry` | Retry failed post from failed agent step | No | No (by post `:id`) | `WORKS-VERIFIED` | `posts.controller.ts:57-60`; curl on published post returned `400`; DB logs on `cmxh2rd930001w63ceamjpi8s` show `retry` re-ran `Publisher` 3 times before success |
| `GET` | `/api/social/accounts` | Sync & list Zernio accounts for company | No | Yes (required `?companyId=`) | `WORKS-VERIFIED` | `social.controller.ts:36-42`; curl `200 OK` called live Zernio API and synced `@amAize` (`youtube`) |
| `POST` | `/api/social/connect` | Ensure Zernio profile & return OAuth `authUrl` | No | Yes (`body.companyId`) | `WORKS-VERIFIED` (YT) / `WORKS-UNTESTED` (others) | `social.controller.ts:44-52`; curl invalid platform returned `400`; live `zernioProfileId` & `SocialAccount` in DB prove YouTube worked |
| `GET` | `/api/social/callback` | Zernio OAuth callback redirect | No | Optional `?companyId=` | `PARTIAL` | `social.controller.ts:54-93`; curl `?error=access_denied` returned `302` to `http://localhost:3000/?connect_error=access_denied` (redirects to `/` instead of `/setup`, where `/` immediately strips `connect_error` or redirects to `/login`!) |
| `GET` | `/api/social/usage` | Monthly published count vs limit | No | **No** (global post count across all companies) | `WORKS-VERIFIED` (with logic bug) | `social.controller.ts:95-98`; curl `200 OK` `{"monthCount":1,"limit":100,"remaining":99,"planName":"Usage-Based","connectedAccounts":1}` |
| `POST` | `/api/social/webhook` | Receive Zernio post/account events | No (fail-open if secret unset) | No | `BROKEN` (security) / `PARTIAL` | `social.controller.ts:100-169`; curl `{"event":"ping"}` returned `200 OK {"received":true}` with **zero signature** because `ZERNIO_WEBHOOK_SECRET` is empty |
| `GET` | `/api/engage/comments` | List synced comments for company | No | Yes (required `?companyId=`) | `WORKS-VERIFIED` | `engage.controller.ts:23-29`; curl `200 OK` returned real comment `cmxh4adw70001w6t8t18yw3yj` |
| `POST` | `/api/engage/sync` | Fetch Zernio inbox comments & draft Groq replies | No | Yes (`body.companyId`) | `WORKS-VERIFIED` | `engage.controller.ts:31-35`; curl `{}` returned `400`; DB row proves real YouTube comment `"How Amaize works?"` synced & drafted |
| `PUT` | `/api/engage/comments/:id` | Edit AI draft reply | No | No (by comment `:id`) | `WORKS-VERIFIED` | `engage.controller.ts:37-41`; curl on replied comment returned `400 Cannot edit...` |
| `POST` | `/api/engage/comments/:id/approve` | Send reply to Zernio (idempotent) | No | No (by comment `:id`) | `WORKS-VERIFIED` | `engage.controller.ts:43-47`; curl on replied comment returned `201` idempotently; DB shows `status: replied` |
| `POST` | `/api/engage/comments/:id/ignore` | Mark comment ignored | No | No (by comment `:id`) | `WORKS-UNTESTED` | `engage.controller.ts:49-52`; curl on already-replied returned `201` unchanged; unread comment ignore tested in `engage.spec.ts` |

---

## 5. FRONTEND SCREENS

**Live Route Probe (2026-12-10):** All 6 Next.js routes returned `HTTP 200` on `next start`.

| Route | File | What It Shows | API Calls | Hardcoded Data? | Status Tag |
| --- | --- | --- | --- | --- | --- |
| `/` | `frontend/app/page.tsx`, `frontend/components/OrbitDashboard.tsx` (1,829 lines) | 3-column Sunset Pop dashboard: Left (`Channels & Brand`), Center (`Orchestrator` 6-agent rotating ring + `Generate post` button), Right (`Agent in focus` + inline `Approve`/`Review & Edit` + links to `/posts/[id]` & `/engage`). Redirects to `/login` if unauthenticated, or `/setup` if 0 DB companies. | `listCompanies`, `getSocialUsage`, `listSocialAccounts`, `listPosts`, `listEngageComments`, `generatePost`, `getPost`, `approvePost`, `getCompany` | **Yes (Demo fallback mode + hardcoded UI defaults):** `INITIAL_YOU_CONFIG` (`orbitData.ts:185-253`) hardcodes `amAIze`, `https://amaize.in`, `logo-amaize.png`; if backend unreachable (`!dbConnected`), `handleLaunch` runs a fake `setTimeout` simulation (`OrbitDashboard.tsx:795-840`); `AGENTS[4].preview.title` still says `"Private upload via Make.com"`. | `PARTIAL` |
| `/login` | `frontend/app/login/page.tsx` (216 lines) | Admin Login screen (`Step 1 · Login -> 2 · Setup -> 3 · Orbit`) with Company workspace input, username, password, `Fill default`, `Sign in & Continue to Setup →`, `Skip to Setup →`. | **None** | **Yes:** `MOCK/HARDCODED` auth (`admin@amaize.in` / `amaize@123`, `amAIze Workspace`) stored only in browser `localStorage` (`AUTH_STORAGE_KEY`). Bypassable via `Skip to Setup →`. | `MOCK/HARDCODED` |
| `/setup` | `frontend/app/setup/page.tsx` (969 lines) | Dedicated `Step 2 · Company Setup` 2×2 grid: Company switcher + `+ New Company`, `1 · Brand & Voice`, `2 · Brand Kit & Media Assets` (Drive link + logo + photo/clip upload + color), `3 · Social Channels & Schedule` (Zernio OAuth YT/IG/LI + target channels + time + freq + format + CTA), `4 · Approval & Guardrails`, `Save Only` / `Save & Open Orchestrator →`. | `listCompanies`, `getCompany`, `upsertCompanyFromYouConfig` (`POST`/`PUT /companies`), `uploadCompanyAssets`, `deleteCompanyAsset`, `importDriveFolder`, `createSocialConnectLink`, `listSocialAccounts` | **Fallback:** Uses `INITIAL_YOU_CONFIG` (`amAIze` sample defaults) as initial form values for brand-new companies when `!workspaceParam`. | `PARTIAL` (Drive broken without env key; OAuth callback redirects to `/` instead of `/setup`; no FB OAuth button; several fields unused downstream) |
| `/posts/[id]` | `frontend/app/posts/[id]/page.tsx` (610 lines) | Full-page 2-column Post Studio: 9:16 HTML5 `<video>` player (`API_BASE_URL + post.videoPath`), voiceover script, scenes list, editable YT/IG/LI captions, `⚡ Post Now (Turant)` vs `🕒 Schedule (IST)` datetime picker, `Reject & fix` (`copywriter`/`video_producer`), `Retry Failed Step ↻`, live published URL links. Polls `GET /posts/:id` every 1s while in-flight. | `getPost`, `getCompany`, `updatePostCaptions`, `approvePost`, `rejectPost`, `retryPost` | No | `WORKS-UNTESTED` (newly split page; compiles & renders `200`, `Schedule` + `Reject` flows not live-verified via UI here) |
| `/engage` | `frontend/app/engage/page.tsx` (386 lines) | Comment Replies inbox (`6 Engage`): company switcher, `All / Needs OK / Replied` chips, `↻ Fetch & Draft New Comments`, editable AI draft textarea, `Ignore`, `Save Draft`, `Approve & Send Reply ✓`. | `listCompanies`, `listEngageComments`, `syncEngageComments`, `updateCommentDraft`, `approveCommentReply`, `ignoreCommentReply` | No | `PARTIAL` (UI compiled & `200`, backend comment sync/reply worked for 1 YouTube comment in DB, `Ignore` & multi-platform untested live) |
| `/agent-layer.html` | `frontend/public/agent-layer.html` (1,621 lines) | Standalone HTML prototype from earlier UI phase. | None | 100% static demo | `MOCK/HARDCODED` (Dead leftover) |
| Unreferenced Components | `AgentDrawer.tsx`, `ApprovalModal.tsx`, `EngageModal.tsx`, `OrchestratorHub.tsx`, `SetupPopupModal.tsx`, `ThemeProvider.tsx` | Old modals/drawers in `frontend/components/` | — | Legacy UI files | Dead code (0 imports from active `app/` pages) |

---

## 6. THE AGENTS

Although the Orbit ring displays **6 agents**, the backend actually contains **7 NestJS agent services** in `backend/src/agents/`.

### State Machine & Handoff (`PipelineRunnerService`)
- `PostStatus` transitions implemented in `backend/src/orchestrator/pipeline-runner.service.ts:161-399`:
  1. `POST /api/posts/generate` creates `Post` with `status: planned` -> `enqueue(postId)`.
  2. `planned`: runs `BrandIntake` (writes `script.brandBrief`) -> runs `Strategist` (writes `topic`, `script.strategy`) -> runs `Copywriter` (writes `script.copy`, `captions`, moves `status: written`).
  3. `written`: runs `VideoProducer` (writes `videoPath`, `script.video`, moves `status: rendering`).
  4. `rendering`: runs `QA` (writes `script.qa`, **always pauses at `status: pending_approval`**).
  5. `POST /api/posts/:id/approve`: atomically claims `pending_approval -> approved` -> enqueues -> `PipelineRunnerService` atomically claims `approved -> publishing` with `dispatchLockId = randomUUID()` -> runs `Publisher` -> updates `published` (`externalPostId`, `publishedUrls`).
  6. `POST /api/posts/:id/reject`: moves `status` to `planned` (`copywriter`) or `written` (`video_producer`), logs `HumanReview` (`skipped`), re-enqueues.
  7. Any exception inside `runLogged()` sets `AgentLog.status = failed` and `Post.status = failed` (`L432-446`).
- **Missing transition:** `PostStatus.rejected` is never used. Background polling (`setInterval` 2000ms) checks `updatedAt < now - 4000` and `logs: { none: { status: started } }` (`L70-75`), so a crash leaving `started` hangs the post permanently.

### Agent-by-Agent Breakdown

1. **`BrandIntakeAgent`** (`backend/src/agents/brand-intake.agent.ts`)
   - **Purpose:** Reads `Company`, `BrandProfile`, and `CompanyAsset` from Prisma into a validated `BrandBrief`.
   - **Schemas:** Input `companyId: string`; Output `BrandBriefSchema` (`agent.schemas.ts:3-27`).
   - **AI/Tool called:** Prisma `company.findUnique` only (no LLM).
   - **Trigger:** First step in `PipelineRunnerService` (`planned`), and called by `EngageService.syncAndDraftComments` (`engage.service.ts:66`).
   - **Status:** `PARTIAL` (works in DB logs `48ms`, **bug:** ignores `AssetType.video` files, only passes `imageUrls` & `videoCount`; falls back to `'Warm','Confident'`, `'#ff6b9d'` defaults).
   - **Multi-company:** Yes (uses `companyId`).

2. **`StrategistAgent`** (`backend/src/agents/strategist.agent.ts`)
   - **Purpose:** Picks 1 non-duplicate video topic, angle, format, and hook avoiding the company's last 10 `Post.topic` entries.
   - **Schemas:** `StrategistInputSchema` -> `StrategistOutputSchema` (`topic`, `angle`, `format`, `hookIdea`, `avoidedTopicsCount`; `agent.schemas.ts:31-43`).
   - **AI/Tool called:** `GroqClientService.generateJson` (`openai/gpt-oss-20b`, `temp: 0.35`, JSON mode + 1 fallback retry without `response_format` on `json_validate_failed`). Falls back to deterministic template string if `GROQ_API_KEY` is missing (`L46-56`).
   - **Trigger:** `PipelineRunnerService` (`planned` after `BrandIntake`).
   - **Status:** `WORKS-VERIFIED` (DB post `cmxh2rd930001w63ceamjpi8s` shows real Groq output in `664ms`; `cmxh2iuj50006w68sqvysnyvs` shows earlier failure fixed by `reasoning_effort: 'low'` & non-strict retry).
   - **Known bugs / multi-company:** Multi-company clean (reads `brandBrief`). `format` is passed from `BrandBrief` (`9:16 Reels / Shorts`) even if downstream FFmpeg ignores other formats. Only avoids last 10 topics.

3. **`CopywriterAgent`** (`backend/src/agents/copywriter.agent.ts`)
   - **Purpose:** Generates `title`, `hook`, 3–6 `slides`, `voiceoverScript`, `cta`, `hashtags`, and tailored `captions` (`youtube`, `instagram`, `linkedin`).
   - **Schemas:** `CopywriterInputSchema` -> `CopywriterOutputSchema` (`agent.schemas.ts:55-73`).
   - **AI/Tool called:** `GroqClientService.generateJson` (`openai/gpt-oss-20b`, `temp: 0.25`, `maxTokens: 3500`). **No fallback** if `GROQ_API_KEY` missing (throws).
   - **Trigger:** `PipelineRunnerService` (`planned` after `Strategist`, or re-run after `rejectTarget: 'copywriter'`).
   - **Status:** `WORKS-VERIFIED` (DB post `cmxh2rd930001w63ceamjpi8s` shows real Groq JSON output in `800ms`).
   - **Known bugs / multi-company:** Multi-company clean. Prompt hardcodes **3 platforms (`youtube`, `instagram`, `linkedin`)**—no Facebook caption field exists in `CopywriterOutputSchema` even though `/setup` lists Facebook (`setup/page.tsx:41`).

4. **`VideoProducerAgent`** (`backend/src/agents/video-producer.agent.ts`, `backend/src/media/ffmpeg-video.service.ts`)
   - **Purpose:** Renders vertical `1080x1920` H.264/AAC MP4 reel from company images, text overlays, and optional logo watermark.
   - **Schemas:** `VideoProducerInputSchema` -> `VideoProducerOutputSchema` (`mode`, `videoPath`, `durationSec`, `width`, `height`, `scenes`, `note`; `agent.schemas.ts:85-101`).
   - **AI/Tool called:** `FfmpegVideoService.renderReel()` spawning bundled `ffmpeg-static` and `ffprobe-static`. Falls back to `storyboard_stub` only if `ffmpegService` optional DI is omitted (in tests).
   - **Trigger:** `PipelineRunnerService` (`written`), or re-run after `rejectTarget: 'video_producer'`.
   - **Status:** `PARTIAL` (MP4 rendering `WORKS-VERIFIED` — DB post `cmxh2rd930001w63ceamjpi8s` produced `16s` `1080x1920` `h264/aac` `0.07MB` MP4 in `12.27s`, also verified via `video.spec.ts`).
   - **Known bugs:**
     - **Silent audio (`anullsrc`)** — NO TTS (`edge-tts`/Piper) and NO Groq Whisper subtitles implemented despite `voiceoverScript` generation and UI option `"AI Voice + Captions"`.
     - **Ignores uploaded videos** (`AssetType.video`).
     - **Ignores `BrandProfile.format`** — hardcoded `1080x1920` (`ffmpeg-video.service.ts:261, 288`).
     - Font resolution tries Windows `segoeui.ttf`/`arial.ttf` or Linux `DejaVuSans-Bold` (`L78-83`).
   - **Multi-company:** Yes (scopes files via `companyId`).

5. **`QaAgent`** (`backend/src/agents/qa.agent.ts`)
   - **Purpose:** Deterministic rule checks (`caption_lengths`, `hashtag_count`, `script_structure`, `video_render`, `brand_guardrails`).
   - **Schemas:** `QaInputSchema` -> `QaOutputSchema` (`passed`, `checks`, `warnings`, `recommendedSlotIst`; `agent.schemas.ts:112-123`).
   - **AI/Tool called:** None (pure TypeScript checks).
   - **Trigger:** `PipelineRunnerService` (`rendering`).
   - **Status:** `PARTIAL` (runs in DB `26ms`, has logic bugs).
   - **Known bugs:**
     - Line 45 filters out guard phrases starting with `"no "` (`!t.startsWith('no ')`), **silently disabling** the app's own default guardrail `"No hard sell, no fake urgency"`!
     - Line 84 marks `video_render` as `ok: true` even if `videoPath` is `null` (`mode === 'storyboard_stub'`), and line 38 still mentions `"Step 5"` todo wording.
     - `passed === false` still transitions `Post` to `pending_approval` without blocking or failing.
   - **Multi-company:** Yes.

6. **`PublisherAgent`** (`backend/src/agents/publisher.agent.ts`, `backend/src/publishing/zernio-publisher.service.ts`)
   - **Purpose:** Checks monthly post cap, uploads rendered MP4 to Zernio presigned URL, posts immediately (`publishNow: true`) or scheduled (`scheduledFor`, `Asia/Kolkata`) to connected company social accounts.
   - **Schemas:** `PublisherInputSchema` -> `PublisherOutputSchema` (`mode`, `readyPlatforms`, `externalPostId`, `publishedUrls`, `message`; `agent.schemas.ts:128-144`).
   - **AI/Tool called:** Zernio `/api/v1/usage-stats`, `/accounts`, `/media/presign`, HTTP `PUT` binary upload, `/posts` (with `retries = 2` exponential backoff).
   - **Trigger:** `PipelineRunnerService` (`approved`, after `POST /api/posts/:id/approve` and atomic `approved -> publishing` lock).
   - **Status:** `PARTIAL` (`WORKS-VERIFIED` for YouTube immediate publish on `amAIze` (`https://www.youtube.com/watch?v=LNubc0wA-Ic`); **scheduled publish**, **IG**, **LinkedIn**, **Facebook**, and **2nd company publishing** are `WORKS-UNTESTED`).
   - **Known bugs:** Sends `platformSpecificData: { title }` only for `youtube` (`L453-462`); `getMonthlyUsage()` counts global published posts instead of Zernio account uploads or per-platform counts; `externalPostId` is only recorded after `/posts` returns, so a crash mid-HTTP response could theoretically leave Zernio posted while DB stayed `publishing`.
   - **Multi-company:** Designed for multi-company (`ensureProfile` creates per-company `zernioProfileId`), **verified on 1 company only**.

7. **`EngageAgent`** (`backend/src/agents/engage.agent.ts`, `backend/src/engage/engage.service.ts`)
   - **Purpose:** Drafts concise viewer comment replies in brand tone/language using `BrandBrief` + viewer comment + video context.
   - **Schemas:** `EngageInputSchema` -> `EngageOutputSchema` (`{ reply: string }`; `engage.agent.ts:6-19`).
   - **AI/Tool called:** `GroqClientService.generateJson` (`openai/gpt-oss-20b`, `temp: 0.3`). Has template fallback if no API key (`L38-44`).
   - **Trigger:** Called **manually** only via `POST /api/engage/sync` from `/engage` UI (`EngageService` is NOT part of `PipelineRunnerService`!).
   - **Status:** `PARTIAL` (`WORKS-VERIFIED` on 1 real YouTube comment `cmxh4adw70001w6t8t18yw3yj` (`replied`), **manual trigger only** — no cron/webhook auto-sync; `replyGate` setting `"Monitor only"` is ignored).
   - **Multi-company:** Yes (uses `company.zernioProfileId` + `companyId`).

---

## 7. CURRENT USER FLOW AS IMPLEMENTED

1. **Open `http://localhost:3000/`** -> `OrbitDashboard` sees neither `localStorage[AUTH_STORAGE_KEY]` nor `sessionStorage.amaize_auth_bypass` -> redirects to **`/login`** (`OrbitDashboard.tsx:339-342`).
2. **Admin Login (`/login`)** -> User submits prefilled `admin@amaize.in` / `amaize@123` (or clicks `Skip to Setup →`) -> saves client-only JSON in `localStorage` and navigates to **`/setup`**. *(Unenforced on backend APIs.)*
3. **One-Time Setup (`/setup`)** -> User enters Brand/Voice, uploads logo & images (Drive import **breaks here** with `400` because `GOOGLE_DRIVE_API_KEY` is missing), clicks `+ Connect YouTube/Instagram/LinkedIn` (opens Zernio OAuth -> `/api/social/callback` -> **bug:** redirects to `/?connected=...` instead of `/setup`, bypassing Setup's remaining review unless user navigates back to `/setup` or clicks `↻ Refresh`), and clicks **`Save & Open Orchestrator →`**.
4. **Orchestrator (`/?companyId=...`)** -> Shows 3-column dashboard; **User must manually click `Generate post`** -> calls `POST /api/posts/generate` -> frontend polls `GET /api/posts/:id` every `900ms` while `BrandIntake -> Strategist -> Copywriter -> VideoProducer -> QA` run -> stops at `pending_approval`.
5. **Review & Approval (`/posts/[id]` or right-column quick Approve)** -> User opens `Review & Edit` (`/posts/[id]`) to watch rendered silent MP4, edit captions (`Save caption edits`), pick `Post Now` or `Schedule (IST)`, optionally `Reject & fix` (`copywriter` or `video_producer`), or click `Approve & Post Now ✓` -> `Publisher` uploads MP4 to Zernio and publishes -> shows live YouTube link. *(If user had already published/failed without Zernio account, manual `Retry Failed Step ↻` was needed.)*
6. **Comment Engagement (`/engage`)** -> **Manual only:** User opens `💬 Replies`, clicks **`↻ Fetch & Draft New Comments`** -> `POST /api/engage/sync` fetches Zernio inbox comments & drafts Groq replies -> user optionally edits draft, clicks `Ignore` or `Approve & Send Reply ✓` -> `POST /api/engage/comments/:id/approve` sends reply via Zernio.

---

## 8. BLAZE-STYLE CHECKLIST

| # | Feature | Status Tag | Evidence |
| --- | --- | --- | --- |
| a | Login / auth | `MOCK/HARDCODED` | `frontend/app/login/page.tsx:12-13,101-118` (`admin@amaize.in`/`amaize@123` in `localStorage`); zero backend guards/routes (`app.module.ts`, `README.md:128`). |
| b | One-time company onboarding form | `PARTIAL` | `frontend/app/setup/page.tsx:85-120,331-739`: **Company name (`brand`), Industry, Website, Language, Speaking tones (6), What do you offer (`about`), Target audience, Core USP, Google Drive folder link, Company logo file, Brand accent color (6), Product photos/clips files, Logo watermark checkbox, Target channels (4), Preferred slot IST (`time`), Frequency (`Daily`/`3x / week`/`5x / week`), Format (3), Default CTA, Before publishing live (`videoGate`), Comment replies (`replyGate`), Narration & captions (`voiceover`), Brand guardrails (`guard`).** Several fields (`channels`, `frequency`, `1:1`/`16:9` formats, `Auto-post`, `Monitor only`, `AI Voice`) are ignored by backend execution. |
| c | Website-URL scan to auto-fill brand info | `NOT-STARTED` | No endpoint or scraper exists; `website` is saved as raw string only (`schema.prisma:46`). |
| d | Brand Kit / brand profile per company | `WORKS-VERIFIED` (with unused fields) | `BrandProfile` in `schema.prisma:73-95`, persisted for `amAIze` in DB (`GET /api/companies` returned tones, colors, USP, audience, guard). |
| e | Media library (upload and Drive link) | `PARTIAL` | Direct upload/delete `WORKS-VERIFIED` (`amAize_brand_identity.png` in storage, `companies.spec.ts`); Drive import `BROKEN` locally (`400 GOOGLE_DRIVE_API_KEY missing`); `video` uploads ignored by FFmpeg. |
| f | Social account connection per company | `PARTIAL` | Zernio (`youtube`, `instagram`, `linkedin`, `facebook` on backend `social.controller.ts:24`; UI only has buttons for YT/IG/LI in `setup/page.tsx:568`). `WORKS-VERIFIED` for YouTube on `amAIze`; IG/LI/FB & multi-company live OAuth untested. |
| g | Per-company token storage and isolation | `PARTIAL` | OAuth tokens live inside Zernio per `Company.zernioProfileId`; local `SocialAccount` stores external IDs scoped by `companyId`. **No auth/tenant isolation** on NestJS API routes. |
| h | Content planning (weekly batch or single post) | `PARTIAL` | Single manual post only (`POST /api/posts/generate`); no weekly batch planner and no `postingFrequency` cron. |
| i | Caption/script generation | `WORKS-VERIFIED` | `StrategistAgent` + `CopywriterAgent` via live Groq (`openai/gpt-oss-20b`), verified in DB logs (`cmxh2rd930001w63ceamjpi8s`) and live `/models` check. |
| j | Video generation | `PARTIAL` | `FfmpegVideoService` `WORKS-VERIFIED` for silent `1080x1920` H.264/AAC image/canvas slideshow (`ffmpeg-static` + `ffprobe-static`). TTS audio & Whisper subtitles `NOT-STARTED`; uploaded video clips ignored. |
| k | Approval step & auto-approve option | `PARTIAL` | Manual `Approve & Post Now ✓` (`POST /api/posts/:id/approve`) `WORKS-VERIFIED`. UI `"Auto-post (Trusted)"` (`setup/page.tsx:48`) is `NOT-STARTED`/ignored in `PipelineRunnerService`. |
| l | Scheduling (AI or user) | `PARTIAL` | QA suggests `recommendedSlotIst` from `BrandProfile.preferredTime`; `/posts/[id]` lets **user** toggle `⚡ Post Now` or `🕒 Schedule (IST)` (`scheduleInput`). `schedule` publish path is `WORKS-UNTESTED` against live Zernio. No auto-publish cron; relies on Zernio `scheduledFor`. |
| m | Publishing and saving live post URL | `WORKS-VERIFIED` (YT now) | `ZernioPublisher.publish` verified in DB (`publishedUrls.youtube = https://www.youtube.com/watch?v=LNubc0wA-Ic`). Scheduled & IG/LI/FB `WORKS-UNTESTED`. |
| n | Comment sync | `PARTIAL` | Manual `POST /api/engage/sync` `WORKS-VERIFIED` on YouTube (`@2109_Mayur_Mahindrakar` `"How Amaize works?"`). No automatic background polling/webhook for comments. |
| o | AI comment reply and approval step | `PARTIAL` | `EngageAgent` draft + `Approve & Send Reply ✓` `WORKS-VERIFIED` (1 replied row in DB). `replyGate: "Monitor only"` ignored; `externalReplyId` saved synthetic fallback `sent_1796880563675`. |
| p | Analytics / learning loop | `NOT-STARTED` | No metrics sync (`views`/`reach`) and no feedback into `StrategistAgent`. Only mentioned in unused `orbitData.ts:173`. |
| q | Monthly usage / limit tracking | `PARTIAL` | `GET /api/social/usage` `WORKS-VERIFIED` (`monthCount: 1, limit: 100`), but counts globally across all companies, ignores per-platform Fan-out vs 1 post, and ignores Zernio `-1` (`Usage-Based`) limit. |
| r | Error handling, retries, idempotency | `PARTIAL` | `Post` uses DB atomic `updateMany` + `dispatchLockId @unique` + `externalPostId` guard (`WORKS-VERIFIED` in DB + curl + `zernio.spec.ts`). `CommentReply` relies on in-memory `sendingLock` + status check (single-process only). Poll-crash recovery broken if `AgentLog` stuck `started`. |
| s | Logging (`AgentLog`) | `WORKS-VERIFIED` | `AgentLog` records `started`/`completed`/`failed`/`skipped`, inputs/outputs, `durationMs`, redacted errors (`15` real rows in `dev.db`). |

---

## 9. MANUAL STEPS TODAY

1. Starting backend (`node dist/main` or `npm run start:dev`) and frontend (`npm run start` or `npm run dev`) separately.
2. Manually obtaining/configuring `GOOGLE_DRIVE_API_KEY` and `ZERNIO_WEBHOOK_SECRET` in `backend/.env` (currently empty/missing).
3. Manually filling/saving company setup fields (`website` URL is not scanned to auto-fill).
4. Manually uploading images/logo (or setting Drive folder to `"Anyone with the link"` once key is added).
5. Clicking OAuth connect buttons per platform, logging in on Zernio/YouTube/IG/LI, then returning to `/setup` and clicking `↻ Refresh` (because `/api/social/callback` redirects to `/` instead of `/setup`).
6. Clicking **`Generate post`** on `/` for every single post (no automated weekly/daily scheduler).
7. Navigating to `/posts/[id]`, reviewing silent video & captions, picking `Post Now` or `Schedule (IST)`, and clicking **`Approve & Post Now ✓`** (even when `"Auto-post"` is selected).
8. Clicking **`Retry Failed Step ↻`** manually if any step fails.
9. Navigating to `/engage`, clicking **`↻ Fetch & Draft New Comments`** manually, editing if desired, and clicking **`Approve & Send Reply ✓`** for every comment.
10. Staging/committing the reorganized `backend/` and `frontend/` directories in git (`git status` currently uncommitted).

---

## 10. MISTAKES, RISKS, TECH DEBT

1. **Critical Security — Zero Backend Authentication:** All 25 API endpoints (`Companies`, `Posts`, `Social`, `Engage`, `Media`) have zero auth guards. Anyone on the network can read/modify companies, burn `GROQ_API_KEY` quota, read local storage files, or publish to connected channels. `/login` is purely `localStorage` cosmetic UX.
2. **Critical Security — Fail-Open Webhook Signature:** `ZernioPublisher.verifyWebhookSignature()` (`zernio-publisher.service.ts:684`) returns `true` when `ZERNIO_WEBHOOK_SECRET` is empty (confirmed live via curl `200 OK`). Anyone can forge `published`/`failed`/`disconnected` events.
3. **False Advertising in UI Options (Dead Settings):**
   - `voiceover: "AI Voice + Captions"` -> renders **silent audio** (`anullsrc`, `ffmpeg-video.service.ts:323`).
   - `videoGate: "Auto-post (Trusted)"` -> ignored; pipeline always stops at `pending_approval`.
   - `replyGate: "Monitor only"` -> ignored; always drafts AI replies.
   - `format: "1:1 Square Post" | "16:9 YouTube Video"` -> ignored; FFmpeg hardcodes `1080x1920`.
   - `postingFrequency: "Daily" | "3x / week" | "5x / week"` -> ignored; no cron/scheduler exists.
   - `channels` checkboxes on `/setup` -> never persisted in `BrandProfile` (`schema.prisma:73-95`, `api.ts:94-116`) and case-mismatched (`"youtube"` vs `"YouTube"`).
   - `Facebook` appears in `CHANNEL_OPTIONS` and backend `ConnectSchema`, but has **no Connect button** in `setup/page.tsx:568` and **no caption field** in `CopywriterOutputSchema`.
4. **Uploaded Video Assets Ignored (`BrandIntakeAgent` + `FfmpegVideoService`):** `setup/page.tsx` lets users upload `video/*` files (`AssetType.video`), `CompaniesService` saves them, and then `BrandIntakeAgent` + `FfmpegVideoService` completely ignore them during rendering.
5. **QA Default Guardrail Bug:** `QaAgent` (`qa.agent.ts:45`) drops any guardrail clause starting with `"no "` (`!t.startsWith('no ')`), which silently disables the default `"No hard sell, no fake urgency"` guardrail. `QaAgent` also passes `video_render` when `videoPath` is `null` in stub mode (`L84`), and logs `"Step 5 FFmpeg pending"` stale text (`L38, L87`).
6. **OAuth Callback Redirect Bug:** `SocialController.oauthCallback()` (`social.controller.ts:92`) redirects to `${frontendBase}/?companyId=...`, NOT `/setup?companyId=...`, even though connect buttons now live on `/setup`. Furthermore, `OrbitDashboard.tsx:365-367` clears query params via `replaceState`, and `setup/page.tsx` never reads `?connected=` or `?connect_error=`.
7. **Database/Process Tech Debt:**
   - **No Redis/BullMQ:** `PipelineRunnerService` polling skips any post with an `AgentLog` in `started` state (`L74`), leaving crashed runs stuck forever.
   - **SQLite single-file concurrency** + in-memory `EngageService.sendingLock` (`engage.service.ts:17`) is unsafe across multi-instance deploys.
   - **Orphaned disk files:** `backend/storage/cmxh3djck0000w648lnjem1c5/` exists on disk even though that `Company` row no longer exists in SQLite (`dev.db`). No `DELETE /companies/:id` endpoint exists.
   - `ZernioPublisher.replyToComment` saved synthetic `sent_1796880563675` in DB (`zernio-publisher.service.ts:674`) because Zernio's response format didn't match expected ID keys.
8. **Hardcoded Brand / Leftover Strings:**
   - `orbitData.ts:148`: `"Private upload via Make.com"` leftover.
   - `orbitData.ts:195-217`: hardcoded `"amAIze"`, `"https://amaize.in"`, `"logo-amaize.png"`, `"product-hero.jpg"`, `"demo-clip.mp4"`.
   - `login/page.tsx:12-14`: hardcoded `"admin@amaize.in"`, `"amaize@123"`, `"amAIze Workspace"`.
   - `zernio-publisher.service.ts:436`: `'New post from amAIze Orbit'` caption fallback.
9. **Dead Frontend Code & Dirty Git State:** 6 unreferenced components (`AgentDrawer.tsx`, `ApprovalModal.tsx`, `EngageModal.tsx`, `OrchestratorHub.tsx`, `SetupPopupModal.tsx`, `ThemeProvider.tsx`) + `frontend/public/agent-layer.html` (1,621 lines) sit unused; `git status` shows 22 deleted root files and completely untracked `backend/` + `frontend/`. Also `README.md:11,17` still describes `"Setup Modal"` / `"S3-ready"` inaccuracies.
10. **Multi-company Gaps:** `getMonthlyUsage()` is global rather than per-company/per-account; only 1 company (`amAIze`) and 1 platform (`YouTube`) exist in DB, so multi-company isolation and IG/LI/FB are untested in production.

---

## 11. DECISIONS AND DEVIATIONS

1. **UniPost -> Zernio (`zernio.com/api/v1`):** Deviated from initial `UniPost` spec after Step 0 feasibility check; Zernio implemented instead (`ZernioPublisher`), while retaining `SocialPublisher` interface for future swaps. Old Make.com / YouTube OAuth stays only in the separate `qnexus-frontend` workspace, not in `amaize-social-agents`.
2. **BullMQ + Redis -> In-process + SQLite Poller:** Skipped Redis/BullMQ queue infrastructure; built `PipelineRunnerService` DB poller (`pipeline-runner.service.ts`) as fallback.
3. **FFmpeg Audio/Subtitles Skipped (`edge-tts`/Piper + Groq Whisper):** Implemented silent video (`anullsrc`) + text slide overlays only; real voiceover TTS and Whisper captions were skipped.
4. **7 Backend Agents vs 6 Ring Nodes:** Backend implemented 7 agents (`BrandIntake`, `Strategist`, `Copywriter`, `VideoProducer`, `QA`, `Publisher`, `Engage`), while the Orbit UI ring merges `Strategist` + `Copywriter` under `"2 Content"` and merges `QA` into `"4 Scheduler"`.
5. **Auth Guard Deferred:** Backend `AuthModule` / `APP_GUARD` skipped per instruction to keep login optional for now; only client-side `/login` preview exists.
6. **Onboarding Fields Kept UI-Only:** Added `postingFrequency`, `1:1`/`16:9` formats, `"Auto-post (Trusted)"`, `"Monitor only"`, `"AI Voice + Captions"`, `Facebook` channel chip, and `website` field to UI/DB without implementing their execution logic.
7. **S3 Storage Abstraction Stubbed:** Defined abstract `StorageService`, implemented only `LocalStorageService` (no S3 provider exists).
8. **Website URL Scan & Analytics Loop:** Not started despite being listed in onboarding/Blaze expectations and unused `DEPARTMENTS[7]` (`"Results · Views, reach"`).

---

## 12. TOP 10 THINGS YOU WOULD FIX FIRST

1. Implement real backend admin authentication (`AuthModule` + global `APP_GUARD` + HTTP-only JWT cookie) and fail-closed `ZERNIO_WEBHOOK_SECRET` verification (reject requests when secret is missing).
2. Add `GOOGLE_DRIVE_API_KEY` to `backend/.env` (plus `ZERNIO_WEBHOOK_SECRET` and `BACKEND_PUBLIC_URL`) and test real Drive import + webhook delivery end-to-end.
3. Fix `/api/social/callback` redirect target (`${frontendBase}/setup?companyId=...`) and surface `?connected` / `?connect_error` banners cleanly inside `frontend/app/setup/page.tsx`.
4. Implement real voiceover audio (`edge-tts` or OpenAI/Groq TTS + Whisper SRT burn-in) OR remove/honestly label `"Text Captions Only"` until TTS ships instead of silently generating `anullsrc`.
5. Wire `BrandIntakeAgent` + `FfmpegVideoService` to actually support uploaded `AssetType.video` clips and `BrandProfile.format` (`9:16`, `1:1`, `16:9`), or hide unsupported formats in `/setup`.
6. Fix `QaAgent` guardrail filter (`!t.startsWith('no ')` breaks `"No hard sell"`), fail QA when `videoPath` is missing, and remove stale `"Step 5"` strings.
7. Persist `channels` cleanly in `BrandProfile`, add Facebook OAuth button + Facebook caption field (or remove Facebook from `CHANNEL_OPTIONS`), and restrict `Publisher` to the company's selected target channels.
8. Add stale-lock recovery to `PipelineRunnerService` (timeout stale `AgentLog.status = started` rows on boot/poll) and replace in-memory `EngageService.sendingLock` with a DB lock column.
9. Either wire `"Auto-post (Trusted)"`, `"Monitor only"`, `postingFrequency` cron, and automatic `/engage` comment sync, or remove those misleading toggles from `/setup`.
10. Clean up git state (commit split `backend/` + `frontend/`, delete 6 unused legacy UI components + `public/agent-layer.html`, strip hardcoded `"Make.com"`/`"amAIze"` fallbacks in `orbitData.ts`).
