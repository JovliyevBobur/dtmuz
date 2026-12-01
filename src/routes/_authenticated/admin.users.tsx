import { createFileRoute, Link } from '@tanstack/react-router';
import { useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Search, Users, ShieldCheck, ShieldOff, ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { FieldSelect } from '@/components/app/field-select';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { adminAccessOptions, usersOptions, userFilterSchema, userAttemptsOptions, roleLabels, canManageUser, type AdminUser, type UserFilters, type AdminAccess } from '@/lib/admin-data';
import { formatDate } from '@/lib/exam-data';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';

export const Route = createFileRoute('/_authenticated/admin/users')({
  head: () => pageHead('Foydalanuvchilarni boshqarish', 'Foydalanuvchilar, hisob holati va imtihonlar tarixi.'),
  validateSearch: value => userFilterSchema.parse(value),
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => { const access = await context.queryClient.ensureQueryData(adminAccessOptions(context.user.id)); if (access['users.view']) await context.queryClient.ensureQueryData(usersOptions(context.user.id, deps)); },
  component: UsersPage,
});
function UsersPage() {
  const { user } = Route.useRouteContext();
  const { data: access } = useSuspenseQuery(adminAccessOptions(user.id));
  return access['users.view'] ? <UserList viewer={user.id} access={access}/> : <PageShell><h1 className="font-display text-2xl">Ruxsat yo‘q</h1><p className="mt-3 text-muted-foreground">Foydalanuvchilarni ko‘rish uchun vakolat kerak.</p></PageShell>;
}
function UserList({ viewer, access }: { viewer: string; access: AdminAccess }) {
  const filters = Route.useSearch();
  const navigate = Route.useNavigate();
  const { data } = useSuspenseQuery(usersOptions(viewer, filters));
  const [search, setSearch] = useState(filters.q);
  const [selected, setSelected] = useState<AdminUser | null>(null);
  const [target, setTarget] = useState<AdminUser | null>(null);
  const [busy, setBusy] = useState(false);
  const qc = useQueryClient();
  useEffect(() => setSearch(filters.q), [filters.q]);
  const pages = Math.max(1, Math.ceil(data.total / 25));
  function change(values: Partial<UserFilters>) { void navigate({ search: { ...filters, page: 1, ...values } }); }
  async function block() {
    if (!target || !canManageUser(viewer, target, access)) return;
    setBusy(true);
    try {
      const { error } = await supabase.rpc('admin_set_user_blocked', { p_user: target.id, p_blocked: !target.is_blocked });
      if (error) throw error;
      await Promise.all([qc.invalidateQueries({ queryKey: ['admin-users', viewer] }), qc.invalidateQueries({ queryKey: ['admin-stats'] })]);
      if (selected?.id === target.id) setSelected({ ...target, is_blocked: !target.is_blocked });
      toast.success(target.is_blocked ? 'Hisob blokdan chiqarildi.' : 'Hisob bloklandi.'); setTarget(null);
    } catch (error) { toast.error(friendlyError(error)); } finally { setBusy(false); }
  }
  return <PageShell><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-display text-3xl">Foydalanuvchilar</h1><p className="mt-3 text-sm text-muted-foreground">{data.total} ta hisob</p></div><Users className="h-8 w-8 text-primary"/></div>
    <form onSubmit={e => { e.preventDefault(); change({ q: search.trim() }); }} className="mt-7 grid items-end gap-3 md:grid-cols-[minmax(0,1fr)_180px_180px_auto]"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input aria-label="Foydalanuvchi qidirish" value={search} onChange={e => setSearch(e.target.value)} placeholder="Ism yoki email" className="pl-9" maxLength={200}/></div><FieldSelect label="Rol filtri" value={filters.role} onChange={role => { const parsed = userFilterSchema.parse({ ...filters, role }); change({ role: parsed.role }); }} items={[{value:'all',label:'Barcha rollar'}, ...Object.entries(roleLabels).map(([value,label]) => ({value,label}))]}/><FieldSelect label="Hisob holati filtri" value={filters.blocked} onChange={blocked => { const parsed = userFilterSchema.parse({...filters,blocked}); change({blocked:parsed.blocked}); }} items={[{value:'all',label:'Barcha hisoblar'},{value:'active',label:'Bloklanmagan'},{value:'blocked',label:'Bloklangan'}]}/><Button type="submit" variant="outline"><Search/>Qidirish</Button></form>
    <div className="mt-6 divide-y border-y">{data.rows.map(row => <article key={row.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div className="min-w-0 flex-1 basis-48"><h2 className="break-words font-semibold">{row.full_name || 'Ism kiritilmagan'} {row.id === viewer && <span className="ml-1 text-xs font-normal text-muted-foreground">(siz)</span>}</h2><p className="mt-1 break-all text-sm text-muted-foreground">{row.email}</p><p className="mt-2 text-xs text-muted-foreground">{row.roles.map(role => roleLabels[role]).join(', ')} · {row.attempts} imtihon · Eng yuqori: {row.best_score ?? '—'}</p></div><div className="flex flex-wrap items-center gap-3"><span className={`text-xs ${row.is_blocked ? 'text-destructive' : 'text-success'}`}>{row.is_blocked ? 'Bloklangan' : 'Faol'}</span><Button variant="outline" size="sm" onClick={() => setSelected(row)}>Profil</Button>{canManageUser(viewer,row,access) && <Button variant="ghost" size="icon" title={row.is_blocked ? 'Blokdan chiqarish' : 'Bloklash'} aria-label={`${row.email} ${row.is_blocked ? 'blokdan chiqarish' : 'bloklash'}`} disabled={busy} onClick={() => setTarget(row)}>{row.is_blocked ? <ShieldCheck className="text-success"/> : <ShieldOff className="text-destructive"/>}</Button>}</div></article>)}{!data.rows.length && <p className="py-12 text-center text-muted-foreground">Foydalanuvchilar topilmadi.</p>}</div>
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{filters.page} / {pages} sahifa · {data.total} hisob</p><div className="flex gap-2"><Button variant="outline" size="icon" title="Oldingi sahifa" aria-label="Oldingi sahifa" disabled={filters.page <= 1} onClick={() => change({page:filters.page-1})}><ChevronLeft/></Button><Button variant="outline" size="icon" title="Keyingi sahifa" aria-label="Keyingi sahifa" disabled={filters.page >= pages} onClick={() => change({page:filters.page+1})}><ChevronRight/></Button></div></div>
    <Dialog open={Boolean(selected)} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">{selected && <><DialogHeader><DialogTitle>{selected.full_name || 'Foydalanuvchi profili'}</DialogTitle><DialogDescription className="break-all">{selected.email}</DialogDescription></DialogHeader><dl className="grid grid-cols-2 gap-5 border-y py-5">{[['Rol',selected.roles.map(role => roleLabels[role]).join(', ')],['Hisob holati',selected.is_blocked ? 'Bloklangan' : 'Faol'],['Email',selected.email_confirmed ? 'Tasdiqlangan' : 'Tasdiqlanmagan'],['Ro‘yxatdan o‘tgan',formatDate(selected.created_at)],['Imtihonlar',selected.attempts],['Eng yuqori ball',selected.best_score ?? '—']].map(([label,value]) => <div key={label} className="min-w-0"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="mt-2 break-words text-sm">{value}</dd></div>)}</dl>{access['attempts.view'] && <UserAttempts viewer={viewer} target={selected.id}/>}</>}</DialogContent></Dialog>
    <Dialog open={Boolean(target)} onOpenChange={open => { if (!open && !busy) setTarget(null); }}><DialogContent><DialogHeader><DialogTitle>{target?.is_blocked ? 'Hisobni blokdan chiqarish' : 'Hisobni bloklash'}</DialogTitle><DialogDescription className="break-words">{target?.full_name || target?.email} — {target?.is_blocked ? 'foydalanuvchi yana yangi imtihon boshlay oladi.' : 'foydalanuvchi yangi imtihon boshlay olmaydi. Oldingi natijalari saqlanadi.'}</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setTarget(null)}>Bekor qilish</Button><Button variant={target?.is_blocked ? 'default' : 'destructive'} disabled={busy} onClick={block}>{busy ? 'Saqlanmoqda…' : target?.is_blocked ? 'Blokdan chiqarish' : 'Bloklash'}</Button></div></DialogContent></Dialog>
  </PageShell>;
}
function UserAttempts({ viewer, target }: { viewer: string; target: string }) {
  const { data, isPending, error } = useQuery(userAttemptsOptions(viewer,target));
  return <section><h3 className="mb-3 font-semibold">Imtihonlar tarixi</h3>{isPending ? <p className="text-sm text-muted-foreground">Yuklanmoqda…</p> : error ? <p role="alert" className="text-sm text-destructive">{friendlyError(error)}</p> : data?.length ? <div className="divide-y">{data.map(a => <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div><p className="text-sm">{a.subjects?.name} / {a.second?.name}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(a.created_at)}</p></div>{a.status === 'in_progress' ? <span className="text-xs text-warning">Davom etmoqda</span> : <Button asChild variant="outline" size="sm"><Link to="/results/$attemptId" params={{attemptId:a.id}}>{a.total_score ?? 0} / 189<ArrowUpRight/></Link></Button>}</div>)}</div> : <p className="text-sm text-muted-foreground">Imtihonlar hali yo‘q.</p>}</section>;
}