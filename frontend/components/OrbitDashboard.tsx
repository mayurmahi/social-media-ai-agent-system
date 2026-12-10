"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  API_BASE_URL,
  AgentLogDto,
  CommentReplyDto,
  CompanyDto,
  PostDto,
  SocialAccountDto,
  UsageQuotaDto,
  approvePost,
  companyDtoToYouConfig,
  generatePost,
  getCompany,
  getPost,
  getSocialUsage,
  listCompanies,
  listEngageComments,
  listPosts,
  listSocialAccounts,
  retryPost,
  upsertCompanyFromYouConfig,
} from "@/lib/api";
import {
  AGENTS,
  AUTH_STORAGE_KEY,
  INITIAL_YOU_CONFIG,
  PIPELINE_STEPS,
  SETUP_STORAGE_KEY,
  YouConfigItem,
} from "./orbitData";
import {
  AgentIcon,
  GradientDefs,
  InstagramBrandIcon,
  LinkedInBrandIcon,
  WebBrandIcon,
  YouTubeBrandIcon,
} from "./OrbitIcons";

const ACTIVE_COMPANY_KEY = "amaize_active_company_id";

type AgentState = "Waiting" | "Working" | "Done" | "Failed";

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
  const router = useRouter();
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
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [activeCompanyId, setActiveCompanyId] = useState<string | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<SocialAccountDto[]>([]);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [activePost, setActivePost] = useState<PostDto | null>(null);
  const [postError, setPostError] = useState("");
  const [approvalBusy, setApprovalBusy] = useState(false);
  const [engageComments, setEngageComments] = useState<CommentReplyDto[]>([]);
  const [authChecked, setAuthChecked] = useState(false);
  const [adminSession, setAdminSession] = useState<{
    username: string;
    company: string;
  } | null>(null);

  const starCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const mainGridRef = useRef<HTMLElement | null>(null);
  const flowSvgRef = useRef<SVGSVGElement | null>(null);
  const flowPathsRef = useRef<SVGGElement | null>(null);
  const sigCardRef = useRef<HTMLElement | null>(null);
  const orchCardRef = useRef<HTMLElement | null>(null);
  const focusCardRef = useRef<HTMLElement | null>(null);

  const orbitGroupRef = useRef<SVGGElement | null>(null);
  const sigGroupRef = useRef<SVGGElement | null>(null);
  const corePathRefs = useRef<(SVGPathElement | null)[]>([]);
  const agentBtnRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const gateDivRef = useRef<HTMLDivElement | null>(null);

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

  const applyPostSnapshot = useCallback((post: PostDto) => {
    const logs = post.logs || [];
    const latestFor = (name: string): AgentLogDto | undefined =>
      [...logs].reverse().find((l) => l.agent === name);

    const logTime = (l: AgentLogDto) =>
      new Date(l.createdAt).toLocaleTimeString("en-GB");

    const summarize = (l: AgentLogDto): string => {
      if (l.status === "failed") return l.error || `${l.agent} failed`;
      if (l.status === "started") return `Running ${l.agent}...`;
      const out = (l.output || {}) as Record<string, unknown>;
      if (l.agent === "BrandIntake") {
        const assetSummary = out.assetSummary as
          | { imageUrls?: unknown[] }
          | undefined;
        return `Brief loaded (${assetSummary?.imageUrls?.length ?? 0} imgs)`;
      }
      if (l.agent === "Strategist") {
        return `Topic: ${String(out.topic || post.topic || "Picked").slice(0, 48)}`;
      }
      if (l.agent === "Copywriter") {
        return `Groq ready: ${String(out.title || "Script + captions").slice(0, 44)}`;
      }
      if (l.agent === "VideoProducer") {
        const scenes = Array.isArray(out.scenes) ? out.scenes : [];
        return out.mode === "ffmpeg_rendered"
          ? `MP4 rendered (${String(out.durationSec || 15)}s)`
          : `Storyboard ready (${scenes.length || 3} scenes · text mode)`;
      }
      if (l.agent === "QA") {
        const checks = Array.isArray(out.checks)
          ? (out.checks as Array<{ ok?: boolean }>)
          : [];
        const okCount = checks.filter((c) => Boolean(c.ok)).length;
        return `QA ${okCount}/${checks.length} ok · ${String(out.recommendedSlotIst || "18:00 IST")}`;
      }
      if (l.agent === "Publisher") {
        return String(out.message || "Ready for Zernio (Step 6)");
      }
      return `${l.agent} completed`;
    };

    const brandLog = latestFor("BrandIntake");
    const stratLog = latestFor("Strategist");
    const copyLog = latestFor("Copywriter");
    const videoLog = latestFor("VideoProducer");
    const qaLog = latestFor("QA");
    const pubLog = latestFor("Publisher");

    const mapOne = (l?: AgentLogDto): AgentState => {
      if (!l) return "Waiting";
      if (l.status === "failed") return "Failed";
      if (l.status === "started") return "Working";
      if (l.status === "completed") return "Done";
      return "Waiting";
    };

    const contentState: AgentState =
      copyLog?.status === "failed" || stratLog?.status === "failed"
        ? "Failed"
        : copyLog?.status === "completed"
          ? "Done"
          : stratLog?.status === "started" ||
              copyLog?.status === "started" ||
              (brandLog?.status === "completed" && post.status === "planned")
            ? "Working"
            : "Waiting";

    const nextStates: AgentState[] = [
      mapOne(brandLog),
      contentState,
      mapOne(videoLog),
      mapOne(qaLog),
      pubLog ? mapOne(pubLog) : post.status === "publishing" ? "Working" : "Waiting",
      "Waiting",
    ];

    const nextProg: number[] = nextStates.map((st) =>
      st === "Done" ? 100 : st === "Working" ? 55 : 0
    );

    const logGroups: (AgentLogDto | undefined)[][] = [
      [brandLog],
      [stratLog, copyLog],
      [videoLog],
      [qaLog],
      [pubLog],
      [],
    ];

    const nextFeeds: FeedEntry[][] = logGroups.map((group) =>
      group
        .filter((l): l is AgentLogDto => Boolean(l))
        .map((l) => ({
          time: logTime(l),
          text: summarize(l),
        }))
    );

    setAgentStates(nextStates);
    setAgentProgress(nextProg);
    setFeeds(nextFeeds);
    setHasLaunched(true);

    const activeIdx = nextStates.indexOf("Working");
    if (activeIdx >= 0) {
      setSelectedIdx(activeIdx);
    } else if (post.status === "pending_approval") {
      setSelectedIdx(1);
    }

    const inFlight = ["planned", "written", "rendering", "publishing"].includes(
      post.status
    );
    setIsRunning(inFlight);
    setPostError(post.status === "failed" ? post.error || "Agent pipeline failed" : "");
    setGateState(
      post.status === "pending_approval"
        ? "wait"
        : post.status === "approved" || post.status === "published"
          ? "ok"
          : "idle"
    );
    setShowApproval(post.status === "pending_approval");
  }, []);

  // Sync reduced motion, live clock, saved local state, and backend companies
  useEffect(() => {
    let cancelled = false;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initTimer = setTimeout(() => {
      setReducedMotion(mq.matches);
      setClock(nowTime());
      let hasAccess = false;
      try {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("companyId")) {
          sessionStorage.setItem("amaize_auth_bypass", "1");
          hasAccess = true;
        }
        const bypassed = sessionStorage.getItem("amaize_auth_bypass") === "1";
        if (bypassed) hasAccess = true;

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
            hasAccess = true;
            setAdminSession({
              username: String(auth.username),
              company: String(auth.company || "Workspace"),
            });
          }
        }
      } catch {
        // ignore storage errors
      }
      if (!hasAccess) {
        router.replace("/login");
        return;
      }
      setAuthChecked(true);
    }, 0);

    listCompanies()
      .then(async (list) => {
        if (cancelled) return;
        setDbConnected(true);
        setCompanies(list);
        getSocialUsage()
          .then((u) => {
            if (!cancelled) setUsageQuota(u);
          })
          .catch(() => undefined);

        let urlCompanyId: string | null = null;
        let connectedPlatform: string | null = null;
        let connectErrorParam: string | null = null;
        try {
          const sp = new URLSearchParams(window.location.search);
          urlCompanyId = sp.get("companyId");
          connectedPlatform = sp.get("connected");
          connectErrorParam = sp.get("connect_error");
          if (connectedPlatform || urlCompanyId || connectErrorParam) {
            window.history.replaceState({}, "", window.location.pathname);
          }
        } catch {
          // ignore
        }
        if (connectErrorParam && !cancelled) {
          setPostError(connectErrorParam);
        }

        if (list.length === 0) {
          router.replace("/setup");
          return;
        }
        if (list.length > 0) {
          let storedId: string | null = null;
          try {
            storedId = localStorage.getItem(ACTIVE_COMPANY_KEY);
          } catch {
            // ignore
          }
          const preferredId = urlCompanyId || storedId;
          const active =
            list.find((c) => c.id === preferredId) ?? list[0];
          setActiveCompanyId(active.id);
          setSavedAccounts(active.socialAccounts || []);
          const mapped = companyDtoToYouConfig(active);
          setYouItems(mapped);
          try {
            localStorage.setItem(ACTIVE_COMPANY_KEY, active.id);
            localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(mapped));
          } catch {
            // ignore
          }
          if (connectedPlatform) {
            listSocialAccounts(active.id)
              .then((accs) => {
                if (!cancelled) setSavedAccounts(accs);
              })
              .catch(() => undefined);
          }
          try {
            const [posts, comments] = await Promise.all([
              listPosts(active.id),
              listEngageComments(active.id).catch(() => []),
            ]);
            if (!cancelled) {
              setEngageComments(comments);
              if (posts.length > 0) {
                setActivePost(posts[0]);
                applyPostSnapshot(posts[0]);
              }
            }
          } catch {
            // ignore initial post load error
          }
        }
      })
      .catch(() => {
        if (!cancelled) setDbConnected(false);
      });

    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);
    const clkId = setInterval(() => setClock(nowTime()), 1000);
    return () => {
      cancelled = true;
      clearTimeout(initTimer);
      clearInterval(clkId);
      mq.removeEventListener("change", onMqChange);
    };
  }, [applyPostSnapshot, router]);

  // Warm Sunset Pop ambient sparkles canvas
  useEffect(() => {
    if (!authChecked) return;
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
  }, [reducedMotion, authChecked]);

  // Continuous clockwise orbit of 6 agents + You gate + curved SVG connectors
  useEffect(() => {
    if (reducedMotion || !authChecked) return;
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
  }, [reducedMotion, authChecked]);

  // Cross-panel curved data-flow connectors between the 3 cards
  const drawPanelFlows = useCallback(() => {
    const mg = mainGridRef.current;
    const fsvg = flowSvgRef.current;
    const fp = flowPathsRef.current;
    const cSig = sigCardRef.current;
    const cOrch = orchCardRef.current;
    const cFocus = focusCardRef.current;
    if (
      !mg ||
      !fsvg ||
      !fp ||
      !cSig ||
      !cOrch ||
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
      { a: pt(cSig, "r", 0.34), b: pt(cOrch, "l", 0.36), c: "#60a5fa" },
      { a: pt(cSig, "r", 0.72), b: pt(cOrch, "l", 0.66), c: "#ff8a4c" },
      { a: pt(cOrch, "r", 0.36), b: pt(cFocus, "l", 0.34), c: "#ff6b9d" },
      { a: pt(cOrch, "r", 0.66), b: pt(cFocus, "l", 0.68), c: "#fbbf24" },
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
    if (!authChecked) return;
    const tId = setTimeout(drawPanelFlows, 60);
    window.addEventListener("resize", drawPanelFlows);
    window.addEventListener("load", drawPanelFlows);
    return () => {
      clearTimeout(tId);
      window.removeEventListener("resize", drawPanelFlows);
      window.removeEventListener("load", drawPanelFlows);
    };
  }, [drawPanelFlows, showApproval, youItems, authChecked]);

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

  const handleApproval = async (approved: boolean) => {
    if (dbConnected && activePost) {
      if (!approved) {
        router.push(`/posts/${encodeURIComponent(activePost.id)}`);
        return;
      }
      setApprovalBusy(true);
      setPostError("");
      try {
        const updated = await approvePost(activePost.id, {
          note: "Approved from Orbit (Post Now)",
          publishMode: "now",
        });
        setActivePost(updated);
        applyPostSnapshot(updated);
      } catch (err) {
        setPostError(
          err instanceof Error ? err.message : "Could not approve post"
        );
      } finally {
        setApprovalBusy(false);
      }
      return;
    }

    setShowApproval(false);
    setGateState(approved ? "ok" : "idle");
    if (gateResolveRef.current) {
      gateResolveRef.current(approved);
      gateResolveRef.current = null;
    }
  };

  // Live DB polling while backend pipeline is actively running on activePost
  useEffect(() => {
    if (!dbConnected || !activePost) return;
    const inFlight = ["planned", "written", "rendering", "publishing"].includes(
      activePost.status
    );
    if (!inFlight) return;

    const timer = setInterval(async () => {
      try {
        const fresh = await getPost(activePost.id);
        setActivePost(fresh);
        applyPostSnapshot(fresh);
        if (fresh.status === "published") {
          setSelectedIdx(4);
          getSocialUsage()
            .then(setUsageQuota)
            .catch(() => undefined);
        }
      } catch {
        // ignore transient poll error
      }
    }, 900);

    return () => clearInterval(timer);
  }, [dbConnected, activePost, applyPostSnapshot]);

  const handleLaunch = async () => {
    if (dbConnected) {
      if (isRunning) return;
      setPostError("");
      setIsRunning(true);
      setHasLaunched(true);
      setGateState("idle");
      setShowApproval(false);
      setFeeds(AGENTS.map(() => []));
      setAgentStates(AGENTS.map(() => "Waiting"));
      setAgentProgress(AGENTS.map(() => 0));
      try {
        let targetCompanyId = activeCompanyId;
        if (!targetCompanyId) {
          const createdCompany = await upsertCompanyFromYouConfig(null, youItems);
          targetCompanyId = createdCompany.id;
          setActiveCompanyId(createdCompany.id);
          setCompanies((prev) => [createdCompany, ...prev]);
        }
        const createdPost = await generatePost(targetCompanyId);
        setActivePost(createdPost);
        applyPostSnapshot(createdPost);
      } catch (err) {
        setIsRunning(false);
        setPostError(
          err instanceof Error ? err.message : "Failed to start pipeline"
        );
      }
      return;
    }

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

  const syncCompanyState = useCallback((fresh: CompanyDto) => {
    setActiveCompanyId(fresh.id);
    setSavedAccounts(fresh.socialAccounts || []);
    setCompanies((prev) => {
      const exists = prev.some((c) => c.id === fresh.id);
      return exists ? prev.map((c) => (c.id === fresh.id ? fresh : c)) : [fresh, ...prev];
    });
    const mapped = companyDtoToYouConfig(fresh);
    setYouItems(mapped);
    try {
      localStorage.setItem(ACTIVE_COMPANY_KEY, fresh.id);
      localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(mapped));
    } catch {
      // ignore storage errors
    }
  }, []);

  const handleSelectCompany = async (id: string) => {
    if (!id) return;
    setPostError("");
    try {
      const fresh = await getCompany(id);
      syncCompanyState(fresh);
      setDbConnected(true);
      const [posts, comments] = await Promise.all([
        listPosts(fresh.id),
        listEngageComments(fresh.id).catch(() => []),
      ]);
      setEngageComments(comments);
      if (posts.length > 0) {
        setActivePost(posts[0]);
        applyPostSnapshot(posts[0]);
      } else {
        setActivePost(null);
        setHasLaunched(false);
        setAgentStates(AGENTS.map(() => "Waiting"));
        setAgentProgress(AGENTS.map(() => 0));
        setFeeds(AGENTS.map(() => []));
        setGateState("idle");
        setShowApproval(false);
      }
    } catch (err) {
      setPostError(err instanceof Error ? err.message : "Could not load company");
    }
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem("amaize_auth_bypass");
    } catch {
      // ignore
    }
    setAdminSession(null);
    router.push("/login");
  };

  const pendingEngageCount = engageComments.filter(
    (c) => c.status === "pending_approval"
  ).length;
  const repliedEngageCount = engageComments.filter(
    (c) => c.status === "replied"
  ).length;
  const engageAgentState: AgentState =
    pendingEngageCount > 0
      ? "Working"
      : repliedEngageCount > 0
        ? "Done"
        : "Waiting";

  const effectiveStates: AgentState[] = dbConnected
    ? agentStates.map((s, idx) => (idx === 5 ? engageAgentState : s))
    : agentStates;
  const effectiveProgress: number[] = dbConnected
    ? agentProgress.map((p, idx) =>
        idx === 5
          ? pendingEngageCount > 0
            ? 55
            : repliedEngageCount > 0
              ? 100
              : 0
          : p
      )
    : agentProgress;
  const effectiveFeeds: FeedEntry[][] = dbConnected
    ? feeds.map((list, idx) => {
        if (idx !== 5 || engageComments.length === 0) return list;
        const latest = engageComments[0];
        return [
          {
            time: new Date(latest.createdAt).toLocaleTimeString("en-GB"),
            text:
              pendingEngageCount > 0
                ? `${pendingEngageCount} comment draft ready (${latest.authorName})`
                : `${repliedEngageCount} comment replied ✓`,
          },
        ];
      })
    : feeds;

  const doneCount = effectiveStates.filter((s) => s === "Done").length;
  const pctValue = Math.round((doneCount / AGENTS.length) * 100);
  const totalActions = effectiveFeeds.reduce((sum, list) => sum + list.length, 0);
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
  const scriptJson = (activePost?.script || {}) as Record<string, any>;
  const liveCopy = scriptJson.copy as
    | {
        title?: string;
        hook?: string;
        slides?: unknown[];
        hashtags?: string[];
      }
    | undefined;
  const liveVideo = scriptJson.video as
    | {
        mode?: string;
        durationSec?: number;
        note?: string;
        scenes?: unknown[];
      }
    | undefined;
  const liveQa = scriptJson.qa as
    | {
        passed?: boolean;
        recommendedSlotIst?: string;
        checks?: Array<{ ok: boolean }>;
      }
    | undefined;

  const dynamicPreview = (() => {
    if (activePost && selectedIdx === 1 && liveCopy?.title) {
      return {
        tag: "GROQ",
        title: liveCopy.title,
        subtitle:
          liveCopy.hook ||
          `${liveCopy.slides?.length || 0} slides · ${liveCopy.hashtags?.slice(0, 4).join(" ") || ""}`,
      };
    }
    if (activePost && selectedIdx === 2 && liveVideo?.note) {
      return {
        tag: liveVideo.mode === "ffmpeg_rendered" ? "MP4" : "TEXT",
        title: `1080x1920 · ${liveVideo.scenes?.length || 3} scenes`,
        subtitle: liveVideo.note,
      };
    }
    if (activePost && selectedIdx === 3 && liveQa) {
      const okCount = liveQa.checks?.filter((c) => c.ok).length || 0;
      const totCount = liveQa.checks?.length || 0;
      return {
        tag: "QA",
        title: `${liveQa.recommendedSlotIst || "18:00 IST"} · ${okCount}/${totCount} ok`,
        subtitle:
          activePost.status === "pending_approval"
            ? "Waiting for human approval (Step 4)"
            : `Status: ${activePost.status}`,
      };
    }
    if (activePost && selectedIdx === 4) {
      const pubCount = activePost.publishedUrls
        ? Object.keys(activePost.publishedUrls).length
        : 0;
      return {
        tag: "ZERNIO",
        title:
          activePost.status === "published"
            ? `Published live (${pubCount} channel${pubCount === 1 ? "" : "s"})`
            : `Post ${activePost.status.replace("_", " ")}`,
        subtitle:
          activePost.status === "published" && pubCount > 0
            ? Object.entries(activePost.publishedUrls || {})
                .map(([p, u]) => `${p}: ${u}`)
                .join(" · ")
            : activePost.status === "pending_approval"
              ? "Click Review & Edit or Approve to publish via Zernio"
              : selectedAgent.preview.subtitle,
      };
    }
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
    if (dbConnected && selectedIdx === 5) {
      if (engageComments.length > 0) {
        const first = engageComments[0];
        return {
          tag: pendingEngageCount > 0 ? "OK?" : "REPLY",
          title: `${pendingEngageCount} pending · "${first.commentText.slice(0, 34)}"`,
          subtitle: `Draft: ${first.draftReply.slice(0, 62)} (Click to review & send)`,
        };
      }
      return {
        tag: "REPLY",
        title: "Sync YouTube comments",
        subtitle: "Click to fetch new comments & draft Groq replies",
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

  if (!authChecked) {
    return (
      <div className="login-wrap">
        <div className="studio-card" style={{ maxWidth: "360px", textAlign: "center" }}>
          <p className="studio-sec-title" style={{ marginBottom: "6px" }}>
            amAIze Orbit
          </p>
          <p className="fhint">Opening workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="orbit-shell">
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
          <span className={`pill ${dbConnected ? "live-db" : "demo"}`}>
            {dbConnected ? "DB Live" : "Demo"}
          </span>
          {usageQuota && (
            <span
              className={`pill ${
                usageQuota.blocked
                  ? "quota-block"
                  : usageQuota.nearLimit
                    ? "quota-warn"
                    : ""
              }`}
              title={`Zernio plan: ${usageQuota.planName} · ${usageQuota.remaining} posts remaining this month`}
            >
              {usageQuota.monthCount}/{usageQuota.limit} posts
            </span>
          )}
          {dbConnected && (
            <Link
              href={
                activeCompanyId
                  ? `/setup?companyId=${encodeURIComponent(activeCompanyId)}`
                  : "/setup"
              }
              className="pill auth-pill"
            >
              ⚙ Setup
            </Link>
          )}
          {dbConnected && activeCompanyId && (
            <Link
              href={`/engage?companyId=${encodeURIComponent(activeCompanyId)}`}
              className={`pill eng-pill${pendingEngageCount > 0 ? " pending" : ""}`}
              style={{ textDecoration: "none" }}
            >
              💬 Replies ({pendingEngageCount})
            </Link>
          )}
          {dbConnected && activeCompanyId && (
            <Link
              href={`/inbox?companyId=${encodeURIComponent(activeCompanyId)}`}
              className="pill eng-pill"
              style={{ textDecoration: "none" }}
            >
              ✅ Inbox
            </Link>
          )}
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

        <section ref={sigCardRef} className="card sig-card" id="cSig">
          <p className="lab">
            <i
              className="ldot"
              style={{ "--dc": "#60a5fa" } as React.CSSProperties}
            />
            Channels &amp; Brand
            <span className="yh">{configuredCount}/4 set</span>
          </p>

          {dbConnected && companies.length > 0 && (
            <div className="company-bar">
              <select
                className="company-sel"
                aria-label="Select company"
                value={activeCompanyId || ""}
                onChange={(e) => void handleSelectCompany(e.target.value)}
              >
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <Link
                href="/setup"
                className="company-new"
                style={{ textDecoration: "none", display: "inline-flex", alignItems: "center" }}
              >
                + Setup
              </Link>
            </div>
          )}

          <ul>
            {[
              {
                key: "youtube",
                name: "YouTube",
                sub: "Shorts, comments",
                color: "#ff3b30",
                icon: <YouTubeBrandIcon />,
              },
              {
                key: "instagram",
                name: "Instagram",
                sub: "Reels, DMs",
                color: "#ff6b9d",
                icon: <InstagramBrandIcon />,
              },
              {
                key: "linkedin",
                name: "LinkedIn",
                sub: "Posts, leads",
                color: "#0a66c2",
                icon: <LinkedInBrandIcon />,
              },
              {
                key: "web",
                name: "Web mentions",
                sub: "News, blogs",
                color: "#38bdf8",
                icon: <WebBrandIcon />,
              },
            ].map((ch) => {
              const acc = savedAccounts.find(
                (a) =>
                  a.platform.toLowerCase() === ch.key &&
                  a.status === "connected"
              );
              return (
                <li
                  key={ch.key}
                  className="it sig-it"
                  style={{ "--ic": ch.color } as React.CSSProperties}
                >
                  <span>{ch.icon}</span>
                  <div>
                    {ch.name}
                    <small>{acc?.accountName ? `@${acc.accountName}` : ch.sub}</small>
                  </div>
                  {acc ? (
                    <span className="sig-connected-tag">Live</span>
                  ) : (
                    <i className="sig-live" aria-hidden="true" />
                  )}
                </li>
              );
            })}
          </ul>

          <div className="sig-setup-box">
            <div className="sig-setup-meta">
              <b>{brandConfig?.data.brand || "Company Workspace"}</b>
              <span>
                {brandConfig?.data.language || "English"} ·{" "}
                {scheduleConfig?.data.time || "18:00"} IST ·{" "}
                {approvalConfig?.data.videoGate || "Ask my OK first"}
              </span>
            </div>
            <Link
              href={
                activeCompanyId
                  ? `/setup?companyId=${encodeURIComponent(activeCompanyId)}`
                  : "/setup"
              }
              className="sig-setup-btn"
            >
              ⚙ Manage Setup &amp; Assets ↗
            </Link>
          </div>
        </section>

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
                    const st = effectiveStates[i];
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
              const st = effectiveStates[i];
              const cls = `ag${st === "Working" ? " work" : ""}${
                st === "Done" ? " done" : ""
              }${st === "Failed" ? " fail" : ""}${selectedIdx === i ? " sel" : ""}`;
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
                      "--p": String(effectiveProgress[i]),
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
              role="button"
              tabIndex={0}
              title={
                dbConnected && activePost
                  ? "Click to review & approve post"
                  : "Human approval gate"
              }
              style={{
                left: `${pos(150)[0]}%`,
                top: `${pos(150)[1]}%`,
                cursor: dbConnected && activePost ? "pointer" : undefined,
              }}
              onClick={() => {
                if (dbConnected && activePost) {
                  router.push(`/posts/${encodeURIComponent(activePost.id)}`);
                }
              }}
              onKeyDown={(e) => {
                if (
                  (e.key === "Enter" || e.key === " ") &&
                  dbConnected &&
                  activePost
                ) {
                  e.preventDefault();
                  router.push(`/posts/${encodeURIComponent(activePost.id)}`);
                }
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
          <p className="lp">
            {postError
              ? postError
              : activePost
                ? `Post ${activePost.status.replace("_", " ")}${activePost.topic ? ` · ${activePost.topic}` : ""}`
                : "↻ Engage loops back to the orchestrator"}
          </p>
          <button
            type="button"
            className="go"
            disabled={isRunning}
            onClick={handleLaunch}
          >
            {isRunning
              ? "Generating..."
              : dbConnected
                ? hasLaunched
                  ? "Generate new post"
                  : "Generate post"
                : hasLaunched
                  ? "Run again"
                  : "Launch"}
          </button>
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
            className={`studio-prev${dbConnected && (activePost || selectedIdx === 5) ? " clickable" : ""}`}
            style={{ "--pc": selectedAgent.color } as React.CSSProperties}
            role={dbConnected && (activePost || selectedIdx === 5) ? "button" : undefined}
            tabIndex={dbConnected && (activePost || selectedIdx === 5) ? 0 : undefined}
            onClick={() => {
              if (!dbConnected) return;
              if (selectedIdx === 5 && activeCompanyId) {
                router.push(`/engage?companyId=${encodeURIComponent(activeCompanyId)}`);
              } else if (activePost) {
                router.push(`/posts/${encodeURIComponent(activePost.id)}`);
              }
            }}
            onKeyDown={(e) => {
              if ((e.key === "Enter" || e.key === " ") && dbConnected) {
                if (selectedIdx === 5 && activeCompanyId) {
                  e.preventDefault();
                  router.push(`/engage?companyId=${encodeURIComponent(activeCompanyId)}`);
                } else if (activePost) {
                  e.preventDefault();
                  router.push(`/posts/${encodeURIComponent(activePost.id)}`);
                }
              }
            }}
          >
            {dbConnected && selectedIdx !== 5 && activePost?.videoPath ? (
              <div className="sp-video-thumb">
                <video
                  src={`${API_BASE_URL}${activePost.videoPath}`}
                  muted
                  playsInline
                  preload="metadata"
                />
                <span>▶</span>
              </div>
            ) : (
              <div className="sp-thumb">
                <AgentIcon index={selectedIdx} size={14} />
                <span>{dynamicPreview.tag}</span>
              </div>
            )}
            <div className="sp-body">
              <b>{dynamicPreview.title}</b>
              <small>
                {dbConnected && selectedIdx !== 5 && activePost?.captions?.youtube
                  ? `Click to view video & captions · ${activePost.captions.youtube.slice(0, 60)}`
                  : dynamicPreview.subtitle}
              </small>
            </div>
          </div>

          <ul className="feed">
            {AGENTS.map((ag, k) => {
              const entries = effectiveFeeds[k];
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
          {activePost?.status === "published" &&
            activePost.publishedUrls &&
            Object.keys(activePost.publishedUrls).length > 0 && (
              <div className="pub-links" style={{ marginTop: "6px" }}>
                <div className="chips">
                  {Object.entries(activePost.publishedUrls).map(([plat, url]) => (
                    <a
                      key={plat}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="chip on"
                    >
                      ↗ {plat}
                    </a>
                  ))}
                </div>
              </div>
            )}

          <div
            className={`apr${
              showApproval ||
              (dbConnected && activePost) ||
              (dbConnected && selectedIdx === 5 && activeCompanyId)
                ? " show"
                : ""
            }`}
          >
            {dbConnected && selectedIdx === 5 && activeCompanyId ? (
              <Link
                href={`/engage?companyId=${encodeURIComponent(activeCompanyId)}`}
                className="y"
              >
                Open Replies Inbox ({pendingEngageCount}) ↗
              </Link>
            ) : dbConnected && activePost?.status === "failed" ? (
              <>
                <Link href={`/posts/${encodeURIComponent(activePost.id)}`}>
                  Open Post Studio ↗
                </Link>
                <button
                  type="button"
                  className="y"
                  disabled={approvalBusy}
                  onClick={async () => {
                    if (!activePost) return;
                    setApprovalBusy(true);
                    setPostError("");
                    try {
                      const retried = await retryPost(activePost.id);
                      setActivePost(retried);
                      applyPostSnapshot(retried);
                    } catch (err) {
                      setPostError(
                        err instanceof Error ? err.message : "Retry failed"
                      );
                    } finally {
                      setApprovalBusy(false);
                    }
                  }}
                >
                  {approvalBusy ? "Retrying..." : "Retry Publish ↻"}
                </button>
              </>
            ) : dbConnected && activePost ? (
              <>
                <Link href={`/posts/${encodeURIComponent(activePost.id)}`}>
                  Open Post Studio ↗
                </Link>
                {activePost.status === "pending_approval" && (
                  <button
                    type="button"
                    className="y"
                    disabled={approvalBusy}
                    onClick={() => void handleApproval(true)}
                  >
                    {approvalBusy ? "..." : "⚡ Post Now ✓"}
                  </button>
                )}
              </>
            ) : (
              <>
                <button
                  type="button"
                  disabled={approvalBusy}
                  onClick={() => void handleApproval(false)}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="y"
                  disabled={approvalBusy}
                  onClick={() => void handleApproval(true)}
                >
                  Approve
                </button>
              </>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
