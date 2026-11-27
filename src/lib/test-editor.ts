import { z } from 'zod';
export const questionDraftSchema = z.object({
  body: z.string().trim().min(1),
  options: z.object({ A:z.string().trim().min(1),B:z.string().trim().min(1),C:z.string().trim().min(1),D:z.string().trim().min(1) }),
  correct: z.enum(['A','B','C','D']), explanation: z.string().optional(),
});
export type QuestionDraft = z.infer<typeof questionDraftSchema>;
