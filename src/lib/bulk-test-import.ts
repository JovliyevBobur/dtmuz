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
  // An answer block is an ordered A–D sequence, not any isolated a) or A. line.
  const choicePattern = /^([A-Da-d])[.)]\s*(.*)$/;
  function optionStart(lines: string[], uppercaseOnly = false): number {
    for (const uppercase of uppercaseOnly ? [true] : [true, false]) {
      const candidates = lines.flatMap((line, index) => {
        const match = line.match(choicePattern);
        const key = match?.[1];
        return key && (uppercase ? key === key.toUpperCase() : key === key.toLowerCase())
          ? [{ index, key: key.toUpperCase(), marker: line.charAt(1) }] : [];
      });
      for (let i = candidates.length - 4; i >= 0; i--) {
        if (['A', 'B', 'C', 'D'].every((key, offset) => candidates[i + offset]?.key === key && candidates[i + offset]?.marker === candidates[i]?.marker)) {
          return candidates[i]?.index ?? -1;
        }
      }
    }
    return -1;
  }
  let number = 0;
  let lines: string[] = [];
  function finish() {
    const start = optionStart(lines);
    if (start < 0) throw new Error(`${number}-savolda ketma-ket A, B, C va D variantlari topilmadi.`);
    // Uppercase parenthesized duplicate answers are errors; scientist initials and
    // lowercase matching lists before the real answers remain question text.
    const prefix = lines.slice(0, start);
    if (prefix.some(line => /^A\)/.test(line))) throw new Error(`${number}-savolda A varianti takrorlangan. Savol ichidagi bandlarni a), b) shaklida yozing.`);
    const options: Record<OptionKey, string> = { A: '', B: '', C: '', D: '' };
    const uppercase = lines[start]?.match(choicePattern)?.[1] === 'A';
    const marker = lines[start]?.charAt(1);
    const seen = new Set<OptionKey>();
    let option: OptionKey | null = null;
    for (const line of lines.slice(start)) {
      const match = line.match(choicePattern);
      const rawKey = match?.[1];
      const key = rawKey?.toUpperCase();
      if (rawKey && key && isKey(key) && line.charAt(1) === marker && (uppercase ? rawKey === key : rawKey === rawKey.toLowerCase())) {
        if (seen.has(key)) throw new Error(`${number}-savolda ${key} varianti takrorlangan.`);
        seen.add(key); option = key; options[key] = match?.[2] ?? '';
      } else if (option) options[option] += `${options[option] ? '\n' : ''}${line}`;
    }
    questions.push({ number, body: prefix.join('\n'), options });
  }
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
    .replace(/[ \t]+(?=[A-D]\)\s+)/g, '\n');
  const uppercaseAnswers = ['B', 'C', 'D'].every(key => new RegExp(`^${key}[.)]`, 'm').test(normalized));
  for (const raw of normalized.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const start = line.match(/^(\d+)[.)]\s*(.*)$/);
    if (start && (!number || optionStart(lines, uppercaseAnswers) >= 0)) {
      if (number) finish();
      number = Number(start[1]); lines = [start[2] ?? ''];
    } else if (number) lines.push(line);
    else throw new Error('Savollar 1. yoki 1) raqami bilan boshlanishi kerak.');
  }
  if (number) finish();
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