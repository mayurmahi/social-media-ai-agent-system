# API Reference & External Integrations

All backend endpoints are mounted under the `/api` global prefix (`http://localhost:4000/api`) with CORS enabled (`FRONTEND_URL`, `credentials: true`) and a global exception filter (`AllExceptionsFilter`) that redacts secret patterns from error responses.

---

## 1. Authentication (`AuthGuard` & `AuthController`)

Implemented in `backend/src/common/auth.ts`:
- **Activation rule:** Authentication is enforced globally **only when `ADMIN_PASSWORD` is non-empty** in `backend/.env`.
- **Session mechanism:** `POST /api/auth/login` verifies `username` (`ADMIN_USERNAME`, default `admin@amaize.in`) and `password` (`ADMIN_PASSWORD`) using `timingSafeEqual`, rate-limits after 10 failed attempts in 10 minutes (`429`), and sets an `httpOnly`, `sameSite: 'lax'` HMAC-signed cookie (`orbit_session`, 7-day TTL).
- **Public routes (bypass `AuthGuard`):**
  - `/api/auth/*`
  - `/api/health`
  - `/api/social/callback`
  - `/api/social/webhook` (independently authenticated by HMAC signature)
  - `/api/storage/*` (so Zernio & `<video>` tags can fetch media assets)

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/auth/login` | Validate admin credentials and set `orbit_session` cookie |
| `GET` | `/api/auth/logout` | Clear `orbit_session` cookie |

---

## 2. Health & Autopilot

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Runs `SELECT 1` on SQLite and returns service health JSON |
| `GET` | `/api/autopilot/status` | Returns `{ enabled, intervalMin }` from env |

---

## 3. Companies & Assets (`/api/companies`)

Implemented in `backend/src/companies/companies.controller.ts` & `companies.service.ts`:

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/companies/autofill` | Fetches a website URL (`AutofillService`) and extracts brand metadata (name, industry, USP, colors, tone) using HTML parsing + Groq |
| `GET` | `/api/companies` | Lists all companies with brand profiles, assets, social accounts, and post counts |
| `GET` | `/api/companies/:id` | Returns a single company with all relations |
| `POST` | `/api/companies` | Creates a company + `BrandProfile` (validated with Zod) |
| `PUT` | `/api/companies/:id` | Updates company details and `BrandProfile` |
| `POST` | `/api/companies/:id/assets` | Uploads `logo`, `image`, or `video` multipart files (`StorageService`) or saves a `drive_link` asset |
| `POST` | `/api/companies/:id/drive-import` | Imports image files from a public `"Anyone with the link"` Google Drive folder via `DriveService` |
| `DELETE` | `/api/companies/:id/assets/:assetId` | Deletes an asset record and removes the local file if applicable |

---

## 4. Posts & Pipeline Orchestrator (`/api/posts`)

Implemented in `backend/src/orchestrator/posts.controller.ts` & `posts.service.ts`:

| Method | Route | Purpose |
| --- | --- | --- |
| `POST` | `/api/posts/generate` | Creates a `Post` (`status: planned`) for `companyId` (optional `topicHint`, `scheduledFor`) and enqueues background pipeline execution |
| `GET` | `/api/posts?companyId=...` | Lists posts for a company with `AgentLog` records |
| `GET` | `/api/posts/calendar?companyId=...` | Returns calendar-formatted posts for a company |
| `GET` | `/api/posts/analytics?companyId=...` | Returns DB post/account counts and breakdowns (`PostsService`) |
| `GET` | `/api/posts/:id` | Fetches full post detail (script, captions, videoPath, QA output, agent logs) |
| `PUT` | `/api/posts/:id/captions` | Saves edited `youtube` / `instagram` / `linkedin` captions and optional `scheduledFor` |
| `POST` | `/api/posts/:id/approve` | Marks post `approved` (optional `scheduledFor` or immediate publish) and enqueues `PublisherAgent` |
| `POST` | `/api/posts/:id/reject` | Routes revision feedback (`target: "copywriter"` or `"video_producer"`) to re-run only the needed tail stages |
| `POST` | `/api/posts/:id/retry` | Re-enqueues a `failed` post |

---

## 5. Social Publishing & Webhooks (`/api/social`)

Implemented in `backend/src/publishing/social.controller.ts` & `zernio-publisher.service.ts`:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/social/accounts?companyId=...` | Syncs and returns connected `SocialAccount` rows for a company |
| `POST` | `/api/social/connect` | Creates/reuses a Zernio profile for `companyId` and returns an OAuth `authUrl` for `youtube`, `instagram`, or `linkedin` |
| `GET` | `/api/social/callback` | Public OAuth callback; syncs connected accounts into `SocialAccount` and redirects to `FRONTEND_URL/setup` or `/` |
| `GET` | `/api/social/usage` | Returns `{ monthCount, limit, nearLimit }` against `MONTHLY_POST_LIMIT` |
| `POST` | `/api/social/webhook` | Public webhook verified via HMAC (`ZERNIO_WEBHOOK_SECRET`, fail-closed if unset) |

---

## 6. Engage / Comment Inbox (`/api/engage`)

Implemented in `backend/src/engage/engage.controller.ts` & `engage.service.ts`:

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/engage/comments?companyId=...` | Lists stored `CommentReply` records ordered by status and newest first |
| `POST` | `/api/engage/sync` | Fetches viewer comments via Zernio `/inbox/comments` (+ recent published DB YouTube video IDs), generates Groq replies, and auto-sends them |
| `PUT` | `/api/engage/comments/:id` | Updates `draftReply` (when status is not `replied`) |
| `POST` | `/api/engage/comments/:id/approve` | Sends a pending/edited reply to Zernio with idempotency lock (`externalReplyId`) |
| `POST` | `/api/engage/comments/:id/ignore` | Marks an unreplied comment as `ignored` |
| `DELETE` | `/api/engage/comments/:id` | Deletes a `CommentReply` row from the Engage inbox |

---

## 7. Local Media Storage (`/api/storage`)

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/storage/:companyId/:filename` | Streams uploaded assets and rendered MP4 reels from `STORAGE_DIR` (publicly readable for `<video>` preview and Zernio media fetch) |

---

## 8. External Integrations Summary

1. **Zernio (`/api/v1`):**
   - Abstracted behind the `SocialPublisher` interface (`social-publisher.interface.ts`) so another provider can be swapped in without touching agents.
   - Manages multi-company isolation by creating one Zernio **Profile** per `Company` (`zernioProfileId`).
   - Video publishing requests a presigned upload URL (`POST /v1/media/presign`), uploads the local MP4, and publishes/schedules via `POST /v1/posts` with retry/backoff on `429`/`5xx`.
2. **Groq API (`GroqClientService`):**
   - Calls `https://api.groq.com/openai/v1/chat/completions` in JSON mode, cleans markdown/reasoning wrappers, validates against Zod schemas, and retries once after `1200ms` with validation feedback if JSON parsing fails.
3. **Google Drive (`DriveService`):**
   - Uses `GOOGLE_DRIVE_API_KEY` to list and download images from folders shared as `"Anyone with the link"`. Direct file upload in `/setup` works without this key.
4. **Pollinations.ai (Zero-Key Image Fallback):**
   - Used in `FfmpegVideoService` only when a company has 0 uploaded images, generating 9:16 vertical slide visuals without an API key.
