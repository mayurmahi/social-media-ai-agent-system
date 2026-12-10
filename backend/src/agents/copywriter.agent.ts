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
      'Write a short vertical reel script AND platform-tailored captions using the exact brand tone, language, USP, and guardrails.',
      'Do NOT invent statistics or fake discounts.',
      'Respond ONLY as a valid JSON object matching these exact keys and types:',
      '{',
      '  "title": "catchy video title (5-120 chars)",',
      '  "hook": "scroll-stopping opening line (5-180 chars)",',
      '  "slides": [',
      '    { "index": 1, "headline": "2-6 words", "body": "short crisp line", "durationSec": 4 }',
      '  ], (3 to 5 slides total)',
      '  "voiceoverScript": "natural spoken narration 25-90 words in the brand language",',
      '  "cta": "clear call to action matching company CTA",',
      '  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5"], (3 to 10 hashtags starting with #)',
      '  "captions": {',
      '    "youtube": "YouTube Shorts title summary + value + CTA + hashtags",',
      '    "instagram": "Punchy IG Reel caption + spacing + CTA + hashtags",',
      '    "linkedin": "Professional LinkedIn story/insight post + CTA + 3-5 hashtags"',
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
