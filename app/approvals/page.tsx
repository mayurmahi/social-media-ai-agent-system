"use client";

import { useState } from "react";
import {
  FiCalendar,
  FiCheckCircle,
  FiCheckSquare,
  FiClock,
  FiFilm,
  FiSend,
  FiXCircle,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import { CampaignRunStatus, useAgentStore } from "@/lib/agent-store";

export default function ApprovalsPage() {
  const { activeCompany, runs, updateRunStatus } = useAgentStore();
  const [filter, setFilter] = useState<CampaignRunStatus | "all">("pending_approval");

  const companyRuns = runs.filter((r) => r.companyId === activeCompany.id);
  const filtered = companyRuns.filter((r) =>
    filter === "all" ? true : r.status === filter,
  );

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div>
        <span className="eyebrow">Check &amp; Approve Queue</span>
        <h1 className="display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-1">
          Approvals &amp; Scheduled Pipeline — {activeCompany.name}
        </h1>
        <p className="text-sm text-slate-600 dark:text-[#9fb3c8] mt-1">
          Review AI-generated videos, scripts, titles, and captions before publishing.
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: "pending_approval", label: "Pending Approval" },
            { key: "scheduled", label: "Scheduled (IST)" },
            { key: "published", label: "Published" },
            { key: "rejected", label: "Rejected" },
            { key: "all", label: "All Runs" },
          ] as const
        ).map((tab) => {
          const count =
            tab.key === "all"
              ? companyRuns.length
              : companyRuns.filter((r) => r.status === tab.key).length;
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
            No runs in &ldquo;{filter.replace("_", " ")}&rdquo; for {activeCompany.name}.
          </div>
        ) : (
          filtered.map((run) => (
            <div key={run.id} className="panel rounded-2xl p-5 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="display font-bold text-lg text-slate-900 dark:text-white">
                      {run.title}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        run.status === "published"
                          ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                          : run.status === "scheduled"
                            ? "bg-indigo-500/20 text-indigo-600 dark:text-indigo-300"
                            : run.status === "rejected"
                              ? "bg-red-500/20 text-red-600 dark:text-red-400"
                              : "bg-amber-500/20 text-amber-700 dark:text-[#e8b84b]"
                      }`}
                    >
                      {run.status.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 dark:text-[#9fb3c8]">
                    <span className="inline-flex items-center gap-1">
                      <FiFilm className="text-[#00c2a8]" /> {run.videoFormat} ({run.videoDuration})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <FiClock className="text-[#e8b84b]" /> {run.scheduledAt}
                    </span>
                    <span className="inline-flex items-center gap-2">
                      {run.platforms.map((p) => (
                        <span key={p} className="inline-flex items-center gap-1 font-semibold">
                          {p === "YouTube" && <FaYoutube className="text-red-500" />}
                          {p === "LinkedIn" && <FaLinkedin className="text-blue-500" />}
                          {p === "Instagram" && <FaInstagram className="text-pink-500" />}
                          {p}
                        </span>
                      ))}
                    </span>
                  </div>
                </div>

                {run.status === "pending_approval" && (
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateRunStatus(run.id, "scheduled")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold"
                    >
                      <FiCalendar className="h-3.5 w-3.5" /> Approve &amp; Schedule
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRunStatus(run.id, "published")}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <FiSend className="h-3.5 w-3.5" /> Publish Now
                    </button>
                    <button
                      type="button"
                      onClick={() => updateRunStatus(run.id, "rejected")}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/15 text-xs font-semibold text-slate-600 dark:text-[#9fb3c8] hover:text-red-500"
                    >
                      <FiXCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                )}

                {run.status === "scheduled" && (
                  <button
                    type="button"
                    onClick={() => updateRunStatus(run.id, "published")}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                  >
                    <FiCheckCircle className="h-3.5 w-3.5" /> Mark Published
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-200/80 dark:border-white/10">
                <div className="rounded-xl bg-slate-50 dark:bg-black/25 p-3 border border-slate-200/70 dark:border-white/5">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8b84b] mb-1">
                    AI Video Script
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line">
                    {run.script}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 dark:bg-black/25 p-3 border border-slate-200/70 dark:border-white/5 space-y-2">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-[#00c2a8]">
                    Caption &amp; Tags
                  </div>
                  <p className="text-xs text-slate-700 dark:text-slate-200 whitespace-pre-line">
                    {run.caption}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {run.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-slate-200/70 dark:bg-white/10 text-[10px] font-medium text-slate-700 dark:text-[#9fb3c8]"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
