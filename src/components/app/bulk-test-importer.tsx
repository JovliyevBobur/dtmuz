import { useState } from 'react';
import { CheckCircle2, Download, FileUp, Save } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { supabase } from '@/integrations/supabase/client';
import { friendlyError } from '@/lib/errors';
import { bulkTemplates, parseBulkQuestions, type BulkQuestion } from '@/lib/bulk-test-import';
import { bulkFileAccept, bulkFileFormats, readBulkImportFile } from '@/lib/bulk-import-file';
import { QuestionImagePicker } from '@/components/app/question-image-picker';
import { questionImageExtension } from '@/lib/question-image';

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }));
  const anchor = document.createElement('a'); anchor.href = url; anchor.download = name; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function BulkTestImporter({ subjectId, expected, testSetId, existingTitle, onSaved }: {
  subjectId: string; expected: number; testSetId?: string; existingTitle?: string; onSaved: (id: string) => Promise<void>;
}) {
  const [title, setTitle] = useState(existingTitle ?? '');
  const [questions, setQuestions] = useState('');
  const [answers, setAnswers] = useState('');
  const [preview, setPreview] = useState<BulkQuestion[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [saved, setSaved] = useState(false);
  const [images, setImages] = useState<Record<number, File>>({});
  const templates = bulkTemplates(expected);
  function change(value: string, target: 'questions' | 'answers') {
    if (target === 'questions') { setQuestions(value); setImages({}); } else setAnswers(value);
    setPreview(null); setError('');
  }
  async function readFile(file: File | undefined, target: 'questions' | 'answers') {
    if (!file) return;
    setReading(true); setError(''); setPreview(null);
    try {
      const text = await readBulkImportFile(file, target);
      change(text, target); toast.success(`${file.name} o‘qildi.`);
    } catch (e) { setError(e instanceof Error ? e.message : 'Faylni o‘qib bo‘lmadi.'); }
    finally { setReading(false); }
  }
  function check() {
    try { setPreview(parseBulkQuestions(questions, answers, expected)); setError(''); }
    catch (e) { setPreview(null); setError(e instanceof Error ? e.message : 'Savollarni tekshiring.'); }
  }
  async function save() {
    if (!preview || busy || saved) return;
    if (!title.trim()) { setError('Test nomini kiriting.'); return; }
    setBusy(true); setError('');
    const uploaded: string[] = [];
    let committed = false;
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId) throw new Error('Qayta tizimga kiring.');
      const payload = [];
      for (const [index, question] of preview.entries()) {
        const image = images[index];
        if (!image) { payload.push(question); continue; }
        const path = `${userId}/${crypto.randomUUID()}.${questionImageExtension(image.type)}`;
        const result = await supabase.storage.from('question-assets').upload(path, image, { contentType: image.type, upsert: false });
        if (result.error) throw result.error;
        uploaded.push(path);
        payload.push({ ...question, image_path: path });
      }
      const { data, error: requestError } = await supabase.rpc('bulk_import_test_questions', {
        p_subject: subjectId, p_title: title.trim(), p_questions: payload,
        ...(testSetId ? { p_test_set: testSetId } : {}),
      });
      if (requestError) throw requestError;
      if (!data) throw new Error('Saqlangan to‘plam topilmadi.');
      committed = true;
      setSaved(true); toast.success(`${preview.length} ta savol va javoblari saqlandi.`);
      await onSaved(data);
    } catch (e) {
      if (!committed && uploaded.length) await supabase.storage.from('question-assets').remove(uploaded);
      setError(friendlyError(e));
    }
    finally { setBusy(false); }
  }
  if (expected !== 10 && expected !== 30) return <p className="py-5 text-sm text-warning">Bu fan uchun {expected} ta savol belgilangan. Ommaviy yuklash 10 yoki 30 savolli fanlar uchun mavjud.</p>;
  return <section className="mt-6 border-y py-6" aria-label="Savollarni bir martada yuklash">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-display text-xl">{expected} ta savol va javoblar</h2><div className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => download(`savollar-${expected}.txt`, templates.questions)}><Download/>Savollar namunasi</Button><Button size="sm" variant="outline" onClick={() => download(`javoblar-${expected}.txt`, templates.answers)}><Download/>Javoblar namunasi</Button></div></div>
    <fieldset disabled={busy || reading || saved} className="mt-6 space-y-5">
      {!testSetId && <div className="max-w-xl space-y-2"><Label htmlFor="bulk-title">Test to‘plami nomi</Label><Input id="bulk-title" maxLength={200} required value={title} onChange={e => setTitle(e.target.value)}/></div>}
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="bulk-questions">Savollar · {expected} ta</Label><Button variant="outline" size="sm" asChild><label htmlFor="bulk-question-file"><FileUp/>Savollar fayli</label></Button><input id="bulk-question-file" aria-label="Savollar fayli" className="sr-only" type="file" accept={bulkFileAccept} onChange={e => { void readFile(e.target.files?.[0], 'questions'); e.target.value = ''; }}/></div><p className="text-xs text-muted-foreground">{bulkFileFormats}</p><Textarea id="bulk-questions" className="min-h-80 font-mono text-sm" value={questions} onChange={e => change(e.target.value, 'questions')} placeholder={'1. Savol matni\nA) Birinchi variant\nB) Ikkinchi variant\nC) Uchinchi variant\nD) To‘rtinchi variant\n\n2. Savol matni…'}/></div>
        <div className="min-w-0 space-y-3"><div className="flex flex-wrap items-center justify-between gap-2"><Label htmlFor="bulk-answers">Javob kalitlari · {expected} ta</Label><Button variant="outline" size="sm" asChild><label htmlFor="bulk-answer-file"><FileUp/>Javoblar fayli</label></Button><input id="bulk-answer-file" aria-label="Javoblar fayli" className="sr-only" type="file" accept={bulkFileAccept} onChange={e => { void readFile(e.target.files?.[0], 'answers'); e.target.value = ''; }}/></div><p className="text-xs text-muted-foreground">{bulkFileFormats}</p><Textarea id="bulk-answers" className="min-h-80 font-mono text-sm" value={answers} onChange={e => change(e.target.value, 'answers')} placeholder={'1-A\n2-C\n3-B\n4-D\n…'}/></div>
      </div>
      <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={check}><CheckCircle2/>{reading ? 'Fayl o‘qilmoqda…' : 'Savol va javoblarni tekshirish'}</Button>{preview && <Button onClick={save}><Save/>{busy ? 'Saqlanmoqda…' : `${expected} ta savolni saqlash`}</Button>}</div>
    </fieldset>
    {error && <p role="alert" className="mt-4 break-words text-sm text-destructive">{error}</p>}
    {saved && <p role="status" className="mt-4 text-sm text-success">{expected} ta savol va javoblari saqlandi.</p>}
    {preview && <div className="mt-6"><p className="mb-4 flex items-center gap-2 text-sm text-success"><CheckCircle2 className="h-4 w-4"/>{preview.length} ta savol · {preview.length} ta javob · Tayyor</p><div className="max-h-96 overflow-y-auto divide-y border-y">{preview.map((q, i) => <details key={i} className="py-3"><summary className="cursor-pointer break-words text-sm font-medium">{i + 1}. {q.body} <span className="ml-2 font-mono text-success">[{q.correct}]</span></summary><div className="mt-3 grid gap-2 pl-4">{Object.entries(q.options).map(([key, value]) => <p key={key} className={`whitespace-pre-wrap break-words text-sm ${key === q.correct ? 'text-success' : 'text-muted-foreground'}`}>{key}) {value}</p>)}<QuestionImagePicker number={i + 1} file={images[i]} disabled={busy || saved || reading} onError={setError} onChange={file => setImages(current => { const next = { ...current }; if (file) next[i] = file; else delete next[i]; return next; })}/></div></details>)}</div></div>}
  </section>;
}