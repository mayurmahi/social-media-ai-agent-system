import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { AgentLogStatus, PostStatus, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import {
  BrandBriefSchema,
  CopywriterOutputSchema,
  StrategistOutputSchema,
  VideoProducerOutputSchema,
} from '../agents/agent.schemas';
import { BrandIntakeAgent } from '../agents/brand-intake.agent';
import { CopywriterAgent } from '../agents/copywriter.agent';
import { PublisherAgent } from '../agents/publisher.agent';
import { QaAgent } from '../agents/qa.agent';
import { StrategistAgent } from '../agents/strategist.agent';
import { VideoProducerAgent } from '../agents/video-producer.agent';
import { PrismaService } from '../database/prisma.service';
import { redactSecrets } from '../common/all-exceptions.filter';

@Injectable()
export class PipelineRunnerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PipelineRunnerService.name);
  private readonly activePosts = new Set<string>();
  private timer: NodeJS.Timeout | null = null;
  private scanning = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly brandIntake: BrandIntakeAgent,
    private readonly strategist: StrategistAgent,
    private readonly copywriter: CopywriterAgent,
    private readonly videoProducer: VideoProducerAgent,
    private readonly qa: QaAgent,
    private readonly publisher: PublisherAgent,
  ) {}

  onModuleInit() {
    if (
      process.env.NODE_ENV === 'test' ||
      process.env.DISABLE_PIPELINE_POLLER === 'true'
    ) {
      return;
    }
    this.timer = setInterval(() => {
      void this.pollPendingPosts();
    }, 2000);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  enqueue(postId: string) {
    setImmediate(() => {
      void this.processUntilPause(postId);
    });
  }

  async pollPendingPosts(): Promise<void> {
    if (this.scanning) return;
    this.scanning = true;
    try {
      const staleThreshold = new Date(Date.now() - 4000);
      const candidates = await this.prisma.post.findMany({
        where: {
          updatedAt: { lt: staleThreshold },
          logs: { none: { status: AgentLogStatus.started } },
          OR: [
            {
              status: {
                in: [
                  PostStatus.planned,
                  PostStatus.written,
                  PostStatus.rendering,
                ],
              },
            },
            {
              status: PostStatus.approved,
              dispatchLockId: null,
            },
          ],
        },
        orderBy: { createdAt: 'asc' },
        take: 5,
        select: { id: true },
      });

      for (const candidate of candidates) {
        if (!this.activePosts.has(candidate.id)) {
          void this.processUntilPause(candidate.id);
        }
      }
    } catch (err: any) {
      this.logger.error(`Poller error: ${err?.message || err}`);
    } finally {
      this.scanning = false;
    }
  }

  async processUntilPause(postId: string): Promise<void> {
    if (this.activePosts.has(postId)) return;
    this.activePosts.add(postId);
    try {
      // Max 8 transitions safety guard
      for (let i = 0; i < 8; i++) {
        const progressed = await this.processNextStep(postId);
        if (!progressed) break;
      }
    } finally {
      this.activePosts.delete(postId);
    }
  }

  async processNextStep(postId: string): Promise<boolean> {
    const post = await this.prisma.post.findUnique({
      where: { id: postId },
      include: {
        logs: { orderBy: { createdAt: 'asc' } },
        company: {
          include: { socialAccounts: true },
        },
      },
    });

    if (!post) return false;

    const lastRejectIdx = post.logs
      .map(
        (l) => l.agent === 'HumanReview' && l.status === AgentLogStatus.skipped,
      )
      .lastIndexOf(true);

    const completedLog = (agentName: string) =>
      [...post.logs]
        .reverse()
        .find(
          (l) => l.agent === agentName && l.status === AgentLogStatus.completed,
        );

    const completedInCycle = (agentName: string) =>
      [...post.logs]
        .slice(lastRejectIdx + 1)
        .reverse()
        .find(
          (l) => l.agent === agentName && l.status === AgentLogStatus.completed,
        );

    const scriptObj =
      post.script && typeof post.script === 'object' && !Array.isArray(post.script)
        ? (post.script as Record<string, any>)
        : {};

    if (post.status === PostStatus.planned) {
      const intakeLog = completedLog(this.brandIntake.name);
      if (!intakeLog) {
        const brief = await this.runLogged(
          post.id,
          this.brandIntake.name,
          { companyId: post.companyId },
          () => this.brandIntake.run(post.companyId),
        );
        if (!brief) return false;

        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            script: {
              ...scriptObj,
              brandBrief: brief,
            } as Prisma.InputJsonValue,
          },
        });
        return true;
      }

      const strategistLog = completedLog(this.strategist.name);
      if (!strategistLog) {
        const brief = BrandBriefSchema.parse(
          scriptObj.brandBrief ?? intakeLog.output,
        );
        const topicHint =
          typeof scriptObj.topicHint === 'string'
            ? scriptObj.topicHint
            : undefined;
        const strategy = await this.runLogged(
          post.id,
          this.strategist.name,
          { companyId: post.companyId, topicHint },
          () => this.strategist.run(brief, post.id, topicHint),
        );
        if (!strategy) return false;

        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            topic: strategy.topic,
            script: {
              ...scriptObj,
              brandBrief: brief,
              strategy,
            } as Prisma.InputJsonValue,
          },
        });
        return true;
      }

      const copywriterLog = completedInCycle(this.copywriter.name);
      if (!copywriterLog) {
        const brief = BrandBriefSchema.parse(
          scriptObj.brandBrief ?? intakeLog.output,
        );
        const strategy = StrategistOutputSchema.parse(
          scriptObj.strategy ?? strategistLog.output,
        );
        const copy = await this.runLogged(
          post.id,
          this.copywriter.name,
          { topic: strategy.topic, language: brief.language, tones: brief.tones },
          () =>
            this.copywriter.run({
              brandBrief: brief,
              strategy,
              feedback: post.approvalNote || undefined,
            }),
        );
        if (!copy) return false;

        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            status: PostStatus.written,
            script: {
              ...scriptObj,
              brandBrief: brief,
              strategy,
              copy,
            } as Prisma.InputJsonValue,
            captions: copy.captions as Prisma.InputJsonValue,
          },
        });
        return true;
      }

      return false;
    }

    if (post.status === PostStatus.written) {
      const brief = BrandBriefSchema.parse(
        scriptObj.brandBrief ??
          completedLog(this.brandIntake.name)?.output,
      );
      const copy = CopywriterOutputSchema.parse(
        scriptObj.copy ?? completedLog(this.copywriter.name)?.output,
      );

      const video = await this.runLogged(
        post.id,
        this.videoProducer.name,
        { postId: post.id, slidesCount: copy.slides.length },
        () =>
          this.videoProducer.run({
            companyId: post.companyId,
            postId: post.id,
            brandBrief: brief,
            copy,
            feedback:
              post.rejectTarget === 'video_producer'
                ? post.approvalNote || undefined
                : undefined,
          }),
      );
      if (!video) return false;

      await this.prisma.post.update({
        where: { id: post.id },
        data: {
          status: PostStatus.rendering,
          videoPath: video.videoPath,
          script: {
            ...scriptObj,
            video,
          } as Prisma.InputJsonValue,
        },
      });
      return true;
    }

    if (post.status === PostStatus.rendering) {
      const brief = BrandBriefSchema.parse(
        scriptObj.brandBrief ??
          completedLog(this.brandIntake.name)?.output,
      );
      const copy = CopywriterOutputSchema.parse(
        scriptObj.copy ?? completedLog(this.copywriter.name)?.output,
      );
      const video = VideoProducerOutputSchema.parse(
        scriptObj.video ?? completedLog(this.videoProducer.name)?.output,
      );

      const qaResult = await this.runLogged(
        post.id,
        this.qa.name,
        { postId: post.id, title: copy.title },
        () =>
          this.qa.run({
            brandBrief: brief,
            copy,
            video,
          }),
      );
      if (!qaResult) return false;

      await this.prisma.post.update({
        where: { id: post.id },
        data: {
          status: PostStatus.pending_approval,
          rejectTarget: null,
          script: {
            ...scriptObj,
            qa: qaResult,
          } as Prisma.InputJsonValue,
        },
      });
      return false;
    }

    if (
      post.status === PostStatus.approved &&
      !post.externalPostId &&
      !completedInCycle(this.publisher.name)
    ) {
      const copy = CopywriterOutputSchema.parse(
        scriptObj.copy ?? completedLog(this.copywriter.name)?.output,
      );
      const platforms = post.company.socialAccounts.map((a) => a.platform);
      const lockId = post.dispatchLockId || randomUUID();

      const claimed = await this.prisma.post.updateMany({
        where: {
          id: post.id,
          status: PostStatus.approved,
        },
        data: {
          status: PostStatus.publishing,
          dispatchLockId: lockId,
        },
      });
      if (claimed.count === 0) return false;

      const pubResult = await this.runLogged(
        post.id,
        this.publisher.name,
        { postId: post.id, platforms, dispatchLockId: lockId },
        () =>
          this.publisher.run({
            companyId: post.companyId,
            postId: post.id,
            topic: post.topic,
            copy,
            videoPath: post.videoPath,
            connectedPlatforms: platforms,
            scheduledFor: post.scheduledFor
              ? post.scheduledFor.toISOString()
              : null,
          }),
      );
      if (!pubResult) return false;

      if (pubResult.mode === 'zernio_live') {
        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            status: PostStatus.published,
            externalPostId: pubResult.externalPostId,
            publishedUrls: pubResult.publishedUrls as Prisma.InputJsonValue,
            error: null,
          },
        });
      } else {
        await this.prisma.post.update({
          where: { id: post.id },
          data: {
            status: PostStatus.approved,
            dispatchLockId: null,
          },
        });
      }
      return false;
    }

    return false;
  }

  private async runLogged<T>(
    postId: string,
    agent: string,
    input: Record<string, unknown>,
    fn: () => Promise<T>,
  ): Promise<T | null> {
    const start = Date.now();
    const logRow = await this.prisma.agentLog.create({
      data: {
        postId,
        agent,
        input: input as Prisma.InputJsonValue,
        status: AgentLogStatus.started,
      },
    });

    try {
      const output = await fn();
      await this.prisma.agentLog.update({
        where: { id: logRow.id },
        data: {
          output: output as unknown as Prisma.InputJsonValue,
          status: AgentLogStatus.completed,
          durationMs: Date.now() - start,
        },
      });
      return output;
    } catch (err: any) {
      const msg = redactSecrets(err?.message || `${agent} failed`);
      this.logger.error(`Agent ${agent} failed on post ${postId}: ${msg}`);
      await this.prisma.agentLog.update({
        where: { id: logRow.id },
        data: {
          status: AgentLogStatus.failed,
          error: msg,
          durationMs: Date.now() - start,
        },
      });
      await this.prisma.post.update({
        where: { id: postId },
        data: {
          status: PostStatus.failed,
          error: `${agent}: ${msg}`,
        },
      });
      return null;
    }
  }
}
