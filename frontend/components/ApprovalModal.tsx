"use client";

import React, { useEffect, useState } from "react";
import { API_BASE_URL, CompanyAssetDto, PostDto } from "@/lib/api";

interface ApprovalModalProps {
  open: boolean;
  post: PostDto | null;
  assets: CompanyAssetDto[];
  preferredTime?: string;
  isBusy: boolean;
  error: string;
  onClose: () => void;
  onSaveCaptions: (captions: {
    youtube: string;
    instagram: string;
    linkedin: string;
  }) => Promise<void>;
  onApprove: (opts: {
    captions: { youtube: string; instagram: string; linkedin: string };
    isDirty: boolean;
    publishMode: "now" | "schedule";
    scheduledFor?: string;
  }) => Promise<void>;
  onReject: (
    target: "copywriter" | "video_producer",
    feedback: string
  ) => Promise<void>;
}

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

export default function ApprovalModal({
  open,
  post,
  assets,
  preferredTime,
  isBusy,
  error,
  onClose,
  onSaveCaptions,
  onApprove,
  onReject,
}: ApprovalModalProps) {
  const [platform, setPlatform] = useState<PlatformTab>("youtube");
  const [slideIdx, setSlideIdx] = useState(0);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState<
    "copywriter" | "video_producer"
  >("copywriter");
  const [feedback, setFeedback] = useState("");
  const [publishMode, setPublishMode] = useState<"now" | "schedule">("now");
  const [scheduleInput, setScheduleInput] = useState(() =>
    defaultScheduleDateTime(preferredTime)
  );
  const [localError, setLocalError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const [captions, setCaptions] = useState({
    youtube: post?.captions?.youtube || "",
    instagram: post?.captions?.instagram || "",
    linkedin: post?.captions?.linkedin || "",
  });

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isBusy, onClose]);

  if (!open || !post) return null;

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
        slides?: Array<{ index: number; headline: string; body: string; durationSec: number }>;
        hashtags?: string[];
      }
    | undefined;
  const qa = scriptJson.qa as
    | {
        recommendedSlotIst?: string;
        checks?: Array<{ name: string; ok: boolean; detail: string }>;
      }
    | undefined;

  const slides = Array.isArray(copy?.slides) ? copy.slides : [];
  const safeSlideIdx = slides.length ? slideIdx % slides.length : 0;
  const currentSlide = slides[safeSlideIdx];
  const imageAssets = assets.filter((a) => a.type === "image");
  const activeBgAsset =
    imageAssets.length > 0
      ? imageAssets[safeSlideIdx % imageAssets.length]
      : null;

  const videoSrc = post.videoPath
    ? post.videoPath.startsWith("http")
      ? post.videoPath
      : `${API_BASE_URL}${post.videoPath}`
    : null;

  const handleSaveEdits = async () => {
    setLocalError("");
    setSavedNotice("");
    if (
      !captions.youtube.trim() ||
      !captions.instagram.trim() ||
      !captions.linkedin.trim()
    ) {
      setLocalError("All three platform captions are required.");
      return;
    }
    try {
      await onSaveCaptions(captions);
      setSavedNotice("Captions saved");
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Failed to save captions"
      );
    }
  };

  const handleSendRevision = async () => {
    setLocalError("");
    if (feedback.trim().length < 2) {
      setLocalError("Write short feedback so the agent knows what to fix.");
      return;
    }
    try {
      await onReject(rejectTarget, feedback.trim());
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : "Failed to send revision"
      );
    }
  };

  return (
    <div
      id="popBack"
      className="show"
      role="dialog"
      aria-modal="true"
      aria-label="Review and approve post"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="apr-modal">
        <div className="pop-h">
          <div className="pop-t">
            <div>
              <h3>Review &amp; Approve</h3>
              <p>
                {copy?.title || post.topic || "Generated post"} ·{" "}
                {qa?.recommendedSlotIst || "18:00 IST"}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="pop-x"
            onClick={onClose}
            disabled={isBusy}
            aria-label="Close approval modal"
          >
            ✕
          </button>
        </div>

        <div className="apr-grid">
          <div className="apr-preview">
            {videoSrc ? (
              <video
                src={videoSrc}
                controls
                playsInline
                className="apr-video"
              />
            ) : (
              <div
                className="apr-stage"
                style={
                  activeBgAsset
                    ? {
                        backgroundImage: `linear-gradient(180deg, rgba(16,8,34,0.45), rgba(14,7,30,0.92)), url(${API_BASE_URL}${activeBgAsset.urlOrPath})`,
                      }
                    : undefined
                }
              >
                <span className="apr-badge">9:16 Storyboard Preview</span>
                {currentSlide ? (
                  <div className="apr-slide-card">
                    <b>{currentSlide.headline}</b>
                    <p>{currentSlide.body}</p>
                    <small>{currentSlide.durationSec}s</small>
                  </div>
                ) : (
                  <p className="apr-empty">No slides generated yet.</p>
                )}
                {slides.length > 1 && (
                  <div className="apr-slide-nav">
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx(
                          (prev) => (prev - 1 + slides.length) % slides.length
                        )
                      }
                    >
                      ‹
                    </button>
                    <span>
                      Slide {safeSlideIdx + 1}/{slides.length}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setSlideIdx((prev) => (prev + 1) % slides.length)
                      }
                    >
                      ›
                    </button>
                  </div>
                )}
                {copy?.voiceoverScript && (
                  <p className="apr-vo">{copy.voiceoverScript}</p>
                )}
              </div>
            )}
          </div>

          <div className="apr-side">
            {copy?.hook && (
              <div className="apr-summary-pill">
                <b>{copy.title || post.topic}</b>
                <small>{copy.hook}</small>
                {copy.hashtags && copy.hashtags.length > 0 && (
                  <div className="apr-tags">
                    {copy.hashtags.slice(0, 6).join(" ")}
                  </div>
                )}
              </div>
            )}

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

            <div className="pf">
              <div className="apr-cap-head">
                <label htmlFor="aprCaptionInput">
                  {platform.charAt(0).toUpperCase() + platform.slice(1)} Caption
                </label>
                <small>{captions[platform].length} chars</small>
              </div>
              <textarea
                id="aprCaptionInput"
                rows={7}
                value={captions[platform]}
                onChange={(e) => {
                  setSavedNotice("");
                  const val = e.target.value;
                  setCaptions((prev) => ({ ...prev, [platform]: val }));
                }}
              />
            </div>

            <div className="apr-edit-row">
              <button
                type="button"
                className="btn-save-cap"
                disabled={!isDirty || isBusy}
                onClick={handleSaveEdits}
              >
                {isBusy ? "Saving..." : "Save caption edits"}
              </button>
              {savedNotice && <span className="fhint-ok">{savedNotice}</span>}
              {!savedNotice && isDirty && (
                <span className="fhint">Unsaved edits</span>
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
                    className={`chip${
                      rejectTarget === "video_producer" ? " on" : ""
                    }`}
                    onClick={() => setRejectTarget("video_producer")}
                  >
                    Fix video (VideoProducer only)
                  </button>
                </div>
                <div className="drive-row" style={{ marginTop: "8px" }}>
                  <input
                    type="text"
                    placeholder={
                      rejectTarget === "copywriter"
                        ? "e.g. Make hook punchier, shorter CTA"
                        : "e.g. Swap scene order or slower pace"
                    }
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                  />
                  <button
                    type="button"
                    className="btn-rej-send"
                    disabled={isBusy}
                    onClick={handleSendRevision}
                  >
                    Re-run
                  </button>
                </div>
              </div>
            )}

            <div className="apr-publish-mode">
              <div className="chips">
                <button
                  type="button"
                  className={`chip${publishMode === "now" ? " on" : ""}`}
                  onClick={() => {
                    setLocalError("");
                    setPublishMode("now");
                  }}
                >
                  ⚡ Post Now (Turant)
                </button>
                <button
                  type="button"
                  className={`chip${publishMode === "schedule" ? " on" : ""}`}
                  onClick={() => {
                    setLocalError("");
                    setPublishMode("schedule");
                  }}
                >
                  🕒 Schedule (IST)
                </button>
              </div>
              {publishMode === "schedule" && (
                <div className="apr-sched-row">
                  <label htmlFor="aprSchedInput">Publish Date &amp; Time (IST)</label>
                  <input
                    id="aprSchedInput"
                    type="datetime-local"
                    className="fin"
                    value={scheduleInput}
                    onChange={(e) => setScheduleInput(e.target.value)}
                  />
                </div>
              )}
            </div>

            {(localError || error) && (
              <p className="login-err">{localError || error}</p>
            )}

            {post.publishedUrls &&
              Object.keys(post.publishedUrls).length > 0 && (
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
                        ↗ View on {plat}
                      </a>
                    ))}
                  </div>
                </div>
              )}

            <div className="pop-f" style={{ marginTop: "auto", paddingTop: "6px" }}>
              <button
                type="button"
                className="btn-ghost"
                disabled={isBusy}
                onClick={() => setRejectOpen((v) => !v)}
              >
                {rejectOpen ? "Hide reject" : "Reject & fix"}
              </button>
              <button
                type="button"
                className="btn-save"
                disabled={isBusy || post.status !== "pending_approval"}
                onClick={() => {
                  setLocalError("");
                  if (publishMode === "schedule") {
                    if (!scheduleInput) {
                      setLocalError("Pick a future date and time to schedule.");
                      return;
                    }
                    const isoIst = `${scheduleInput}:00+05:30`;
                    const parsed = new Date(isoIst);
                    if (
                      Number.isNaN(parsed.getTime()) ||
                      parsed.getTime() <= Date.now() + 60_000
                    ) {
                      setLocalError(
                        "Scheduled time must be at least 1 minute in the future."
                      );
                      return;
                    }
                    void onApprove({
                      captions,
                      isDirty,
                      publishMode: "schedule",
                      scheduledFor: isoIst,
                    });
                    return;
                  }
                  void onApprove({
                    captions,
                    isDirty,
                    publishMode: "now",
                  });
                }}
              >
                {post.status === "approved"
                  ? "Approved ✓"
                  : isBusy
                    ? "Sending..."
                    : publishMode === "schedule"
                      ? "Approve & Schedule ✓"
                      : "Approve & Post Now ✓"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
