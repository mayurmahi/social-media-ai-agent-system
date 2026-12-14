import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { CommentReplyStatus } from '@prisma/client';
import { BrandIntakeAgent } from '../agents/brand-intake.agent';
import { EngageAgent } from '../agents/engage.agent';
import { redactSecrets } from '../common/all-exceptions.filter';
import { PrismaService } from '../database/prisma.service';
import { SocialPublisher } from '../publishing/social-publisher.interface';

@Injectable()
export class EngageService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EngageService.name);
  private readonly sendingLock = new Set<string>();
  private syncTimer: NodeJS.Timeout | null = null;
  private syncingAll = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly socialPublisher: SocialPublisher,
    private readonly brandIntake: BrandIntakeAgent,
    private readonly engageAgent: EngageAgent,
  ) { }

  onModuleInit() {
    if (
      process.env.NODE_ENV === 'test' ||
      process.env.DISABLE_ENGAGE_POLLER === 'true'
    ) {
      return;
    }
    const intervalMs = 3 * 60 * 1000;
    this.syncTimer = setInterval(() => {
      void this.syncAllCompanies();
    }, intervalMs);
    this.logger.log('Engage auto-sync enabled (every 3 minutes, auto-reply ON)');
  }

  onModuleDestroy() {
    if (this.syncTimer) {
      clearInterval(this.syncTimer);
      this.syncTimer = null;
    }
  }

  async syncAllCompanies(): Promise<void> {
    if (this.syncingAll) return;
    this.syncingAll = true;
    try {
      const companies = await this.prisma.company.findMany({
        where: { zernioProfileId: { not: null } },
        select: { id: true, name: true },
      });
      for (const co of companies) {
        try {
          const res = await this.syncAndDraftComments(co.id);
          if (res.syncedCount > 0) {
            this.logger.log(
              `Auto-synced & auto-replied ${res.syncedCount} comment(s) for ${co.name}`,
            );
          }
        } catch (err: any) {
          this.logger.warn(
            `Auto-sync failed for ${co.name}: ${redactSecrets(err?.message || 'error')}`,
          );
        }
      }
    } finally {
      this.syncingAll = false;
    }
  }

  async listComments(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }

    return this.prisma.commentReply.findMany({
      where: { companyId },
      orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
    });
  }

  async syncAndDraftComments(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${companyId} not found`);
    }

    if (!company.zernioProfileId) {
      return {
        syncedCount: 0,
        comments: await this.listComments(companyId),
      };
    }

    const inboxPosts = await this.socialPublisher.listInboxPostsWithComments(
      company.zernioProfileId,
    );
    // Zernio's commentCount can lag, so check recent videos even when it says 0.
    const activePosts = inboxPosts.slice(0, 20);
    if (activePosts.length === 0) {
      return {
        syncedCount: 0,
        comments: await this.listComments(companyId),
      };
    }

    const brandBrief = await this.brandIntake.run(companyId);
    let syncedCount = 0;

    for (const post of activePosts) {
      const comments = await this.socialPublisher.getPostComments(
        post.id,
        post.accountId,
      );

      for (const c of comments) {
        if (c.isOwner || c.replyCount > 0 || !c.canReply) {
          continue;
        }

        const existing = await this.prisma.commentReply.findUnique({
          where: { externalCommentId: c.id },
        });
        if (existing) {
          continue;
        }

        const draft = await this.engageAgent.run({
          brandBrief,
          platform: c.platform || post.platform,
          postContext: post.content,
          authorName: c.authorName,
          commentText: c.message,
        });

        const created = await this.prisma.commentReply.create({
          data: {
            companyId,
            externalAccountId: post.accountId,
            externalPostId: post.id,
            externalCommentId: c.id,
            platform: c.platform || post.platform,
            postTitle: post.content.split('\n')[0]?.slice(0, 120) || null,
            authorName: c.authorName,
            authorPicture: c.authorPicture,
            commentText: c.message,
            commentUrl: c.url || post.permalink,
            draftReply: draft.reply,
            status: CommentReplyStatus.pending_approval,
          },
        });
        syncedCount += 1;

        try {
          await this.approveAndSend(created.id);
        } catch (err: any) {
          this.logger.warn(
            `Auto-reply failed for comment ${created.id}: ${redactSecrets(err?.message || 'error')}`,
          );
        }
      }
    }

    return {
      syncedCount,
      comments: await this.listComments(companyId),
    };
  }

  async updateDraft(commentId: string, draftReply: string) {
    const existing = await this.prisma.commentReply.findUnique({
      where: { id: commentId },
    });
    if (!existing) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }
    if (existing.status === CommentReplyStatus.replied) {
      throw new BadRequestException(
        'Cannot edit a comment reply that has already been sent',
      );
    }

    return this.prisma.commentReply.update({
      where: { id: commentId },
      data: { draftReply: draftReply.trim() },
    });
  }

  async ignoreComment(commentId: string) {
    const existing = await this.prisma.commentReply.findUnique({
      where: { id: commentId },
    });
    if (!existing) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }
    if (existing.status === CommentReplyStatus.replied) {
      return existing;
    }

    return this.prisma.commentReply.update({
      where: { id: commentId },
      data: { status: CommentReplyStatus.ignored },
    });
  }

  async approveAndSend(commentId: string, editedDraft?: string) {
    const existing = await this.prisma.commentReply.findUnique({
      where: { id: commentId },
    });
    if (!existing) {
      throw new NotFoundException(`Comment ${commentId} not found`);
    }

    // Strict idempotency guard: never reply twice to the same comment
    if (
      existing.status === CommentReplyStatus.replied ||
      Boolean(existing.externalReplyId)
    ) {
      return existing;
    }

    if (this.sendingLock.has(commentId)) {
      throw new BadRequestException('Reply is already being sent');
    }

    const messageToSend = (editedDraft?.trim() || existing.draftReply).trim();
    if (!messageToSend) {
      throw new BadRequestException('Reply text cannot be empty');
    }

    this.sendingLock.add(commentId);
    try {
      const result = await this.socialPublisher.replyToComment(
        existing.externalPostId,
        existing.externalAccountId,
        existing.externalCommentId,
        messageToSend,
      );

      return await this.prisma.commentReply.update({
        where: { id: commentId },
        data: {
          draftReply: messageToSend,
          status: CommentReplyStatus.replied,
          externalReplyId: result.externalReplyId || `sent_${Date.now()}`,
          repliedAt: new Date(),
          error: null,
        },
      });
    } catch (err: any) {
      const msg = redactSecrets(err?.message || 'Failed to send reply');
      this.logger.error(`Reply failed for comment ${commentId}: ${msg}`);
      await this.prisma.commentReply.update({
        where: { id: commentId },
        data: {
          status: CommentReplyStatus.failed,
          error: msg,
        },
      });
      throw new BadRequestException(msg);
    } finally {
      this.sendingLock.delete(commentId);
    }
  }
}
