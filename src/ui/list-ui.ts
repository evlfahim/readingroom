// Article list UI: renders the saved articles as HTML.
import { Article } from '../core/model';
import { escapeHtml } from './dom';

export function renderArticleList(articles: Article[], selectedId?: string): string {
  if (articles.length === 0) return '<p class="rr-empty">No articles yet. Add one above.</p>';
  const sorted = [...articles].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return `<ul class="rr-list">${sorted.map((a) => `
  <li class="rr-list-item ${a.id === selectedId ? 'is-selected' : ''}" data-id="${escapeHtml(a.id)}">
    <button class="rr-list-btn" data-id="${escapeHtml(a.id)}">
      <span class="rr-list-title">${escapeHtml(a.title)}</span>
      <span class="rr-list-meta">${escapeHtml(a.status)} · ${Math.round(a.progress * 100)}%</span>
    </button>
  </li>`).join('')}</ul>`;
}

export function mountArticleList(container: HTMLElement, articles: Article[], selectedId?: string): void {
  container.innerHTML = renderArticleList(articles, selectedId);
}
