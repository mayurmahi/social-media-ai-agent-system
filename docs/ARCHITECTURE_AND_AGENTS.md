# Architecture, Database & 6-Agent Pipeline

This document explains how data flows through **amAIze Orbit**—from company onboarding to video generation, approval, publishing, and comment engagement.

---

## 1. High-Level System Architecture

```text
  Next.js UI (port 3000)
  ├── /login          -> POST /api/auth/login (sets HttpOnly orbit_session cookie)
  ├── /setup          -> Companies CRUD, URL Autofill, Asset Uploads, Zernio OAuth
  ├── /               -> OrbitDashboard (live 6-agent ring polling Post + AgentLogs)
  ├── /posts/[id]     -> Post Studio (MP4 preview, edit captions, approve/reject/schedule)
  ├── /calendar       -> IST calendar view & date-targeted generation
  ├── /engage         -> Viewer comments inbox (10-min auto-sync + manual sync + delete)
  └── /analytics      -> DB counts + clearly labeled sample performance breakdown
         │
         │ HTTP (credentials: "include")
         ▼
  NestJS Backend (port 4000, global prefix /api)
  ├── AuthGuard & AuthController
  ├── CompaniesModule   (CompaniesService, AutofillService)
  ├── MediaModule       (StorageService, DriveService, FfmpegVideoService, tts.ts)
  ├── AgentsModule      (6 Pipeline Agents + EngageAgent + GroqClientService)
  ├── OrchestratorModule(PostsController, PostsService, PipelineRunnerService)
  ├── PublishingModule  (SocialController, ZernioPublisherService)
  ├── EngageModule      (EngageController, EngageService)
  └── AutopilotModule   (AutopilotService, autopilot.rules.ts)
         │
         ├── SQLite (Prisma ORM: backend/prisma/dev.db)
         ├── Local File Storage (backend/storage/<companyId>/)
         └── External APIs: Groq, Zernio v1, Google Drive, Pollinations.ai
```

---

## 2. Database Schema (`backend/prisma/schema.prisma`)

Every business table scopes records directly (or via `Post`) to `Company.id` with cascading deletes:

| Model | Purpose | Key Fields |
| --- | --- | --- |
| `Company` | Tenant/client organization | `id`, `name`, `website`, `industry`, `zernioProfileId` |
| `BrandProfile` | 1:1 brand kit & automation settings | `tone` (JSON), `language`, `colors` (JSON), `usp`, `audience`, `products`, `postingFrequency`, `preferredTime`, `format`, `cta`, `watermark`, `videoGate`, `replyGate`, `voiceover`, `guard` |
| `CompanyAsset` | Uploaded logos, images, videos & Drive links | `companyId`, `type` (`logo \| image \| video \| drive_link`), `urlOrPath`, `filename`, `mimeType` |
| `SocialAccount` | Connected channels per company | `companyId`, `platform`, `provider` (`zernio`), `externalProfileId`, `externalAccountId`, `status` |
| `Post` | Content item traversing the pipeline | `companyId`, `status` (`PostStatus`), `topic`, `script` (JSON), `captions` (JSON), `videoPath`, `approvalNote`, `rejectTarget`, `publishedUrls` (JSON), `externalPostId`, `dispatchLockId` (`@unique`), `error`, `scheduledFor` |
| `AgentLog` | Execution audit trail per post & agent | `postId`, `agent`, `input` (JSON), `output` (JSON), `status` (`started \| completed \| failed \| skipped`), `durationMs`, `error` |
| `CommentReply` | Synced viewer comments & AI replies | `companyId`, `externalAccountId`, `externalPostId`, `externalCommentId` (`@unique`), `platform`, `commentText`, `draftReply`, `status` (`pending_approval \| replied \| ignored \| failed`), `externalReplyId`, `repliedAt` |

---

## 3. Post State Machine & Selective Reject Routing

`PostStatus` enum values:
`planned` → `written` → `rendering` → `pending_approval` → `approved` → `publishing` → `published` (or `failed` / `rejected`).

```text
  POST /api/posts/generate
         │
         ▼
    [ planned ] ──(BrandIntake -> Strategist -> Copywriter)──▶ [ written ]
                                                                   │
                                                            (VideoProducer)
                                                                   ▼
  ┌── reject(target="copywriter") ◀── [ pending_approval ] ◀──(QA)─ [ rendering ]
  │                                          │
  │                                  approve / Autopilot
  │                                          ▼
  └──▶ re-runs Copywriter+Video+QA      [ approved ]
                                             │
  reject(target="video_producer") ────▶ re-runs VideoProducer + QA only
                                             │
                                      Atomic Lock (`dispatchLockId`)
                                             ▼
                                      [ publishing ] ──(Publisher)──▶ [ published ]
                                                                    └─▶ [ failed ]
```

### Idempotency & Concurrency Safety
- `PipelineRunnerService` processes jobs asynchronously in memory + polls SQLite on an interval (`DISABLE_PIPELINE_POLLER=true` disables polling in tests).
- Before publishing, `PipelineRunnerService` performs an atomic `updateMany` conditioned on `status = approved` and sets a unique `dispatchLockId`. Concurrent approve clicks or restarts cannot publish the same post twice.
- On startup, `AutopilotService.onModuleInit()` resumes posts stuck in `planned`, `written`, or `rendering` (intentionally skipping `publishing` so in-flight network requests never duplicate).

---

## 4. The Agents (`backend/src/agents/`)

All agent inputs and outputs are validated with **Zod** schemas defined in `agent.schemas.ts` (and `engage.agent.ts`).

| # | Agent | File | Input / Output | External Tool / Behavior |
| --- | --- | --- | --- | --- |
| 1 | **BrandIntake** | `brand-intake.agent.ts` | Reads `Company`, `BrandProfile`, `CompanyAsset` -> outputs `BrandBrief` | Prisma only |
| 2 | **Strategist** | `strategist.agent.ts` | `BrandBrief` + up to 10 `recentTopics` -> `topic`, `angle`, `format`, `hookIdea` | Groq JSON mode (`GroqClientService`); falls back to deterministic topic if `GROQ_API_KEY` is missing |
| 3 | **Copywriter** | `copywriter.agent.ts` | `BrandBrief` + `StrategistOutput` + optional `feedback` -> `title`, `hook`, 3–5 `slides`, `voiceoverScript`, `cta`, `hashtags`, platform `captions` (`youtube`, `instagram`, `linkedin`) | Groq JSON mode (`temperature: 0.25`, retries once on malformed JSON) |
| 4 | **VideoProducer** | `video-producer.agent.ts` | `BrandBrief` + `CopywriterOutput` + `feedback` -> `videoPath`, `durationSec`, `width: 1080`, `height: 1920`, `scenes` | Calls `FfmpegVideoService` (`libx264`, `-preset veryfast`, `aac`) |
| 5 | **QA** | `qa.agent.ts` | `BrandBrief` + `CopywriterOutput` + `VideoProducerOutput` -> `passed`, `checks[]`, `warnings[]`, `recommendedSlotIst` | Deterministic validation (caption lengths, hashtag count 3–15, script bounds, MP4 readiness, tones) |
| 6 | **Publisher** | `publisher.agent.ts` | `Post` + `SocialAccount[]` -> `externalPostId`, `publishedUrls` | Checks monthly quota (`MONTHLY_POST_LIMIT`), uploads MP4 & publishes via `SocialPublisher` (`ZernioPublisherService`) |
| 7 | **Engage** | `engage.agent.ts` | `BrandBrief` + viewer comment + post context -> `reply` (`<= 480` chars) | Groq JSON mode (`temperature: 0.3`), triggered by `EngageService` |

---

## 5. Video Pipeline (`FfmpegVideoService`)

Located in `backend/src/media/ffmpeg-video.service.ts`:
1. **Asset resolution:** Uses uploaded company images from `backend/storage/<companyId>/`.
2. **Zero-image fallback:** If a company has no uploaded images (`imageUrls` empty), `generateAiSlideVisuals()` fetches 9:16 AI visuals from `https://image.pollinations.ai/prompt/...` in parallel (`timeout: 25s`), falling back gracefully to brand color backdrop if unreachable.
3. **Framing:** Splits each image into a dark blurred 1080x1920 background (`gblur=sigma=28`) + a centered, uncropped foreground image with subtle Ken Burns zoom (`zoompan`), plus a bottom dark overlay box (`0x0b0518@0.82`) with wrapped headline & body text and optional watermark logo.
4. **Voiceover (`backend/src/media/tts.ts`):** When `voiceover` includes `"voice"`, calls `python -m edge_tts` (`hi-IN-SwaraNeural` for Hindi, `en-IN-NeerjaNeural` for English) per slide so speech stays synchronized with slide transitions. Falls back to silent stereo track (`anullsrc`) if `edge-tts` fails.

---

## 6. Autopilot & Engage Background Loops

- **Engage Auto-Sync (`EngageService`):**
  - Runs 15 seconds after startup and then every **10 minutes** (`syncAllCompanies()`), disabled only when `NODE_ENV=test` or `DISABLE_ENGAGE_POLLER=true`.
  - Queries Zernio `/inbox/comments` plus the latest 10 published YouTube video IDs from `Post.publishedUrls` (as a fallback when Zernio's inbox list lags).
  - Deduplicates by `externalCommentId`, drafts a reply via `EngageAgent`, creates `CommentReply`, and immediately sends the reply via `approveAndSend()`.
  - The `/engage` frontend also triggers a background list refresh every 30s and a client-side auto-sync every 10 minutes while open.
- **Autopilot (`AutopilotService`):**
  - Enabled only when `AUTOPILOT_ENABLED=true`.
  - Every `AUTOPILOT_INTERVAL_MIN` minutes (default `10`), plans upcoming slots from `postingFrequency`/`preferredTime`, auto-approves posts matching `videoGate` rules (`autopilot.rules.ts`), syncs comments if `replyGate` allows, and refreshes post metrics.
