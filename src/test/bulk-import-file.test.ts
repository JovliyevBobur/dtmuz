import { describe, expect, it } from 'vitest';
import { readBulkImportFile, tableToImportText, wordHtmlToImportText } from '@/lib/bulk-import-file';
import { parseBulkQuestions } from '@/lib/bulk-test-import';

const rows = Array.from({ length: 10 }, (_, i) => [i + 1, `Savol ${i + 1}`, 'Birinchi', 'Ikkinchi', 'Uchinchi', 'To‘rtinchi']);
const answers = Array.from({ length: 10 }, (_, i) => [i + 1, 'B']);
const file = (name: string, content: string, size = content.length) => ({ name, size,
  text: async () => content, arrayBuffer: async () => new TextEncoder().encode(content).buffer });

describe('Document bulk import', () => {
  it('converts spreadsheet questions and answer tables into a valid 10-question batch', () => {
    const result = parseBulkQuestions(tableToImportText([['Raqam', 'Savol', 'A', 'B', 'C', 'D'], ...rows], 'questions'), tableToImportText([['Raqam', 'Javob'], ...answers], 'answers'), 10);
    expect(result).toHaveLength(10);
    expect(result[9]?.correct).toBe('B');
    expect(result[0]?.options.C).toBe('Uchinchi');
  });
  it('reads CSV questions and keys, preserving quoted commas and multiline cells', async () => {
    const questions = await readBulkImportFile(file('savollar.csv', '1,"Savol, matni\nikkinchi qator",A,B,C,D'), 'questions');
    expect(questions).toBe('1. Savol, matni\nikkinchi qator\nA) A\nB) B\nC) C\nD) D');
    expect(await readBulkImportFile(file('javob.csv', '1;D\n2;A'), 'answers')).toBe('1-D\n\n2-A');
  });
  it('extracts Word paragraphs, line breaks and automatically numbered lists', () => {
    expect(wordHtmlToImportText('<ol><li><p>Savol</p><ol><li>A variant</li><li>B variant</li><li>C variant</li><li>D variant</li></ol></li></ol>', 'questions')).toBe('1. Savol\nA) A variant\nB) B variant\nC) C variant\nD) D variant');
    expect(wordHtmlToImportText('<p>1-A<br>2-C</p><script>bad</script><img src="https://example.com/secret">', 'answers')).toBe('1-A\n2-C');
  });
  it('extracts Word answer tables', () => {
    expect(wordHtmlToImportText('<table><tr><td>1</td><td>D</td></tr><tr><td>2</td><td>B</td></tr></table>', 'answers')).toBe('1-D\n\n2-B');
  });
  it('reads TXT and Markdown without altering their text', async () => {
    for (const extension of ['txt', 'md']) expect(await readBulkImportFile(file(`savol.${extension}`, '1. Savol\nA) Variant'), 'questions')).toBe('1. Savol\nA) Variant');
  });
  it('rejects uploads over the existing 10 MB limit', async () => {
    await expect(readBulkImportFile(file('savol.txt', 'ok', 10 * 1024 * 1024 + 1), 'questions')).rejects.toThrow('10 MB');
    expect(await readBulkImportFile(file('savol.txt', 'ok', 10 * 1024 * 1024), 'questions')).toBe('ok');
  });
  it('rejects unsupported, empty and malformed files', async () => {
    await expect(readBulkImportFile(file('old.doc', 'x'), 'questions')).rejects.toThrow('.docx');
    await expect(readBulkImportFile(file('old.xls', 'x'), 'questions')).rejects.toThrow('.xlsx');
    await expect(readBulkImportFile(file('empty.md', ' '), 'questions')).rejects.toThrow();
    expect(() => tableToImportText([[1, 'Question']], 'questions')).toThrow('6 ustun');
    expect(() => tableToImportText([[1, 'B', 'C']], 'answers')).toThrow('2 ustun');
  });
});