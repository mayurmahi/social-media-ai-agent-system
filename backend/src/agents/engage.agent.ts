import { Injectable } from '@nestjs/common';
import { z } from 'zod';
import { BrandBrief, BrandBriefSchema } from './agent.schemas';
import { GroqClientService } from './groq-client.service';

export const EngageInputSchema = z.object({
  brandBrief: BrandBriefSchema,
  platform: z.string().min(1),
  postContext: z.string().optional(),
  authorName: z.string().min(1),
  commentText: z.string().min(1),
});

export const EngageOutputSchema = z.object({
  reply: z.string().min(4).max(480),
});

export type EngageInput = z.infer<typeof EngageInputSchema>;
export type EngageOutput = z.infer<typeof EngageOutputSchema>;

@Injectable()
export class EngageAgent {
  readonly name = 'Engage';

  constructor(private readonly groq: GroqClientService) {}

  async run(
    rawInput: {
      brandBrief: BrandBrief;
      platform: string;
      postContext?: string;
      authorName: string;
      commentText: string;
    },
  ): Promise<EngageOutput> {
    const input = EngageInputSchema.parse(rawInput);

    if (!this.groq.hasApiKey()) {
      return EngageOutputSchema.parse({
        reply: `Thanks for asking, ${input.authorName}! ${input.brandBrief.companyName} ${
          input.brandBrief.usp || 'helps teams move faster'
        }.${input.brandBrief.website ? ` Check ${input.brandBrief.website}` : ''}`,
      });
    }

    const systemPrompt = [
      'You are EngageAgent replying to a real viewer comment on behalf of a company.',
      'Write ONE helpful, friendly, human-sounding reply matching the company tone and language.',
      'Directly answer the viewer question concisely using the company info/USP provided. Never invent fake prices, guarantees, or promises.',
      'Respond strictly as JSON with exact key: { "reply": "..." } (under 300 characters, no hashtags spam).',
    ].join('\n');

    const userPrompt = JSON.stringify({
      company: {
        name: input.brandBrief.companyName,
        industry: input.brandBrief.industry,
        website: input.brandBrief.website,
        usp: input.brandBrief.usp,
        products: input.brandBrief.products,
        tones: input.brandBrief.tones,
        language: input.brandBrief.language,
        cta: input.brandBrief.cta,
        guardrails: input.brandBrief.guard,
      },
      platform: input.platform,
      videoPostContext: input.postContext?.slice(0, 350) || null,
      viewerAuthor: input.authorName,
      viewerComment: input.commentText,
    });

    return this.groq.generateJson(EngageOutputSchema, {
      systemPrompt,
      userPrompt,
      temperature: 0.3,
      maxTokens: 1500,
    });
  }
}
