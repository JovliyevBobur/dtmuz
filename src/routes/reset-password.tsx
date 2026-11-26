import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PublicLayout, pageHead } from '@/components/app/public-layout';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';
export const Route = createFileRoute('/reset-password')({ head: () => pageHead('Yangi parol', 'Hisobingiz uchun yangi parol belgilang.'), component: ResetPassword });
function ResetPassword() {
  const [recovery, setRecovery] = useState(false);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState(''); const [confirm, setConfirm] = useState('');
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [done, setDone] = useState(false);
  useEffect(() => {
    const isRecovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
    supabase.auth.getUser().then(({ data }) => { setRecovery(isRecovery && Boolean(data.user)); setReady(true); });
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (password !== confirm) { setError('Parollar bir xil emas.'); return; }
    setBusy(true); setError(''); const { error } = await supabase.auth.updateUser({ password });
    setBusy(false); if (error) setError(friendlyError(error)); else setDone(true);
  }
  return <PublicLayout><main className="mx-auto max-w-md px-5 py-16"><h1 className="font-display text-2xl">Yangi parol</h1>{!ready ? <p className="mt-6">Tekshirilmoqda…</p>:done ? <div className="mt-6"><p>Parol yangilandi.</p><Button asChild className="mt-4"><Link to="/dashboard">Kabinetga o‘tish</Link></Button></div>:!recovery ? <div className="mt-6"><p className="text-muted-foreground">Tiklash havolasi yaroqsiz yoki eskirgan. Yangi havola so‘rang.</p><Button asChild className="mt-4"><Link to="/auth">Kirish sahifasi</Link></Button></div>:<form onSubmit={submit} className="mt-8 space-y-5"><Label htmlFor="new-password">Yangi parol</Label><Input id="new-password" type="password" autoComplete="new-password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)}/><Label htmlFor="confirm-password">Parolni takrorlang</Label><Input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirm} onChange={e => setConfirm(e.target.value)}/>{error && <p role="alert" className="text-destructive">{error}</p>}<Button disabled={busy} type="submit">{busy ? 'Saqlanmoqda…':'Parolni saqlash'}</Button></form>}</main></PublicLayout>;
}
