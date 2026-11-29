import { describe, it, expect } from 'vitest';
import {
  validateArticle, validateHighlight, validateNote, validateTag,
  validateReadingRoomData, normalizeTagName, ValidationError,
} from '../src/core/model';

const now = '2026-11-29T21:00:00.000Z';

describe('normalizeTagName', () => {
  it('normalizes case, spaces and hashes', () => {
    expect(normalizeTagName('  #Web Dev ')).toBe('web-dev');
  });
  it('rejects empty', () => {
    expect(() => normalizeTagName('   ')).toThrow(ValidationError);
  });
});

describe('validateArticle', () => {
  const valid = {
    id: 'a1', title: 'T', url: 'https://example.com/x', status: 'unread',
    progress: 0.5, tags: ['t1'], createdAt: now, updatedAt: now,
  };
  it('accepts a valid article', () => {
    expect(validateArticle(valid).status).toBe('unread');
  });
  it('rejects bad url', () => {
    expect(() => validateArticle({ ...valid, url: 'not-a-url' })).toThrow(ValidationError);
  });
  it('rejects bad status', () => {
    expect(() => validateArticle({ ...valid, status: 'bogus' })).toThrow(ValidationError);
  });
  it('rejects progress out of range', () => {
    expect(() => validateArticle({ ...valid, progress: 1.5 })).toThrow(ValidationError);
  });
});

describe('validateHighlight', () => {
  it('accepts valid highlight', () => {
    const h = validateHighlight({ id: 'h1', articleId: 'a1', quote: 'q', color: 'green', createdAt: now });
    expect(h.color).toBe('green');
  });
  it('rejects bad color', () => {
    expect(() => validateHighlight({ id: 'h1', articleId: 'a1', quote: 'q', color: 'red', createdAt: now })).toThrow(ValidationError);
  });
});

describe('validateNote', () => {
  it('rejects empty body', () => {
    expect(() => validateNote({ id: 'n1', articleId: 'a1', body: ' ', createdAt: now, updatedAt: now })).toThrow(ValidationError);
  });
});

describe('validateReadingRoomData', () => {
  it('rejects dangling highlight reference', () => {
    const data = {
      articles: [{ id: 'a1', title: 'T', url: 'https://example.com', status: 'unread', progress: 0, tags: [], createdAt: now, updatedAt: now }],
      highlights: [{ id: 'h1', articleId: 'missing', quote: 'q', color: 'yellow', createdAt: now }],
      notes: [], tags: [],
    };
    expect(() => validateReadingRoomData(data)).toThrow(ValidationError);
  });
  it('accepts consistent data', () => {
    const data = {
      articles: [{ id: 'a1', title: 'T', url: 'https://example.com', status: 'done', progress: 1, tags: ['t1'], createdAt: now, updatedAt: now }],
      highlights: [{ id: 'h1', articleId: 'a1', quote: 'q', color: 'yellow', createdAt: now }],
      notes: [{ id: 'n1', articleId: 'a1', body: 'b', createdAt: now, updatedAt: now }],
      tags: [{ id: 't1', name: 'web', createdAt: now }],
    };
    expect(validateReadingRoomData(data).articles).toHaveLength(1);
  });
});
