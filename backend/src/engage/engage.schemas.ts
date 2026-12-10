import { z } from 'zod';

export const SyncCommentsSchema = z.object({
  companyId: z.string().min(1, 'companyId is required'),
});

export const UpdateDraftSchema = z.object({
  draftReply: z.string().trim().min(2, 'Reply draft is required').max(500),
});

export const ApproveReplySchema = z.object({
  draftReply: z.string().trim().min(2).max(500).optional(),
});

export type SyncCommentsInput = z.infer<typeof SyncCommentsSchema>;
export type UpdateDraftInput = z.infer<typeof UpdateDraftSchema>;
export type ApproveReplyInput = z.infer<typeof ApproveReplySchema>;
