import { z } from 'zod';

export const BrandBriefSchema = z.object({
  companyId: z.string().min(1),
  companyName: z.string().min(1),
  website: z.string().nullable(),
  industry: z.string().nullable(),
  tones: z.array(z.string()).min(1),
  language: z.string().min(1),
  colors: z.array(z.string()).min(1),
  usp: z.string().nullable(),
  audience: z.string().nullable(),
  products: z.string().nullable(),
  postingFrequency: z.string().min(1),
  preferredTime: z.string().min(1),
  format: z.string().min(1),
  cta: z.string().nullable(),
  watermark: z.boolean(),
  voiceover: z.string().min(1),
  guard: z.string().nullable(),
  assetSummary: z.object({
    logoUrl: z.string().nullable(),
    imageUrls: z.array(z.string()),
    videoCount: z.number().int().nonnegative(),
    driveLink: z.string().nullable(),
  }),
});

export type BrandBrief = z.infer<typeof BrandBriefSchema>;

export const StrategistInputSchema = z.object({
  brandBrief: BrandBriefSchema,
  recentTopics: z.array(z.string()),
  topicHint: z.string().optional(),
});

export const StrategistOutputSchema = z.object({
  topic: z.string().min(5).max(180),
  angle: z.string().min(5).max(220),
  format: z.string().min(3).max(80),
  hookIdea: z.string().min(5).max(200),
  avoidedTopicsCount: z.number().int().nonnegative().default(0),
});

export type StrategistInput = z.infer<typeof StrategistInputSchema>;
export type StrategistOutput = z.infer<typeof StrategistOutputSchema>;

export const ScriptSlideSchema = z.object({
  index: z.number().int().positive(),
  headline: z.string().min(2).max(90),
  body: z.string().min(4).max(200),
  durationSec: z.number().positive().max(20),
});

export const CopywriterInputSchema = z.object({
  brandBrief: BrandBriefSchema,
  strategy: StrategistOutputSchema,
  feedback: z.string().optional(),
});

export const CopywriterOutputSchema = z.object({
  title: z.string().min(5).max(120),
  hook: z.string().min(5).max(180),
  slides: z.array(ScriptSlideSchema).min(3).max(6),
  voiceoverScript: z.string().min(20).max(1500),
  cta: z.string().min(3).max(180),
  hashtags: z.array(z.string().min(2).max(40)).min(3).max(15),
  captions: z.object({
    youtube: z.string().min(10).max(4500),
    instagram: z.string().min(10).max(2200),
    linkedin: z.string().min(10).max(3000),
  }),
});

export type CopywriterInput = z.infer<typeof CopywriterInputSchema>;
export type CopywriterOutput = z.infer<typeof CopywriterOutputSchema>;

export const VideoSceneSchema = z.object({
  index: z.number().int().positive(),
  text: z.string().min(1),
  assetUrl: z.string().nullable(),
  durationSec: z.number().positive(),
});

export const VideoProducerInputSchema = z.object({
  companyId: z.string().min(1),
  postId: z.string().min(1),
  brandBrief: BrandBriefSchema,
  copy: CopywriterOutputSchema,
  feedback: z.string().optional(),
});

export const VideoProducerOutputSchema = z.object({
  mode: z.enum(['storyboard_stub', 'ffmpeg_rendered']),
  videoPath: z.string().nullable(),
  durationSec: z.number().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
  scenes: z.array(VideoSceneSchema).min(1),
  note: z.string().min(1),
});

export type VideoProducerInput = z.infer<typeof VideoProducerInputSchema>;
export type VideoProducerOutput = z.infer<typeof VideoProducerOutputSchema>;

export const QaCheckItemSchema = z.object({
  name: z.string().min(1),
  ok: z.boolean(),
  detail: z.string().min(1),
});

export const QaInputSchema = z.object({
  brandBrief: BrandBriefSchema,
  copy: CopywriterOutputSchema,
  video: VideoProducerOutputSchema,
});

export const QaOutputSchema = z.object({
  passed: z.boolean(),
  checks: z.array(QaCheckItemSchema).min(1),
  warnings: z.array(z.string()),
  recommendedSlotIst: z.string().min(1),
});

export type QaInput = z.infer<typeof QaInputSchema>;
export type QaOutput = z.infer<typeof QaOutputSchema>;

export const PublisherInputSchema = z.object({
  companyId: z.string().min(1),
  postId: z.string().min(1),
  topic: z.string().nullable().optional(),
  copy: CopywriterOutputSchema,
  videoPath: z.string().nullable(),
  connectedPlatforms: z.array(z.string()),
  scheduledFor: z.string().nullable().optional(),
});

export const PublisherOutputSchema = z.object({
  mode: z.enum(['step3_stub', 'zernio_live']),
  readyPlatforms: z.array(z.string()),
  externalPostId: z.string().nullable(),
  publishedUrls: z.record(z.string(), z.string()),
  message: z.string().min(1),
});

export type PublisherInput = z.infer<typeof PublisherInputSchema>;
export type PublisherOutput = z.infer<typeof PublisherOutputSchema>;
