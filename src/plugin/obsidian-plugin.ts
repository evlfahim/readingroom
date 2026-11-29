// Thin Obsidian plugin wrapper around the framework-free core package.
// Obsidian loads this as a plugin; it delegates all logic to src/core.

import {
  ReadingRoomStore, ReadingRoomData, Article, Highlight, Note,
  searchReadingRoom, exportToObsidianMarkdown, exportToMarkdown, exportToJSON,
  captureHighlight, addNote, listHighlights, listNotes,
} from '../core';

export interface ObsidianPluginAPI {
  addArticle(input: Omit<Article, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }): Promise<Article>;
  getArticle(id: string): Promise<Article | undefined>;
  listArticles(): Promise<Article[]>;
  captureHighlight(articleId: string, quote: string, color?: Highlight['color'], note?: string): Promise<Highlight>;
  addNote(articleId: string, body: string): Promise<Note>;
  listNotes(articleId: string): Promise<Note[]>;
  listHighlights(articleId: string): Promise<Highlight[]>;
  search(query: string, limit?: number): Promise<ReturnType<typeof searchReadingRoom>>;
  exportMarkdown(): Promise<string>;
  exportJSON(): Promise<string>;
  exportObsidian(): Promise<{ path: string; content: string }[]>;
  getData(): Promise<ReadingRoomData>;
}

export function createObsidianPlugin(store: ReadingRoomStore): ObsidianPluginAPI {
  return {
    async addArticle(input) {
      const now = new Date().toISOString();
      const article: Article = {
        id: input.id ?? `art-${Math.random().toString(36).slice(2, 10)}`,
        title: input.title,
        url: input.url,
        excerpt: input.excerpt,
        siteName: input.siteName,
        status: input.status,
        progress: input.progress,
        tags: input.tags,
        createdAt: now,
        updatedAt: now,
        readAt: input.status === 'done' ? now : undefined,
      };
      await store.addArticle(article);
      return article;
    },
    async getArticle(id) {
      const all = await store.listArticles();
      return all.find((a) => a.id === id);
    },
    async listArticles() {
      return store.listArticles();
    },
    async captureHighlight(articleId, quote, color, note) {
      return captureHighlight(store, { articleId, quote, color, note });
    },
    async addNote(articleId, body) {
      return addNote(store, { articleId, body });
    },
    async listNotes(articleId) {
      return listNotes(store, articleId);
    },
    async listHighlights(articleId) {
      return listHighlights(store, articleId);
    },
    async search(query, limit) {
      const data = await store.exportAll();
      return searchReadingRoom(data, query, { limit });
    },
    async exportMarkdown() {
      return exportToMarkdown(await store.exportAll());
    },
    async exportJSON() {
      return exportToJSON(await store.exportAll());
    },
    async exportObsidian() {
      return exportToObsidianMarkdown(await store.exportAll());
    },
    async getData() {
      return store.exportAll();
    },
  };
}
