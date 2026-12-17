import { Injectable } from '@nestjs/common';
import {
  CopywriterInput,
  CopywriterInputSchema,
  CopywriterOutput,
  CopywriterOutputSchema,
} from './agent.schemas';
import { GroqClientService } from './groq-client.service';

@Injectable()
export class CopywriterAgent {
  readonly name = 'Copywriter';

  constructor(private readonly groq: GroqClientService) {}

  async run(rawInput: CopywriterInput): Promise<CopywriterOutput> {
    const input = CopywriterInputSchema.parse(rawInput);

    const systemPrompt = [
      'You are CopywriterAgent for an AI social media team.',
      'Write a sharp vertical reel script AND platform-tailored captions using the exact brand tone, language, USP, products, and guardrails.',
      'CRITICAL QUALITY RULES:',
      '- NEVER use generic slide headlines like "Step 1", "Step 2", "Step 3", or "Result". Each slide headline must be a punchy 2-5 word product/value headline.',
      '- NEVER invent statistics, square-footage math, prices, or fake promises like "in 60 seconds".',
      '- Use 5-7 specific, high-intent industry/product hashtags (no generic filler tags).',
      'Respond ONLY as a valid JSON object matching these exact keys and types:',
      '{',
      '  "title": "catchy video title (5-120 chars)",',
      '  "hook": "scroll-stopping opening line (5-180 chars)",',
      '  "slides": [',
      '    { "index": 1, "headline": "2-5 punchy words (never Step 1)", "body": "short crisp benefit line (max 10 words)", "durationSec": 4 }',
      '  ], (3 to 5 slides total)',
      '  "voiceoverScript": "natural spoken narration 25-80 words in the brand language",',
      '  "cta": "clear call to action matching company CTA",',
      '  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5"], (5 to 7 specific hashtags starting with #)',
      '  "captions": {',
      '    "youtube": "Crisp YouTube Shorts hook + 1-line value + CTA + 3-5 hashtags (under 220 chars)",',
      '    "instagram": "Punchy IG Reel caption + line breaks + CTA + 5-7 hashtags",',
      '    "linkedin": "Authoritative LinkedIn B2B insight post + CTA + 3-5 hashtags"',
      '  }',
      '}',
    ].join('\n');

    const userPrompt = JSON.stringify({
      brand: {
        name: input.brandBrief.companyName,
        industry: input.brandBrief.industry,
        website: input.brandBrief.website,
        usp: input.brandBrief.usp,
        audience: input.brandBrief.audience,
        products: input.brandBrief.products,
        tones: input.brandBrief.tones,
        language: input.brandBrief.language,
        cta: input.brandBrief.cta,
        guardrails: input.brandBrief.guard,
      },
      strategy: input.strategy,
      revisionFeedback: input.feedback || null,
    });

    return this.groq.generateJson(CopywriterOutputSchema, {
      systemPrompt,
      userPrompt,
      temperature: 0.25,
      maxTokens: 3500,
    });
  }
}
