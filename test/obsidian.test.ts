import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import { ReadingRoomStore } from '../src/core/storage';
import { exportToObsidianMarkdown, exportToObsidianVault, slugify, articleToObsidianNote } from '../src/core/obsidian';
import { createObsidianPlugin } from '../src/plugin/obsidian-plugin';
import { Article, ReadingRoomData } from '../src/core/model';

const now = new Date().toISOString();
const article: Article = {
  id: 'art-1', title: 'My Great Article!', url: 'https://example.com/a',
  status: 'reading', progress: 0.5, tags: ['tag-1'], createdAt: now, updatedAt: now,
};
const data: ReadingRoomData = {
  articles: [article],
  highlights: [{ id: 'hl-1', articleId: 'art-1', quote: 'a quote', color: 'green', note: 'a note', createdAt: now }],
  notes: [{ id: 'n-1', articleId: 'art-1', body: 'my note', createdAt: now, updatedAt: now }],
  tags: [{ id: 'tag-1', name: 'tech', createdAt: now }],
};

describe('slugify', () => {
  it('slugifies titles', () => {
    expect(slugify('My Great Article!')).toBe('my-great-article');
    expect(slugify('!!!')).toBe('untitled');
  });
});

describe('exportToObsidianMarkdown', () => {
  it('produces a note per article with frontmatter', () => {
    const notes = exportToObsidianMarkdown(data);
    expect(notes).toHaveLength(1);
    expect(notes[0]!.path).toBe('ReadingRoom/my-great-article.md');
    expect(notes[0]!.content).toContain('title: "My Great Article!"');
    expect(notes[0]!.content).toContain('status: reading');
    expect(notes[0]!.content).toContain('tags: ["tech"]');
    expect(notes[0]!.content).toContain('> a quote');
    expect(notes[0]!.content).toContain('- my note');
  });
  it('deduplicates paths', () => {
    const d = { ...data, articles: [article, { ...article, id: 'art-2' }] };
    const notes = exportToObsidianMarkdown(d);
    expect(notes[0]!.path).not.toBe(notes[1]!.path);
  });
  it('exportToObsidianVault concatenates', () => {
    const v = exportToObsidianVault(data);
    expect(v).toContain('<!-- ReadingRoom/my-great-article.md -->');
  });
});

describe('obsidian plugin wrapper', () => {
  let store: ReadingRoomStore;
  beforeEach(() => { store = new ReadingRoomStore({ dbName: `test-${Math.random()}`, indexedDB: new IDBFactory() }); });
  afterEach(async () => { await store.close(); });

  it('adds article, captures highlight, notes, searches, exports', async () => {
    const plugin = createObsidianPlugin(store);
    const a = await plugin.addArticle({ title: 'T', url: 'https://example.com/x', status: 'unread', progress: 0, tags: [] });
    await plugin.captureHighlight(a.id, 'quote here', 'blue', 'a note');
    await plugin.addNote(a.id, 'a note');
    const highlights = await plugin.listHighlights(a.id);
    const notes = await plugin.listNotes(a.id);
    expect(highlights).toHaveLength(1);
    expect(notes).toHaveLength(1);
    const results = await plugin.search('quote');
    expect(results.length).toBeGreaterThan(0);
    const md = await plugin.exportMarkdown();
    expect(md).toContain('T');
    const json = await plugin.exportJSON();
    expect(JSON.parse(json).articles).toHaveLength(1);
    const obs = await plugin.exportObsidian();
    expect(obs[0]!.content).toContain('# T');
    const got = await plugin.getArticle(a.id);
    expect(got?.title).toBe('T');
    const list = await plugin.listArticles();
    expect(list).toHaveLength(1);
  });
});
