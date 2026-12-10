import { z } from 'zod';

export const BrandProfileInputSchema = z.object({
  tone: z.array(z.string().min(1)).default(['Warm', 'Confident']),
  language: z.string().min(1).default('English'),
  colors: z.array(z.string().min(1)).default(['#ff6b9d']),
  usp: z.string().optional().default(''),
  audience: z.string().optional().default(''),
  products: z.string().optional().default(''),
  postingFrequency: z.string().min(1).default('3x / week'),
  preferredTime: z.string().min(1).default('18:00'),
  format: z.string().min(1).default('9:16 Reels / Shorts'),
  cta: z.string().optional().default(''),
  watermark: z.boolean().default(true),
  videoGate: z.string().min(1).default('Ask my OK first'),
  replyGate: z.string().min(1).default('AI drafts, I approve'),
  voiceover: z.string().min(1).default('AI Voice + Captions'),
  guard: z.string().optional().default(''),
});

export const UpsertCompanySchema = z.object({
  name: z.string().min(1, 'Company name is required').max(160),
  website: z.string().optional().default(''),
  industry: z.string().optional().default(''),
  driveLink: z.string().optional().default(''),
  brandProfile: BrandProfileInputSchema.optional(),
});

export const DriveImportSchema = z.object({
  driveLink: z.string().url('Enter a valid Google Drive folder URL'),
});

export type UpsertCompanyInput = z.infer<typeof UpsertCompanySchema>;
export type BrandProfileInput = z.infer<typeof BrandProfileInputSchema>;
export type DriveImportInput = z.infer<typeof DriveImportSchema>;
