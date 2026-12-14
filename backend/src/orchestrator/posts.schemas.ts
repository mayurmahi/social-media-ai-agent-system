import { z } from 'zod';

export const GeneratePostSchema = z.object({
  companyId: z.string().min(1, 'companyId is required'),
  topicHint: z.string().trim().max(160).optional(),
  scheduledFor: z.string().datetime({ offset: true }).optional(),
});

export const UpdateCaptionsSchema = z.object({
  captions: z.object({
    youtube: z.string().trim().min(1, 'YouTube caption cannot be empty').max(4500),
    instagram: z.string().trim().min(1, 'Instagram caption cannot be empty').max(2200),
    linkedin: z.string().trim().min(1, 'LinkedIn caption cannot be empty').max(3000),
  }),
});

export const ApprovePostSchema = z.object({
  note: z.string().trim().max(300).optional(),
  publishMode: z.enum(['now', 'schedule']).default('now'),
  scheduledFor: z.string().trim().optional(),
  timezone: z.string().trim().default('Asia/Kolkata'),
});

export const RejectPostSchema = z.object({
  target: z.enum(['copywriter', 'video_producer']),
  feedback: z.string().trim().min(2, 'Feedback is required').max(500),
});

export type GeneratePostInput = z.infer<typeof GeneratePostSchema>;
export type UpdateCaptionsInput = z.infer<typeof UpdateCaptionsSchema>;
export type ApprovePostInput = z.infer<typeof ApprovePostSchema>;
export type RejectPostInput = z.infer<typeof RejectPostSchema>;
