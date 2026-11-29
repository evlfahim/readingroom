// Per-item notes UI: renders notes for an article as HTML.
import { Note } from '../core/model';
import { escapeHtml } from './dom';

export function renderNotes(notes: Note[]): string {
  if (notes.length === 0) return '<p class="rr-empty">No notes yet.</p>';
  return `<ul class="rr-notes-list">${notes.map((n) => `
  <li class="rr-note-card" data-id="${escapeHtml(n.id)}">
    <p>${escapeHtml(n.body)}</p>
    <div class="rr-note-actions">
      <small>updated ${escapeHtml(n.updatedAt)}</small>
      <button class="rr-btn rr-note-edit" data-id="${escapeHtml(n.id)}" title="Edit note">Edit</button>
      <button class="rr-btn rr-note-delete" data-id="${escapeHtml(n.id)}" title="Delete note">Delete</button>
    </div>
  </li>`).join('')}</ul>`;
}

export function mountNotes(container: HTMLElement, notes: Note[]): void {
  container.innerHTML = renderNotes(notes);
}
