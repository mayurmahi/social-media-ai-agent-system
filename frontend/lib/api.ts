import {
  INITIAL_YOU_CONFIG,
  YouConfigItem,
} from "@/components/orbitData";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export interface CompanyAssetDto {
  id: string;
  companyId: string;
  type: "logo" | "image" | "video" | "drive_link";
  urlOrPath: string;
  filename: string | null;
  mimeType: string | null;
  createdAt: string;
}

export interface BrandProfileDto {
  id: string;
  companyId: string;
  tone: string[];
  language: string;
  colors: string[];
  usp: string | null;
  audience: string | null;
  products: string | null;
  postingFrequency: string;
  preferredTime: string;
  format: string;
  cta: string | null;
  watermark: boolean;
  videoGate: string;
  replyGate: string;
  voiceover: string;
  guard: string | null;
}

export interface SocialAccountDto {
  id: string;
  companyId: string;
  platform: string;
  provider: string;
  externalAccountId: string;
  accountName: string | null;
  status: string;
}

export interface CompanyDto {
  id: string;
  name: string;
  website: string | null;
  industry: string | null;
  zernioProfileId: string | null;
  brandProfile: BrandProfileDto | null;
  assets: CompanyAssetDto[];
  socialAccounts: SocialAccountDto[];
  _count?: { posts: number };
}

async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE_URL}/api${path}`, {
    ...init,
    credentials: "include",
  });
  if (
    res.status === 401 &&
    typeof window !== "undefined" &&
    !path.startsWith("/auth/") &&
    window.location.pathname !== "/login"
  ) {
    window.location.assign("/login");
  }
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.message === "string") msg = errBody.message;
      else if (Array.isArray(errBody?.message)) msg = errBody.message.join(", ");
    } catch {
      // keep fallback message
    }
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

export function loginAdmin(username: string, password: string) {
  return apiRequest<{ ok: boolean; authEnabled: boolean }>("/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
}

export function logoutAdmin() {
  return apiRequest<{ ok: boolean }>("/auth/logout", {
    method: "GET",
  });
}

export function listCompanies() {
  return apiRequest<CompanyDto[]>("/companies");
}

export function getCompany(id: string) {
  return apiRequest<CompanyDto>(`/companies/${encodeURIComponent(id)}`);
}

export function upsertCompanyFromYouConfig(
  companyId: string | null,
  youItems: YouConfigItem[]
) {
  const brand = youItems[0].key === "brand" ? youItems[0].data : null;
  const media = youItems[1].key === "media" ? youItems[1].data : null;
  const schedule = youItems[2].key === "schedule" ? youItems[2].data : null;
  const approval = youItems[3].key === "approval" ? youItems[3].data : null;

  const payload = {
    name: brand?.brand?.trim() || "Untitled Company",
    website: brand?.website || "",
    industry: brand?.industry || "",
    driveLink: media?.driveLink || "",
    brandProfile: {
      tone: brand?.tones?.length ? brand.tones : ["Warm", "Confident"],
      language: brand?.language || "English",
      colors: [media?.brandColor || "#ff6b9d"],
      usp: brand?.usp || "",
      audience: brand?.audience || "",
      products: brand?.about || "",
      postingFrequency: schedule?.freq || "3x / week",
      preferredTime: schedule?.time || "18:00",
      format: schedule?.format || "9:16 Reels / Shorts",
      cta: schedule?.cta || "",
      watermark: media?.watermark ?? true,
      videoGate: approval?.videoGate || "Ask my OK first",
      replyGate: approval?.replyGate || "AI drafts, I approve",
      voiceover: approval?.voiceover || "AI Voice + Captions",
      guard: approval?.guard || "",
    },
  };

  if (companyId) {
    return apiRequest<CompanyDto>(`/companies/${encodeURIComponent(companyId)}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  return apiRequest<CompanyDto>("/companies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
}

export async function uploadCompanyAssets(
  companyId: string,
  type: "logo" | "image" | "video",
  files: File[]
) {
  const form = new FormData();
  for (const file of files) {
    form.append("files", file);
  }
  return apiRequest<CompanyAssetDto[]>(
    `/companies/${encodeURIComponent(companyId)}/assets?type=${type}`,
    {
      method: "POST",
      body: form,
    }
  );
}

export function importDriveFolder(companyId: string, driveLink: string) {
  return apiRequest<{
    importedCount: number;
    skippedCount: number;
    assets: CompanyAssetDto[];
  }>(`/companies/${encodeURIComponent(companyId)}/drive-import`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ driveLink }),
  });
}

export function deleteCompanyAsset(companyId: string, assetId: string) {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/companies/${encodeURIComponent(companyId)}/assets/${encodeURIComponent(assetId)}`,
    { method: "DELETE" }
  );
}

export interface AgentLogDto {
  id: string;
  postId: string;
  agent: string;
  input: Record<string, unknown> | null;
  output: Record<string, unknown> | null;
  status: "started" | "completed" | "failed" | "skipped";
  durationMs: number | null;
  error: string | null;
  createdAt: string;
}

export interface PostDto {
  id: string;
  companyId: string;
  status:
    | "planned"
    | "written"
    | "rendering"
    | "pending_approval"
    | "approved"
    | "publishing"
    | "published"
    | "failed"
    | "rejected";
  topic: string | null;
  script: Record<string, unknown> | null;
  captions: {
    youtube?: string;
    instagram?: string;
    linkedin?: string;
  } | null;
  videoPath: string | null;
  approvalNote: string | null;
  rejectTarget: string | null;
  publishedUrls: Record<string, string> | null;
  error: string | null;
  scheduledFor?: string | null;
  createdAt: string;
  updatedAt: string;
  logs: AgentLogDto[];
}

export function generatePost(companyId: string, topicHint?: string, scheduledFor?: string) {
  return apiRequest<PostDto>("/posts/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ companyId, topicHint, scheduledFor }),
  });
}

export function listPosts(companyId?: string) {
  const qs = companyId ? `?companyId=${encodeURIComponent(companyId)}` : "";
  return apiRequest<PostDto[]>(`/posts${qs}`);
}

export function getPost(postId: string) {
  return apiRequest<PostDto>(`/posts/${encodeURIComponent(postId)}`);
}

export function updatePostCaptions(
  postId: string,
  captions: { youtube: string; instagram: string; linkedin: string }
) {
  return apiRequest<PostDto>(`/posts/${encodeURIComponent(postId)}/captions`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ captions }),
  });
}

export function approvePost(
  postId: string,
  opts?: {
    note?: string;
    publishMode?: "now" | "schedule";
    scheduledFor?: string;
    timezone?: string;
  }
) {
  return apiRequest<PostDto>(`/posts/${encodeURIComponent(postId)}/approve`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      note: opts?.note,
      publishMode: opts?.publishMode || "now",
      scheduledFor: opts?.scheduledFor,
      timezone: opts?.timezone || "Asia/Kolkata",
    }),
  });
}

export function rejectPost(
  postId: string,
  target: "copywriter" | "video_producer",
  feedback: string
) {
  return apiRequest<PostDto>(`/posts/${encodeURIComponent(postId)}/reject`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, feedback }),
  });
}

export function retryPost(postId: string) {
  return apiRequest<PostDto>(`/posts/${encodeURIComponent(postId)}/retry`, {
    method: "POST",
  });
}

export interface UsageQuotaDto {
  monthCount: number;
  limit: number;
  remaining: number;
  nearLimit: boolean;
  blocked: boolean;
  planName: string;
  connectedAccounts: number;
}

export function createSocialConnectLink(
  companyId: string,
  platform: "youtube" | "instagram" | "linkedin" | "facebook"
) {
  return apiRequest<{ authUrl: string; profileId: string }>(
    "/social/connect",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId, platform }),
    }
  );
}

export function listSocialAccounts(companyId: string) {
  return apiRequest<SocialAccountDto[]>(
    `/social/accounts?companyId=${encodeURIComponent(companyId)}`
  );
}

export function getSocialUsage() {
  return apiRequest<UsageQuotaDto>("/social/usage");
}

export interface CommentReplyDto {
  id: string;
  companyId: string;
  externalAccountId: string;
  externalPostId: string;
  externalCommentId: string;
  platform: string;
  postTitle: string | null;
  authorName: string;
  authorPicture: string | null;
  commentText: string;
  commentUrl: string | null;
  draftReply: string;
  status: "pending_approval" | "replied" | "ignored" | "failed";
  externalReplyId: string | null;
  error: string | null;
  repliedAt: string | null;
  createdAt: string;
}

export function listEngageComments(companyId: string) {
  return apiRequest<CommentReplyDto[]>(
    `/engage/comments?companyId=${encodeURIComponent(companyId)}`
  );
}

export function syncEngageComments(companyId: string) {
  return apiRequest<{ syncedCount: number; comments: CommentReplyDto[] }>(
    "/engage/sync",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ companyId }),
    }
  );
}

export function updateCommentDraft(commentId: string, draftReply: string) {
  return apiRequest<CommentReplyDto>(
    `/engage/comments/${encodeURIComponent(commentId)}`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ draftReply }),
    }
  );
}

export function approveCommentReply(commentId: string, draftReply?: string) {
  return apiRequest<CommentReplyDto>(
    `/engage/comments/${encodeURIComponent(commentId)}/approve`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(draftReply ? { draftReply } : {}),
    }
  );
}

export function ignoreCommentReply(commentId: string) {
  return apiRequest<CommentReplyDto>(
    `/engage/comments/${encodeURIComponent(commentId)}/ignore`,
    {
      method: "POST",
    }
  );
}

export function deleteEngageComment(commentId: string) {
  return apiRequest<{ deleted: boolean; id: string }>(
    `/engage/comments/${encodeURIComponent(commentId)}`,
    {
      method: "DELETE",
    }
  );
}

export function companyDtoToYouConfig(company: CompanyDto): YouConfigItem[] {
  const bp = company.brandProfile;
  const logoAsset = company.assets.find((a) => a.type === "logo");
  const driveAsset = company.assets.find((a) => a.type === "drive_link");
  const mediaFiles = company.assets
    .filter((a) => a.type === "image" || a.type === "video")
    .map((a) => a.filename || a.urlOrPath);

  const tones = Array.isArray(bp?.tone) ? (bp.tone as string[]) : ["Warm", "Confident"];
  const colors = Array.isArray(bp?.colors) ? (bp.colors as string[]) : ["#ff6b9d"];
  const channels = company.socialAccounts.length
    ? company.socialAccounts.map((sa) => sa.platform)
    : ["YouTube"];

  return [
    {
      ...INITIAL_YOU_CONFIG[0],
      key: "brand",
      done: Boolean(company.name),
      summary: `${company.name} · ${bp?.language || "English"}${tones[0] ? ` · ${tones[0]}` : ""}`,
      data: {
        brand: company.name,
        industry: company.industry || "",
        website: company.website || "",
        about: bp?.products || "",
        audience: bp?.audience || "",
        language: bp?.language || "English",
        tones,
        usp: bp?.usp || "",
      },
    },
    {
      ...INITIAL_YOU_CONFIG[1],
      key: "media",
      done: company.assets.length > 0,
      summary: driveAsset
        ? `Drive linked · ${mediaFiles.length} files`
        : `${mediaFiles.length} asset${mediaFiles.length === 1 ? "" : "s"}${logoAsset ? " · Logo" : ""}`,
      data: {
        driveLink: driveAsset?.urlOrPath || "",
        logoName: logoAsset?.filename || "",
        files: mediaFiles,
        brandColor: colors[0] || "#ff6b9d",
        watermark: bp?.watermark ?? true,
      },
    },
    {
      ...INITIAL_YOU_CONFIG[2],
      key: "schedule",
      done: Boolean(bp),
      summary: `${channels.join(", ")} · ${bp?.preferredTime || "18:00"} IST`,
      data: {
        channels,
        privacy: "Private first",
        time: bp?.preferredTime || "18:00",
        format: bp?.format || "9:16 Reels / Shorts",
        freq: bp?.postingFrequency || "3x / week",
        cta: bp?.cta || "",
      },
    },
    {
      ...INITIAL_YOU_CONFIG[3],
      key: "approval",
      done: Boolean(bp),
      summary: `${(bp?.videoGate || "Ask my OK first").includes("Ask") ? "OK required" : "Auto video"} · ${(bp?.voiceover || "AI Voice + Captions").split("+")[0].trim()}`,
      data: {
        videoGate: bp?.videoGate || "Ask my OK first",
        replyGate: bp?.replyGate || "AI drafts, I approve",
        voiceover: bp?.voiceover || "AI Voice + Captions",
        guard: bp?.guard || "",
      },
    },
  ];
}

export interface CalendarPostDto {
  id: string;
  status: PostDto["status"];
  topic: string | null;
  scheduledFor: string | null;
  createdAt: string;
}

export interface AnalyticsDto {
  total: number;
  byStatus: Record<string, number>;
  byChannel: Record<string, number>;
  totals: { views: number; likes: number; comments: number; shares: number };
  weekly: number[];
  measured: number;
}

export function getCalendar(companyId: string) {
  return apiRequest<CalendarPostDto[]>(`/posts/calendar?companyId=${encodeURIComponent(companyId)}`);
}

export function getAnalytics(companyId: string) {
  return apiRequest<AnalyticsDto>(`/posts/analytics?companyId=${encodeURIComponent(companyId)}`);
}

export interface AutofillDto {
  name: string;
  industry: string;
  about: string;
  usp: string;
  audience: string;
  products: string;
  color: string;
}

export function autofillCompany(website: string) {
  return apiRequest<AutofillDto>("/companies/autofill", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ website }),
  });
}

export function getAutopilotStatus() {
  return apiRequest<{ enabled: boolean; intervalMin: number }>("/autopilot/status");
}
