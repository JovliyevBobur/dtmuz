import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;
export const AVATAR_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export function avatarValidation(file: { size: number; type: string }) {
  if (!AVATAR_TYPES.some(type => type === file.type)) return 'JPG, PNG yoki WebP rasmini tanlang.';
  if (file.size <= 0 || file.size > AVATAR_MAX_BYTES) return 'Rasm hajmi 5 MB dan oshmasligi kerak.';
  return null;
}
export const profileNameSchema = z.string().trim().min(1).max(120);
export const deletionReasonSchema = z.string().trim().max(1000);
export const deletionOptions = (userId: string) => queryOptions({
  queryKey: ['account-deletions', userId],
  queryFn: async () => {
    const { data, error } = await supabase.from('account_deletion_requests').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },
});
export const notificationOptions = (userId: string) => queryOptions({
  queryKey: ['notifications', userId],
  queryFn: async () => {
    const { data, error } = await supabase.from('notifications').select('*').eq('user_id', userId).order('created_at', { ascending: false });
    if (error) throw error;
    return data;
  },
});