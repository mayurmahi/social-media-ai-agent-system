import { Injectable } from '@nestjs/common';
import {
  QaInput,
  QaInputSchema,
  QaOutput,
  QaOutputSchema,
} from './agent.schemas';

@Injectable()
export class QaAgent {
  readonly name = 'QA';

  async run(rawInput: QaInput): Promise<QaOutput> {
    const input = QaInputSchema.parse(rawInput);
    const warnings: string[] = [];

    const ytLen = input.copy.captions.youtube.trim().length;
    const igLen = input.copy.captions.instagram.trim().length;
    const liLen = input.copy.captions.linkedin.trim().length;
    const captionsOk =
      ytLen >= 10 &&
      ytLen <= 4500 &&
      igLen >= 10 &&
      igLen <= 2200 &&
      liLen >= 10 &&
      liLen <= 3000;

    const tagCount = input.copy.hashtags.length;
    const hashtagsOk = tagCount >= 3 && tagCount <= 15;

    const slidesOk =
      input.copy.slides.length >= 3 &&
      input.copy.voiceoverScript.trim().length >= 20;

    const videoReady = Boolean(input.video.videoPath);
    if (!videoReady) {
      warnings.push(
        'No video file was produced. Re-run the Video step before approving.',
      );
    }

    // "No hard sell, no fake urgency" -> ["hard sell", "fake urgency"].
    // Leading negation is stripped so the rule stays ACTIVE: any generated text
    // that literally contains the forbidden phrase gets flagged.
    const guardTerms = Array.from(
      new Set(
        (input.brandBrief.guard || '')
          .split(/[,;\n]+/)
          .map((t) =>
            t
              .trim()
              .toLowerCase()
              .replace(/^(?:no|never|don'?t|do not|avoid|without)\s+/i, '')
              .trim(),
          )
          .filter((t) => t.length >= 3),
      ),
    );

    const combinedText = [
      input.copy.title,
      input.copy.hook,
      input.copy.voiceoverScript,
      input.copy.captions.youtube,
      input.copy.captions.instagram,
      input.copy.captions.linkedin,
    ]
      .join(' ')
      .toLowerCase();

    const matchedGuards = guardTerms.filter((term) =>
      combinedText.includes(term),
    );
    const toneOk = matchedGuards.length === 0;
    if (!toneOk) {
      warnings.push(`Check guardrail terms: ${matchedGuards.join(', ')}`);
    }

    const checks = [
      {
        name: 'caption_lengths',
        ok: captionsOk,
        detail: `YT ${ytLen}c · IG ${igLen}c · LI ${liLen}c`,
      },
      {
        name: 'hashtag_count',
        ok: hashtagsOk,
        detail: `${tagCount} hashtags (target 3-15)`,
      },
      {
        name: 'script_structure',
        ok: slidesOk,
        detail: `${input.copy.slides.length} slides · VO ${input.copy.voiceoverScript.trim().length}c`,
      },
      {
        name: 'video_render',
        ok: videoReady,
        detail: videoReady
          ? `MP4 ready (${input.video.durationSec}s)`
          : 'No MP4 produced by the video step',
      },
      {
        name: 'brand_guardrails',
        ok: toneOk,
        detail: toneOk
          ? `Tones (${input.brandBrief.tones.join(', ')}) aligned`
          : `Matched guard terms: ${matchedGuards.join(', ')}`,
      },
    ];

    const passed = checks.every((c) => c.ok);

    return QaOutputSchema.parse({
      passed,
      checks,
      warnings,
      recommendedSlotIst: `${input.brandBrief.preferredTime} IST`,
    });
  }
}
