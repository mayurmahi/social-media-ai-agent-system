"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  FiCalendar,
  FiCheckCircle,
  FiCheckSquare,
  FiCpu,
  FiFilm,
  FiImage,
  FiLoader,
  FiPlay,
  FiSliders,
  FiUpload,
  FiZap,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import {
  CampaignRun,
  SocialChannelPlatform,
  useAgentStore,
} from "@/lib/agent-store";

const PIPELINE_STEPS = [
  { key: "knowledge", label: "Loading Brand Voice & Product Specs" },
  { key: "content", label: "Content Agent writing Script, Title & Tags" },
  { key: "creative", label: "Creative Agent rendering Video & Visuals" },
  { key: "approval", label: "Packaging for Check & Approve Gate" },
];

export default function StudioPage() {
  const router = useRouter();
  const { activeCompany, addCampaignRun } = useAgentStore();

  const [selectedAssetId, setSelectedAssetId] = useState(
    activeCompany.assets[0]?.id || "",
  );
  const [brief, setBrief] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadedPreview, setUploadedPreview] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState<SocialChannelPlatform[]>([
    "YouTube",
    "LinkedIn",
  ]);
  const [videoFormat, setVideoFormat] =
    useState<CampaignRun["videoFormat"]>("16:9 YouTube Explainer");
  const [scheduleDate, setScheduleDate] = useState("2026-12-12");
  const [scheduleTime, setScheduleTime] = useState("18:00");

  const [isRunning, setIsRunning] = useState(false);
  const [activeStepIndex, setActiveStepIndex] = useState(-1);

  const [title, setTitle] = useState("");
  const [script, setScript] = useState("");
  const [caption, setCaption] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [hasOutputForCompany, setHasOutputForCompany] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const hasOutput = hasOutputForCompany === activeCompany.id;

  const selectedAsset =
    activeCompany.assets.find((a) => a.id === selectedAssetId) ||
    activeCompany.assets[0];

  const togglePlatform = (p: SocialChannelPlatform) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p],
    );
  };

  const handleImagePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadedFileName(file.name);
    setUploadedPreview(URL.createObjectURL(file));
  };

  const handleRunPipeline = async () => {
    if (platforms.length === 0) return;
    setIsRunning(true);
    setHasOutputForCompany(null);
    setSavedNotice(null);

    for (let i = 0; i < PIPELINE_STEPS.length; i++) {
      setActiveStepIndex(i);
      await new Promise((r) => setTimeout(r, 550));
    }

    const assetName = selectedAsset?.name || uploadedFileName || "Product Highlight";
    const specs =
      selectedAsset?.specs ||
      "High-efficiency architecture built for measurable enterprise reliability.";
    const angle =
      brief.trim() ||
      `Showcase how ${assetName} solves customer bottlenecks for ${activeCompany.targetAudience}.`;

    const generatedTitle = `${assetName}: Built for ${activeCompany.industry} | ${activeCompany.name}`.slice(
      0,
      98,
    );
    const generatedScript = `[0:00-0:06 Hook] Looking to level up ${activeCompany.industry} performance without extra manual overhead?\n[0:06-0:24 Core Demo] Meet ${assetName} by ${activeCompany.name}. ${specs}\n[0:24-0:36 Outcome] ${angle}\n[0:36-0:42 CTA] Connect with ${activeCompany.name} (${activeCompany.language}) to book a walkthrough.`;
    const generatedCaption = `${angle}\n\nEngineered for ${activeCompany.targetAudience} — aligned with ${activeCompany.name}'s ${activeCompany.language} brand voice.\n\n#${activeCompany.name.replace(/\s+/g, "")} #AIAutomation #${activeCompany.industry.replace(/[^a-zA-Z0-9]/g, "")}`;
    const generatedTags = [
      activeCompany.name,
      assetName,
      activeCompany.industry,
      "B2B Video",
      "amAIze Agent Layer",
    ].join(", ");

    setTitle(generatedTitle);
    setScript(generatedScript);
    setCaption(generatedCaption);
    setTagsText(generatedTags);
    setHasOutputForCompany(activeCompany.id);
    setIsRunning(false);
    setActiveStepIndex(-1);
  };

  const handleQueueRun = (targetStatus: "pending_approval" | "scheduled") => {
    if (!hasOutput || !title.trim()) return;
    const tags = tagsText
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    addCampaignRun({
      companyId: activeCompany.id,
      assetName: selectedAsset?.name || uploadedFileName || "Custom Campaign",
      brief: brief.trim() || `Automated ${activeCompany.name} campaign`,
      platforms,
      status: targetStatus,
      currentStage: targetStatus === "scheduled" ? "published" : "approval",
      scheduledAt: `${scheduleDate} ${scheduleTime} IST`,
      title: title.trim(),
      script: script.trim(),
      caption: caption.trim(),
      tags,
      videoFormat,
      videoDuration: videoFormat === "9:16 Short / Reel" ? "0:35" : "0:42",
    });

    setSavedNotice(
      targetStatus === "pending_approval"
        ? "Added to Check & Approve queue!"
        : "Approved & scheduled across selected platforms!",
    );
    setTimeout(() => {
      router.push("/approvals");
    }, 900);
  };

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="eyebrow">AI Video &amp; Content Studio</span>
          <h1 className="display text-2xl md:text-3xl font-bold text-slate-900 dark:text-white mt-1">
            Input → Multi-Agent Video &amp; Post Generator
          </h1>
          <p className="text-sm text-slate-600 dark:text-[#9fb3c8] mt-1">
            Active Workspace: <strong className="text-[#e8b84b]">{activeCompany.name}</strong> · Language:{" "}
            {activeCompany.language}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Input & Orchestration Trigger */}
        <div className="lg:col-span-5 panel rounded-2xl p-6 space-y-5">
          <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FiSliders className="text-[#e8b84b]" /> 1. Give Company Input
          </h2>

          {/* Asset / Machine Picker */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#9fb3c8]">
              Select Product / Machine / Module
            </label>
            <select
              value={selectedAssetId}
              onChange={(e) => setSelectedAssetId(e.target.value)}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#e8b84b]/40"
            >
              {activeCompany.assets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.name} ({asset.category})
                </option>
              ))}
            </select>
            {selectedAsset && (
              <p className="text-xs text-slate-500 dark:text-[#9fb3c8] bg-slate-50 dark:bg-white/[0.03] rounded-lg p-2.5 border border-slate-200/70 dark:border-white/5">
                <strong>Specs:</strong> {selectedAsset.specs}
              </p>
            )}
          </div>

          {/* Photo / Visual Reference Upload */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#9fb3c8]">
              Upload Product Photo / Visual Asset (Optional)
            </label>
            <label className="flex items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 dark:border-white/20 bg-slate-50/70 dark:bg-white/[0.02] p-4 cursor-pointer hover:border-[#e8b84b] transition-colors text-xs font-semibold text-slate-600 dark:text-[#9fb3c8]">
              <FiUpload className="h-4 w-4 text-[#e8b84b]" />
              <span>{uploadedFileName || "Drop image or click to attach product photo"}</span>
              <input
                type="file"
                accept="image/*,video/*"
                onChange={handleImagePick}
                className="hidden"
              />
            </label>
          </div>

          {/* Campaign Brief */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#9fb3c8]">
              Campaign Goal / Prompt
            </label>
            <textarea
              rows={3}
              value={brief}
              onChange={(e) => setBrief(e.target.value)}
              placeholder={`e.g. Create a 40s walkthrough showing how ${selectedAsset?.name || "this product"} helps ${activeCompany.targetAudience}...`}
              className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-3 text-sm text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#e8b84b]/40"
            />
          </div>

          {/* Target Platforms */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-[#9fb3c8]">
              Target Platforms
            </label>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "YouTube", icon: FaYoutube, color: "text-red-500" },
                  { id: "LinkedIn", icon: FaLinkedin, color: "text-blue-500" },
                  { id: "Instagram", icon: FaInstagram, color: "text-pink-500" },
                ] as const
              ).map((p) => {
                const Icon = p.icon;
                const selected = platforms.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => togglePlatform(p.id)}
                    className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition-all ${
                      selected
                        ? "border-[#e8b84b] bg-[#e8b84b]/15 text-slate-900 dark:text-white"
                        : "border-slate-200 dark:border-white/10 text-slate-500 dark:text-[#9fb3c8]"
                    }`}
                  >
                    <Icon className={p.color} /> {p.id}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Video Format & Schedule */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
                Video Format
              </label>
              <select
                value={videoFormat}
                onChange={(e) =>
                  setVideoFormat(e.target.value as CampaignRun["videoFormat"])
                }
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              >
                <option value="16:9 YouTube Explainer">16:9 Explainer</option>
                <option value="9:16 Short / Reel">9:16 Short / Reel</option>
                <option value="Product Showcase">Product Showcase</option>
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
                Date (IST)
              </label>
              <input
                type="date"
                value={scheduleDate}
                onChange={(e) => setScheduleDate(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold uppercase text-slate-500 dark:text-[#9fb3c8] mb-1">
                Time (IST)
              </label>
              <input
                type="time"
                value={scheduleTime}
                onChange={(e) => setScheduleTime(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-2.5 py-2 text-xs font-semibold text-slate-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={handleRunPipeline}
            disabled={isRunning || platforms.length === 0}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#e8b84b] hover:bg-[#d9a93c] text-[#061327] px-5 py-3 text-sm font-extrabold shadow-lg shadow-[#e8b84b]/20 disabled:opacity-50 transition-all"
          >
            {isRunning ? (
              <>
                <FiLoader className="h-4 w-4 animate-spin" /> Agents Running...
              </>
            ) : (
              <>
                <FiZap className="h-4 w-4" /> Run AI Agent Pipeline
              </>
            )}
          </button>
        </div>

        {/* RIGHT: Live Agent Execution & Generated Output */}
        <div className="lg:col-span-7 panel rounded-2xl p-6 space-y-5">
          <h2 className="display text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FiCpu className="text-[#00c2a8]" /> 2. Agent Output &amp; Video Preview
          </h2>

          {isRunning && (
            <div className="rounded-2xl border border-[#e8b84b]/30 bg-[#e8b84b]/5 p-5 space-y-3">
              <div className="text-xs font-bold uppercase tracking-wider text-[#e8b84b]">
                Multi-Agent Execution In Progress
              </div>
              <div className="space-y-2.5">
                {PIPELINE_STEPS.map((step, idx) => {
                  const done = idx < activeStepIndex;
                  const current = idx === activeStepIndex;
                  return (
                    <div
                      key={step.key}
                      className={`flex items-center gap-3 text-sm ${
                        done
                          ? "text-emerald-500 font-semibold"
                          : current
                            ? "text-slate-900 dark:text-white font-bold"
                            : "text-slate-400 dark:text-slate-500"
                      }`}
                    >
                      {done ? (
                        <FiCheckCircle className="h-4 w-4 shrink-0" />
                      ) : current ? (
                        <FiLoader className="h-4 w-4 shrink-0 animate-spin text-[#e8b84b]" />
                      ) : (
                        <span className="h-4 w-4 rounded-full border border-current shrink-0" />
                      )}
                      <span>{step.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {!isRunning && !hasOutput && (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/15 p-12 text-center space-y-3">
              <FiFilm className="h-12 w-12 mx-auto text-slate-400 dark:text-[#9fb3c8]" />
              <div className="display text-lg font-bold text-slate-800 dark:text-white">
                Ready to Generate Video &amp; Content
              </div>
              <p className="text-xs text-slate-500 dark:text-[#9fb3c8] max-w-md mx-auto">
                Click <strong>Run AI Agent Pipeline</strong> on the left. Content Agent will
                draft the script in {activeCompany.name}&apos;s brand voice and Creative Agent
                will assemble a video preview for your approval.
              </p>
            </div>
          )}

          {!isRunning && hasOutput && (
            <div className="space-y-4">
              {/* Simulated Video Render Frame */}
              <div className="rounded-2xl overflow-hidden border border-white/15 bg-gradient-to-br from-[#061327] via-[#0b1f3a] to-[#081a33] p-5 text-white relative">
                <div className="flex items-center justify-between text-[11px] text-[#9fb3c8] mb-3">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#00c2a8]">
                    <FiFilm /> AI Video Render Preview ({videoFormat})
                  </span>
                  <span>0:42 · Branded Captions + Voiceover</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-5 aspect-video rounded-xl bg-black/40 border border-white/10 flex flex-col items-center justify-center overflow-hidden relative">
                    {uploadedPreview ? (
                      <img
                        src={uploadedPreview}
                        alt="Product visual"
                        className="h-full w-full object-cover opacity-80"
                      />
                    ) : (
                      <FiImage className="h-8 w-8 text-[#e8b84b]/70" />
                    )}
                    <div className="absolute inset-0 bg-black/30 flex items-center justify-center">
                      <div className="h-11 w-11 rounded-full bg-[#e8b84b] text-[#061327] flex items-center justify-center shadow-lg">
                        <FiPlay className="h-5 w-5 ml-0.5" />
                      </div>
                    </div>
                  </div>
                  <div className="sm:col-span-7 space-y-2">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#e8b84b]">
                      {activeCompany.name} · Auto-Captioned Scene Preview
                    </div>
                    <div className="display text-base font-bold leading-snug">{title}</div>
                    <p className="text-xs text-[#9fb3c8] line-clamp-3 whitespace-pre-line">
                      {script}
                    </p>
                  </div>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9fb3c8] mb-1">
                    Generated Title (Editable)
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3.5 py-2.5 text-sm font-semibold text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9fb3c8] mb-1">
                    AI Voiceover Script (Editable)
                  </label>
                  <textarea
                    rows={4}
                    value={script}
                    onChange={(e) => setScript(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-3 text-xs text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9fb3c8] mb-1">
                    Post Caption &amp; Description (Editable)
                  </label>
                  <textarea
                    rows={3}
                    value={caption}
                    onChange={(e) => setCaption(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] p-3 text-xs text-slate-900 dark:text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-[#9fb3c8] mb-1">
                    SEO Tags (Comma-separated)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-3.5 py-2 text-xs text-slate-900 dark:text-white outline-none"
                  />
                </div>
              </div>

              {savedNotice && (
                <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
                  <FiCheckCircle /> {savedNotice}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => handleQueueRun("pending_approval")}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#e8b84b] text-[#b98515] dark:text-[#e8b84b] hover:bg-[#e8b84b]/10 px-4 py-2.5 text-xs font-extrabold"
                >
                  <FiCheckSquare className="h-4 w-4" /> Send to Approval Queue
                </button>
                <button
                  type="button"
                  onClick={() => handleQueueRun("scheduled")}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 text-xs font-extrabold"
                >
                  <FiCalendar className="h-4 w-4" /> Approve &amp; Schedule ({scheduleTime} IST)
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
