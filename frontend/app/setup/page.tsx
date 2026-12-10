"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  CompanyAssetDto,
  CompanyDto,
  SocialAccountDto,
  companyDtoToYouConfig,
  createSocialConnectLink,
  deleteCompanyAsset,
  getCompany,
  importDriveFolder,
  listCompanies,
  listSocialAccounts,
  uploadCompanyAssets,
  upsertCompanyFromYouConfig,
  API_BASE_URL,
} from "@/lib/api";
import { BLANK_YOU_CONFIG, INITIAL_YOU_CONFIG, YouConfigItem } from "@/components/orbitData";

const ACTIVE_COMPANY_KEY = "amaize_active_company_id";

const TONE_OPTIONS = [
  "Warm",
  "Confident",
  "Educational",
  "Friendly",
  "Bold",
  "Professional",
];
const LANG_OPTIONS = ["English", "Hinglish", "Hindi"];
const BRAND_COLORS = [
  { name: "Rose", hex: "#ff6b9d" },
  { name: "Sunset", hex: "#ff8a4c" },
  { name: "Violet", hex: "#a78bfa" },
  { name: "Blue", hex: "#3b82f6" },
  { name: "Emerald", hex: "#10b981" },
  { name: "Gold", hex: "#fbbf24" },
];
const CHANNEL_OPTIONS = ["YouTube", "Instagram", "LinkedIn", "Facebook"];
const FORMAT_OPTIONS = [
  "9:16 Reels / Shorts",
  "1:1 Square Post",
  "16:9 YouTube Video",
];
const FREQ_OPTIONS = ["Daily", "3x / week", "5x / week"];
const VIDEO_GATE_OPTIONS = ["Ask my OK first", "Auto after 12h", "Auto-post (Trusted)"];
const REPLY_GATE_OPTIONS = ["AI drafts, I approve", "Auto-reply safe comments", "Monitor only"];
const VOICEOVER_OPTIONS = ["AI Voice + Captions", "Text Captions Only"];
// Visible but NOT wired to the backend yet -> disabled with a "soon" badge.
const SOON_CHANNELS = ["Facebook"];
const SOON_FORMATS = ["1:1 Square Post", "16:9 YouTube Video"];
const SOON_VIDEO_GATE: string[] = [];
const SOON_REPLY_GATE = ["Monitor only"];
const SOON_VOICEOVER = ["AI Voice + Captions"];

const keepAvailable = (value: string, soon: string[], fallback: string) =>
  soon.includes(value) ? fallback : value;

function OptChip({ label, on, soon, onClick }: {
  label: string; on: boolean; soon?: boolean; onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={soon}
      title={soon ? "Coming soon" : undefined}
      className={`chip${on ? " on" : ""}${soon ? " soon" : ""}`}
      onClick={soon ? undefined : onClick}
    >
      {label}
      {soon && <span className="soon-badge">soon</span>}
    </button>
  );
}

function SetupFormBody({
  companyId,
  prefillBrand,
  savedAssets,
  savedAccounts,
  initialYouItems,
  onCompanyUpdated,
  onSavedAndContinue,
  onAccountsUpdated,
}: {
  companyId: string | null;
  prefillBrand?: string;
  savedAssets: CompanyAssetDto[];
  savedAccounts: SocialAccountDto[];
  initialYouItems: YouConfigItem[];
  onCompanyUpdated: (c: CompanyDto) => void;
  onSavedAndContinue: (c: CompanyDto) => void;
  onAccountsUpdated: (accs: SocialAccountDto[]) => void;
}) {
  const b0 =
    initialYouItems[0].key === "brand"
      ? initialYouItems[0].data
      : (INITIAL_YOU_CONFIG[0] as Extract<YouConfigItem, { key: "brand" }>).data;
  const m0 =
    initialYouItems[1].key === "media"
      ? initialYouItems[1].data
      : (INITIAL_YOU_CONFIG[1] as Extract<YouConfigItem, { key: "media" }>).data;
  const s0 =
    initialYouItems[2].key === "schedule"
      ? initialYouItems[2].data
      : (INITIAL_YOU_CONFIG[2] as Extract<YouConfigItem, { key: "schedule" }>).data;
  const a0 =
    initialYouItems[3].key === "approval"
      ? initialYouItems[3].data
      : (INITIAL_YOU_CONFIG[3] as Extract<YouConfigItem, { key: "approval" }>).data;

  // Brand
  const [brand, setBrand] = useState(prefillBrand || b0.brand);
  const [industry, setIndustry] = useState(b0.industry);
  const [website, setWebsite] = useState(b0.website);
  const [language, setLanguage] = useState(b0.language);
  const [tones, setTones] = useState<string[]>(b0.tones);
  const [about, setAbout] = useState(b0.about);
  const [audience, setAudience] = useState(b0.audience);
  const [usp, setUsp] = useState(b0.usp);

  // Media
  const [driveLink, setDriveLink] = useState(m0.driveLink);
  const [logoName, setLogoName] = useState(m0.logoName);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [pendingMediaFiles, setPendingMediaFiles] = useState<File[]>([]);
  const [brandColor, setBrandColor] = useState(m0.brandColor);
  const [watermark, setWatermark] = useState(m0.watermark);
  const [driveBusy, setDriveBusy] = useState(false);
  const [driveMsg, setDriveMsg] = useState<{ ok: boolean; text: string } | null>(
    null
  );

  // Schedule & Social
  const [channels, setChannels] = useState<string[]>(
    s0.channels.filter((c) => !SOON_CHANNELS.includes(c))
  );
  const [time, setTime] = useState(s0.time);
  const [format, setFormat] = useState(
    keepAvailable(s0.format, SOON_FORMATS, "9:16 Reels / Shorts")
  );
  const [freq, setFreq] = useState(s0.freq);
  const [cta, setCta] = useState(s0.cta);
  const [connectBusy, setConnectBusy] = useState<string | null>(null);
  const [connectMsg, setConnectMsg] = useState("");

  // Approval
  const [videoGate, setVideoGate] = useState(
    keepAvailable(a0.videoGate, SOON_VIDEO_GATE, "Ask my OK first")
  );
  const [replyGate, setReplyGate] = useState(
    keepAvailable(a0.replyGate, SOON_REPLY_GATE, "AI drafts, I approve")
  );
  const [voiceover, setVoiceover] = useState(
    keepAvailable(a0.voiceover, SOON_VOICEOVER, "Text Captions Only")
  );
  const [guard, setGuard] = useState(a0.guard);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [scanning, setScanning] = useState(false);

  const handleScan = async () => {
    setScanning(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/api/companies/autofill`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ website }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.message || "Website scan failed");
      if (d.name) setBrand(d.name);
      if (d.industry) setIndustry(d.industry);
      if (d.about) setAbout(d.about);
      if (d.usp) setUsp(d.usp);
      if (d.audience) setAudience(d.audience);
      if (d.color) setBrandColor(d.color);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Website scan failed");
    } finally {
      setScanning(false);
    }
  };
  const [savedNotice, setSavedNotice] = useState("");

  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const dbMediaAssets = savedAssets.filter(
    (a) => a.type === "image" || a.type === "video"
  );

  const buildYouConfig = (): YouConfigItem[] => [
    {
      ...(INITIAL_YOU_CONFIG[0] as Extract<YouConfigItem, { key: "brand" }>),
      done: true,
      summary: `${brand.trim() || "Company"} · ${language}`,
      data: {
        brand: brand.trim() || "Untitled Company",
        industry: industry.trim(),
        website: website.trim(),
        about: about.trim(),
        audience: audience.trim(),
        language,
        tones: tones.length ? tones : ["Warm"],
        usp: usp.trim(),
      },
    },
    {
      ...(INITIAL_YOU_CONFIG[1] as Extract<YouConfigItem, { key: "media" }>),
      done: true,
      summary: driveLink.trim()
        ? `Drive linked · ${dbMediaAssets.length} files`
        : `${dbMediaAssets.length} assets`,
      data: {
        driveLink: driveLink.trim(),
        logoName,
        files: dbMediaAssets.map((a) => a.filename || a.urlOrPath),
        brandColor,
        watermark,
      },
    },
    {
      ...(INITIAL_YOU_CONFIG[2] as Extract<YouConfigItem, { key: "schedule" }>),
      done: true,
      summary: `${channels.join(", ")} · ${time || "18:00"} IST`,
      data: {
        channels: channels.length ? channels : ["YouTube"],
        privacy: "Private first",
        time: time || "18:00",
        format,
        freq,
        cta: cta.trim(),
      },
    },
    {
      ...(INITIAL_YOU_CONFIG[3] as Extract<YouConfigItem, { key: "approval" }>),
      done: true,
      summary: videoGate,
      data: {
        videoGate,
        replyGate,
        voiceover,
        guard: guard.trim(),
      },
    },
  ];

  const ensureSavedCompanyId = async (): Promise<string> => {
    const saved = await upsertCompanyFromYouConfig(companyId, buildYouConfig());
    onCompanyUpdated(saved);
    return saved.id;
  };

  const persistAll = async (): Promise<CompanyDto> => {
    const saved = await upsertCompanyFromYouConfig(
      companyId,
      buildYouConfig()
    );
    if (logoFile) {
      await uploadCompanyAssets(saved.id, "logo", [logoFile]);
    }
    if (pendingMediaFiles.length > 0) {
      const vids = pendingMediaFiles.filter((f) => f.type.startsWith("video/"));
      const imgs = pendingMediaFiles.filter((f) => !f.type.startsWith("video/"));
      if (imgs.length) await uploadCompanyAssets(saved.id, "image", imgs);
      if (vids.length) await uploadCompanyAssets(saved.id, "video", vids);
    }
    const fresh = await getCompany(saved.id);
    setLogoFile(null);
    setPendingMediaFiles([]);
    onCompanyUpdated(fresh);
    return fresh;
  };

  const handleSaveAll = async (e: React.FormEvent, goNext = true) => {
    e.preventDefault();
    setError("");
    setSavedNotice("");
    setSaving(true);
    try {
      const fresh = await persistAll();
      if (goNext) {
        onSavedAndContinue(fresh);
      } else {
        setSavedNotice("Saved cleanly to database ✓");
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save company settings"
      );
    } finally {
      setSaving(false);
    }
  };

  const handleImportDrive = async () => {
    setDriveMsg(null);
    const trimmed = driveLink.trim();
    if (!trimmed) {
      setDriveMsg({ ok: false, text: "Paste a public Google Drive folder URL." });
      return;
    }
    setDriveBusy(true);
    try {
      const targetId = companyId || (await ensureSavedCompanyId());
      const res = await importDriveFolder(targetId, trimmed);
      const fresh = await getCompany(targetId);
      onCompanyUpdated(fresh);
      setDriveMsg({
        ok: true,
        text: `Imported ${res.importedCount} asset(s)${res.skippedCount ? ` (${res.skippedCount} skipped)` : ""
          }.`,
      });
    } catch (err) {
      setDriveMsg({
        ok: false,
        text: err instanceof Error ? err.message : "Drive import failed",
      });
    } finally {
      setDriveBusy(false);
    }
  };

  const handleDeleteAsset = async (assetId: string) => {
    if (!companyId) return;
    setError("");
    try {
      await deleteCompanyAsset(companyId, assetId);
      const fresh = await getCompany(companyId);
      onCompanyUpdated(fresh);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not delete asset");
    }
  };

  const handleConnect = async (plat: "youtube" | "instagram" | "linkedin") => {
    setConnectBusy(plat);
    setConnectMsg("");
    try {
      const targetId = companyId || (await ensureSavedCompanyId());
      const { authUrl } = await createSocialConnectLink(targetId, plat);
      window.open(authUrl, "_blank", "noopener,noreferrer");
      setConnectMsg(
        `Opened ${plat} OAuth in a new tab. Finish login and click ↻ Refresh.`
      );
    } catch (err) {
      setConnectMsg(
        err instanceof Error ? err.message : `Failed to start ${plat} connect`
      );
    } finally {
      setConnectBusy(null);
    }
  };

  const handleRefreshAccounts = async () => {
    if (!companyId) return;
    setConnectBusy("refresh");
    setConnectMsg("");
    try {
      const accs = await listSocialAccounts(companyId);
      onAccountsUpdated(accs);
      const fresh = await getCompany(companyId);
      onCompanyUpdated(fresh);
      setConnectMsg("Synced connected Zernio accounts.");
    } catch (err) {
      setConnectMsg(
        err instanceof Error ? err.message : "Could not refresh accounts"
      );
    } finally {
      setConnectBusy(null);
    }
  };

  return (
    <form onSubmit={(e) => void handleSaveAll(e, true)} className="setup-form-wrap">
      {error && <p className="login-err">{error}</p>}
      {savedNotice && <p className="fhint-ok">{savedNotice}</p>}

      <div className="setup-grid">
        {/* 1. Brand & Voice */}
        <section className="studio-card">
          <p className="studio-sec-title">1 · Brand &amp; Voice</p>
          <div className="pf-row">
            <div>
              <label className="flab">Company / Brand name</label>
              <input
                className="fin"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="flab">Industry</label>
              <input
                className="fin"
                value={industry}
                onChange={(e) => setIndustry(e.target.value)}
                placeholder="e.g. AI, Robotics, SaaS"
              />
            </div>
          </div>

          <div className="pf-row">
            <div>
              <label className="flab">Website</label>
              <input
                type="url"
                className="fin"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://company.com"
              />
              <button
                type="button"
                className="chip"
                style={{ marginTop: 6 }}
                disabled={!website.trim() || scanning}
                onClick={() => void handleScan()}
              >
                {scanning ? "Scanning..." : "✨ Auto-fill from website"}
              </button>
            </div>
            <div>
              <label className="flab">Language</label>
              <div className="chips">
                {LANG_OPTIONS.map((l) => (
                  <button
                    key={l}
                    type="button"
                    className={`chip${language === l ? " on" : ""}`}
                    onClick={() => setLanguage(l)}
                  >
                    {l}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="flab">Speaking tone</label>
            <div className="chips">
              {TONE_OPTIONS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`chip${tones.includes(t) ? " on" : ""}`}
                  onClick={() => setTones((prev) => toggleArr(prev, t))}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="flab">What do you offer?</label>
            <textarea
              className="fta"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Products, services, key offer..."
            />
          </div>

          <div className="pf-row">
            <div>
              <label className="flab">Target audience</label>
              <input
                className="fin"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
              />
            </div>
            <div>
              <label className="flab">Core USP</label>
              <input
                className="fin"
                value={usp}
                onChange={(e) => setUsp(e.target.value)}
              />
            </div>
          </div>
        </section>

        {/* 2. Brand Kit & Drive Assets */}
        <section className="studio-card">
          <p className="studio-sec-title">2 · Brand Kit &amp; Media Assets</p>

          <div>
            <label className="flab">Google Drive public folder</label>
            <div className="drive-row">
              <input
                type="url"
                className="fin"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
              />
              <button
                type="button"
                className="drive-btn"
                disabled={driveBusy}
                onClick={() => void handleImportDrive()}
              >
                {driveBusy ? "Importing..." : "Import Drive"}
              </button>
            </div>
            {driveMsg && (
              <p className={driveMsg.ok ? "fhint-ok" : "login-err"}>
                {driveMsg.text}
              </p>
            )}
          </div>

          <div className="pf-row">
            <div>
              <label className="flab">Company logo</label>
              <label className="fdrop fdrop-sm">
                <input
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      setLogoFile(f);
                      setLogoName(f.name);
                    }
                  }}
                />
                <b>{logoName ? "Change logo" : "+ Upload logo"}</b>
                <small>{logoName || "PNG/SVG watermark"}</small>
              </label>
            </div>
            <div>
              <label className="flab">Brand accent</label>
              <div className="chips">
                {BRAND_COLORS.map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    className={`chip${brandColor === c.hex ? " on" : ""}`}
                    onClick={() => setBrandColor(c.hex)}
                  >
                    <span className="cdot" style={{ background: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="flab">Product photos &amp; clips</label>
            <label className="fdrop">
              <input
                type="file"
                accept="image/*,video/*"
                multiple
                hidden
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  if (picked.length) {
                    setPendingMediaFiles((prev) => [...prev, ...picked]);
                  }
                }}
              />
              <b>Drop or browse photos &amp; short clips</b>
              <small>Used by FFmpeg to generate 9:16 vertical videos</small>
            </label>
            <div className="flist">
              {dbMediaAssets.map((asset) => (
                <span key={asset.id} className="fchip">
                  {asset.filename || asset.urlOrPath}
                  <button
                    type="button"
                    className="fchip-x"
                    onClick={() => void handleDeleteAsset(asset.id)}
                  >
                    ×
                  </button>
                </span>
              ))}
              {pendingMediaFiles.map((f, idx) => (
                <span key={`${f.name}-${idx}`} className="fchip">
                  {f.name} (pending save)
                </span>
              ))}
            </div>
          </div>

          <label
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "12.5px",
              color: "#e2d4f4",
            }}
          >
            <input
              type="checkbox"
              checked={watermark}
              onChange={(e) => setWatermark(e.target.checked)}
            />
            Show brand logo watermark on rendered videos
          </label>
        </section>

        {/* 3. Channels & Schedule */}
        <section className="studio-card">
          <p className="studio-sec-title">3 · Social Channels &amp; Schedule</p>

          <div>
            <div className="apr-cap-head" style={{ marginBottom: "6px" }}>
              <label className="flab" style={{ margin: 0 }}>
                Connected accounts (Zernio OAuth)
              </label>
              <button
                type="button"
                className="btn-save-cap"
                style={{ height: "26px", fontSize: "11px", padding: "0 10px" }}
                disabled={connectBusy === "refresh" || !companyId}
                onClick={() => void handleRefreshAccounts()}
              >
                {connectBusy === "refresh" ? "Syncing..." : "↻ Refresh"}
              </button>
            </div>
            <div className="chips">
              {(["youtube", "instagram", "linkedin"] as const).map((plat) => {
                const label =
                  plat === "youtube"
                    ? "YouTube"
                    : plat === "instagram"
                      ? "Instagram"
                      : "LinkedIn";
                const acc = savedAccounts.find(
                  (a) =>
                    a.platform.toLowerCase() === plat &&
                    a.status === "connected"
                );
                return (
                  <button
                    key={plat}
                    type="button"
                    className={`chip${acc ? " on" : ""}`}
                    disabled={connectBusy === plat}
                    onClick={() => void handleConnect(plat)}
                  >
                    {connectBusy === plat
                      ? "Connecting..."
                      : acc
                        ? `✓ ${label}${acc.accountName ? ` (${acc.accountName})` : ""}`
                        : `+ Connect ${label}`}
                  </button>
                );
              })}
            </div>
            {connectMsg && (
              <p className="fhint" style={{ color: "#ffd6a5" }}>
                {connectMsg}
              </p>
            )}
          </div>

          <div>
            <label className="flab">Target channels</label>
            <div className="chips">
              {CHANNEL_OPTIONS.map((c) => (
                <OptChip
                  key={c}
                  label={c}
                  on={channels.includes(c)}
                  soon={SOON_CHANNELS.includes(c)}
                  onClick={() => setChannels((prev) => toggleArr(prev, c))}
                />
              ))}
            </div>
          </div>

          <div className="pf-row">
            <div>
              <label className="flab">Preferred slot (IST)</label>
              <input
                type="time"
                className="fin"
                value={time}
                onChange={(e) => setTime(e.target.value)}
              />
            </div>
            <div>
              <label className="flab">Frequency</label>
              <div className="chips">
                {FREQ_OPTIONS.map((q) => (
                  <OptChip
                    key={q}
                    label={q}
                    on={freq === q}
                    onClick={() => setFreq(q)}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="pf-row">
            <div>
              <label className="flab">Format</label>
              <div className="chips">
                {FORMAT_OPTIONS.map((fmt) => (
                  <OptChip
                    key={fmt}
                    label={fmt}
                    on={format === fmt}
                    soon={SOON_FORMATS.includes(fmt)}
                    onClick={() => setFormat(fmt)}
                  />
                ))}
              </div>
            </div>
            <div>
              <label className="flab">Default CTA</label>
              <input
                className="fin"
                value={cta}
                onChange={(e) => setCta(e.target.value)}
                placeholder="Book demo · link in bio"
              />
            </div>
          </div>
        </section>

        {/* 4. Approval & Guardrails */}
        <section className="studio-card">
          <p className="studio-sec-title">4 · Approval &amp; AI Guardrails</p>

          <div>
            <label className="flab">Before publishing live</label>
            <div className="chips">
              {VIDEO_GATE_OPTIONS.map((v) => (
                <OptChip
                  key={v}
                  label={v}
                  on={videoGate === v}
                  soon={SOON_VIDEO_GATE.includes(v)}
                  onClick={() => setVideoGate(v)}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="flab">Comment replies</label>
            <div className="chips">
              {REPLY_GATE_OPTIONS.map((r) => (
                <OptChip
                  key={r}
                  label={r}
                  on={replyGate === r}
                  soon={SOON_REPLY_GATE.includes(r)}
                  onClick={() => setReplyGate(r)}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="flab">Narration &amp; captions</label>
            <div className="chips">
              {VOICEOVER_OPTIONS.map((v) => (
                <OptChip
                  key={v}
                  label={v}
                  on={voiceover === v}
                  soon={SOON_VOICEOVER.includes(v)}
                  onClick={() => setVoiceover(v)}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="flab">Never say / Brand guardrails</label>
            <textarea
              className="fta"
              value={guard}
              onChange={(e) => setGuard(e.target.value)}
              placeholder="e.g. Never mention pricing, no fake urgency"
            />
          </div>

          <div
            className="studio-actions-bar"
            style={{ marginTop: "auto", paddingTop: "14px" }}
          >
            <button
              type="button"
              className="btn-ghost"
              disabled={saving}
              onClick={(e) => void handleSaveAll(e, false)}
            >
              Save Only
            </button>
            <button
              type="submit"
              className="studio-btn-primary"
              disabled={saving}
            >
              {saving ? "Saving..." : "Save & Open Orchestrator →"}
            </button>
          </div>
        </section>
      </div>
    </form>
  );
}

function SetupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramId = searchParams.get("companyId");
  const workspaceParam = searchParams.get("workspace");
  const connectedParam = searchParams.get("connected");
  const connectErrorParam = searchParams.get("connect_error");

  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [activeCompany, setActiveCompany] = useState<CompanyDto | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;
    try {
      sessionStorage.setItem("amaize_auth_bypass", "1");
    } catch {
      // ignore
    }
    listCompanies()
      .then((list) => {
        if (cancelled) return;
        setCompanies(list);
        if (list.length > 0) {
          if (workspaceParam) {
            const matched = list.find(
              (c) => c.name.toLowerCase() === workspaceParam.trim().toLowerCase()
            );
            if (matched) {
              setActiveCompany(matched);
              setIsNew(false);
              return;
            }
            setIsNew(true);
            setActiveCompany(null);
            return;
          }
          let storedId: string | null = null;
          try {
            storedId = localStorage.getItem(ACTIVE_COMPANY_KEY);
          } catch {
            // ignore
          }
          const chosen =
            list.find((c) => c.id === (paramId || storedId)) ?? list[0];
          setActiveCompany(chosen);
        } else {
          setIsNew(true);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : "Could not load companies from backend"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [paramId, workspaceParam]);

  const handleSelectCompany = async (id: string) => {
    setIsNew(false);
    setError("");
    try {
      const fresh = await getCompany(id);
      setActiveCompany(fresh);
      try {
        localStorage.setItem(ACTIVE_COMPANY_KEY, fresh.id);
      } catch {
        // ignore
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load company");
    }
  };

  const handleCompanyUpdated = (fresh: CompanyDto) => {
    setIsNew(false);
    setActiveCompany(fresh);
    setCompanies((prev) => {
      const exists = prev.some((c) => c.id === fresh.id);
      return exists ? prev.map((c) => (c.id === fresh.id ? fresh : c)) : [fresh, ...prev];
    });
    try {
      localStorage.setItem(ACTIVE_COMPANY_KEY, fresh.id);
    } catch {
      // ignore
    }
  };

  const handleSavedAndContinue = (fresh: CompanyDto) => {
    handleCompanyUpdated(fresh);
    router.push(`/?companyId=${encodeURIComponent(fresh.id)}`);
  };

  const youItems =
    activeCompany && !isNew
      ? companyDtoToYouConfig(activeCompany)
      : BLANK_YOU_CONFIG;

  return (
    <div className="studio-shell">
      <div className="studio-topbar">
        <div className="studio-topbar-l">
          <Link href="/login" className="studio-back">
            ← Login
          </Link>
          <div>
            <h1 className="studio-title">Step 2 · Company Setup</h1>
            <p className="studio-sub">
              One-time onboarding for brand voice, assets, social connections,
              and guardrails.
            </p>
          </div>
        </div>
        <div className="studio-topbar-r">
          {companies.length > 0 && (
            <select
              className="company-sel"
              style={{ width: "170px", height: "34px" }}
              value={isNew ? "" : activeCompany?.id || ""}
              onChange={(e) => {
                if (e.target.value) void handleSelectCompany(e.target.value);
              }}
            >
              {isNew && <option value="">+ New Company</option>}
              {companies.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            className="company-new"
            style={{ height: "34px", padding: "0 12px" }}
            onClick={() => {
              setIsNew(true);
              setActiveCompany(null);
            }}
          >
            + New Company
          </button>
          {activeCompany && (
            <Link
              href={`/?companyId=${encodeURIComponent(activeCompany.id)}`}
              className="studio-back"
              style={{ borderColor: "rgba(255, 138, 76, 0.45)", color: "#ffd8c4" }}
            >
              Open Orchestrator →
            </Link>
          )}
        </div>
      </div>

      {connectedParam && (
        <p className="fhint-ok" style={{ margin: "0 0 12px" }}>
          ✓ {connectedParam} connected. The channel is saved for this company.
        </p>
      )}
      {connectErrorParam && (
        <p className="login-err" style={{ margin: "0 0 12px" }}>
          Connection failed: {connectErrorParam}
        </p>
      )}
      {loading ? (
        <div className="studio-card">
          <p className="fhint">Loading company configuration...</p>
        </div>
      ) : error ? (
        <div className="studio-card">
          <p className="login-err">{error}</p>
        </div>
      ) : (
        <SetupFormBody
          key={isNew ? `new-${workspaceParam || "company"}` : activeCompany?.id || "empty"}
          companyId={isNew ? null : activeCompany?.id || null}
          prefillBrand={isNew ? workspaceParam || "" : undefined}
          savedAssets={isNew ? [] : activeCompany?.assets || []}
          savedAccounts={isNew ? [] : activeCompany?.socialAccounts || []}
          initialYouItems={youItems}
          onCompanyUpdated={handleCompanyUpdated}
          onSavedAndContinue={handleSavedAndContinue}
          onAccountsUpdated={(accs) =>
            setActiveCompany((prev) =>
              prev ? { ...prev, socialAccounts: accs } : prev
            )
          }
        />
      )}
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <div className="studio-shell">
          <div className="studio-card">
            <p className="fhint">Loading Company Setup...</p>
          </div>
        </div>
      }
    >
      <SetupPageInner />
    </Suspense>
  );
}
