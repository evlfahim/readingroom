// Article detail UI: renders one article with highlights and notes.
import { Article, Highlight, Note, Tag } from '../core/model';
import { escapeHtml } from './dom';

const STATUSES = ['unread', 'reading', 'done', 'archived'];

export function renderDetail(article: Article, highlights: Highlight[], notes: Note[], tags: Tag[]): string {
  const tagNames = article.tags.map((id) => tags.find((t) => t.id === id)?.name ?? id);
  const hl = highlights.map((h) => `
  <li class="rr-hl rr-hl-${escapeHtml(h.color)}" data-id="${escapeHtml(h.id)}">
    <blockquote>${escapeHtml(h.quote)}</blockquote>
    ${h.note ? `<p class="rr-note">${escapeHtml(h.note)}</p>` : ''}
    <small>${escapeHtml(h.createdAt)}</small>
  </li>`).join('');
  const nt = notes.map((n) => `
  <li class="rr-note-card" data-id="${escapeHtml(n.id)}">
    <p>${escapeHtml(n.body)}</p>
    <small>updated ${escapeHtml(n.updatedAt)}</small>
  </li>`).join('');
  return `
<header class="rr-detail-head">
  <h1>${escapeHtml(article.title)}</h1>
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
      <option value="yellow">Yellow</option>
      <option value="green">Green</option>
      <option value="blue">Blue</option>
      <option value="pink">Pink</option>
      <option value="orange">Orange</option>
    </select>
    <input type="text" name="note" placeholder="Optional note">
    <button type="submit">Add highlight</button>
  </form>
</section>
<section class="rr-section">
  <h2>Notes</h2>
  ${nt ? `<ul class="rr-notes-list">${nt}</ul>` : '<p class="rr-empty">No notes yet.</p>'}
  <form class="rr-note-form" data-id="${escapeHtml(article.id)}">
    <textarea name="body" placeholder="Write a note…" required></textarea>
    <button type="submit">Add note</button>
  </form>
</section>`;
}

export function mountDetail(container: HTMLElement, article: Article, highlights: Highlight[], notes: Note[], tags: Tag[]): void {
  container.innerHTML = renderDetail(article, highlights, notes, tags);
}
