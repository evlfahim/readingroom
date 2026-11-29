import { describe, it, expect } from 'vitest';
import { renderSearchResults } from '../src/ui/search-ui';
import { renderNotes } from '../src/ui/notes-ui';
import { escapeHtml } from '../src/ui/dom';
import { SearchMatch } from '../src/core/search';
import { Note } from '../src/core/model';

const match: SearchMatch = {
  article: { id: 'a1', title: '<b>Title</b>', url: 'https://example.com/x', status: 'reading', progress: 0.5, tags: [], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' },
  score: 12.3,
  titleMatch: true,
  urlMatch: false,
  highlights: [{ id: 'h1', articleId: 'a1', quote: 'a <quote>', color: 'yellow', createdAt: '2026-01-01T00:00:00.000Z' }],
  notes: [{ id: 'n1', articleId: 'a1', body: 'note <body>', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z' }],
};

describe('search UI', () => {
  it('renders matches with escaped HTML', () => {
    const html = renderSearchResults([match]);
    expect(html).toContain('&lt;b&gt;Title&lt;/b&gt;');
    expect(html).toContain('a &lt;quote&gt;');
    expect(html).toContain('note &lt;body&gt;');
    expect(html).toContain('50%');
  });
  it('renders empty state', () => {
    expect(renderSearchResults([])).toContain('No results');
  });
});

describe('notes UI', () => {
  it('renders notes with escaped HTML', () => {
    const notes: Note[] = [{ id: 'n1', articleId: 'a1', body: '<script>alert(1)</script>', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' }];
    const html = renderNotes(notes);
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('updated 2026-01-02');
  });
  it('renders empty state', () => {
    expect(renderNotes([])).toContain('No notes');
  });
});

describe('escapeHtml', () => {
  it('escapes all specials', () => {
    expect(escapeHtml(`<a href="x">&'</a>`)).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
  });
});
