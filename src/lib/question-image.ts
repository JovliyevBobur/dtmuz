export const QUESTION_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const questionImageAccept = 'image/jpeg,image/png,image/webp';
export function validateQuestionImage(file: Pick<File, 'type' | 'size'>) {
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw new Error('JPG, PNG yoki WebP rasm tanlang.');
  if (!file.size || file.size > QUESTION_IMAGE_MAX_BYTES) throw new Error('Rasm hajmi 5 MB dan oshmasligi kerak.');
}
export function questionImageExtension(type: string) {
  if (type === 'image/png') return 'png';
  if (type === 'image/webp') return 'webp';
  return 'jpg';
}