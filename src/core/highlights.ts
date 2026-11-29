// Highlight capture: quote, color and optional note.
// Framework-free: pure functions + optional store integration.

import { Highlight, HighlightColor, validateHighlight, validateHighlightColor } from './model';
import { ReadingRoomStore } from './storage';

export interface CaptureHighlightInput {
  articleId: string;
  quote: string;
  color?: HighlightColor;
  note?: string;
  id?: string;
  createdAt?: string;
}

export function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `hl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

// Build a validated Highlight from a capture input (pure, no storage).
export function buildHighlight(input: CaptureHighlightInput): Highlight {
  const color = input.color === undefined ? 'yellow' : validateHighlightColor(input.color);
  const note = input.note?.trim() ? input.note.trim() : undefined;
  return validateHighlight({
    id: input.id ?? newId(),
    articleId: input.articleId,
    quote: input.quote,
    color,
    note,
    createdAt: input.createdAt ?? new Date().toISOString(),
  });
}

// Capture a highlight and persist it via the store.
export async function captureHighlight(
  store: ReadingRoomStore,
  input: CaptureHighlightInput,
): Promise<Highlight> {
  const article = await store.getArticle(input.articleId);
  if (!article) throw new Error(`Article ${input.articleId} not found`);
  const h = buildHighlight(input);
  return store.addHighlight(h);
}

// Update the note/color of an existing highlight (quote is immutable).
export async function updateHighlight(
  store: ReadingRoomStore,
  id: string,
  patch: { quote?: string; color?: HighlightColor; note?: string | null },
): Promise<Highlight> {
  const existing = await store.getHighlight(id);
  if (!existing) throw new Error(`Highlight ${id} not found`);
  const quote = patch.quote === undefined ? existing.quote : patch.quote.trim();
  if (!quote) throw new Error('Highlight quote cannot be empty');
  const next: Highlight = {
    ...existing,
    quote,
    color: patch.color === undefined ? existing.color : validateHighlightColor(patch.color),
    note: patch.note === undefined ? existing.note : (patch.note === null || !patch.note.trim() ? undefined : patch.note.trim()),
  };
  return store.updateHighlight(next);
}

// List highlights for an article, oldest first.
export async function listHighlights(store: ReadingRoomStore, articleId: string): Promise<Highlight[]> {
  const all = await store.listHighlights(articleId);
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export async function deleteHighlight(store: ReadingRoomStore, id: string): Promise<boolean> {
  return store.deleteHighlight(id);
}
