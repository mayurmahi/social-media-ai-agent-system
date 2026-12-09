"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  FiAlertCircle,
  FiCheck,
  FiClock,
  FiCpu,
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

export type AgentStatus = "Idle" | "Working" | "Done" | "Failed";

export interface AgentMeta {
  id: AgentId;
  name: string;
  angleDeg: number;
}

export const AGENTS: AgentMeta[] = [
  { id: "brand", name: "Brand Voice", angleDeg: -90 },
  { id: "content", name: "Content", angleDeg: -30 },
  { id: "video", name: "Video", angleDeg: 30 },
  { id: "scheduler", name: "Scheduler", angleDeg: 90 },
  { id: "publisher", name: "Publisher", angleDeg: 150 },
  { id: "engage", name: "Engage", angleDeg: 210 },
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
  statuses: Record<AgentId, AgentStatus>;
  selectedAgent: AgentId | null;
  onSelectAgent: (id: AgentId) => void;
  isRunning: boolean;
  progressPct: number;
}

export default function OrchestratorHub({
  statuses,
  selectedAgent,
  onSelectAgent,
  isRunning,
  progressPct,
}: Props) {
  const prefersReducedMotion = useReducedMotion();
  const cx = 260;
  const cy = 260;
  const radius = 178;
  const ringCircumference = 2 * Math.PI * 66;
  const ringOffset = ringCircumference * (1 - progressPct / 100);

  return (
    <div className="relative w-full max-w-[520px] aspect-square mx-auto select-none flex items-center justify-center">
      {/* Holographic Aura */}
      <div
        className="pointer-events-none absolute inset-12 rounded-full blur-3xl transition-opacity duration-500"
        style={{
          background:
            "radial-gradient(circle, rgba(63,224,232,0.22) 0%, rgba(53,220,198,0.08) 55%, transparent 75%)",
          opacity: isRunning ? 1 : 0.65,
        }}
      />

      {/* SVG Orbital Grid & Flowing Particle Connectors */}
      <svg
        viewBox="0 0 520 520"
        className="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <filter id="cyanGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <circle
          cx={cx}
          cy={cy}
          r={228}
          fill="none"
          stroke="rgba(63,224,232,0.16)"
          strokeWidth="1"
          strokeDasharray="4 7"
        />
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill="none"
          stroke="rgba(63,224,232,0.24)"
          strokeWidth="1.25"
        />
        <circle
          cx={cx}
          cy={cy}
          r={104}
          fill="none"
          stroke="rgba(53,220,198,0.18)"
          strokeWidth="1"
          strokeDasharray="3 5"
        />

        {AGENTS.map((agent) => {
          const rad = (agent.angleDeg * Math.PI) / 180;
          const x2 = cx + radius * Math.cos(rad);
          const y2 = cy + radius * Math.sin(rad);
          const midX = (cx + x2) / 2 + Math.sin(rad) * 16;
          const midY = (cy + y2) / 2 - Math.cos(rad) * 16;
          const pathD = `M ${cx} ${cy} Q ${midX} ${midY} ${x2} ${y2}`;

          const st = statuses[agent.id];
          const strokeColor =
            st === "Working"
              ? "#3fe0e8"
              : st === "Done"
                ? "#2fc04a"
                : st === "Failed"
                  ? "#d6336c"
                  : "rgba(143,180,196,0.25)";

          return (
            <g key={agent.id}>
              <path
                d={pathD}
                fill="none"
                stroke={strokeColor}
                strokeWidth={st === "Working" ? 2.4 : st === "Done" ? 1.8 : 1.2}
                strokeDasharray={st === "Working" ? "6 4" : undefined}
                className={
                  st === "Working" && !prefersReducedMotion
                    ? "cortex-dash-flow"
                    : undefined
                }
                filter={st === "Working" ? "url(#cyanGlow)" : undefined}
              />

              {st === "Working" && !prefersReducedMotion && (
                <>
                  <circle r="4" fill="#ffffff" filter="url(#cyanGlow)">
                    <animateMotion
                      dur="0.95s"
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                  <circle r="3" fill="#3fe0e8">
                    <animateMotion
                      dur="0.95s"
                      begin="0.45s"
                      repeatCount="indefinite"
                      path={pathD}
                    />
                  </circle>
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Center Hub: Orchestrator */}
      <motion.div
        animate={
          !prefersReducedMotion
            ? {
                scale: isRunning ? [1, 1.04, 1] : [1, 1.015, 1],
              }
            : undefined
        }
        transition={{
          duration: isRunning ? 1.4 : 3.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="relative z-10 h-36 w-36 rounded-full bg-gradient-to-b from-[#081c2c] to-[#030e18] border-2 border-[#3fe0e8]/60 shadow-[0_0_32px_rgba(63,224,232,0.28)] flex flex-col items-center justify-center"
      >
        <svg
          viewBox="0 0 144 144"
          className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none"
        >
          <circle
            cx="72"
            cy="72"
            r="66"
            fill="none"
            stroke="rgba(63,224,232,0.14)"
            strokeWidth="3.5"
          />
          <circle
            cx="72"
            cy="72"
            r="66"
            fill="none"
            stroke={progressPct === 100 ? "#9bff7a" : "#3fe0e8"}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeDasharray={ringCircumference}
            strokeDashoffset={ringOffset}
            className="transition-all duration-300"
          />
        </svg>

        <div className="h-9 w-9 rounded-full bg-[#3fe0e8]/15 border border-[#3fe0e8]/45 flex items-center justify-center text-[#3fe0e8] mb-1">
          <FiCpu className="h-4 w-4" />
        </div>
        <span className="hud-font text-xs font-bold tracking-wider text-white uppercase">
          Orchestrator
        </span>
        <span className="hud-font text-[10px] font-semibold text-[#3fe0e8] mt-0.5">
          {progressPct}%
        </span>
      </motion.div>

      {/* 6 Orbiting Agent Nodes */}
      {AGENTS.map((agent) => {
        const Icon = AGENT_ICONS[agent.id];
        const rad = (agent.angleDeg * Math.PI) / 180;
        const leftPct = 50 + (radius / 520) * 100 * Math.cos(rad);
        const topPct = 50 + (radius / 520) * 100 * Math.sin(rad);

        const st = statuses[agent.id];
        const isSelected = selectedAgent === agent.id;
        const isWorking = st === "Working";
        const isDone = st === "Done";
        const isFailed = st === "Failed";

        const borderColor = isWorking
          ? "#3fe0e8"
          : isFailed
            ? "#d6336c"
            : isSelected
              ? "#ffb84d"
              : isDone
                ? "#2fc04a"
                : "rgba(63,224,232,0.28)";

        const statusColor = isWorking
          ? "text-[#3fe0e8]"
          : isDone
            ? "text-[#9bff7a]"
            : isFailed
              ? "text-[#ff6b9d]"
              : "text-[#8fb4c4]";

        return (
          <motion.button
            key={agent.id}
            type="button"
            onClick={() => onSelectAgent(agent.id)}
            whileHover={!prefersReducedMotion ? { scale: 1.06 } : undefined}
            whileTap={!prefersReducedMotion ? { scale: 0.97 } : undefined}
            style={{
              left: `${leftPct}%`,
              top: `${topPct}%`,
              transform: "translate(-50%, -50%)",
              borderColor,
            }}
            className={`absolute z-20 w-[108px] sm:w-[118px] rounded-2xl border-2 bg-[#081c2c]/95 backdrop-blur-md px-2.5 py-2.5 text-center cursor-pointer transition-shadow duration-200 ${
              isWorking
                ? "cortex-glow-active"
                : isSelected
                  ? "shadow-[0_0_18px_rgba(255,184,77,0.35)]"
                  : "shadow-[0_6px_18px_rgba(0,0,0,0.35)]"
            }`}
          >
            <div className="relative flex items-center justify-center mb-1.5">
              <div
                className={`h-8 w-8 rounded-full flex items-center justify-center border ${
                  isWorking
                    ? "bg-[#3fe0e8]/20 border-[#3fe0e8] text-[#3fe0e8]"
                    : isDone
                      ? "bg-[#2fc04a]/20 border-[#2fc04a] text-[#9bff7a]"
                      : isFailed
                        ? "bg-[#d6336c]/20 border-[#d6336c] text-[#ff6b9d]"
                        : "bg-[#030e18] border-white/15 text-[#cfe9f3]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
              </div>

              {isDone && (
                <span className="absolute -top-0.5 right-2 h-4 w-4 rounded-full bg-gradient-to-b from-[#9bff7a] to-[#2fc04a] text-[#04101c] flex items-center justify-center shadow">
                  <FiCheck className="h-2.5 w-2.5 stroke-[3]" />
                </span>
              )}
              {isFailed && (
                <span className="absolute -top-0.5 right-2 h-4 w-4 rounded-full bg-[#d6336c] text-white flex items-center justify-center">
                  <FiAlertCircle className="h-2.5 w-2.5" />
                </span>
              )}
            </div>

            <div className="hud-font text-[11px] font-bold text-white leading-tight truncate">
              {agent.name}
            </div>
            <div
              className={`hud-font text-[10px] font-bold uppercase tracking-wider mt-0.5 ${statusColor}`}
            >
              {st}
            </div>
          </motion.button>
        );
      })}
    </div>
  );
}
