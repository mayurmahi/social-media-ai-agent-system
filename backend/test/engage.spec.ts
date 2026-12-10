import { afterAll, describe, expect, it, vi } from 'vitest';
import { CommentReplyStatus, PrismaClient } from '@prisma/client';
import { BrandIntakeAgent } from '../src/agents/brand-intake.agent';
import { EngageAgent } from '../src/agents/engage.agent';
import { GroqClientService } from '../src/agents/groq-client.service';
import { EngageService } from '../src/engage/engage.service';

const prisma = new PrismaClient();

describe('Agent 6 Engage Service (Sync, AI Draft, Idempotent Approve Reply)', () => {
  const createdCompanyIds: string[] = [];

  afterAll(async () => {
    for (const id of createdCompanyIds) {
      await prisma.company.deleteMany({ where: { id } });
    }
    await prisma.$disconnect();
  });

  it('syncs new non-owner comments once, drafts reply, and prevents duplicate replies on double-approve', async () => {
    const company = await prisma.company.create({
      data: {
        name: 'Engage Spec Co',
        zernioProfileId: 'prof_eng_1',
        brandProfile: {
          create: {
            tone: ['Warm', 'Helpful'],
            language: 'English',
            colors: ['#60a5fa'],
            usp: 'Connects students and startups fast',
          },
        },
      },
    });
    createdCompanyIds.push(company.id);

    const mockPublisher = {
      listInboxPostsWithComments: vi.fn().mockResolvedValue([
        {
          id: 'yt_vid_1',
          accountId: 'acc_yt_1',
          platform: 'youtube',
          content: 'How our platform works',
          permalink: 'https://youtube.com/watch?v=yt_vid_1',
          commentCount: 2,
        },
      ]),
      getPostComments: vi.fn().mockResolvedValue([
        {
          id: 'c_viewer_1',
          message: 'How does amAIze work?',
          createdTime: '2026-12-10T05:20:00Z',
          authorId: 'u_1',
          authorName: '@viewer_one',
          authorPicture: null,
          isOwner: false,
          platform: 'youtube',
          url: 'https://youtube.com/watch?v=yt_vid_1&lc=c_viewer_1',
          replyCount: 0,
          canReply: true,
        },
        {
          id: 'c_owner_skip',
          message: 'Subscribe for updates!',
          createdTime: '2026-12-10T05:19:00Z',
          authorId: 'u_owner',
          authorName: '@amAize',
          authorPicture: null,
          isOwner: true,
          platform: 'youtube',
          url: null,
          replyCount: 0,
          canReply: true,
        },
        {
          id: 'c_already_replied',
          message: 'Nice video!',
          createdTime: '2026-12-10T05:18:00Z',
          authorId: 'u_2',
          authorName: '@viewer_two',
          authorPicture: null,
          isOwner: false,
          platform: 'youtube',
          url: null,
          replyCount: 1,
          canReply: true,
        },
      ]),
      replyToComment: vi.fn().mockResolvedValue({
        externalReplyId: 'yt_reply_999',
      }),
    } as any;

    const groq = new GroqClientService({ get: () => '' } as any);
    const engageService = new EngageService(
      prisma as any,
      mockPublisher,
      new BrandIntakeAgent(prisma as any),
      new EngageAgent(groq),
    );

    const firstSync = await engageService.syncAndDraftComments(company.id);
    expect(firstSync.syncedCount).toBe(1);
    expect(firstSync.comments).toHaveLength(1);
    expect(firstSync.comments[0]?.status).toBe(CommentReplyStatus.pending_approval);
    expect(firstSync.comments[0]?.commentText).toBe('How does amAIze work?');
    expect(mockPublisher.replyToComment).not.toHaveBeenCalled();

    // Syncing again must NOT duplicate c_viewer_1
    const secondSync = await engageService.syncAndDraftComments(company.id);
    expect(secondSync.syncedCount).toBe(0);
    expect(secondSync.comments).toHaveLength(1);

    // Edit & approve once
    const commentId = firstSync.comments[0].id;
    const sent = await engageService.approveAndSend(
      commentId,
      'Thanks! amAIze matches students and startups directly.',
    );
    expect(sent.status).toBe(CommentReplyStatus.replied);
    expect(sent.externalReplyId).toBe('yt_reply_999');
    expect(mockPublisher.replyToComment).toHaveBeenCalledTimes(1);

    // Approve second time must be idempotent (never reply twice!)
    const duplicate = await engageService.approveAndSend(commentId, 'Second try');
    expect(duplicate.externalReplyId).toBe('yt_reply_999');
    expect(mockPublisher.replyToComment).toHaveBeenCalledTimes(1);
  });
});
