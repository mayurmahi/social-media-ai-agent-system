"use client";

import React, { useEffect, useRef, useState } from "react";
import { YouConfigItem } from "./orbitData";
import { YouItemIcon } from "./OrbitIcons";

interface SetupPopupModalProps {
  activeIndex: number | null;
  item: YouConfigItem | null;
  anchorEl: HTMLLIElement | null;
  reducedMotion: boolean;
  onClose: () => void;
  onSave: (
    index: number,
    data: YouConfigItem["data"],
    summary: string
  ) => void;
}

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
const FREQ_OPTIONS = ["2x / week", "3x / week", "Daily", "Auto best"];
const PRIVACY_OPTIONS = ["Private first", "Unlisted first"];
const FORMAT_OPTIONS = ["9:16 Reels / Shorts", "16:9 YouTube", "Both formats"];
const VIDEO_GATE_OPTIONS = ["Ask my OK first", "Auto-publish at slot"];
const REPLY_GATE_OPTIONS = ["AI drafts, I approve", "Monitor only"];
const VOICEOVER_OPTIONS = ["AI Voice + Captions", "Text Captions Only"];

function SetupFormFields({
  item,
  onSave,
  onClose,
}: {
  item: YouConfigItem;
  onSave: (data: YouConfigItem["data"], summary: string) => void;
  onClose: () => void;
}) {
  // 0: Company & Brand Voice
  const [brand, setBrand] = useState(
    item.key === "brand" ? item.data.brand : ""
  );
  const [industry, setIndustry] = useState(
    item.key === "brand" ? item.data.industry : ""
  );
  const [website, setWebsite] = useState(
    item.key === "brand" ? item.data.website : ""
  );
  const [about, setAbout] = useState(
    item.key === "brand" ? item.data.about : ""
  );
  const [audience, setAudience] = useState(
    item.key === "brand" ? item.data.audience : ""
  );
  const [language, setLanguage] = useState(
    item.key === "brand" ? item.data.language : "English"
  );
  const [tones, setTones] = useState<string[]>(
    item.key === "brand" ? item.data.tones : []
  );
  const [usp, setUsp] = useState(item.key === "brand" ? item.data.usp : "");

  // 1: Brand Kit & Drive Assets
  const [driveLink, setDriveLink] = useState(
    item.key === "media" ? item.data.driveLink : ""
  );
  const [logoName, setLogoName] = useState(
    item.key === "media" ? item.data.logoName : ""
  );
  const [files, setFiles] = useState<string[]>(
    item.key === "media" ? item.data.files : []
  );
  const [brandColor, setBrandColor] = useState(
    item.key === "media" ? item.data.brandColor : "#ff6b9d"
  );
  const [watermark, setWatermark] = useState(
    item.key === "media" ? item.data.watermark : true
  );

  // 2: Channels & Schedule
  const [channels, setChannels] = useState<string[]>(
    item.key === "schedule" ? item.data.channels : ["YouTube"]
  );
  const [privacy, setPrivacy] = useState(
    item.key === "schedule" ? item.data.privacy : "Private first"
  );
  const [time, setTime] = useState(
    item.key === "schedule" ? item.data.time : "18:00"
  );
  const [format, setFormat] = useState(
    item.key === "schedule" ? item.data.format : "9:16 Reels / Shorts"
  );
  const [freq, setFreq] = useState(
    item.key === "schedule" ? item.data.freq : "3x / week"
  );
  const [cta, setCta] = useState(
    item.key === "schedule" ? item.data.cta : ""
  );

  // 3: Approval & Voiceover
  const [videoGate, setVideoGate] = useState(
    item.key === "approval" ? item.data.videoGate : "Ask my OK first"
  );
  const [replyGate, setReplyGate] = useState(
    item.key === "approval" ? item.data.replyGate : "AI drafts, I approve"
  );
  const [voiceover, setVoiceover] = useState(
    item.key === "approval" ? item.data.voiceover : "AI Voice + Captions"
  );
  const [guard, setGuard] = useState(
    item.key === "approval" ? item.data.guard : ""
  );

  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (item.key === "brand") {
      const cleanBrand = brand.trim() || "Company";
      const summary = `${cleanBrand} · ${language}${tones.length ? " · " + tones[0] : ""}`;
      onSave(
        {
          brand: cleanBrand,
          industry: industry.trim(),
          website: website.trim(),
          about: about.trim(),
          audience: audience.trim(),
          language,
          tones,
          usp: usp.trim(),
        },
        summary
      );
    } else if (item.key === "media") {
      const cleanDrive = driveLink.trim();
      const summary = cleanDrive
        ? `Drive linked · ${files.length} files`
        : `${files.length} asset${files.length === 1 ? "" : "s"}${logoName ? " · Logo" : ""}`;
      onSave(
        {
          driveLink: cleanDrive,
          logoName,
          files,
          brandColor,
          watermark,
        },
        summary
      );
    } else if (item.key === "schedule") {
      const safeChannels = channels.length ? channels : ["YouTube"];
      const safeTime = time || "18:00";
      const summary = `${safeChannels.join(", ")} · ${safeTime} IST`;
      onSave(
        {
          channels: safeChannels,
          privacy,
          time: safeTime,
          format,
          freq,
          cta: cta.trim(),
        },
        summary
      );
    } else {
      const summary = videoGate.includes("Ask")
        ? `OK required · ${voiceover.split("+")[0].trim()}`
        : `Auto video · ${voiceover.split("+")[0].trim()}`;
      onSave(
        { videoGate, replyGate, voiceover, guard: guard.trim() },
        summary
      );
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="pf">
        {item.key === "brand" && (
          <>
            <div className="pf-row">
              <div>
                <label className="flab">Company / Brand name</label>
                <input
                  className="fin"
                  value={brand}
                  onChange={(e) => setBrand(e.target.value)}
                  placeholder="e.g. BDS Robotics, amAIze"
                  required
                  autoFocus
                />
              </div>
              <div>
                <label className="flab">Industry / Category</label>
                <input
                  className="fin"
                  value={industry}
                  onChange={(e) => setIndustry(e.target.value)}
                  placeholder="e.g. Manufacturing, EdTech"
                />
              </div>
            </div>

            <div className="pf-row">
              <div>
                <label className="flab">Website URL (optional)</label>
                <input
                  className="fin"
                  type="url"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://company.com"
                />
              </div>
              <div>
                <label className="flab">Content language</label>
                <div className="chips">
                  {LANG_OPTIONS.map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      className={`chip${language === lang ? " on" : ""}`}
                      onClick={() => setLanguage(lang)}
                    >
                      {lang}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="flab">
                Products / Services &amp; what your company does
              </label>
              <textarea
                className="fta"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Explain your main products or machines in 2–3 simple lines..."
              />
            </div>

            <div className="pf-row">
              <div>
                <label className="flab">Target customers / Audience</label>
                <input
                  className="fin"
                  value={audience}
                  onChange={(e) => setAudience(e.target.value)}
                  placeholder="e.g. Factory owners, students"
                />
              </div>
              <div>
                <label className="flab">Key USP / Offer</label>
                <input
                  className="fin"
                  value={usp}
                  onChange={(e) => setUsp(e.target.value)}
                  placeholder="e.g. German tech · Free demo"
                />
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
          </>
        )}

        {item.key === "media" && (
          <>
            <div>
              <label className="flab">
                Google Drive assets folder link (images &amp; clips)
              </label>
              <input
                className="fin"
                type="url"
                value={driveLink}
                onChange={(e) => setDriveLink(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                autoFocus
              />
              <p className="fhint">
                Set folder access to &ldquo;Anyone with the link can view&rdquo; so AI
                can fetch product photos &amp; clips automatically.
              </p>
            </div>

            <div className="pf-row">
              <div>
                <label className="flab">Company logo (PNG / SVG)</label>
                <label className="fdrop fdrop-sm">
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) setLogoName(f.name);
                    }}
                  />
                  <b>{logoName ? `✓ ${logoName}` : "+ Upload logo"}</b>
                  <small>Used as corner watermark</small>
                </label>
              </div>
              <div>
                <label className="flab">Watermark on videos</label>
                <div className="chips">
                  <button
                    type="button"
                    className={`chip${watermark ? " on" : ""}`}
                    onClick={() => setWatermark(true)}
                  >
                    Show logo
                  </button>
                  <button
                    type="button"
                    className={`chip${!watermark ? " on" : ""}`}
                    onClick={() => setWatermark(false)}
                  >
                    Clean video
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="flab">
                Or upload product photos &amp; video clips directly
              </label>
              <label className="fdrop">
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  hidden
                  onChange={(e) => {
                    const picked = Array.from(e.target.files || []).map(
                      (f) => f.name
                    );
                    if (picked.length) {
                      setFiles((prev) =>
                        Array.from(new Set([...prev, ...picked]))
                      );
                    }
                  }}
                />
                <b>+ Choose photos, product shots or raw clips</b>
                <small>
                  FFmpeg + AI arranges these into reels &amp; Shorts
                </small>
              </label>
              {files.length > 0 && (
                <div className="flist">
                  {files.map((f, idx) => (
                    <span key={`${f}-${idx}`} className="fchip">
                      📎 {f}
                      <button
                        type="button"
                        className="fchip-x"
                        aria-label={`Remove ${f}`}
                        onClick={() =>
                          setFiles((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div>
              <label className="flab">Brand caption accent color</label>
              <div className="chips">
                {BRAND_COLORS.map((bc) => (
                  <button
                    key={bc.hex}
                    type="button"
                    className={`chip${brandColor === bc.hex ? " on" : ""}`}
                    onClick={() => setBrandColor(bc.hex)}
                  >
                    <span
                      className="cdot"
                      style={{ background: bc.hex }}
                      aria-hidden="true"
                    />
                    {bc.name}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {item.key === "schedule" && (
          <>
            <div>
              <label className="flab">Connected channels</label>
              <div className="chips">
                {CHANNEL_OPTIONS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    className={`chip${channels.includes(c) ? " on" : ""}`}
                    onClick={() => setChannels((prev) => toggleArr(prev, c))}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            <div className="pf-row">
              <div>
                <label className="flab">Preferred publish time (IST)</label>
                <input
                  type="time"
                  className="fin"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div>
                <label className="flab">Upload visibility before OK</label>
                <div className="chips">
                  {PRIVACY_OPTIONS.map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`chip${privacy === p ? " on" : ""}`}
                      onClick={() => setPrivacy(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="flab">Video aspect ratio / format</label>
              <div className="chips">
                {FORMAT_OPTIONS.map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    className={`chip${format === fmt ? " on" : ""}`}
                    onClick={() => setFormat(fmt)}
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            </div>

            <div className="pf-row">
              <div>
                <label className="flab">Posting frequency</label>
                <div className="chips">
                  {FREQ_OPTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className={`chip${freq === q ? " on" : ""}`}
                      onClick={() => setFreq(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="flab">Default call-to-action (CTA)</label>
                <input
                  className="fin"
                  value={cta}
                  onChange={(e) => setCta(e.target.value)}
                  placeholder="e.g. Call or visit link in bio"
                />
              </div>
            </div>
          </>
        )}

        {item.key === "approval" && (
          <>
            <div>
              <label className="flab">Before a generated video goes Public</label>
              <div className="chips">
                {VIDEO_GATE_OPTIONS.map((o) => (
                  <button
                    key={o}
                    type="button"
                    className={`chip${videoGate === o ? " on" : ""}`}
                    onClick={() => setVideoGate(o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flab">YouTube comment replies</label>
              <div className="chips">
                {REPLY_GATE_OPTIONS.map((o) => (
                  <button
                    key={o}
                    type="button"
                    className={`chip${replyGate === o ? " on" : ""}`}
                    onClick={() => setReplyGate(o)}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flab">Video narration style (Free stack)</label>
              <div className="chips">
                {VOICEOVER_OPTIONS.map((vo) => (
                  <button
                    key={vo}
                    type="button"
                    className={`chip${voiceover === vo ? " on" : ""}`}
                    onClick={() => setVoiceover(vo)}
                  >
                    {vo}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="flab">Words, claims or style AI must avoid</label>
              <input
                className="fin"
                value={guard}
                onChange={(e) => setGuard(e.target.value)}
                placeholder="e.g. No hard sell, no fake discounts"
              />
            </div>
          </>
        )}
      </div>

      <div className="pfoot">
        <button type="button" className="pbtn-c" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="pbtn-s">
          Save
        </button>
      </div>
    </form>
  );
}

export default function SetupPopupModal({
  activeIndex,
  item,
  anchorEl,
  reducedMotion,
  onClose,
  onSave,
}: SetupPopupModalProps) {
  const popAnchorRef = useRef<HTMLDivElement | null>(null);
  const popCardRef = useRef<HTMLDivElement | null>(null);
  const glowPathRef = useRef<SVGPathElement | null>(null);
  const corePathRef = useRef<SVGPathElement | null>(null);
  const dot1Ref = useRef<SVGCircleElement | null>(null);
  const dot2Ref = useRef<SVGCircleElement | null>(null);
  const pulseRef = useRef<SVGCircleElement | null>(null);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [activeIndex, onClose]);

  useEffect(() => {
    if (activeIndex === null || !anchorEl) return;

    let rafId = 0;
    const openT = performance.now();

    const syncGeometry = (drawFrac: number, t: number) => {
      const r1: DOMRect = anchorEl.getBoundingClientRect();
      const cardEl = popCardRef.current;
      const anchorBoxEl = popAnchorRef.current;
      const pGlow = glowPathRef.current;
      const pCore = corePathRef.current;
      const pDot1 = dot1Ref.current;
      const pDot2 = dot2Ref.current;
      const pPulse = pulseRef.current;

      if (anchorBoxEl) {
        anchorBoxEl.style.left = `${r1.left}px`;
        anchorBoxEl.style.top = `${r1.top}px`;
        anchorBoxEl.style.width = `${r1.width}px`;
        anchorBoxEl.style.height = `${r1.height}px`;
      }

      if (!cardEl || !pGlow || !pCore || !pDot1 || !pDot2 || !pPulse) return;

      const r2 = cardEl.getBoundingClientRect();
      let x1: number, y1: number, x2: number, y2: number, d: string;

      if (r2.left > r1.right + 24) {
        x1 = r1.right;
        y1 = r1.top + r1.height / 2;
        x2 = r2.left;
        y2 = r2.top + Math.min(r2.height * 0.34, 110);
        const dx = (x2 - x1) * 0.58;
        d = `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`;
      } else {
        x1 = r1.left + r1.width * 0.5;
        y1 = r1.bottom;
        x2 = r2.left + r2.width * 0.3;
        y2 = r2.top;
        d = `M${x1} ${y1} C${x1} ${y1 + 42},${x2} ${y2 - 42},${x2} ${y2}`;
      }

      pGlow.setAttribute("d", d);
      pCore.setAttribute("d", d);
      pDot1.setAttribute("cx", String(x1));
      pDot1.setAttribute("cy", String(y1));
      pDot2.setAttribute("cx", String(x2));
      pDot2.setAttribute("cy", String(y2));

      const len = pCore.getTotalLength() || 1;
      pCore.style.strokeDasharray = String(len);
      pGlow.style.strokeDasharray = String(len);
      const off = len * (1 - drawFrac);
      pCore.style.strokeDashoffset = String(off);
      pGlow.style.strokeDashoffset = String(off);
      pDot2.setAttribute("opacity", drawFrac > 0.88 ? "1" : "0");

      if (!reducedMotion && drawFrac >= 1) {
        const u = ((t - openT) % 1600) / 1600;
        const pt = pCore.getPointAtLength(len * u);
        pPulse.setAttribute("cx", String(pt.x));
        pPulse.setAttribute("cy", String(pt.y));
        pPulse.setAttribute("opacity", u < 0.08 || u > 0.92 ? "0.25" : "0.95");
      } else {
        pPulse.setAttribute("opacity", "0");
      }
    };

    const tick = (t: number) => {
      const frac = reducedMotion ? 1 : Math.min(1, (t - openT) / 420);
      const eased = 1 - Math.pow(1 - frac, 3);
      syncGeometry(eased, t);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [activeIndex, anchorEl, reducedMotion]);

  const isOpen = activeIndex !== null && item !== null;

  return (
    <>
      <div id="popBg" aria-hidden="true" onClick={onClose} />

      <div
        id="popAnchor"
        ref={popAnchorRef}
        aria-hidden="true"
        style={
          item
            ? ({ "--ic": item.color } as React.CSSProperties)
            : undefined
        }
      >
        {isOpen && activeIndex !== null && (
          <>
            <span className="aic">
              <YouItemIcon index={activeIndex} />
            </span>
            <div style={{ minWidth: 0, flex: 1 }}>
              <b>{item.title}</b>
              <small>{item.summary}</small>
            </div>
          </>
        )}
      </div>

      <svg id="popLineSvg" aria-hidden="true">
        <defs>
          <linearGradient id="plg" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="rgba(255,155,125,.8)" />
            <stop offset="55%" stopColor="rgba(255,107,157,.85)" />
            <stop offset="100%" stopColor="rgba(167,139,250,.8)" />
          </linearGradient>
          <filter id="pbl" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="3.5" />
          </filter>
        </defs>
        <path
          ref={glowPathRef}
          id="pGlow"
          fill="none"
          stroke="url(#plg)"
          strokeWidth="4"
          strokeLinecap="round"
          opacity=".24"
          filter="url(#pbl)"
        />
        <path
          ref={corePathRef}
          id="pCore"
          fill="none"
          stroke="url(#plg)"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <circle ref={dot1Ref} id="pDot1" r="3" fill="#ff9d76" />
        <circle ref={dot2Ref} id="pDot2" r="3" fill="#ff6b9d" />
        <circle
          ref={pulseRef}
          id="pPulse"
          r="3.2"
          fill="#ffe6f0"
          filter="url(#pbl)"
          opacity="0"
        />
      </svg>

      <div
        id="popCard"
        ref={popCardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pTitle"
      >
        {isOpen && activeIndex !== null && (
          <>
            <div className="phdr">
              <div className="phdr-l">
                <span
                  className="phdr-ic"
                  id="pIc"
                  style={{ "--ic": item.color } as React.CSSProperties}
                >
                  <YouItemIcon index={activeIndex} />
                </span>
                <div>
                  <h3 id="pTitle">{item.title}</h3>
                  <span id="pSub">{item.sub}</span>
                </div>
              </div>
              <button
                type="button"
                className="pclose"
                onClick={onClose}
                aria-label="Close"
              >
                ✕
              </button>
            </div>
            <SetupFormFields
              key={`${item.key}-${activeIndex}`}
              item={item}
              onClose={onClose}
              onSave={(newData, summary) =>
                onSave(activeIndex, newData, summary)
              }
            />
          </>
        )}
      </div>
    </>
  );
}
