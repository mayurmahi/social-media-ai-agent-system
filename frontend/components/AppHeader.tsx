"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  API_BASE_URL,
  CompanyDto,
  SocialAccountDto,
  UsageQuotaDto,
} from "@/lib/api";
import { AUTH_STORAGE_KEY } from "@/components/orbitData";

export type AppNavTab =
  | "orbit"
  | "calendar"
  | "post-studio"
  | "analytics"
  | "engage"
  | "setup";

export function AppHeader({
  active,
  companyId,
  companyName,
  logoUrl,
  postIdForStudio,
  pendingPostsCount = 0,
  pendingEngageCount = 0,
  dbConnected = true,
  usageQuota,
  savedAccounts = [],
  configuredCount = 4,
  companies = [],
  onSelectCompany,
  adminEmail = "admin@amaize.in",
}: {
  active: AppNavTab;
  companyId?: string | null;
  companyName?: string;
  logoUrl?: string | null;
  postIdForStudio?: string | null;
  pendingPostsCount?: number;
  pendingEngageCount?: number;
  dbConnected?: boolean;
  usageQuota?: UsageQuotaDto | null;
  savedAccounts?: SocialAccountDto[];
  configuredCount?: number;
  companies?: CompanyDto[];
  onSelectCompany?: (id: string) => void;
  adminEmail?: string;
}) {
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const tabsRef = useRef<HTMLElement | null>(null);
  const indRef = useRef<HTMLSpanElement | null>(null);
  const acctRef = useRef<HTMLDivElement | null>(null);

  const name = companyName?.trim() || "amAIze";
  const initial = name.charAt(0).toUpperCase() || "A";
  const resolvedLogo = logoUrl
    ? logoUrl.startsWith("http")
      ? logoUrl
      : `${API_BASE_URL}${logoUrl}`
    : null;

  const q = companyId ? `?companyId=${encodeURIComponent(companyId)}` : "";
  const studioHref = postIdForStudio
    ? `/posts/${encodeURIComponent(postIdForStudio)}`
    : `/calendar${q}`;

  const pct = usageQuota
    ? Math.min(100, Math.round((usageQuota.monthCount / Math.max(1, usageQuota.limit)) * 100))
    : 0;

  const moveIndicator = useCallback(() => {
    const nav = tabsRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    const activeEl = nav.querySelector<HTMLElement>('.bar-tab[aria-current="page"]');
    if (!activeEl) {
      ind.style.width = "0px";
      return;
    }
    ind.style.width = `${activeEl.offsetWidth}px`;
    ind.style.transform = `translateX(${activeEl.offsetLeft}px)`;
  }, []);

  useEffect(() => {
    moveIndicator();
    window.addEventListener("resize", moveIndicator);
    if (document.fonts?.ready) {
      void document.fonts.ready.then(moveIndicator);
    }
    return () => window.removeEventListener("resize", moveIndicator);
  }, [active, pendingPostsCount, pendingEngageCount, moveIndicator]);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (acctRef.current && !acctRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem("amaize_auth_bypass");
    } catch {
      // ignore
    }
    router.push("/login");
  };

  const isConn = (plat: string) =>
    savedAccounts.some(
      (a) => a.platform.toLowerCase() === plat && a.status === "connected"
    );

  const navItems: Array<{
    key: AppNavTab;
    label: string;
    href: string;
    count?: number;
    icon: React.ReactNode;
  }> = [
    {
      key: "orbit",
      label: "Orbit",
      href: `/${q}`,
      icon: (
        <svg className="i" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="2.5" />
          <ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-30 12 12)" />
        </svg>
      ),
    },
    {
      key: "calendar",
      label: "Calendar",
      href: `/calendar${q}`,
      icon: (
        <svg className="i" viewBox="0 0 24 24">
          <rect x="3" y="4.5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 2.5v4M16 2.5v4" />
        </svg>
      ),
    },
    {
      key: "post-studio",
      label: "Post studio",
      href: studioHref,
      count: pendingPostsCount,
      icon: (
        <svg className="i" viewBox="0 0 24 24">
          <path d="M12 20h9" />
          <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
        </svg>
      ),
    },
    {
      key: "analytics",
      label: "Analytics",
      href: `/analytics${q}`,
      icon: (
        <svg className="i" viewBox="0 0 24 24">
          <path d="M5 20v-6M12 20V5M19 20v-10" />
        </svg>
      ),
    },
    {
      key: "engage",
      label: "Engage",
      href: `/engage${q}`,
      count: pendingEngageCount,
      icon: (
        <svg className="i" viewBox="0 0 24 24">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z" />
        </svg>
      ),
    },
  ];

  return (
    <header className="bar">
      <Link href={`/${q}`} className="bar-brand">
        <span className="bar-mark">
          {resolvedLogo ? (
            <img src={resolvedLogo} alt={name} />
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <ellipse cx="12" cy="12" rx="9.5" ry="4.2" transform="rotate(-28 12 12)" />
              <circle cx="12" cy="12" r="2.6" fill="currentColor" stroke="none" />
              <circle cx="19.2" cy="7.9" r="1.4" fill="currentColor" stroke="none" />
            </svg>
          )}
        </span>
        <span>
          {name === "amAIze" ? (
            <>
              am<span className="ai">AI</span>ze
            </>
          ) : (
            name
          )}
        </span>
      </Link>

      <span className="bar-sep s1" />

      <nav ref={tabsRef} className="bar-tabs" aria-label="Main">
        <span ref={indRef} className="bar-ind" />
        {navItems.map((item) => (
          <Link
            key={item.key}
            href={item.href}
            className="bar-tab"
            aria-current={active === item.key ? "page" : undefined}
          >
            {item.icon}
            {item.label}
            {item.count !== undefined && item.count > 0 && (
              <span className="bar-cnt">{item.count}</span>
            )}
          </Link>
        ))}
      </nav>

      <span className="bar-sp" />

      <div className="bar-chan">
        <small>
          <b>Channels</b>
          {configuredCount} of 4 set
        </small>
        <div className="bar-stack">
          <span className="ch yt" tabIndex={0} aria-label="YouTube">
            <svg className="b" viewBox="0 0 24 24" fill="#fff">
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
            <i className={`dot${isConn("youtube") ? "" : " w"}`} />
            <span className="tip">
              YouTube<em>{isConn("youtube") ? "Connected" : "Not connected"}</em>
            </span>
          </span>

          <span className="ch ig" tabIndex={0} aria-label="Instagram">
            <svg className="b" viewBox="0 0 24 24">
              <rect x="3" y="3" width="18" height="18" rx="5.5" fill="none" stroke="#fff" strokeWidth="2" />
              <circle cx="12" cy="12" r="4.2" fill="none" stroke="#fff" strokeWidth="2" />
              <circle cx="17.3" cy="6.7" r="1.2" fill="#fff" />
            </svg>
            <i className={`dot${isConn("instagram") ? "" : " w"}`} />
            <span className="tip">
              Instagram<em>{isConn("instagram") ? "Connected" : "Not connected"}</em>
            </span>
          </span>

          <span className="ch li" tabIndex={0} aria-label="LinkedIn">
            <svg className="b" viewBox="0 0 24 24" fill="#fff">
              <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
            </svg>
            <i className={`dot${isConn("linkedin") ? "" : " w"}`} />
            <span className="tip">
              LinkedIn<em>{isConn("linkedin") ? "Connected" : "Not connected"}</em>
            </span>
          </span>

          <span className="ch web" tabIndex={0} aria-label="Web mentions">
            <svg className="i b" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="9" />
              <path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18" />
            </svg>
            <i className="dot" />
            <span className="tip">
              Web mentions<em>Active</em>
            </span>
          </span>
        </div>
      </div>

      <span className="bar-sep s2" />

      <div className="bar-live">
        <i />6<span>&nbsp;{dbConnected ? "agents live" : "demo"}</span>
      </div>

      {usageQuota && (
        <div
          className="bar-quota"
          title={`${usageQuota.planName} · ${usageQuota.remaining} remaining`}
        >
          {usageQuota.monthCount} <span>/ {usageQuota.limit} posts</span>
          <div>
            <i style={{ width: `${Math.max(4, pct)}%` }} />
          </div>
        </div>
      )}

      <div ref={acctRef} className="bar-acct">
        <button
          type="button"
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          onClick={(e) => {
            e.stopPropagation();
            setMenuOpen((v) => !v);
          }}
        >
          <span className="bar-av">{initial}</span>
          <b>Account</b>
          <svg className="i" viewBox="0 0 24 24">
            <path d="m6 9 6 6 6-6" />
          </svg>
        </button>

        {menuOpen && (
          <div className="bar-menu" role="menu">
            <small>{adminEmail}</small>
            {companies.length > 1 && onSelectCompany && (
              <div style={{ padding: "4px 8px 6px" }}>
                <select
                  className="input"
                  style={{ padding: "5px 8px", fontSize: "12.5px" }}
                  value={companyId || ""}
                  onChange={(e) => {
                    onSelectCompany(e.target.value);
                    setMenuOpen(false);
                  }}
                >
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
            <Link
              href={companyId ? `/setup?companyId=${encodeURIComponent(companyId)}` : "/setup"}
              role="menuitem"
              onClick={() => setMenuOpen(false)}
            >
              Company settings ↗
            </Link>
            <hr />
            <button type="button" role="menuitem" onClick={handleLogout}>
              Sign out
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
