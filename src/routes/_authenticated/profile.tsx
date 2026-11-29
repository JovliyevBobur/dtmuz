import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { Camera, Save, Trash2, ShieldCheck, Calendar, Trophy, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PageShell } from '@/components/app/site-footer';
import { ProfileAvatar } from '@/components/app/profile-avatar';
import { pageHead } from '@/components/app/public-layout';
import { cabinetOptions, formatDate } from '@/lib/exam-data';
import { avatarValidation, deletionOptions, deletionReasonSchema, profileNameSchema } from '@/lib/account-data';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';

export const Route = createFileRoute('/_authenticated/profile')({
  head: () => pageHead('Profil', 'Shaxsiy ma’lumot, profil rasmi va hisob xavfsizligi.'),
  loader: async ({ context }) => { await Promise.all([context.queryClient.ensureQueryData(cabinetOptions(context.user.id)), context.queryClient.ensureQueryData(deletionOptions(context.user.id))]); },
  component: Profile,
});
function Profile() {
  const { user } = Route.useRouteContext();
  const { data } = useSuspenseQuery(cabinetOptions(user.id));
  const { data: requests } = useSuspenseQuery(deletionOptions(user.id));
  const [name, setName] = useState(data.profile.full_name);
  const [current, setCurrent] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reason, setReason] = useState('');
  const fileInput = useRef<HTMLInputElement>(null);
  const qc = useQueryClient();
  const pending = requests.find(r => r.status === 'pending');
  const finished = data.attempts.filter(a => a.status === 'submitted' || a.status === 'auto_submitted');
  const best = finished.length ? Math.max(...finished.map(a => a.total_score ?? 0)) : null;
  const average = finished.length ? (finished.reduce((sum, a) => sum + (a.total_score ?? 0), 0) / finished.length).toFixed(1) : null;
  async function refresh() { await qc.invalidateQueries({ queryKey: ['cabinet', user.id] }); }
  async function save(e: React.FormEvent) {
    e.preventDefault(); const parsed = profileNameSchema.safeParse(name);
    if (!parsed.success) { toast.error('Ism va familiyani kiriting (120 belgigacha).'); return; }
    setBusy('name');
    try { const { error } = await supabase.from('profiles').update({ full_name: parsed.data }).eq('id', user.id); if (error) throw error; await refresh(); toast.success('Profil saqlandi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(null); }
  }
  async function upload(file: File) {
    const invalid = avatarValidation(file); if (invalid) { toast.error(invalid); return; }
    setBusy('avatar');
    let uploadedPath: string | null = null;
    try {
      const bitmap = await createImageBitmap(file); bitmap.close();
      const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
      const path = `${user.id}/${crypto.randomUUID()}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('avatars').upload(path, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;
      uploadedPath = path;
      const { error } = await supabase.from('profiles').update({ avatar_path: path }).eq('id', user.id);
      if (error) throw error;
      uploadedPath = null;
      if (data.profile.avatar_path) await supabase.storage.from('avatars').remove([data.profile.avatar_path]);
      await refresh(); toast.success('Profil rasmi yangilandi.');
    } catch (error) {
      if (uploadedPath) await supabase.storage.from('avatars').remove([uploadedPath]);
      toast.error(friendlyError(error));
    } finally { setBusy(null); if (fileInput.current) fileInput.current.value = ''; }
  }
  async function removeAvatar() {
    const path = data.profile.avatar_path; if (!path) return;
    setBusy('avatar');
    try { const { error } = await supabase.from('profiles').update({ avatar_path: null }).eq('id', user.id); if (error) throw error; await supabase.storage.from('avatars').remove([path]); await refresh(); toast.success('Profil rasmi olib tashlandi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(null); }
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault(); setBusy('password');
    try { const { error } = await supabase.auth.updateUser({ password, current_password: current }); if (error) throw error; setCurrent(''); setPassword(''); toast.success('Parol yangilandi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(null); }
  }
  async function requestDeletion(e: React.FormEvent) {
    e.preventDefault(); const parsed = deletionReasonSchema.safeParse(reason); if (!parsed.success) return;
    setBusy('deletion');
    try { const { error } = await supabase.from('account_deletion_requests').insert({ user_id: user.id, reason: parsed.data }); if (error) throw error; await qc.invalidateQueries({ queryKey: ['account-deletions', user.id] }); setDeleteOpen(false); setReason(''); toast.success('Hisobni o‘chirish so‘rovi yuborildi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(null); }
  }
  async function cancelDeletion() {
    if (!pending) return; setBusy('deletion');
    try { const { error } = await supabase.from('account_deletion_requests').update({ status: 'cancelled' }).eq('id', pending.id).eq('user_id', user.id).eq('status', 'pending'); if (error) throw error; await qc.invalidateQueries({ queryKey: ['account-deletions', user.id] }); toast.success('So‘rov bekor qilindi.'); }
    catch (error) { toast.error(friendlyError(error)); } finally { setBusy(null); }
  }
  return <PageShell>
    <p className="mb-3 text-xs font-semibold uppercase text-success">Shaxsiy hisob</p><h1 className="font-display text-3xl">Profil</h1>
    <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(240px,340px)]">
      <div className="min-w-0">
        <section className="border-b pb-8"><div className="flex flex-wrap items-center gap-5"><ProfileAvatar path={data.profile.avatar_path}/><div><h2 className="font-semibold">Profil rasmi</h2><p className="mt-1 text-xs text-muted-foreground">JPG, PNG, WebP · 5 MB gacha</p><div className="mt-3 flex gap-2"><Button variant="outline" size="sm" disabled={Boolean(busy)} onClick={() => fileInput.current?.click()}>{busy === 'avatar' ? <Loader2 className="animate-spin motion-reduce:animate-none"/> : <Camera/>}Rasm yuklash</Button>{data.profile.avatar_path && <Button variant="ghost" size="icon" title="Rasmni olib tashlash" aria-label="Rasmni olib tashlash" disabled={Boolean(busy)} onClick={removeAvatar}><Trash2/></Button>}</div><input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Profil rasmini tanlang" onChange={e => { const file = e.target.files?.[0]; if (file) void upload(file); }}/></div></div></section>
        <form onSubmit={save} className="space-y-5 border-b py-8"><h2 className="font-semibold">Shaxsiy ma’lumot</h2><div className="space-y-2"><Label htmlFor="name">Ism va familiya</Label><Input id="name" value={name} onChange={e => setName(e.target.value)} required maxLength={120}/></div><div className="space-y-2"><Label htmlFor="profile-email">Email</Label><Input id="profile-email" value={user.email ?? ''} readOnly/><p className={`text-xs ${user.email_confirmed_at ? 'text-success' : 'text-warning'}`}>{user.email_confirmed_at ? 'Email tasdiqlangan' : 'Email hali tasdiqlanmagan'}</p></div><Button disabled={Boolean(busy)} type="submit"><Save/>{busy === 'name' ? 'Saqlanmoqda…' : 'Saqlash'}</Button></form>
        <form onSubmit={changePassword} className="space-y-5 border-b py-8"><h2 className="flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-success"/>Parolni o‘zgartirish</h2><div className="space-y-2"><Label htmlFor="current">Hozirgi parol</Label><Input id="current" type="password" autoComplete="current-password" value={current} onChange={e => setCurrent(e.target.value)} required/></div><div className="space-y-2"><Label htmlFor="new">Yangi parol</Label><Input id="new" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} required minLength={8}/></div><Button type="submit" variant="outline" disabled={Boolean(busy)}>{busy === 'password' ? 'Yangilanmoqda…' : 'Parolni yangilash'}</Button></form>
        <section className="py-8"><h2 className="font-semibold text-destructive">Hisobni o‘chirish</h2>{pending ? <><p className="my-3 text-sm text-muted-foreground">So‘rovingiz ko‘rib chiqilmoqda. Yuborilgan: {formatDate(pending.created_at)}.</p><Button variant="outline" disabled={Boolean(busy)} onClick={cancelDeletion}>So‘rovni bekor qilish</Button></> : <><p className="my-3 text-sm text-muted-foreground">Hisobingizni o‘chirish uchun administratorga so‘rov yuboring.</p><Button variant="outline" className="text-destructive" disabled={Boolean(busy)} onClick={() => setDeleteOpen(true)}><Trash2/>O‘chirish so‘rovi</Button>{requests[0]?.status === 'cancelled' && <p className="mt-3 text-xs text-muted-foreground">Oldingi so‘rov bekor qilingan.</p>}</>}</section>
      </div>
      <aside className="self-start border-t pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0"><h2 className="font-semibold">Tayyorgarlik hisoboti</h2><dl className="mt-5 divide-y"><div className="py-4"><dt className="flex items-center gap-2 text-sm text-muted-foreground"><Calendar className="h-4 w-4"/>Ro‘yxatdan o‘tgan sana</dt><dd className="mt-2 text-sm">{formatDate(data.profile.created_at)}</dd></div>{[['Yakunlangan imtihonlar', finished.length], ['Eng yuqori ball', best ?? '—'], ['O‘rtacha ball', average ?? '—']].map(([label, value]) => <div key={label} className="py-4"><dt className="text-sm text-muted-foreground">{label}</dt><dd className="mt-2 font-mono text-2xl">{value}</dd></div>)}</dl><Trophy className="mt-6 h-7 w-7 text-warning"/></aside>
    </div>
    <Dialog open={deleteOpen} onOpenChange={value => { if (!busy) setDeleteOpen(value); }}><DialogContent><DialogHeader><DialogTitle>Hisobni o‘chirish so‘rovi</DialogTitle><DialogDescription>Administrator hisobingiz va unga bog‘liq natijalarni o‘chirish so‘rovini ko‘rib chiqadi. Hozircha hisobingiz o‘chirilmaydi.</DialogDescription></DialogHeader><form onSubmit={requestDeletion} className="space-y-5"><div className="space-y-2"><Label htmlFor="deletion-reason">Sabab (ixtiyoriy)</Label><Textarea id="deletion-reason" value={reason} onChange={e => setReason(e.target.value)} maxLength={1000}/></div><label className="flex items-start gap-3 text-sm"><input type="checkbox" required className="mt-1 accent-primary"/>Hisobimni o‘chirish so‘rovini yuborishni tasdiqlayman.</label><div className="flex flex-wrap justify-end gap-2"><Button type="button" variant="outline" disabled={Boolean(busy)} onClick={() => setDeleteOpen(false)}>Bekor qilish</Button><Button type="submit" variant="destructive" disabled={Boolean(busy)}>{busy === 'deletion' ? 'Yuborilmoqda…' : 'So‘rov yuborish'}</Button></div></form></DialogContent></Dialog>
  </PageShell>;
}
