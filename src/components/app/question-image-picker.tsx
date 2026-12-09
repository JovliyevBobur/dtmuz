import { useEffect, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { questionImageAccept, validateQuestionImage } from '@/lib/question-image';

export function QuestionImagePicker({ number, file, disabled, onChange, onError }: {
  number: number; file: File | undefined; disabled: boolean;
  onChange: (file: File | undefined) => void; onError: (message: string) => void;
}) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    if (!file) { setUrl(null); return; }
    const next = URL.createObjectURL(file);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [file]);
  async function select(file: File | undefined) {
    if (!file) return;
    try {
      validateQuestionImage(file);
      const bitmap = await createImageBitmap(file);
      bitmap.close();
      onChange(file); onError('');
    } catch (error) {
      onError(error instanceof Error && error.message.includes('rasm') ? error.message : 'Rasmni o‘qib bo‘lmadi. JPG, PNG yoki WebP rasm tanlang.');
    }
  }
  return <div className="mt-4 space-y-3">
    {url && <img src={url} alt={`${number}-savol rasmi`} className="max-h-72 max-w-full rounded-md border object-contain"/>}
    <div className="flex flex-wrap items-center gap-2">
      <Button variant="outline" size="sm" disabled={disabled} asChild><label htmlFor={`question-image-${number}`}><ImagePlus/>{file ? 'Rasmni almashtirish' : 'Rasm biriktirish'}</label></Button>
      <input id={`question-image-${number}`} type="file" className="sr-only" accept={questionImageAccept} disabled={disabled} aria-label={`${number}-savolga rasm`} onChange={event => { void select(event.target.files?.[0]); event.target.value = ''; }}/>
      {file && <Button variant="ghost" size="icon" disabled={disabled} aria-label={`${number}-savol rasmini olib tashlash`} title="Rasmni olib tashlash" onClick={() => onChange(undefined)}><Trash2/></Button>}
      <span className="break-all text-xs text-muted-foreground">{file?.name ?? 'JPG · PNG · WebP · 5 MB'}</span>
    </div>
  </div>;
}