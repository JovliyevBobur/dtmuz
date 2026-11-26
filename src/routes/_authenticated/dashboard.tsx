import { createFileRoute, Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { ArrowRight, Target, Trophy, ClipboardCheck, Bell } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { AttemptList } from '@/components/app/attempt-list';
import { cabinetOptions } from '@/lib/exam-data';
export const Route = createFileRoute('/_authenticated/dashboard')({
  head: () => pageHead('Shaxsiy kabinet', 'Imtihon natijalari va tayyorgarlik tarixi.'),
  loader: ({ context }) => context.queryClient.ensureQueryData(cabinetOptions(context.user.id)), component: Dashboard,
});
function Dashboard() {
  const { user } = Route.useRouteContext(); const { data } = useSuspenseQuery(cabinetOptions(user.id));
  const finished = data.attempts.filter(a => ['submitted','auto_submitted'].includes(a.status));
  const best = finished.length ? Math.max(...finished.map(a => Number(a.total_score ?? 0))) : null;
  const average = finished.length ? finished.reduce((sum, a) => sum + Number(a.total_score ?? 0), 0) / finished.length : null;
  return <PageShell><div className="flex flex-wrap items-start justify-between gap-6"><div><p className="mb-3 text-xs font-semibold uppercase text-success">Sizning tayyorgarlik maydoningiz</p><h1 className="font-display text-2xl md:text-3xl">Salom, {data.profile.full_name || 'abituriyent'}!</h1><p className="mt-3 text-muted-foreground">Bugungi kichik qadam — ertangi katta natija.</p></div><Button asChild><Link to="/exam/new">Yangi imtihon <ArrowRight/></Link></Button></div>
    <div className="my-9 grid gap-5 sm:grid-cols-3">{[{ icon: ClipboardCheck, label: 'Yakunlangan imtihonlar', value: String(finished.length), unit:'ta' },{ icon: Trophy, label:'Eng yuqori natija', value: best === null ? '—':best.toFixed(1), unit:' / 189' },{ icon: Target, label:'O‘rtacha natija', value:average === null ? '—':average.toFixed(1), unit:' ball' }].map(s => <div key={s.label} className="rounded-lg border bg-card p-5"><div className="flex items-center justify-between text-muted-foreground"><span className="text-sm">{s.label}</span><s.icon className="h-5 w-5 text-primary"/></div><p className="mt-5 font-mono text-3xl">{s.value}<span className="ml-1 text-sm text-muted-foreground">{s.unit}</span></p></div>)}</div>
    {!user.email_confirmed_at && <p className="mb-6 border-l-2 border-warning pl-4 text-warning">Imtihonni boshlash uchun emailingizni tasdiqlang.</p>}
    <div className="mb-4 flex items-center justify-between"><h2 className="font-display text-lg">So‘nggi urinishlar</h2><Button variant="link" asChild><Link to="/history">Barchasi <ArrowRight/></Link></Button></div><AttemptList attempts={data.attempts.slice(0,5)}/>
    <section className="mt-10"><div className="mb-4 flex items-center gap-2"><Bell className="h-4 w-4 text-primary"/><h2 className="font-display text-lg">Bildirishnomalar</h2></div>{data.notifications.length ? <div className="divide-y">{data.notifications.slice(0,5).map(n => <div key={n.id} className="py-4"><p className="font-medium">{n.title}</p><p className="mt-1 text-sm text-muted-foreground">{n.body}</p></div>)}</div>:<p className="text-sm text-muted-foreground">Yangi bildirishnomalar yo‘q.</p>}</section>
  </PageShell>;
}
