import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import {
  BrandBrief,
  StrategistInputSchema,
  StrategistOutput,
  StrategistOutputSchema,
} from './agent.schemas';
import { GroqClientService } from './groq-client.service';

@Injectable()
export class StrategistAgent {
  readonly name = 'Strategist';

  constructor(
    private readonly prisma: PrismaService,
    private readonly groq: GroqClientService,
  ) {}

  async run(
    brandBrief: BrandBrief,
    currentPostId: string,
    topicHint?: string,
  ): Promise<StrategistOutput> {
    const recentPosts = await this.prisma.post.findMany({
      where: {
        companyId: brandBrief.companyId,
        id: { not: currentPostId },
        topic: { not: null },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { topic: true, script: true },
    });

    const recentTopics = recentPosts
      .map((p) => p.topic?.trim())
      .filter((t): t is string => Boolean(t));

    const bestPerforming = recentPosts
      .map((p) => ({ topic: p.topic, metrics: (p.script as any)?.metrics }))
      .filter((p) => p.metrics)
      .sort((a, b) => b.metrics.views + 10 * b.metrics.likes - (a.metrics.views + 10 * a.metrics.likes))
      .slice(0, 3);

    const input = StrategistInputSchema.parse({
      brandBrief,
      recentTopics,
      topicHint,
    });

    if (!this.groq.hasApiKey()) {
      return StrategistOutputSchema.parse({
        topic:
          input.topicHint?.trim() ||
          `${input.brandBrief.companyName}: ${input.brandBrief.usp || 'How our solution helps customers'}`,
        angle: 'Problem -> Solution -> Real proof',
        format: input.brandBrief.format,
        hookIdea: `Stop scrolling if you are in ${input.brandBrief.industry || 'this industry'}`,
        avoidedTopicsCount: recentTopics.length,
      });
    }

    const systemPrompt = [
      'You are StrategistAgent for a multi-company short-video social media pipeline.',
      'Pick ONE fresh, realistic, product-grounded short-form video topic, angle, format, and hookIdea for the company.',
      'Ground every claim strictly in the provided products, USP, and audience. NEVER invent fake square footage, fake car counts, or fake time claims like "in 60 seconds".',
      'NEVER repeat or paraphrase any topic listed in recentTopics.',
      'bestPerforming shows what the audience liked: learn from its style and theme, with a new topic.',
      'Respond strictly as a JSON object with exact keys: topic, angle, format, hookIdea, avoidedTopicsCount.',
      'Constraints: topic (5-180 chars), angle (5-220 chars), format (3-80 chars), hookIdea (5-200 chars), avoidedTopicsCount (integer).',
    ].join('\n');

    const userPrompt = JSON.stringify({
      companyName: input.brandBrief.companyName,
      industry: input.brandBrief.industry,
      usp: input.brandBrief.usp,
      audience: input.brandBrief.audience,
      products: input.brandBrief.products,
      language: input.brandBrief.language,
      tones: input.brandBrief.tones,
      preferredFormat: input.brandBrief.format,
      topicHint: input.topicHint || null,
      recentTopicsToAvoid: recentTopics,
      bestPerforming,
      avoidedTopicsCount: recentTopics.length,
    });

    const result = await this.groq.generateJson(StrategistOutputSchema, {
      systemPrompt,
      userPrompt,
      temperature: 0.35,
      maxTokens: 2048,
    });

    return StrategistOutputSchema.parse({
      ...result,
      avoidedTopicsCount: recentTopics.length,
    });
  }
}
