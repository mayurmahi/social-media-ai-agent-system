export interface ConnectedSocialAccountDto {
  id: string;
  companyId: string;
  platform: string;
  provider: string;
  externalProfileId: string | null;
  externalAccountId: string;
  accountName: string | null;
  status: string;
}

export interface PublishPostPayload {
  postId: string;
  topic: string | null;
  title?: string;
  captions: {
    youtube?: string;
    instagram?: string;
    linkedin?: string;
  };
  videoPath: string | null;
  scheduledFor?: string | null;
  timezone?: string;
}

export interface PublishPostResult {
  mode: 'step3_stub' | 'zernio_live';
  readyPlatforms: string[];
  externalPostId: string | null;
  publishedUrls: Record<string, string>;
  message: string;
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

export interface InboxPostSummary {
  id: string;
  accountId: string;
  platform: string;
  content: string;
  permalink: string | null;
  commentCount: number;
}

export interface InboxCommentItem {
  id: string;
  message: string;
  createdTime: string | null;
  authorId: string | null;
  authorName: string;
  authorPicture: string | null;
  isOwner: boolean;
  platform: string;
  url: string | null;
  replyCount: number;
  canReply: boolean;
}

export abstract class SocialPublisher {
  abstract ensureProfile(companyId: string, companyName: string): Promise<string>;

  abstract createConnectLink(
    companyId: string,
    platform: string,
    redirectUrl?: string,
  ): Promise<{ authUrl: string; profileId: string }>;

  abstract listAccounts(companyId: string): Promise<ConnectedSocialAccountDto[]>;

  abstract publish(
    companyId: string,
    payload: PublishPostPayload,
  ): Promise<PublishPostResult>;

  abstract getStatus(externalPostId: string): Promise<{
    status: string;
    publishedUrls: Record<string, string>;
    error?: string;
  }>;

  abstract getMonthlyUsage(): Promise<UsageQuotaDto>;

  abstract listInboxPostsWithComments(
    profileId: string,
  ): Promise<InboxPostSummary[]>;

  abstract getPostComments(
    externalPostId: string,
    externalAccountId: string,
  ): Promise<InboxCommentItem[]>;

  abstract replyToComment(
    externalPostId: string,
    externalAccountId: string,
    externalCommentId: string,
    message: string,
  ): Promise<{ externalReplyId: string | null }>;

  abstract getPostMetrics(externalPostId: string): Promise<Record<string, number> | null>;

  abstract verifyWebhookSignature(
    rawBody: Buffer | string,
    headers: Record<string, string | string[] | undefined>,
  ): boolean;
}
