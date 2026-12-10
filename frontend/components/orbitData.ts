export interface AgentConfig {
  id: string;
  name: string;
  color: string;
  steps: string[];
  preview: {
    tag: string;
    title: string;
    subtitle: string;
  };
}

export interface DepartmentConfig {
  name: string;
  tools: string;
  agentIndex: number;
}

export interface BrandSetupData {
  brand: string;
  industry: string;
  website: string;
  about: string;
  audience: string;
  language: string;
  tones: string[];
  usp: string;
}

export interface MediaSetupData {
  driveLink: string;
  logoName: string;
  files: string[];
  brandColor: string;
  watermark: boolean;
}

export interface ScheduleSetupData {
  channels: string[];
  privacy: string;
  time: string;
  format: string;
  freq: string;
  cta: string;
}

export interface ApprovalSetupData {
  videoGate: string;
  replyGate: string;
  voiceover: string;
  guard: string;
}

export type YouConfigItem =
  | {
      key: "brand";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: BrandSetupData;
    }
  | {
      key: "media";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: MediaSetupData;
    }
  | {
      key: "schedule";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: ScheduleSetupData;
    }
  | {
      key: "approval";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: ApprovalSetupData;
    };

export const AGENTS: AgentConfig[] = [
  {
    id: "brand",
    name: "Brand voice",
    color: "#a78bfa",
    steps: ["Voice loaded", "Tone matched"],
    preview: {
      tag: "DNA",
      title: "Voice profile locked",
      subtitle: "Warm · Trustworthy · Brand-safe",
    },
  },
  {
    id: "content",
    name: "Content",
    color: "#ff6b9d",
    steps: ["Brief received", "Script drafted", "Title and tags ready"],
    preview: {
      tag: "SCRIPT",
      title: "Hook + 3-scene script ready",
      subtitle: "Title & 10 YouTube tags generated",
    },
  },
  {
    id: "video",
    name: "Video",
    color: "#ff8a4c",
    steps: ["Scenes planned", "Video rendered"],
    preview: {
      tag: "REEL",
      title: "9:16 video storyboard",
      subtitle: "00:45 · Clips + AI captions synced",
    },
  },
  {
    id: "scheduler",
    name: "Scheduler",
    color: "#fbbf24",
    steps: ["Best slot found", "Post scheduled"],
    preview: {
      tag: "IST",
      title: "Best slot: Today 6:00 PM IST",
      subtitle: "High audience activity window",
    },
  },
  {
    id: "publisher",
    name: "Publisher",
    color: "#34d399",
    steps: ["YouTube ready", "Instagram ready", "LinkedIn ready"],
    preview: {
      tag: "LIVE",
      title: "Private upload via Make.com",
      subtitle: "Waits for Approve before Public",
    },
  },
  {
    id: "engage",
    name: "Engage",
    color: "#60a5fa",
    steps: ["Watching replies", "Reply draft ready"],
    preview: {
      tag: "REPLY",
      title: "2 comment drafts queued",
      subtitle: "1-click Approve before posting",
    },
  },
];

export const DEPARTMENTS: DepartmentConfig[] = [
  { name: "Trend radar", tools: "Trends, Reddit", agentIndex: 0 },
  { name: "Content", tools: "Groq, scripts", agentIndex: 1 },
  { name: "Creative", tools: "Assets, branding", agentIndex: 2 },
  { name: "Video", tools: "FFmpeg, captions", agentIndex: 2 },
  { name: "Scheduler", tools: "IST planner", agentIndex: 3 },
  { name: "Publishing", tools: "YouTube, IG, LinkedIn", agentIndex: 4 },
  { name: "Engage", tools: "Comments, DMs", agentIndex: 5 },
  { name: "Results", tools: "Views, reach", agentIndex: 5 },
];

export const PIPELINE_STEPS = [
  "Collects",
  "Scores",
  "Briefs",
  "Drafts",
  "Schedules",
  "Approves",
];

export const INITIAL_YOU_CONFIG: YouConfigItem[] = [
  {
    key: "brand",
    title: "Company & Brand Voice",
    sub: "Company details, audience & speaking style for any brand",
    defaultSummary: "Company profile & tone",
    summary: "Company profile & tone",
    color: "#a78bfa",
    done: false,
    data: {
      brand: "amAIze",
      industry: "AI & Innovation",
      website: "https://amaize.in",
      about: "Connects students, universities, startups & industry on one platform",
      audience: "Students, startup founders, universities & industry partners",
      language: "English",
      tones: ["Warm", "Confident"],
      usp: "Hands-on ecosystem · Real industry visibility",
    },
  },
  {
    key: "media",
    title: "Brand Kit & Drive Assets",
    sub: "Google Drive folder link, logo, product photos & clips",
    defaultSummary: "Drive link, logo & photos",
    summary: "Drive link, logo & photos",
    color: "#ff6b9d",
    done: false,
    data: {
      driveLink: "",
      logoName: "logo-amaize.png",
      files: ["product-hero.jpg", "demo-clip.mp4"],
      brandColor: "#ff6b9d",
      watermark: true,
    },
  },
  {
    key: "schedule",
    title: "Channels & Schedule",
    sub: "Where & when AI posts your videos (IST)",
    defaultSummary: "YouTube · 18:00 IST · 9:16",
    summary: "YouTube · 18:00 IST · 9:16",
    color: "#ff8a4c",
    done: false,
    data: {
      channels: ["YouTube"],
      privacy: "Private first",
      time: "18:00",
      format: "9:16 Reels / Shorts",
      freq: "3x / week",
      cta: "Book a free demo · Link in description",
    },
  },
  {
    key: "approval",
    title: "Approval & Voiceover",
    sub: "Control what goes public & how AI narrates videos",
    defaultSummary: "OK before live & replies",
    summary: "OK before live & replies",
    color: "#34d399",
    done: false,
    data: {
      videoGate: "Ask my OK first",
      replyGate: "AI drafts, I approve",
      voiceover: "AI Voice + Captions",
      guard: "No hard sell, no fake urgency",
    },
  },
];

export const BLANK_YOU_CONFIG: YouConfigItem[] = [
  {
    key: "brand",
    title: "Company & Brand Voice",
    sub: "Company details, audience & speaking style for any brand",
    defaultSummary: "Company profile & tone",
    summary: "Company profile & tone",
    color: "#a78bfa",
    done: false,
    data: {
      brand: "",
      industry: "",
      website: "",
      about: "",
      audience: "",
      language: "English",
      tones: ["Warm", "Confident"],
      usp: "",
    },
  },
  {
    key: "media",
    title: "Brand Kit & Drive Assets",
    sub: "Google Drive folder link, logo, product photos & clips",
    defaultSummary: "Drive link, logo & photos",
    summary: "Drive link, logo & photos",
    color: "#ff6b9d",
    done: false,
    data: {
      driveLink: "",
      logoName: "",
      files: [],
      brandColor: "#ff6b9d",
      watermark: true,
    },
  },
  {
    key: "schedule",
    title: "Channels & Schedule",
    sub: "Where & when AI posts your videos (IST)",
    defaultSummary: "YouTube · 18:00 IST · 9:16",
    summary: "YouTube · 18:00 IST · 9:16",
    color: "#ff8a4c",
    done: false,
    data: {
      channels: ["YouTube"],
      privacy: "Private first",
      time: "18:00",
      format: "9:16 Reels / Shorts",
      freq: "3x / week",
      cta: "",
    },
  },
  {
    key: "approval",
    title: "Approval & Voiceover",
    sub: "Control what goes public & how AI narrates videos",
    defaultSummary: "OK before live & replies",
    summary: "OK before live & replies",
    color: "#34d399",
    done: false,
    data: {
      videoGate: "Ask my OK first",
      replyGate: "AI drafts, I approve",
      voiceover: "AI Voice + Captions",
      guard: "",
    },
  },
];

export const SETUP_STORAGE_KEY = "amaize_orbit_company_setup_v1";
export const AUTH_STORAGE_KEY = "amaize_orbit_admin_session_v1";
