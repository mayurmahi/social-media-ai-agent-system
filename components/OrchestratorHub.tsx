"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  FiCheck,
  FiClock,
  FiDatabase,
  FiEdit3,
  FiMessageCircle,
  FiSend,
  FiVideo,
} from "react-icons/fi";

export type AgentId =
  | "brand"
  | "content"
  | "video"
  | "scheduler"
  | "publisher"
  | "engage";

export type AgentRunState = "idle" | "active" | "done";

export interface AgentNodeMeta {
  id: AgentId;
  title: string;
  role: string;
  angleDeg: number;
  accent: string;
}

export const ORCHESTRATION_AGENTS: AgentNodeMeta[] = [
  {
    id: "brand",
    title: "Brand Voice Agent",
    role: "amAIze Memory",
    angleDeg: -90,
    accent: "#38BDF8",
  },
  {
    id: "content",
    title: "Content Agent",
    role: "Script · Title · Tags",
    angleDeg: -30,
    accent: "#E8B84B",
  },
  {
    id: "video",
    title: "Video Agent",
    role: "AI Video & Visuals",
    angleDeg: 30,
    accent: "#A855F7",
  },
  {
    id: "scheduler",
    title: "Scheduler Agent",
    role: "Auto Best Slot",
    angleDeg: 90,
    accent: "#00C2A8",
  },
  {
    id: "publisher",
    title: "Publisher Agent",
    role: "YT · IG · LinkedIn",
    angleDeg: 150,
    accent: "#F97316",
  },
  {
    id: "engage",
    title: "Engage Agent",
    role: "24/7 Auto-Replies",
    angleDeg: 210,
    accent: "#22C55E",
  },
];

const AGENT_ICONS: Record<AgentId, React.ComponentType<{ className?: string }>> = {
  brand: FiDatabase,
  content: FiEdit3,
  video: FiVideo,
  scheduler: FiClock,
  publisher: FiSend,
  engage: FiMessageCircle,
};

interface Props {
  states: Record<AgentId, AgentRunState>;
  selectedAgent: AgentId;
  onSelectAgent: (id: AgentId) => void;
  isOrchestrating: boolean;
  allDone: boolean;
}

export default function OrchestratorHub({
  states,
  selectedAgent,
  onSelectAgent,
  isOrchestrating,
  allDone,
}: Props) {
  const cx = 260;
  const cy = 260;
  const radius = 176;

  return (
    <div className="relative w-full max-w-[540px] aspect-square mx-auto select-none flex items-center justify-center">
      {/* Ambient Radial Glow */}
      <div
        className={`pointer-events-none absolute inset-12 rounded-full blur-3xl transition-opacity duration-700 ${
          isOrchestrating
            ? "bg-[#e8b84b]/20 opacity-100"
            : allDone
              ? "bg-[#00c2a8]/15 opacity-90"
              : "bg-[#38bdf8]/10 opacity-70"
        }`}
      />

      {/* SVG Orbital Rings & Curved Energy Connectors */}
      <svg
        viewBox="0 0 520 520"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#E8B84B" stopOpacity="0.32" />
            <stop offset="60%" stopColor="#00C2A8" stopOpacity="0.12" />
            <stop offset="100%" stopColor="#061327" stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={cx} cy={cy} r={240} fill="url(#coreGlow)" />

        {/* Outer dashed & solid rings inspired by radial Mother AI view */}
        <circle
          cx={cx}
          cy={cy}
          r={228}
          fill="none"
          stroke="rgba(232,184,75,0.22)"
          strokeWidth="1"
          strokeDasharray="4 6"
        />
        <circle
          cx={cx}
          cy={cy}
          r={176}
          fill="none"
          stroke="rgba(56,189,248,0.18)"
          strokeWidth="1.2"
        />
        <circle
          cx={cx}
          cy={cy}
          r={106}
          fill="none"
          stroke="rgba(0,194,168,0.2)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {/* Curved Connector Paths from Center Core to Each Agent */}
        {ORCHESTRATION_AGENTS.map((agent) => {
          const rad = (agent.angleDeg * Math.PI) / 180;
          const x2 = cx + radius * Math.cos(rad);
          const y2 = cy + radius * Math.sin(rad);

          // Slight perpendicular curve offset for organic neural feel
          const midX = (cx + x2) / 2 + Math.sin(rad) * 18;
          const midY = (cy + y2) / 2 - Math.cos(rad) * 18;
          const d = `M ${cx} ${cy} Q ${midX} ${midY} ${x2} ${y2}`;

          const st = states[agent.id];
          const isActive = st === "active";
          const isDone = st === "done";

          return (
            <g key={agent.id}>
              <path
                d={d}
                fill="none"
                stroke={
                  isActive
                    ? agent.accent
                    : isDone
                      ? "rgba(0, 194, 168, 0.55)"
                      : "rgba(159, 179, 200, 0.22)"
                }
                strokeWidth={isActive ? 2.5 : isDone ? 1.8 : 1.2}
                strokeDasharray={isActive ? "6 4" : undefined}
              />
              {isActive && (
                <circle r="4.5" fill={agent.accent}>
                  <animateMotion dur="1.1s" repeatCount="indefinite" path={d} />
                </circle>
              )}
            </g>
          );
        })}
      </svg>

      {/* Center Hub: amAIze Orchestrator ("Mother AI") */}
      <motion.div
        animate={
          isOrchestrating
            ? { scale: [1, 1.04, 1] }
            : { scale: 1 }
        }
        transition={{ duration: 1.8, repeat: isOrchestrating ? Infinity : 0 }}
        className="relative z-10 h-36 w-36 sm:h-40 sm:w-40 rounded-full bg-gradient-to-b from-[#0f294d] to-[#061327] border border-[#e8b84b]/50 shadow-[0_0_45px_rgba(232,184,75,0.22)] flex flex-col items-center justify-center text-center p-3"
      >
        <div className="h-9 w-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center p-1.5 mb-1.5">
          <img
            src="/icon.png"
            alt="amAIze"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="display text-xs sm:text-sm font-extrabold tracking-wide text-white">
          amAIze AI
        </div>
        <div className="text-[9px] font-bold uppercase tracking-[0.18em] text-[#e8b84b]">
          Orchestrator
        </div>

        {/* Mini signal bars */}
        <div className="flex items-end gap-0.5 h-3 mt-2">
          {[40, 85, 60, 100, 55, 75].map((h, i) => (
            <span
              key={i}
              style={{ height: isOrchestrating ? `${h}%` : "35%" }}
              className={`w-1 rounded-full transition-all duration-300 ${
                isOrchestrating
                  ? "bg-[#e8b84b] animate-pulse"
                  : allDone
                    ? "bg-[#00c2a8]"
                    : "bg-slate-400/50"
              }`}
            />
          ))}
        </div>
        <div className="mt-1 text-[9px] font-semibold text-[#9fb3c8]">
          {isOrchestrating
            ? "ORCHESTRATING..."
            : allDone
              ? "PIPELINE COMPLETE"
              : "READY FOR INPUT"}
        </div>
      </motion.div>

      {/* 6 Orbiting Agent Nodes */}
      {ORCHESTRATION_AGENTS.map((agent) => {
        const Icon = AGENT_ICONS[agent.id];
        const rad = (agent.angleDeg * Math.PI) / 180;
        const leftPct = 50 + (radius / 520) * 100 * Math.cos(rad);
        const topPct = 50 + (radius / 520) * 100 * Math.sin(rad);

        const st = states[agent.id];
        const isSelected = selectedAgent === agent.id;
        const isActive = st === "active";
        const isDone = st === "done";

        return (
          <button
            key={agent.id}
            type="button"
            onClick={() => onSelectAgent(agent.id)}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: "translate(-50%, -50%)",
              borderColor: isActive
                ? agent.accent
                : isSelected
                  ? "#E8B84B"
                  : isDone
                    ? "rgba(0, 194, 168, 0.55)"
                    : "rgba(255, 255, 255, 0.16)",
            }}
            className={`absolute z-20 w-[104px] sm:w-[116px] rounded-2xl border bg-[#081a33]/95 backdrop-blur-md px-2.5 py-2 text-center transition-all duration-300 cursor-pointer hover:scale-105 ${
              isActive
                ? "shadow-[0_0_24px_rgba(232,184,75,0.35)] scale-105"
                : isSelected
                  ? "shadow-[0_0_20px_rgba(232,184,75,0.22)]"
                  : "shadow-lg"
            }`}
          >
            <div className="flex items-center justify-center mb-1 relative">
              <div
                style={{
                  color: agent.accent,
                  backgroundColor: `${agent.accent}1f`,
                }}
                className="h-7 w-7 rounded-full flex items-center justify-center"
              >
                <Icon className="h-3.5 w-3.5" />
              </div>
              {isDone && (
                <span className="absolute -top-0.5 right-2 h-4 w-4 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                  <FiCheck className="h-2.5 w-2.5" />
                </span>
              )}
              {isActive && (
                <span className="absolute -top-0.5 right-2 h-2.5 w-2.5 rounded-full bg-[#e8b84b] animate-ping" />
              )}
            </div>
            <div className="display text-[11px] font-bold text-white leading-tight">
              {agent.title}
            </div>
            <div className="text-[9px] text-[#9fb3c8] leading-tight mt-0.5 truncate">
              {agent.role}
            </div>
          </button>
        );
      })}
    </div>
  );
}
