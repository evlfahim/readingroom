import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { ReadingRoomStore } from '../src/core/storage';
import { buildHighlight, captureHighlight, updateHighlight, listHighlights } from '../src/core/highlights';
import { Article } from '../src/core/model';

function article(id: string): Article {
  return {
    id, title: 'T', url: 'https://example.com/a', status: 'unread', progress: 0,
    tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  };
}

describe('buildHighlight', () => {
  it('builds a validated highlight with default color', () => {
    const h = buildHighlight({ articleId: 'a1', quote: '  hello world  ' });
    expect(h.color).toBe('yellow');
    expect(h.quote).toBe('hello world');
    expect(h.note).toBeUndefined();
    expect(h.id).toBeTruthy();
  });

  it('trims note and drops empty note', () => {
    expect(buildHighlight({ articleId: 'a1', quote: 'q', note: '   ' }).note).toBeUndefined();
    expect(buildHighlight({ articleId: 'a1', quote: 'q', note: '  hi ' }).note).toBe('hi');
  });

  it('rejects invalid color and empty quote', () => {
    expect(() => buildHighlight({ articleId: 'a1', quote: 'q', color: 'red' as never })).toThrow();
    expect(() => buildHighlight({ articleId: 'a1', quote: '  ' })).toThrow();
  });
});

describe('capture/update/list', () => {
  let store: ReadingRoomStore;
  beforeEach(async () => {
    store = new ReadingRoomStore({ dbName: `rr-hl-${Math.random()}` });
    await store.addArticle(article('a1'));
  });

  it('captures a highlight and lists it', async () => {
    const h = await captureHighlight(store, { articleId: 'a1', quote: 'quoted', color: 'green', note: 'n' });
    expect(h.color).toBe('green');
    const list = await listHighlights(store, 'a1');
    expect(list).toHaveLength(1);
    expect(list[0]?.id).toBe(h.id);
  });

  it('throws for unknown article', async () => {
    await expect(captureHighlight(store, { articleId: 'nope', quote: 'q' })).rejects.toThrow();
  });

  it('updates color and note, clears note with null', async () => {
    const h = await captureHighlight(store, { articleId: 'a1', quote: 'q', note: 'old' });
    const u = await updateHighlight(store, h.id, { color: 'blue', note: null });
    expect(u.color).toBe('blue');
    expect(u.note).toBeUndefined();
  });

  it('throws when updating missing highlight', async () => {
    await expect(updateHighlight(store, 'missing', { color: 'pink' })).rejects.toThrow();
  });
});
