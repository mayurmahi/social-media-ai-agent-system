"use client";

import React, { createContext, useContext, useEffect, useMemo, useState } from "react";

export type SocialChannelPlatform = "YouTube" | "LinkedIn" | "Instagram";

export interface CompanyAsset {
  id: string;
  name: string;
  category: string;
  specs: string;
  imagePreviewUrl?: string;
}

export interface CompanyChannel {
  platform: SocialChannelPlatform;
  handle: string;
  connected: boolean;
}

export interface CompanyWorkspace {
  id: string;
  name: string;
  tagline: string;
  industry: string;
  country: string;
  language: string;
  brandVoice: string;
  targetAudience: string;
  bannedPhrases: string[];
  approvalRequired: boolean;
  accentColor: string;
  channels: CompanyChannel[];
  assets: CompanyAsset[];
}

export type PipelineStage =
  | "input"
  | "knowledge"
  | "content"
  | "creative"
  | "approval"
  | "published";

export type CampaignRunStatus =
  | "pending_approval"
  | "scheduled"
  | "published"
  | "rejected";

export interface CampaignRun {
  id: string;
  companyId: string;
  assetName: string;
  brief: string;
  platforms: SocialChannelPlatform[];
  status: CampaignRunStatus;
  currentStage: PipelineStage;
  scheduledAt: string;
  title: string;
  script: string;
  caption: string;
  tags: string[];
  videoFormat: "16:9 YouTube Explainer" | "9:16 Short / Reel" | "Product Showcase";
  videoDuration: string;
  createdAt: string;
}

export interface EngageThread {
  id: string;
  companyId: string;
  platform: SocialChannelPlatform;
  author: string;
  message: string;
  contextTitle: string;
  receivedAt: string;
  aiDraft: string;
  finalReply?: string;
  status: "pending_approval" | "replied" | "dismissed";
}

export interface AgentNodeState {
  id: "content" | "creative" | "publishing" | "engage";
  name: string;
  department: string;
  description: string;
  active: boolean;
  tasksCompleted: number;
}

const STORAGE_KEY = "amaize_agent_layer_state_v1";

const SEED_COMPANIES: CompanyWorkspace[] = [
  {
    id: "amaize",
    name: "amAIze",
    tagline: "Opportunity Intelligence & Proof-of-Skill Network",
    industry: "EdTech & Talent Ecosystem",
    country: "India",
    language: "English",
    brandVoice:
      "Clear, energetic, proof-driven, and practical. Show real workflows connecting students, universities, and industry without corporate buzzwords.",
    targetAudience: "University leaders, engineering students, and enterprise hiring teams",
    bannedPhrases: ["game-changer", "synergy", "revolutionary"],
    approvalRequired: true,
    accentColor: "#E8B84B",
    channels: [
      { platform: "YouTube", handle: "@amAizeUs", connected: true },
      { platform: "LinkedIn", handle: "amAIze Official", connected: true },
      { platform: "Instagram", handle: "@amaize.official", connected: false },
    ],
    assets: [
      {
        id: "asset-amaize-1",
        name: "ProofForge Verified Lab Walkthrough",
        category: "Platform Module",
        specs: "End-to-end student project validation, mentor review, and verifiable credential export.",
      },
      {
        id: "asset-amaize-2",
        name: "Campus Hiring Intelligence Hub",
        category: "Enterprise Feature",
        specs: "Skill-matched candidate shortlisting with automated technical evaluation and PoC bidding.",
      },
    ],
  },
  {
    id: "kinetix",
    name: "Kinetix Precision GmbH",
    tagline: "High-Speed CNC & Automated Inspection Systems",
    industry: "Industrial Manufacturing",
    country: "Germany",
    language: "German / English",
    brandVoice:
      "Engineering-first, precise, technical yet approachable for plant directors and production leads. Lead with measurable cycle-time and tolerance specs.",
    targetAudience: "Manufacturing heads, CNC plant managers, and automotive tier-1 suppliers in DACH",
    bannedPhrases: ["cheap", "magic", "disruptive"],
    approvalRequired: true,
    accentColor: "#00C2A8",
    channels: [
      { platform: "YouTube", handle: "@KinetixEngineeringDE", connected: true },
      { platform: "LinkedIn", handle: "Kinetix Precision GmbH", connected: true },
      { platform: "Instagram", handle: "@kinetix.precision", connected: true },
    ],
    assets: [
      {
        id: "asset-kx-1",
        name: "KX-400 5-Axis Milling Cell",
        category: "CNC Machine",
        specs: "24,000 RPM spindle, ±0.003 mm repeatability, automated pallet changer, zero-point clamping.",
      },
      {
        id: "asset-kx-2",
        name: "OptiScan Inline Laser Gauge",
        category: "Quality Inspection",
        specs: "100% inline surface & tolerance scan in 1.4 seconds per part with OPC-UA telemetry.",
      },
    ],
  },
  {
    id: "novagrid",
    name: "NovaGrid Energy",
    tagline: "Commercial Microgrid & Battery Storage",
    industry: "CleanTech & Energy",
    country: "Singapore",
    language: "English",
    brandVoice:
      "Confident, data-backed, ROI-oriented. Explain peak-shaving savings and uptime numbers in plain language.",
    targetAudience: "Facility managers, logistics parks, and industrial CFOs",
    bannedPhrases: ["world-class", "unlimited"],
    approvalRequired: false,
    accentColor: "#38BDF8",
    channels: [
      { platform: "YouTube", handle: "@NovaGridEnergy", connected: true },
      { platform: "LinkedIn", handle: "NovaGrid Systems", connected: true },
      { platform: "Instagram", handle: "@novagrid.energy", connected: false },
    ],
    assets: [
      {
        id: "asset-ng-1",
        name: "NovaPack 250kWh LFP Container",
        category: "Storage Unit",
        specs: "Liquid-cooled LFP battery rack, 94.2% round-trip efficiency, 15-min peak-shaving response.",
      },
    ],
  },
];

const SEED_RUNS: CampaignRun[] = [
  {
    id: "run-1",
    companyId: "kinetix",
    assetName: "KX-400 5-Axis Milling Cell",
    brief: "Show how the KX-400 cuts aerospace bracket setup time by 42% using zero-point clamping.",
    platforms: ["YouTube", "LinkedIn"],
    status: "pending_approval",
    currentStage: "approval",
    scheduledAt: "2026-12-10 18:30 IST",
    title: "How the KX-400 Cuts 5-Axis Setup Time by 42% | Kinetix Precision",
    script:
      "[0:00-0:06] Still losing 40 minutes every fixture changeover on 5-axis parts?\n[0:06-0:24] Here is the KX-400 Milling Cell inside our Munich floor: 24,000 RPM spindle paired with zero-point pallet clamping holds ±0.003 mm repeatability across batches.\n[0:24-0:40] Book a live test cut with your own CAD file — link in description.",
    caption:
      "Fixture changeover shouldn't bottleneck your 5-axis line. Watch how the KX-400 Milling Cell holds ±0.003 mm repeatability while cutting setup time by 42%.\n\n#CNC #ManufacturingAutomation #5Axis #KinetixPrecision",
    tags: ["5-axis CNC", "industrial automation", "precision machining", "Kinetix KX-400", "Germany manufacturing"],
    videoFormat: "16:9 YouTube Explainer",
    videoDuration: "0:40",
    createdAt: "12 mins ago",
  },
  {
    id: "run-2",
    companyId: "amaize",
    assetName: "ProofForge Verified Lab Walkthrough",
    brief: "Explain how recruiters verify real student engineering projects instead of relying only on resumes.",
    platforms: ["YouTube", "LinkedIn", "Instagram"],
    status: "scheduled",
    currentStage: "published",
    scheduledAt: "2026-12-11 11:00 IST",
    title: "Why Verified Project Proof Beats Static Resumes | amAIze ProofForge",
    script:
      "[0:00-0:08] Resumes list skills — ProofForge proves them.\n[0:08-0:28] Every lab submission is mentor-reviewed, timestamped, and linked directly to industry problem statements.\n[0:28-0:38] Explore verified engineering talent on amAIze.",
    caption:
      "Hiring managers don't need another PDF resume — they need proof of execution. See how amAIze ProofForge turns university lab work into verifiable skill credentials.",
    tags: ["amAIze", "ProofForge", "campus hiring", "verified skills", "EdTech India"],
    videoFormat: "9:16 Short / Reel",
    videoDuration: "0:38",
    createdAt: "2 hours ago",
  },
  {
    id: "run-3",
    companyId: "novagrid",
    assetName: "NovaPack 250kWh LFP Container",
    brief: "Highlight peak-shaving ROI for cold-storage logistics warehouses.",
    platforms: ["LinkedIn", "YouTube"],
    status: "published",
    currentStage: "published",
    scheduledAt: "2026-12-09 09:00 IST",
    title: "Peak-Shaving ROI for Logistics Hubs: NovaPack 250kWh Breakdown",
    script:
      "[0:00-0:10] Demand charges silently eat 30% of cold-storage power bills.\n[0:10-0:35] NovaPack 250kWh responds in 15 minutes with 94.2% round-trip efficiency.",
    caption:
      "Peak demand charges can make up 30% of industrial utility bills. Here is how our 250kWh LFP system flattens load spikes automatically.",
    tags: ["microgrid", "LFP storage", "peak shaving", "NovaGrid"],
    videoFormat: "16:9 YouTube Explainer",
    videoDuration: "0:35",
    createdAt: "Yesterday",
  },
];

const SEED_THREADS: EngageThread[] = [
  {
    id: "eng-1",
    companyId: "kinetix",
    platform: "YouTube",
    author: "Stefan Weber (Plant Lead)",
    message: "Does the KX-400 support Siemens SINUMERIK ONE or only Fanuc controllers? Also what is the footprint?",
    contextTitle: "How the KX-400 Cuts 5-Axis Setup Time by 42%",
    receivedAt: "00:18 IST (Midnight)",
    aiDraft:
      "Hi Stefan! Yes, the KX-400 is available with Siemens SINUMERIK ONE as well as Heidenhain TNC7 configurations. The compact cell footprint including the pallet changer is 3.2m x 2.6m. Happy to share the full floor-plan PDF if you drop us a message!",
    status: "pending_approval",
  },
  {
    id: "eng-2",
    companyId: "amaize",
    platform: "YouTube",
    author: "Rohan Deshmukh",
    message: "Can final-year engineering colleges onboard their whole batch on ProofForge?",
    contextTitle: "Why Verified Project Proof Beats Static Resumes",
    receivedAt: "01:42 IST",
    aiDraft:
      "Hi Rohan! Yes, universities can onboard entire departments on ProofForge so faculty mentors and industry partners can evaluate student projects in one workspace. Reach out via the amAIze University portal to schedule a walkthrough.",
    status: "pending_approval",
  },
  {
    id: "eng-3",
    companyId: "amaize",
    platform: "LinkedIn",
    author: "Ananya Iyer (Talent Partner)",
    message: "Love the verifiable credential flow — how fast can we post a PoC challenge?",
    contextTitle: "Campus Hiring Intelligence Hub",
    receivedAt: "Yesterday",
    aiDraft:
      "Thanks Ananya! Publishing a PoC challenge on IndustryHub takes under 5 minutes, and matched student teams start applying immediately.",
    finalReply:
      "Thanks Ananya! Publishing a PoC challenge on IndustryHub takes under 5 minutes, and matched student teams start applying immediately.",
    status: "replied",
  },
];

const INITIAL_AGENTS: AgentNodeState[] = [
  {
    id: "content",
    name: "Content & Script Agent",
    department: "Content Engine",
    description: "Writes hooks, video scripts, captions, SEO titles & tags in the active company's brand voice.",
    active: true,
    tasksCompleted: 142,
  },
  {
    id: "creative",
    name: "Creative & Video Agent",
    department: "Creative Studio",
    description: "Turns product/machine photos & specs + scripts into branded 9:16 Reels and 16:9 YouTube videos.",
    active: true,
    tasksCompleted: 98,
  },
  {
    id: "publishing",
    name: "Publishing & Scheduler Agent",
    department: "Distribution",
    description: "Schedules & publishes across YouTube, LinkedIn & Instagram with callback tracking and retry.",
    active: true,
    tasksCompleted: 86,
  },
  {
    id: "engage",
    name: "Engage & Reply Agent",
    department: "24/7 Engagement",
    description: "Reads incoming comments & messages overnight and drafts brand-accurate replies for your approval.",
    active: true,
    tasksCompleted: 214,
  },
];

interface AgentStoreContextValue {
  companies: CompanyWorkspace[];
  activeCompanyId: string;
  activeCompany: CompanyWorkspace;
  setActiveCompanyId: (id: string) => void;
  addCompany: (company: Omit<CompanyWorkspace, "id">) => CompanyWorkspace;
  updateCompany: (id: string, patch: Partial<CompanyWorkspace>) => void;
  addAssetToCompany: (companyId: string, asset: Omit<CompanyAsset, "id">) => void;
  runs: CampaignRun[];
  addCampaignRun: (run: Omit<CampaignRun, "id" | "createdAt">) => CampaignRun;
  updateRunStatus: (id: string, status: CampaignRunStatus, patch?: Partial<CampaignRun>) => void;
  threads: EngageThread[];
  approveThreadReply: (id: string, finalReply: string) => void;
  dismissThread: (id: string) => void;
  agents: AgentNodeState[];
  toggleAgent: (id: AgentNodeState["id"]) => void;
  resetDemoState: () => void;
}

const AgentStoreContext = createContext<AgentStoreContextValue | null>(null);

export function AgentStoreProvider({ children }: { children: React.ReactNode }) {
  const [companies, setCompanies] = useState<CompanyWorkspace[]>(SEED_COMPANIES);
  const [activeCompanyId, setActiveCompanyId] = useState<string>(SEED_COMPANIES[0].id);
  const [runs, setRuns] = useState<CampaignRun[]>(SEED_RUNS);
  const [threads, setThreads] = useState<EngageThread[]>(SEED_THREADS);
  const [agents, setAgents] = useState<AgentNodeState[]>(INITIAL_AGENTS);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed.companies) && parsed.companies.length > 0) {
            setCompanies(parsed.companies);
          }
          if (typeof parsed.activeCompanyId === "string") {
            setActiveCompanyId(parsed.activeCompanyId);
          }
          if (Array.isArray(parsed.runs)) setRuns(parsed.runs);
          if (Array.isArray(parsed.threads)) setThreads(parsed.threads);
          if (Array.isArray(parsed.agents)) setAgents(parsed.agents);
        }
      } catch {
        // Fall back to seed data
      } finally {
        if (!cancelled) setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ companies, activeCompanyId, runs, threads, agents }),
      );
    } catch {
      // Ignore quota errors
    }
  }, [hydrated, companies, activeCompanyId, runs, threads, agents]);

  const activeCompany = useMemo(
    () => companies.find((c) => c.id === activeCompanyId) || companies[0],
    [companies, activeCompanyId],
  );

  const addCompany = (input: Omit<CompanyWorkspace, "id">) => {
    const newCompany: CompanyWorkspace = {
      ...input,
      id: `comp-${Date.now()}`,
    };
    setCompanies((prev) => [...prev, newCompany]);
    setActiveCompanyId(newCompany.id);
    return newCompany;
  };

  const updateCompany = (id: string, patch: Partial<CompanyWorkspace>) => {
    setCompanies((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const addAssetToCompany = (companyId: string, asset: Omit<CompanyAsset, "id">) => {
    const newAsset: CompanyAsset = { ...asset, id: `asset-${Date.now()}` };
    setCompanies((prev) =>
      prev.map((c) =>
        c.id === companyId ? { ...c, assets: [newAsset, ...c.assets] } : c,
      ),
    );
  };

  const addCampaignRun = (input: Omit<CampaignRun, "id" | "createdAt">) => {
    const created: CampaignRun = {
      ...input,
      id: `run-${Date.now()}`,
      createdAt: "Just now",
    };
    setRuns((prev) => [created, ...prev]);
    return created;
  };

  const updateRunStatus = (
    id: string,
    status: CampaignRunStatus,
    patch: Partial<CampaignRun> = {},
  ) => {
    setRuns((prev) =>
      prev.map((r) =>
        r.id === id
          ? {
              ...r,
              ...patch,
              status,
              currentStage:
                status === "published" || status === "scheduled"
                  ? "published"
                  : r.currentStage,
            }
          : r,
      ),
    );
  };

  const approveThreadReply = (id: string, finalReply: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === id && t.status !== "replied"
          ? { ...t, finalReply, status: "replied" }
          : t,
      ),
    );
  };

  const dismissThread = (id: string) => {
    setThreads((prev) =>
      prev.map((t) =>
        t.id === id && t.status !== "replied" ? { ...t, status: "dismissed" } : t,
      ),
    );
  };

  const toggleAgent = (id: AgentNodeState["id"]) => {
    setAgents((prev) =>
      prev.map((a) => (a.id === id ? { ...a, active: !a.active } : a)),
    );
  };

  const resetDemoState = () => {
    window.localStorage.removeItem(STORAGE_KEY);
    setCompanies(SEED_COMPANIES);
    setActiveCompanyId(SEED_COMPANIES[0].id);
    setRuns(SEED_RUNS);
    setThreads(SEED_THREADS);
    setAgents(INITIAL_AGENTS);
  };

  return (
    <AgentStoreContext.Provider
      value={{
        companies,
        activeCompanyId,
        activeCompany,
        setActiveCompanyId,
        addCompany,
        updateCompany,
        addAssetToCompany,
        runs,
        addCampaignRun,
        updateRunStatus,
        threads,
        approveThreadReply,
        dismissThread,
        agents,
        toggleAgent,
        resetDemoState,
      }}
    >
      {children}
    </AgentStoreContext.Provider>
  );
}

export function useAgentStore() {
  const ctx = useContext(AgentStoreContext);
  if (!ctx) throw new Error("useAgentStore must be used inside AgentStoreProvider");
  return ctx;
}
