"use client";

import { useState } from "react";
import {
  FiCheckCircle,
  FiMessageSquare,
  FiSend,
  FiX,
  FiZap,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import { useAgentStore } from "@/lib/agent-store";

export default function EngagePage() {
  const { activeCompany, threads, approveThreadReply, dismissThread } =
    useAgentStore();

  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [filter, setFilter] = useState<"pending_approval" | "replied" | "all">(
    "pending_approval",
  );

  const companyThreads = threads.filter((t) => t.companyId === activeCompany.id);
  const filtered = companyThreads.filter((t) =>
    filter === "all" ? true : t.status === filter,
  );

  const handleRedraft = (id: string, author: string) => {
    setDrafts((prev) => ({
      ...prev,
      [id]: `Hi ${author.split(" ")[0]}, thanks for reaching out to ${activeCompany.name}! Our team will be happy to share the exact specs and schedule a quick demo in ${activeCompany.language}.`,
    }));
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <span className="eyebrow">24/7 Engage &amp; Reply Agent</span>
        <h1 className="display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-1">
          Comment &amp; Message Approvals — {activeCompany.name}
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#9fb3c8] mt-1">
          Midnight comments &amp; DMs get instant AI reply drafts from {activeCompany.name}&apos;s
          Knowledge Layer. Nothing sends until you approve.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "pending_approval", label: "Pending Approval" },
            { key: "replied", label: "Replied (Locked)" },
            { key: "all", label: "All Messages" },
          ] as const
        ).map((tab) => {
          const count =
            tab.key === "all"
              ? companyThreads.length
              : companyThreads.filter((t) => t.status === tab.key).length;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilter(tab.key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                filter === tab.key
                  ? "bg-[#e8b84b] text-[#061327]"
                  : "panel text-slate-600 dark:text-[#9fb3c8]"
              }`}
            >
              {tab.label} ({count})
            </button>
          );
        })}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="panel rounded-2xl p-10 text-center text-sm text-slate-500 dark:text-[#9fb3c8]">
            <FiMessageSquare className="h-8 w-8 mx-auto mb-2 opacity-60" />
            No messages in this view for {activeCompany.name}.
          </div>
        ) : (
          filtered.map((t) => {
            const currentDraft = drafts[t.id] ?? t.finalReply ?? t.aiDraft;
            const isLocked = t.status === "replied";
            const isDismissed = t.status === "dismissed";

            return (
              <div key={t.id} className="panel rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    {t.platform === "YouTube" && <FaYoutube className="text-red-500" />}
                    {t.platform === "LinkedIn" && <FaLinkedin className="text-blue-500" />}
                    {t.platform === "Instagram" && <FaInstagram className="text-pink-500" />}
                    <span className="font-bold text-sm text-slate-900 dark:text-white">
                      {t.author}
                    </span>
                    <span className="text-[11px] text-slate-500 dark:text-[#9fb3c8]">
                      on &ldquo;{t.contextTitle}&rdquo;
                    </span>
                  </div>
                  <span className="text-xs text-slate-500 dark:text-[#9fb3c8]">
                    {t.receivedAt}
                  </span>
                </div>

                <div className="rounded-xl bg-slate-50 dark:bg-black/30 border border-slate-200/70 dark:border-white/5 p-3 text-sm text-slate-800 dark:text-slate-100">
                  {t.message}
                </div>

                {isLocked ? (
                  <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                    <div className="font-bold flex items-center gap-1.5 mb-1">
                      <FiCheckCircle /> Sent &amp; Locked (Cannot reply twice):
                    </div>
                    <p>{t.finalReply}</p>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <label className="block text-xs font-bold text-slate-500 dark:text-[#9fb3c8]">
                      AI Draft Reply (Brand Voice: {activeCompany.language})
                    </label>
                    <textarea
                      rows={3}
                      disabled={isDismissed}
                      value={currentDraft}
                      onChange={(e) =>
                        setDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))
                      }
                      className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-3 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#00c2a8]/40 disabled:opacity-50"
                    />
                    {!isDismissed && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => approveThreadReply(t.id, currentDraft)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                        >
                          <FiSend className="h-3.5 w-3.5" /> Approve &amp; Send Reply
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRedraft(t.id, t.author)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                        >
                          <FiZap className="h-3.5 w-3.5 text-[#e8b84b]" /> Re-draft AI
                        </button>
                        <button
                          type="button"
                          onClick={() => dismissThread(t.id)}
                          className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-slate-500 hover:text-red-500"
                        >
                          <FiX className="h-3.5 w-3.5" /> Dismiss
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
