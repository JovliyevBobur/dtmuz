import { createFileRoute, Link } from '@tanstack/react-router';
import { useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { BookOpen, Calculator, Atom, Languages, Landmark, Plus, Pencil, Archive, Search, RotateCcw, FileUp } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { FieldSelect } from '@/components/app/field-select';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { adminAccessOptions, subjectsOptions, subjectSchema, type SubjectDraft } from '@/lib/admin-data';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';

export const Route = createFileRoute('/_authenticated/admin/subjects')({
  head: () => pageHead('Fanlarni boshqarish', 'Asosiy va majburiy fanlar, savollar ulushi va faollik holati.'),
  loader: async ({ context }) => { const access = await context.queryClient.ensureQueryData(adminAccessOptions(context.user.id)); if (access['subjects.manage']) await context.queryClient.ensureQueryData(subjectsOptions(context.user.id)); },
  component: SubjectsPage,
});
const iconItems = [{ value: 'book', label: 'Kitob' }, { value: 'calculator', label: 'Matematika' }, { value: 'atom', label: 'Tabiiy fanlar' }, { value: 'languages', label: 'Tillar' }, { value: 'landmark', label: 'Tarix' }];
const icons: Record<string, typeof BookOpen> = { calculator: Calculator, atom: Atom, languages: Languages, landmark: Landmark };
const initial: SubjectDraft = { name: '', description: '', category: 'main', icon_key: 'book', sort_order: 0, compulsory_question_count: 0, is_active: false, is_archived: false };
function SubjectsPage() {
  const { user } = Route.useRouteContext();
  const { data: access } = useSuspenseQuery(adminAccessOptions(user.id));
  return access['subjects.manage'] ? <Subjects userId={user.id}/> : <PageShell><h1 className="font-display text-2xl">Ruxsat yo‘q</h1><p className="mt-3 text-muted-foreground">Fanlarni boshqarish uchun vakolat kerak.</p></PageShell>;
}
function Subjects({ userId }: { userId: string }) {
  const { data } = useSuspenseQuery(subjectsOptions(userId));
  const { data: access } = useSuspenseQuery(adminAccessOptions(userId));
  const qc = useQueryClient();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [editing, setEditing] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<SubjectDraft>(initial);
  const [busy, setBusy] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<string | null>(null);
  const visible = data.subjects.filter(s => s.name.toLocaleLowerCase().includes(search.toLocaleLowerCase()) && (filter === 'all' ? !s.is_archived : filter === 'archived' ? s.is_archived : s.category === filter && !s.is_archived));
  const compulsoryTotal = data.subjects.filter(s => s.category === 'compulsory' && s.is_active && !s.is_archived).reduce((sum, s) => sum + s.compulsory_question_count, 0);
  async function refresh() { await Promise.all([qc.invalidateQueries({ queryKey: ['admin-subjects', userId] }), qc.invalidateQueries({ queryKey: ['admin-tests'] }), qc.invalidateQueries({ queryKey: ['readiness'] }), qc.invalidateQueries({ queryKey: ['admin-stats'] })]); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); const parsed = subjectSchema.safeParse(draft);
    if (!parsed.success) { toast.error(parsed.error.issues[0]?.message ?? 'Fan ma’lumotlarini tekshiring.'); return; }
    setBusy(true);
    try {
      const request = editing ? supabase.from('subjects').update(parsed.data).eq('id', editing) : supabase.from('subjects').insert(parsed.data);
      const { error } = await request; if (error) throw error; await refresh(); setOpen(false); toast.success('Fan saqlandi.');
    } catch (error) { toast.error(friendlyError(error)); } finally { setBusy(false); }
  }
  async function change(id: string, values: { is_active?: boolean; is_archived?: boolean }) {
    setBusy(true);
    try { const { error } = await supabase.from('subjects').update(values).eq('id', id); if (error) throw error; await refresh(); setArchiveTarget(null); toast.success('Fan holati yangilandi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(false); }
  }
  return <PageShell><div className="flex flex-wrap items-start justify-between gap-4"><div><h1 className="font-display text-3xl">Fanlar</h1><p className={`mt-3 text-sm ${compulsoryTotal === 30 ? 'text-success' : 'text-warning'}`}>Faol majburiy fanlar: {compulsoryTotal} / 30 savol</p></div><Button onClick={() => { setEditing(null); setDraft({ ...initial, sort_order: data.subjects.length }); setOpen(true); }}><Plus/>Fan qo‘shish</Button></div>
    <div className="mt-7 grid gap-3 sm:grid-cols-[minmax(0,1fr)_220px]"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground"/><Input aria-label="Fan qidirish" placeholder="Fan nomi bo‘yicha qidirish" value={search} onChange={e => setSearch(e.target.value)} className="pl-9"/></div><FieldSelect label="Fanlar filtri" value={filter} onChange={setFilter} items={[{value:'all',label:'Barcha fanlar'},{value:'main',label:'Asosiy fanlar'},{value:'compulsory',label:'Majburiy fanlar'},{value:'archived',label:'Arxiv'}]}/></div>
    <div className="mt-6 divide-y border-y">{visible.map(s => { const Icon = icons[s.icon_key] ?? BookOpen; const sets = data.sets.filter(t => t.subject_id === s.id); return <article key={s.id} className="flex flex-wrap items-center gap-4 py-5"><div className="grid h-11 w-11 shrink-0 place-items-center rounded-md bg-secondary"><Icon className="h-5 w-5 text-primary"/></div><div className="min-w-0 flex-1 basis-48"><h2 className="break-words font-semibold">{s.name}</h2><p className="mt-1 text-xs text-muted-foreground">{s.category === 'main' ? 'Asosiy · 30 savol' : `Majburiy · ${s.compulsory_question_count} savol`} · {sets.length} to‘plam · Tartib: {s.sort_order}</p>{s.description && <p className="mt-2 break-words text-sm text-muted-foreground">{s.description}</p>}</div><div className="flex flex-wrap items-center gap-2">{!s.is_archived && access['tests.manage'] && <Button asChild variant="outline" size="sm"><Link to="/admin/subject/$subjectId" params={{ subjectId: s.id }}><FileUp/>Test yuklash</Link></Button>}{s.is_archived ? <Button variant="outline" size="sm" disabled={busy} onClick={() => change(s.id, { is_archived: false })}><RotateCcw/>Tiklash</Button> : <><Switch aria-label={`${s.name} faolligi`} checked={s.is_active} disabled={busy} onCheckedChange={is_active => change(s.id, { is_active })}/><span className="w-12 text-xs text-muted-foreground">{s.is_active ? 'Faol' : 'Nofaol'}</span></>}<Button size="icon" variant="ghost" title="Fanni tahrirlash" aria-label={`${s.name} tahrirlash`} onClick={() => { setEditing(s.id); setDraft({ name:s.name,description:s.description,category:s.category,icon_key:s.icon_key,sort_order:s.sort_order,compulsory_question_count:s.compulsory_question_count,is_active:s.is_active,is_archived:s.is_archived }); setOpen(true); }}><Pencil/></Button>{!s.is_archived && <Button size="icon" variant="ghost" title="Arxivlash" aria-label={`${s.name} arxivlash`} disabled={busy} onClick={() => setArchiveTarget(s.id)}><Archive/></Button>}</div></article>; })}{!visible.length && <p className="py-12 text-center text-muted-foreground">Fanlar topilmadi.</p>}</div>
    <Dialog open={open} onOpenChange={value => { if (!busy) setOpen(value); }}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogHeader><DialogTitle>{editing ? 'Fanni tahrirlash' : 'Yangi fan'}</DialogTitle><DialogDescription>Fan to‘plamlari va eski natijalar saqlanib qoladi.</DialogDescription></DialogHeader><form onSubmit={save} className="space-y-4"><div className="space-y-2"><Label htmlFor="subject-name">Fan nomi</Label><Input id="subject-name" required minLength={2} maxLength={80} value={draft.name} onChange={e => setDraft(d => ({...d,name:e.target.value}))}/></div><div className="space-y-2"><Label htmlFor="subject-description">Tavsif</Label><Textarea id="subject-description" maxLength={500} value={draft.description} onChange={e => setDraft(d => ({...d,description:e.target.value}))}/></div><div className="grid gap-4 sm:grid-cols-2"><div className="space-y-2"><Label htmlFor="subject-category">Kategoriya</Label><FieldSelect id="subject-category" label="Kategoriya" value={draft.category} onChange={value => { if (value === 'main' || value === 'compulsory') setDraft(d => ({...d,category:value,compulsory_question_count:value === 'main' ? 0 : d.compulsory_question_count})); }} items={[{value:'main',label:'Asosiy'},{value:'compulsory',label:'Majburiy'}]}/></div><div className="space-y-2"><Label htmlFor="subject-icon">Ikonka</Label><FieldSelect id="subject-icon" label="Ikonka" value={draft.icon_key} onChange={icon_key => setDraft(d => ({...d,icon_key}))} items={iconItems.some(i => i.value === draft.icon_key) ? iconItems : [...iconItems,{value:draft.icon_key,label:'Joriy ikonka'}]}/></div><div className="space-y-2"><Label htmlFor="subject-order">Tartib raqami</Label><Input id="subject-order" type="number" min={0} max={10000} required value={draft.sort_order} onChange={e => setDraft(d => ({...d,sort_order:Number(e.target.value)}))}/></div>{draft.category === 'compulsory' && <div className="space-y-2"><Label htmlFor="subject-count">Savollar ulushi</Label><Input id="subject-count" type="number" min={0} max={30} required value={draft.compulsory_question_count} onChange={e => setDraft(d => ({...d,compulsory_question_count:Number(e.target.value)}))}/></div>}</div><div className="flex items-center justify-between border-t pt-4"><Label htmlFor="subject-active">Faol fan</Label><Switch id="subject-active" checked={draft.is_active} onCheckedChange={is_active => setDraft(d => ({...d,is_active}))}/></div><div className="flex justify-end gap-2"><Button type="button" variant="outline" disabled={busy} onClick={() => setOpen(false)}>Bekor qilish</Button><Button type="submit" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Fanni saqlash'}</Button></div></form></DialogContent></Dialog>
    <Dialog open={Boolean(archiveTarget)} onOpenChange={value => { if (!value && !busy) setArchiveTarget(null); }}><DialogContent><DialogHeader><DialogTitle>Fanni arxivlash</DialogTitle><DialogDescription>Fan yangi imtihonlar ro‘yxatidan olinadi. Oldingi natijalar va testlar o‘chirilmaydi.</DialogDescription></DialogHeader><div className="flex justify-end gap-2"><Button variant="outline" disabled={busy} onClick={() => setArchiveTarget(null)}>Bekor qilish</Button><Button disabled={busy} onClick={() => { if (archiveTarget) void change(archiveTarget, { is_archived:true,is_active:false }); }}><Archive/>Arxivlash</Button></div></DialogContent></Dialog>
  </PageShell>;
}