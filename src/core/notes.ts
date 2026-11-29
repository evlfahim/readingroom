// Per-item notes: build, add, update, delete, list.
// Framework-free: pure functions + optional store integration.

import { Note, validateNote } from './model';
import { ReadingRoomStore } from './storage';
import { newId } from './highlights';

export interface BuildNoteInput {
  articleId: string;
  body: string;
  id?: string;
  createdAt?: string;
  updatedAt?: string;
}

export function buildNote(input: BuildNoteInput): Note {
  const now = new Date().toISOString();
  return validateNote({
    id: input.id ?? newId(),
    articleId: input.articleId,
    body: input.body,
    createdAt: input.createdAt ?? now,
    updatedAt: input.updatedAt ?? input.createdAt ?? now,
  });
}

export async function addNote(store: ReadingRoomStore, input: BuildNoteInput): Promise<Note> {
  const article = await store.getArticle(input.articleId);
  if (!article) throw new Error(`Article ${input.articleId} not found`);
  const n = buildNote(input);
  return store.addNote(n);
}

export async function updateNote(
  store: ReadingRoomStore,
  id: string,
  patch: { body?: string },
): Promise<Note> {
  const existing = await store.getNote(id);
  if (!existing) throw new Error(`Note ${id} not found`);
  const body = patch.body === undefined ? existing.body : patch.body.trim();
  if (!body) throw new Error('Note body cannot be empty');
  const next: Note = { ...existing, body, updatedAt: new Date().toISOString() };
  return store.updateNote(next);
}

export async function deleteNote(store: ReadingRoomStore, id: string): Promise<boolean> {
  return store.deleteNote(id);
}

// List notes for an article, oldest first.
export async function listNotes(store: ReadingRoomStore, articleId: string): Promise<Note[]> {
  const all = await store.listNotes(articleId);
  return all.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}
