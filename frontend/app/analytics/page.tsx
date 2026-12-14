"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  CompanyDto,
  UsageQuotaDto,
  getSocialUsage,
  listCompanies,
  listPosts,
} from "@/lib/api";

function AnalyticsInner() {
  const searchParams = useSearchParams();
  const paramCompanyId = searchParams.get("companyId");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [company, setCompany] = useState<CompanyDto | null>(null);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [publishedCount, setPublishedCount] = useState(0);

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
        const posts = await listPosts(chosen.id).catch(() => []);
        if (!cancelled) {
          setPublishedCount(posts.filter((p) => p.status === "published").length);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [paramCompanyId]);

  const logoAsset = company?.assets.find((a) => a.type === "logo");

  const renderBars = (rows: Array<{ label: string; val: number; grad: string }>) => {
    const max = Math.max(...rows.map((r) => r.val));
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
              Last 30 days overview. Reach &amp; engagement figures are sample
              metrics; account &amp; post counts are live from DB.
            </p>
          </div>
          <span className="badge warn" style={{ padding: "6px 12px" }}>
            Sample reach metrics
          </span>
        </div>

        <div className="kpis">
          <div className="setup-glass" style={{ padding: "16px 18px" }}>
            <span className="badge mute" style={{ marginBottom: "8px" }}>
              Sample
            </span>
            <b style={{ display: "block", fontSize: "26px", fontFamily: "var(--font-head)" }}>
              48,200
            </b>
            <span className="msg-hint">Estimated reach</span>
          </div>
          <div className="setup-glass" style={{ padding: "16px 18px" }}>
            <span className="badge mute" style={{ marginBottom: "8px" }}>
              Sample
            </span>
            <b style={{ display: "block", fontSize: "26px", fontFamily: "var(--font-head)" }}>
              5.4%
            </b>
            <span className="msg-hint">Engagement rate</span>
          </div>
          <div className="setup-glass" style={{ padding: "16px 18px" }}>
            <span className="badge ok" style={{ marginBottom: "8px" }}>
              Live DB
            </span>
            <b style={{ display: "block", fontSize: "26px", fontFamily: "var(--font-head)" }}>
              {usageQuota?.connectedAccounts ?? company?.socialAccounts.length ?? 0}
            </b>
            <span className="msg-hint">Connected accounts</span>
          </div>
          <div className="setup-glass" style={{ padding: "16px 18px" }}>
            <span className="badge ok" style={{ marginBottom: "8px" }}>
              Live DB
            </span>
            <b style={{ display: "block", fontSize: "26px", fontFamily: "var(--font-head)" }}>
              {publishedCount}
            </b>
            <span className="msg-hint">Posts published</span>
          </div>
        </div>

        <div className="grid2">
          <div className="setup-glass" style={{ padding: "20px 22px" }}>
            <div className="card-title" style={{ marginBottom: "14px" }}>
              <span>Reach by format (Sample)</span>
            </div>
            {renderBars([
              {
                label: "Video",
                val: 21400,
                grad: "linear-gradient(90deg, #7c5cf5, #ec4899)",
              },
              {
                label: "Carousel",
                val: 11800,
                grad: "linear-gradient(90deg, #f97316, #fbbf24)",
              },
              {
                label: "Image",
                val: 8300,
                grad: "linear-gradient(90deg, #6366f1, #8b5cf6)",
              },
              {
                label: "Blog",
                val: 4100,
                grad: "linear-gradient(90deg, #10b981, #34d399)",
              },
              {
                label: "Email",
                val: 2600,
                grad: "linear-gradient(90deg, #3b82f6, #38bdf8)",
              },
            ])}
          </div>

          <div className="setup-glass" style={{ padding: "20px 22px" }}>
            <div className="card-title" style={{ marginBottom: "14px" }}>
              <span>Reach by channel (Sample)</span>
            </div>
            {renderBars([
              {
                label: "YouTube",
                val: 22900,
                grad: "linear-gradient(90deg, #ef4444, #ff0033)",
              },
              {
                label: "Instagram",
                val: 19700,
                grad: "linear-gradient(90deg, #ec4899, #f97316)",
              },
              {
                label: "LinkedIn",
                val: 5600,
                grad: "linear-gradient(90deg, #0a66c2, #38bdf8)",
              },
            ])}
          </div>

          <div className="setup-glass" style={{ padding: "20px 22px" }}>
            <div className="card-title" style={{ marginBottom: "14px" }}>
              <span>Weekly reach (Sample)</span>
            </div>
            {renderBars([
              {
                label: "Week 1",
                val: 9100,
                grad: "linear-gradient(90deg, #7c5cf5, #a78bfa)",
              },
              {
                label: "Week 2",
                val: 11200,
                grad: "linear-gradient(90deg, #7c5cf5, #a78bfa)",
              },
              {
                label: "Week 3",
                val: 12600,
                grad: "linear-gradient(90deg, #6240f0, #ec4899)",
              },
              {
                label: "Week 4",
                val: 15300,
                grad: "linear-gradient(90deg, #6240f0, #ec4899)",
              },
            ])}
          </div>

          <div
            className="setup-glass"
            style={{
              padding: "20px 22px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              gap: "14px",
            }}
          >
            <div>
              <div className="card-title" style={{ marginBottom: "8px" }}>
                <span>What to do next</span>
              </div>
              <p style={{ color: "var(--ink-2)", lineHeight: 1.55 }}>
                Short-form 9:16 vertical video drives the highest reach in this
                sample. Keep your{" "}
                <strong>{company?.brandProfile?.preferredTime || "18:00"} IST</strong>{" "}
                slot active and connect additional channels in Company settings.
              </p>
            </div>
            <div className="actions">
              <Link href="/" className="btn primary sm">
                Open Orbit →
              </Link>
              <Link href="/calendar" className="btn sm">
                View Calendar
              </Link>
            </div>
          </div>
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
