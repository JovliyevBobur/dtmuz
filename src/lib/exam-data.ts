import { queryOptions } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface ReadySubject { id: string; name: string; description?: string; icon_key: string; available_sets: number; question_count?: number }
export interface Readiness { main: ReadySubject[]; compulsory: ReadySubject[]; compulsory_total: number }
export interface ExamQuestion { id: string; position: number; block_type: string; subject_id: string; body: string; image_path: string | null; options: { key: string; body: string; image_path: string | null }[] }
export interface ExamSession { attempt: { id: string; status: string; expires_at?: string; server_now?: string; started_at?: string }; blocks: { block_type: string; subject_id: string; subject_name: string; sort_order: number }[]; questions: ExamQuestion[]; answers: { question_id: string; selected: string | null; flagged: boolean }[] }
export interface ReviewQuestion extends Omit<ExamQuestion, 'id'|'subject_id'> { question_id: string; subject_name: string; selected: string | null; correct: string; is_correct: boolean; explanation: string | null }
export interface ExamResult { attempt: { id: string; status: string; total_score: number; max_score: number; percentage: number; correct_count: number; incorrect_count: number; unanswered_count: number; duration_seconds: number; main_subject_1: string; main_subject_2: string; submitted_at: string }; review_enabled: boolean; review: ReviewQuestion[] | null; block_stats: { block_type: string; total: number; answered: number; correct: number }[] }
export const readinessOptions = () => queryOptions({ queryKey: ['readiness'], queryFn: async () => {
  const { data, error } = await supabase.rpc('exam_readiness'); if (error) throw error; return data as unknown as Readiness;
} });
export const cabinetOptions = (userId: string) => queryOptions({ queryKey: ['cabinet', userId], queryFn: async () => {
  const [profile, attempts, notifications] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).single(),
    supabase.from('exam_attempts').select('*, subjects:main_subject_1_id(name), second:main_subject_2_id(name)').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(30),
  ]);
  if (profile.error) throw profile.error; if (attempts.error) throw attempts.error; if (notifications.error) throw notifications.error;
  return { profile: profile.data, attempts: attempts.data, notifications: notifications.data };
} });
export const sessionOptions = (id: string) => queryOptions({ queryKey: ['exam', id], staleTime: 0, queryFn: async () => {
  const { data, error } = await supabase.rpc('get_exam_session', { p_attempt: id }); if (error) throw error;
  const session = data as unknown as ExamSession;
  return { ...session, questions: session.questions ?? [], answers: session.answers ?? [], blocks: session.blocks ?? [] };
} });
export const resultOptions = (id: string) => queryOptions({ queryKey: ['result', id], queryFn: async () => {
  const { data, error } = await supabase.rpc('get_exam_result', { p_attempt: id }); if (error) throw error; return data as unknown as ExamResult;
} });
export function examStartAllowed(first: string, second: string, readiness: Readiness) {
  return Boolean(first && second && first !== second && readiness.compulsory_total === 30 && readiness.main.some(s => s.id === first && s.available_sets > 0) && readiness.main.some(s => s.id === second && s.available_sets > 0) && readiness.compulsory.every(s => s.available_sets > 0));
}
export function formatDate(date: string) { return new Intl.DateTimeFormat('uz-UZ', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date)); }
