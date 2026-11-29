import { describe, it, expect } from 'vitest';
import { renderArticleList } from '../src/ui/list-ui';
import { renderDetail } from '../src/ui/detail-ui';
import { renderExportBar } from '../src/ui/export-ui';
import { Article, Highlight, Note, Tag } from '../src/core/model';

const article: Article = { id: 'a1', title: '<T>', url: 'https://x.com', status: 'reading', progress: 0.5, tags: ['t1'], createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' };
const tag: Tag = { id: 't1', name: 'tech', createdAt: '2026-01-01T00:00:00.000Z' };
const hl: Highlight = { id: 'h1', articleId: 'a1', quote: 'q <b>', color: 'green', createdAt: '2026-01-01T00:00:00.000Z' };
const note: Note = { id: 'n1', articleId: 'a1', body: 'note <x>', createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-02T00:00:00.000Z' };

describe('article list UI', () => {
  it('renders articles with escaped titles and selection', () => {
    const html = renderArticleList([article], 'a1');
    expect(html).toContain('&lt;T&gt;');
    expect(html).toContain('is-selected');
    expect(html).toContain('50%');
  });
  it('renders empty state', () => {
    expect(renderArticleList([])).toContain('No articles');
  });
});

describe('detail UI', () => {
  it('renders article with highlights, notes and tags', () => {
    const html = renderDetail(article, [hl], [note], [tag]);
    expect(html).toContain('&lt;T&gt;');
    expect(html).toContain('q &lt;b&gt;');
    expect(html).toContain('note &lt;x&gt;');
    expect(html).toContain('#tech');
    expect(html).toContain('rr-hl-green');
  });
  it('renders empty states', () => {
    const html = renderDetail(article, [], [], []);
    expect(html).toContain('No highlights');
    expect(html).toContain('No notes');
  });
});

describe('export bar UI', () => {
  it('renders export buttons and import input', () => {
    const html = renderExportBar();
    expect(html).toContain('data-export="markdown"');
    expect(html).toContain('data-export="json"');
    expect(html).toContain('data-export="opml"');
    expect(html).toContain('rr-import-input');
  });
});

describe('edit/delete UI', () => {
  it('renders edit/delete buttons for article, highlights and notes', () => {
    const html = renderDetail(article, [hl], [note], [tag]);
    expect(html).toContain('rr-article-edit');
    expect(html).toContain('rr-article-delete');
    expect(html).toContain('rr-hl-edit');
    expect(html).toContain('rr-hl-delete');
    expect(html).toContain('rr-note-edit');
    expect(html).toContain('rr-note-delete');
  });
});
