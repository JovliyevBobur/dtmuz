import { createFileRoute } from '@tanstack/react-router';
import { useSuspenseQuery,useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { cabinetOptions } from '@/lib/exam-data';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';
import { toast } from 'sonner';
export const Route = createFileRoute('/_authenticated/profile')({head: () => pageHead('Profil', 'Shaxsiy ma’lumot va hisob xavfsizligi.'),loader: ({context}) => context.queryClient.ensureQueryData(cabinetOptions(context.user.id)),component: Profile});
function Profile() {
  const {user} = Route.useRouteContext();const {data} = useSuspenseQuery(cabinetOptions(user.id));const [name,setName] = useState(data.profile.full_name);const [current,setCurrent] = useState('');const [password,setPassword] = useState('');const [busy,setBusy] = useState(false);const qc = useQueryClient();
  async function save(e:React.FormEvent) {e.preventDefault();setBusy(true);const {error} = await supabase.from('profiles').update({full_name:name.trim()}).eq('id',user.id);setBusy(false);if(error) toast.error(friendlyError(error));else {toast.success('Profil saqlandi.');await qc.invalidateQueries({queryKey:['cabinet',user.id]});}}
  async function changePassword(e:React.FormEvent) {e.preventDefault();setBusy(true);const {error} = await supabase.auth.updateUser({password,current_password:current});setBusy(false);if(error) toast.error(friendlyError(error));else {setCurrent('');setPassword('');toast.success('Parol yangilandi.');}}
  return <PageShell><h1 className="font-display text-3xl">Profil</h1><div className="mt-8 max-w-lg"><form onSubmit={save} className="space-y-5 border-b pb-8"><h2 className="font-semibold">Shaxsiy ma’lumot</h2><div className="space-y-2"><Label htmlFor="name">Ism va familiya</Label><Input id="name" value={name} onChange={e=>setName(e.target.value)} required maxLength={120}/></div><div className="space-y-2"><Label htmlFor="profile-email">Email</Label><Input id="profile-email" value={user.email ?? ''} readOnly/></div><Button disabled={busy} type="submit"><Save/>Saqlash</Button></form><form onSubmit={changePassword} className="mt-8 space-y-5"><h2 className="font-semibold">Parolni o‘zgartirish</h2><div className="space-y-2"><Label htmlFor="current">Hozirgi parol</Label><Input id="current" type="password" autoComplete="current-password" value={current} onChange={e=>setCurrent(e.target.value)} required/></div><div className="space-y-2"><Label htmlFor="new">Yangi parol</Label><Input id="new" type="password" autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={8}/></div><Button type="submit" disabled={busy}>Parolni yangilash</Button></form></div></PageShell>;
}
