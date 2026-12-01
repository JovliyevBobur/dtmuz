import { queryOptions } from '@tanstack/react-query';
import { z } from 'zod';
import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

export type AppRole = Database['public']['Enums']['app_role'];
export const roleLabels: Record<AppRole, string> = { super_admin: 'Super Admin', admin: 'Admin', moderator: 'Moderator', teacher: 'O‘qituvchi', user: 'Foydalanuvchi' };
export const permissionKeys = ['subjects.manage','users.view','users.manage','attempts.view','roles.manage','reports.handle','announcements.manage','audit.view','settings.manage','tests.manage','tests.review'] as const;
export type AdminAccess = Record<typeof permissionKeys[number], boolean> & { staff: boolean; superAdmin: boolean };
export const adminAccessOptions = (userId: string) => queryOptions({
  queryKey: ['admin-access', userId],
  queryFn: async () => {
    const [staff, superAdmin, ...permissions] = await Promise.all([
      supabase.rpc('is_staff', { _user_id: userId }),
      supabase.rpc('has_role', { _user_id: userId, _role: 'super_admin' }),
      ...permissionKeys.map(key => supabase.rpc('has_permission', { _user_id: userId, _perm: key })),
    ]);
    for (const response of [staff, superAdmin, ...permissions]) if (response.error) throw response.error;
    return Object.fromEntries([['staff', Boolean(staff.data)], ['superAdmin', Boolean(superAdmin.data)], ...permissionKeys.map((key, i) => [key, Boolean(permissions[i]?.data)])]) as AdminAccess;
  },
});
export const subjectSchema = z.object({
  name: z.string().trim().min(2).max(80), description: z.string().trim().max(500),
  category: z.enum(['main','compulsory']), icon_key: z.string().min(1),
  sort_order: z.number().int().min(0).max(10000), compulsory_question_count: z.number().int().min(0).max(30),
  is_active: z.boolean(), is_archived: z.boolean(),
}).refine(value => value.category !== 'main' || value.compulsory_question_count === 0, { path: ['compulsory_question_count'], message: 'Asosiy fan uchun majburiy savollar ulushi 0 bo‘lishi kerak.' });
export type SubjectDraft = z.infer<typeof subjectSchema>;
export const subjectsOptions = (userId: string) => queryOptions({
  queryKey: ['admin-subjects', userId],
  queryFn: async () => {
    const [subjects, sets] = await Promise.all([supabase.from('subjects').select('*').order('sort_order').order('name'), supabase.from('test_sets').select('subject_id,status')]);
    if (subjects.error) throw subjects.error;
    if (sets.error) throw sets.error;
    return { subjects: subjects.data, sets: sets.data };
  },
});
export const userFilterSchema = z.object({
  q: z.string().catch(''), role: z.enum(['all','super_admin','admin','moderator','teacher','user']).catch('all'),
  blocked: z.enum(['all','blocked','active']).catch('all'), page: z.coerce.number().int().min(1).catch(1),
});
export type UserFilters = z.infer<typeof userFilterSchema>;
export interface AdminUser {
  id: string; email: string; full_name: string; created_at: string; is_blocked: boolean;
  email_confirmed: boolean; last_sign_in_at: string | null; roles: AppRole[]; attempts: number; best_score: number | null;
}
export function canManageUser(viewerId: string, target: Pick<AdminUser, 'id' | 'roles'>, access: Pick<AdminAccess, 'superAdmin' | 'users.manage'>) {
  return access['users.manage'] && viewerId !== target.id && (!target.roles.includes('super_admin') || access.superAdmin);
}
export const usersOptions = (userId: string, filters: UserFilters) => queryOptions({
  queryKey: ['admin-users', userId, filters],
  queryFn: async () => {
    const { data, error } = await supabase.rpc('admin_list_users', {
      p_search: filters.q, ...(filters.role !== 'all' ? { p_role: filters.role } : {}),
      ...(filters.blocked !== 'all' ? { p_blocked: filters.blocked === 'blocked' } : {}),
      p_limit: 25, p_offset: (filters.page - 1) * 25,
    });
    if (error) throw error;
    return data as unknown as { total: number; rows: AdminUser[] };
  },
});
export const userAttemptsOptions = (viewer: string, target: string) => queryOptions({
  queryKey: ['admin-user-attempts', viewer, target],
  queryFn: async () => {
    const { data, error } = await supabase.from('exam_attempts').select('*, subjects:main_subject_1_id(name), second:main_subject_2_id(name)').eq('user_id', target).order('created_at', { ascending: false }).limit(50);
    if (error) throw error;
    return data;
  },
});