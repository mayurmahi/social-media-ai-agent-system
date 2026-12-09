"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTheme } from "next-themes";
import {
  FiActivity,
  FiCheckSquare,
  FiChevronLeft,
  FiChevronRight,
  FiCpu,
  FiLayers,
  FiMenu,
  FiMessageSquare,
  FiMoon,
  FiPlus,
  FiRotateCcw,
  FiSun,
  FiVideo,
  FiX,
} from "react-icons/fi";
import { useAgentStore } from "@/lib/agent-store";

export default function AgentShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const {
    companies,
    activeCompany,
    setActiveCompanyId,
    runs,
    threads,
    resetDemoState,
  } = useAgentStore();

  const pendingApprovalsCount = runs.filter(
    (r) => r.companyId === activeCompany.id && r.status === "pending_approval",
  ).length;

  const pendingEngageCount = threads.filter(
    (t) => t.companyId === activeCompany.id && t.status === "pending_approval",
  ).length;

  const navLinks = [
    { href: "/", label: "Control Room", icon: FiCpu },
    { href: "/studio", label: "AI Video Studio", icon: FiVideo },
    { href: "/brands", label: "Brand Brain", icon: FiLayers },
    {
      href: "/approvals",
      label: "Approvals & Schedule",
      icon: FiCheckSquare,
      badge: pendingApprovalsCount,
    },
    {
      href: "/engage",
      label: "Engage Inbox",
      icon: FiMessageSquare,
      badge: pendingEngageCount,
    },
  ];

  const SidebarInner = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-5">
        {/* Top Brand Header */}
        <div className="flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 shrink-0 rounded-xl bg-[#0b1f3a] border border-white/15 flex items-center justify-center overflow-hidden p-1">
              <img
                src="/icon.png"
                alt="amAIze"
                className="h-full w-full object-contain"
              />
            </div>
            {!collapsed && (
              <div className="flex flex-col min-w-0">
                <span className="display text-base font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                  amAIze
                </span>
                <span className="text-[9px] font-black uppercase tracking-[0.2em] text-[#e8b84b] leading-none mt-0.5">
                  AI Agent Layer
                </span>
              </div>
            )}
          </Link>

          <div className="flex items-center gap-1">
            {mounted && !collapsed && (
              <button
                type="button"
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9fb3c8] dark:hover:bg-white/10 dark:hover:text-white transition-colors"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? <FiSun size={15} /> : <FiMoon size={15} />}
              </button>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              className="hidden lg:flex rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:text-[#9fb3c8] dark:hover:bg-white/10 transition-colors"
              aria-label="Collapse sidebar"
            >
              {collapsed ? <FiChevronRight size={15} /> : <FiChevronLeft size={15} />}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="lg:hidden rounded-lg p-1.5 text-slate-500 dark:text-[#9fb3c8]"
              aria-label="Close navigation"
            >
              <FiX size={18} />
            </button>
          </div>
        </div>

        {/* Multi-Company Workspace Switcher */}
        {!collapsed && (
          <div className="rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/[0.03] p-2.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-[#9fb3c8]">
              <span>Active Company</span>
              <Link
                href="/brands?new=1"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-0.5 text-[#c79522] dark:text-[#e8b84b] hover:underline"
              >
                <FiPlus className="h-3 w-3" /> Add
              </Link>
            </div>
            <select
              value={activeCompany.id}
              onChange={(e) => setActiveCompanyId(e.target.value)}
              className="w-full rounded-lg border border-slate-200 dark:border-white/10 bg-white dark:bg-[#061327] px-2.5 py-2 text-xs font-bold text-slate-900 dark:text-white outline-none focus:ring-2 focus:ring-[#e8b84b]/40"
            >
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.country})
                </option>
              ))}
            </select>
            <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-[#9fb3c8]">
              <span className="truncate">{activeCompany.industry}</span>
              <span className="shrink-0 font-semibold text-[#00a38d] dark:text-[#00c2a8]">
                {activeCompany.language}
              </span>
            </div>
          </div>
        )}

        {/* Navigation Links */}
        <nav className="space-y-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                title={collapsed ? item.label : undefined}
                className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all ${
                  active
                    ? "bg-[#0b1f3a] text-white dark:bg-[#e8b84b]/15 dark:text-[#e8b84b] border border-transparent dark:border-[#e8b84b]/30 shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-[#9fb3c8] dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4 w-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!collapsed && typeof item.badge === "number" && item.badge > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#e8b84b] text-[#061327]">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Bottom Info & Demo Reset */}
      {!collapsed && (
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-white/10">
          <div className="rounded-xl bg-slate-100/80 dark:bg-white/[0.03] border border-slate-200/80 dark:border-white/10 p-3 text-xs">
            <div className="flex items-center gap-1.5 font-bold text-slate-800 dark:text-white">
              <FiActivity className="h-3.5 w-3.5 text-[#00c2a8]" />
              <span>Multi-Tenant UI Preview</span>
            </div>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-[#9fb3c8] leading-relaxed">
              Part of the amAIze Ecosystem. Connect backend pipelines when ready.
            </p>
          </div>
          <button
            type="button"
            onClick={resetDemoState}
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-white/10 px-3 py-1.5 text-[11px] font-semibold text-slate-500 hover:text-slate-800 dark:text-[#9fb3c8] dark:hover:text-white transition-colors"
          >
            <FiRotateCcw className="h-3 w-3" /> Reset Demo Workspaces
          </button>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative flex h-screen overflow-hidden">
      {/* Subtle amAIze Ambient Glow */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="absolute -top-32 -left-24 h-96 w-96 rounded-full bg-[#e8b84b]/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-[28rem] w-[28rem] rounded-full bg-[#00c2a8]/10 blur-3xl" />
      </div>

      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block h-full shrink-0 border-r border-slate-200 dark:border-white/10 bg-white/90 dark:bg-[#061327]/95 backdrop-blur-xl z-30 transition-all duration-200 ${
          collapsed ? "w-20" : "w-64"
        }`}
      >
        {SidebarInner}
      </aside>

      {/* Mobile Top Bar */}
      <div className="lg:hidden fixed top-0 inset-x-0 h-14 z-40 border-b border-slate-200 dark:border-white/10 bg-white/95 dark:bg-[#061327]/95 backdrop-blur-md px-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg text-slate-700 dark:text-white hover:bg-slate-100 dark:hover:bg-white/10"
            aria-label="Open menu"
          >
            <FiMenu size={18} />
          </button>
          <span className="display font-extrabold text-sm text-slate-900 dark:text-white">
            amAIze <span className="text-[#e8b84b]">AI Agents</span>
          </span>
        </div>
        <span className="text-xs font-semibold text-slate-600 dark:text-[#9fb3c8] truncate max-w-[140px]">
          {activeCompany.name}
        </span>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] h-full bg-white dark:bg-[#061327] border-r border-white/10 z-10">
            {SidebarInner}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="relative z-10 flex-1 min-w-0 h-screen overflow-y-auto pt-14 lg:pt-0">
        {children}
      </main>
    </div>
  );
}
