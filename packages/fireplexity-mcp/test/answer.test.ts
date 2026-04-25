import { describe, expect, it } from 'vitest';
import { formatAnswer, normalizeAnswerPayload } from '../src/lib/answer.js';

describe('answer helpers', () => {
  it('normalizes answer payload', () => {
    const normalized = normalizeAnswerPayload({
      answer: 'Answer text',
      citations: [{ url: 'https://example.com', title: 'Example' }],
    });

    expect(normalized.answer).toBe('Answer text');
    expect(normalized.citations).toHaveLength(1);
  });

  it('falls back to source list when citations missing', () => {
    const normalized = normalizeAnswerPayload(
      { answer: 'No citations payload' },
      [{ url: 'https://fallback.example', title: 'Fallback' }]
    );

    expect(normalized.citations).toHaveLength(1);
    expect(normalized.citations[0].url).toBe('https://fallback.example');
  });

  it('formats answer with citations', () => {
    const text = formatAnswer('Answer', [{ url: 'https://example.com', title: 'Example' }]);
    expect(text).toContain('Answer');
    expect(text).toContain('[1]');
    expect(text).toContain('https://example.com');
  });
});
