import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PostStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { EngageService } from '../engage/engage.service';
import { PipelineRunnerService } from '../orchestrator/pipeline-runner.service';
import { PostsService } from '../orchestrator/posts.service';
import { isSafeComment, shouldAutoApprove, upcomingSlots } from './autopilot.rules';

@Injectable()
export class AutopilotService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(AutopilotService.name);
  private timer?: NodeJS.Timeout;
  private busy = false;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly posts: PostsService,
    private readonly runner: PipelineRunnerService,
    private readonly engage: EngageService,
  ) {}

  onModuleInit() {
    if (this.config.get<string>('AUTOPILOT_ENABLED') !== 'true') return;
    const minutes = Number(this.config.get('AUTOPILOT_INTERVAL_MIN')) || 10;
    this.timer = setInterval(() => void this.tick(), minutes * 60_000);
    this.logger.log(`Autopilot ON, every ${minutes} min`);
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async tick() {
    if (this.busy) return;
    this.busy = true;
    try {
      const companies = await this.prisma.company.findMany({
        include: { brandProfile: true, socialAccounts: true },
      });
      for (const c of companies) {
        if (!c.brandProfile || !c.socialAccounts.length) continue;
        const { postingFrequency, preferredTime, videoGate, replyGate } = c.brandProfile;
        await this.safe(c.name, () => this.plan(c.id, postingFrequency, preferredTime));
        await this.safe(c.name, () => this.autoApprove(c.id, videoGate));
        await this.safe(c.name, () => this.comments(c.id, replyGate));
      }
    } finally {
      this.busy = false;
    }
  }

  private async safe(name: string, job: () => Promise<void>) {
    try {
      await job();
    } catch (err: any) {
      this.logger.warn(`${name}: ${err?.message || err}`);
    }
  }

  /** One new post per tick per company, to stay inside Groq free rate limits. */
  private async plan(companyId: string, freq: string, time: string) {
    for (const slot of upcomingSlots(freq, time)) {
      if (await this.prisma.post.findFirst({ where: { companyId, scheduledFor: slot } })) continue;
      const post = await this.prisma.post.create({
        data: { companyId, status: PostStatus.planned, scheduledFor: slot },
      });
      this.runner.enqueue(post.id);
      return;
    }
  }

  private async autoApprove(companyId: string, gate: string) {
    const pending = await this.prisma.post.findMany({
      where: { companyId, status: PostStatus.pending_approval, scheduledFor: { not: null } },
    });
    for (const p of pending) {
      const qaPassed = (p.script as any)?.qa?.passed === true;
      if (!shouldAutoApprove(gate, qaPassed, Date.now() - p.updatedAt.getTime())) continue;
      const future = p.scheduledFor!.getTime() > Date.now() + 120_000;
      await this.posts.approvePost(p.id, {
        publishMode: future ? 'schedule' : 'now',
        scheduledFor: future ? p.scheduledFor!.toISOString() : undefined,
        timezone: 'Asia/Kolkata',
        note: `Auto-approved (${gate})`,
      });
    }
  }

  private async comments(companyId: string, replyGate: string) {
    const { comments } = await this.engage.syncAndDraftComments(companyId);
    if (replyGate !== 'Auto-reply safe comments') return;
    for (const c of comments) {
      if (c.status === 'pending_approval' && isSafeComment(c.commentText)) {
        await this.engage.approveAndSend(c.id);
      }
    }
  }
}
