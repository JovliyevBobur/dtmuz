export const bulkFileAccept = '.pdf,.txt,.docx,.xlsx,.csv,.md';
export const bulkFileFormats = 'Word · Excel · PDF · TXT · CSV · MD';
export type ImportTarget = 'questions' | 'answers';
type ImportFile = Pick<File, 'name' | 'size' | 'text' | 'arrayBuffer'>;

// Tables use: number, question, A, B, C, D; answer tables use: number, key.
export function tableToImportText(rows: readonly (readonly unknown[])[], target: ImportTarget): string {
  const populated = rows.map(row => row.map(cell => cell == null ? '' : String(cell).trim()))
    .filter(row => row.some(Boolean));
  const first = populated[0];
  if (first && /^(raqam|№|no\.?|number|savol raqami)$/i.test(first[0] ?? '')) populated.shift();
  return populated.map((row, index) => {
    if (row.length === 1) return row[0] ?? '';
    const number = row[0] ?? '';
    if (!/^\d+$/.test(number)) throw new Error(`${index + 1}-qatorda savol raqami noto‘g‘ri.`);
    if (target === 'answers') {
      if (row.length !== 2) throw new Error('Javoblar jadvalida 2 ustun kerak: raqam va javob.');
      return `${number}-${row[1] ?? ''}`;
    }
    if (row.length !== 6) throw new Error('Savollar jadvalida 6 ustun kerak: raqam, savol, A, B, C, D.');
    return `${number}. ${row[1] ?? ''}\nA) ${row[2] ?? ''}\nB) ${row[3] ?? ''}\nC) ${row[4] ?? ''}\nD) ${row[5] ?? ''}`;
  }).join('\n\n');
}

// Read Word text without ever mounting document HTML or loading external images.
export function wordHtmlToImportText(html: string, target: ImportTarget): string {
  const document = new DOMParser().parseFromString(html, 'text/html');
  function text(node: Node, depth = 0): string {
    if (node.nodeType === 3) return node.textContent ?? '';
    if (!(node instanceof Element)) return '';
    if (node.tagName === 'TABLE') {
      const rows = Array.from(node.querySelectorAll('tr')).map(row =>
        Array.from(row.children).map(cell => cell.textContent ?? ''));
      return `${tableToImportText(rows, target)}\n`;
    }
    if (node.tagName === 'OL' || node.tagName === 'UL') {
      return Array.from(node.children).map((item, index) => {
        const prefix = node.tagName === 'OL' ? (depth === 0 ? `${index + 1}. ` : `${String.fromCharCode(65 + index)}) `) : '';
        return `${prefix}${Array.from(item.childNodes).map(child => text(child, depth + 1)).join('')}\n`;
      }).join('');
    }
    if (['SCRIPT', 'STYLE', 'IMG'].includes(node.tagName)) return '';
    if (node.tagName === 'BR') return '\n';
    const value = Array.from(node.childNodes).map(child => text(child, depth)).join('');
    return `${value}${['P', 'DIV', 'H1', 'H2', 'H3'].includes(node.tagName) ? '\n' : ''}`;
  }
  return Array.from(document.body.childNodes).map(node => text(node)).join('').trim();
}

export async function readBulkImportFile(file: ImportFile, target: ImportTarget): Promise<string> {
  if (file.size > 10 * 1024 * 1024) throw new Error('Fayl hajmi 10 MB dan oshmasligi kerak.');
  const extension = file.name.split('.').pop()?.toLowerCase();
  let result: string;
  switch (extension) {
    case 'pdf': {
      const { extractText } = await import('unpdf');
      result = (await extractText(new Uint8Array(await file.arrayBuffer()), { mergePages: true })).text;
      break;
    }
    case 'docx': {
      const { default: mammoth } = await import('mammoth/mammoth.browser.js');
      const document = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }, { externalFileAccess: false });
      result = wordHtmlToImportText(document.value, target);
      break;
    }
    case 'xlsx': {
      const { readSheet } = await import('read-excel-file/browser');
      result = tableToImportText(await readSheet(await file.arrayBuffer()), target);
      break;
    }
    case 'csv': {
      const { default: Papa } = await import('papaparse');
      const parsed = Papa.parse<string[]>(await file.text(), { skipEmptyLines: 'greedy' });
      if (parsed.errors.length) throw new Error('CSV fayli buzilgan: ustunlar va qo‘shtirnoqlarni tekshiring.');
      result = tableToImportText(parsed.data, target);
      break;
    }
    case 'txt': case 'md': result = await file.text(); break;
    case 'doc': throw new Error('Eski .doc faylini Word orqali .docx shaklida saqlab, qayta yuklang.');
    case 'xls': throw new Error('Eski .xls faylini Excel orqali .xlsx shaklida saqlab, qayta yuklang.');
    default: throw new Error('DOCX, XLSX, PDF, TXT, CSV yoki MD fayl tanlang.');
  }
  if (!result.trim()) throw new Error('Faylda matn topilmadi. Skan yoki rasm o‘rniga matnli hujjat tanlang.');
  return result;
}