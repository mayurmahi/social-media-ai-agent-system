import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { AgentLogStatus, PostStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { PipelineRunnerService } from './pipeline-runner.service';
import {
  ApprovePostInput,
  GeneratePostInput,
  RejectPostInput,
  UpdateCaptionsInput,
} from './posts.schemas';

@Injectable()
export class PostsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly runner: PipelineRunnerService,
  ) {}

  async generatePost(input: GeneratePostInput) {
    const company = await this.prisma.company.findUnique({
      where: { id: input.companyId },
    });
    if (!company) {
      throw new NotFoundException(`Company ${input.companyId} not found`);
    }

    const post = await this.prisma.post.create({
      data: {
        companyId: input.companyId,
        status: PostStatus.planned,
        scheduledFor: input.scheduledFor ? new Date(input.scheduledFor) : null,
        topic: input.topicHint?.trim() || null,
        script: input.topicHint?.trim()
          ? ({ topicHint: input.topicHint.trim() } as Prisma.InputJsonValue)
          : undefined,
      },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });

    this.runner.enqueue(post.id);
    return post;
  }

  async listPosts(companyId?: string) {
    return this.prisma.post.findMany({
      where: companyId ? { companyId } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });
  }

  async calendar(companyId: string) {
    return this.prisma.post.findMany({
      where: { companyId },
      orderBy: { createdAt: 'desc' },
      take: 500,
      select: { id: true, status: true, topic: true, scheduledFor: true, createdAt: true },
    });
  }

  /** Numbers come only from our own rows; views etc. exist once the autopilot has fetched metrics. */
  async analytics(companyId: string) {
    const posts = await this.prisma.post.findMany({ where: { companyId } });
    const byStatus: Record<string, number> = {};
    const byChannel: Record<string, number> = {};
    const totals = { views: 0, likes: 0, comments: 0, shares: 0 };
    const weekly = [0, 0, 0, 0];
    let measured = 0;
    for (const p of posts) {
      byStatus[p.status] = (byStatus[p.status] || 0) + 1;
      if (p.status !== PostStatus.published) continue;
      for (const channel of Object.keys((p.publishedUrls as object) || {})) {
        byChannel[channel] = (byChannel[channel] || 0) + 1;
      }
      const age = Date.now() - (p.scheduledFor || p.createdAt).getTime();
      const week = Math.floor(Math.max(age, 0) / (7 * 86400_000));
      if (week < 4) weekly[3 - week] += 1;
      const m = (p.script as any)?.metrics;
      if (!m) continue;
      measured += 1;
      for (const k of Object.keys(totals) as (keyof typeof totals)[]) totals[k] += Number(m[k]) || 0;
    }
    return { total: posts.length, byStatus, byChannel, totals, weekly, measured };
  }

  async getPost(id: string) {
    const post = await this.prisma.post.findUnique({
      where: { id },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });
    if (!post) {
      throw new NotFoundException(`Post ${id} not found`);
    }
    return post;
  }

  async updateCaptions(id: string, input: UpdateCaptionsInput) {
    const post = await this.getPost(id);
    const scriptObj =
      post.script && typeof post.script === 'object' && !Array.isArray(post.script)
        ? (post.script as Record<string, any>)
        : {};

    const nextScript = scriptObj.copy
      ? {
          ...scriptObj,
          copy: {
            ...scriptObj.copy,
            captions: input.captions,
          },
        }
      : scriptObj;

    return this.prisma.post.update({
      where: { id },
      data: {
        captions: input.captions as Prisma.InputJsonValue,
        script: nextScript as Prisma.InputJsonValue,
      },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });
  }

  async approvePost(id: string, input: ApprovePostInput) {
    const existing = await this.getPost(id);
    if (
      existing.status === PostStatus.approved ||
      existing.status === PostStatus.publishing ||
      existing.status === PostStatus.published
    ) {
      return existing;
    }

    if (existing.status !== PostStatus.pending_approval) {
      throw new BadRequestException(
        `Post cannot be approved from status "${existing.status}"`,
      );
    }

    let scheduledDate: Date | null = null;
    if (input.publishMode === 'schedule') {
      if (!input.scheduledFor) {
        throw new BadRequestException(
          'Select a future date and time when scheduling a post',
        );
      }
      const parsed = new Date(input.scheduledFor);
      if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now() + 30_000) {
        throw new BadRequestException(
          'Scheduled time must be at least 1 minute in the future',
        );
      }
      scheduledDate = parsed;
    }

    const note =
      input.note?.trim() ||
      (scheduledDate
        ? `Approved & scheduled for ${scheduledDate.toISOString()}`
        : 'Approved for immediate publish');
    const claimed = await this.prisma.post.updateMany({
      where: {
        id,
        status: PostStatus.pending_approval,
      },
      data: {
        status: PostStatus.approved,
        scheduledFor: scheduledDate,
        approvalNote: note,
        rejectTarget: null,
        error: null,
      },
    });

    if (claimed.count === 0) {
      return this.getPost(id);
    }

    await this.prisma.agentLog.create({
      data: {
        postId: id,
        agent: 'HumanReview',
        input: { action: 'approve' } as Prisma.InputJsonValue,
        output: { action: 'approved', note } as Prisma.InputJsonValue,
        status: AgentLogStatus.completed,
      },
    });

    this.runner.enqueue(id);
    return this.getPost(id);
  }

  async rejectPost(id: string, input: RejectPostInput) {
    const post = await this.getPost(id);
    if (
      post.status === PostStatus.publishing ||
      post.status === PostStatus.published
    ) {
      throw new BadRequestException(
        `Cannot reject a post that is already ${post.status}`,
      );
    }

    const targetStatus =
      input.target === 'video_producer'
        ? PostStatus.written
        : PostStatus.planned;

    await this.prisma.agentLog.create({
      data: {
        postId: id,
        agent: 'HumanReview',
        input: {
          action: 'reject',
          target: input.target,
        } as Prisma.InputJsonValue,
        output: {
          action: 'rejected',
          target: input.target,
          feedback: input.feedback,
        } as Prisma.InputJsonValue,
        status: AgentLogStatus.skipped,
      },
    });

    const updated = await this.prisma.post.update({
      where: { id },
      data: {
        status: targetStatus,
        rejectTarget: input.target,
        approvalNote: input.feedback,
        error: null,
      },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });

    this.runner.enqueue(id);
    return updated;
  }

  async retryPost(id: string) {
    const post = await this.getPost(id);
    if (post.status !== PostStatus.failed) {
      throw new BadRequestException(
        `Only failed posts can be retried (current status: "${post.status}")`,
      );
    }

    if (post.externalPostId) {
      throw new BadRequestException(
        'Post already has a Zernio submission ID; cannot safely re-publish.',
      );
    }

    const failedLog = [...post.logs]
      .reverse()
      .find((l) => l.status === AgentLogStatus.failed);

    let nextStatus: PostStatus = PostStatus.planned;
    if (failedLog?.agent === 'Publisher') {
      nextStatus = PostStatus.approved;
    } else if (failedLog?.agent === 'VideoProducer') {
      nextStatus = PostStatus.written;
    } else if (failedLog?.agent === 'QA') {
      nextStatus = PostStatus.rendering;
    }

    const updated = await this.prisma.post.update({
      where: { id },
      data: {
        status: nextStatus,
        error: null,
        ...(nextStatus === PostStatus.approved ? { dispatchLockId: null } : {}),
      },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: { select: { id: true, name: true } },
      },
    });

    this.runner.enqueue(id);
    return updated;
  }
}
