"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CommentReplyDto,
  CompanyDto,
  approveCommentReply,
  ignoreCommentReply,
  listCompanies,
  listEngageComments,
  syncEngageComments,
  updateCommentDraft,
} from "@/lib/api";

function EngageCommentCard({
  comment,
  busy,
  onSaveDraft,
  onApprove,
  onIgnore,
}: {
  comment: CommentReplyDto;
  busy: boolean;
  onSaveDraft: (id: string, draftReply: string) => Promise<void>;
  onApprove: (id: string, draftReply: string) => Promise<void>;
  onIgnore: (id: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(comment.draftReply);
  const [savedNotice, setSavedNotice] = useState("");
  const isLocked = comment.status === "replied";
  const isDirty = draft.trim() !== comment.draftReply.trim();

  return (
    <div className={`studio-card st-${comment.status}`}>
      <div className="eng-meta">
        <div className="eng-author">
          <b>{comment.authorName}</b>
          <span className="eng-plat">{comment.platform}</span>
          {comment.postTitle && (
            <small title={comment.postTitle}>{comment.postTitle}</small>
          )}
        </div>
        <div className="eng-meta-r">
          {comment.commentUrl && (
            <a
              href={comment.commentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="skip-link"
              style={{ fontSize: "12px" }}
            >
              ↗ View on YouTube
            </a>
          )}
          <span className={`eng-status st-${comment.status}`}>
            {comment.status === "pending_approval"
              ? "Needs OK"
              : comment.status === "replied"
                ? "Replied ✓"
                : comment.status === "ignored"
                  ? "Ignored"
                  : "Failed"}
          </span>
        </div>
      </div>

      <p className="eng-comment">&ldquo;{comment.commentText}&rdquo;</p>

      <div>
        <label
          htmlFor={`eng-draft-${comment.id}`}
          className="studio-sec-title"
          style={{ display: "block", marginBottom: "6px" }}
        >
          AI Draft Reply
        </label>
        <textarea
          id={`eng-draft-${comment.id}`}
          className="studio-textarea"
          rows={3}
          value={draft}
          disabled={isLocked || busy}
          onChange={(e) => {
            setSavedNotice("");
            setDraft(e.target.value);
          }}
        />
      </div>

      {comment.error && <p className="login-err">{comment.error}</p>}
      {savedNotice && <p className="fhint-ok">{savedNotice}</p>}

      {!isLocked && (
        <div className="eng-actions">
          {comment.status !== "ignored" && (
            <button
              type="button"
              className="btn-ghost"
              disabled={busy}
              onClick={() => void onIgnore(comment.id)}
            >
              Ignore
            </button>
          )}
          {isDirty && (
            <button
              type="button"
              className="btn-save-cap"
              style={{ height: "38px", padding: "0 14px", borderRadius: "999px" }}
              disabled={busy || draft.trim().length < 2}
              onClick={async () => {
                await onSaveDraft(comment.id, draft.trim());
                setSavedNotice("Draft saved");
              }}
            >
              Save Draft
            </button>
          )}
          <button
            type="button"
            className="studio-btn-green"
            disabled={busy || draft.trim().length < 2}
            onClick={() => void onApprove(comment.id, draft.trim())}
          >
            {busy ? "Sending..." : "Approve & Send Reply ✓"}
          </button>
        </div>
      )}
    </div>
  );
}

function EngageWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialCompanyId = searchParams.get("companyId");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [companyId, setCompanyId] = useState<string>("");
  const [comments, setComments] = useState<CommentReplyDto[]>([]);
  const [filter, setFilter] = useState<"all" | "pending_approval" | "replied">(
    "all"
  );
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    let cancelled = false;
    listCompanies()
      .then(async (list) => {
        if (cancelled) return;
        setCompanies(list);
        if (list.length === 0) {
          setLoading(false);
          return;
        }
        const chosen =
          list.find((c) => c.id === initialCompanyId) ?? list[0];
        setCompanyId(chosen.id);
        const rows = await listEngageComments(chosen.id);
        if (!cancelled) setComments(rows);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not load comments"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialCompanyId]);

  const handleCompanyChange = async (nextId: string) => {
    setCompanyId(nextId);
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const rows = await listEngageComments(nextId);
      setComments(rows);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load comments");
    } finally {
      setLoading(false);
    }
  };

  const handleSync = async () => {
    if (!companyId) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await syncEngageComments(companyId);
      setComments(res.comments);
      setNotice(
        res.syncedCount > 0
          ? `Fetched ${res.syncedCount} new viewer comment${
              res.syncedCount === 1 ? "" : "s"
            } and drafted AI replies.`
          : "No new unreplied viewer comments found."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync comments");
    } finally {
      setBusy(false);
    }
  };

  const pendingCount = comments.filter(
    (c) => c.status === "pending_approval"
  ).length;
  const repliedCount = comments.filter((c) => c.status === "replied").length;
  const visible =
    filter === "all" ? comments : comments.filter((c) => c.status === filter);

  return (
    <div className="studio-shell">
      <div className="studio-topbar">
        <div className="studio-topbar-l">
          <Link href="/" className="studio-back">
            ← Back to Orbit
          </Link>
          <div>
            <h1 className="studio-title">6 Engage · Comment Replies</h1>
            <p className="studio-sub">
              Fetch viewer comments via Zernio, review Groq AI drafts, and reply
              only after your Approve.
            </p>
          </div>
        </div>
        <div className="studio-topbar-r">
          {companies.length > 0 && (
            <select
              className="company-sel"
              style={{ width: "160px", height: "36px" }}
              value={companyId}
              onChange={(e) => void handleCompanyChange(e.target.value)}
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="studio-btn-primary"
            disabled={busy || !companyId}
            onClick={() => void handleSync()}
          >
            {busy ? "Syncing..." : "↻ Fetch & Draft New Comments"}
          </button>
        </div>
      </div>

      <div className="chips">
        <button
          type="button"
          className={`chip${filter === "all" ? " on" : ""}`}
          onClick={() => setFilter("all")}
        >
          All ({comments.length})
        </button>
        <button
          type="button"
          className={`chip${filter === "pending_approval" ? " on" : ""}`}
          onClick={() => setFilter("pending_approval")}
        >
          Needs OK ({pendingCount})
        </button>
        <button
          type="button"
          className={`chip${filter === "replied" ? " on" : ""}`}
          onClick={() => setFilter("replied")}
        >
          Replied ({repliedCount})
        </button>
      </div>

      {notice && <p className="fhint-ok">{notice}</p>}
      {error && <p className="login-err">{error}</p>}

      {loading ? (
        <div className="studio-card">
          <p className="fhint">Loading comments...</p>
        </div>
      ) : visible.length === 0 ? (
        <div className="studio-card">
          <div className="eng-empty">
            No comments in this view. Click{" "}
            <b>↻ Fetch &amp; Draft New Comments</b> above to pull recent
            YouTube/social comments.
          </div>
        </div>
      ) : (
        <div className="eng-page-list">
          {visible.map((c) => (
            <EngageCommentCard
              key={`${c.id}-${c.draftReply}-${c.status}`}
              comment={c}
              busy={busy}
              onSaveDraft={async (id, draftReply) => {
                setBusy(true);
                setError("");
                try {
                  const updated = await updateCommentDraft(id, draftReply);
                  setComments((prev) =>
                    prev.map((row) => (row.id === id ? updated : row))
                  );
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Failed to save draft"
                  );
                } finally {
                  setBusy(false);
                }
              }}
              onApprove={async (id, draftReply) => {
                setBusy(true);
                setError("");
                setNotice("");
                try {
                  const updated = await approveCommentReply(id, draftReply);
                  setComments((prev) =>
                    prev.map((row) => (row.id === id ? updated : row))
                  );
                  setNotice(`Reply posted to ${c.platform} (${c.authorName}) ✓`);
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Failed to send reply"
                  );
                } finally {
                  setBusy(false);
                }
              }}
              onIgnore={async (id) => {
                setBusy(true);
                setError("");
                try {
                  const updated = await ignoreCommentReply(id);
                  setComments((prev) =>
                    prev.map((row) => (row.id === id ? updated : row))
                  );
                } catch (err) {
                  setError(
                    err instanceof Error
                      ? err.message
                      : "Failed to ignore comment"
                  );
                } finally {
                  setBusy(false);
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default function EngagePage() {
  return (
    <Suspense
      fallback={
        <div className="studio-shell">
          <div className="studio-card">
            <p className="fhint">Loading Engage workspace...</p>
          </div>
        </div>
      }
    >
      <EngageWorkspaceInner />
    </Suspense>
  );
}
