import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { ArrowRight, Eye, EyeOff, GraduationCap, Mail, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PublicLayout, pageHead } from '@/components/app/public-layout';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';
import { useSessionUser } from '@/lib/session';
import { loginDestination } from '@/lib/login-destination';
export const Route = createFileRoute('/auth')({ head: () => pageHead('Kirish va ro‘yxatdan o‘tish', 'Abituriyent Pro hisobingizga kiring yoki bepul hisob oching.'), component: Auth });
function Auth() {
  const [mode, setMode] = useState<'login'|'register'|'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const { user } = useSessionUser();
  const navigate = useNavigate();
  function change(next: typeof mode) { setMode(next); setError(''); setSent(false); }
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      if (mode === 'forgot') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error; setSent(true);
      } else if (mode === 'register') {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin, data: { full_name: name.trim() } } });
        if (error) throw error; setSent(true);
      } else {
        const { data: signedIn, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const { data: isSuperAdmin, error: roleError } = await supabase.rpc('has_role', { _user_id: signedIn.user.id, _role: 'super_admin' });
        if (roleError) throw roleError;
        setPassword('');
        await navigate({ to: loginDestination(Boolean(isSuperAdmin)) });
      }
    } catch (err) { setError(friendlyError(err)); } finally { setBusy(false); }
  }
  return <PublicLayout><main className="mx-auto max-w-md px-5 py-14">
    <GraduationCap className="mb-6 h-10 w-10 text-primary" />
    <p className="mb-3 text-xs font-semibold uppercase text-success">Abituriyent Pro · 100% bepul</p>
    <h1 className="font-display text-2xl font-semibold">{mode === 'register' ? 'Yangi hisob ochish' : mode === 'forgot' ? 'Parolni tiklash' : 'Xush kelibsiz!'}</h1>
    <p className="mt-3 text-muted-foreground">{mode === 'register' ? 'Tayyorgarlik yo‘lingizni bugun boshlang.' : mode === 'forgot' ? 'Tiklash havolasini emailingizga yuboramiz.' : 'Tayyorgarlikni to‘xtagan joyingizdan davom ettiring.'}</p>
    {user ? <div className="mt-8"><p className="mb-4">Siz hisobingizga kirgansiz.</p><Button asChild><Link to="/dashboard">Kabinetga o‘tish <ArrowRight /></Link></Button></div> : sent ? <div className="mt-8 rounded-lg border p-5" role="status"><CheckCircle2 className="mb-3 text-success"/><h2 className="font-semibold">Pochtangizni tekshiring</h2><p className="mt-2 text-sm text-muted-foreground">{mode === 'register' ? 'Emailingizni tasdiqlash havolasi yuborildi. Tasdiqlamaguningizcha hisobga kirish mumkin emas.' : 'Agar bu email bilan hisob mavjud bo‘lsa, parolni tiklash havolasi yuboriladi.'}</p><Button variant="link" onClick={() => change('login')} className="mt-4 px-0">Kirishga qaytish</Button></div> : <>
      {mode !== 'forgot' && <div className="mt-8 grid grid-cols-2 gap-1 border-b pb-2"><Button variant={mode === 'login' ? 'secondary' : 'ghost'} onClick={() => change('login')}>Kirish</Button><Button variant={mode === 'register' ? 'secondary' : 'ghost'} onClick={() => change('register')}>Ro‘yxatdan o‘tish</Button></div>}
      <form onSubmit={submit} className="mt-6 space-y-5">
        {mode === 'register' && <div className="space-y-2"><Label htmlFor="full-name">Ism va familiya</Label><Input id="full-name" value={name} onChange={e => setName(e.target.value)} required maxLength={120} autoComplete="name" /></div>}
        <div className="space-y-2"><Label htmlFor="email">Email manzil</Label><Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} required autoComplete="email" placeholder="siz@pochta.uz" /></div>
        {mode !== 'forgot' && <div className="space-y-2"><div className="flex items-center justify-between"><Label htmlFor="password">Parol</Label>{mode === 'login' && <Button type="button" variant="link" size="sm" className="h-auto p-0" onClick={() => change('forgot')}>Parolni unutdingizmi?</Button>}</div><div className="relative"><Input id="password" className="pr-12" type={show ? 'text':'password'} value={password} onChange={e => setPassword(e.target.value)} required minLength={mode === 'register' ? 8 : 1} autoComplete={mode === 'register' ? 'new-password':'current-password'} /><Button type="button" variant="ghost" size="icon" className="absolute right-0 top-0" onClick={() => setShow(v => !v)} aria-label={show ? 'Parolni yashirish':'Parolni ko‘rsatish'}>{show ? <EyeOff/>:<Eye/>}</Button></div></div>}
        {mode === 'register' && <label className="flex items-start gap-2 text-sm text-muted-foreground"><input type="checkbox" required className="mt-1"/><span><Link to="/terms" className="text-primary underline">Foydalanish shartlari</Link> va <Link to="/privacy" className="text-primary underline">maxfiylik siyosati</Link>ga roziman.</span></label>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <Button type="submit" className="w-full" disabled={busy}>{busy ? 'Kutilmoqda…': mode === 'forgot' ? 'Havola yuborish': mode === 'register' ? 'Hisob ochish':'Kirish'}{mode === 'forgot' ? <Mail/>:<ArrowRight/>}</Button>
        {mode === 'forgot' && <Button type="button" variant="ghost" className="w-full" onClick={() => change('login')}>Kirishga qaytish</Button>}
      </form></>}
  </main></PublicLayout>;
}
