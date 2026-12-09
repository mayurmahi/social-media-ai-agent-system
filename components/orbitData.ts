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

export type YouConfigItem =
  | {
      key: "brand";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: {
        brand: string;
        about: string;
        tones: string[];
      };
    }
  | {
      key: "media";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: {
        files: string[];
        link: string;
      };
    }
  | {
      key: "schedule";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: {
        channels: string[];
        time: string;
        freq: string;
        privacy: string;
      };
    }
  | {
      key: "approval";
      title: string;
      sub: string;
      defaultSummary: string;
      color: string;
      done: boolean;
      summary: string;
      data: {
        videoGate: string;
        replyGate: string;
        guard: string;
      };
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
  { name: "Content", tools: "Claude, notes", agentIndex: 1 },
  { name: "Creative", tools: "Canva, visuals", agentIndex: 2 },
  { name: "Video", tools: "AITuber", agentIndex: 2 },
  { name: "Scheduler", tools: "Make, YouTube API", agentIndex: 3 },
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
    title: "Brand & Voice",
    sub: "Used by AI to write scripts, titles & captions",
    defaultSummary: "Company intro & tone",
    summary: "Company intro & tone",
    color: "#a78bfa",
    done: false,
    data: {
      brand: "amAIze",
      about: "Connects students, universities, startups & industry",
      tones: ["Warm", "Confident"],
    },
  },
  {
    key: "media",
    title: "Brand Kit & Media",
    sub: "Upload logo, photos or clips once for video AI",
    defaultSummary: "Logo, photos & clips",
    summary: "Logo, photos & clips",
    color: "#ff6b9d",
    done: false,
    data: {
      files: ["logo-amaize.png", "hero-demo.mp4"],
      link: "https://amaize.in",
    },
  },
  {
    key: "schedule",
    title: "Channels & Schedule",
    sub: "Choose platforms & preferred IST upload time",
    defaultSummary: "YouTube · Best time IST",
    summary: "YouTube · Best time IST",
    color: "#ff8a4c",
    done: false,
    data: {
      channels: ["YouTube"],
      time: "18:00",
      freq: "3x / week",
      privacy: "Private first",
    },
  },
  {
    key: "approval",
    title: "Approval Gate",
    sub: "Nothing goes public without your click",
    defaultSummary: "OK before live & replies",
    summary: "OK before live & replies",
    color: "#34d399",
    done: false,
    data: {
      videoGate: "Ask my OK first",
      replyGate: "AI drafts, I approve",
      guard: "No hard sell",
    },
  },
];
