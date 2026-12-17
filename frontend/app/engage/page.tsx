"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  CommentReplyDto,
  CompanyDto,
  UsageQuotaDto,
  approveCommentReply,
  deleteEngageComment,
  getSocialUsage,
  ignoreCommentReply,
  listCompanies,
  listEngageComments,
  syncEngageComments,
  updateCommentDraft,
} from "@/lib/api";

function hueFor(s: string): number {
  let h = 7;
  for (let i = 0; i < s.length; i++) {
    h = (h * 31 + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h) % 360;
}

function avatarStyle(author: string): React.CSSProperties {
  const h = hueFor(author || "Viewer");
  return {
    background: `hsl(${h} 85% 92%)`,
    color: `hsl(${h} 55% 32%)`,
  };
}

function initialFor(author: string): string {
  return (author.replace(/^@/, "").trim()[0] || "?").toUpperCase();
}

function relTime(iso: string): string {
  const sec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (sec < 60) return "now";
  if (sec < 3600) return `${Math.floor(sec / 60)}m`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h`;
  return `${Math.floor(sec / 86400)}d`;
}

function EngageWorkspaceInner() {
  const searchParams = useSearchParams();
  const initialCompanyId = searchParams.get("companyId");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [companyId, setCompanyId] = useState<string>("");
  const [comments, setComments] = useState<CommentReplyDto[]>([]);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [filter, setFilter] = useState<
    "all" | "pending_approval" | "replied" | "ignored"
  >("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [lastSyncedAt, setLastSyncedAt] = useState<number>(() => Date.now());
  const [syncedAgoMin, setSyncedAgoMin] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSyncedAgoMin(Math.floor((Date.now() - lastSyncedAt) / 60000));
    }, 15000);
    return () => clearInterval(id);
  }, [lastSyncedAt]);

  useEffect(() => {
    if (!companyId) return;
    const listId = setInterval(() => {
      if (busy) return;
      listEngageComments(companyId)
        .then((rows) => {
          setComments(rows);
          if (!selectedId && rows.length > 0) {
            setSelectedId(rows[0].id);
            setDraft(rows[0].draftReply);
          }
        })
        .catch(() => undefined);
    }, 30000);

    const syncId = setInterval(() => {
      if (busy) return;
      syncEngageComments(companyId)
        .then((res) => {
          setComments(res.comments);
          setLastSyncedAt(Date.now());
          setSyncedAgoMin(0);
          if (!selectedId && res.comments.length > 0) {
            setSelectedId(res.comments[0].id);
            setDraft(res.comments[0].draftReply);
          }
          if (res.syncedCount > 0) {
            setNotice(
              `Auto-fetched ${res.syncedCount} new viewer comment${
                res.syncedCount === 1 ? "" : "s"
              } & auto-replied.`
            );
          }
        })
        .catch(() => undefined);
    }, 10 * 60 * 1000);

    return () => {
      clearInterval(listId);
      clearInterval(syncId);
    };
  }, [companyId, busy, selectedId]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listCompanies(), getSocialUsage().catch(() => null)])
      .then(async ([list, usage]) => {
        if (cancelled) return;
        setCompanies(list);
        setUsageQuota(usage);
        if (list.length === 0) {
          setLoading(false);
          return;
        }
        const chosen = list.find((c) => c.id === initialCompanyId) ?? list[0];
        setCompanyId(chosen.id);
        const rows = await listEngageComments(chosen.id);
        if (!cancelled) {
          setComments(rows);
          if (rows.length > 0) {
            setSelectedId(rows[0].id);
            setDraft(rows[0].draftReply);
          }
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load comments");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialCompanyId]);

  const handleSelectComment = (c: CommentReplyDto) => {
    setSelectedId(c.id);
    setDraft(c.draftReply);
    setMobileOpen(true);
    setError("");
    setNotice("");
  };

  const handleCompanyChange = async (nextId: string) => {
    setCompanyId(nextId);
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const rows = await listEngageComments(nextId);
      setComments(rows);
      if (rows.length > 0) {
        setSelectedId(rows[0].id);
        setDraft(rows[0].draftReply);
      } else {
        setSelectedId(null);
        setDraft("");
      }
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
      setLastSyncedAt(Date.now());
      setSyncedAgoMin(0);
      if (res.comments.length > 0) {
        const currentStill = res.comments.find((c) => c.id === selectedId);
        const target = currentStill ?? res.comments[0];
        setSelectedId(target.id);
        setDraft(target.draftReply);
      }
      setNotice(
        res.syncedCount > 0
          ? `Fetched ${res.syncedCount} new viewer comment${
              res.syncedCount === 1 ? "" : "s"
            } & auto-replied.`
          : "No new unreplied viewer comments found."
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to sync comments");
    } finally {
      setBusy(false);
    }
  };

  const handleSaveDraft = async () => {
    if (!selectedComment || draft.trim().length < 2) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await updateCommentDraft(selectedComment.id, draft.trim());
      setComments((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setDraft(updated.draftReply);
      setNotice("Draft saved ✓");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save draft");
    } finally {
      setBusy(false);
    }
  };

  const handleApprove = async () => {
    if (!selectedComment || draft.trim().length < 2) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await approveCommentReply(selectedComment.id, draft.trim());
      setComments((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setDraft(updated.draftReply);
      setNotice(`Reply sent to ${selectedComment.platform} ✓`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reply");
    } finally {
      setBusy(false);
    }
  };

  const handleIgnore = async () => {
    if (!selectedComment) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await ignoreCommentReply(selectedComment.id);
      setComments((prev) =>
        prev.map((row) => (row.id === updated.id ? updated : row))
      );
      setNotice("Comment ignored.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to ignore comment");
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedComment) return;
    if (!window.confirm("Delete this comment from Engage inbox?")) return;
    const deletedId = selectedComment.id;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await deleteEngageComment(deletedId);
      const remaining = comments.filter((row) => row.id !== deletedId);
      setComments(remaining);
      if (remaining.length > 0) {
        setSelectedId(remaining[0].id);
        setDraft(remaining[0].draftReply);
      } else {
        setSelectedId(null);
        setDraft("");
      }
      setMobileOpen(false);
      setNotice("Comment deleted.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete comment");
    } finally {
      setBusy(false);
    }
  };

  const activeCompany = companies.find((c) => c.id === companyId) ?? null;
  const logoAsset = activeCompany?.assets.find((a) => a.type === "logo");
  const pendingCount = comments.filter(
    (c) => c.status === "pending_approval"
  ).length;
  const repliedCount = comments.filter((c) => c.status === "replied").length;
  const ignoredCount = comments.filter((c) => c.status === "ignored").length;

  const visible =
    filter === "all" ? comments : comments.filter((c) => c.status === filter);
  const selectedComment =
    visible.find((c) => c.id === selectedId) ?? visible[0] ?? null;

  const isLocked = selectedComment?.status === "replied";
  const isDirty =
    Boolean(selectedComment) &&
    draft.trim() !== (selectedComment?.draftReply || "").trim();

  const dotClass = (st: CommentReplyDto["status"]) =>
    st === "replied" ? "done" : st === "ignored" ? "ign" : "need";
  const statusLabel = (st: CommentReplyDto["status"]) =>
    st === "replied"
      ? "Replied"
      : st === "ignored"
        ? "Ignored"
        : st === "failed"
          ? "Failed"
          : "Needs OK";

  return (
    <div className="wrap">
      <AppHeader
        active="engage"
        companyId={companyId}
        companyName={activeCompany?.name}
        logoUrl={logoAsset?.urlOrPath}
        pendingEngageCount={pendingCount}
        savedAccounts={activeCompany?.socialAccounts || []}
        companies={companies}
        onSelectCompany={(id) => void handleCompanyChange(id)}
        usageQuota={usageQuota}
      />

      <div className="eng-header-block">

        <div className="eng-top">
          <div>
            <h1>Engage</h1>
            <div className="eng-sync" title="Auto-syncs every 10 min · Click Fetch new comments anytime">
              <i />
              <span>
                {syncedAgoMin < 1
                  ? "Synced just now"
                  : `Synced ${syncedAgoMin}m ago`}{" "}
                · Auto-sync every 10 min
              </span>
            </div>
          </div>

          <div className="actions">
            {companies.length > 1 && (
              <select
                className="input"
                style={{ width: "160px", padding: "7px 14px", borderRadius: "99px" }}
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
              className="btn primary"
              disabled={busy || !companyId}
              onClick={() => void handleSync()}
            >
              {busy ? "Fetching..." : "↻ Fetch new comments"}
            </button>
          </div>
        </div>

        <div className="eng-filters" role="group" aria-label="Filter comments">
          <button
            type="button"
            aria-pressed={filter === "all"}
            onClick={() => setFilter("all")}
          >
            All<em>{comments.length}</em>
          </button>
          <button
            type="button"
            className="nd"
            aria-pressed={filter === "pending_approval"}
            onClick={() => setFilter("pending_approval")}
          >
            Needs OK<em>{pendingCount}</em>
          </button>
          <button
            type="button"
            aria-pressed={filter === "replied"}
            onClick={() => setFilter("replied")}
          >
            Replied<em>{repliedCount}</em>
          </button>
          {ignoredCount > 0 && (
            <button
              type="button"
              aria-pressed={filter === "ignored"}
              onClick={() => setFilter("ignored")}
            >
              Ignored<em>{ignoredCount}</em>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <p className="msg-ok" style={{ marginBottom: "10px" }}>
          {notice}
        </p>
      )}
      {error && (
        <p className="msg-err" style={{ marginBottom: "10px" }}>
          {error}
        </p>
      )}

      {/* 2-Pane Comment Inbox */}
      <div className={`eng-panes setup-glass${mobileOpen ? " open" : ""}`}>
        <div className="eng-list">
          {loading ? (
            <div className="eng-empty">Loading comments...</div>
          ) : visible.length === 0 ? (
            <div className="eng-empty">
              No comments here. Click Fetch new comments above.
            </div>
          ) : (
            visible.map((c) => (
              <button
                key={c.id}
                type="button"
                className="eng-it"
                aria-current={selectedComment?.id === c.id ? "true" : undefined}
                onClick={() => handleSelectComment(c)}
              >
                <span className="eng-av" style={avatarStyle(c.authorName)}>
                  {initialFor(c.authorName)}
                </span>
                <span className="eng-m">
                  <span className="eng-l1">
                    <b>{c.authorName}</b>
                    <time>{relTime(c.createdAt)}</time>
                    <i className={`eng-dot ${dotClass(c.status)}`} />
                  </span>
                  <p>&ldquo;{c.commentText}&rdquo;</p>
                  <span className="eng-vid">
                    <span className="eng-yt">
                      <svg viewBox="0 0 24 24">
                        <path d="M9.5 6.5v11l9-5.5z" />
                      </svg>
                    </span>
                    <span>{c.postTitle || c.platform}</span>
                  </span>
                </span>
              </button>
            ))
          )}
        </div>

        <section className="eng-det" aria-live="polite">
          {!selectedComment ? (
            <div className="eng-empty">Pick a comment to view or reply</div>
          ) : (
            <>
              <div className="eng-dh">
                <button
                  type="button"
                  className="eng-back"
                  aria-label="Back"
                  onClick={() => setMobileOpen(false)}
                >
                  ←
                </button>
                <span
                  className="eng-av"
                  style={avatarStyle(selectedComment.authorName)}
                >
                  {initialFor(selectedComment.authorName)}
                </span>
                <div style={{ minWidth: 0 }}>
                  <b>{selectedComment.authorName}</b>
                  <div className="eng-vid">
                    <span className="eng-yt">
                      <svg viewBox="0 0 24 24">
                        <path d="M9.5 6.5v11l9-5.5z" />
                      </svg>
                    </span>
                    <span>
                      {selectedComment.postTitle || selectedComment.platform}
                    </span>
                  </div>
                </div>
                <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: "8px" }}>
                  <span
                    className={`badge ${
                      selectedComment.status === "replied"
                        ? "ok"
                        : selectedComment.status === "ignored"
                          ? "mute"
                          : selectedComment.status === "failed"
                            ? "bad"
                            : "warn"
                    }`}
                  >
                    {statusLabel(selectedComment.status)}
                  </span>
                  <button
                    type="button"
                    className="btn sm"
                    disabled={busy}
                    title="Delete comment from inbox"
                    aria-label="Delete comment"
                    style={{
                      color: "#c9283f",
                      borderColor: "rgba(201, 40, 63, 0.28)",
                      background: "rgba(201, 40, 63, 0.06)",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: "5px",
                    }}
                    onClick={() => void handleDelete()}
                  >
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3 6h18" />
                      <path d="M8 6V4h8v2" />
                      <path d="M19 6l-1 14H6L5 6" />
                      <path d="M10 11v6M14 11v6" />
                    </svg>
                    Delete
                  </button>
                </div>
              </div>

              <div className="eng-chat">
                <div className="eng-bub">
                  &ldquo;{selectedComment.commentText}&rdquo;
                </div>

                <div className={`eng-me${isLocked ? " sent" : ""}`}>
                  <div className="eng-tag">
                    {isLocked ? "✓ Reply sent" : "✦ AI reply"}
                  </div>
                  <textarea
                    rows={3}
                    maxLength={500}
                    readOnly={isLocked}
                    aria-label="Reply"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                  />
                  {!isLocked && (
                    <div className="eng-cnt">{draft.length}/500</div>
                  )}
                </div>

                {selectedComment.error && (
                  <p className="msg-err">{selectedComment.error}</p>
                )}
              </div>

              {!isLocked && (
                <div className="eng-act">
                  {selectedComment.status !== "ignored" && (
                    <button
                      type="button"
                      className="btn sm"
                      disabled={busy}
                      onClick={() => void handleIgnore()}
                    >
                      Ignore
                    </button>
                  )}
                  {isDirty && (
                    <button
                      type="button"
                      className="btn sm"
                      disabled={busy || draft.trim().length < 2}
                      onClick={() => void handleSaveDraft()}
                    >
                      Save draft
                    </button>
                  )}
                  <span style={{ flex: 1 }} />
                  <button
                    type="button"
                    className="btn ok"
                    disabled={busy || draft.trim().length < 2}
                    onClick={() => void handleApprove()}
                  >
                    {busy ? "Sending..." : "Approve & send ✓"}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}

export default function EngagePage() {
  return (
    <Suspense
      fallback={
        <div className="wrap">
          <div className="card">
            <p className="msg-hint">Loading Engage...</p>
          </div>
        </div>
      }
    >
      <EngageWorkspaceInner />
    </Suspense>
  );
}
