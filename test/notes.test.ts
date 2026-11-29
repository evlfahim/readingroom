import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { ReadingRoomStore } from '../src/core/storage';
import { buildNote, addNote, updateNote, deleteNote, listNotes } from '../src/core/notes';
import { Article } from '../src/core/model';

function article(id: string): Article {
  return { id, title: 'T', url: 'https://example.com/a', status: 'unread', progress: 0, tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' };
}

describe('buildNote', () => {
  it('builds a validated note', () => {
    const n = buildNote({ articleId: 'a1', body: '  hello  ' });
    expect(n.body).toBe('hello');
    expect(n.id).toBeTruthy();
    expect(n.createdAt).toBe(n.updatedAt);
  });
  it('rejects empty body', () => {
    expect(() => buildNote({ articleId: 'a1', body: '   ' })).toThrow();
  });
});

describe('notes CRUD', () => {
  let store: ReadingRoomStore;
  beforeEach(async () => {
    store = new ReadingRoomStore({ dbName: `rr-note-${Math.random()}` });
    await store.addArticle(article('a1'));
  });

  it('adds, lists, updates, deletes', async () => {
    const n = await addNote(store, { articleId: 'a1', body: 'first' });
    expect((await listNotes(store, 'a1'))).toHaveLength(1);
    const u = await updateNote(store, n.id, { body: 'second' });
    expect(u.body).toBe('second');
    expect(u.updatedAt >= n.updatedAt).toBe(true);
    expect(await deleteNote(store, n.id)).toBe(true);
    expect(await listNotes(store, 'a1')).toHaveLength(0);
  });

  it('throws for unknown article', async () => {
    await expect(addNote(store, { articleId: 'nope', body: 'x' })).rejects.toThrow();
  });

  it('throws when updating missing note', async () => {
    await expect(updateNote(store, 'nope', { body: 'x' })).rejects.toThrow();
  });
});
