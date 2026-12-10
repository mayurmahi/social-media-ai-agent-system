import { afterAll, describe, expect, it, vi } from 'vitest';
import { AgentLogStatus, AssetType, PostStatus, PrismaClient } from '@prisma/client';
import axios from 'axios';
import { BrandIntakeAgent } from '../src/agents/brand-intake.agent';
import { CopywriterAgent } from '../src/agents/copywriter.agent';
import { CopywriterOutputSchema } from '../src/agents/agent.schemas';
import { GroqClientService } from '../src/agents/groq-client.service';
import { PublisherAgent } from '../src/agents/publisher.agent';
import { QaAgent } from '../src/agents/qa.agent';
import { StrategistAgent } from '../src/agents/strategist.agent';
import { VideoProducerAgent } from '../src/agents/video-producer.agent';
import { PipelineRunnerService } from '../src/orchestrator/pipeline-runner.service';
import { PostsService } from '../src/orchestrator/posts.service';

const prisma = new PrismaClient();

describe('Step 3 Agent Pipeline Skeleton', () => {
  const createdCompanyIds: string[] = [];

  afterAll(async () => {
    for (const id of createdCompanyIds) {
      await prisma.company.deleteMany({ where: { id } });
    }
    await prisma.$disconnect();
  });

  function makeConfig(apiKey = 'test-groq-key') {
    return {
      get: (key: string) => {
        if (key === 'GROQ_API_KEY') return apiKey;
        if (key === 'GROQ_MODEL') return 'openai/gpt-oss-20b';
        return undefined;
      },
    } as any;
  }

  it('retries once on invalid JSON in GroqClientService before failing', async () => {
    const groq = new GroqClientService(makeConfig());
    const validPayload = {
      title: 'How CNC Vision Prevents Line Stops',
      hook: 'One missed burr costs hours of rework.',
      slides: [
        { index: 1, headline: 'Stop Line Stops', body: 'Catch defects at speed.', durationSec: 4 },
        { index: 2, headline: 'Live Inspection', body: 'Every part scanned in 20ms.', durationSec: 4 },
        { index: 3, headline: 'Book Demo', body: 'Upgrade your QA floor today.', durationSec: 4 },
      ],
      voiceoverScript:
        'Manual checks miss micro-defects when lines speed up. Vision AI checks every part in twenty milliseconds so zero bad parts ship.',
      cta: 'Book a free factory audit',
      hashtags: ['#Manufacturing', '#Automation', '#VisionAI'],
      captions: {
        youtube: 'How Vision AI stops line defects before shipping. Book a demo! #Manufacturing #Automation',
        instagram: '20ms inline part inspection. Swipe less, ship zero defects. #VisionAI #Automation',
        linkedin: 'Modern plants catch defects inline instead of at final QA. #Manufacturing #VisionAI #IndustrialAI',
      },
    };

    const postSpy = vi
      .spyOn(axios, 'post')
      .mockResolvedValueOnce({
        data: { choices: [{ message: { content: '{broken json' } }] },
      })
      .mockResolvedValueOnce({
        data: { choices: [{ message: { content: JSON.stringify(validPayload) } }] },
      });

    const parsed = await groq.generateJson(CopywriterOutputSchema, {
      systemPrompt: 'sys',
      userPrompt: 'usr',
      retryDelayMs: 10,
    });

    expect(postSpy).toHaveBeenCalledTimes(2);
    expect(parsed.title).toBe(validPayload.title);
    postSpy.mockRestore();
  });

  it('executes BrandIntake -> Strategist -> Copywriter -> VideoProducer -> QA up to pending_approval', async () => {
    const groq = new GroqClientService(makeConfig(''));
    const brandIntake = new BrandIntakeAgent(prisma as any);
    const strategist = new StrategistAgent(prisma as any, groq);
    const copywriter = new CopywriterAgent(groq);

    const copySpy = vi.spyOn(copywriter, 'run').mockResolvedValueOnce({
      title: 'amAIze Robotics Zero-Downtime Demo',
      hook: 'Watch how smart factories catch issues automatically.',
      slides: [
        { index: 1, headline: 'Hidden Cost', body: 'Unplanned stops stall output.', durationSec: 5 },
        { index: 2, headline: 'AI Sensors', body: 'Spot wear hours earlier.', durationSec: 5 },
        { index: 3, headline: 'Try It Now', body: 'Start with one line.', durationSec: 5 },
      ],
      voiceoverScript:
        'Unplanned machine stops cost factories thousands every hour. Smart monitoring detects anomalies early so maintenance stays planned.',
      cta: 'Schedule a quick walkthrough',
      hashtags: ['#FactoryAI', '#SmartPlants', '#Automation'],
      captions: {
        youtube: 'Predictive factory checks without downtime. #FactoryAI #Automation',
        instagram: 'Stop reacting to breakdowns. Monitor early. #SmartPlants #FactoryAI #Automation',
        linkedin: 'Proactive floor visibility helps plant teams cut unplanned downtime. #FactoryAI #Automation',
      },
    });

    const videoProducer = new VideoProducerAgent();
    const qa = new QaAgent();
    const publisher = new PublisherAgent();
    const runner = new PipelineRunnerService(
      prisma as any,
      brandIntake,
      strategist,
      copywriter,
      videoProducer,
      qa,
      publisher,
    );
    const postsService = new PostsService(prisma as any, runner);

    const company = await prisma.company.create({
      data: {
        name: 'Pipeline Spec Co',
        industry: 'Robotics',
        brandProfile: {
          create: {
            tone: ['Confident', 'Warm'],
            language: 'English',
            colors: ['#ff8a4c'],
            usp: 'Zero-downtime QA',
            audience: 'Plant managers',
            preferredTime: '18:30',
          },
        },
        assets: {
          create: [
            {
              type: AssetType.image,
              urlOrPath: '/api/storage/test/slide1.png',
              filename: 'slide1.png',
              mimeType: 'image/png',
            },
          ],
        },
      },
    });
    createdCompanyIds.push(company.id);

    const created = await prisma.post.create({
      data: {
        companyId: company.id,
        status: PostStatus.planned,
      },
    });

    await runner.processUntilPause(created.id);
    const finished = await postsService.getPost(created.id);

    expect(finished.status).toBe(PostStatus.pending_approval);
    expect(finished.topic).toBeTruthy();
    expect(finished.logs.map((l) => l.agent)).toEqual([
      'BrandIntake',
      'Strategist',
      'Copywriter',
      'VideoProducer',
      'QA',
    ]);
    expect(
      finished.logs.every((l) => l.status === AgentLogStatus.completed),
    ).toBe(true);
    expect((finished.captions as any)?.youtube).toContain('#FactoryAI');

    // Step 4: caption editing
    const edited = await postsService.updateCaptions(created.id, {
      captions: {
        youtube: 'Edited YT caption #FactoryAI #Automation',
        instagram: 'Edited IG caption #SmartPlants #FactoryAI #Automation',
        linkedin: 'Edited LI caption #FactoryAI #Automation',
      },
    });
    expect((edited.captions as any)?.youtube).toBe(
      'Edited YT caption #FactoryAI #Automation',
    );

    const enqueueSpy = vi.spyOn(runner, 'enqueue').mockImplementation(() => {});

    // Step 4: reject for video_producer ONLY -> must NOT re-run BrandIntake, Strategist, or Copywriter
    await postsService.rejectPost(created.id, {
      target: 'video_producer',
      feedback: 'Make slide 1 slower',
    });
    await runner.processUntilPause(created.id);
    const afterVideoReject = await postsService.getPost(created.id);
    expect(afterVideoReject.status).toBe(PostStatus.pending_approval);
    expect(
      afterVideoReject.logs.filter((l) => l.agent === 'BrandIntake'),
    ).toHaveLength(1);
    expect(
      afterVideoReject.logs.filter((l) => l.agent === 'Strategist'),
    ).toHaveLength(1);
    expect(
      afterVideoReject.logs.filter((l) => l.agent === 'Copywriter'),
    ).toHaveLength(1);
    expect(
      afterVideoReject.logs.filter((l) => l.agent === 'VideoProducer'),
    ).toHaveLength(2);

    // Step 4: reject for copywriter -> re-runs Copywriter with feedback (+ VideoProducer/QA), NEVER BrandIntake/Strategist
    copySpy.mockResolvedValueOnce({
      title: 'Shorter Hook Version',
      hook: 'Cut downtime fast.',
      slides: [
        { index: 1, headline: 'Zero Stops', body: 'Detect faults early.', durationSec: 4 },
        { index: 2, headline: 'Live Alerts', body: 'Protect every shift.', durationSec: 4 },
        { index: 3, headline: 'Book Demo', body: 'Start this week.', durationSec: 4 },
      ],
      voiceoverScript:
        'Unplanned stops drain shift productivity. Spot wear early with live sensors on every line.',
      cta: 'Book a quick demo today',
      hashtags: ['#FactoryAI', '#ZeroDowntime', '#Automation'],
      captions: {
        youtube: 'Cut downtime fast with inline AI. #FactoryAI #ZeroDowntime #Automation',
        instagram: 'Zero stops per shift. #FactoryAI #ZeroDowntime #Automation',
        linkedin: 'Shorter hook version for plant leaders. #FactoryAI #Automation',
      },
    });

    await postsService.rejectPost(created.id, {
      target: 'copywriter',
      feedback: 'Make hook shorter',
    });
    await runner.processUntilPause(created.id);
    const afterCopyReject = await postsService.getPost(created.id);
    expect(afterCopyReject.status).toBe(PostStatus.pending_approval);
    expect(copySpy).toHaveBeenLastCalledWith(
      expect.objectContaining({ feedback: 'Make hook shorter' }),
    );
    expect(
      afterCopyReject.logs.filter((l) => l.agent === 'BrandIntake'),
    ).toHaveLength(1);
    expect(
      afterCopyReject.logs.filter((l) => l.agent === 'Strategist'),
    ).toHaveLength(1);
    expect(
      afterCopyReject.logs.filter((l) => l.agent === 'Copywriter'),
    ).toHaveLength(2);

    // Step 4: approve post
    await postsService.approvePost(created.id, {
      note: 'Looks sharp',
      publishMode: 'now',
      timezone: 'Asia/Kolkata',
    });
    await runner.processUntilPause(created.id);
    const approved = await postsService.getPost(created.id);
    expect(approved.status).toBe(PostStatus.approved);
    expect(
      approved.logs.some(
        (l) => l.agent === 'Publisher' && l.status === AgentLogStatus.completed,
      ),
    ).toBe(true);

    enqueueSpy.mockRestore();
    copySpy.mockRestore();
  }, 15000);
});
