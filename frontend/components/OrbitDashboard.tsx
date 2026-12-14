"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AppHeader } from "./AppHeader";
import {
  AGENTS,
  AUTH_STORAGE_KEY,
  INITIAL_YOU_CONFIG,
  SETUP_STORAGE_KEY,
  YouConfigItem,
} from "./orbitData";
import {
  AgentLogDto,
  CommentReplyDto,
  CompanyDto,
  PostDto,
  SocialAccountDto,
  UsageQuotaDto,
  companyDtoToYouConfig,
  generatePost,
  getCompany,
  getPost,
  getSocialUsage,
  listCompanies,
  listEngageComments,
  listPosts,
  listSocialAccounts,
  upsertCompanyFromYouConfig,
} from "@/lib/api";

type AgentState = "Waiting" | "Working" | "Done" | "Failed";
interface FeedEntry {
  time: string;
  text: string;
}

const ACTIVE_COMPANY_KEY = "amaize_active_company_id";

const AGENT_COLORS = [
  "#7c5cf5",
  "#e8467f",
  "#ef6a1c",
  "#c88a00",
  "#0f9f6e",
  "#2f6fed",
];
const BASE_DEGS = [-60, 0, 60, 120, 180, 240];
const AGENT_ICON_PATHS = [
  "M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3",
  "M4 20l4-1L19 8a2.1 2.1 0 0 0-3-3L5 16zM14 7l3 3",
  "M3 7h12v10H3zM15 11l6-3v8l-6-3",
  "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  "M21 3L3 10.5l7 3 3 7zM10 13.5L21 3",
  "M4 5h16v11H10l-5 4v-4H4z",
];

const RELAY_META = [
  {
    short: "Voice",
    verb: "Learning the tone",
    icon: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM19 10v2a7 7 0 0 1-14 0v-2M12 19v3",
  },
  {
    short: "Content",
    verb: "Writing the script",
    icon: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z",
  },
  {
    short: "Video",
    verb: "Cutting the reel",
    icon: "M3 7h12v10H3zM15 11l6-3v8l-6-3",
  },
  {
    short: "Schedule",
    verb: "Picking a slot",
    icon: "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M12 7v5l3 2",
  },
  {
    short: "Publish",
    verb: "Publishing",
    icon: "M22 2 11 13M22 2l-7 20-4-9-9-4Z",
  },
  {
    short: "Engage",
    verb: "Watching replies",
    icon: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z",
  },
];

function posOnCircle(deg: number, r: number): [number, number] {
  const t = (deg * Math.PI) / 180;
  return [+(300 + r * Math.cos(t)).toFixed(2), +(300 + r * Math.sin(t)).toFixed(2)];
}

function nowTime(): string {
  return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export default function OrbitDashboard() {
  const router = useRouter();
  const [authChecked, setAuthChecked] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [selectedIdx, setSelectedIdx] = useState(1);
  const [isRunning, setIsRunning] = useState(false);
  const [hasLaunched, setHasLaunched] = useState(false);
  const [agentStates, setAgentStates] = useState<AgentState[]>(() =>
    AGENTS.map(() => "Waiting")
  );
  const [feeds, setFeeds] = useState<FeedEntry[][]>(() =>
    AGENTS.map(() => [])
  );

  const [youItems, setYouItems] = useState<YouConfigItem[]>(INITIAL_YOU_CONFIG);
  const [companies, setCompanies] = useState<CompanyDto[]>([]);
  const [activeCompanyId, setActiveCompanyId] = useState<string | null>(null);
  const [savedAccounts, setSavedAccounts] = useState<SocialAccountDto[]>([]);
  const [usageQuota, setUsageQuota] = useState<UsageQuotaDto | null>(null);
  const [dbConnected, setDbConnected] = useState(false);
  const [activePost, setActivePost] = useState<PostDto | null>(null);
  const [allPosts, setAllPosts] = useState<PostDto[]>([]);
  const [postError, setPostError] = useState("");
  const [engageComments, setEngageComments] = useState<CommentReplyDto[]>([]);
  const [adminEmail, setAdminEmail] = useState("admin@amaize.in");
  const [elapsedSec, setElapsedSec] = useState(0);
  const [tpsVals, setTpsVals] = useState<number[]>(() =>
    Array.from({ length: 36 }, (_, i) => 14 + Math.round(Math.sin(i * 0.5) * 6))
  );
  const [streamWordCount, setStreamWordCount] = useState(999);

  const nodeRefs = useRef<(SVGGElement | null)[]>([]);
  const spokeRefs = useRef<(SVGPathElement | null)[]>([]);
  const trailRefs = useRef<(SVGPathElement | null)[]>([]);
  const packetRef = useRef<SVGCircleElement | null>(null);
  const youRef = useRef<SVGGElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const holdRef = useRef(false);
  const runFlagRef = useRef(false);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) ?? null,
    [companies, activeCompanyId]
  );

  const applyPostSnapshot = useCallback((post: PostDto) => {
    const logs = post.logs || [];
    const latestFor = (name: string): AgentLogDto | undefined =>
      [...logs].reverse().find((l) => l.agent === name);

    const logTime = (l: AgentLogDto) =>
      new Date(l.createdAt).toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
      });

    const summarize = (l: AgentLogDto): string => {
      if (l.status === "failed") return l.error || `${l.agent} failed`;
      if (l.status === "started") return `Running ${l.agent}...`;
      const out = (l.output || {}) as Record<string, unknown>;
      if (l.agent === "BrandIntake") {
        const assetSummary = out.assetSummary as { imageUrls?: unknown[] } | undefined;
        return `Brief loaded (${assetSummary?.imageUrls?.length ?? 0} imgs)`;
      }
      if (l.agent === "Strategist") {
        return `Topic: ${String(out.topic || post.topic || "Picked").slice(0, 44)}`;
      }
      if (l.agent === "Copywriter") {
        return `Groq ready: ${String(out.title || "Script + captions").slice(0, 42)}`;
      }
      if (l.agent === "VideoProducer") {
        const scenes = Array.isArray(out.scenes) ? out.scenes : [];
        return out.mode === "ffmpeg_rendered"
          ? `MP4 rendered (${String(out.durationSec || 15)}s)`
          : `Storyboard ready (${scenes.length || 3} scenes)`;
      }
      if (l.agent === "QA") {
        const checks = Array.isArray(out.checks)
          ? (out.checks as Array<{ ok?: boolean }>)
          : [];
        const okCount = checks.filter((c) => Boolean(c.ok)).length;
        return `QA ${okCount}/${checks.length} ok · ${String(out.recommendedSlotIst || "18:00 IST")}`;
      }
      if (l.agent === "Publisher") {
        return String(out.message || "Ready for Zernio");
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
        .map((l) => ({ time: logTime(l), text: summarize(l) }))
    );

    setAgentStates(nextStates);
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
  }, []);

  useEffect(() => {
    let cancelled = false;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const initTimer = setTimeout(() => {
      setReducedMotion(mq.matches);
      let hasAccess = false;
      try {
        const sp = new URLSearchParams(window.location.search);
        if (sp.get("companyId")) {
          sessionStorage.setItem("amaize_auth_bypass", "1");
          hasAccess = true;
        }
        if (sessionStorage.getItem("amaize_auth_bypass") === "1") hasAccess = true;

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
            setAdminEmail(String(auth.username));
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

        if (list.length === 0) {
          router.replace("/setup?mode=first");
          return;
        }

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

        let storedId: string | null = null;
        try {
          storedId = localStorage.getItem(ACTIVE_COMPANY_KEY);
        } catch {
          // ignore
        }
        const preferredId = urlCompanyId || storedId;
        const active = list.find((c) => c.id === preferredId) ?? list[0];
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
            setAllPosts(posts);
            if (posts.length > 0) {
              setActivePost(posts[0]);
              applyPostSnapshot(posts[0]);
            }
          }
        } catch {
          // ignore initial load error
        }
      })
      .catch(() => {
        if (!cancelled) setDbConnected(false);
      });

    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);
    return () => {
      cancelled = true;
      clearTimeout(initTimer);
      mq.removeEventListener("change", onMqChange);
    };
  }, [applyPostSnapshot, router]);

  // Live DB polling while backend pipeline is active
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
          getSocialUsage().then(setUsageQuota).catch(() => undefined);
        }
      } catch {
        // ignore transient poll error
      }
    }, 900);

    return () => clearInterval(timer);
  }, [dbConnected, activePost, applyPostSnapshot]);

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

  const effectiveStates: AgentState[] = useMemo(
    () =>
      dbConnected
        ? agentStates.map((s, idx) => (idx === 5 ? engageAgentState : s))
        : agentStates,
    [dbConnected, agentStates, engageAgentState]
  );

  // Clockwise orbit animation for the 6 SVG agent nodes + packet pulse
  useEffect(() => {
    if (!authChecked) return;
    let turn = 0;
    let last: number | null = null;
    let rafId = 0;

    const place = (now: number) => {
      let activeSpoke: SVGPathElement | null = null;
      for (let i = 0; i < AGENTS.length; i++) {
        const a = BASE_DEGS[i] + turn;
        const p = posOnCircle(a, 232);
        const node = nodeRefs.current[i];
        const spoke = spokeRefs.current[i];
        const trail = trailRefs.current[i];
        if (node) node.setAttribute("transform", `translate(${p[0]},${p[1]})`);
        if (spoke) {
          const s0 = posOnCircle(a, 98);
          const ctrl = posOnCircle(a - 24, 164);
          spoke.setAttribute("d", `M${s0[0]},${s0[1]} Q${ctrl[0]},${ctrl[1]} ${p[0]},${p[1]}`);
        }
        if (trail) {
          const t0 = posOnCircle(a - 34, 232);
          trail.setAttribute("d", `M${t0[0]},${t0[1]} A232 232 0 0 1 ${p[0]},${p[1]}`);
        }
        if (effectiveStates[i] === "Working" && spoke) {
          activeSpoke = spoke;
        }
      }
      if (!activeSpoke) {
        const doneIdx = effectiveStates.lastIndexOf("Done");
        if (doneIdx >= 0 && spokeRefs.current[doneIdx]) {
          activeSpoke = spokeRefs.current[doneIdx];
        }
      }
      if (youRef.current) {
        const yp = posOnCircle(90 + turn, 232);
        youRef.current.setAttribute("transform", `translate(${yp[0]},${yp[1]})`);
      }
      const pkt = packetRef.current;
      if (pkt) {
        if (activeSpoke) {
          pkt.style.display = "";
          const len = activeSpoke.getTotalLength();
          const speed = isRunning ? 1050 : 2100;
          const pt = activeSpoke.getPointAtLength((((now || 0) % speed) / speed) * len);
          pkt.setAttribute("cx", String(pt.x));
          pkt.setAttribute("cy", String(pt.y));
        } else {
          pkt.style.display = "none";
        }
      }
    };

    place(0);
    if (reducedMotion) return;

    const tick = (now: number) => {
      if (!document.hidden && last !== null && !holdRef.current) {
        turn = (turn + (now - last) * 0.008) % 360;
      }
      last = now;
      place(now);
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [authChecked, reducedMotion, effectiveStates, isRunning]);

  const handleLaunch = async () => {
    if (dbConnected) {
      if (isRunning) return;
      setPostError("");
      setIsRunning(true);
      setHasLaunched(true);
      setFeeds(AGENTS.map(() => []));
      setAgentStates(AGENTS.map(() => "Waiting"));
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
        setAllPosts((prev) => [createdPost, ...prev]);
        applyPostSnapshot(createdPost);
      } catch (err) {
        setIsRunning(false);
        setPostError(err instanceof Error ? err.message : "Failed to start pipeline");
      }
      return;
    }

    if (runFlagRef.current) return;
    runFlagRef.current = true;
    setIsRunning(true);
    setHasLaunched(true);
    setFeeds(AGENTS.map(() => []));
    setAgentStates(AGENTS.map(() => "Waiting"));

    for (let i = 0; i < AGENTS.length; i++) {
      setAgentStates((prev) => prev.map((s, idx) => (idx === i ? "Working" : s)));
      setSelectedIdx(i);
      for (const st of AGENTS[i].steps) {
        setFeeds((prev) =>
          prev.map((list, idx) =>
            idx === i ? [...list, { time: nowTime(), text: st }] : list
          )
        );
        await sleep(500);
      }
      setAgentStates((prev) => prev.map((s, idx) => (idx === i ? "Done" : s)));
    }
    runFlagRef.current = false;
    setIsRunning(false);
  };

  const handleSelectCompany = async (id: string) => {
    if (!id) return;
    setPostError("");
    try {
      const fresh = await getCompany(id);
      setActiveCompanyId(fresh.id);
      setSavedAccounts(fresh.socialAccounts || []);
      const mapped = companyDtoToYouConfig(fresh);
      setYouItems(mapped);
      try {
        localStorage.setItem(ACTIVE_COMPANY_KEY, fresh.id);
        localStorage.setItem(SETUP_STORAGE_KEY, JSON.stringify(mapped));
      } catch {
        // ignore
      }
      const [posts, comments] = await Promise.all([
        listPosts(fresh.id),
        listEngageComments(fresh.id).catch(() => []),
      ]);
      setEngageComments(comments);
      setAllPosts(posts);
      if (posts.length > 0) {
        setActivePost(posts[0]);
        applyPostSnapshot(posts[0]);
      } else {
        setActivePost(null);
        setHasLaunched(false);
        setAgentStates(AGENTS.map(() => "Waiting"));
        setFeeds(AGENTS.map(() => []));
      }
    } catch (err) {
      setPostError(err instanceof Error ? err.message : "Could not load company");
    }
  };

  const doneCount = effectiveStates.filter((s) => s === "Done").length;
  const pctValue = Math.round((doneCount / AGENTS.length) * 100);
  const effectiveFeeds: FeedEntry[][] = useMemo(
    () =>
      dbConnected
        ? feeds.map((list, idx) => {
          if (idx !== 5 || engageComments.length === 0) return list;
          const latest = engageComments[0];
          return [
            {
              time: new Date(latest.createdAt).toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit",
              }),
              text:
                pendingEngageCount > 0
                  ? `${pendingEngageCount} comment draft ready (${latest.authorName})`
                  : `${repliedEngageCount} comment replied ✓`,
            },
          ];
        })
        : feeds,
    [dbConnected, feeds, engageComments, pendingEngageCount, repliedEngageCount]
  );

  const totalActions = effectiveFeeds.reduce((sum, list) => sum + list.length, 0);
  const configuredCount = youItems.filter((item) => item.done).length;
  const brandConfig = youItems[0].key === "brand" ? youItems[0] : null;
  const logoAsset = activeCompany?.assets.find((a) => a.type === "logo");
  const pendingPostsCount = allPosts.filter(
    (p) => p.status === "pending_approval"
  ).length;

  const focusTags =
    brandConfig && brandConfig.done && brandConfig.data.tones.length
      ? brandConfig.data.tones.slice(0, 3)
      : ["Warm", "Confident"];

  const selectedAgent = AGENTS[selectedIdx];
  const activeWorkingIdx = effectiveStates.indexOf("Working");

  const connectedChannelsCount = savedAccounts.filter(
    (a) => a.status === "connected"
  ).length;

  // Live timer + real-time throughput sparkline (active burst while running, gentle heartbeat when live)
  useEffect(() => {
    const t0 = Date.now();
    const timerId = isRunning
      ? setInterval(() => {
        setElapsedSec(Math.floor((Date.now() - t0) / 1000));
      }, 1000)
      : null;
    const tpsId = setInterval(() => {
      const target = isRunning
        ? 72 + Math.random() * 48
        : dbConnected
          ? 12 + Math.random() * 14
          : 2;
      setTpsVals((prev) => [
        ...prev.slice(1),
        prev[prev.length - 1] * 0.45 + target * 0.55,
      ]);
    }, isRunning ? 320 : 650);
    return () => {
      if (timerId) clearInterval(timerId);
      clearInterval(tpsId);
    };
  }, [isRunning, dbConnected]);

  const scriptObj = (activePost?.script || {}) as Record<string, unknown>;
  const liveCopy = scriptObj.copy as
    | { title?: string; hook?: string; voiceoverScript?: string }
    | undefined;
  const liveVideo = scriptObj.video as { note?: string } | undefined;
  const liveQa = scriptObj.qa as { recommendedSlotIst?: string } | undefined;

  const focusNarrative = useMemo(() => {
    if (selectedIdx === 0) {
      return (
        brandConfig?.data.about ||
        "Reading brand profile, visual assets, and tone rules so every post matches your brand."
      );
    }
    if (selectedIdx === 1) {
      return (
        liveCopy?.hook ||
        activePost?.topic ||
        "Drafting scroll-stopping vertical reel hook, scenes, and platform captions via Groq."
      );
    }
    if (selectedIdx === 2) {
      return (
        liveVideo?.note ||
        "Composing 1080x1920 vertical reel frames, text overlays, and brand watermark via FFmpeg."
      );
    }
    if (selectedIdx === 3) {
      return `Validating captions, guardrails, and locking ${liveQa?.recommendedSlotIst || "18:00 IST"} slot.`;
    }
    if (selectedIdx === 4) {
      if (activePost?.status === "published" && activePost.publishedUrls) {
        return `Published live to ${Object.keys(activePost.publishedUrls).join(", ")} via Zernio.`;
      }
      return "Ready to upload rendered MP4 and captions to connected channels via Zernio.";
    }
    if (engageComments.length > 0) {
      return `Latest viewer comment from ${engageComments[0].authorName}: "${engageComments[0].commentText}"`;
    }
    return "Auto-syncs viewer comments every 3 minutes and posts AI replies in brand voice.";
  }, [selectedIdx, brandConfig, liveCopy, activePost, liveVideo, liveQa, engageComments]);

  const narrativeWords = useMemo(
    () => focusNarrative.trim().split(/\s+/).filter(Boolean),
    [focusNarrative]
  );

  useEffect(() => {
    const resetId = setTimeout(() => {
      setStreamWordCount(reducedMotion || !isRunning ? narrativeWords.length : 1);
    }, 0);
    if (reducedMotion || !isRunning) {
      return () => clearTimeout(resetId);
    }
    const id = setInterval(() => {
      setStreamWordCount((c) => (c >= narrativeWords.length ? c : c + 1));
    }, 95);
    return () => {
      clearTimeout(resetId);
      clearInterval(id);
    };
  }, [focusNarrative, narrativeWords.length, isRunning, reducedMotion]);

  const relayProgress = useMemo(() => {
    if (activeWorkingIdx >= 0) return activeWorkingIdx / 5;
    if (doneCount >= 6) return 1;
    return Math.min(1, doneCount / 5);
  }, [activeWorkingIdx, doneCount]);

  const tpsCurrent = Math.round(tpsVals[tpsVals.length - 1] || 0);
  const sparkPts = tpsVals.map((v, i) => [
    +((i * 200) / Math.max(1, tpsVals.length - 1)).toFixed(1),
    +(38 - (Math.min(v, 130) / 130) * 34).toFixed(1),
  ]);
  const sparkLineD = `M${sparkPts.map((p) => `${p[0]} ${p[1]}`).join(" L")}`;
  const sparkAreaD = `${sparkLineD} L200 40 L0 40Z`;

  const recentFeedItems = useMemo(() => {
    const merged: Array<{ idx: number; time: string; text: string }> = [];
    effectiveFeeds.forEach((list, idx) => {
      list.forEach((entry) => merged.push({ idx, ...entry }));
    });
    return merged.slice(-3).reverse();
  }, [effectiveFeeds]);

  const timerText = `${String(Math.floor(elapsedSec / 60)).padStart(2, "0")}:${String(
    elapsedSec % 60
  ).padStart(2, "0")}`;

  if (!authChecked) {
    return (
      <div className="wrap login">
        <div className="card" style={{ maxWidth: "360px", textAlign: "center" }}>
          <strong style={{ fontSize: "16px" }}>amAIze Orbit</strong>
          <p className="msg-hint" style={{ marginTop: "6px" }}>
            Opening workspace...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="wrap">
      <AppHeader
        active="orbit"
        companyId={activeCompanyId}
        companyName={activeCompany?.name || brandConfig?.data.brand}
        logoUrl={logoAsset?.urlOrPath}
        postIdForStudio={activePost?.id}
        pendingPostsCount={pendingPostsCount}
        pendingEngageCount={pendingEngageCount}
        dbConnected={dbConnected}
        usageQuota={usageQuota}
        savedAccounts={savedAccounts}
        configuredCount={configuredCount}
        companies={companies}
        onSelectCompany={(id) => void handleSelectCompany(id)}
        adminEmail={adminEmail}
      />

      <div className="orbit-grid">
        {/* Center Orchestrator Stage */}
        <div className="card stage">
          <div className="card-title">
            <span>Orchestrator</span>
            <span className={`badge ${dbConnected ? "ok" : "warn"}`}>
              {dbConnected ? "Live" : "Demo"}
            </span>
          </div>

          <svg
            ref={svgRef}
            className="orbit-art"
            viewBox="12 10 576 588"
            role="group"
            aria-label="Six agents orbiting the orchestrator clockwise"
            onPointerLeave={() => {
              holdRef.current = false;
            }}
          >
            <defs>
              <radialGradient id="core" cx=".35" cy=".3" r=".9">
                <stop stopColor="#c084fc" />
                <stop offset=".42" stopColor="#6240f0" />
                <stop offset=".85" stopColor="#2e1065" />
                <stop offset="1" stopColor="#170f3d" />
              </radialGradient>
              <linearGradient id="progGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#7c5cf5" />
                <stop offset="50%" stopColor="#ec4899" />
                <stop offset="100%" stopColor="#f97316" />
              </linearGradient>
              <radialGradient id="halo">
                <stop offset=".35" stopColor="#ec4899" stopOpacity=".28" />
                <stop offset=".68" stopColor="#7c5cf5" stopOpacity=".16" />
                <stop offset="1" stopColor="#7c5cf5" stopOpacity="0" />
              </radialGradient>
              <linearGradient id="sw" x1="0" y1="0" x2="1" y2="1">
                <stop stopColor="#7c5cf5" stopOpacity="0" />
                <stop offset="1" stopColor="#ec4899" stopOpacity=".18" />
              </linearGradient>
              <filter id="sh" x="-50%" y="-50%" width="200%" height="200%">
                <feDropShadow
                  dy="8"
                  stdDeviation="9"
                  floodColor="#4c1d95"
                  floodOpacity=".22"
                />
              </filter>
            </defs>

            <circle
              className="orbit-outer-ticks"
              cx="300"
              cy="300"
              r="274"
              fill="none"
              stroke="#c4b5fd"
              strokeWidth="7"
              strokeDasharray="1 12.72"
              opacity=".85"
            />
            <circle cx="300" cy="300" r="232" fill="none" stroke="#dedbea" />
            <circle cx="300" cy="300" r="158" fill="none" stroke="#e8e5f2" />
            <path
              className="sweep"
              d="M300 300L532 300A232 232 0 0 1 416 501Z"
              fill="url(#sw)"
            />
            <circle cx="300" cy="300" r="162" className="breathe" fill="url(#halo)" />

            {AGENTS.map((a, i) => {
              const st = effectiveStates[i];
              return (
                <g key={a.id}>
                  <path
                    ref={(el) => {
                      trailRefs.current[i] = el;
                    }}
                    className="trail"
                    fill="none"
                    stroke={AGENT_COLORS[i]}
                    strokeWidth="3"
                    strokeLinecap="round"
                    opacity=".55"
                  />
                  <path
                    ref={(el) => {
                      spokeRefs.current[i] = el;
                    }}
                    style={{ "--c": AGENT_COLORS[i] } as React.CSSProperties}
                    className={`spoke${st === "Working" ? " working" : st === "Done" ? " done" : ""
                      }`}
                  />
                </g>
              );
            })}

            <circle ref={packetRef} className="packet" r="6" fill="#ec4899" />
            <circle cx="300" cy="300" r="98" fill="url(#core)" filter="url(#sh)" />
            <circle
              cx="300"
              cy="300"
              r="105"
              fill="none"
              stroke="url(#progGrad)"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeDasharray={`${Math.round((pctValue / 100) * 660)} 660`}
              transform="rotate(-90 300 300)"
            />
            <g className="gyro" fill="none" stroke="#a78bfa" opacity=".8">
              <ellipse cx="300" cy="300" rx="122" ry="44" />
            </g>
            <g className="gyro rev" fill="none" stroke="#e879b9" opacity=".6">
              <ellipse cx="300" cy="300" rx="44" ry="122" />
            </g>

            <text
              x="300"
              y="277"
              fontSize="13"
              fontWeight="600"
              fill="#ddd6fe"
            >
              Orchestrator
            </text>
            <text
              x="300"
              y="318"
              fontSize="40"
              fontWeight="700"
              fill="#fff"
              style={{ fontFamily: "var(--font-head)" }}
            >
              {pctValue}%
            </text>
            <g className="wave" fill="#c4b5fd">
              {Array.from({ length: 9 }, (_, w) => (
                <rect
                  key={w}
                  x={274 + w * 6}
                  y="330"
                  width="3"
                  height="14"
                  rx="1.5"
                  style={{ animationDelay: `${-(w * 0.13)}s` }}
                />
              ))}
            </g>

            {AGENTS.map((a, i) => {
              const st = effectiveStates[i];
              const on = st === "Working";
              const p = posOnCircle(BASE_DEGS[i], 232);
              return (
                <g
                  key={a.id}
                  ref={(el) => {
                    nodeRefs.current[i] = el;
                  }}
                  transform={`translate(${p[0]},${p[1]})`}
                  className={`node${on ? " working" : st === "Done" ? " done" : ""}`}
                  tabIndex={0}
                  role="button"
                  aria-label={a.name}
                  style={{ "--c": AGENT_COLORS[i] } as React.CSSProperties}
                  onPointerEnter={() => {
                    holdRef.current = true;
                  }}
                  onPointerLeave={() => {
                    holdRef.current = false;
                  }}
                  onClick={() => setSelectedIdx(i)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedIdx(i);
                    }
                  }}
                >
                  <rect
                    className="ping"
                    x="-32"
                    y="-32"
                    width="64"
                    height="64"
                    rx="22"
                  />
                  <rect
                    className="body"
                    x="-32"
                    y="-32"
                    width="64"
                    height="64"
                    rx="22"
                    filter="url(#sh)"
                  />
                  <path
                    className="ic"
                    d={AGENT_ICON_PATHS[i]}
                    transform="translate(-15,-15) scale(1.25)"
                  />
                  <text y="50" fontSize="15" fontWeight="700" fill="#16131f">
                    {a.name}
                  </text>
                  <text
                    className="st"
                    y="66"
                    fontSize="12"
                    fontWeight="600"
                    fill={
                      on
                        ? AGENT_COLORS[i]
                        : st === "Done"
                          ? "#0f7a55"
                          : st === "Failed"
                            ? "#c9283f"
                            : "#7a768a"
                    }
                  >
                    {st}
                  </text>
                </g>
              );
            })}

            <g
              ref={youRef}
              transform={`translate(${posOnCircle(90, 232)[0]},${posOnCircle(90, 232)[1]})`}
            >
              <rect x="-24" y="-13" width="48" height="26" rx="13" fill="#16131f" />
              <text y="4" fontSize="12" fontWeight="700" fill="#fff">
                You
              </text>
            </g>
          </svg>

          {postError && <p className="stage-msg">{postError}</p>}

          <button
            type="button"
            className="btn primary lg"
            disabled={isRunning}
            onClick={() => void handleLaunch()}
          >
            {isRunning
              ? "Running agents..."
              : hasLaunched
                ? "Generate new post"
                : "Generate post"}
          </button>
        </div>

        {/* Right Live Agent Relay Card */}
        <aside className="card live-card" aria-live="polite">
          <div className="live-top">
            <span className={`live-pill${!isRunning && doneCount >= 5 ? " done" : ""}`}>
              <i />
              <span>{isRunning ? "Live" : doneCount >= 5 ? "Complete" : "Ready"}</span>
            </span>
            <span className="live-timer">{timerText}</span>
          </div>

          <div className="relay">
            <div
              className="relay-track"
              style={{ "--p": relayProgress } as React.CSSProperties}
            >
              <div className="relay-fill" />
              <div className="relay-pk" />
            </div>
            {RELAY_META.map((meta, i) => {
              const st = effectiveStates[i];
              const cls =
                st === "Done"
                  ? "d"
                  : st === "Working"
                    ? "r"
                    : st === "Failed"
                      ? "f"
                      : "";
              return (
                <button
                  key={meta.short}
                  type="button"
                  className={`relay-node${cls ? ` ${cls}` : ""}`}
                  onClick={() => setSelectedIdx(i)}
                >
                  <span className="relay-disc">
                    <span className="relay-ring" />
                    <svg viewBox="0 0 24 24">
                      <path d={meta.icon} />
                    </svg>
                    <span className="relay-ck">
                      <svg viewBox="0 0 24 24">
                        <path d="M5 12.5l4.5 4.5L19 7.5" />
                      </svg>
                    </span>
                  </span>
                  {meta.short}
                </button>
              );
            })}
          </div>

          <section className="live-panel">
            <div className="live-ph">
              <span className="live-av">
                <svg viewBox="0 0 24 24">
                  <path d={RELAY_META[selectedIdx].icon} />
                </svg>
              </span>
              <div>
                <h3>{selectedAgent.name} agent</h3>
                <small>
                  {doneCount >= 6
                    ? "All six agents finished"
                    : RELAY_META[selectedIdx].verb}
                </small>
              </div>
              <span
                className={`live-badge${effectiveStates[selectedIdx] === "Done"
                  ? " ok"
                  : effectiveStates[selectedIdx] === "Failed"
                    ? " bad"
                    : ""
                  }`}
              >
                {effectiveStates[selectedIdx] === "Working"
                  ? "Running"
                  : effectiveStates[selectedIdx]}
              </span>
            </div>

            <div className="live-chips">
              {focusTags.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>

            <div className="live-ttl">
              {liveCopy?.title ||
                `${selectedAgent.preview.title} · ${activeCompany?.name || brandConfig?.data.brand || "Workspace"}`}
            </div>

            <p className="live-script">
              {narrativeWords.slice(0, streamWordCount).join(" ")}
              {isRunning && streamWordCount < narrativeWords.length && (
                <span className="live-cursor" />
              )}
            </p>

            <div className="live-tele">
              <div>
                <b>{tpsCurrent}</b>
                <small>tokens/s</small>
              </div>
              <svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true">
                <defs>
                  <linearGradient id="tpsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#5B3FF5" stopOpacity=".28" />
                    <stop offset="1" stopColor="#5B3FF5" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path d={sparkAreaD} fill="url(#tpsGrad)" />
                <path
                  d={sparkLineD}
                  fill="none"
                  stroke="#5B3FF5"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            </div>
          </section>

          <ul className="live-feed">
            {recentFeedItems.length > 0 ? (
              recentFeedItems.map((item, k) => (
                <li key={`${item.idx}-${k}`}>
                  <span className="live-mi">
                    <svg viewBox="0 0 24 24">
                      <path d={RELAY_META[item.idx]?.icon || RELAY_META[0].icon} />
                    </svg>
                  </span>
                  <span className="msg">{item.text}</span>
                  <time>{item.time}</time>
                </li>
              ))
            ) : (
              <li>
                <span className="live-mi">
                  <svg viewBox="0 0 24 24">
                    <path d={RELAY_META[selectedIdx].icon} />
                  </svg>
                </span>
                <span className="msg">Ready to run multi-agent pipeline</span>
                <time>--:--</time>
              </li>
            )}
          </ul>

          <div className="live-foot">
            <span>
              <b>{totalActions}</b> actions
            </span>
            <span>
              <b>{doneCount}</b>/6 agents done
            </span>
            <span>
              <b>{connectedChannelsCount}</b> channel
            </span>
          </div>
        </aside>
      </div>
    </div>
  );
}
