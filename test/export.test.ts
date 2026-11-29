import { describe, it, expect } from 'vitest';
import {
  exportToMarkdown, exportToJSON, importFromJSON,
  exportToOPML, importFromOPML, importFromPocket, importFromBookmarks,
} from '../src/core/export';
import { ReadingRoomData } from '../src/core/model';

const sample: ReadingRoomData = {
  articles: [{
    id: 'a1', title: 'Test Article', url: 'https://example.com/a', status: 'reading',
    progress: 0.5, tags: ['t1'], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z',
    excerpt: 'An excerpt', siteName: 'Example',
  }],
  highlights: [{ id: 'h1', articleId: 'a1', quote: 'A great quote', color: 'green', note: 'my note', createdAt: '2026-01-01T01:00:00.000Z' }],
  notes: [{ id: 'n1', articleId: 'a1', body: 'A note', createdAt: '2026-01-01T02:00:00.000Z', updatedAt: '2026-01-01T02:00:00.000Z' }],
  tags: [{ id: 't1', name: 'reading', createdAt: '2026-01-01T00:00:00.000Z' }],
};

describe('Markdown export', () => {
  it('renders article, highlights and notes', () => {
    const md = exportToMarkdown(sample);
    expect(md).toContain('# ReadingRoom Export');
    expect(md).toContain('## Test Article');
    expect(md).toContain('https://example.com/a');
    expect(md).toContain('> A great quote');
    expect(md).toContain('#reading');
    expect(md).toContain('A note');
  });
});

describe('JSON round-trip', () => {
  it('exports and re-imports identically', () => {
    const json = exportToJSON(sample);
    const back = importFromJSON(json);
    expect(back).toEqual(sample);
  });
  it('rejects invalid JSON', () => {
    expect(() => importFromJSON('not json')).toThrow();
  });
});

describe('OPML round-trip', () => {
  it('exports and re-imports articles and highlights', () => {
    const opml = exportToOPML(sample);
    expect(opml).toContain('<opml version="2.0">');
    expect(opml).toContain('Test Article');
    const back = importFromOPML(opml);
    expect(back.articles).toHaveLength(1);
    expect(back.articles[0]!.title).toBe('Test Article');
    expect(back.articles[0]!.url).toBe('https://example.com/a');
    expect(back.articles[0]!.status).toBe('reading');
    expect(back.articles[0]!.progress).toBeCloseTo(0.5);
    expect(back.articles[0]!.tags).toHaveLength(1);
    expect(back.highlights).toHaveLength(1);
    expect(back.highlights[0]!.quote).toBe('A great quote');
    expect(back.highlights[0]!.color).toBe('green');
    expect(back.highlights[0]!.note).toBe('my note');
    expect(back.notes).toHaveLength(1);
    expect(back.notes[0]!.body).toBe('A note');
    expect(back.notes[0]!.createdAt).toBe('2026-01-01T02:00:00.000Z');
    expect(back.notes[0]!.updatedAt).toBe('2026-01-01T02:00:00.000Z');
  });
});

describe('Pocket import', () => {
  it('imports Pocket-style items', () => {
    const data = importFromPocket(JSON.stringify([
      { id: 'p1', title: 'Pocket Item', url: 'https://example.com/p', time_added: 1767225600, tags: ['tech', 'reading'], status: 'archived' },
    ]));
    expect(data.articles).toHaveLength(1);
    expect(data.articles[0]!.title).toBe('Pocket Item');
    expect(data.articles[0]!.status).toBe('archived');
    expect(data.tags.map((t) => t.name).sort()).toEqual(['reading', 'tech']);
  });
  it('accepts {items: [...]} wrapper', () => {
    const data = importFromPocket(JSON.stringify({ items: [{ title: 'X', url: 'https://example.com/x' }] }));
    expect(data.articles).toHaveLength(1);
  });
  it('rejects non-array', () => {
    expect(() => importFromPocket('{"foo":1}')).toThrow();
  });
});

describe('Bookmark HTML import', () => {
  it('imports Netscape bookmarks', () => {
    const html = `<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><DT><A HREF="https://example.com/a" ADD_DATE="1767225600">Example A</A></DT></DL>`;
    const data = importFromBookmarks(html);
    expect(data.articles).toHaveLength(1);
    expect(data.articles[0]!.title).toBe('Example A');
    expect(data.articles[0]!.url).toBe('https://example.com/a');
  });
});
