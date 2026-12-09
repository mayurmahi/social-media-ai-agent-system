"use client";

import Link from "next/link";
import {
  FiArrowRight,
  FiCheckCircle,
  FiCheckSquare,
  FiClock,
  FiCpu,
  FiDatabase,
  FiEdit3,
  FiLayers,
  FiMessageSquare,
  FiPlay,
  FiSend,
  FiShield,
  FiSliders,
  FiUpload,
  FiVideo,
  FiZap,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import { useAgentStore, SocialChannelPlatform } from "@/lib/agent-store";

const CHANNEL_ICON: Record<SocialChannelPlatform, React.ReactNode> = {
  YouTube: <FaYoutube className="text-red-500 h-4 w-4" />,
  LinkedIn: <FaLinkedin className="text-blue-500 h-4 w-4" />,
  Instagram: <FaInstagram className="text-pink-500 h-4 w-4" />,
};

export default function ControlRoomPage() {
  const { activeCompany, updateCompany, runs, threads, agents, toggleAgent } =
    useAgentStore();

  const companyRuns = runs.filter((r) => r.companyId === activeCompany.id);
  const companyThreads = threads.filter((t) => t.companyId === activeCompany.id);
  const pendingApprovals = companyRuns.filter(
    (r) => r.status === "pending_approval",
  ).length;
  const pendingReplies = companyThreads.filter(
    (t) => t.status === "pending_approval",
  ).length;

  const agentIconMap = {
    content: FiEdit3,
    creative: FiVideo,
    publishing: FiSend,
    engage: FiMessageSquare,
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      {/* Top Hero / Header */}
      <div className="panel rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="eyebrow">amAIze · AI Native Agent Layer</span>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              4 Agents Ready
            </span>
          </div>
          <h1 className="display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            {activeCompany.name} — Social Media Agent Team
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9fb3c8] max-w-2xl">
            Give product, machine, or campaign inputs once. Your brand-trained AI agents write
            scripts, generate videos, schedule posts, and draft replies — you simply check &amp; approve.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/brands"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/15 text-sm font-semibold text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10 transition-colors"
          >
            <FiLayers className="h-4 w-4 text-[#00c2a8]" /> Edit Brand Brain
          </Link>
          <Link
            href="/studio"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#e8b84b] hover:bg-[#d9a93c] text-[#061327] text-sm font-extrabold shadow-lg shadow-[#e8b84b]/20 transition-all"
          >
            <FiPlay className="h-4 w-4" /> Run AI Studio
          </Link>
        </div>
      </div>

      {/* Quick KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="panel rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-[#9fb3c8]">
            Products / Inputs
          </div>
          <div className="display text-2xl font-bold mt-1 text-slate-900 dark:text-white">
            {activeCompany.assets.length}
          </div>
          <div className="text-[11px] text-[#00c2a8] font-medium mt-0.5">
            In Brand Knowledge Layer
          </div>
        </div>
        <div className="panel rounded-2xl p-4">
          <div className="text-xs font-semibold text-slate-500 dark:text-[#9fb3c8]">
            Connected Channels
          </div>
          <div className="display text-2xl font-bold mt-1 text-slate-900 dark:text-white">
            {activeCompany.channels.filter((c) => c.connected).length} /{" "}
            {activeCompany.channels.length}
          </div>
          <div className="flex items-center gap-2 mt-1">
            {activeCompany.channels.map((ch) => (
              <span
                key={ch.platform}
                className={ch.connected ? "opacity-100" : "opacity-30"}
                title={`${ch.platform}: ${ch.handle}`}
              >
                {CHANNEL_ICON[ch.platform]}
              </span>
            ))}
          </div>
        </div>
        <Link href="/approvals" className="panel rounded-2xl p-4 hover:border-[#e8b84b]/50 transition-colors">
          <div className="text-xs font-semibold text-slate-500 dark:text-[#9fb3c8]">
            Awaiting Approval
          </div>
          <div className="display text-2xl font-bold mt-1 text-[#d49d20] dark:text-[#e8b84b]">
            {pendingApprovals}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-[#9fb3c8] mt-0.5 flex items-center gap-1">
            Check &amp; approve videos <FiArrowRight className="h-3 w-3" />
          </div>
        </Link>
        <Link href="/engage" className="panel rounded-2xl p-4 hover:border-[#00c2a8]/50 transition-colors">
          <div className="text-xs font-semibold text-slate-500 dark:text-[#9fb3c8]">
            AI Reply Drafts
          </div>
          <div className="display text-2xl font-bold mt-1 text-[#00a38d] dark:text-[#00c2a8]">
            {pendingReplies}
          </div>
          <div className="text-[11px] text-slate-500 dark:text-[#9fb3c8] mt-0.5 flex items-center gap-1">
            Review &amp; send replies <FiArrowRight className="h-3 w-3" />
          </div>
        </Link>
      </div>

      {/* Main 2-Column Orchestration Board (Inspired by the Reference Architecture) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Input + Brand Knowledge + Orchestrator */}
        <div className="lg:col-span-5 space-y-5">
          {/* Input Trigger Block */}
          <div className="panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="eyebrow">01 · Company Input</span>
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-[#9fb3c8]">
                Direct Brief &amp; Product Photo
              </span>
            </div>
            <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FiUpload className="text-[#e8b84b]" /> Product / Campaign Trigger
            </h2>
            <p className="text-xs text-slate-600 dark:text-[#9fb3c8] leading-relaxed">
              Instead of noisy external trend scraping, start directly from{" "}
              <strong className="text-slate-900 dark:text-white">{activeCompany.name}</strong>&apos;s
              real products, machines, specs, or campaign briefs.
            </p>
            <div className="space-y-2 pt-1">
              {activeCompany.assets.slice(0, 2).map((asset) => (
                <div
                  key={asset.id}
                  className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-3 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {asset.name}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-[#9fb3c8] truncate">
                      {asset.category} · {asset.specs}
                    </div>
                  </div>
                  <Link
                    href={`/studio?asset=${encodeURIComponent(asset.id)}`}
                    className="shrink-0 px-2.5 py-1 rounded-lg bg-[#0b1f3a] dark:bg-white/10 text-white text-[11px] font-bold hover:opacity-90"
                  >
                    Use
                  </Link>
                </div>
              ))}
            </div>
          </div>

          {/* Knowledge Layer / Brand Voice */}
          <div className="panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="eyebrow">02 · Knowledge Layer</span>
              <Link
                href="/brands"
                className="text-xs font-semibold text-[#c79522] dark:text-[#e8b84b] hover:underline"
              >
                Configure →
              </Link>
            </div>
            <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FiDatabase className="text-[#00c2a8]" /> Brand Voice &amp; Memory
            </h2>
            <p className="text-xs text-slate-600 dark:text-[#9fb3c8] italic border-l-2 border-[#00c2a8] pl-3 py-0.5">
              &ldquo;{activeCompany.brandVoice}&rdquo;
            </p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[#00c2a8]/15 text-[#008d7a] dark:text-[#00c2a8]">
                Lang: {activeCompany.language}
              </span>
              {activeCompany.bannedPhrases.map((phrase) => (
                <span
                  key={phrase}
                  className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-red-500/10 text-red-600 dark:text-red-400"
                >
                  Avoid: {phrase}
                </span>
              ))}
            </div>
          </div>

          {/* Central Orchestrator + Approval Gate */}
          <div className="panel rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="eyebrow">03 · Orchestration</span>
              <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#00c2a8]">
                <FiShield className="h-3.5 w-3.5" /> Guarded Pipeline
              </span>
            </div>
            <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <FiCpu className="text-[#e8b84b]" /> Central Agent Orchestrator
            </h2>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
              {["Input", "Brand Brain", "Script", "AI Video", "Check & Approve", "Publish"].map(
                (step, idx, arr) => (
                  <span key={step} className="inline-flex items-center gap-1.5">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/10 text-slate-800 dark:text-white">
                      {step}
                    </span>
                    {idx < arr.length - 1 && (
                      <span className="text-slate-400 dark:text-[#9fb3c8]">→</span>
                    )}
                  </span>
                ),
              )}
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-white/10 flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold text-slate-900 dark:text-white">
                  Human Check &amp; Approve Gate
                </div>
                <div className="text-[11px] text-slate-500 dark:text-[#9fb3c8]">
                  Require manual approval before publishing videos or sending replies
                </div>
              </div>
              <button
                type="button"
                onClick={() =>
                  updateCompany(activeCompany.id, {
                    approvalRequired: !activeCompany.approvalRequired,
                  })
                }
                className={`px-3 py-1.5 rounded-full text-xs font-bold transition-colors ${
                  activeCompany.approvalRequired
                    ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30"
                    : "bg-slate-200 dark:bg-white/10 text-slate-600 dark:text-slate-300"
                }`}
              >
                {activeCompany.approvalRequired ? "Approval ON" : "Auto-Pilot"}
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: 4 AI Agent Departments */}
        <div className="lg:col-span-7 space-y-5">
          <div className="panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="eyebrow">04 · AI Agent Departments</span>
                <h2 className="display text-xl font-bold text-slate-900 dark:text-white mt-0.5">
                  Creative · Publishing · Engage Team
                </h2>
              </div>
              <Link
                href="/studio"
                className="inline-flex items-center gap-1.5 text-xs font-bold text-[#c79522] dark:text-[#e8b84b] hover:underline"
              >
                <FiSliders className="h-3.5 w-3.5" /> Open Studio
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {agents.map((agent) => {
                const Icon = agentIconMap[agent.id];
                const targetHref =
                  agent.id === "engage"
                    ? "/engage"
                    : agent.id === "publishing"
                      ? "/approvals"
                      : "/studio";

                return (
                  <div
                    key={agent.id}
                    className={`rounded-2xl border p-4 flex flex-col justify-between gap-3 transition-all ${
                      agent.active
                        ? "border-slate-200 dark:border-white/15 bg-slate-50/70 dark:bg-white/[0.04]"
                        : "border-slate-200/60 dark:border-white/5 bg-slate-100/50 dark:bg-white/[0.01] opacity-65"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 rounded-xl bg-[#0b1f3a] dark:bg-[#e8b84b]/15 text-[#e8b84b] flex items-center justify-center shrink-0">
                            <Icon className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-[#00a38d] dark:text-[#00c2a8]">
                              {agent.department}
                            </div>
                            <h3 className="display text-sm font-bold text-slate-900 dark:text-white">
                              {agent.name}
                            </h3>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleAgent(agent.id)}
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            agent.active
                              ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                              : "bg-slate-200 dark:bg-white/10 text-slate-500"
                          }`}
                        >
                          {agent.active ? "Active" : "Paused"}
                        </button>
                      </div>

                      <p className="text-xs text-slate-600 dark:text-[#9fb3c8] leading-relaxed">
                        {agent.description}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-slate-200/70 dark:border-white/10 text-[11px]">
                      <span className="text-slate-500 dark:text-[#9fb3c8] font-medium">
                        {agent.tasksCompleted} runs completed
                      </span>
                      <Link
                        href={targetHref}
                        className="font-bold text-slate-900 dark:text-[#e8b84b] hover:underline flex items-center gap-1"
                      >
                        Open <FiArrowRight className="h-3 w-3" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Agent Outputs for Active Company */}
          <div className="panel rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FiZap className="text-[#e8b84b]" /> Recent Runs — {activeCompany.name}
              </h2>
              <Link
                href="/approvals"
                className="text-xs font-bold text-blue-600 dark:text-[#00c2a8] hover:underline"
              >
                View Queue →
              </Link>
            </div>

            {companyRuns.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 dark:border-white/15 p-6 text-center text-xs text-slate-500 dark:text-[#9fb3c8]">
                No agent runs yet for {activeCompany.name}. Open{" "}
                <Link href="/studio" className="text-[#e8b84b] font-bold underline">
                  AI Video Studio
                </Link>{" "}
                to generate the first video &amp; post.
              </div>
            ) : (
              <div className="space-y-2.5">
                {companyRuns.slice(0, 3).map((run) => (
                  <div
                    key={run.id}
                    className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50/70 dark:bg-white/[0.03] p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-slate-900 dark:text-white truncate">
                          {run.title}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            run.status === "published"
                              ? "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400"
                              : run.status === "scheduled"
                                ? "bg-indigo-500/20 text-indigo-700 dark:text-indigo-300"
                                : run.status === "rejected"
                                  ? "bg-red-500/20 text-red-600 dark:text-red-400"
                                  : "bg-amber-500/20 text-amber-700 dark:text-[#e8b84b]"
                          }`}
                        >
                          {run.status.replace("_", " ")}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-[#9fb3c8]">
                        <span className="flex items-center gap-1">
                          <FiClock className="h-3 w-3" /> {run.scheduledAt}
                        </span>
                        <span>{run.videoFormat} ({run.videoDuration})</span>
                        <span className="inline-flex items-center gap-1.5">
                          {run.platforms.map((p) => (
                            <span key={p}>{CHANNEL_ICON[p]}</span>
                          ))}
                        </span>
                      </div>
                    </div>

                    <Link
                      href="/approvals"
                      className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 text-xs font-bold text-slate-800 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
                    >
                      {run.status === "pending_approval" ? (
                        <>
                          <FiCheckSquare className="h-3.5 w-3.5 text-[#e8b84b]" /> Check &amp; Approve
                        </>
                      ) : (
                        <>
                          <FiCheckCircle className="h-3.5 w-3.5 text-emerald-500" /> Inspect
                        </>
                      )}
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
