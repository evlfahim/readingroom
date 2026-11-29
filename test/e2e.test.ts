import { describe, it, expect, beforeEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { ReadingRoomStore } from '../src/core/storage';
import { captureHighlight, listHighlights } from '../src/core/highlights';
import { addNote, listNotes } from '../src/core/notes';
import { searchReadingRoom } from '../src/core/search';
import { exportToMarkdown, exportToJSON, importFromJSON, exportToOPML, importFromOPML } from '../src/core/export';
import { exportToObsidianVault } from '../src/core/obsidian';
import type { Article } from '../src/core/model';

const now = new Date().toISOString();

function article(over: Partial<Article> = {}): Article {
  return {
    id: 'a1', title: 'Local-first reading', url: 'https://example.com/local-first',
    excerpt: 'Everything stays local', siteName: 'Example', status: 'reading', progress: 0.4,
    tags: [], createdAt: now, updatedAt: now, ...over,
  };
}

describe('end-to-end flows', () => {
  let store: ReadingRoomStore;
  beforeEach(() => { store = new ReadingRoomStore({ dbName: `e2e-${Math.random()}`, indexedDB: new IDBFactory() }); });

  it('save → highlight → search → export', async () => {
    // save
    await store.addArticle(article());
    // highlight
    const hl = await captureHighlight(store, { articleId: 'a1', quote: 'local and searchable', color: 'green', note: 'key idea' });
    expect(hl.color).toBe('green');
    // note
    await addNote(store, { articleId: 'a1', body: 'Read this twice' });
    // search
    const data = await store.exportAll();
    const hits = searchReadingRoom(data, 'local searchable');
    expect(hits).toHaveLength(1);
    expect(hits[0]!.article.id).toBe('a1');
    expect(hits[0]!.highlights.map((h) => h.id)).toContain(hl.id);
    // export
    const md = exportToMarkdown(data);
    expect(md).toContain('Local-first reading');
    expect(md).toContain('local and searchable');
    expect(md).toContain('Read this twice');
    const json = exportToJSON(data);
    const round = importFromJSON(json);
    expect(round.articles).toHaveLength(1);
    expect(round.highlights).toHaveLength(1);
    expect(round.notes).toHaveLength(1);
    const opml = exportToOPML(data);
    const opmlRound = importFromOPML(opml);
    expect(opmlRound.articles.map((a) => a.title)).toContain('Local-first reading');
    expect(opmlRound.articles[0]!.url).toBe('https://example.com/local-first');
    const vault = exportToObsidianVault(data);
    expect(vault).toContain('Local-first reading');
  });

  it('highlight and note survive a JSON round-trip', async () => {
    await store.addArticle(article());
    await captureHighlight(store, { articleId: 'a1', quote: 'quote one', color: 'blue' });
    await addNote(store, { articleId: 'a1', body: 'note body' });
    const data = await store.exportAll();
    const restored = importFromJSON(exportToJSON(data));
    const store2 = new ReadingRoomStore({ dbName: `e2e-${Math.random()}`, indexedDB: new IDBFactory() });
    await store2.importAll(restored);
    const data2 = await store2.exportAll();
    expect(data2.highlights).toHaveLength(1);
    expect(data2.notes).toHaveLength(1);
    expect(data2.highlights[0]!.quote).toBe('quote one');
    expect(data2.notes[0]!.body).toBe('note body');
  });

  it('search finds highlights and notes across articles', async () => {
    await store.addArticle(article({ id: 'a1', title: 'Alpha' }));
    await store.addArticle(article({ id: 'a2', title: 'Beta', url: 'https://example.com/beta' }));
    await captureHighlight(store, { articleId: 'a2', quote: 'unique-token-xyz' });
    await addNote(store, { articleId: 'a1', body: 'unique-token-xyz in note' });
    const data = await store.exportAll();
    const hits = searchReadingRoom(data, 'unique-token-xyz');
    const ids = hits.map((h) => h.article.id).sort();
    expect(ids).toEqual(['a1', 'a2']);
  });

  it('listHighlights and listNotes return chronological order', async () => {
    await store.addArticle(article());
    await captureHighlight(store, { articleId: 'a1', quote: 'first', createdAt: '2026-01-01T00:00:00.000Z' });
    await captureHighlight(store, { articleId: 'a1', quote: 'second', createdAt: '2026-01-02T00:00:00.000Z' });
    const highlights = await listHighlights(store, 'a1');
    expect(highlights.map((h) => h.quote)).toEqual(['first', 'second']);
    await addNote(store, { articleId: 'a1', body: 'n1', createdAt: '2026-01-01T00:00:00.000Z' });
    await addNote(store, { articleId: 'a1', body: 'n2', createdAt: '2026-01-02T00:00:00.000Z' });
    const notes = await listNotes(store, 'a1');
    expect(notes.map((n) => n.body)).toEqual(['n1', 'n2']);
  });
});
