import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flag, Clock, CheckCircle2, WifiOff, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { PageShell } from '@/components/app/site-footer';
import { pageHead } from '@/components/app/public-layout';
import { StorageImage } from '@/components/app/storage-image';
import { sessionOptions } from '@/lib/exam-data';
import { blockLabel } from '@/lib/brand';
import { friendlyError } from '@/lib/errors';
import { supabase } from '@/integrations/supabase/client';
export const Route = createFileRoute('/_authenticated/exam/$attemptId')({ head: () => pageHead('Imtihon', 'Vaqtli sinov imtihoni. Javoblar avtomatik saqlanadi.'), loader: ({ context, params }) => context.queryClient.ensureQueryData(sessionOptions(params.attemptId)), component: Exam });
function Exam() {
  const { attemptId } = Route.useParams(); const { data } = useSuspenseQuery(sessionOptions(attemptId)); const navigate = useNavigate();
  const [position,setPosition] = useState(0); const [answers,setAnswers] = useState<Record<string,string|null>>(() => Object.fromEntries(data.answers.map(a => [a.question_id,a.selected])));
  const [flags,setFlags] = useState<Record<string,boolean>>(() => Object.fromEntries(data.answers.map(a => [a.question_id,a.flagged])));
  const [remaining,setRemaining] = useState(0); const [online,setOnline] = useState(true); const [saving,setSaving] = useState(false); const [error,setError] = useState(''); const [confirm,setConfirm] = useState(false); const [submitting,setSubmitting] = useState(false);
  const pending = useRef(new Map<string,string|null>()); const processing = useRef(false); const clock = useRef({ expires:Date.parse(data.attempt.expires_at ?? ''), offset:Date.parse(data.attempt.server_now ?? '')-Date.now() });
  const storageKey = `ap-pending-${attemptId}`;
  const goResult = useCallback(() => navigate({ to:'/results/$attemptId',params:{attemptId}, replace:true }),[navigate,attemptId]);
  const flush = useCallback(async () => {
    if (processing.current || !navigator.onLine) return;
    processing.current = true; setSaving(true);
    try {
      while (pending.current.size) {
        const entry = pending.current.entries().next().value; if (!entry) break;
        const [questionId,option] = entry;
        const { data: result,error } = await supabase.rpc('save_exam_answer',{ p_attempt:attemptId,p_question:questionId,p_option:option as string });
        if (error) throw error;
        const r = result as { ok?:boolean; status?:string };
        if (!r.ok) { pending.current.clear(); sessionStorage.removeItem(storageKey); await goResult(); return; }
        if (pending.current.get(questionId) === option) pending.current.delete(questionId);
        sessionStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(pending.current)));
      }
      setError('');
    } catch (e) { setError(friendlyError(e)); } finally { processing.current = false; setSaving(false); }
  },[attemptId,goResult,storageKey]);
  useEffect(() => {
    if (data.attempt.status !== 'in_progress') { void goResult(); return; }
    setOnline(navigator.onLine);
    try {
      const cached: unknown = JSON.parse(sessionStorage.getItem(storageKey) ?? '{}');
      if (cached && typeof cached === 'object') for (const [id,value] of Object.entries(cached)) {
        if (data.questions.some(q => q.id === id) && (value === null || ['A','B','C','D'].includes(String(value)))) {
          pending.current.set(id,value as string|null); setAnswers(a => ({...a,[id]:value as string|null}));
        }
      }
    } catch { sessionStorage.removeItem(storageKey); }
    void flush();
    const updateOnline = () => { setOnline(navigator.onLine); if (navigator.onLine) void flush(); };
    const tick = () => setRemaining(Math.max(0,Math.ceil((clock.current.expires-Date.now()-clock.current.offset)/1000)));
    tick(); const timer = window.setInterval(tick,1000);
    async function heartbeat() {
      if (!navigator.onLine) return;
      const { data: result,error } = await supabase.rpc('exam_heartbeat',{ p_attempt:attemptId });
      if (error) return;
      const r = result as { status?:string; expires_at?:string; server_now?:string };
      if (r.status && r.status !== 'in_progress') { sessionStorage.removeItem(storageKey); void goResult(); return; }
      if (r.server_now && r.expires_at) clock.current = {expires:Date.parse(r.expires_at),offset:Date.parse(r.server_now)-Date.now()};
      void flush();
    }
    const poll = window.setInterval(heartbeat,15000); void heartbeat();
    window.addEventListener('online',updateOnline); window.addEventListener('offline',updateOnline);
    const beforeLeave = (e: BeforeUnloadEvent) => { if (pending.current.size) e.preventDefault(); };
    window.addEventListener('beforeunload',beforeLeave);
    return () => { clearInterval(timer);clearInterval(poll);window.removeEventListener('online',updateOnline);window.removeEventListener('offline',updateOnline);window.removeEventListener('beforeunload',beforeLeave); };
  },[attemptId,data,flush,goResult,storageKey]);
  function answer(id:string,value:string|null) { setAnswers(a => ({...a,[id]:value}));pending.current.set(id,value);sessionStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(pending.current)));void flush(); }
  async function toggleFlag(id:string) { const value = !flags[id]; const { data: result,error } = await supabase.rpc('toggle_review_flag',{p_attempt:attemptId,p_question:id,p_flag:value}); if (error) setError(friendlyError(error)); else if ((result as {ok?:boolean}).ok) setFlags(f => ({...f,[id]:value})); }
  async function submit() { setSubmitting(true);setError('');await flush();if (pending.current.size || processing.current) { setError('Avval javoblar saqlanishini kuting. Internet ulanishini tekshiring.');setSubmitting(false);return; }const {error} = await supabase.rpc('submit_exam',{p_attempt:attemptId});if (error) {setError(friendlyError(error));setSubmitting(false);} else {sessionStorage.removeItem(storageKey);await goResult();} }
  const question = data.questions[position]; const answered = data.questions.filter(q => Boolean(answers[q.id])).length;
  if (!question || data.attempt.status !== 'in_progress') return <PageShell><p>Natijaga o‘tilmoqda…</p></PageShell>;
  const subject = data.blocks.find(b => b.subject_id === question.subject_id)?.subject_name;
  return <PageShell><div className="flex flex-wrap items-center justify-between gap-4 border-b pb-5"><div><p className="text-xs text-muted-foreground">{blockLabel(question.block_type)}</p><h1 className="mt-1 font-display text-xl">{subject}</h1></div><div className="flex items-center gap-5"><span className="hidden text-xs text-muted-foreground sm:flex sm:items-center sm:gap-2">{!online ? <><WifiOff className="h-4 w-4"/>Internet uzildi</>:saving || pending.current.size ? 'Saqlanmoqda…':<><CheckCircle2 className="h-4 w-4 text-success"/>Saqlangan</>}</span><p className={`flex items-center gap-2 font-mono text-xl ${remaining < 300 ? 'text-destructive':'text-primary'}`}><Clock className="h-5 w-5"/>{String(Math.floor(remaining/60)).padStart(2,'0')}:{String(remaining%60).padStart(2,'0')}</p></div></div>
    {!online && <p className="mt-4 border-l-2 border-warning pl-3 text-sm text-warning">Javoblar shu qurilmada saqlanadi. Internet qaytgach yuboriladi. Imtihon vaqti davom etadi.</p>}
    <div className="mt-7 grid gap-8 lg:grid-cols-[1fr_280px]"><section><div className="mb-6 flex items-center justify-between"><span className="font-mono text-sm text-muted-foreground">SAVOL {question.position} / 90</span><Button variant={flags[question.id] ? 'secondary':'ghost'} size="sm" disabled={!online} onClick={() => toggleFlag(question.id)}><Flag className={flags[question.id] ? 'text-warning':''}/>{flags[question.id] ? 'Belgilangan':'Belgilash'}</Button></div><h2 className="whitespace-pre-wrap text-xl leading-relaxed">{question.body}</h2><StorageImage path={question.image_path} alt="Savol rasmi" className="mt-5 max-h-80 max-w-full rounded-md border"/><div className="mt-7 space-y-3">{question.options.map(o => <Button key={o.key} variant={answers[question.id] === o.key ? 'secondary':'outline'} disabled={remaining === 0} onClick={() => answer(question.id,o.key)} className={`h-auto min-h-16 w-full justify-start gap-4 whitespace-normal p-4 text-left text-base ${answers[question.id] === o.key ? 'ring-1 ring-primary':''}`}><span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border font-mono text-primary">{o.key}</span><span><span className="whitespace-pre-wrap">{o.body}</span><StorageImage path={o.image_path} alt={`${o.key} variant rasmi`}/></span></Button>)}</div><div className="mt-6 flex flex-wrap justify-between gap-3"><Button variant="outline" disabled={position === 0} onClick={() => setPosition(v => v-1)}><ArrowLeft/>Oldingi</Button><Button variant="ghost" disabled={!answers[question.id] || remaining === 0} onClick={() => answer(question.id,null)}>Javobni tozalash</Button><Button variant="outline" disabled={position >= data.questions.length-1} onClick={() => setPosition(v => v+1)}>Keyingi<ArrowRight/></Button></div>{error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}</section><aside className="lg:border-l lg:pl-6"><div className="mb-4 flex justify-between text-sm"><span>Javob berilgan</span><strong>{answered} / 90</strong></div><div className="space-y-5">{['main_1','main_2','compulsory'].map(block => <div key={block}><h3 className="mb-3 text-xs font-semibold text-muted-foreground">{blockLabel(block)}</h3><div className="grid grid-cols-6 gap-2">{data.questions.map((q,i) => q.block_type === block && <Button key={q.id} size="icon" variant={answers[q.id] ? 'default':'outline'} aria-label={`${q.position}-savol`} onClick={() => setPosition(i)} className={`relative h-8 w-full font-mono text-xs ${i === position ? 'ring-2 ring-primary ring-offset-2 ring-offset-background':''}`}>{q.position}{flags[q.id] && <span className="absolute right-0 top-0 h-2 w-2 rounded-full bg-warning"/>}</Button>)}</div></div>)}</div><Button className="mt-7 w-full" disabled={!online || submitting} onClick={() => setConfirm(true)}><Send/>Topshirish</Button><p className="mt-3 text-xs text-muted-foreground">Vaqt tugaganda imtihon avtomatik topshiriladi.</p></aside></div>
    <Dialog open={confirm} onOpenChange={setConfirm}><DialogContent><DialogHeader><DialogTitle>Imtihonni topshirasizmi?</DialogTitle><DialogDescription>{answered} ta savolga javob berdingiz. {data.questions.length-answered} ta savol javobsiz. Topshirgandan so‘ng javoblarni o‘zgartirib bo‘lmaydi.</DialogDescription></DialogHeader>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<DialogFooter><Button variant="outline" onClick={() => setConfirm(false)} disabled={submitting}>Davom etish</Button><Button onClick={submit} disabled={submitting || !online}>{submitting ? 'Topshirilmoqda…':'Ha, topshirish'}</Button></DialogFooter></DialogContent></Dialog>
  </PageShell>;
}
