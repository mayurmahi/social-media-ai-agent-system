"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  CompanyDto,
  CalendarPostDto,
  UsageQuotaDto,
  generatePost,
  getCalendar,
  getSocialUsage,
  listCompanies,
} from "@/lib/api";
import { istDate } from "@/lib/schedule";

const STATUS_COLORS: Record<string, string> = {
  published: "#12a572",
  pending_approval: "#d39a05",
  approved: "#3b7cf0",
  publishing: "#7c5cf5",
  failed: "#c9283f",
  planned: "#6240f0",
  written: "#e8467f",
  rendering: "#ef6a1c",
};

function CalendarInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramCompanyId = searchParams.get("companyId");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [companyId, setCompanyId] = useState<string>("");
  const [posts, setPosts] = useState<CalendarPostDto[]>([]);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [filter, setFilter] = useState<string>("all");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([listCompanies(), getSocialUsage().catch(() => null)])
      .then(async ([list, usage]) => {
        if (cancelled) return;
        setCompanies(list);
        setUsageQuota(usage);
        if (list.length === 0) {
          setLoading(false);
          return;
        }
        const chosen = list.find((c) => c.id === paramCompanyId) ?? list[0];
        setCompanyId(chosen.id);
        const rows = await getCalendar(chosen.id);
        if (!cancelled) setPosts(rows);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Could not load calendar");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [paramCompanyId]);

  // All dates on this page are IST, whatever the browser timezone is.
  const [today] = useState(() => istDate(Date.now()));
  const [view, setView] = useState(() => today.slice(0, 7)); // "YYYY-MM"
  const [year, monthNo] = view.split("-").map(Number);
  const daysInMonth = new Date(Date.UTC(year, monthNo, 0)).getUTCDate();
  const firstWeekday = (new Date(Date.UTC(year, monthNo - 1, 1)).getUTCDay() + 6) % 7; // Mon=0
  const monthLabel = new Date(Date.UTC(year, monthNo - 1, 1)).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
  const shiftMonth = (by: number) =>
    setView(new Date(Date.UTC(year, monthNo - 1 + by, 1)).toISOString().slice(0, 7));

  const filtered = posts.filter((p) =>
    filter === "all" ? true : p.status === filter
  );

  const handleGenerate = async (date?: string) => {
    if (!companyId || busy) return;
    setBusy(true);
    setError("");
    try {
      const time =
        companies.find((c) => c.id === companyId)?.brandProfile?.preferredTime || "18:00";
      const created = await generatePost(
        companyId,
        undefined,
        date ? `${date}T${time}:00+05:30` : undefined
      );
      router.push(`/posts/${encodeURIComponent(created.id)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate post");
      setBusy(false);
    }
  };

  const activeCompany = companies.find((c) => c.id === companyId) ?? null;
  const logoAsset = activeCompany?.assets.find((a) => a.type === "logo");
  const pendingCount = posts.filter(
    (p) => p.status === "pending_approval"
  ).length;

  return (
    <div className="wrap">
      <AppHeader
        active="calendar"
        companyId={companyId}
        companyName={activeCompany?.name}
        logoUrl={logoAsset?.urlOrPath}
        postIdForStudio={posts[0]?.id}
        pendingPostsCount={pendingCount}
        usageQuota={usageQuota}
      />

      <div className="page-head cal-head">
        <div>
          <h2>Content calendar</h2>
          <p>All times in IST. Click any post to open Post studio, or + to schedule for a day.</p>
        </div>
        <div className="cal-toolbar">
          <div className="cal-nav-pill">
            <button type="button" className="cal-nav-btn" aria-label="Previous month" onClick={() => shiftMonth(-1)}>
              ←
            </button>
            <strong className="cal-month">{monthLabel}</strong>
            <button type="button" className="cal-nav-btn" aria-label="Next month" onClick={() => shiftMonth(1)}>
              →
            </button>
          </div>
          <button type="button" className="btn cal-today-btn" onClick={() => setView(today.slice(0, 7))}>
            Today
          </button>
          <button
            type="button"
            className="btn primary cal-gen-btn"
            disabled={busy || !companyId}
            onClick={() => void handleGenerate()}
          >
            {busy ? "Generating..." : "+ Generate new post"}
          </button>
        </div>
      </div>

      <div className="filters cal-filters">
        {[
          { k: "all", l: `All`, count: posts.length, dot: "#6240f0" },
          { k: "pending_approval", l: `Pending OK`, count: pendingCount, dot: "#d39a05" },
          {
            k: "published",
            l: `Published`,
            count: posts.filter((p) => p.status === "published").length,
            dot: "#12a572",
          },
          {
            k: "failed",
            l: `Failed`,
            count: posts.filter((p) => p.status === "failed").length,
            dot: "#c9283f",
          },
        ].map((f) => (
          <button
            key={f.k}
            type="button"
            className="chip cal-chip"
            aria-pressed={filter === f.k}
            onClick={() => setFilter(f.k)}
          >
            <span className="cal-chip-dot" style={{ background: f.dot }} />
            <span>{f.l}</span>
            <span className="cal-chip-count">{f.count}</span>
          </button>
        ))}
      </div>

      {error && (
        <p className="msg-err" style={{ marginBottom: "10px" }}>
          {error}
        </p>
      )}

      {loading ? (
        <div className="card">
          <p className="msg-hint">Loading posts...</p>
        </div>
      ) : (
        <div className="card cal-scroll">
          <div className="cal">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <strong key={d}>{d}</strong>
            ))}
            {Array.from({ length: daysInMonth }, (_, idx) => {
              const d = idx + 1;
              const date = `${view}-${String(d).padStart(2, "0")}`;
              const dayPosts = filtered.filter(
                (p) => istDate(p.scheduledFor || p.createdAt) === date
              );
              return (
                <div
                  key={date}
                  className={`day${date === today ? " today" : ""}${date < today ? " past" : ""}`}
                  style={
                    d === 1 && firstWeekday > 0
                      ? { gridColumnStart: firstWeekday + 1 }
                      : undefined
                  }
                >
                  <div className="day-top">
                    <em className="day-num">{d}</em>
                    {date > today && (
                      <button
                        type="button"
                        className="day-add"
                        title={`Create post for ${date}`}
                        aria-label={`Create post for ${date}`}
                        disabled={busy || !companyId}
                        onClick={() => void handleGenerate(date)}
                      >
                        +
                      </button>
                    )}
                  </div>
                  <div className="day-events">
                    {dayPosts.map((p) => {
                      const col = STATUS_COLORS[p.status] || "#6240f0";
                      const tStr = new Date(
                        p.scheduledFor || p.createdAt
                      ).toLocaleTimeString("en-GB", {
                        timeZone: "Asia/Kolkata",
                        hour: "2-digit",
                        minute: "2-digit",
                      });
                      return (
                        <Link
                          key={p.id}
                          href={`/posts/${encodeURIComponent(p.id)}`}
                          className="ev"
                          style={{ "--c": col } as React.CSSProperties}
                        >
                          <div className="ev-head">
                            <span className="ev-dot" />
                            <b>{tStr}</b>
                            <small>{p.status.replace("_", " ")}</small>
                          </div>
                          <span className="ev-title">{p.topic || "Untitled post"}</span>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function CalendarPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap">
          <div className="card">
            <p className="msg-hint">Loading Calendar...</p>
          </div>
        </div>
      }
    >
      <CalendarInner />
    </Suspense>
  );
}
