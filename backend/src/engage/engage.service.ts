import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CommentReplyStatus } from '@prisma/client';
import { BrandIntakeAgent } from '../agents/brand-intake.agent';
import { EngageAgent } from '../agents/engage.agent';
import { redactSecrets } from '../common/all-exceptions.filter';
import { PrismaService } from '../database/prisma.service';
import { SocialPublisher } from '../publishing/social-publisher.interface';

@Injectable()
export class EngageService {
  private readonly logger = new Logger(EngageService.name);
  private readonly sendingLock = new Set<string>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly socialPublisher: SocialPublisher,
    private readonly brandIntake: BrandIntakeAgent,
    private readonly engageAgent: EngageAgent,
  ) {}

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
    const activePosts = inboxPosts.filter((p) => p.commentCount > 0);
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

        await this.prisma.commentReply.create({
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
