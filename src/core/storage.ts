// IndexedDB storage layer for ReadingRoom.
// Framework-free: uses the global indexedDB API (or an injected factory).

import {
  Article, Highlight, Note, Tag, ReadingRoomData,
  validateArticle, validateHighlight, validateNote, validateTag,
} from './model';

export const DB_NAME = 'readingroom';
export const DB_VERSION = 1;

export interface StoreOptions {
  dbName?: string;
  indexedDB?: IDBFactory;
}

const STORES = ['articles', 'highlights', 'notes', 'tags'] as const;

function openDb(name: string, factory: IDBFactory): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = factory.open(name, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const s of STORES) {
        if (!db.objectStoreNames.contains(s)) db.createObjectStore(s, { keyPath: 'id' });
      }
      const upgradeTx = req.transaction!;
      const highlights = upgradeTx.objectStore('highlights');
      if (!highlights.indexNames.contains('articleId')) {
        highlights.createIndex('articleId', 'articleId', { unique: false });
      }
      const notes = upgradeTx.objectStore('notes');
      if (!notes.indexNames.contains('articleId')) {
        notes.createIndex('articleId', 'articleId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function reqToPromise<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export class ReadingRoomStore {
  private dbPromise: Promise<IDBDatabase>;

  constructor(opts: StoreOptions = {}) {
    const factory = opts.indexedDB ?? (globalThis as { indexedDB?: IDBFactory }).indexedDB;
    if (!factory) throw new Error('IndexedDB is not available in this environment');
    this.dbPromise = openDb(opts.dbName ?? DB_NAME, factory);
  }

  private async db(): Promise<IDBDatabase> { return this.dbPromise; }

  async close(): Promise<void> { (await this.db()).close(); }

  // ---- Articles ----
  async addArticle(a: Article): Promise<Article> {
    const v = validateArticle(a);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('articles', 'readwrite');
      const r = t.objectStore('articles').add(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async getArticle(id: string): Promise<Article | undefined> {
    const db = await this.db();
    const t = db.transaction('articles', 'readonly');
    const r = t.objectStore('articles').get(id);
    const v = await reqToPromise(r);
    return v ? validateArticle(v) : undefined;
  }

  async updateArticle(a: Article): Promise<Article> {
    const v = validateArticle(a);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('articles', 'readwrite');
      const r = t.objectStore('articles').put(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async deleteArticle(id: string): Promise<boolean> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const t = db.transaction(['articles', 'highlights', 'notes'], 'readwrite');
      const art = t.objectStore('articles');
      const hl = t.objectStore('highlights');
      const nt = t.objectStore('notes');
      const del = art.delete(id);
      let found = false;
      del.onsuccess = () => { found = true; };
      // cascade delete highlights/notes for the article
      const hlAll = hl.getAll();
      hlAll.onsuccess = () => {
        for (const h of hlAll.result as Highlight[]) {
          if (h.articleId === id) hl.delete(h.id);
        }
      };
      const ntAll = nt.getAll();
      ntAll.onsuccess = () => {
        for (const n of ntAll.result as Note[]) {
          if (n.articleId === id) nt.delete(n.id);
        }
      };
      t.oncomplete = () => resolve(found);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }

  async listArticles(): Promise<Article[]> {
    const db = await this.db();
    const t = db.transaction('articles', 'readonly');
    const r = t.objectStore('articles').getAll();
    const v = await reqToPromise(r);
    return (v as Article[]).map(validateArticle);
  }

  // ---- Highlights ----
  async addHighlight(h: Highlight): Promise<Highlight> {
    const v = validateHighlight(h);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('highlights', 'readwrite');
      const r = t.objectStore('highlights').add(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async getHighlight(id: string): Promise<Highlight | undefined> {
    const db = await this.db();
    const t = db.transaction('highlights', 'readonly');
    const v = await reqToPromise(t.objectStore('highlights').get(id));
    return v ? validateHighlight(v) : undefined;
  }

  async updateHighlight(h: Highlight): Promise<Highlight> {
    const v = validateHighlight(h);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('highlights', 'readwrite');
      const r = t.objectStore('highlights').put(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async deleteHighlight(id: string): Promise<boolean> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const t = db.transaction('highlights', 'readwrite');
      const r = t.objectStore('highlights').delete(id);
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
  }

  async listHighlights(articleId?: string): Promise<Highlight[]> {
    const db = await this.db();
    const t = db.transaction('highlights', 'readonly');
    const r = articleId
      ? t.objectStore('highlights').index('articleId').getAll(articleId)
      : t.objectStore('highlights').getAll();
    const v = await reqToPromise(r);
    return (v as Highlight[]).map(validateHighlight);
  }

  // ---- Notes ----
  async addNote(n: Note): Promise<Note> {
    const v = validateNote(n);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('notes', 'readwrite');
      const r = t.objectStore('notes').add(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async getNote(id: string): Promise<Note | undefined> {
    const db = await this.db();
    const t = db.transaction('notes', 'readonly');
    const v = await reqToPromise(t.objectStore('notes').get(id));
    return v ? validateNote(v) : undefined;
  }

  async updateNote(n: Note): Promise<Note> {
    const v = validateNote(n);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const t = db.transaction('notes', 'readwrite');
      const r = t.objectStore('notes').put(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
    return v;
  }

  async deleteNote(id: string): Promise<boolean> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const t = db.transaction('notes', 'readwrite');
      const r = t.objectStore('notes').delete(id);
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
  }

  async listNotes(articleId?: string): Promise<Note[]> {
    const db = await this.db();
    const t = db.transaction('notes', 'readonly');
    const r = articleId
      ? t.objectStore('notes').index('articleId').getAll(articleId)
      : t.objectStore('notes').getAll();
    const v = await reqToPromise(r);
    return (v as Note[]).map(validateNote);
  }

  // ---- Tags ----
  async addTag(t: Tag): Promise<Tag> {
    const v = validateTag(t);
    const db = await this.db();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction('tags', 'readwrite');
      const r = tx.objectStore('tags').add(v);
      r.onsuccess = () => resolve();
      r.onerror = () => reject(r.error);
      tx.onerror = () => reject(tx.error);
    });
    return v;
  }

  async getTag(id: string): Promise<Tag | undefined> {
    const db = await this.db();
    const t = db.transaction('tags', 'readonly');
    const v = await reqToPromise(t.objectStore('tags').get(id));
    return v ? validateTag(v) : undefined;
  }

  async listTags(): Promise<Tag[]> {
    const db = await this.db();
    const t = db.transaction('tags', 'readonly');
    const v = await reqToPromise(t.objectStore('tags').getAll());
    return (v as Tag[]).map(validateTag);
  }

  async deleteTag(id: string): Promise<boolean> {
    const db = await this.db();
    return new Promise((resolve, reject) => {
      const t = db.transaction(['tags', 'articles'], 'readwrite');
      const r = t.objectStore('tags').delete(id);
      const artStore = t.objectStore('articles');
      const all = artStore.getAll();
      all.onsuccess = () => {
        for (const a of all.result as Article[]) {
          if (a.tags.includes(id)) {
            artStore.put({ ...a, tags: a.tags.filter((x) => x !== id) });
          }
        }
      };
      r.onsuccess = () => resolve(true);
      r.onerror = () => reject(r.error);
      t.onerror = () => reject(t.error);
    });
  }

  // ---- Bulk ----
  async exportAll(): Promise<ReadingRoomData> {
    const [articles, highlights, notes, tags] = await Promise.all([
      this.listArticles(), this.listHighlights(), this.listNotes(), this.listTags(),
    ]);
    return { articles, highlights, notes, tags };
  }

  async importAll(data: ReadingRoomData): Promise<void> {
    const db = await this.db();
    const t = db.transaction(['articles', 'highlights', 'notes', 'tags'], 'readwrite');
    const stores = {
      articles: t.objectStore('articles'),
      highlights: t.objectStore('highlights'),
      notes: t.objectStore('notes'),
      tags: t.objectStore('tags'),
    };
    for (const a of data.articles) stores.articles.put(validateArticle(a));
    for (const h of data.highlights) stores.highlights.put(validateHighlight(h));
    for (const n of data.notes) stores.notes.put(validateNote(n));
    for (const tag of data.tags) stores.tags.put(validateTag(tag));
    await new Promise<void>((resolve, reject) => {
      t.oncomplete = () => resolve();
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  }
}
