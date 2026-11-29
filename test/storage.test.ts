import { describe, it, expect, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { ReadingRoomStore } from '../src/core/storage';
import type { Article, Highlight, Note, Tag } from '../src/core/model';

const now = new Date().toISOString();

function article(over: Partial<Article> = {}): Article {
  return { id: 'a1', title: 'T', url: 'https://example.com/a', status: 'unread', progress: 0, tags: [], createdAt: now, updatedAt: now, ...over };
}

describe('ReadingRoomStore', () => {
  let store: ReadingRoomStore;
  beforeEach(() => { store = new ReadingRoomStore({ dbName: `test-${Math.random()}`, indexedDB: new IDBFactory() }); });

  it('adds and gets articles', async () => {
    await store.addArticle(article());
    expect((await store.getArticle('a1'))?.title).toBe('T');
    expect(await store.listArticles()).toHaveLength(1);
  });

  it('updates and deletes articles, cascading highlights/notes', async () => {
    await store.addArticle(article());
    await store.addHighlight({ id: 'h1', articleId: 'a1', quote: 'q', color: 'yellow', createdAt: now });
    await store.addNote({ id: 'n1', articleId: 'a1', body: 'b', createdAt: now, updatedAt: now });
    await store.updateArticle(article({ title: 'T2', status: 'reading' }));
    expect((await store.getArticle('a1'))?.title).toBe('T2');
    await store.deleteArticle('a1');
    expect(await store.getArticle('a1')).toBeUndefined();
    expect(await store.listHighlights()).toHaveLength(0);
    expect(await store.listNotes()).toHaveLength(0);
  });

  it('CRUD highlights and notes', async () => {
    await store.addArticle(article());
    await store.addHighlight({ id: 'h1', articleId: 'a1', quote: 'q', color: 'blue', createdAt: now });
    expect(await store.listHighlights('a1')).toHaveLength(1);
    await store.updateHighlight({ id: 'h1', articleId: 'a1', quote: 'q2', color: 'blue', createdAt: now });
    expect((await store.getHighlight('h1'))?.quote).toBe('q2');
    await store.deleteHighlight('h1');
    expect(await store.listHighlights()).toHaveLength(0);

    await store.addNote({ id: 'n1', articleId: 'a1', body: 'b', createdAt: now, updatedAt: now });
    await store.updateNote({ id: 'n1', articleId: 'a1', body: 'b2', createdAt: now, updatedAt: now });
    expect((await store.getNote('n1'))?.body).toBe('b2');
    await store.deleteNote('n1');
    expect(await store.listNotes()).toHaveLength(0);
  });

  it('tags CRUD and deleteTag strips tag from articles', async () => {
    const tag: Tag = { id: 't1', name: 'tech', createdAt: now };
    await store.addTag(tag);
    await store.addArticle(article({ tags: ['t1'] }));
    expect(await store.listTags()).toHaveLength(1);
    await store.deleteTag('t1');
    expect(await store.listTags()).toHaveLength(0);
    expect((await store.getArticle('a1'))?.tags).toEqual([]);
  });

  it('exportAll/importAll round-trip', async () => {
    await store.addArticle(article());
    await store.addHighlight({ id: 'h1', articleId: 'a1', quote: 'q', color: 'green', createdAt: now });
    await store.addNote({ id: 'n1', articleId: 'a1', body: 'b', createdAt: now, updatedAt: now });
    await store.addTag({ id: 't1', name: 'tech', createdAt: now });
    const data = await store.exportAll();
    const store2 = new ReadingRoomStore({ dbName: `test-${Math.random()}`, indexedDB: new IDBFactory() });
    await store2.importAll(data);
    expect(await store2.listArticles()).toEqual(data.articles);
    expect(await store2.listHighlights()).toEqual(data.highlights);
    expect(await store2.listNotes()).toEqual(data.notes);
    expect(await store2.listTags()).toEqual(data.tags);
  });
});
