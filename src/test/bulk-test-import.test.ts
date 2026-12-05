import { describe, expect, it } from 'vitest';
import { bulkTemplates, parseBulkQuestions } from '@/lib/bulk-test-import';

describe('Bulk questions and answer keys', () => {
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