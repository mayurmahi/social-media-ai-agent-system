"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  FiCheck,
  FiClock,
  FiFilm,
  FiImage,
  FiPlay,
  FiX,
} from "react-icons/fi";
import { FaInstagram, FaLinkedin, FaYoutube } from "react-icons/fa";
import { AGENTS, AgentId, AgentStatus } from "./OrchestratorHub";

export interface AgentRunOutput {
  brandVoice: string;
  toneTags: string[];
  title: string;
  script: string;
  tags: string[];
  videoDuration: string;
  videoFormat: string;
  scheduleTime: string;
  platforms: ("YouTube" | "Instagram" | "LinkedIn")[];
  replies: { author: string; comment: string; reply: string }[];
}

export type ApprovalState = "Pending" | "Approved" | "Rejected";

interface Props {
  selectedAgent: AgentId | null;
  statuses: Record<AgentId, AgentStatus>;
  output: AgentRunOutput | null;
  previewImageUrl?: string;
  approval: ApprovalState;
  onApprove: () => void;
  onReject: () => void;
  onClose: () => void;
}

export default function AgentDrawer({
  selectedAgent,
  statuses,
  output,
  previewImageUrl,
  approval,
  onApprove,
  onReject,
  onClose,
}: Props) {
  const prefersReducedMotion = useReducedMotion();
  const agent = AGENTS.find((a) => a.id === selectedAgent);

  return (
    <AnimatePresence mode="wait">
      {selectedAgent && agent && (
        <motion.aside
          key={selectedAgent}
          initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, x: 40 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="fixed right-4 top-[72px] bottom-4 z-40 w-[370px] max-w-[calc(100vw-2rem)] cortex-card p-4 flex flex-col gap-3 overflow-hidden"
        >
          {/* Minimal Header */}
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#3fe0e8]/20 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="cortex-chip px-2 py-0.5 rounded text-[10px] font-bold uppercase">
                {statuses[selectedAgent]}
              </span>
              <h2 className="hud-font text-base font-bold text-white truncate">
                {agent.name}
              </h2>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="cortex-demo-badge px-2 py-0.5 rounded-full text-[10px] font-bold uppercase">
                Demo
              </span>
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg text-[#8fb4c4] hover:text-white hover:bg-white/10 transition-colors"
                aria-label="Close panel"
              >
                <FiX className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Minimal Output Content */}
          <div className="flex-1 overflow-y-auto cortex-scroll space-y-2.5 pr-1">
            {!output ? (
              <div className="cortex-fact p-6 text-center">
                <span className="hud-font text-xs font-bold uppercase tracking-wider text-[#7fa3b3]">
                  {statuses[selectedAgent]}
                </span>
              </div>
            ) : (
              <>
                {selectedAgent === "brand" && (
                  <>
                    <div className="cortex-fact p-3 space-y-1">
                      <span className="hud-font text-[10px] uppercase tracking-wider text-[#7fa3b3]">
                        Voice
                      </span>
                      <div className="text-sm font-bold text-white">
                        {output.brandVoice}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {output.toneTags.map((tag) => (
                        <span
                          key={tag}
                          className="cortex-chip px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {selectedAgent === "content" && (
                  <>
                    <div className="cortex-fact p-3 space-y-1">
                      <span className="hud-font text-[10px] uppercase tracking-wider text-[#7fa3b3]">
                        Title
                      </span>
                      <div className="text-sm font-bold text-white">
                        {output.title}
                      </div>
                    </div>
                    <div className="cortex-fact p-3 space-y-1">
                      <span className="hud-font text-[10px] uppercase tracking-wider text-[#7fa3b3]">
                        Script
                      </span>
                      <div className="text-xs font-semibold text-[#d6eef7] whitespace-pre-line leading-relaxed">
                        {output.script}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {output.tags.map((t) => (
                        <span
                          key={t}
                          className="cortex-demo-badge px-2 py-0.5 rounded-full text-[10px] font-bold"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  </>
                )}

                {selectedAgent === "video" && (
                  <>
                    <div className="cortex-fact overflow-hidden relative aspect-video flex items-center justify-center">
                      {previewImageUrl ? (
                        <img
                          src={previewImageUrl}
                          alt="Preview"
                          className="h-full w-full object-cover opacity-80"
                        />
                      ) : (
                        <FiImage className="h-8 w-8 text-[#3fe0e8]/50" />
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-[#030e18] via-transparent to-transparent flex items-center justify-center">
                        <div className="h-10 w-10 rounded-full bg-[#3fe0e8]/25 border border-[#3fe0e8] text-white flex items-center justify-center">
                          <FiPlay className="h-4 w-4 ml-0.5" />
                        </div>
                      </div>
                      <span className="absolute bottom-2 left-2.5 cortex-chip px-2 py-0.5 rounded text-[10px] font-bold flex items-center gap-1">
                        <FiFilm className="h-3 w-3" /> {output.videoDuration}
                      </span>
                    </div>
                    <div className="cortex-fact p-3 flex items-center justify-between">
                      <span className="hud-font text-[10px] uppercase tracking-wider text-[#7fa3b3]">
                        Format
                      </span>
                      <span className="text-xs font-bold text-white">
                        {output.videoFormat}
                      </span>
                    </div>
                  </>
                )}

                {selectedAgent === "scheduler" && (
                  <div className="cortex-fact p-3.5 flex items-center justify-between gap-2">
                    <span className="hud-font text-[10px] uppercase tracking-wider text-[#7fa3b3] flex items-center gap-1.5">
                      <FiClock className="text-[#3fe0e8]" /> Slot
                    </span>
                    <span className="hud-font text-sm font-bold text-[#9bff7a]">
                      {output.scheduleTime}
                    </span>
                  </div>
                )}

                {selectedAgent === "publisher" && (
                  <div className="space-y-2">
                    {output.platforms.map((p) => (
                      <div
                        key={p}
                        className="cortex-fact px-3 py-2.5 flex items-center justify-between"
                      >
                        <span className="flex items-center gap-2 text-sm font-bold text-white">
                          {p === "YouTube" && <FaYoutube className="text-red-500" />}
                          {p === "Instagram" && <FaInstagram className="text-pink-400" />}
                          {p === "LinkedIn" && <FaLinkedin className="text-sky-400" />}
                          {p}
                        </span>
                        <span className="hud-font text-[11px] font-bold text-[#9bff7a] uppercase">
                          {approval === "Approved"
                            ? "Scheduled"
                            : approval === "Rejected"
                              ? "Halted"
                              : "Ready"}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {selectedAgent === "engage" && (
                  <div className="space-y-2">
                    {output.replies.map((item) => (
                      <div key={item.author} className="cortex-fact p-3 space-y-1.5">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-white">{item.author}</span>
                          <span className="text-[#3fe0e8] hud-font font-bold uppercase text-[10px]">
                            Draft
                          </span>
                        </div>
                        <div className="text-xs text-[#8fb4c4]">&ldquo;{item.comment}&rdquo;</div>
                        <div className="text-xs font-semibold text-[#9bff7a] pt-1 border-t border-white/10">
                          {item.reply}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Single Clear Approve / Reject Control */}
          {output && (
            <div className="pt-2.5 border-t border-[#3fe0e8]/20 flex items-center justify-between gap-2 shrink-0">
              <span
                className={`hud-font text-[11px] font-bold uppercase ${
                  approval === "Approved"
                    ? "text-[#9bff7a]"
                    : approval === "Rejected"
                      ? "text-[#ff6b9d]"
                      : "text-[#ffb84d]"
                }`}
              >
                {approval}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onReject}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold hud-font uppercase transition-colors cursor-pointer ${
                    approval === "Rejected"
                      ? "bg-[#d6336c] border-[#d6336c] text-white"
                      : "border-[#d6336c]/60 text-[#ff6b9d] hover:bg-[#d6336c]/15"
                  }`}
                >
                  Reject
                </button>
                <button
                  type="button"
                  onClick={onApprove}
                  className="cortex-btn px-4 py-1.5 text-xs uppercase flex items-center gap-1.5 cursor-pointer"
                >
                  <FiCheck className="h-3.5 w-3.5" /> Approve
                </button>
              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
