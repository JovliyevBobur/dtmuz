import { describe, expect, it } from 'vitest';
import { validateQuestionImage, QUESTION_IMAGE_MAX_BYTES } from '@/lib/question-image';
describe('Question image files', () => {
  it('accepts JPEG, PNG and WebP images', () => {
    for (const type of ['image/jpeg', 'image/png', 'image/webp']) expect(() => validateQuestionImage({ type, size: 100 })).not.toThrow();
    expect(() => validateQuestionImage({ type: 'image/svg+xml', size: 100 })).toThrow();
  });
  it('limits question images to 5 MB and rejects empty files', () => {
    expect(QUESTION_IMAGE_MAX_BYTES).toBe(5 * 1024 * 1024);
    expect(() => validateQuestionImage({ type: 'image/png', size: 5 * 1024 * 1024 })).not.toThrow();
    expect(() => validateQuestionImage({ type: 'image/png', size: 5 * 1024 * 1024 + 1 })).toThrow();
    expect(() => validateQuestionImage({ type: 'image/png', size: 0 })).toThrow();
  });
});