"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import {
  API_BASE_URL,
  CompanyDto,
  PostDto,
  approvePost,
  getCompany,
  getPost,
  rejectPost,
  retryPost,
  updatePostCaptions,
} from "@/lib/api";

type PlatformTab = "youtube" | "instagram" | "linkedin";

function defaultScheduleDateTime(preferredTime?: string): string {
  const [hhStr, mmStr] = (preferredTime || "18:00").split(":");
  const hh = Number(hhStr) || 18;
  const mm = Number(mmStr) || 0;
  const d = new Date();
  d.setHours(hh, mm, 0, 0);
  if (d.getTime() <= Date.now() + 10 * 60_000) {
    d.setDate(d.getDate() + 1);
  }
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function PostStudioEditor({
  post,
  company,
  onPostUpdated,
}: {
  post: PostDto;
  company: CompanyDto | null;
  onPostUpdated: (next: PostDto) => void;
}) {
  const [platform, setPlatform] = useState<PlatformTab>("youtube");
  const [captions, setCaptions] = useState({
    youtube: post.captions?.youtube || "",
    instagram: post.captions?.instagram || "",
    linkedin: post.captions?.linkedin || "",
  });
  const [publishMode, setPublishMode] = useState<"now" | "schedule">("now");
  const [scheduleInput, setScheduleInput] = useState(() =>
    defaultScheduleDateTime(company?.brandProfile?.preferredTime)
  );
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<
    "copywriter" | "video_producer"
  >("copywriter");
  const [feedback, setFeedback] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const isDirty =
    captions.youtube !== (post.captions?.youtube || "") ||
    captions.instagram !== (post.captions?.instagram || "") ||
    captions.linkedin !== (post.captions?.linkedin || "");

  const scriptJson = (post.script || {}) as Record<string, unknown>;
  const copy = scriptJson.copy as
    | {
      title?: string;
      hook?: string;
      voiceoverScript?: string;
      slides?: Array<{
        index: number;
        headline: string;
        body: string;
        durationSec: number;
      }>;
      hashtags?: string[];
    }
    | undefined;
  const video = scriptJson.video as
    | { note?: string; width?: number; height?: number; durationSec?: number }
    | undefined;
  const qa = scriptJson.qa as
    | {
      passed?: boolean;
      recommendedSlotIst?: string;
      warnings?: string[];
      checks?: Array<{ name: string; ok: boolean; detail: string }>;
    }
    | undefined;
  const qaFailedChecks = (qa?.checks || []).filter((c) => !c.ok);
  const qaWarnings = qa?.warnings || [];

  const videoSrc = post.videoPath
    ? post.videoPath.startsWith("http")
      ? post.videoPath
      : `${API_BASE_URL}${post.videoPath}`
    : null;

  const handleSaveCaptions = async () => {
    setError("");
    setNotice("");
    if (
      !captions.youtube.trim() ||
      !captions.instagram.trim() ||
      !captions.linkedin.trim()
    ) {
      setError("All three platform captions are required.");
      return;
    }
    setBusy(true);
    try {
      const updated = await updatePostCaptions(post.id, captions);
      onPostUpdated(updated);
      setNotice("Captions saved cleanly.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save captions");
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    setError("");
    setNotice("");
    let scheduledIso: string | undefined;
    if (publishMode === "schedule") {
      if (!scheduleInput) {
        setError("Pick a future date and time to schedule.");
        return;
      }
      scheduledIso = `${scheduleInput}:00+05:30`;
      const parsed = new Date(scheduledIso);
      if (
        Number.isNaN(parsed.getTime()) ||
        parsed.getTime() <= Date.now() + 60_000
      ) {
        setError("Scheduled time must be at least 1 minute in the future.");
        return;
      }
    }

    setBusy(true);
    try {
      if (isDirty) {
        await updatePostCaptions(post.id, captions);
      }
      const updated = await approvePost(post.id, {
        note:
          publishMode === "schedule"
            ? `Approved & scheduled (${scheduledIso})`
            : "Approved for immediate publish",
        publishMode,
        scheduledFor: scheduledIso,
        timezone: "Asia/Kolkata",
      });
      onPostUpdated(updated);
      setNotice(
        publishMode === "schedule"
          ? "Post approved & queued for scheduled publish!"
          : "Post approved & publishing now via Zernio!"
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to approve post");
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async () => {
    setError("");
    setNotice("");
    if (feedback.trim().length < 2) {
      setError("Write a short instruction so the agent knows what to fix.");
      return;
    }
    setBusy(true);
    try {
      const updated = await rejectPost(post.id, rejectTarget, feedback.trim());
      onPostUpdated(updated);
      setRejectOpen(false);
      setFeedback("");
      setNotice(
        `Sent back to ${rejectTarget === "copywriter" ? "Copywriter" : "VideoProducer"
        }. Re-running now...`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reject post");
    } finally {
      setBusy(false);
    }
  };

  const handleRetry = async () => {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      const updated = await retryPost(post.id);
      onPostUpdated(updated);
      setNotice("Retrying failed step...");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to retry post");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="studio-grid">
      <div className="studio-card">
        <p className="studio-sec-title">Rendered 9:16 Video</p>
        {videoSrc ? (
          <div className="studio-video-wrap">
            <video src={videoSrc} controls playsInline preload="metadata" />
          </div>
        ) : (
          <div className="eng-empty">
            Video is still rendering or in storyboard mode.
          </div>
        )}
        {video?.note && <p className="fhint">{video.note}</p>}

        {copy?.voiceoverScript && (
          <div>
            <p className="studio-sec-title" style={{ marginBottom: "6px" }}>
              Voiceover Script
            </p>
            <p
              style={{
                margin: 0,
                fontSize: "12.5px",
                color: "#e2d4f4",
                lineHeight: 1.5,
              }}
            >
              {copy.voiceoverScript}
            </p>
          </div>
        )}

        {Array.isArray(copy?.slides) && copy.slides.length > 0 && (
          <div className="studio-scene-list">
            <p className="studio-sec-title">Scenes ({copy.slides.length})</p>
            {copy.slides.map((s) => (
              <div key={s.index} className="studio-scene">
                <b>
                  <span>
                    {s.index}. {s.headline}
                  </span>
                  <span style={{ color: "#fbbf24" }}>{s.durationSec}s</span>
                </b>
                <p>{s.body}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="studio-card">
        {copy?.hook && (
          <div className="apr-summary-pill">
            <b>{copy.title || post.topic}</b>
            <small>{copy.hook}</small>
            {copy.hashtags && copy.hashtags.length > 0 && (
              <div className="apr-tags">{copy.hashtags.join(" ")}</div>
            )}
          </div>
        )}

        {qa && (qa.passed === false || qaWarnings.length > 0) && (
          <div className="qa-warn" role="alert">
            <b>
              QA {qa.passed === false ? "found problems" : "notes"} — review before approving
            </b>
            <ul>
              {qaFailedChecks.map((c) => (
                <li key={c.name}>{c.name.replace(/_/g, " ")}: {c.detail}</li>
              ))}
              {qaWarnings.map((w, i) => (
                <li key={`w${i}`}>{w}</li>
              ))}
            </ul>
          </div>
        )}
        <div>
          <p className="studio-sec-title" style={{ marginBottom: "8px" }}>
            Platform Captions ({qa?.recommendedSlotIst || "18:00 IST"})
          </p>
          <div className="apr-tabs" role="tablist">
            {(
              [
                { id: "youtube", label: "YouTube", color: "#ff4458" },
                { id: "instagram", label: "Instagram", color: "#ff6b9d" },
                { id: "linkedin", label: "LinkedIn", color: "#60a5fa" },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={platform === tab.id}
                className={`apr-tab${platform === tab.id ? " on" : ""}`}
                style={{ "--tc": tab.color } as React.CSSProperties}
                onClick={() => setPlatform(tab.id)}
              >
                <i />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="apr-cap-head" style={{ marginBottom: "6px" }}>
            <label
              htmlFor="studioCaptionInput"
              style={{ fontSize: "12px", color: "var(--mu)" }}
            >
              {platform.charAt(0).toUpperCase() + platform.slice(1)} Caption
            </label>
            <small style={{ color: "var(--mu)" }}>
              {captions[platform].length} chars
            </small>
          </div>
          <textarea
            id="studioCaptionInput"
            className="studio-textarea"
            rows={7}
            value={captions[platform]}
            onChange={(e) => {
              setNotice("");
              const val = e.target.value;
              setCaptions((prev) => ({ ...prev, [platform]: val }));
            }}
          />
          <div className="apr-edit-row" style={{ marginTop: "8px" }}>
            <button
              type="button"
              className="btn-save-cap"
              disabled={!isDirty || busy}
              onClick={() => void handleSaveCaptions()}
            >
              {busy ? "Saving..." : "Save caption edits"}
            </button>
            {isDirty && <span className="fhint">Unsaved edits</span>}
          </div>
        </div>

        <div className="apr-publish-mode">
          <p className="studio-sec-title" style={{ marginBottom: "8px" }}>
            When to publish
          </p>
          <div className="chips">
            <button
              type="button"
              className={`chip${publishMode === "now" ? " on" : ""}`}
              onClick={() => {
                setError("");
                setPublishMode("now");
              }}
            >
              ⚡ Post Now (Turant)
            </button>
            <button
              type="button"
              className={`chip${publishMode === "schedule" ? " on" : ""}`}
              onClick={() => {
                setError("");
                setPublishMode("schedule");
              }}
            >
              🕒 Schedule (IST)
            </button>
          </div>
          {publishMode === "schedule" && (
            <div className="apr-sched-row">
              <label htmlFor="studioSchedInput">
                Publish Date &amp; Time (IST)
              </label>
              <input
                id="studioSchedInput"
                type="datetime-local"
                className="fin"
                value={scheduleInput}
                onChange={(e) => setScheduleInput(e.target.value)}
              />
            </div>
          )}
        </div>

        {rejectOpen && (
          <div className="apr-reject-box">
            <div className="chips">
              <button
                type="button"
                className={`chip${rejectTarget === "copywriter" ? " on" : ""}`}
                onClick={() => setRejectTarget("copywriter")}
              >
                Fix text (Copywriter only)
              </button>
              <button
                type="button"
                className={`chip${rejectTarget === "video_producer" ? " on" : ""
                  }`}
                onClick={() => setRejectTarget("video_producer")}
              >
                Fix video (VideoProducer only)
              </button>
            </div>
            <div className="drive-row" style={{ marginTop: "8px" }}>
              <input
                type="text"
                className="fin"
                placeholder={
                  rejectTarget === "copywriter"
                    ? "e.g. Make hook punchier, shorter CTA"
                    : "e.g. Slow down slide pacing or swap photo order"
                }
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
              />
              <button
                type="button"
                className="btn-rej-send"
                disabled={busy}
                onClick={() => void handleReject()}
              >
                Re-run Agent
              </button>
            </div>
          </div>
        )}

        {post.error && <p className="login-err">{post.error}</p>}
        {error && <p className="login-err">{error}</p>}
        {notice && <p className="fhint-ok">{notice}</p>}

        {post.publishedUrls && Object.keys(post.publishedUrls).length > 0 && (
          <div className="pub-links">
            <b>Live Published Links</b>
            <div className="chips">
              {Object.entries(post.publishedUrls).map(([plat, url]) => (
                <a
                  key={plat}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="chip on"
                >
                  ↗ Watch on {plat}
                </a>
              ))}
            </div>
          </div>
        )}

        <div className="studio-actions-bar">
          {post.status === "failed" ? (
            <>
              <button
                type="button"
                className="btn-ghost"
                disabled={busy}
                onClick={() => setRejectOpen((v) => !v)}
              >
                {rejectOpen ? "Hide revision" : "Revise with feedback"}
              </button>
              <button
                type="button"
                className="studio-btn-primary"
                disabled={busy}
                onClick={() => void handleRetry()}
              >
                {busy ? "Retrying..." : "Retry Failed Step ↻"}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="btn-ghost"
                disabled={
                  busy ||
                  post.status === "published" ||
                  post.status === "publishing"
                }
                onClick={() => setRejectOpen((v) => !v)}
              >
                {rejectOpen ? "Hide reject" : "Reject & fix"}
              </button>
              <button
                type="button"
                className="studio-btn-green"
                disabled={busy || post.status !== "pending_approval"}
                onClick={() => void handleApprove()}
              >
                {post.status === "published"
                  ? "Published Live ✓"
                  : post.status === "approved" || post.status === "publishing"
                    ? "Publishing..."
                    : busy
                      ? "Sending..."
                      : publishMode === "schedule"
                        ? "Approve & Schedule ✓"
                        : "Approve & Post Now ✓"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PostStudioPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const [post, setPost] = useState<PostDto | null>(null);
  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPost(id)
      .then(async (p) => {
        if (cancelled) return;
        setPost(p);
        try {
          const co = await getCompany(p.companyId);
          if (!cancelled) setCompany(co);
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadErr(
            err instanceof Error ? err.message : "Could not load post"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [id]);

  useEffect(() => {
    if (!post) return;
    const active = ["planned", "written", "rendering", "publishing", "approved"].includes(
      post.status
    );
    if (!active) return;

    const timer = setInterval(async () => {
      try {
        const fresh = await getPost(post.id);
        setPost(fresh);
      } catch {
        // ignore transient poll error
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [post]);

  return (
    <div className="studio-shell">
      <div className="studio-topbar">
        <div className="studio-topbar-l">
          <Link href="/" className="studio-back">
            ← Back to Orbit
          </Link>
          <div>
            <h1 className="studio-title">Post Studio &amp; Approval</h1>
            <p className="studio-sub">
              {company?.name || "Workspace"} ·{" "}
              {post?.topic || "Loading post details..."}
            </p>
          </div>
        </div>
        <div className="studio-topbar-r">
          {post && (
            <span
              className={`pill ${post.status === "published"
                ? "live-db"
                : post.status === "failed"
                  ? "quota-block"
                  : "quota-warn"
                }`}
            >
              {post.status.replace("_", " ")}
            </span>
          )}
          {company && (
            <Link
              href={`/engage?companyId=${encodeURIComponent(company.id)}`}
              className="pill eng-pill"
              style={{ textDecoration: "none" }}
            >
              💬 Comments Inbox
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="studio-card">
          <p className="fhint">Loading rendered video and captions...</p>
        </div>
      ) : loadErr || !post ? (
        <div className="studio-card">
          <p className="login-err">{loadErr || "Post not found"}</p>
        </div>
      ) : (
        <PostStudioEditor
          key={`${post.id}-${post.updatedAt}-${post.status}`}
          post={post}
          company={company}
          onPostUpdated={setPost}
        />
      )}
    </div>
  );
}
