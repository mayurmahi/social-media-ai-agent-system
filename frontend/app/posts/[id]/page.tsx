"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  API_BASE_URL,
  CompanyDto,
  PostDto,
  approvePost,
  getCompany,
  getPost,
  getSocialUsage,
  listPosts,
  rejectPost,
  retryPost,
  updatePostCaptions,
  UsageQuotaDto,
} from "@/lib/api";

type PlatformTab = "youtube" | "instagram" | "linkedin";

/** "YYYY-MM-DDTHH:mm" in IST (the value is sent with +05:30). */
function toIstInput(at: number): string {
  return new Date(at + 5.5 * 3600_000).toISOString().slice(0, 16);
}

function defaultScheduleDateTime(preferredTime?: string): string {
  const today = toIstInput(Date.now()).slice(0, 10);
  let at = new Date(`${today}T${preferredTime || "18:00"}:00+05:30`).getTime();
  if (Number.isNaN(at)) at = new Date(`${today}T18:00:00+05:30`).getTime();
  if (at <= Date.now() + 10 * 60_000) at += 86400_000;
  return toIstInput(at);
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
  const [customOpen, setCustomOpen] = useState(false);
  const [plannedAt] = useState<number | null>(() => {
    const at = post.scheduledFor ? new Date(post.scheduledFor).getTime() : 0;
    return at > Date.now() + 60_000 ? at : null;
  });
  const [publishMode, setPublishMode] = useState<"now" | "schedule">(
    plannedAt ? "schedule" : "now"
  );
  const [scheduleInput, setScheduleInput] = useState(() =>
    plannedAt
      ? toIstInput(plannedAt)
      : defaultScheduleDateTime(company?.brandProfile?.preferredTime)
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
  const video = scriptJson.video as { note?: string } | undefined;
  const qa = scriptJson.qa as { recommendedSlotIst?: string } | undefined;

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

  const done = post.status === "published";

  return (
    <div className="studio">
      <div className="card">
        <div className="card-title">
          <span>Video preview</span>
        </div>
        <div className="phone">
          {videoSrc ? (
            <video src={videoSrc} controls playsInline preload="metadata" />
          ) : (
            <>
              <span className="tag">9:16 storyboard</span>
              <div className="hook">{copy?.title || post.topic || "Rendering..."}</div>
              <div className="scenes">
                {(copy?.slides || []).slice(0, 3).map((s) => (
                  <div key={s.index} className="scene">
                    <b>{s.durationSec}s</b>
                    <span>{s.headline}</span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
        {video?.note && (
          <p className="msg-hint" style={{ marginTop: "8px" }}>
            {video.note}
          </p>
        )}

        {post.logs && post.logs.length > 0 && (
          <div className="agent-log">
            {post.logs
              .filter((l) => l.agent !== "HumanReview")
              .slice(-5)
              .map((l) => (
                <div key={l.id}>
                  <span
                    className={`dot${l.status === "failed"
                      ? " bad"
                      : l.status === "started"
                        ? " warn"
                        : ""
                      }`}
                  />
                  <span>{l.agent}</span>
                  <time>
                    {l.durationMs ? `${(l.durationMs / 1000).toFixed(1)}s` : l.status}
                  </time>
                </div>
              ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="card-title">
          <span>
            Platform captions · {qa?.recommendedSlotIst || "18:00 IST"}
          </span>
        </div>

        <div className="seg" role="tablist">
          {(
            [
              { id: "youtube", label: "YouTube", color: "var(--a-content)" },
              { id: "instagram", label: "Instagram", color: "#d6368b" },
              { id: "linkedin", label: "LinkedIn", color: "#1f6fb5" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              aria-pressed={platform === tab.id}
              style={{ "--c": tab.color } as React.CSSProperties}
              onClick={() => setPlatform(tab.id)}
            >
              <i />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="cap-meta">
          <span style={{ textTransform: "capitalize" }}>{platform} caption</span>
          <span>{captions[platform].length} chars</span>
        </div>

        <textarea
          className="input"
          style={{ minHeight: "170px" }}
          aria-label="Caption"
          value={captions[platform]}
          onChange={(e) => {
            setNotice("");
            const val = e.target.value;
            setCaptions((prev) => ({ ...prev, [platform]: val }));
          }}
        />

        <div style={{ marginTop: "10px", display: "flex", gap: "8px", alignItems: "center" }}>
          <button
            type="button"
            className="btn sm"
            disabled={!isDirty || busy}
            onClick={() => void handleSaveCaptions()}
          >
            {busy ? "Saving..." : "Save caption edits"}
          </button>
          {isDirty && <span className="msg-hint">Unsaved edits</span>}
        </div>

        {!done && (
          <div className="publish-box">
            <div className="row" style={{ justifyContent: "space-between" }}>
              <span className="lbl">
                {publishMode === "schedule"
                  ? `Scheduled (IST): ${scheduleInput.replace("T", " ")}`
                  : `Immediate publish (${company?.brandProfile?.preferredTime || "18:00"} IST default)`}
              </span>
              <button
                type="button"
                className="btn sm"
                aria-expanded={customOpen}
                onClick={() => setCustomOpen((v) => !v)}
              >
                Change for this post (optional)
              </button>
            </div>
            {customOpen && (
              <div className="row">
                <div className="seg">
                  <button
                    type="button"
                    aria-pressed={publishMode === "now"}
                    onClick={() => {
                      setError("");
                      setPublishMode("now");
                    }}
                  >
                    Post now
                  </button>
                  <button
                    type="button"
                    aria-pressed={publishMode === "schedule"}
                    onClick={() => {
                      setError("");
                      setPublishMode("schedule");
                    }}
                  >
                    Schedule
                  </button>
                </div>
                {publishMode === "schedule" && (
                  <input
                    className="input"
                    type="datetime-local"
                    style={{ width: "auto" }}
                    value={scheduleInput}
                    onChange={(e) => setScheduleInput(e.target.value)}
                    aria-label="Schedule time (IST)"
                  />
                )}
              </div>
            )}
          </div>
        )}

        {rejectOpen && (
          <div className="publish-box" style={{ marginTop: "12px" }}>
            <div className="chips">
              <button
                type="button"
                className="chip"
                aria-pressed={rejectTarget === "copywriter"}
                onClick={() => setRejectTarget("copywriter")}
              >
                Fix text (Copywriter only)
              </button>
              <button
                type="button"
                className="chip"
                aria-pressed={rejectTarget === "video_producer"}
                onClick={() => setRejectTarget("video_producer")}
              >
                Fix video (VideoProducer only)
              </button>
            </div>
            <div style={{ display: "flex", gap: "8px" }}>
              <input
                type="text"
                className="input"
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
                className="btn bad sm"
                disabled={busy}
                onClick={() => void handleReject()}
              >
                Re-run Agent
              </button>
            </div>
          </div>
        )}

        {post.error && (
          <p className="msg-err" style={{ marginTop: "10px" }}>
            {post.error}
          </p>
        )}
        {error && (
          <p className="msg-err" style={{ marginTop: "10px" }}>
            {error}
          </p>
        )}
        {notice && (
          <p className="msg-ok" style={{ marginTop: "10px" }}>
            {notice}
          </p>
        )}

        {post.publishedUrls && Object.keys(post.publishedUrls).length > 0 && (
          <div className="chips" style={{ marginTop: "12px" }}>
            {Object.entries(post.publishedUrls).map(([plat, url]) => (
              <a
                key={plat}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn sm ok"
              >
                ↗ Watch on {plat}
              </a>
            ))}
          </div>
        )}

        <div className="approve-bar">
          {post.status === "failed" ? (
            <>
              <button
                type="button"
                className="btn"
                disabled={busy}
                onClick={() => setRejectOpen((v) => !v)}
              >
                {rejectOpen ? "Hide revision" : "Revise with feedback"}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={busy}
                onClick={() => void handleRetry()}
              >
                {busy ? "Retrying..." : "Retry failed step ↻"}
              </button>
            </>
          ) : done ? (
            <p className="msg-hint">
              Published {new Date(post.updatedAt).toLocaleDateString("en-GB")}.
            </p>
          ) : (
            <>
              <button
                type="button"
                className="btn"
                disabled={busy || post.status === "publishing"}
                onClick={() => setRejectOpen((v) => !v)}
              >
                {rejectOpen ? "Hide reject" : "Reject & fix"}
              </button>
              <button
                type="button"
                className="btn ok"
                disabled={busy || post.status !== "pending_approval"}
                onClick={() => void handleApprove()}
              >
                {post.status === "approved" || post.status === "publishing"
                  ? "Publishing..."
                  : busy
                    ? "Sending..."
                    : publishMode === "schedule"
                      ? "Approve & schedule ✓"
                      : "Approve & post now ✓"}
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
  const router = useRouter();
  const [post, setPost] = useState<PostDto | null>(null);
  const [recentPosts, setRecentPosts] = useState<PostDto[]>([]);
  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    getPost(id)
      .then(async (p) => {
        if (cancelled) return;
        setPost(p);
        try {
          const [co, list, usage] = await Promise.all([
            getCompany(p.companyId),
            listPosts(p.companyId),
            getSocialUsage().catch(() => null),
          ]);
          if (!cancelled) {
            setCompany(co);
            setRecentPosts(list);
            setUsageQuota(usage);
          }
        } catch {
          // ignore
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setLoadErr(err instanceof Error ? err.message : "Could not load post");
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
    const active = [
      "planned",
      "written",
      "rendering",
      "publishing",
      "approved",
    ].includes(post.status);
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

  const logoAsset = company?.assets.find((a) => a.type === "logo");

  return (
    <div className="wrap">
      <AppHeader
        active="post-studio"
        companyId={company?.id || post?.companyId}
        companyName={company?.name}
        logoUrl={logoAsset?.urlOrPath}
        postIdForStudio={post?.id}
        usageQuota={usageQuota}
      />

      <div className="page-head">
        <div>
          <h2>Post studio</h2>
          <p>{post?.topic || "Review the video and captions, then approve to publish."}</p>
        </div>
        <div className="actions">
          {post && (
            <span
              className={`badge ${post.status === "published"
                ? "ok"
                : post.status === "failed"
                  ? "bad"
                  : "warn"
                }`}
            >
              {post.status.replace("_", " ")}
            </span>
          )}
          <Link href="/calendar" className="btn sm">
            Calendar
          </Link>
        </div>
      </div>

      {recentPosts.length > 1 && (
        <div className="picker">
          <select
            className="input"
            aria-label="Choose post"
            style={{ maxWidth: "460px" }}
            value={post?.id || id}
            onChange={(e) => router.push(`/posts/${encodeURIComponent(e.target.value)}`)}
          >
            {recentPosts.map((item) => (
              <option key={item.id} value={item.id}>
                {item.status.replace("_", " ")}: {item.topic || item.id}
              </option>
            ))}
          </select>
        </div>
      )}

      {loading ? (
        <div className="card">
          <p className="msg-hint">Loading rendered video and captions...</p>
        </div>
      ) : loadErr || !post ? (
        <div className="card">
          <p className="msg-err">{loadErr || "Post not found"}</p>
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
