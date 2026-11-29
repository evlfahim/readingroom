import { describe, it, expect } from 'vitest';
import { searchReadingRoom } from '../src/core/search';
import { ReadingRoomData } from '../src/core/model';

const data: ReadingRoomData = {
  articles: [
    { id: 'a1', title: 'Local-first software', url: 'https://example.com/local', status: 'unread', progress: 0, tags: [], createdAt: '2026-01-01', updatedAt: '2026-01-01', excerpt: 'About local-first apps' },
    { id: 'a2', title: 'Search engines', url: 'https://example.com/search', status: 'reading', progress: 0.5, tags: [], createdAt: '2026-01-02', updatedAt: '2026-01-02' },
    { id: 'a3', title: 'Unrelated', url: 'https://example.com/other', status: 'done', progress: 1, tags: [], createdAt: '2026-01-03', updatedAt: '2026-01-03' },
  ],
  highlights: [
    { id: 'h1', articleId: 'a1', quote: 'local-first is better', color: 'yellow', createdAt: '2026-01-01' },
    { id: 'h2', articleId: 'a2', quote: 'search is fast', color: 'blue', note: 'local search', createdAt: '2026-01-02' },
  ],
  notes: [
    { id: 'n1', articleId: 'a1', body: 'remember local-first', createdAt: '2026-01-01', updatedAt: '2026-01-01' },
  ],
  tags: [],
};

describe('searchReadingRoom', () => {
  it('returns empty for empty query', () => {
    expect(searchReadingRoom(data, '')).toEqual([]);
    expect(searchReadingRoom(data, '   ')).toEqual([]);
  });

  it('finds by title with ranking', () => {
    const r = searchReadingRoom(data, 'local-first');
    expect(r[0]!.article.id).toBe('a1');
    expect(r[0]!.titleMatch).toBe(true);
  });

  it('finds by URL', () => {
    const r = searchReadingRoom(data, 'example.com/search');
    expect(r.some((m) => m.article.id === 'a2')).toBe(true);
  });

  it('finds by highlight quote', () => {
    const r = searchReadingRoom(data, 'fast');
    expect(r[0]!.article.id).toBe('a2');
    expect(r[0]!.highlights.map((h) => h.id)).toContain('h2');
  });

  it('finds by note body', () => {
    const r = searchReadingRoom(data, 'remember');
    expect(r[0]!.article.id).toBe('a1');
    expect(r[0]!.notes.map((n) => n.id)).toContain('n1');
  });

  it('respects limit', () => {
    const r = searchReadingRoom(data, 'local', { limit: 1 });
    expect(r.length).toBe(1);
  });

  it('excludes non-matching articles', () => {
    const r = searchReadingRoom(data, 'zzz-no-match');
    expect(r).toEqual([]);
  });
});
