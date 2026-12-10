"use client";

import React, { useEffect, useState } from "react";
import { CommentReplyDto } from "@/lib/api";

interface EngageModalProps {
  open: boolean;
  companyName: string;
  comments: CommentReplyDto[];
  isBusy: boolean;
  error: string;
  onClose: () => void;
  onSync: () => Promise<number>;
  onSaveDraft: (id: string, draftReply: string) => Promise<void>;
  onApprove: (id: string, draftReply: string) => Promise<void>;
  onIgnore: (id: string) => Promise<void>;
}

function CommentRow({
  comment,
  isBusy,
  onSaveDraft,
  onApprove,
  onIgnore,
}: {
  comment: CommentReplyDto;
  isBusy: boolean;
  onSaveDraft: (id: string, draftReply: string) => Promise<void>;
  onApprove: (id: string, draftReply: string) => Promise<void>;
  onIgnore: (id: string) => Promise<void>;
}) {
  const [draft, setDraft] = useState(comment.draftReply);
  const [localMsg, setLocalMsg] = useState("");
  const isLocked = comment.status === "replied";
  const isDirty = draft.trim() !== comment.draftReply.trim();

  return (
    <div className={`eng-item st-${comment.status}`}>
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
              style={{ fontSize: "11px" }}
            >
              ↗ View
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

      <div className="pf" style={{ marginTop: "8px" }}>
        <label htmlFor={`draft-${comment.id}`}>AI Draft Reply</label>
        <textarea
          id={`draft-${comment.id}`}
          rows={2}
          value={draft}
          disabled={isLocked || isBusy}
          onChange={(e) => {
            setLocalMsg("");
            setDraft(e.target.value);
          }}
        />
      </div>

      {comment.error && <p className="login-err">{comment.error}</p>}
      {localMsg && <p className="fhint-ok">{localMsg}</p>}

      {!isLocked && (
        <div className="eng-actions">
          {comment.status !== "ignored" && (
            <button
              type="button"
              className="btn-ghost"
              disabled={isBusy}
              onClick={() => void onIgnore(comment.id)}
            >
              Ignore
            </button>
          )}
          {isDirty && (
            <button
              type="button"
              className="btn-save-cap"
              disabled={isBusy || draft.trim().length < 2}
              onClick={async () => {
                await onSaveDraft(comment.id, draft.trim());
                setLocalMsg("Draft saved");
              }}
            >
              Save Draft
            </button>
          )}
          <button
            type="button"
            className="btn-save"
            disabled={isBusy || draft.trim().length < 2}
            onClick={() => void onApprove(comment.id, draft.trim())}
          >
            {isBusy ? "Sending..." : "Approve & Reply ✓"}
          </button>
        </div>
      )}
    </div>
  );
}

export default function EngageModal({
  open,
  companyName,
  comments,
  isBusy,
  error,
  onClose,
  onSync,
  onSaveDraft,
  onApprove,
  onIgnore,
}: EngageModalProps) {
  const [syncNotice, setSyncNotice] = useState("");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isBusy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, isBusy, onClose]);

  if (!open) return null;

  const pendingCount = comments.filter(
    (c) => c.status === "pending_approval"
  ).length;

  return (
    <div
      id="popBack"
      className="show"
      role="dialog"
      aria-modal="true"
      aria-label="Engage comment replies"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isBusy) onClose();
      }}
    >
      <div className="eng-modal">
        <div className="pop-h">
          <div className="pop-t">
            <div>
              <h3>6 Engage · Comment Replies</h3>
              <p>
                {companyName} · {pendingCount} waiting for approval
              </p>
            </div>
          </div>
          <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
            <button
              type="button"
              className="drive-btn"
              style={{ height: "30px", fontSize: "11.5px" }}
              disabled={isBusy}
              onClick={async () => {
                setSyncNotice("");
                try {
                  const count = await onSync();
                  setSyncNotice(
                    count > 0
                      ? `Synced ${count} new comment${count === 1 ? "" : "s"} + AI reply drafted.`
                      : "No new unreplied comments found."
                  );
                } catch {
                  // error handled in parent
                }
              }}
            >
              {isBusy ? "Syncing..." : "↻ Fetch & Draft Comments"}
            </button>
            <button
              type="button"
              className="pop-x"
              onClick={onClose}
              disabled={isBusy}
              aria-label="Close engage modal"
            >
              ✕
            </button>
          </div>
        </div>

        {syncNotice && (
          <p className="fhint-ok" style={{ marginTop: "8px" }}>
            {syncNotice}
          </p>
        )}
        {error && (
          <p className="login-err" style={{ marginTop: "8px" }}>
            {error}
          </p>
        )}

        <div className="eng-list">
          {comments.length === 0 ? (
            <div className="eng-empty">
              No viewer comments synced yet. Click{" "}
              <b>↻ Fetch &amp; Draft Comments</b> to pull new comments from
              YouTube via Zernio and draft Groq AI replies.
            </div>
          ) : (
            comments.map((c) => (
              <CommentRow
                key={`${c.id}-${c.draftReply}-${c.status}`}
                comment={c}
                isBusy={isBusy}
                onSaveDraft={onSaveDraft}
                onApprove={onApprove}
                onIgnore={onIgnore}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
