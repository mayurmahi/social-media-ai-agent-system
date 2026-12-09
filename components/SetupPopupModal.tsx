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

const TONE_OPTIONS = ["Warm", "Confident", "Educational", "Friendly", "Bold"];
const CHANNEL_OPTIONS = ["YouTube", "Instagram", "LinkedIn"];
const FREQ_OPTIONS = ["2x / week", "3x / week", "Daily", "Auto best"];
const PRIVACY_OPTIONS = ["Private first", "Unlisted first"];
const VIDEO_GATE_OPTIONS = ["Ask my OK first", "Auto-publish at slot"];
const REPLY_GATE_OPTIONS = ["AI drafts, I approve", "Track only"];

function SetupFormFields({
  item,
  onSave,
  onClose,
}: {
  item: YouConfigItem;
  onSave: (data: YouConfigItem["data"], summary: string) => void;
  onClose: () => void;
}) {
  const [brand, setBrand] = useState(
    item.key === "brand" ? item.data.brand : ""
  );
  const [about, setAbout] = useState(
    item.key === "brand" ? item.data.about : ""
  );
  const [tones, setTones] = useState<string[]>(
    item.key === "brand" ? item.data.tones : []
  );

  const [files, setFiles] = useState<string[]>(
    item.key === "media" ? item.data.files : []
  );
  const [link, setLink] = useState(item.key === "media" ? item.data.link : "");

  const [channels, setChannels] = useState<string[]>(
    item.key === "schedule" ? item.data.channels : ["YouTube"]
  );
  const [time, setTime] = useState(
    item.key === "schedule" ? item.data.time : "18:00"
  );
  const [freq, setFreq] = useState(
    item.key === "schedule" ? item.data.freq : "3x / week"
  );
  const [privacy, setPrivacy] = useState(
    item.key === "schedule" ? item.data.privacy : "Private first"
  );

  const [videoGate, setVideoGate] = useState(
    item.key === "approval" ? item.data.videoGate : "Ask my OK first"
  );
  const [replyGate, setReplyGate] = useState(
    item.key === "approval" ? item.data.replyGate : "AI drafts, I approve"
  );
  const [guard, setGuard] = useState(
    item.key === "approval" ? item.data.guard : ""
  );

  const toggleArr = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((x) => x !== val) : [...arr, val];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (item.key === "brand") {
      const cleanBrand = brand.trim() || "Brand";
      const summary =
        cleanBrand +
        (tones.length ? " · " + tones.slice(0, 2).join(", ") : "");
      onSave({ brand: cleanBrand, about: about.trim(), tones }, summary);
    } else if (item.key === "media") {
      const cleanLink = link.trim();
      const summary = files.length
        ? `${files.length} file${files.length > 1 ? "s" : ""} ready`
        : cleanLink
          ? "Brand link added"
          : "Media ready";
      onSave({ files, link: cleanLink }, summary);
    } else if (item.key === "schedule") {
      const safeChannels = channels.length ? channels : ["YouTube"];
      const safeTime = time || "18:00";
      const summary = `${safeChannels.join(", ")} · ${safeTime} IST`;
      onSave(
        { channels: safeChannels, time: safeTime, freq, privacy },
        summary
      );
    } else {
      const summary = videoGate.includes("Ask")
        ? "OK for videos & replies"
        : "Auto video · OK replies";
      onSave({ videoGate, replyGate, guard: guard.trim() }, summary);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="pf">
        {item.key === "brand" && (
          <>
            <div>
              <label className="flab">Company / Brand name</label>
              <input
                className="fin"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. amAIze"
                required
                autoFocus
              />
            </div>
            <div>
              <label className="flab">What do you offer? (1–2 lines)</label>
              <textarea
                className="fta"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Describe your product or audience in simple words..."
              />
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
              <label className="flab">Logo, product photos &amp; clips</label>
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
                    if (picked.length) setFiles(picked);
                  }}
                />
                <b>+ Choose photos, logo or clips</b>
                <small>Upload once — AI Video Agent reuses them</small>
              </label>
              <div className="flist">
                {files.map((f, idx) => (
                  <span key={`${f}-${idx}`} className="fchip">
                    📎 {f}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <label className="flab">Website or folder link (optional)</label>
              <input
                className="fin"
                value={link}
                onChange={(e) => setLink(e.target.value)}
                placeholder="https://..."
                autoFocus
              />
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
                <label className="flab">Preferred time (IST)</label>
                <input
                  type="time"
                  className="fin"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <div>
                <label className="flab">Upload visibility</label>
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
          </>
        )}

        {item.key === "approval" && (
          <>
            <div>
              <label className="flab">Before a video goes Public</label>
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
              <label className="flab">Things AI should avoid</label>
              <input
                className="fin"
                value={guard}
                onChange={(e) => setGuard(e.target.value)}
                placeholder="e.g. No hard sell, no fake claims"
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
