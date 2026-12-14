import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosRequestConfig } from 'axios';
import * as crypto from 'node:crypto';
import * as path from 'node:path';
import { PrismaService } from '../database/prisma.service';
import { StorageService } from '../media/storage.service';
import {
  ConnectedSocialAccountDto,
  InboxCommentItem,
  InboxPostSummary,
  PublishPostPayload,
  PublishPostResult,
  SocialPublisher,
  UsageQuotaDto,
} from './social-publisher.interface';

const ZERNIO_BASE_URL = 'https://zernio.com/api/v1';

interface ZernioProfile {
  _id: string;
  name?: string;
  externalId?: string | null;
}

interface ZernioAccount {
  _id?: string;
  id?: string;
  platform: string;
  username?: string;
  displayName?: string;
  profileId?: string | { _id?: string; name?: string; externalId?: string };
  isActive?: boolean;
}

@Injectable()
export class ZernioPublisher extends SocialPublisher {
  private readonly logger = new Logger(ZernioPublisher.name);

  constructor(
    private readonly configService: ConfigService,
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {
    super();
  }

  private getApiKey(): string {
    const key = this.configService.get<string>('ZERNIO_API_KEY')?.trim();
    if (!key) {
      throw new BadRequestException(
        'ZERNIO_API_KEY is missing in backend/.env. Add your Zernio API key to enable social connections and publishing.',
      );
    }
    return key;
  }

  private async requestWithBackoff<T>(
    config: AxiosRequestConfig,
    retries = 2,
  ): Promise<T> {
    const apiKey = this.getApiKey();
    let lastErr: any;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const res = await axios.request<T>({
          baseURL: ZERNIO_BASE_URL,
          timeout: 30000,
          ...config,
          headers: {
            Authorization: `Bearer ${apiKey}`,
            ...(config.headers || {}),
          },
        });
        return res.data;
      } catch (err: any) {
        lastErr = err;
        const status = err?.response?.status as number | undefined;
        const retryable =
          !status || status === 429 || (status >= 500 && status <= 599);
        if (!retryable || attempt === retries) {
          const msg =
            err?.response?.data?.message ||
            err?.response?.data?.error ||
            err?.message ||
            'Zernio request failed';
          throw new Error(`Zernio API error${status ? ` (${status})` : ''}: ${msg}`);
        }
        const delayMs = 700 * Math.pow(2, attempt);
        this.logger.warn(
          `Zernio transient error (${status || err?.code}). Retrying in ${delayMs}ms...`,
        );
        await new Promise((r) => setTimeout(r, delayMs));
      }
    }

    throw lastErr;
  }

  async ensureProfile(companyId: string, companyName: string): Promise<string> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }
    if (company.zernioProfileId) {
      return company.zernioProfileId;
    }

    const existingList = await this.requestWithBackoff<{
      profiles?: ZernioProfile[];
    }>({ method: 'GET', url: '/profiles' });

    const matched = (existingList.profiles || []).find(
      (p) => p.externalId === companyId,
    );
    if (matched?._id) {
      await this.prisma.company.update({
        where: { id: companyId },
        data: { zernioProfileId: matched._id },
      });
      return matched._id;
    }

    const created = await this.requestWithBackoff<
      { profile?: ZernioProfile; _id?: string }
    >({
      method: 'POST',
      url: '/profiles',
      data: {
        name: companyName || company.name,
        externalId: companyId,
      },
    });

    const profileId = created.profile?._id || created._id;
    if (!profileId) {
      throw new Error('Zernio /profiles did not return a profile ID');
    }

    await this.prisma.company.update({
      where: { id: companyId },
      data: { zernioProfileId: profileId },
    });

    return profileId;
  }

  async createConnectLink(
    companyId: string,
    platform: string,
    redirectUrl?: string,
  ): Promise<{ authUrl: string; profileId: string }> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }

    const cleanPlatform = platform.trim().toLowerCase();
    const allowed = ['youtube', 'instagram', 'linkedin', 'facebook'];
    if (!allowed.includes(cleanPlatform)) {
      throw new BadRequestException(
        `Unsupported platform "${platform}". Use one of: ${allowed.join(', ')}`,
      );
    }

    const profileId = await this.ensureProfile(companyId, company.name);
    const port = this.configService.get<string>('PORT') || '4000';
    const backendBase =
      this.configService.get<string>('BACKEND_PUBLIC_URL')?.trim() ||
      `http://localhost:${port}`;
    const callbackUrl =
      redirectUrl ||
      `${backendBase}/api/social/callback?companyId=${encodeURIComponent(
        companyId,
      )}&platform=${encodeURIComponent(cleanPlatform)}`;

    const res = await this.requestWithBackoff<{ authUrl?: string; url?: string }>({
      method: 'GET',
      url: `/connect/${encodeURIComponent(cleanPlatform)}`,
      params: {
        profileId,
        redirect_url: callbackUrl,
      },
    });

    const authUrl = res.authUrl || res.url;
    if (!authUrl) {
      throw new Error(`Zernio /connect/${cleanPlatform} did not return authUrl`);
    }

    return { authUrl, profileId };
  }

  async listAccounts(companyId: string): Promise<ConnectedSocialAccountDto[]> {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }

    const apiKey = this.configService.get<string>('ZERNIO_API_KEY')?.trim();
    if (!apiKey || !company.zernioProfileId) {
      return this.prisma.socialAccount.findMany({
        where: { companyId },
        orderBy: { createdAt: 'asc' },
      });
    }

    const res = await this.requestWithBackoff<{ accounts?: ZernioAccount[] }>({
      method: 'GET',
      url: '/accounts',
      params: { profileId: company.zernioProfileId },
    });

    const remoteAccounts = (res.accounts || []).filter((a) =>
      Boolean(a._id || a.id),
    );
    const activeExternalIds: string[] = [];

    for (const remote of remoteAccounts) {
      const extId = String(remote._id || remote.id);
      activeExternalIds.push(extId);
      const platform = String(remote.platform || 'unknown').toLowerCase();
      const accountName = remote.displayName || remote.username || platform;
      const status = remote.isActive === false ? 'disconnected' : 'connected';

      const resolvedProfileId =
        typeof remote.profileId === 'string'
          ? remote.profileId
          : remote.profileId?._id || company.zernioProfileId || null;

      await this.prisma.socialAccount.upsert({
        where: {
          companyId_platform_externalAccountId: {
            companyId,
            platform,
            externalAccountId: extId,
          },
        },
        update: {
          externalProfileId: resolvedProfileId,
          accountName,
          status,
        },
        create: {
          companyId,
          platform,
          provider: 'zernio',
          externalProfileId: resolvedProfileId,
          externalAccountId: extId,
          accountName,
          status,
        },
      });
    }

    // Mark stale connected DB accounts as disconnected if no longer returned
    if (remoteAccounts.length > 0) {
      await this.prisma.socialAccount.updateMany({
        where: {
          companyId,
          provider: 'zernio',
          externalAccountId: { notIn: activeExternalIds },
        },
        data: { status: 'disconnected' },
      });
    } else {
      await this.prisma.socialAccount.updateMany({
        where: { companyId, provider: 'zernio' },
        data: { status: 'disconnected' },
      });
    }

    return this.prisma.socialAccount.findMany({
      where: { companyId },
      orderBy: { createdAt: 'asc' },
    });
  }

  async getPostMetrics(externalPostId: string) {
    const data = await this.requestWithBackoff<any>({
      method: 'GET',
      url: '/analytics',
      params: { postId: externalPostId },
    });
    const a = data?.analytics;
    if (!a) return null;
    return {
      views: Number(a.views || a.impressions || 0),
      likes: Number(a.likes || 0),
      comments: Number(a.comments || 0),
      shares: Number(a.shares || 0),
    };
  }

  async getMonthlyUsage(): Promise<UsageQuotaDto> {
    const startOfMonth = new Date();
    startOfMonth.setUTCDate(1);
    startOfMonth.setUTCHours(0, 0, 0, 0);

    const monthCount = await this.prisma.post.count({
      where: {
        status: 'published',
        updatedAt: { gte: startOfMonth },
      },
    });

    const rawLimit = this.configService.get<string>('MONTHLY_POST_LIMIT');
    const configuredLimit =
      rawLimit !== undefined && rawLimit.trim() !== ''
        ? Number(rawLimit)
        : 100;
    let effectiveLimit =
      Number.isFinite(configuredLimit) && configuredLimit >= 0
        ? configuredLimit
        : 100;
    let planName = 'Free / 100 cap';
    let connectedAccounts = await this.prisma.socialAccount.count({
      where: { status: 'connected' },
    });

    if (this.configService.get<string>('ZERNIO_API_KEY')?.trim()) {
      try {
        const stats = await this.requestWithBackoff<{
          planName?: string;
          limits?: { uploads?: number };
          usage?: { connectedAccounts?: number };
        }>(
          {
            method: 'GET',
            url: '/usage-stats',
          },
          0,
        );
        if (stats.planName) planName = stats.planName;
        if (
          typeof stats.limits?.uploads === 'number' &&
          stats.limits.uploads > 0
        ) {
          effectiveLimit = Math.min(effectiveLimit, stats.limits.uploads);
        }
        if (typeof stats.usage?.connectedAccounts === 'number') {
          connectedAccounts = stats.usage.connectedAccounts;
        }
      } catch {
        // fallback cleanly to local count if Zernio stats unreachable
      }
    }

    const remaining = Math.max(0, effectiveLimit - monthCount);
    const nearLimit = monthCount >= Math.floor(effectiveLimit * 0.9);
    const blocked = monthCount >= effectiveLimit;

    return {
      monthCount,
      limit: effectiveLimit,
      remaining,
      nearLimit,
      blocked,
      planName,
      connectedAccounts,
    };
  }

  private async uploadVideoToZernio(
    companyId: string,
    videoPath: string,
  ): Promise<string> {
    const filename = path.basename(videoPath);
    const buffer = await this.storage.readFile(companyId, filename);

    const presign = await this.requestWithBackoff<{
      uploadUrl?: string;
      publicUrl?: string;
    }>({
      method: 'POST',
      url: '/media/presign',
      data: {
        filename,
        contentType: 'video/mp4',
      },
    });

    if (!presign.uploadUrl || !presign.publicUrl) {
      throw new Error(
        'Zernio /media/presign did not return uploadUrl and publicUrl',
      );
    }

    await axios.put(presign.uploadUrl, buffer, {
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(buffer.length),
      },
      maxBodyLength: Infinity,
      maxContentLength: Infinity,
      timeout: 60000,
    });

    return presign.publicUrl;
  }

  async publish(
    companyId: string,
    payload: PublishPostPayload,
  ): Promise<PublishPostResult> {
    const usage = await this.getMonthlyUsage();
    if (usage.blocked) {
      throw new Error(
        `Monthly post limit reached (${usage.monthCount}/${usage.limit}). Blocked to stay within quota — increase MONTHLY_POST_LIMIT or wait for next month.`,
      );
    }
    if (usage.nearLimit) {
      this.logger.warn(
        `Post quota warning: ${usage.monthCount}/${usage.limit} used this month.`,
      );
    }

    let accounts = await this.listAccounts(companyId);
    accounts = accounts.filter((a) => a.status === 'connected');
    if (accounts.length === 0) {
      throw new Error(
        'No connected Zernio social accounts found for this company. Open "Channels & Schedule" and connect YouTube, Instagram, or LinkedIn first.',
      );
    }

    const mediaItems: Array<{ type: 'video'; url: string }> = [];
    if (payload.videoPath) {
      const publicVideoUrl = await this.uploadVideoToZernio(
        companyId,
        payload.videoPath,
      );
      mediaItems.push({ type: 'video', url: publicVideoUrl });
    }

    let defaultContent =
      payload.captions.youtube ||
      payload.captions.instagram ||
      payload.captions.linkedin ||
      payload.topic ||
      '';
    if (!defaultContent) {
      const company = await this.prisma.company.findUnique({
        where: { id: companyId },
        select: { name: true },
      });
      defaultContent = `New post from ${company?.name || 'our team'}`;
    }

    const platformsPayload = accounts.map((acc) => {
      const key = acc.platform.toLowerCase();
      const platformCaption =
        (key === 'youtube'
          ? payload.captions.youtube
          : key === 'instagram'
            ? payload.captions.instagram
            : key === 'linkedin'
              ? payload.captions.linkedin
              : undefined) || defaultContent;

      return {
        platform: key,
        accountId: acc.externalAccountId,
        customContent: platformCaption,
        ...(key === 'youtube'
          ? {
            platformSpecificData: {
              title: (payload.title || payload.topic || 'Shorts Video').slice(
                0,
                100,
              ),
            },
          }
          : {}),
      };
    });

    const isScheduled = Boolean(
      payload.scheduledFor &&
      new Date(payload.scheduledFor).getTime() > Date.now(),
    );

    const response = await this.requestWithBackoff<{
      post?: {
        _id?: string;
        id?: string;
        status?: string;
        platforms?: Array<{
          platform?: string;
          status?: string;
          platformPostUrl?: string;
          error?: string;
        }>;
      };
      _id?: string;
    }>({
      method: 'POST',
      url: '/posts',
      data: {
        content: defaultContent,
        ...(mediaItems.length > 0 ? { mediaItems } : {}),
        platforms: platformsPayload,
        ...(isScheduled
          ? {
            scheduledFor: payload.scheduledFor,
            timezone: payload.timezone || 'Asia/Kolkata',
          }
          : { publishNow: true }),
      },
    });

    const created = response.post;
    const externalPostId = created?._id || created?.id || response._id || null;
    const publishedUrls: Record<string, string> = {};
    const errors: string[] = [];

    for (const p of created?.platforms || []) {
      const pName = (p.platform || '').toLowerCase();
      if (p.platformPostUrl && pName) {
        publishedUrls[pName] = p.platformPostUrl;
      }
      if (p.status === 'failed' && p.error) {
        errors.push(`${pName}: ${p.error}`);
      }
    }

    if (created?.status === 'failed' || (errors.length > 0 && Object.keys(publishedUrls).length === 0)) {
      throw new Error(errors.join('; ') || 'Zernio post publish failed');
    }

    const readyPlatforms = accounts.map((a) => a.platform);
    return {
      mode: 'zernio_live',
      readyPlatforms,
      externalPostId,
      publishedUrls,
      message: isScheduled
        ? `Scheduled via Zernio for ${payload.scheduledFor} (${readyPlatforms.join(', ')})`
        : Object.keys(publishedUrls).length > 0
          ? `Published via Zernio to ${Object.keys(publishedUrls).join(', ')}`
          : `Submitted immediately to Zernio (${readyPlatforms.join(', ')})`,
    };
  }

  async getStatus(externalPostId: string): Promise<{
    status: string;
    publishedUrls: Record<string, string>;
    error?: string;
  }> {
    const res = await this.requestWithBackoff<{
      post?: {
        status?: string;
        platforms?: Array<{
          platform?: string;
          status?: string;
          platformPostUrl?: string;
          error?: string;
        }>;
      };
    }>({
      method: 'GET',
      url: `/posts/${encodeURIComponent(externalPostId)}`,
    });

    const publishedUrls: Record<string, string> = {};
    const errors: string[] = [];
    for (const p of res.post?.platforms || []) {
      const pName = (p.platform || '').toLowerCase();
      if (p.platformPostUrl && pName) publishedUrls[pName] = p.platformPostUrl;
      if (p.error) errors.push(`${pName}: ${p.error}`);
    }

    return {
      status: res.post?.status || 'unknown',
      publishedUrls,
      error: errors.length ? errors.join('; ') : undefined,
    };
  }

  async listInboxPostsWithComments(
    profileId: string,
  ): Promise<InboxPostSummary[]> {
    const res = await this.requestWithBackoff<{
      data?: Array<{
        id?: string;
        accountId?: string;
        platform?: string;
        content?: string;
        permalink?: string;
        commentCount?: number;
      }>;
    }>({
      method: 'GET',
      url: '/inbox/comments',
      params: { profileId },
    });

    return (res.data || [])
      .filter((item) => Boolean(item.id && item.accountId))
      .map((item) => ({
        id: String(item.id),
        accountId: String(item.accountId),
        platform: String(item.platform || 'youtube').toLowerCase(),
        content: String(item.content || ''),
        permalink: item.permalink ? String(item.permalink) : null,
        commentCount: Number(item.commentCount || 0),
      }));
  }

  async getPostComments(
    externalPostId: string,
    externalAccountId: string,
  ): Promise<InboxCommentItem[]> {
    const res = await this.requestWithBackoff<{
      comments?: Array<{
        id?: string;
        message?: string;
        createdTime?: string;
        from?: {
          id?: string;
          name?: string;
          picture?: string;
          isOwner?: boolean;
        };
        platform?: string;
        url?: string;
        replyCount?: number;
        replies?: unknown[];
        canReply?: boolean;
      }>;
    }>({
      method: 'GET',
      url: `/inbox/comments/${encodeURIComponent(externalPostId)}`,
      params: { accountId: externalAccountId },
    });

    return (res.comments || [])
      .filter((c) => Boolean(c.id && c.message))
      .map((c) => {
        const repliesArrLen = Array.isArray(c.replies) ? c.replies.length : 0;
        return {
          id: String(c.id),
          message: String(c.message),
          createdTime: c.createdTime ? String(c.createdTime) : null,
          authorId: c.from?.id ? String(c.from.id) : null,
          authorName: String(c.from?.name || 'Viewer'),
          authorPicture: c.from?.picture ? String(c.from.picture) : null,
          isOwner: Boolean(c.from?.isOwner),
          platform: String(c.platform || 'youtube').toLowerCase(),
          url: c.url ? String(c.url) : null,
          replyCount: Math.max(Number(c.replyCount || 0), repliesArrLen),
          canReply: c.canReply !== false,
        };
      });
  }

  async replyToComment(
    externalPostId: string,
    externalAccountId: string,
    externalCommentId: string,
    message: string,
  ): Promise<{ externalReplyId: string | null }> {
    const res = await this.requestWithBackoff<{
      comment?: { id?: string; _id?: string };
      reply?: { id?: string; _id?: string };
      data?: { id?: string; _id?: string };
      id?: string;
    }>({
      method: 'POST',
      url: `/inbox/comments/${encodeURIComponent(externalPostId)}`,
      data: {
        accountId: externalAccountId,
        commentId: externalCommentId,
        message,
      },
    });

    const replyId =
      res.reply?.id ||
      res.reply?._id ||
      res.comment?.id ||
      res.comment?._id ||
      res.data?.id ||
      res.data?._id ||
      res.id ||
      `sent_${Date.now()}`;

    return { externalReplyId: String(replyId) };
  }

  verifyWebhookSignature(
    rawBody: Buffer | string,
    headers: Record<string, string | string[] | undefined>,
  ): boolean {
    const secret = this.configService.get<string>('ZERNIO_WEBHOOK_SECRET')?.trim();
    if (!secret) {
      this.logger.warn(
        'Webhook rejected: ZERNIO_WEBHOOK_SECRET is not set. Set it in backend/.env to accept webhooks.',
      );
      return false;
    }

    const bodyStr = Buffer.isBuffer(rawBody)
      ? rawBody.toString('utf8')
      : String(rawBody || '');

    const readHeader = (name: string): string | undefined => {
      const val = headers[name.toLowerCase()] ?? headers[name];
      return Array.isArray(val) ? val[0] : val;
    };

    const xSig = readHeader('x-zernio-signature');
    if (xSig) {
      const cleanedSig = xSig.replace(/^sha256=/i, '').trim();
      const expectedHex = crypto
        .createHmac('sha256', secret)
        .update(bodyStr)
        .digest('hex');
      try {
        const a = Buffer.from(cleanedSig, 'utf8');
        const b = Buffer.from(expectedHex, 'utf8');
        if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
          return true;
        }
      } catch {
        // check Standard Webhooks headers below
      }
    }

    const whId = readHeader('webhook-id');
    const whTs = readHeader('webhook-timestamp');
    const whSig = readHeader('webhook-signature');
    if (whId && whTs && whSig) {
      const keyBytes = secret.startsWith('whsec_')
        ? Buffer.from(secret.slice(6), 'base64')
        : Buffer.from(secret, 'utf8');
      const signedContent = `${whId}.${whTs}.${bodyStr}`;
      const expectedB64 = crypto
        .createHmac('sha256', keyBytes)
        .update(signedContent)
        .digest('base64');

      const sigTokens = whSig.split(/\s+/);
      for (const token of sigTokens) {
        const parts = token.split(',');
        const candidate = parts.length === 2 ? parts[1] : parts[0];
        try {
          const a = Buffer.from(candidate, 'utf8');
          const b = Buffer.from(expectedB64, 'utf8');
          if (a.length === b.length && crypto.timingSafeEqual(a, b)) {
            return true;
          }
        } catch {
          // try next signature
        }
      }
    }

    return false;
  }
}
