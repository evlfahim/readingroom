// Article detail UI: renders one article with highlights and notes.
import { Article, Highlight, Note, Tag, HIGHLIGHT_COLORS } from '../core/model';
import { escapeHtml } from './dom';
import { renderNotes } from './notes-ui';

const STATUSES = ['unread', 'reading', 'done', 'archived'];

export function renderDetail(article: Article, highlights: Highlight[], notes: Note[], tags: Tag[]): string {
  const tagNames = article.tags.map((id) => tags.find((t) => t.id === id)?.name ?? id);
  const hl = highlights.map((h) => `
  <li class="rr-hl rr-hl-${escapeHtml(h.color)}" data-id="${escapeHtml(h.id)}">
    <blockquote>${escapeHtml(h.quote)}</blockquote>
    ${h.note ? `<p class="rr-note">${escapeHtml(h.note)}</p>` : ''}
    <div class="rr-hl-actions">
      <small>${escapeHtml(h.createdAt)}</small>
      <button class="rr-btn rr-hl-edit" data-id="${escapeHtml(h.id)}" title="Edit highlight">Edit</button>
      <button class="rr-btn rr-hl-delete" data-id="${escapeHtml(h.id)}" title="Delete highlight">Delete</button>
    </div>
  </li>`).join('');
  return `
<header class="rr-detail-head">
  <div class="rr-detail-title-row">
    <h1>${escapeHtml(article.title)}</h1>
    <div class="rr-article-actions">
      <button class="rr-btn rr-article-edit" data-id="${escapeHtml(article.id)}">Edit</button>
      <button class="rr-btn rr-article-delete" data-id="${escapeHtml(article.id)}">Delete</button>
    </div>
  </div>
  <p class="rr-url"><a href="${escapeHtml(article.url)}" target="_blank" rel="noopener">${escapeHtml(article.url)}</a></p>
  ${article.excerpt ? `<p class="rr-excerpt">${escapeHtml(article.excerpt)}</p>` : ''}
  <div class="rr-detail-meta">
    <label>Status
      <select class="rr-status" data-id="${escapeHtml(article.id)}">
        ${STATUSES.map((s) => `<option value="${s}" ${s === article.status ? 'selected' : ''}>${s}</option>`).join('')}
      </select>
    </label>
    <label>Progress
      <input type="range" class="rr-progress" data-id="${escapeHtml(article.id)}" min="0" max="100" value="${Math.round(article.progress * 100)}">
      <span>${Math.round(article.progress * 100)}%</span>
    </label>
    ${tagNames.length ? `<span class="rr-tags">${tagNames.map((t) => `<span class="rr-tag">#${escapeHtml(t)}</span>`).join('')}</span>` : ''}
  </div>
</header>
<section class="rr-section">
  <h2>Highlights</h2>
  ${hl ? `<ul class="rr-hl-list">${hl}</ul>` : '<p class="rr-empty">No highlights yet.</p>'}
  <form class="rr-hl-form" data-id="${escapeHtml(article.id)}">
    <textarea name="quote" placeholder="Paste a quote to highlight…" required></textarea>
    <select name="color" title="Highlight color">
      ${HIGHLIGHT_COLORS.map((c) => `<option value="${c}">${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('')}
    </select>
    <input type="text" name="note" placeholder="Optional note">
    <button type="submit">Add highlight</button>
  </form>
</section>
<section class="rr-section">
  <h2>Notes</h2>
  ${renderNotes(notes)}
  <form class="rr-note-form" data-id="${escapeHtml(article.id)}">
    <textarea name="body" placeholder="Write a note…" required></textarea>
    <button type="submit">Add note</button>
  </form>
</section>`;
}

export function renderArticleEditForm(article: Article): string {
  return `
<form class="rr-edit-form rr-article-edit-form" data-id="${escapeHtml(article.id)}">
  <label>Title <input type="text" name="title" value="${escapeHtml(article.title)}" required></label>
  <label>URL <input type="url" name="url" value="${escapeHtml(article.url)}" required></label>
  <label>Excerpt <input type="text" name="excerpt" value="${escapeHtml(article.excerpt ?? '')}"></label>
  <div class="rr-edit-actions">
    <button type="submit">Save</button>
    <button type="button" class="rr-btn rr-cancel">Cancel</button>
  </div>
</form>`;
}

export function renderHighlightEditForm(h: Highlight): string {
  return `
<form class="rr-edit-form rr-hl-edit-form" data-id="${escapeHtml(h.id)}">
  <textarea name="quote" required>${escapeHtml(h.quote)}</textarea>
  <select name="color">
    ${HIGHLIGHT_COLORS.map((c) => `<option value="${c}" ${c === h.color ? 'selected' : ''}>${c.charAt(0).toUpperCase() + c.slice(1)}</option>`).join('')}
  </select>
  <input type="text" name="note" placeholder="Optional note" value="${escapeHtml(h.note ?? '')}">
  <div class="rr-edit-actions">
    <button type="submit">Save</button>
    <button type="button" class="rr-btn rr-cancel">Cancel</button>
  </div>
</form>`;
}

export function renderNoteEditForm(n: Note): string {
  return `
<form class="rr-edit-form rr-note-edit-form" data-id="${escapeHtml(n.id)}">
  <textarea name="body" required>${escapeHtml(n.body)}</textarea>
  <div class="rr-edit-actions">
    <button type="submit">Save</button>
    <button type="button" class="rr-btn rr-cancel">Cancel</button>
  </div>
</form>`;
}

export function mountDetail(container: HTMLElement, article: Article, highlights: Highlight[], notes: Note[], tags: Tag[]): void {
  container.innerHTML = renderDetail(article, highlights, notes, tags);
}
