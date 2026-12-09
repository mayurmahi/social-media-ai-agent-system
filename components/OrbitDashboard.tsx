"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  AGENTS,
  AUTH_STORAGE_KEY,
  DEPARTMENTS,
  INITIAL_YOU_CONFIG,
  PIPELINE_STEPS,
  SETUP_STORAGE_KEY,
  YouConfigItem,
} from "./orbitData";
import {
  AgentIcon,
  DepartmentIcon,
  GradientDefs,
  InstagramBrandIcon,
  LinkedInBrandIcon,
  WebBrandIcon,
  YouItemIcon,
  YouTubeBrandIcon,
} from "./OrbitIcons";
import SetupPopupModal from "./SetupPopupModal";

type AgentState = "Waiting" | "Working" | "Done";

interface FeedEntry {
  time: string;
  text: string;
}

function pos(deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [
    +(50 + 35.5 * Math.sin(rad)).toFixed(2),
    +(50 - 35.5 * Math.cos(rad)).toFixed(2),
  ];
}

function nowTime(): string {
  return new Date().toLocaleTimeString("en-GB");
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function OrbitDashboard() {
  const [reducedMotion, setReducedMotion] = useState(false);
  const [clock, setClock] = useState("--:--:--");
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [isRunning, setIsRunning] = useState(false);
  const [hasLaunched, setHasLaunched] = useState(false);
  const [agentStates, setAgentStates] = useState<AgentState[]>(() =>
    AGENTS.map(() => "Waiting")
  );
  const [agentProgress, setAgentProgress] = useState<number[]>(() =>
    AGENTS.map(() => 0)
  );
  const [feeds, setFeeds] = useState<FeedEntry[][]>(() =>
    AGENTS.map(() => [])
  );
  const [gateState, setGateState] = useState<"idle" | "wait" | "ok">("idle");
  const [showApproval, setShowApproval] = useState(false);

  const [youItems, setYouItems] = useState<YouConfigItem[]>(INITIAL_YOU_CONFIG);
  const [adminSession, setAdminSession] = useState<{
    username: string;
    company: string;
  } | null>(null);
  const [activeYouIdx, setActiveYouIdx] = useState<number | null>(null);
  const [poppingIdx, setPoppingIdx] = useState<number | null>(null);
  const [anchorEl, setAnchorEl] = useState<HTMLLIElement | null>(null);

  const starCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainGridRef = useRef<HTMLElement | null>(null);
  const flowSvgRef = useRef<SVGSVGElement | null>(null);
  const flowPathsRef = useRef<SVGGElement | null>(null);
  const sigCardRef = useRef<HTMLElement | null>(null);
  const youCardRef = useRef<HTMLElement | null>(null);
  const orchCardRef = useRef<HTMLElement | null>(null);
  const depsCardRef = useRef<HTMLElement | null>(null);
  const focusCardRef = useRef<HTMLElement | null>(null);

  const orbitGroupRef = useRef<SVGGElement | null>(null);
  const sigGroupRef = useRef<SVGGElement | null>(null);
  const corePathRefs = useRef<(SVGPathElement | null)[]>([]);
  const agentBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gateDivRef = useRef<HTMLDivElement | null>(null);
  const youRowRefs = useRef<(HTMLLIElement | null)[]>([]);

  const gateResolveRef = useRef<((approved: boolean) => void) | null>(null);
  const runFlagRef = useRef(false);

  const agentGeometry = useMemo(() => {
    const r = (n: number) => +n.toFixed(2);
    return AGENTS.map((_, i) => {
      const deg = i * 60;
      const rad = (deg * Math.PI) / 180;
      const r0 = 12;
      const r1 = 26.75;
      const x0 = r(50 + r0 * Math.sin(rad));
      const y0 = r(50 - r0 * Math.cos(rad));
      const x1 = r(50 + r1 * Math.sin(rad));
      const y1 = r(50 - r1 * Math.cos(rad));
      const sign = i % 2 ? 1 : -1;
      const mx = r((x0 + x1) / 2 + sign * 3.2 * Math.cos(rad));
      const my = r((y0 + y1) / 2 + sign * 3.2 * Math.sin(rad));
      const dd = `M${x0} ${y0}Q${mx} ${my} ${x1} ${y1}`;
      const tickPath = `M${r((x0 + x1) / 2)} ${r((y0 + y1) / 2)}l${i % 2 ? -2 : 2} ${i % 2 ? 2 : -2}`;
      const center = pos(deg);
      return { dd, tickPath, center };
    });
  }, []);

  const dustDots = useMemo(() => {
    const inner = Array.from({ length: 140 }, (_, i) => {
      const th = ((i * 2.39996) % 6.28318);
      const frac = ((i * 37) % 100) / 100;
      const rr = 16 + Math.pow(frac, 0.85) * 18;
      const r = 0.08 + ((i * 19) % 10) * 0.025;
      const fill =
        i % 3 === 0 ? "#ffb35a" : i % 3 === 1 ? "#ff85b3" : "#c49eff";
      const opacity = 0.2 + ((i * 29) % 10) * 0.06;
      return {
        cx: +(50 + rr * Math.cos(th)).toFixed(2),
        cy: +(50 + rr * Math.sin(th)).toFixed(2),
        r: +r.toFixed(2),
        fill,
        opacity: +opacity.toFixed(2),
      };
    });
    const outer = Array.from({ length: 48 }, (_, ri) => {
      const rth = (ri / 48) * 6.28318;
      const rr2 = [49.2, 46.6, 42.5][ri % 3];
      return {
        cx: +(50 + rr2 * Math.cos(rth)).toFixed(2),
        cy: +(50 + rr2 * Math.sin(rth)).toFixed(2),
        r: +(0.22 + (ri % 3) * 0.08).toFixed(2),
        fill: AGENTS[ri % 6].color,
        opacity: 0.7,
      };
    });
    return { inner, outer };
  }, []);

  const waveBars = useMemo(
    () =>
      Array.from({ length: 9 }, (_, i) => ({
        height: `${Number((30 + Math.abs(Math.sin(i * 1.3)) * 70).toFixed(1))}%`,
        delay: `${Number((i * 0.1).toFixed(1))}s`,
      })),
    []
  );

  // Sync reduced motion, live clock, and saved local preview state
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initTimer = setTimeout(() => {
      setReducedMotion(mq.matches);
      setClock(nowTime());
      try {
        const rawSetup = localStorage.getItem(SETUP_STORAGE_KEY);
        if (rawSetup) {
          const parsed = JSON.parse(rawSetup) as YouConfigItem[];
          if (Array.isArray(parsed) && parsed.length === INITIAL_YOU_CONFIG.length) {
            setYouItems(parsed);
          }
        }
        const rawAuth = localStorage.getItem(AUTH_STORAGE_KEY);
        if (rawAuth) {
          const auth = JSON.parse(rawAuth);
          if (auth?.username) {
            setAdminSession({
              username: String(auth.username),
              company: String(auth.company || "Workspace"),
            });
          }
        }
      } catch {
        // ignore storage errors
      }
    }, 0);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);
    const clkId = setInterval(() => setClock(nowTime()), 1000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(clkId);
      mq.removeEventListener("change", onMqChange);
    };
  }, []);

  // Warm Sunset Pop ambient sparkles canvas
  useEffect(() => {
    const cv = starCanvasRef.current;
    if (!cv) return;
    const cc = cv.getContext("2d");
    if (!cc) return;

    const COLS = ["#ffd7c4", "#ffc2df", "#d8c4ff"];
    let W = 0;
    let H = 0;
    let stars: {
      x: number;
      y: number;
      r: number;
      p: number;
      s: number;
      c: string;
    }[] = [];

    const resize = () => {
      W = cv.width = window.innerWidth;
      H = cv.height = window.innerHeight;
      const count = Math.min(180, (W * H) / 7500);
      stars = Array.from({ length: count }, (_, i) => ({
        x: Math.random() * W,
        y: Math.random() * H * 0.92,
        r: Math.random() * 1.2 + 0.3,
        p: Math.random() * 6.28,
        s: Math.random() * 1.3 + 0.4,
        c: COLS[i % 3],
      }));
    };

    const draw = (t: number) => {
      cc.clearRect(0, 0, W, H);
      for (const s of stars) {
        cc.globalAlpha = 0.22 + 0.55 * (0.5 + 0.5 * Math.sin((t / 1000) * s.s + s.p));
        cc.fillStyle = s.c;
        cc.beginPath();
        cc.arc(s.x, s.y, s.r, 0, 6.283);
        cc.fill();
      }
    };

    resize();
    let rafId = 0;
    let lastDraw = 0;
    const onResize = () => {
      resize();
      draw(0);
    };
    window.addEventListener("resize", onResize);

    if (reducedMotion) {
      draw(0);
    } else {
      const frame = (t: number) => {
        if (!document.hidden && t - lastDraw > 40) {
          lastDraw = t;
          draw(t);
        }
        rafId = requestAnimationFrame(frame);
      };
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [reducedMotion]);

  // Continuous clockwise orbit of 6 agents + You gate + curved SVG connectors
  useEffect(() => {
    if (reducedMotion) return;
    const DUR = 36000;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (t: number) => {
      if (!document.hidden) {
        const deg = (((t - t0) % DUR) / DUR) * 360;
        if (orbitGroupRef.current) {
          orbitGroupRef.current.setAttribute(
            "transform",
            `rotate(${deg.toFixed(3)} 50 50)`
          );
        }
        AGENTS.forEach((_, i) => {
          const btn = agentBtnRefs.current[i];
          if (btn) {
            const p = pos(i * 60 + deg);
            btn.style.left = `${p[0]}%`;
            btn.style.top = `${p[1]}%`;
          }
        });
        if (gateDivRef.current) {
          const gp = pos(150 + deg);
          gateDivRef.current.style.left = `${gp[0]}%`;
          gateDivRef.current.style.top = `${gp[1]}%`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  // Cross-panel curved data-flow connectors between cards
  const drawPanelFlows = useCallback(() => {
    const mg = mainGridRef.current;
    const fsvg = flowSvgRef.current;
    const fp = flowPathsRef.current;
    const cSig = sigCardRef.current;
    const cYou = youCardRef.current;
    const cOrch = orchCardRef.current;
    const cDeps = depsCardRef.current;
    const cFocus = focusCardRef.current;
    if (
      !mg ||
      !fsvg ||
      !fp ||
      !cSig ||
      !cYou ||
      !cOrch ||
      !cDeps ||
      !cFocus ||
      window.innerWidth <= 1100
    ) {
      return;
    }

    const mr = mg.getBoundingClientRect();
    fsvg.setAttribute("viewBox", `0 0 ${mr.width} ${mr.height}`);

    const pt = (el: HTMLElement, side: "l" | "r", yFrac: number): [number, number] => {
      const r = el.getBoundingClientRect();
      return [
        side === "r" ? r.right - mr.left : r.left - mr.left,
        r.top - mr.top + r.height * yFrac,
      ];
    };

    const pairs = [
      { a: pt(cSig, "r", 0.48), b: pt(cOrch, "l", 0.32), c: "#60a5fa" },
      { a: pt(cYou, "r", 0.48), b: pt(cOrch, "l", 0.68), c: "#ff8a4c" },
      { a: pt(cOrch, "r", 0.38), b: pt(cDeps, "l", 0.3), c: "#ff6b9d" },
      { a: pt(cOrch, "r", 0.62), b: pt(cDeps, "l", 0.7), c: "#a78bfa" },
      { a: pt(cDeps, "r", 0.5), b: pt(cFocus, "l", 0.44), c: "#fbbf24" },
    ];

    const NS = "http://www.w3.org/2000/svg";
    fp.innerHTML = "";
    for (const pr of pairs) {
      const x1 = pr.a[0];
      const y1 = pr.a[1];
      const x2 = pr.b[0];
      const y2 = pr.b[1];
      const dx = (x2 - x1) * 0.58;
      const d = `M${x1} ${y1} C${x1 + dx} ${y1},${x2 - dx} ${y2},${x2} ${y2}`;

      const glow = document.createElementNS(NS, "path");
      glow.setAttribute("d", d);
      glow.setAttribute("class", "flw-glow");
      glow.setAttribute("style", `--fc:${pr.c}`);
      fp.appendChild(glow);

      const line = document.createElementNS(NS, "path");
      line.setAttribute("d", d);
      line.setAttribute("class", "flw-line");
      line.setAttribute("style", `--fc:${pr.c}`);
      fp.appendChild(line);

      const dot1 = document.createElementNS(NS, "circle");
      dot1.setAttribute("cx", String(x1));
      dot1.setAttribute("cy", String(y1));
      dot1.setAttribute("r", "3.2");
      dot1.setAttribute("fill", pr.c);
      dot1.setAttribute("opacity", "0.9");
      fp.appendChild(dot1);

      const dot2 = document.createElementNS(NS, "circle");
      dot2.setAttribute("cx", String(x2));
      dot2.setAttribute("cy", String(y2));
      dot2.setAttribute("r", "3.2");
      dot2.setAttribute("fill", pr.c);
      dot2.setAttribute("opacity", "0.9");
      fp.appendChild(dot2);
    }
  }, []);

  useEffect(() => {
    const tId = setTimeout(drawPanelFlows, 60);
    window.addEventListener("resize", drawPanelFlows);
    window.addEventListener("load", drawPanelFlows);
    return () => {
      clearTimeout(tId);
      window.removeEventListener("resize", drawPanelFlows);
      window.removeEventListener("load", drawPanelFlows);
    };
  }, [drawPanelFlows, showApproval, youItems]);

  // Signal pulse animation along active agent's curved connector
  const activeWorkingIdx = agentStates.indexOf("Working");
  useEffect(() => {
    const sigGroup = sigGroupRef.current;
    if (!sigGroup) return;
    sigGroup.innerHTML = "";
    if (reducedMotion || activeWorkingIdx < 0 || !isRunning) return;

    const P = corePathRefs.current[activeWorkingIdx];
    if (!P) return;

    const NS = "http://www.w3.org/2000/svg";
    const L = P.getTotalLength();
    const dots = [0, 1, 2].map(() => {
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("r", "1");
      c.setAttribute("fill", AGENTS[activeWorkingIdx].color);
      c.setAttribute("filter", "url(#bl)");
      c.setAttribute("opacity", "0");
      sigGroup.appendChild(c);
      return c;
    });

    const dur = 1200;
    let t0: number | null = null;
    let rafId = 0;

    const tick = (t: number) => {
      if (t0 === null) t0 = t;
      dots.forEach((d, k) => {
        let u = (t - t0! - k * 360) % dur;
        if (u < 0) u += dur;
        const q = u / dur;
        const pt = P.getPointAtLength(L * q);
        d.setAttribute("cx", String(pt.x));
        d.setAttribute("cy", String(pt.y));
        d.setAttribute("opacity", q < 0.1 || q > 0.95 ? "0.2" : "1");
      });
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      sigGroup.innerHTML = "";
    };
  }, [activeWorkingIdx, isRunning, reducedMotion]);

  const askApproval = (): Promise<boolean> => {
    return new Promise((resolve) => {
      gateResolveRef.current = resolve;
      setGateState("wait");
      setShowApproval(true);
    });
  };

  const handleApproval = (approved: boolean) => {
    setShowApproval(false);
    setGateState(approved ? "ok" : "idle");
    if (gateResolveRef.current) {
      gateResolveRef.current(approved);
      gateResolveRef.current = null;
    }
  };

  const handleLaunch = async () => {
    if (runFlagRef.current) return;
    runFlagRef.current = true;
    setIsRunning(true);
    setHasLaunched(true);
    setGateState("idle");
    setShowApproval(false);
    setFeeds(AGENTS.map(() => []));
    setAgentStates(AGENTS.map(() => "Waiting"));
    setAgentProgress(AGENTS.map(() => 0));

    for (let i = 0; i < AGENTS.length; i++) {
      if (i === 3) {
        setSelectedIdx(2);
        const ok = await askApproval();
        if (!ok) {
          setFeeds((prev) =>
            prev.map((list, idx) =>
              idx === 2 ? [...list, { time: nowTime(), text: "Rejected by you" }] : list
            )
          );
          setSelectedIdx(2);
          break;
        }
      }

      setAgentStates((prev) => prev.map((s, idx) => (idx === i ? "Working" : s)));
      setSelectedIdx(i);

      const agentSteps = AGENTS[i].steps;
      const stepSlice = 100 / agentSteps.length;
      for (let k = 0; k < agentSteps.length; k++) {
        const entry: FeedEntry = { time: nowTime(), text: agentSteps[k] };
        setFeeds((prev) =>
          prev.map((list, idx) => (idx === i ? [...list, entry] : list))
        );
        const perTickMs = 1200 / agentSteps.length / 20;
        for (let tick = 1; tick <= 20; tick++) {
          const pctVal = Math.round(k * stepSlice + (tick / 20) * stepSlice);
          setAgentProgress((prev) =>
            prev.map((p, idx) => (idx === i ? pctVal : p))
          );
          await sleep(perTickMs);
        }
      }

      setAgentProgress((prev) => prev.map((p, idx) => (idx === i ? 100 : p)));
      setAgentStates((prev) => prev.map((s, idx) => (idx === i ? "Done" : s)));
    }

    runFlagRef.current = false;
    setIsRunning(false);
  };

  const handleSaveYou = (
    idx: number,
    data: YouConfigItem["data"],
    summary: string
  ) => {
    setYouItems((prev) => {
      const next = prev.map((item, k) =>
        k === idx ? ({ ...item, done: true, summary, data } as YouConfigItem) : item
      );
      try {
        localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    setActiveYouIdx(null);
    setAnchorEl(null);
    setTimeout(() => {
      setPoppingIdx(idx);
      setTimeout(() => setPoppingIdx(null), 600);
    }, 140);
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // ignore
    }
    setAdminSession(null);
  };

  const doneCount = agentStates.filter((s) => s === "Done").length;
  const pctValue = Math.round((doneCount / AGENTS.length) * 100);
  const totalActions = feeds.reduce((sum, list) => sum + list.length, 0);
  const configuredCount = youItems.filter((item) => item.done).length;

  const brandConfig = youItems[0].key === "brand" ? youItems[0] : null;
  const mediaConfig = youItems[1].key === "media" ? youItems[1] : null;
  const scheduleConfig = youItems[2].key === "schedule" ? youItems[2] : null;
  const approvalConfig = youItems[3].key === "approval" ? youItems[3] : null;

  const focusTags =
    brandConfig && brandConfig.done && brandConfig.data.tones.length
      ? brandConfig.data.tones.slice(0, 3)
      : ["Warm", "Confident", "No hard sell"];

  const selectedAgent = AGENTS[selectedIdx];
  const dynamicPreview = (() => {
    if (selectedIdx === 0 && brandConfig?.done) {
      return {
        tag: "DNA",
        title: `${brandConfig.data.brand} · ${brandConfig.data.language}`,
        subtitle: brandConfig.data.usp || brandConfig.data.about || selectedAgent.preview.subtitle,
      };
    }
    if (selectedIdx === 1 && brandConfig?.done) {
      return {
        tag: "SCRIPT",
        title: `Groq script for ${brandConfig.data.brand}`,
        subtitle: brandConfig.data.audience || selectedAgent.preview.subtitle,
      };
    }
    if (selectedIdx === 2 && mediaConfig?.done) {
      const assetNote = mediaConfig.data.driveLink
        ? "Drive folder + FFmpeg render"
        : `${mediaConfig.data.files.length} assets + FFmpeg render`;
      return {
        tag: "REEL",
        title: scheduleConfig?.data.format || "9:16 video storyboard",
        subtitle: `${assetNote}${approvalConfig ? ` · ${approvalConfig.data.voiceover}` : ""}`,
      };
    }
    if (selectedIdx === 3 && scheduleConfig?.done) {
      return {
        tag: "IST",
        title: `${scheduleConfig.data.time} IST · ${scheduleConfig.data.freq}`,
        subtitle: `${scheduleConfig.data.channels.join(", ")} (${scheduleConfig.data.privacy})`,
      };
    }
    if (selectedIdx === 4 && scheduleConfig?.done) {
      return {
        tag: "LIVE",
        title: `${scheduleConfig.data.channels.join(" · ")} ready`,
        subtitle: approvalConfig?.data.videoGate || selectedAgent.preview.subtitle,
      };
    }
    if (selectedIdx === 5 && approvalConfig?.done) {
      return {
        tag: "REPLY",
        title: approvalConfig.data.replyGate,
        subtitle: approvalConfig.data.guard || selectedAgent.preview.subtitle,
      };
    }
    return selectedAgent.preview;
  })();
  const channelCount = scheduleConfig ? scheduleConfig.data.channels.length : 3;
  const anyWorking = isRunning && activeWorkingIdx >= 0;

  return (
    <div className={`orbit-shell${activeYouIdx !== null ? " pop-open" : ""}`}>
      <GradientDefs />
      <canvas ref={starCanvasRef} id="st" aria-hidden="true" />

      <header>
        <div>
          <h1>amAIze Orbit</h1>
          <p className="tag">AI-native social media agent team</p>
        </div>
        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", alignItems: "center" }}>
          <span className="pill">
            <i className="dot" />
            Live · 6 agents
          </span>
          <span className="pill">{clock}</span>
          {adminSession ? (
            <span className="pill auth-pill">
              {adminSession.company}
              <button
                type="button"
                className="auth-out"
                onClick={handleLogout}
              >
                Logout
              </button>
            </span>
          ) : (
            <Link href="/login" className="pill auth-pill">
              Admin Login
            </Link>
          )}
          <span className="pill demo">Demo</span>
        </div>
      </header>

      <main
        ref={mainGridRef}
        id="mainGrid"
        className={isRunning ? "running" : undefined}
      >
        <svg ref={flowSvgRef} id="flowSvg" aria-hidden="true">
          <defs>
            <linearGradient id="flg" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="35%" stopColor="#ff6b9d" />
              <stop offset="70%" stopColor="#ff8a4c" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
            <filter id="fbl" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="3" />
            </filter>
          </defs>
          <g ref={flowPathsRef} id="flowPaths" />
        </svg>

        <div className="col1">
          <section ref={sigCardRef} className="card sig-card" id="cSig">
            <p className="lab">
              <i
                className="ldot"
                style={{ "--dc": "#60a5fa" } as React.CSSProperties}
              />
              Signals
            </p>
            <ul>
              <li
                className="it sig-it"
                style={{ "--ic": "#ff3b30" } as React.CSSProperties}
              >
                <span>
                  <YouTubeBrandIcon />
                </span>
                <div>
                  YouTube<small>Views, comments</small>
                </div>
                <i className="sig-live" aria-hidden="true" />
              </li>
              <li
                className="it sig-it"
                style={{ "--ic": "#ff6b9d" } as React.CSSProperties}
              >
                <span>
                  <InstagramBrandIcon />
                </span>
                <div>
                  Instagram<small>Reach, DMs</small>
                </div>
                <i className="sig-live" aria-hidden="true" />
              </li>
              <li
                className="it sig-it"
                style={{ "--ic": "#0a66c2" } as React.CSSProperties}
              >
                <span>
                  <LinkedInBrandIcon />
                </span>
                <div>
                  LinkedIn<small>Posts, leads</small>
                </div>
                <i className="sig-live" aria-hidden="true" />
              </li>
              <li
                className="it sig-it"
                style={{ "--ic": "#38bdf8" } as React.CSSProperties}
              >
                <span>
                  <WebBrandIcon />
                </span>
                <div>
                  Web mentions<small>News, blogs</small>
                </div>
                <i className="sig-live" aria-hidden="true" />
              </li>
            </ul>
          </section>

          <section ref={youCardRef} className="card you" id="cYou">
            <p className="lab">
              <i
                className="ldot"
                style={{ "--dc": "#ff8a4c" } as React.CSSProperties}
              />
              You set once
              <span className="yh">{configuredCount}/4 set</span>
            </p>
            <ul id="youList">
              {youItems.map((item, idx) => (
                <li
                  key={item.key}
                  ref={(el) => {
                    youRowRefs.current[idx] = el;
                  }}
                  className={`it yit${item.done ? " ok" : ""}${
                    poppingIdx === idx ? " pop-tick" : ""
                  }`}
                  role="button"
                  tabIndex={0}
                  onClick={() => {
                    setAnchorEl(youRowRefs.current[idx]);
                    setActiveYouIdx(idx);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setAnchorEl(youRowRefs.current[idx]);
                      setActiveYouIdx(idx);
                    }
                  }}
                >
                  <span>
                    <YouItemIcon index={idx} />
                  </span>
                  <div className="ytxt">
                    <div>{item.title}</div>
                    <small>{item.summary}</small>
                  </div>
                  <span className="ytick" aria-hidden="true">
                    <span className="ychev">›</span>
                    <svg viewBox="0 0 20 20">
                      <path d="M5.2 10.3l3.1 3.1 6.5-6.6" />
                    </svg>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section
          ref={orchCardRef}
          className="card col2"
          id="cOrch"
          aria-label="Orchestrator"
        >
          <p className="lab">
            <i
              className="ldot"
              style={{ "--dc": "#a78bfa" } as React.CSSProperties}
            />
            Orchestrator
          </p>
          <div className={`stage${isRunning ? " fx" : ""}`} id="stage">
            <svg viewBox="0 0 100 100" id="fx" aria-hidden="true">
              <defs>
                <linearGradient id="rg1" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#ff6b9d" />
                  <stop offset=".35" stopColor="#ff8a4c" />
                  <stop offset=".68" stopColor="#fbbf24" />
                  <stop offset="1" stopColor="#a78bfa" />
                </linearGradient>
                <filter
                  id="bl"
                  filterUnits="userSpaceOnUse"
                  x="-20"
                  y="-20"
                  width="140"
                  height="140"
                >
                  <feGaussianBlur stdDeviation=".7" />
                </filter>
                <filter
                  id="bl2"
                  filterUnits="userSpaceOnUse"
                  x="-20"
                  y="-20"
                  width="140"
                  height="140"
                >
                  <feGaussianBlur stdDeviation="1.6" />
                </filter>
              </defs>
              <circle
                cx="50"
                cy="50"
                r="49.2"
                fill="none"
                stroke="url(#rg1)"
                strokeWidth="1.6"
                opacity=".38"
                filter="url(#bl2)"
              />
              <circle
                cx="50"
                cy="50"
                r="49.2"
                fill="none"
                stroke="url(#rg1)"
                strokeWidth=".45"
              />
              <circle
                cx="50"
                cy="50"
                r="46.6"
                fill="none"
                stroke="#c49dff"
                strokeWidth=".18"
                strokeDasharray=".6 1.2"
                opacity=".7"
              />
              <circle
                cx="50"
                cy="50"
                r="42.5"
                fill="none"
                stroke="#ff8eb8"
                strokeWidth=".2"
                opacity=".45"
              />
              <circle
                cx="50"
                cy="50"
                r="36"
                fill="none"
                stroke="url(#rg1)"
                strokeWidth=".45"
                opacity=".72"
              />
              <circle
                cx="50"
                cy="50"
                r="23"
                fill="none"
                stroke="#c49dff"
                strokeWidth=".25"
                opacity=".52"
              />
              <circle
                cx="50"
                cy="50"
                r="19"
                fill="none"
                stroke="#ff7aa8"
                strokeWidth=".35"
                opacity=".45"
                filter="url(#bl)"
              />
              <g id="dust">
                {dustDots.inner.map((dot, idx) => (
                  <circle
                    key={`di-${idx}`}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={dot.r}
                    fill={dot.fill}
                    opacity={dot.opacity}
                  />
                ))}
                {dustDots.outer.map((dot, idx) => (
                  <circle
                    key={`do-${idx}`}
                    cx={dot.cx}
                    cy={dot.cy}
                    r={dot.r}
                    fill={dot.fill}
                    opacity={dot.opacity}
                  />
                ))}
              </g>
              <g ref={orbitGroupRef} id="orbit">
                <g id="lines">
                  {AGENTS.map((ag, i) => {
                    const st = agentStates[i];
                    const dim =
                      anyWorking && st !== "Done" && st !== "Working";
                    const ngClass = `ng${st === "Working" ? " on" : ""}${
                      st === "Done" ? " done" : ""
                    }${dim ? " dim" : ""}`;
                    return (
                      <g
                        key={ag.id}
                        className={ngClass}
                        style={{ "--ac": ag.color } as React.CSSProperties}
                      >
                        <path d={agentGeometry[i].dd} className="ln-glow" />
                        <path
                          ref={(el) => {
                            corePathRefs.current[i] = el;
                          }}
                          d={agentGeometry[i].dd}
                          className="ln"
                        />
                        <path
                          d={agentGeometry[i].tickPath}
                          stroke={ag.color}
                          strokeWidth=".24"
                          fill="none"
                          opacity=".6"
                        />
                      </g>
                    );
                  })}
                </g>
                <g ref={sigGroupRef} id="sig" />
              </g>
            </svg>

            {AGENTS.map((ag, i) => {
              const st = agentStates[i];
              const cls = `ag${st === "Working" ? " work" : ""}${
                st === "Done" ? " done" : ""
              }${selectedIdx === i ? " sel" : ""}`;
              return (
                <button
                  key={ag.id}
                  type="button"
                  ref={(el) => {
                    agentBtnRefs.current[i] = el;
                  }}
                  className={cls}
                  aria-label={ag.name}
                  style={
                    {
                      "--ac": ag.color,
                      "--p": String(agentProgress[i]),
                      left: `${agentGeometry[i].center[0]}%`,
                      top: `${agentGeometry[i].center[1]}%`,
                    } as React.CSSProperties
                  }
                  onClick={() => setSelectedIdx(i)}
                >
                  <span className="in">
                    <span className="ag-ic">
                      <AgentIcon index={i} />
                    </span>
                    {ag.name}
                    <small>{st}</small>
                  </span>
                </button>
              );
            })}

            <div
              ref={gateDivRef}
              className={`gate${gateState === "wait" ? " wait" : ""}${
                gateState === "ok" ? " ok" : ""
              }`}
              style={{
                left: `${pos(150)[0]}%`,
                top: `${pos(150)[1]}%`,
              }}
            >
              You
            </div>

            <div className="core">
              <span>Orchestrator</span>
              <b>{pctValue}%</b>
              <div className="wv">
                {waveBars.map((bar, idx) => (
                  <i
                    key={idx}
                    style={{ height: bar.height, animationDelay: bar.delay }}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="steps" id="steps">
            {PIPELINE_STEPS.map((step, k) => (
              <span key={step} className={k <= doneCount ? "lit" : undefined}>
                {step}
              </span>
            ))}
          </div>
          <p className="lp">↻ Engage loops back to the orchestrator</p>
          <button
            type="button"
            className="go"
            disabled={isRunning}
            onClick={handleLaunch}
          >
            {hasLaunched && !isRunning ? "Run again" : "Launch"}
          </button>
        </section>

        <section
          ref={depsCardRef}
          className="card"
          id="cDeps"
          aria-label="Departments"
        >
          <p className="lab">
            <i
              className="ldot"
              style={{ "--dc": "#ff6b9d" } as React.CSSProperties}
            />
            Departments
          </p>
          <ul id="dps">
            {DEPARTMENTS.map((dept, k) => {
              const st = agentStates[dept.agentIndex];
              const p = agentProgress[dept.agentIndex];
              const color = AGENTS[dept.agentIndex].color;
              return (
                <li
                  key={dept.name}
                  className={`dp${st === "Working" ? " dp-on" : ""}`}
                  style={{ "--ac": color } as React.CSSProperties}
                >
                  <span className="ic">
                    <DepartmentIcon index={k} />
                  </span>
                  <div>
                    {dept.name}
                    <span className="tl">{dept.tools}</span>
                    <div className="bar" style={{ "--p": String(p) } as React.CSSProperties}>
                      <i />
                    </div>
                  </div>
                  <small>{st}</small>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          ref={focusCardRef}
          className="card"
          id="cFocus"
          aria-label="Agent in focus"
        >
          <p className="lab">
            <i
              className="ldot"
              style={{ "--dc": "#fbbf24" } as React.CSSProperties}
            />
            Agent in focus
          </p>
          <h2 id="fn" style={{ color: selectedAgent.color }}>
            {selectedAgent.name}
          </h2>
          <div className="tags">
            {focusTags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>

          <div
            className="studio-prev"
            style={{ "--pc": selectedAgent.color } as React.CSSProperties}
          >
            <div className="sp-thumb">
              <AgentIcon index={selectedIdx} size={14} />
              <span>{dynamicPreview.tag}</span>
            </div>
            <div className="sp-body">
              <b>{dynamicPreview.title}</b>
              <small>{dynamicPreview.subtitle}</small>
            </div>
          </div>

          <ul className="feed">
            {AGENTS.map((ag, k) => {
              const entries = feeds[k];
              const latest = entries.length ? entries[entries.length - 1] : null;
              return (
                <React.Fragment key={ag.id}>
                  <li
                    className={`gh${k === selectedIdx ? " cur" : ""}`}
                    onClick={() => setSelectedIdx(k)}
                  >
                    {k + 1} {ag.name}
                    <small>{entries.length ? "" : "Waiting"}</small>
                  </li>
                  {latest && (
                    <li>
                      <time>{latest.time}</time>
                      <span>{latest.text}</span>
                    </li>
                  )}
                </React.Fragment>
              );
            })}
          </ul>

          <p className="sub" style={{ marginTop: "6px" }}>
            Next:{" "}
            {AGENTS[selectedIdx + 1]
              ? AGENTS[selectedIdx + 1].name
              : "Orchestrator loop"}
          </p>
          <div className="stats">
            <div>
              <b>{totalActions}</b>Actions
            </div>
            <div>
              <b>{doneCount}</b>Agents done
            </div>
            <div>
              <b>{channelCount}</b>Channels
            </div>
          </div>
          <div className="cnt">
            <span>Done {doneCount}/6</span>
            <span>Live</span>
          </div>
          <div className={`apr${showApproval ? " show" : ""}`}>
            <button type="button" onClick={() => handleApproval(false)}>
              Reject
            </button>
            <button
              type="button"
              className="y"
              onClick={() => handleApproval(true)}
            >
              Approve
            </button>
          </div>
        </section>
      </main>

      <SetupPopupModal
        activeIndex={activeYouIdx}
        item={activeYouIdx !== null ? youItems[activeYouIdx] : null}
        anchorEl={anchorEl}
        reducedMotion={reducedMotion}
        onClose={() => {
          setActiveYouIdx(null);
          setAnchorEl(null);
        }}
        onSave={handleSaveYou}
      />
    </div>
  );
}
