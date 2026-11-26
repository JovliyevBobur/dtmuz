import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { formatDate } from '@/lib/exam-data';
// A focused view model keeps history and the dashboard consistent.
interface Row { id: string; status: string; total_score: number | null; created_at: string; subjects: { name: string } | null; second: { name: string } | null }
export function AttemptList({ attempts }: { attempts: Row[] }) {
  if (!attempts.length) return <div className="border-y py-10 text-center"><ClipboardList className="mx-auto mb-4 h-8 w-8 text-muted-foreground"/><h3 className="font-semibold">Hali imtihon topshirmadingiz</h3><p className="mt-2 text-sm text-muted-foreground">Birinchi natijangiz shu yerda saqlanadi.</p><Button asChild variant="outline" className="mt-5"><Link to="/exam/new">Fanlarni tanlash</Link></Button></div>;
  return <div className="divide-y border-y">{attempts.map(a => <div key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-5"><div><p className="font-semibold">{a.subjects?.name} <span className="text-muted-foreground">/</span> {a.second?.name}</p><p className="mt-1 text-xs text-muted-foreground">{formatDate(a.created_at)}</p></div><div className="flex items-center gap-4"><span className="font-mono text-lg">{a.status === 'in_progress' ? 'Davom etmoqda' : `${a.total_score ?? 0} / 189`}</span><Button asChild variant="outline" size="sm">{a.status === 'in_progress' ? <Link to="/exam/$attemptId" params={{ attemptId: a.id }}>Davom etish <ArrowUpRight/></Link>:<Link to="/results/$attemptId" params={{ attemptId: a.id }}>Natija <ArrowUpRight/></Link>}</Button></div></div>)}</div>;
}
