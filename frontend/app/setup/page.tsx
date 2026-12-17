"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AppHeader } from "@/components/AppHeader";
import {
  BLANK_YOU_CONFIG,
  INITIAL_YOU_CONFIG,
  YouConfigItem,
} from "@/components/orbitData";
import {
  API_BASE_URL,
  autofillCompany,
  getAutopilotStatus,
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
} from "@/lib/api";
import { WEEK_DAYS, parseDays } from "@/lib/schedule";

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
  { name: "Rose", hex: "#e8467f" },
  { name: "Sunset", hex: "#ef6a1c" },
  { name: "Violet", hex: "#7c5cf5" },
  { name: "Blue", hex: "#3b7cf0" },
  { name: "Emerald", hex: "#12a572" },
  { name: "Gold", hex: "#d39a05" },
];
const CHANNEL_OPTIONS = ["YouTube", "Instagram", "LinkedIn"];
const FORMAT_OPTIONS = [
  "9:16 Reels / Shorts",
  "1:1 Square Post",
  "16:9 YouTube Video",
];
const FREQ_OPTIONS = ["Daily", "3x / week", "5x / week", "Manual"];
const VIDEO_GATE_OPTIONS = [
  "Ask my OK first",
  "Auto after 12h",
  "Auto-post (Trusted)",
];
const REPLY_GATE_OPTIONS = ["AI drafts, I approve", "Auto-reply safe comments"];
const VOICEOVER_OPTIONS = ["AI Voice + Captions", "Text Captions Only"];

const SECTIONS = [
  {
    id: 0,
    label: "Brand",
    color: "#7C5CFF",
    icon: "M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z",
  },
  {
    id: 1,
    label: "Media",
    color: "#FF4D9D",
    icon: "M3 3h18v18H3zM9 9m-1.8 0a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0 -3.6 0M21 15l-5-5L5 21",
  },
  {
    id: 2,
    label: "Channels",
    color: "#12B5E8",
    icon: "M6 12m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M18 6m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M18 18m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0 -5 0M8.2 10.8l7.6-3.6M8.2 13.2l7.6 3.6",
  },
  {
    id: 3,
    label: "Approval",
    color: "#16C47F",
    icon: "M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6zM9 12l2 2 4-4",
  },
];

function isValidHttps(url: string, host?: string, pathPrefix?: string) {
  if (!url.trim()) return true;
  try {
    const u = new URL(url.trim());
    return (
      (u.protocol === "https:" || u.protocol === "http:") &&
      (!host || u.hostname === host) &&
      (!pathPrefix || u.pathname.startsWith(pathPrefix))
    );
  } catch {
    return false;
  }
}

function SetupFormBody({
  companyId,
  prefillBrand,
  savedAssets,
  savedAccounts,
  initialYouItems,
  isFirstRun,
  onCompanyUpdated,
  onSavedAndContinue,
  onAccountsUpdated,
}: {
  companyId: string | null;
  prefillBrand?: string;
  savedAssets: CompanyAssetDto[];
  savedAccounts: SocialAccountDto[];
  initialYouItems: YouConfigItem[];
  isFirstRun: boolean;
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

  const [section, setSection] = useState(0);
  const [dirty, setDirty] = useState(false);

  const [brand, setBrand] = useState(prefillBrand || b0.brand);
  const [industry, setIndustry] = useState(b0.industry);
  const [website, setWebsite] = useState(b0.website);
  const [languages, setLanguages] = useState<string[]>(() =>
    b0.language
      ? b0.language
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
      : ["English"]
  );
  const [tones, setTones] = useState<string[]>(b0.tones);
  const [about, setAbout] = useState(b0.about);
  const [audience, setAudience] = useState(b0.audience);
  const [usp, setUsp] = useState(b0.usp);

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

  const [channels, setChannels] = useState<string[]>(s0.channels);
  const [time, setTime] = useState(s0.time);
  const [formats, setFormats] = useState<string[]>(() =>
    s0.format
      ? s0.format
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean)
      : ["9:16 Reels / Shorts"]
  );
  const [freq, setFreq] = useState(s0.freq);
  const [cta, setCta] = useState(s0.cta);
  const [connectBusy, setConnectBusy] = useState<string | null>(null);
  const [connectMsg, setConnectMsg] = useState("");

  const [videoGate, setVideoGate] = useState(a0.videoGate);
  const [replyGate, setReplyGate] = useState(a0.replyGate);
  const [voiceover, setVoiceover] = useState(a0.voiceover);
  const [guard, setGuard] = useState(a0.guard);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [savedNotice, setSavedNotice] = useState("");

  const [fillBusy, setFillBusy] = useState(false);
  const [fillMsg, setFillMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [autopilotOn, setAutopilotOn] = useState<boolean | null>(null);

  useEffect(() => {
    getAutopilotStatus()
      .then((s) => setAutopilotOn(s.enabled))
      .catch(() => setAutopilotOn(null));
  }, []);

  // Fills only empty boxes, so typed text is never overwritten.
  const handleAutofill = async () => {
    setFillMsg(null);
    setFillBusy(true);
    try {
      const info = await autofillCompany(website.trim());
      setBrand((v) => v || info.name.slice(0, 80));
      setIndustry((v) => v || info.industry.slice(0, 80));
      setAbout((v) => v || (info.about || info.products).slice(0, 400));
      setAudience((v) => v || info.audience.slice(0, 160));
      setUsp((v) => v || info.usp.slice(0, 160));
      if (info.color) setBrandColor(info.color);
      setDirty(true);
      setFillMsg({ ok: true, text: "Empty fields filled. Check them, then Save." });
    } catch (err) {
      setFillMsg({ ok: false, text: err instanceof Error ? err.message : "Auto-fill failed" });
    } finally {
      setFillBusy(false);
    }
  };

  const pickedDays = parseDays(freq);
  const toggleDay = (day: string) => {
    const next = WEEK_DAYS.filter((d) =>
      d === day ? !pickedDays.includes(d) : pickedDays.includes(d)
    );
    setFreq(next.length ? next.join(",") : "Manual");
    setDirty(true);
  };

  const toggleArr = (arr: string[], val: string) => {
    setDirty(true);
    return arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];
  };

  const toggleMultiMinOne = (arr: string[], val: string) => {
    setDirty(true);
    if (arr.includes(val)) {
      return arr.length > 1 ? arr.filter((x) => x !== val) : arr;
    }
    return [...arr, val];
  };

  const languageStr = languages.length ? languages.join(", ") : "English";
  const formatStr = formats.length ? formats.join(", ") : "9:16 Reels / Shorts";

  const dbMediaAssets = savedAssets.filter(
    (a) => a.type === "image" || a.type === "video"
  );
  const dbLogoAsset = savedAssets.find((a) => a.type === "logo");
  const logoPreviewUrl = dbLogoAsset
    ? dbLogoAsset.urlOrPath.startsWith("http")
      ? dbLogoAsset.urlOrPath
      : `${API_BASE_URL}${dbLogoAsset.urlOrPath}`
    : null;

  const webValid = isValidHttps(website);
  const driveValid =
    !driveLink.trim() ||
    isValidHttps(driveLink, "drive.google.com", "/drive/folders/");

  const sectionDone = [
    Boolean(brand.trim() && industry.trim() && webValid),
    Boolean(
      (driveLink.trim() && driveValid) ||
      dbMediaAssets.length > 0 ||
      logoName ||
      pendingMediaFiles.length > 0
    ),
    Boolean(channels.length > 0 && time),
    true,
  ];
  const readyCount = sectionDone.filter(Boolean).length;

  const buildYouConfig = (): YouConfigItem[] => [
    {
      ...(INITIAL_YOU_CONFIG[0] as Extract<YouConfigItem, { key: "brand" }>),
      done: true,
      summary: `${brand.trim() || "Company"} · ${languageStr}`,
      data: {
        brand: brand.trim() || "Untitled Company",
        industry: industry.trim(),
        website: website.trim(),
        about: about.trim(),
        audience: audience.trim(),
        language: languageStr,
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
        format: formatStr,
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

  const persistAll = async (): Promise<CompanyDto> => {
    const saved = await upsertCompanyFromYouConfig(companyId, buildYouConfig());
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

  const handleSaveAll = async (e: React.FormEvent, goNext = false) => {
    e.preventDefault();
    if (!brand.trim()) {
      setSection(0);
      setError("Company name is required.");
      return;
    }
    if (!webValid) {
      setSection(0);
      setError("Enter a valid https:// website URL.");
      return;
    }
    if (!driveValid) {
      setSection(1);
      setError("Use a valid Google Drive folder URL (https://drive.google.com/drive/folders/...).");
      return;
    }

    setError("");
    setSavedNotice("");
    setSaving(true);
    try {
      const fresh = await persistAll();
      setDirty(false);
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
    if (!trimmed || !driveValid) {
      setDriveMsg({
        ok: false,
        text: "Paste a valid public Google Drive folder URL.",
      });
      return;
    }
    setDriveBusy(true);
    try {
      const targetId = companyId || (await persistAll()).id;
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
      const targetId = companyId || (await persistAll()).id;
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

  const connectedAccounts = savedAccounts.filter((a) => a.status === "connected");
  const isConnected = (plat: string) =>
    connectedAccounts.some((a) => a.platform.toLowerCase() === plat);

  return (
    <form onSubmit={(e) => void handleSaveAll(e, isFirstRun)}>
      {error && (
        <p className="msg-err" style={{ marginBottom: "12px" }}>
          {error}
        </p>
      )}
      {savedNotice && (
        <p className="msg-ok" style={{ marginBottom: "12px" }}>
          {savedNotice}
        </p>
      )}

      <div className="setup-layout">
        {/* Left Vertical Section Rail */}
        <nav className="setup-rail setup-glass" role="tablist" aria-label="Settings sections">
          <div className="setup-rh">
            <span>{readyCount}/4 ready</span>
            <div>
              <i style={{ width: `${readyCount * 25}%` }} />
            </div>
          </div>
          {SECTIONS.map((sec) => (
            <button
              key={sec.id}
              type="button"
              role="tab"
              aria-selected={section === sec.id}
              className={`setup-ri${sectionDone[sec.id] ? " done" : ""}`}
              style={{ "--c": sec.color } as React.CSSProperties}
              onClick={() => setSection(sec.id)}
            >
              <span className="ic">
                <svg viewBox="0 0 24 24">
                  <path d={sec.icon} />
                </svg>
              </span>
              <b>{sec.label}</b>
              <span className="setup-ok">
                <svg viewBox="0 0 24 24">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            </button>
          ))}
        </nav>

        {/* Right Section Panel */}
        <section className="setup-panel setup-glass">
          {/* 0: Brand */}
          <div
            className="setup-sec"
            hidden={section !== 0}
            style={{ "--c": "#7C5CFF" } as React.CSSProperties}
          >
            <div className="setup-sh">
              <span className="ic">
                <svg viewBox="0 0 24 24">
                  <path d={SECTIONS[0].icon} />
                </svg>
              </span>
              <div>
                <h2>Brand</h2>
              </div>
            </div>

            <div className="setup-g2">
              <div className="field">
                <label htmlFor="b1">Name</label>
                <input
                  className="input"
                  id="b1"
                  value={brand}
                  maxLength={80}
                  onChange={(e) => {
                    setBrand(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="e.g. amAIze"
                  required
                />
              </div>

              <div className="field">
                <label htmlFor="b2">Industry</label>
                <input
                  className="input"
                  id="b2"
                  value={industry}
                  maxLength={80}
                  onChange={(e) => {
                    setIndustry(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="e.g. AI & Innovation"
                />
              </div>

              <div className="field">
                <label htmlFor="b3">Website</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    className="input"
                    id="b3"
                    value={website}
                    aria-invalid={!webValid}
                    onChange={(e) => {
                      setWebsite(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="https://yourcompany.com"
                  />
                  <button
                    type="button"
                    className="btn"
                    disabled={fillBusy || !website.trim() || !webValid}
                    onClick={() => void handleAutofill()}
                  >
                    {fillBusy ? "Reading..." : "Auto-fill"}
                  </button>
                </div>
                {fillMsg && (
                  <p className={fillMsg.ok ? "msg-ok" : "msg-err"}>{fillMsg.text}</p>
                )}
                {!webValid && (
                  <small className="msg-err" style={{ padding: "4px 8px" }}>
                    Enter a valid https:// link
                  </small>
                )}
              </div>

              <div className="field">
                <span className="lbl">Language</span>
                <div className="chips">
                  {LANG_OPTIONS.map((l) => (
                    <button
                      key={l}
                      type="button"
                      className="chip"
                      aria-pressed={languages.includes(l)}
                      onClick={() =>
                        setLanguages((prev) => toggleMultiMinOne(prev, l))
                      }
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <span className="lbl">Tone</span>
                <div className="chips">
                  {TONE_OPTIONS.map((t) => (
                    <button
                      key={t}
                      type="button"
                      className="chip"
                      aria-pressed={tones.includes(t)}
                      onClick={() => setTones((prev) => toggleArr(prev, t))}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <label htmlFor="b4">What you offer</label>
                <textarea
                  className="input"
                  id="b4"
                  value={about}
                  maxLength={400}
                  onChange={(e) => {
                    setAbout(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Products, services, key offer..."
                />
              </div>

              <div className="field">
                <label htmlFor="b5">Audience</label>
                <input
                  className="input"
                  id="b5"
                  value={audience}
                  maxLength={160}
                  onChange={(e) => {
                    setAudience(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="field">
                <label htmlFor="b6">USP</label>
                <input
                  className="input"
                  id="b6"
                  value={usp}
                  maxLength={160}
                  onChange={(e) => {
                    setUsp(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>
            </div>
          </div>

          {/* 1: Media */}
          <div
            className="setup-sec"
            hidden={section !== 1}
            style={{ "--c": "#FF4D9D" } as React.CSSProperties}
          >
            <div className="setup-sh">
              <span className="ic">
                <svg viewBox="0 0 24 24">
                  <path d={SECTIONS[1].icon} />
                </svg>
              </span>
              <div>
                <h2>Media</h2>
              </div>
            </div>

            <div className="setup-g2">
              <div className="field setup-full">
                <label htmlFor="m1">Drive folder</label>
                <div style={{ display: "flex", gap: "10px" }}>
                  <input
                    className="input"
                    id="m1"
                    type="url"
                    value={driveLink}
                    aria-invalid={!driveValid}
                    onChange={(e) => {
                      setDriveLink(e.target.value);
                      setDirty(true);
                    }}
                    placeholder="https://drive.google.com/drive/folders/..."
                  />
                  <button
                    type="button"
                    className="btn"
                    disabled={driveBusy}
                    onClick={() => void handleImportDrive()}
                  >
                    {driveBusy ? "Importing..." : "Import"}
                  </button>
                </div>
                {driveMsg && (
                  <p className={driveMsg.ok ? "msg-ok" : "msg-err"}>
                    {driveMsg.text}
                  </p>
                )}
              </div>

              <div className="field">
                <span className="lbl">Logo</span>
                <label className="drop">
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) {
                        setLogoFile(f);
                        setLogoName(f.name);
                        setDirty(true);
                      }
                    }}
                  />
                  <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                    <span className="logo">
                      {logoPreviewUrl ? (
                        <img src={logoPreviewUrl} alt={brand || "Logo"} />
                      ) : (
                        (brand.trim()[0] || "C").toUpperCase()
                      )}
                    </span>
                    <span style={{ textAlign: "left" }}>
                      <strong style={{ margin: 0 }}>
                        {logoName ? "Change logo" : "Upload logo"}
                      </strong>
                      <span>{logoName || "PNG / SVG watermark"}</span>
                    </span>
                  </div>
                </label>
              </div>

              <div className="field">
                <span className="lbl">Accent</span>
                <div className="chips">
                  {BRAND_COLORS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      className="chip swatch"
                      aria-pressed={brandColor === c.hex}
                      style={{ "--c": c.hex } as React.CSSProperties}
                      onClick={() => {
                        setBrandColor(c.hex);
                        setDirty(true);
                      }}
                    >
                      <i />
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <span className="lbl">Photos &amp; clips</span>
                <label className="drop" style={{ padding: "24px" }}>
                  <input
                    type="file"
                    accept="image/*,video/*"
                    multiple
                    hidden
                    onChange={(e) => {
                      const picked = Array.from(e.target.files || []);
                      if (picked.length) {
                        setPendingMediaFiles((prev) => [...prev, ...picked]);
                        setDirty(true);
                      }
                    }}
                  />
                  <strong>Drop files or browse</strong>
                  Used by FFmpeg to generate 9:16 vertical videos
                </label>

                {(dbMediaAssets.length > 0 || pendingMediaFiles.length > 0) && (
                  <div className="fchip-list">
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
                )}
              </div>

              <div className="field setup-full">
                <button
                  type="button"
                  role="switch"
                  aria-checked={watermark}
                  className="setup-sw"
                  style={{ "--c": "#FF4D9D" } as React.CSSProperties}
                  onClick={() => {
                    setWatermark((v) => !v);
                    setDirty(true);
                  }}
                >
                  <span className="t" />
                  <span>
                    <b style={{ fontSize: "14px" }}>Logo watermark on videos</b>
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* 2: Channels */}
          <div
            className="setup-sec"
            hidden={section !== 2}
            style={{ "--c": "#12B5E8" } as React.CSSProperties}
          >
            <div className="setup-sh">
              <span className="ic">
                <svg viewBox="0 0 24 24">
                  <path d={SECTIONS[2].icon} />
                </svg>
              </span>
              <div>
                <h2>Channels</h2>
              </div>
              <button
                type="button"
                className="btn sm"
                style={{ marginLeft: "auto" }}
                disabled={connectBusy === "refresh" || !companyId}
                onClick={() => void handleRefreshAccounts()}
              >
                {connectBusy === "refresh" ? "Syncing..." : "↻ Refresh"}
              </button>
            </div>

            <div className="setup-g2">
              <div className="field setup-full">
                <span className="lbl">Accounts</span>
                <div className="accounts">
                  {connectedAccounts.map((acc) => (
                    <div key={acc.id} className="acct">
                      <span className="dot" />
                      <strong style={{ textTransform: "capitalize" }}>
                        {acc.platform}
                      </strong>
                      <small>{acc.accountName || "Connected"}</small>
                    </div>
                  ))}
                  {connectedAccounts.length === 0 && (
                    <p className="msg-hint">No social accounts connected yet.</p>
                  )}
                </div>
                <div className="connect" style={{ marginTop: "8px" }}>
                  {(["youtube", "instagram", "linkedin"] as const).map((plat) => {
                    const label =
                      plat === "youtube"
                        ? "YouTube"
                        : plat === "instagram"
                          ? "Instagram"
                          : "LinkedIn";
                    if (isConnected(plat)) return null;
                    return (
                      <button
                        key={plat}
                        type="button"
                        className="btn sm"
                        disabled={connectBusy === plat}
                        onClick={() => void handleConnect(plat)}
                      >
                        {connectBusy === plat ? "Opening..." : `+ ${label}`}
                      </button>
                    );
                  })}
                </div>
                {connectMsg && <p className="msg-hint">{connectMsg}</p>}
              </div>

              <div className="field setup-full">
                <span className="lbl">Post to</span>
                <div className="chips">
                  {CHANNEL_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      className="chip"
                      aria-pressed={channels.includes(c)}
                      onClick={() => setChannels((prev) => toggleArr(prev, c))}
                    >
                      {c}
                    </button>
                  ))}
                  <button type="button" className="chip" disabled>
                    Facebook<small>SOON</small>
                  </button>
                </div>
              </div>

              <div className="field">
                <label htmlFor="s1">Time (IST)</label>
                <input
                  className="input"
                  id="s1"
                  type="time"
                  value={time}
                  onChange={(e) => {
                    setTime(e.target.value);
                    setDirty(true);
                  }}
                />
              </div>

              <div className="field">
                <span className="lbl">Frequency</span>
                <div className="chips">
                  {FREQ_OPTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="chip"
                      aria-pressed={freq === q}
                      onClick={() => {
                        setFreq(q);
                        setDirty(true);
                      }}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <span className="lbl">Posting days</span>
                <div className="chips">
                  {WEEK_DAYS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className="chip"
                      aria-pressed={pickedDays.includes(d)}
                      onClick={() => toggleDay(d)}
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <span className="lbl">Format</span>
                <div className="chips">
                  {FORMAT_OPTIONS.map((fmt) => (
                    <button
                      key={fmt}
                      type="button"
                      className="chip"
                      aria-pressed={formats.includes(fmt)}
                      onClick={() =>
                        setFormats((prev) => toggleMultiMinOne(prev, fmt))
                      }
                    >
                      {fmt}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field">
                <label htmlFor="s2">Call to action</label>
                <input
                  className="input"
                  id="s2"
                  value={cta}
                  maxLength={120}
                  onChange={(e) => {
                    setCta(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="Book a free demo"
                />
              </div>
            </div>
          </div>

          {/* 3: Approval */}
          <div
            className="setup-sec"
            hidden={section !== 3}
            style={{ "--c": "#16C47F" } as React.CSSProperties}
          >
            <div className="setup-sh">
              <span className="ic">
                <svg viewBox="0 0 24 24">
                  <path d={SECTIONS[3].icon} />
                </svg>
              </span>
              <div>
                <h2>Approval</h2>
              </div>
            </div>

            {autopilotOn !== null && (
              <p className="msg-hint">
                {autopilotOn
                  ? "Autopilot is ON on the server: planning, auto-approve and auto-reply follow the choices below."
                  : "Autopilot is OFF on the server, so automatic options will not run. Set AUTOPILOT_ENABLED=true in backend/.env and restart."}
              </p>
            )}

            <div className="setup-g2">
              <div className="field setup-full">
                <span className="lbl">Before posting</span>
                <div className="seg">
                  {VIDEO_GATE_OPTIONS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={videoGate === v}
                      onClick={() => {
                        setVideoGate(v);
                        setDirty(true);
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <span className="lbl">Replies</span>
                <div className="seg">
                  {REPLY_GATE_OPTIONS.map((r) => (
                    <button
                      key={r}
                      type="button"
                      aria-pressed={replyGate === r}
                      onClick={() => {
                        setReplyGate(r);
                        setDirty(true);
                      }}
                    >
                      {r}
                    </button>
                  ))}
                  <button type="button" disabled>
                    Monitor only
                  </button>
                </div>
              </div>

              <div className="field setup-full">
                <span className="lbl">Voice</span>
                <div className="seg">
                  {VOICEOVER_OPTIONS.map((v) => (
                    <button
                      key={v}
                      type="button"
                      aria-pressed={voiceover === v}
                      onClick={() => {
                        setVoiceover(v);
                        setDirty(true);
                      }}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              <div className="field setup-full">
                <label htmlFor="g1">
                  Never say <span className="setup-cnt">{guard.length}/500</span>
                </label>
                <textarea
                  className="input"
                  id="g1"
                  value={guard}
                  maxLength={500}
                  style={{ minHeight: "110px" }}
                  onChange={(e) => {
                    setGuard(e.target.value);
                    setDirty(true);
                  }}
                  placeholder="No hard sell, no fake urgency"
                />
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Sticky Save Bar */}
      <div className={`setup-bar setup-glass${dirty ? " dirty" : ""}`}>
        <span className="setup-st">
          <i />
          <span>{dirty ? "Unsaved" : "Saved"}</span>
        </span>
        <span style={{ flex: 1 }} />
        <Link href="/" className="btn">
          Cancel
        </Link>
        {!isFirstRun && (
          <button
            type="button"
            className="btn"
            disabled={saving}
            onClick={(e) => void handleSaveAll(e, true)}
          >
            Save &amp; Orbit →
          </button>
        )}
        <button type="submit" className="btn primary" disabled={saving}>
          {saving ? "Saving..." : isFirstRun ? "Save & open Orbit →" : "Save"}
        </button>
      </div>
    </form>
  );
}

function SetupPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramId = searchParams.get("companyId");
  const workspaceParam = searchParams.get("workspace");
  const modeParam = searchParams.get("mode");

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
      return exists
        ? prev.map((c) => (c.id === fresh.id ? fresh : c))
        : [fresh, ...prev];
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

  const isFirstRun = modeParam === "first" || companies.length === 0;
  const logoAsset = activeCompany?.assets.find((a) => a.type === "logo");
  const youItems =
    activeCompany && !isNew
      ? companyDtoToYouConfig(activeCompany)
      : BLANK_YOU_CONFIG;

  return (
    <div className="wrap">
      {isFirstRun ? (
        <div className="setup-top">
          <div className="brand">
            <span className="mark">a</span>
            <div>
              <strong>amAIze Orbit</strong>
              <small>AI-native social media agent team</small>
            </div>
          </div>
          <div className="steps">
            <span className="done">
              <b>✓</b>Login
            </span>
            <i />
            <span className="cur">
              <b>2</b>Setup
            </span>
            <i />
            <span>
              <b>3</b>Orbit
            </span>
          </div>
        </div>
      ) : (
        <AppHeader
          active="setup"
          companyId={activeCompany?.id}
          companyName={activeCompany?.name}
          logoUrl={logoAsset?.urlOrPath}
          savedAccounts={activeCompany?.socialAccounts || []}
          companies={companies}
          onSelectCompany={(id) => void handleSelectCompany(id)}
          dbConnected={!error}
        />
      )}

      <div className="setup-v2">
        <div className="setup-top-row">
          <div>
            <h1>{isFirstRun ? "Set up your company" : "Company settings"}</h1>
            <p>
              {isFirstRun
                ? "One-time onboarding for brand voice, media assets, channels, and guardrails."
                : "Update your brand voice, assets, channels and guardrails any time."}
            </p>
          </div>
          <div className="actions">
            {companies.length > 0 && (
              <select
                className="input"
                style={{ width: "170px", padding: "7px 14px", borderRadius: "99px" }}
                aria-label="Company"
                value={isNew ? "" : activeCompany?.id || ""}
                onChange={(e) => {
                  if (e.target.value) void handleSelectCompany(e.target.value);
                }}
              >
                {isNew && <option value="">+ New company</option>}
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              className="btn"
              onClick={() => {
                setIsNew(true);
                setActiveCompany(null);
              }}
            >
              + New company
            </button>
          </div>
        </div>

        {loading ? (
          <div className="card">
            <p className="msg-hint">Loading company configuration...</p>
          </div>
        ) : error && !activeCompany && !isNew ? (
          <div className="card">
            <p className="msg-err">{error}</p>
          </div>
        ) : (
          <SetupFormBody
            key={
              isNew ? `new-${workspaceParam || "company"}` : activeCompany?.id || "empty"
            }
            companyId={isNew ? null : activeCompany?.id || null}
            prefillBrand={isNew ? workspaceParam || "" : undefined}
            savedAssets={isNew ? [] : activeCompany?.assets || []}
            savedAccounts={isNew ? [] : activeCompany?.socialAccounts || []}
            initialYouItems={youItems}
            isFirstRun={isFirstRun}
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
    </div>
  );
}

export default function SetupPage() {
  return (
    <Suspense
      fallback={
        <div className="wrap">
          <div className="card">
            <p className="msg-hint">Loading Company Settings...</p>
          </div>
        </div>
      }
    >
      <SetupPageInner />
    </Suspense>
  );
}
