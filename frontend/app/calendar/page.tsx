"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  CompanyDto,
  PostDto,
  UsageQuotaDto,
  generatePost,
  getSocialUsage,
  listCompanies,
  listPosts,
} from "@/lib/api";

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
  const [posts, setPosts] = useState<PostDto[]>([]);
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
        const rows = await listPosts(chosen.id);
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

  const now = useMemo(() => new Date(), []);
  const year = now.getFullYear();
  const month = now.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0
  const monthLabel = now.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const filtered = posts.filter((p) =>
    filter === "all" ? true : p.status === filter
  );

  const handleGenerate = async () => {
    if (!companyId || busy) return;
    setBusy(true);
    setError("");
    try {
      const created = await generatePost(companyId);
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

      <div className="page-head">
        <div>
          <h2>Content calendar</h2>
          <p>{monthLabel}. Click any post to open it in Post studio.</p>
        </div>
        <div className="actions">
          <button
            type="button"
            className="btn primary"
            disabled={busy || !companyId}
            onClick={() => void handleGenerate()}
          >
            {busy ? "Generating..." : "+ Generate new post"}
          </button>
        </div>
      </div>

      <div className="filters">
        {[
          { k: "all", l: `All (${posts.length})` },
          { k: "pending_approval", l: `Pending OK (${pendingCount})` },
          {
            k: "published",
            l: `Published (${posts.filter((p) => p.status === "published").length})`,
          },
          {
            k: "failed",
            l: `Failed (${posts.filter((p) => p.status === "failed").length})`,
          },
        ].map((f) => (
          <button
            key={f.k}
            type="button"
            className="chip"
            aria-pressed={filter === f.k}
            onClick={() => setFilter(f.k)}
          >
            {f.l}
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
              const isToday = d === now.getDate();
              const dayPosts = filtered.filter((p) => {
                const refDate = new Date(p.scheduledFor || p.createdAt);
                return (
                  refDate.getFullYear() === year &&
                  refDate.getMonth() === month &&
                  refDate.getDate() === d
                );
              });
              return (
                <div
                  key={d}
                  className={`day${isToday ? " today" : ""}`}
                  style={
                    d === 1 && firstWeekday > 0
                      ? { gridColumnStart: firstWeekday + 1 }
                      : undefined
                  }
                >
                  <em>{d}</em>
                  {dayPosts.map((p) => {
                    const col = STATUS_COLORS[p.status] || "#6240f0";
                    const tStr = new Date(
                      p.scheduledFor || p.createdAt
                    ).toLocaleTimeString("en-GB", {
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
                        <b>{tStr}</b>
                        <span>{p.topic || "Untitled post"}</span>
                        <small>{p.status.replace("_", " ")}</small>
                      </Link>
                    );
                  })}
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
