# Operator & Demo Guide

This guide explains how a non-technical operator or team member uses **amAIze Orbit** day to day.

---

## 1. Sign In (`/login`)

1. Open `http://localhost:3000`. If authentication is enabled (`ADMIN_PASSWORD` set in `backend/.env`), you will be directed to `/login`.
2. Enter your configured `ADMIN_USERNAME` and `ADMIN_PASSWORD` and click **Sign in →**.
3. If no companies exist yet, you are taken directly to **Company settings** (`/setup?mode=first`); otherwise, you land on the **Orbit** dashboard (`/`).

---

## 2. Onboard or Edit a Company (`/setup`)

1. Open **Account → Company settings** (or visit `/setup`).
2. **Quick Website Autofill:** Enter the company's website URL and click **Autofill** — the system scans the homepage and pre-fills company name, industry, USP, tones, and colors.
3. **Brand Profile & Guardrails:**
   - Fill **Company name**, **Industry**, **USP**, **Target audience**, **Products/services**, and **CTA**.
   - Select **Language**, **Tones** (multi-select), **Format**, **Voiceover mode**, **Posting frequency**, and **Preferred time (IST)**.
   - Add **Guardrails** (things AI must never claim).
4. **Media Assets:**
   - Upload a **Logo** (shown in the app header and as an optional video watermark).
   - Upload **Images** (3–10 clean product/project photos give the best 9:16 reel results) or paste a public Google Drive folder link and click **Import**.
5. **Connect Social Accounts:**
   - Click **Connect YouTube**, **Instagram**, or **LinkedIn** to authorize that company's channel via Zernio OAuth.
   - Each company keeps its own isolated Zernio profile and connected accounts.
6. Click **Save company**.

---

## 3. Generate & Monitor Posts on Orbit (`/`)

1. Use the top **Account** menu (or `/setup` selector) to ensure the desired active company is selected.
2. Click **Generate new post** (with an optional topic hint or immediate default).
3. Watch the live 6-agent ring progress in real time:
   - **Brand voice** → **Content** (Groq) → **Video** (FFmpeg) → **Scheduler** (QA) → **Publisher** (waits for `You`) → **Engage**.
4. Click any agent node on the ring to inspect its live logs and outputs in the right-hand **Agent in focus** panel.
5. Once QA finishes, the post enters **Pending approval** (`pending_approval`).

---

## 4. Review, Edit, Schedule & Publish (`/posts/[id]`)

Open a post from Orbit or **Post studio**:
1. **Preview Video:** Play the rendered `1080x1920` 9:16 MP4 reel on the left.
2. **Edit Captions & Time:** Tweak the **YouTube**, **Instagram**, or **LinkedIn** caption text and choose a future IST time (or leave immediate).
3. **Reject with Targeted Re-run (optional):**
   - If the script/text needs changes, choose **Fix script/captions** (`copywriter`) and write feedback — re-runs Copywriter → VideoProducer → QA.
   - If only pacing/visual order needs changes, choose **Re-render video** (`video_producer`) — re-runs only VideoProducer → QA without regenerating text.
4. **Approve & Publish:** Click **Approve & publish** (or **Post now** from Orbit). The post locks atomically (`dispatchLockId`) and publishes via Zernio. Live platform URLs appear once published.

---

## 5. Content Calendar (`/calendar`)

- View all planned, pending, published, and failed posts in **IST**.
- Filter by status chips (`All`, `Pending OK`, `Published`, `Failed`), switch months, or click **`+`** on any future date to generate a post scheduled for that day.

---

## 6. Engage Inbox (`/engage`)

- **Auto-Sync (every 10 min) + Auto-Reply:** The backend automatically checks connected posts every 10 minutes, drafts contextual brand-voiced replies via Groq, and posts replies automatically.
- **Manual Fetch:** Click **↻ Fetch new comments** anytime to sync immediately without waiting for the 10-minute interval. *(Note: newly posted YouTube comments can take 1–2 minutes to index in YouTube/Zernio APIs.)*
- **Manage Threads:** Filter by `All`, `Needs OK`, or `Replied`, inspect sent replies, manually approve/ignore pending drafts, or click **Delete** to remove an entry from the inbox.
