import { z } from 'zod';

export const bulkQuestionSchema = z.object({
  body: z.string().trim().min(1).max(20000),
  options: z.object({ A: z.string().trim().min(1).max(10000), B: z.string().trim().min(1).max(10000), C: z.string().trim().min(1).max(10000), D: z.string().trim().min(1).max(10000) }),
  correct: z.enum(['A', 'B', 'C', 'D']),
});
export type BulkQuestion = z.infer<typeof bulkQuestionSchema>;
type OptionKey = BulkQuestion['correct'];
const isKey = (value: string): value is OptionKey => ['A', 'B', 'C', 'D'].includes(value);

export function parseBulkQuestions(text: string, answerText: string, expected: number): BulkQuestion[] {
  if (expected !== 10 && expected !== 30) throw new Error('Bir martada 10 yoki 30 ta savol yuklanadi.');
  const questions: { number: number; body: string; options: Record<OptionKey, string> }[] = [];
  let current: typeof questions[number] | undefined;
  let option: OptionKey | null = null;
  for (const raw of text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const start = line.match(/^(\d+)[.)]\s*(.*)$/);
    const choice = line.match(/^([A-Da-d])[.)]\s*(.*)$/);
    if (start) {
      current = { number: Number(start[1]), body: start[2] ?? '', options: { A: '', B: '', C: '', D: '' } };
      questions.push(current); option = null;
    } else if (choice && current) {
      const key = choice[1]?.toUpperCase();
      if (!key || !isKey(key)) throw new Error('Variant A, B, C yoki D bo‘lishi kerak.');
      if (current.options[key]) throw new Error(`${current.number}-savolda ${key} varianti takrorlangan.`);
      option = key; current.options[key] = choice[2] ?? '';
    } else if (current) {
      if (option) current.options[option] += `${current.options[option] ? '\n' : ''}${line}`;
      else current.body += `${current.body ? '\n' : ''}${line}`;
    } else throw new Error('Savollar 1. yoki 1) raqami bilan boshlanishi kerak.');
  }
  if (questions.length !== expected) throw new Error(`${expected} ta savol kerak; ${questions.length} ta topildi.`);
  const answers = new Map<number, OptionKey>();
  const normalizedAnswers = answerText.replace(/(\d+)\s*[\-.:)=]\s*([A-Da-d])\b/g, '$1-$2');
  const tokens = normalizedAnswers.trim().split(/[\s,;]+/).filter(Boolean);
  for (const token of tokens) {
    const match = token.match(/^(\d+)[\-.:)=]?([A-Da-d])$/);
    const number = Number(match?.[1]);
    const key = match?.[2]?.toUpperCase();
    if (!match || !key || !isKey(key) || number < 1 || number > expected) throw new Error(`Javob kaliti noto‘g‘ri: ${token}. Masalan: 1-A.`);
    if (answers.has(number)) throw new Error(`${number}-savolning javobi takrorlangan.`);
    answers.set(number, key);
  }
  return questions.map((question, index) => {
    if (question.number !== index + 1) throw new Error(`Savollar 1 dan ${expected} gacha ketma-ket bo‘lishi kerak (${index + 1}-savol).`);
    const correct = answers.get(question.number);
    if (!correct) throw new Error(`${question.number}-savolning to‘g‘ri javobi kiritilmagan.`);
    const parsed = bulkQuestionSchema.safeParse({ body: question.body, options: question.options, correct });
    if (!parsed.success) throw new Error(`${question.number}-savol matni va A–D variantlarini tekshiring.`);
    return parsed.data;
  });
}

export function bulkTemplates(count: number) {
  return {
    questions: Array.from({ length: count }, (_, i) => `${i + 1}. Savol matni\nA) Birinchi variant\nB) Ikkinchi variant\nC) Uchinchi variant\nD) To‘rtinchi variant`).join('\n\n'),
    answers: Array.from({ length: count }, (_, i) => `${i + 1}-A`).join('\n'),
  };
}