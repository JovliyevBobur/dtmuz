import { describe, expect, it } from 'vitest';
import { bulkTemplates, parseBulkQuestions } from '@/lib/bulk-test-import';

describe('Bulk questions and answer keys', () => {
  it('preserves lowercase biology matching bands, nested numbers and scientist initials', () => {
    const input = bulkTemplates(30);
    const text = input.questions.replace('4. Savol matni', '4. Moslashtiring:\na) ignabargli\nb) keng bargli\nc) sporali\nd) gulli\n1) Birinchi belgi\n2) Ikkinchi belgi\nA. Oparin fikri');
    const result = parseBulkQuestions(text, input.answers, 30);
    expect(result[3]?.body).toBe('Moslashtiring:\na) ignabargli\nb) keng bargli\nc) sporali\nd) gulli\n1) Birinchi belgi\n2) Ikkinchi belgi\nA. Oparin fikri');
    expect(result[3]?.options.A).toBe('Birinchi variant');
  });
  it('accepts inline uppercase options and preserves lowercase lists inside an answer', () => {
    const input = bulkTemplates(10);
    const text = input.questions.replace('A) Birinchi variant\nB) Ikkinchi variant\nC) Uchinchi variant\nD) To‘rtinchi variant', 'A) Birinchi variant\na) ichki band\nB) Ikkinchi variant C) Uchinchi variant D) To‘rtinchi variant');
    const result = parseBulkQuestions(text, input.answers, 10);
    expect(result[0]?.options.A).toBe('Birinchi variant\na) ichki band');
    expect(result[0]?.options.D).toBe('To‘rtinchi variant');
  });
  it('continues to reject genuine duplicate uppercase options', () => {
    const input = bulkTemplates(10);
    expect(() => parseBulkQuestions(input.questions.replace('A) Birinchi variant', 'A) Birinchi variant\nA) Takror'), input.answers, 10)).toThrow('A varianti takrorlangan');
  });
  it('keeps scientist initials inside a parenthesized answer instead of treating them as duplicates', () => {
    const input = bulkTemplates(10);
    const result = parseBulkQuestions(input.questions.replace('A) Birinchi variant', 'A) Olimlar:\nA. Oparin\nB. Olim'), input.answers, 10);
    expect(result[0]?.options.A).toBe('Olimlar:\nA. Oparin\nB. Olim');
  });
  it('supports lowercase answer options when no uppercase answer block exists', () => {
    const input = bulkTemplates(10);
    expect(parseBulkQuestions(input.questions.replace(/([A-D])\)/g, key => key.toLowerCase()), input.answers, 10)[0]?.options.D).toBe('To‘rtinchi variant');
  });
  it('accepts exactly 30 questions with their 30 answer keys', () => {
    const input = bulkTemplates(30);
    const result = parseBulkQuestions(input.questions, input.answers.replace('30-A', '30-D'), 30);
    expect(result).toHaveLength(30);
    expect(result[29]?.correct).toBe('D');
    expect(() => parseBulkQuestions(bulkTemplates(29).questions, input.answers, 30)).toThrow();
  });
  it('accepts exactly 10 questions with their 10 answer keys', () => {
    const input = bulkTemplates(10);
    expect(parseBulkQuestions(input.questions, input.answers, 10)).toHaveLength(10);
    expect(() => parseBulkQuestions(bulkTemplates(11).questions, input.answers, 10)).toThrow();
  });
  it('rejects missing, duplicate and out-of-range answer keys', () => {
    const input = bulkTemplates(10);
    expect(() => parseBulkQuestions(input.questions, input.answers.replace('10-A', ''), 10)).toThrow();
    expect(() => parseBulkQuestions(input.questions, `${input.answers}\n1-B`, 10)).toThrow();
    expect(() => parseBulkQuestions(input.questions, `${input.answers}\n11-B`, 10)).toThrow();
  });
  it('rejects missing options and repeated question numbers', () => {
    const input = bulkTemplates(10);
    expect(() => parseBulkQuestions(input.questions.replace('A) Birinchi variant', 'A)'), input.answers, 10)).toThrow();
    expect(() => parseBulkQuestions(input.questions.replace('2. Savol', '1. Savol'), input.answers, 10)).toThrow();
  });
  it('preserves multiline question text and parses lowercase answer keys', () => {
    const input = bulkTemplates(10);
    const result = parseBulkQuestions(input.questions.replace('1. Savol matni', '1) Tenglama:\n2x + 1 = 5'), input.answers.toLowerCase().replaceAll('-', ')'), 10);
    expect(result[0]?.body).toBe('Tenglama:\n2x + 1 = 5');
    expect(result[0]?.correct).toBe('A');
  });
  it('accepts spaced answer keys from text PDFs', () => {
    const input = bulkTemplates(10);
    const keys = input.answers.replaceAll('-A', '. A');
    expect(parseBulkQuestions(input.questions, keys, 10)[9]?.correct).toBe('A');
  });
});