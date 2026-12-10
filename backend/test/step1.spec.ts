import * as crypto from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { QaAgent } from '../src/agents/qa.agent';
import { QaInput } from '../src/agents/agent.schemas';
import { ZernioPublisher } from '../src/publishing/zernio-publisher.service';

function makeQaInput(over: {
    guard?: string | null;
    videoPath?: string | null;
    hook?: string;
}): QaInput {
    const caption = 'A friendly caption that is long enough to pass checks.';
    return {
        brandBrief: {
            companyId: 'c1', companyName: 'Acme', website: null, industry: null,
            tones: ['Warm'], language: 'English', colors: ['#ff6b9d'],
            usp: null, audience: null, products: null,
            postingFrequency: '3x / week', preferredTime: '18:00',
            format: '9:16 Reels / Shorts', cta: null, watermark: true,
            voiceover: 'Text Captions Only', guard: over.guard ?? null,
            assetSummary: { logoUrl: null, imageUrls: [], videoCount: 0, driveLink: null },
        },
        copy: {
            title: 'Acme launch story',
            hook: over.hook ?? 'See how Acme helps students grow',
            slides: [1, 2, 3].map((i) => ({
                index: i, headline: `Slide ${i} headline`,
                body: `Slide ${i} body text`, durationSec: 4,
            })),
            voiceoverScript: 'A short voiceover script that is long enough.',
            cta: 'Book a demo',
            hashtags: ['#acme', '#growth', '#students'],
            captions: { youtube: caption, instagram: caption, linkedin: caption },
        },
        video: {
            mode: over.videoPath ? 'ffmpeg_rendered' : 'storyboard_stub',
            videoPath: over.videoPath ?? null,
            durationSec: 12, width: 1080, height: 1920,
            scenes: [{ index: 1, text: 'x', assetUrl: null, durationSec: 4 }],
            note: 'test',
        },
    };
}

describe('Step 1 fixes', () => {
    const qa = new QaAgent();

    it('QA keeps "No ..." guardrails active', async () => {
        const out = await qa.run(makeQaInput({
            guard: 'No hard sell, no fake urgency',
            videoPath: '/api/storage/c1/x.mp4',
            hook: 'Hurry! Fake urgency inside, buy now',
        }));
        expect(out.checks.find((c) => c.name === 'brand_guardrails')?.ok).toBe(false);
        expect(out.passed).toBe(false);
        expect(out.warnings.join(' ')).toContain('fake urgency');
    });

    it('QA passes guardrails when forbidden phrases are absent', async () => {
        const out = await qa.run(makeQaInput({
            guard: 'No hard sell, no fake urgency',
            videoPath: '/api/storage/c1/x.mp4',
        }));
        expect(out.checks.find((c) => c.name === 'brand_guardrails')?.ok).toBe(true);
        expect(out.passed).toBe(true);
    });

    it('QA fails video_render when no MP4 was produced', async () => {
        const out = await qa.run(makeQaInput({ videoPath: null }));
        expect(out.checks.find((c) => c.name === 'video_render')?.ok).toBe(false);
        expect(out.passed).toBe(false);
    });

    it('webhook fails closed when the secret is missing', () => {
        const zernio = new ZernioPublisher({ get: () => undefined } as any, {} as any, {} as any);
        expect(zernio.verifyWebhookSignature('{"event":"ping"}', {})).toBe(false);
    });

    it('webhook accepts a valid signature when the secret is set', () => {
        const cfg = { get: (k: string) => (k === 'ZERNIO_WEBHOOK_SECRET' ? 'wh_secret' : undefined) } as any;
        const zernio = new ZernioPublisher(cfg, {} as any, {} as any);
        const body = '{"event":"post.published"}';
        const sig = crypto.createHmac('sha256', 'wh_secret').update(body).digest('hex');
        expect(zernio.verifyWebhookSignature(body, { 'x-zernio-signature': `sha256=${sig}` })).toBe(true);
    });
});