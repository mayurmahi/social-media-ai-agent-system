import { afterAll, describe, expect, it, vi } from 'vitest';
import { PostStatus, PrismaClient } from '@prisma/client';
import axios from 'axios';
import * as crypto from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { BrandIntakeAgent } from '../src/agents/brand-intake.agent';
import { CopywriterAgent } from '../src/agents/copywriter.agent';
import { GroqClientService } from '../src/agents/groq-client.service';
import { PublisherAgent } from '../src/agents/publisher.agent';
import { QaAgent } from '../src/agents/qa.agent';
import { StrategistAgent } from '../src/agents/strategist.agent';
import { VideoProducerAgent } from '../src/agents/video-producer.agent';
import { LocalStorageService } from '../src/media/storage.service';
import { PipelineRunnerService } from '../src/orchestrator/pipeline-runner.service';
import { ZernioPublisher } from '../src/publishing/zernio-publisher.service';
import { redactSecrets } from '../src/common/all-exceptions.filter';

const prisma = new PrismaClient();

describe('Step 6 Zernio Publisher, Quota, Idempotency & Webhooks', () => {
  const tempRoot = path.join(os.tmpdir(), `amaize-zernio-test-${Date.now()}`);
  const createdCompanyIds: string[] = [];

  afterAll(async () => {
    for (const id of createdCompanyIds) {
      await prisma.company.deleteMany({ where: { id } });
    }
    await fs.rm(tempRoot, { recursive: true, force: true });
    await prisma.$disconnect();
  });

  function makePublisher(overrides?: Record<string, string>) {
    const cfg = {
      get: (k: string) => {
        if (overrides && k in overrides) return overrides[k];
        if (k === 'STORAGE_DIR') return tempRoot;
        if (k === 'ZERNIO_API_KEY') return 'sk_test_zernio';
        if (k === 'ZERNIO_WEBHOOK_SECRET') return 'wh_test_secret';
        if (k === 'MONTHLY_POST_LIMIT') return '100';
        return undefined;
      },
    } as any;
    const storage = new LocalStorageService(cfg);
    const zernio = new ZernioPublisher(cfg, prisma as any, storage);
    return { storage, zernio };
  }

  it('creates profile, generates connect link, uploads video, retries 503, and publishes idempotently', async () => {
    const { storage, zernio } = makePublisher();
    const company = await prisma.company.create({
      data: { name: 'Zernio Test Brand' },
    });
    createdCompanyIds.push(company.id);

    const savedMp4 = await storage.saveFile(
      company.id,
      'sample.mp4',
      'video/mp4',
      Buffer.from('fake-mp4-data'),
    );

    const reqSpy = vi
      .spyOn(axios, 'request')
      // 1. ensureProfile -> GET /profiles (empty)
      .mockResolvedValueOnce({ data: { profiles: [] } })
      // 2. ensureProfile -> POST /profiles
      .mockResolvedValueOnce({ data: { profile: { _id: 'prof_zernio_1' } } })
      // 3. createConnectLink -> GET /connect/youtube
      .mockResolvedValueOnce({ data: { authUrl: 'https://zernio.com/oauth/yt' } })
      // 4. listAccounts inside publish -> GET /accounts
      .mockResolvedValueOnce({
        data: {
          accounts: [
            {
              _id: 'acc_yt_1',
              platform: 'youtube',
              displayName: 'Test Channel',
              profileId: { _id: 'prof_zernio_1', name: 'Zernio Test Brand' },
              isActive: true,
            },
          ],
        },
      })
      // 5. getMonthlyUsage -> GET /usage-stats
      .mockResolvedValueOnce({
        data: { planName: 'Usage-Based', limits: { uploads: -1 }, usage: { connectedAccounts: 1 } },
      })
      // 6. listAccounts -> GET /accounts
      .mockResolvedValueOnce({
        data: {
          accounts: [
            {
              _id: 'acc_yt_1',
              platform: 'youtube',
              displayName: 'Test Channel',
              profileId: { _id: 'prof_zernio_1', name: 'Zernio Test Brand' },
              isActive: true,
            },
          ],
        },
      })
      // 7. POST /media/presign
      .mockResolvedValueOnce({
        data: {
          uploadUrl: 'https://uploads.zernio.test/put-here',
          publicUrl: 'https://cdn.zernio.test/video.mp4',
        },
      })
      // 8. POST /posts fails once with 503 (triggers backoff retry!)
      .mockRejectedValueOnce({ response: { status: 503 } })
      // 9. POST /posts retry succeeds
      .mockResolvedValueOnce({
        data: {
          post: {
            _id: 'zpost_123',
            status: 'published',
            platforms: [
              {
                platform: 'youtube',
                status: 'published',
                platformPostUrl: 'https://youtube.com/shorts/z123',
              },
            ],
          },
        },
      });

    const putSpy = vi.spyOn(axios, 'put').mockResolvedValueOnce({ status: 200 });

    const connect = await zernio.createConnectLink(company.id, 'youtube');
    expect(connect.authUrl).toBe('https://zernio.com/oauth/yt');
    expect(connect.profileId).toBe('prof_zernio_1');

    const syncedAccounts = await zernio.listAccounts(company.id);
    expect(syncedAccounts).toHaveLength(1);
    expect(syncedAccounts[0]?.externalAccountId).toBe('acc_yt_1');

    const post = await prisma.post.create({
      data: {
        companyId: company.id,
        status: PostStatus.approved,
        topic: 'Robotics AI Launch',
        videoPath: savedMp4.urlPath,
        captions: {
          youtube: 'Watch our launch #AI',
          instagram: 'IG caption #AI',
          linkedin: 'LI caption #AI',
        },
        script: {
          copy: {
            title: 'Robotics AI Launch',
            hook: 'Save 10h a week',
            slides: [
              { index: 1, headline: 'S1', body: 'Slide 1 text', durationSec: 3 },
              { index: 2, headline: 'S2', body: 'Slide 2 text', durationSec: 3 },
              { index: 3, headline: 'S3', body: 'Slide 3 text', durationSec: 3 },
            ],
            voiceoverScript: 'This is a sufficiently long voiceover script for validation.',
            cta: 'Visit website',
            hashtags: ['#AI', '#Robotics', '#Automation'],
            captions: {
              youtube: 'Watch our launch #AI',
              instagram: 'IG caption #AI',
              linkedin: 'LI caption #AI',
            },
          },
        },
      },
    });

    const groq = new GroqClientService({ get: () => '' } as any);
    const runner = new PipelineRunnerService(
      prisma as any,
      new BrandIntakeAgent(prisma as any),
      new StrategistAgent(prisma as any, groq),
      new CopywriterAgent(groq),
      new VideoProducerAgent(),
      new QaAgent(),
      new PublisherAgent(zernio),
    );

    // Run twice to prove idempotency lock only publishes once
    await runner.processUntilPause(post.id);
    await runner.processUntilPause(post.id);

    const published = await prisma.post.findUniqueOrThrow({
      where: { id: post.id },
      include: { logs: true },
    });

    expect(published.status).toBe(PostStatus.published);
    expect(published.externalPostId).toBe('zpost_123');
    expect((published.publishedUrls as any)?.youtube).toBe(
      'https://youtube.com/shorts/z123',
    );
    expect(putSpy).toHaveBeenCalledTimes(1);
    expect(
      published.logs.filter((l) => l.agent === 'Publisher'),
    ).toHaveLength(1);

    reqSpy.mockRestore();
    putSpy.mockRestore();
  });

  it('blocks publishing when monthly post quota is reached and verifies webhook HMAC signatures', async () => {
    const { zernio } = makePublisher({
      MONTHLY_POST_LIMIT: '0',
      ZERNIO_API_KEY: '',
    });
    await expect(
      zernio.publish('nonexistent', {
        postId: 'p1',
        topic: 'Test',
        captions: {},
        videoPath: null,
      }),
    ).rejects.toThrow(/Monthly post limit/i);

    const payload = JSON.stringify({ event: 'post.published', postId: 'z1' });
    const sigHex = crypto
      .createHmac('sha256', 'wh_test_secret')
      .update(payload)
      .digest('hex');

    expect(
      zernio.verifyWebhookSignature(payload, {
        'x-zernio-signature': `sha256=${sigHex}`,
      }),
    ).toBe(true);

    expect(
      zernio.verifyWebhookSignature(payload, {
        'x-zernio-signature': 'sha256=invalid_sig',
      }),
    ).toBe(false);

    const sanitized = redactSecrets(
      'Failed calling Bearer sk_123456789abcdef with key gsk_abcdef1234567890',
    );
    expect(sanitized).not.toContain('sk_123456789abcdef');
    expect(sanitized).not.toContain('gsk_abcdef1234567890');
    expect(sanitized).toContain('[REDACTED]');
  });
});
