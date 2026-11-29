// Global search UI: renders search matches as HTML.
import { SearchMatch } from '../core/search';
import { escapeHtml } from './dom';

export function renderSearchResults(matches: SearchMatch[]): string {
  if (matches.length === 0) return '<p class="rr-empty">No results.</p>';
  return matches.map((m) => {
    const a = m.article;
    const hl = m.highlights.map((h) => `<li><blockquote>${escapeHtml(h.quote)}</blockquote>${h.note ? `<p class="rr-note">${escapeHtml(h.note)}</p>` : ''}</li>`).join('');
    const nt = m.notes.map((n) => `<li class="rr-note-item">${escapeHtml(n.body)}</li>`).join('');
    return `<article class="rr-result" data-id="${escapeHtml(a.id)}">
  <h3><a href="${escapeHtml(a.url)}" target="_blank" rel="noopener">${escapeHtml(a.title)}</a></h3>
  <p class="rr-url">${escapeHtml(a.url)}</p>
  <p class="rr-meta">status: ${escapeHtml(a.status)} · progress: ${Math.round(a.progress * 100)}% · score: ${m.score.toFixed(1)}</p>
  ${hl ? `<ul class="rr-highlights">${hl}</ul>` : ''}
  ${nt ? `<ul class="rr-notes">${nt}</ul>` : ''}
</article>`;
  }).join('\n');
}

export function mountSearchResults(container: HTMLElement, matches: SearchMatch[]): void {
  container.innerHTML = renderSearchResults(matches);
}
