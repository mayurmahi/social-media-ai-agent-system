"use client";

import React, { useState } from "react";
import {
  FiCheckCircle,
  FiFilm,
  FiImage,
  FiLoader,
  FiPlay,
  FiRotateCcw,
  FiUpload,
  FiX,
  FiZap,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import OrchestratorHub, {
  AgentId,
  AgentRunState,
  ORCHESTRATION_AGENTS,
} from "@/components/OrchestratorHub";

interface UploadedImage {
  id: string;
  name: string;
  url: string;
}

interface AutonomousOutput {
  brandVoiceSummary: string;
  title: string;
  script: string;
  caption: string;
  tags: string[];
  videoDuration: string;
  videoFormat: string;
  scheduledSlot: string;
  platforms: ("YouTube" | "Instagram" | "LinkedIn")[];
  sampleReply: {
    viewer: string;
    comment: string;
    aiReply: string;
  };
}

const INITIAL_STATES: Record<AgentId, AgentRunState> = {
  brand: "idle",
  content: "idle",
  video: "idle",
  scheduler: "idle",
  publisher: "idle",
  engage: "idle",
};

const QUICK_PROMPTS = [
  "ProofForge launch: show how students turn lab projects into verified credentials.",
  "Campus Hiring Hub: how companies shortlist verified engineering talent faster.",
  "Industry PoC Challenge: connecting universities and enterprises on real problems.",
];

export default function AmaizeAgentLayerPage() {
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [prompt, setPrompt] = useState("");
  const [agentStates, setAgentStates] =
    useState<Record<AgentId, AgentRunState>>(INITIAL_STATES);
  const [selectedAgent, setSelectedAgent] = useState<AgentId>("content");
  const [isOrchestrating, setIsOrchestrating] = useState(false);
  const [allDone, setAllDone] = useState(false);
  const [output, setOutput] = useState<AutonomousOutput | null>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const added = files.slice(0, 4).map((file, idx) => ({
      id: `${Date.now()}-${idx}`,
      name: file.name,
      url: URL.createObjectURL(file),
    }));
    setImages((prev) => [...prev, ...added].slice(0, 4));
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleReset = () => {
    setIsOrchestrating(false);
    setAllDone(false);
    setOutput(null);
    setAgentStates(INITIAL_STATES);
    setSelectedAgent("content");
  };

  const handleLaunchAgents = async () => {
    const brief =
      prompt.trim() ||
      "Showcase how amAIze connects students, universities, and industry with verified proof of skill.";

    setIsOrchestrating(true);
    setAllDone(false);
    setOutput(null);
    setAgentStates(INITIAL_STATES);

    const sequence: AgentId[] = [
      "brand",
      "content",
      "video",
      "scheduler",
      "publisher",
      "engage",
    ];

    for (const id of sequence) {
      setSelectedAgent(id);
      setAgentStates((prev) => ({ ...prev, [id]: "active" }));
      await new Promise((r) => setTimeout(r, 650));
      setAgentStates((prev) => ({ ...prev, [id]: "done" }));
    }

    const shortTopic = brief.split(/[.:]/)[0].trim().slice(0, 62);
    setOutput({
      brandVoiceSummary:
        "amAIze Voice Applied · Energetic, proof-driven, student & industry clear.",
      title: `${shortTopic} | amAIze`,
      script: `[0:00–0:06 Hook] ${shortTopic} — without the guesswork.\n[0:06–0:26 Visuals] Combining ${images.length > 0 ? `${images.length} uploaded visual(s)` : "amAIze UI showcase"} with dynamic motion captions & voiceover.\n[0:26–0:36 CTA] Explore the amAIze ecosystem today.`,
      caption: `${brief}\n\nBuilt autonomously by the amAIze AI Agent Layer.\n#amAIze #ProofOfSkill #EdTech #FutureOfWork`,
      tags: ["amAIze", "ProofOfSkill", "CampusHiring", "EdTechIndia", "IndustryConnect"],
      videoDuration: "0:36",
      videoFormat: "16:9 YouTube + 9:16 Reel",
      scheduledSlot: "Today, 6:30 PM IST (AI Selected Peak Slot)",
      platforms: ["YouTube", "Instagram", "LinkedIn"],
      sampleReply: {
        viewer: "Aarav Sharma",
        comment: "How can our college join this?",
        aiReply:
          "Hi Aarav! Universities can onboard directly via the amAIze University portal — we've sent your request to our onboarding guide.",
      },
    });

    setIsOrchestrating(false);
    setAllDone(true);
    setSelectedAgent("video");
  };

  const activeMeta =
    ORCHESTRATION_AGENTS.find((a) => a.id === selectedAgent) ||
    ORCHESTRATION_AGENTS[0];

  return (
    <div className="min-h-screen bg-[#061327] text-white flex flex-col relative overflow-hidden">
      {/* Subtle amAIze Background Gradients */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <div className="absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-[#e8b84b]/10 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-96 w-96 rounded-full bg-[#00c2a8]/10 blur-3xl" />
      </div>

      {/* Minimal Top Bar */}
      <header className="relative z-10 border-b border-white/10 bg-[#061327]/80 backdrop-blur-md">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-xl bg-[#0b1f3a] border border-white/15 p-1 flex items-center justify-center">
              <img
                src="/icon.png"
                alt="amAIze"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="display text-base font-extrabold tracking-tight text-white leading-none">
                amAIze{" "}
                <span className="text-[#e8b84b] font-bold">
                  AI Agent Layer
                </span>
              </div>
              <div className="text-[11px] text-[#9fb3c8] mt-0.5">
                Multi-Agent Autonomous Social Orchestration
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-bold bg-[#0b1f3a] border border-white/15 text-[#00c2a8]">
              <span
                className={`h-2 w-2 rounded-full ${
                  isOrchestrating
                    ? "bg-[#e8b84b] animate-ping"
                    : "bg-[#00c2a8]"
                }`}
              />
              {isOrchestrating ? "Agents Running" : "6 Agents Connected"}
            </span>
            {(allDone || prompt || images.length > 0) && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-white/15 text-xs font-semibold text-[#9fb3c8] hover:text-white hover:bg-white/5 transition-colors"
              >
                <FiRotateCcw className="h-3.5 w-3.5" /> Reset
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main 3-Zone Command Screen */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-8 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* ZONE 1 (LEFT): One-Time Human Input */}
        <section className="lg:col-span-3 panel rounded-2xl p-5 space-y-4">
          <div>
            <span className="eyebrow">Step 1 · Human Input Only</span>
            <h1 className="display text-lg font-bold text-white mt-1">
              Drop Images &amp; Short Text
            </h1>
            <p className="text-xs text-[#9fb3c8] mt-1">
              Give raw media + brief once. Agents handle content, video, scheduling, publishing, and replies.
            </p>
          </div>

          {/* Image Drop Zone */}
          <div className="space-y-2">
            <label className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-white/20 bg-white/[0.02] hover:border-[#e8b84b]/60 p-4 cursor-pointer transition-colors text-center">
              <FiUpload className="h-5 w-5 text-[#e8b84b]" />
              <span className="text-xs font-semibold text-white">
                Add Images / Product Visuals
              </span>
              <span className="text-[10px] text-[#9fb3c8]">
                Up to 4 images (PNG, JPG)
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>

            {images.length > 0 && (
              <div className="grid grid-cols-4 gap-2">
                {images.map((img) => (
                  <div
                    key={img.id}
                    className="relative aspect-square rounded-lg overflow-hidden border border-white/15 bg-black/40"
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      className="h-full w-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(img.id)}
                      className="absolute top-0.5 right-0.5 h-4 w-4 rounded-full bg-black/70 text-white flex items-center justify-center"
                      aria-label="Remove image"
                    >
                      <FiX className="h-2.5 w-2.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Short Text Prompt */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9fb3c8]">
              Short Brief
            </label>
            <textarea
              rows={3}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="e.g. Highlight how amAIze connects students & industry with verified proof..."
              className="w-full rounded-xl border border-white/15 bg-[#061327] p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:ring-2 focus:ring-[#e8b84b]/40"
            />
          </div>

          {/* Quick Sample Prompts */}
          <div className="space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#9fb3c8]">
              Quick Try
            </span>
            <div className="flex flex-col gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setPrompt(q)}
                  className="text-left text-[11px] text-[#9fb3c8] hover:text-white bg-white/[0.03] hover:bg-white/[0.07] border border-white/10 rounded-lg px-2.5 py-1.5 transition-colors line-clamp-1"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Single Autonomous Launch Button */}
          <button
            type="button"
            onClick={handleLaunchAgents}
            disabled={isOrchestrating}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8b84b] hover:bg-[#d9a93c] text-[#061327] py-3 px-4 text-sm font-extrabold shadow-lg shadow-[#e8b84b]/20 disabled:opacity-60 transition-all cursor-pointer"
          >
            {isOrchestrating ? (
              <>
                <FiLoader className="h-4 w-4 animate-spin" /> Agents Orchestrating...
              </>
            ) : (
              <>
                <FiZap className="h-4 w-4" /> Launch AI Agents
              </>
            )}
          </button>
        </section>

        {/* ZONE 2 (CENTER): Radial Multi-Agent Orchestrator */}
        <section className="lg:col-span-5 flex flex-col items-center justify-center">
          <OrchestratorHub
            states={agentStates}
            selectedAgent={selectedAgent}
            onSelectAgent={setSelectedAgent}
            isOrchestrating={isOrchestrating}
            allDone={allDone}
          />
        </section>

        {/* ZONE 3 (RIGHT): Autonomous Agent Output Inspector */}
        <section className="lg:col-span-4 panel rounded-2xl p-5 space-y-4 min-h-[460px] flex flex-col">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div>
              <span className="eyebrow">Autonomous Layer Output</span>
              <h2 className="display text-lg font-bold text-white mt-0.5">
                {activeMeta.title}
              </h2>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                agentStates[selectedAgent] === "done"
                  ? "bg-emerald-500/20 text-emerald-400"
                  : agentStates[selectedAgent] === "active"
                    ? "bg-[#e8b84b]/20 text-[#e8b84b]"
                    : "bg-white/10 text-[#9fb3c8]"
              }`}
            >
              {agentStates[selectedAgent]}
            </span>
          </div>

          {!output ? (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-4 space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center text-[#e8b84b]">
                {isOrchestrating ? (
                  <FiLoader className="h-6 w-6 animate-spin" />
                ) : (
                  <FiFilm className="h-6 w-6" />
                )}
              </div>
              <div className="display text-sm font-bold text-white">
                {isOrchestrating
                  ? `Running ${activeMeta.title}...`
                  : "Click 'Launch AI Agents' to Start"}
              </div>
              <p className="text-xs text-[#9fb3c8] max-w-xs">
                Click any agent around the orchestrator ring to inspect what it autonomously creates and publishes.
              </p>

              {/* Agent Status Checklist */}
              <div className="w-full space-y-1.5 pt-2 text-left">
                {ORCHESTRATION_AGENTS.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center justify-between text-[11px] px-3 py-1.5 rounded-lg bg-white/[0.03] border border-white/5"
                  >
                    <span className="text-slate-200 font-medium">{a.title}</span>
                    <span
                      className={
                        agentStates[a.id] === "done"
                          ? "text-emerald-400 font-bold"
                          : agentStates[a.id] === "active"
                            ? "text-[#e8b84b] font-bold"
                            : "text-slate-500"
                      }
                    >
                      {agentStates[a.id] === "done"
                        ? "Done"
                        : agentStates[a.id] === "active"
                          ? "Working..."
                          : "Waiting"}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="flex-1 space-y-3 overflow-y-auto">
              {/* Auto-Generated Video Preview Card */}
              <div className="rounded-xl border border-white/15 bg-[#040d1c] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-[11px] text-[#00c2a8] font-bold">
                  <span className="flex items-center gap-1.5">
                    <FiFilm /> AI Generated Video ({output.videoDuration})
                  </span>
                  <span>{output.videoFormat}</span>
                </div>
                <div className="aspect-video rounded-lg bg-[#0b1f3a] border border-white/10 relative overflow-hidden flex items-center justify-center">
                  {images[0] ? (
                    <img
                      src={images[0].url}
                      alt="Video source"
                      className="h-full w-full object-cover opacity-75"
                    />
                  ) : (
                    <FiImage className="h-8 w-8 text-[#e8b84b]/60" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent flex flex-col justify-between p-3">
                    <span className="self-start px-2 py-0.5 rounded bg-[#e8b84b] text-[#061327] text-[9px] font-black uppercase">
                      amAIze AI Video
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white line-clamp-1">
                        {output.title}
                      </span>
                      <span className="h-8 w-8 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
                        <FiPlay className="h-3.5 w-3.5 text-white ml-0.5" />
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Agent-Specific Detail View */}
              {selectedAgent === "brand" && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs space-y-1.5">
                  <div className="font-bold text-[#38bdf8]">Brand Memory Applied</div>
                  <p className="text-[#9fb3c8]">{output.brandVoiceSummary}</p>
                </div>
              )}

              {(selectedAgent === "content" || selectedAgent === "video") && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs space-y-2">
                  <div className="font-bold text-[#e8b84b]">
                    Script, Caption &amp; SEO Tags
                  </div>
                  <p className="text-slate-200 whitespace-pre-line">{output.script}</p>
                  <p className="text-[#9fb3c8] border-t border-white/10 pt-2">
                    {output.caption}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {output.tags.map((t) => (
                      <span
                        key={t}
                        className="px-2 py-0.5 rounded bg-white/10 text-[10px] text-[#9fb3c8]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(selectedAgent === "scheduler" || selectedAgent === "publisher") && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs space-y-2.5">
                  <div className="font-bold text-[#00c2a8]">
                    Autonomous Schedule &amp; Distribution
                  </div>
                  <div className="text-white font-semibold">
                    Slot: {output.scheduledSlot}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {output.platforms.map((p) => (
                      <span
                        key={p}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/25 text-emerald-300 font-semibold"
                      >
                        {p === "YouTube" && <FaYoutube className="text-red-400" />}
                        {p === "Instagram" && <FaInstagram className="text-pink-400" />}
                        {p === "LinkedIn" && <FaLinkedin className="text-blue-400" />}
                        {p} · Queued
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {selectedAgent === "engage" && (
                <div className="rounded-xl bg-white/[0.04] border border-white/10 p-3.5 text-xs space-y-2">
                  <div className="font-bold text-emerald-400">
                    24/7 Autonomous Comment Reply
                  </div>
                  <div className="text-[#9fb3c8]">
                    <strong className="text-white">{output.sampleReply.viewer}:</strong>{" "}
                    &ldquo;{output.sampleReply.comment}&rdquo;
                  </div>
                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/20 p-2.5 text-emerald-200">
                    <strong>AI Reply:</strong> {output.sampleReply.aiReply}
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 p-3 text-xs text-emerald-300 flex items-center gap-2 font-semibold">
                <FiCheckCircle className="h-4 w-4 shrink-0" />
                All 6 amAIze agents completed automatically. Click any agent node to inspect.
              </div>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
