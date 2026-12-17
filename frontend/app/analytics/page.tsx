"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  AnalyticsDto,
  CompanyDto,
  UsageQuotaDto,
  getAnalytics,
  getSocialUsage,
  listCompanies,
} from "@/lib/api";

function AnalyticsInner() {
  const searchParams = useSearchParams();
  const paramCompanyId = searchParams.get("companyId");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [data, setData] = useState<AnalyticsDto | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    Promise.all([listCompanies(), getSocialUsage().catch(() => null)])
      .then(async ([list, usage]) => {
        if (cancelled) return;
        setCompanies(list);
        setUsageQuota(usage);
        if (list.length === 0) return;
        const chosen = list.find((c) => c.id === paramCompanyId) ?? list[0];
        setCompany(chosen);
        const stats = await getAnalytics(chosen.id);
        if (!cancelled) setData(stats);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Could not load analytics");
      });
    return () => {
      cancelled = true;
    };
  }, [paramCompanyId]);

  const logoAsset = company?.assets.find((a) => a.type === "logo");

  const renderBars = (rows: Array<{ label: string; val: number; grad: string }>) => {
    if (!rows.length) return <p className="msg-hint">No data yet.</p>;
    const max = Math.max(1, ...rows.map((r) => r.val));
    return (
      <div style={{ display: "grid", gap: "10px" }}>
        {rows.map((r) => {
          const pct = Math.round((r.val / max) * 100);
          return (
            <div key={r.label} className="hbar" style={{ margin: 0 }}>
              <span style={{ fontWeight: 600, color: "var(--ink)" }}>{r.label}</span>
              <i style={{ height: "11px", background: "rgba(20,20,60,.06)", borderRadius: "99px" }}>
                <u
                  style={{
                    width: `${pct}%`,
                    background: r.grad,
                    borderRadius: "99px",
                    transition: "width .5s ease",
                  }}
                />
              </i>
              <b style={{ textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
                {r.val.toLocaleString("en-IN")}
              </b>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="wrap">
      <AppHeader
        active="analytics"
        companyId={company?.id}
        companyName={company?.name}
        logoUrl={logoAsset?.urlOrPath}
        savedAccounts={company?.socialAccounts || []}
        companies={companies}
        usageQuota={usageQuota}
      />

      <div className="setup-v2" style={{ maxWidth: "1160px" }}>
        <div className="setup-top-row" style={{ marginBottom: "16px" }}>
          <div>
            <h1>Analytics</h1>
            <p>
              All posts of this company, from the database. Views and engagement
              appear after Autopilot has fetched metrics from Zernio.
            </p>
          </div>
        </div>

        {error && <p className="msg-err">{error}</p>}
        {!data && !error && <p className="msg-hint">Loading numbers...</p>}

        {data && (
          <>
            <div className="kpis">
              {[
                { label: "Total posts", value: data.total.toLocaleString("en-IN") },
                { label: "Posts published", value: (data.byStatus.published || 0).toLocaleString("en-IN") },
                {
                  label: `Views (${data.measured} measured post${data.measured === 1 ? "" : "s"})`,
                  value: data.measured ? data.totals.views.toLocaleString("en-IN") : "—",
                },
                {
                  label: "Engagement rate",
                  value: data.totals.views
                    ? `${(
                        ((data.totals.likes + data.totals.comments + data.totals.shares) /
                          data.totals.views) *
                        100
                      ).toFixed(1)}%`
                    : "—",
                },
              ].map((k) => (
                <div key={k.label} className="setup-glass" style={{ padding: "16px 18px" }}>
                  <b style={{ display: "block", fontSize: "26px", fontFamily: "var(--font-head)" }}>
                    {k.value}
                  </b>
                  <span className="msg-hint">{k.label}</span>
                </div>
              ))}
            </div>

            <div className="grid2">
              {[
                {
                  title: "Published posts by channel",
                  rows: Object.entries(data.byChannel).map(([label, val]) => ({ label, val })),
                },
                {
                  title: "All posts by status",
                  rows: Object.entries(data.byStatus).map(([label, val]) => ({
                    label: label.replace("_", " "),
                    val,
                  })),
                },
                {
                  title: "Published per week (last 4 weeks)",
                  rows: data.weekly.map((val, i) => ({
                    label: i === 3 ? "This week" : `${3 - i}w ago`,
                    val,
                  })),
                },
                {
                  title: "Engagement totals",
                  rows: data.measured
                    ? [
                        { label: "Likes", val: data.totals.likes },
                        { label: "Comments", val: data.totals.comments },
                        { label: "Shares", val: data.totals.shares },
                      ]
                    : [],
                },
              ].map((panel) => (
                <div key={panel.title} className="setup-glass" style={{ padding: "20px 22px" }}>
                  <div className="card-title" style={{ marginBottom: "14px" }}>
                    <span>{panel.title}</span>
                  </div>
                  {renderBars(
                    panel.rows.map((r) => ({ ...r, grad: "linear-gradient(90deg, #7c5cf5, #ec4899)" }))
                  )}
                </div>
              ))}
            </div>
          </>
        )}

        <div className="actions" style={{ marginTop: "16px" }}>
          <Link href="/" className="btn primary sm">
            Open Orbit →
          </Link>
          <Link href="/calendar" className="btn sm">
            View Calendar
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap">
          <div className="card">
            <p className="msg-hint">Loading Analytics...</p>
          </div>
        </div>
      }
    >
      <AnalyticsInner />
    </Suspense>
  );
}
