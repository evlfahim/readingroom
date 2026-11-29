// Data model for ReadingRoom: articles, highlights, notes, tags, status.
// Framework-free: no DOM, no IndexedDB, no dependencies.

export const ARTICLE_STATUSES = ['unread', 'reading', 'done', 'archived'] as const;
export type ArticleStatus = (typeof ARTICLE_STATUSES)[number];

export const HIGHLIGHT_COLORS = ['yellow', 'green', 'blue', 'pink', 'orange'] as const;
export type HighlightColor = (typeof HIGHLIGHT_COLORS)[number];

export interface Tag {
  id: string;
  name: string; // normalized: lowercase, trimmed, no leading '#'
  createdAt: string; // ISO 8601
}

export interface Article {
  id: string;
  title: string;
  url: string;
  excerpt?: string;
  siteName?: string;
  status: ArticleStatus;
  progress: number; // 0..1 reading progress
  tags: string[]; // tag ids
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
  readAt?: string; // ISO 8601, set when status becomes 'done'
}

export interface Highlight {
  id: string;
  articleId: string;
  quote: string;
  color: HighlightColor;
  note?: string;
  createdAt: string; // ISO 8601
}

export interface Note {
  id: string;
  articleId: string;
  body: string;
  createdAt: string; // ISO 8601
  updatedAt: string; // ISO 8601
}

export interface ReadingRoomData {
  articles: Article[];
  highlights: Highlight[];
  notes: Note[];
  tags: Tag[];
}

export class ValidationError extends Error {
  constructor(
    message: string,
    public readonly field?: string,
  ) {
    super(message);
    this.name = 'ValidationError';
  }
}

const ISO_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?(Z|[+-]\d{2}:?\d{2})$/;

export function isISODate(s: unknown): s is string {
  return typeof s === 'string' && ISO_RE.test(s) && !Number.isNaN(Date.parse(s));
}

export function normalizeTagName(name: unknown): string {
  if (typeof name !== 'string') throw new ValidationError('Tag name must be a string', 'name');
  const n = name.trim().toLowerCase().replace(/^#+/, '').replace(/\s+/g, '-');
  if (!n) throw new ValidationError('Tag name cannot be empty', 'name');
  if (n.length > 64) throw new ValidationError('Tag name too long (max 64 chars)', 'name');
  if (!/^[a-z0-9][a-z0-9-_]*$/.test(n)) throw new ValidationError('Tag name has invalid characters', 'name');
  return n;
}

export function validateTag(t: unknown): Tag {
  if (typeof t !== 'object' || t === null) throw new ValidationError('Tag must be an object');
  const o = t as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) throw new ValidationError('Tag id is required', 'id');
  if (!isISODate(o.createdAt)) throw new ValidationError('Tag createdAt must be an ISO date', 'createdAt');
  return { id: o.id, name: normalizeTagName(o.name), createdAt: o.createdAt };
}

export function validateArticleStatus(s: unknown): ArticleStatus {
  if (typeof s !== 'string' || !(ARTICLE_STATUSES as readonly string[]).includes(s)) {
    throw new ValidationError(`Status must be one of: ${ARTICLE_STATUSES.join(', ')}`, 'status');
  }
  return s as ArticleStatus;
}

export function validateProgress(p: unknown): number {
  if (typeof p !== 'number' || Number.isNaN(p) || p < 0 || p > 1) {
    throw new ValidationError('Progress must be a number between 0 and 1', 'progress');
  }
  return p;
}

export function validateArticle(a: unknown): Article {
  if (typeof a !== 'object' || a === null) throw new ValidationError('Article must be an object');
  const o = a as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) throw new ValidationError('Article id is required', 'id');
  if (typeof o.title !== 'string' || !o.title.trim()) throw new ValidationError('Article title is required', 'title');
  if (typeof o.url !== 'string' || !o.url.trim()) throw new ValidationError('Article url is required', 'url');
  try {
    new URL(o.url);
  } catch {
    throw new ValidationError('Article url is not a valid URL', 'url');
  }
  if (!isISODate(o.createdAt)) throw new ValidationError('Article createdAt must be an ISO date', 'createdAt');
  if (!isISODate(o.updatedAt)) throw new ValidationError('Article updatedAt must be an ISO date', 'updatedAt');
  if (o.readAt !== undefined && !isISODate(o.readAt)) throw new ValidationError('Article readAt must be an ISO date', 'readAt');
  if (o.excerpt !== undefined && typeof o.excerpt !== 'string') throw new ValidationError('Article excerpt must be a string', 'excerpt');
  if (o.siteName !== undefined && typeof o.siteName !== 'string') throw new ValidationError('Article siteName must be a string', 'siteName');
  const tags = o.tags ?? [];
  if (!Array.isArray(tags) || tags.some((t) => typeof t !== 'string')) {
    throw new ValidationError('Article tags must be an array of strings', 'tags');
  }
  return {
    id: o.id,
    title: o.title.trim(),
    url: o.url.trim(),
    excerpt: o.excerpt as string | undefined,
    siteName: o.siteName as string | undefined,
    status: validateArticleStatus(o.status),
    progress: validateProgress(o.progress ?? 0),
    tags: [...new Set(tags as string[])],
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
    readAt: o.readAt as string | undefined,
  };
}

export function validateHighlightColor(c: unknown): HighlightColor {
  if (typeof c !== 'string' || !(HIGHLIGHT_COLORS as readonly string[]).includes(c)) {
    throw new ValidationError(`Color must be one of: ${HIGHLIGHT_COLORS.join(', ')}`, 'color');
  }
  return c as HighlightColor;
}

export function validateHighlight(h: unknown): Highlight {
  if (typeof h !== 'object' || h === null) throw new ValidationError('Highlight must be an object');
  const o = h as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) throw new ValidationError('Highlight id is required', 'id');
  if (typeof o.articleId !== 'string' || !o.articleId) throw new ValidationError('Highlight articleId is required', 'articleId');
  if (typeof o.quote !== 'string' || !o.quote.trim()) throw new ValidationError('Highlight quote is required', 'quote');
  if (!isISODate(o.createdAt)) throw new ValidationError('Highlight createdAt must be an ISO date', 'createdAt');
  if (o.note !== undefined && typeof o.note !== 'string') throw new ValidationError('Highlight note must be a string', 'note');
  return {
    id: o.id,
    articleId: o.articleId,
    quote: o.quote.trim(),
    color: validateHighlightColor(o.color ?? 'yellow'),
    note: o.note as string | undefined,
    createdAt: o.createdAt,
  };
}

export function validateNote(n: unknown): Note {
  if (typeof n !== 'object' || n === null) throw new ValidationError('Note must be an object');
  const o = n as Record<string, unknown>;
  if (typeof o.id !== 'string' || !o.id) throw new ValidationError('Note id is required', 'id');
  if (typeof o.articleId !== 'string' || !o.articleId) throw new ValidationError('Note articleId is required', 'articleId');
  if (typeof o.body !== 'string' || !o.body.trim()) throw new ValidationError('Note body is required', 'body');
  if (!isISODate(o.createdAt)) throw new ValidationError('Note createdAt must be an ISO date', 'createdAt');
  if (!isISODate(o.updatedAt)) throw new ValidationError('Note updatedAt must be an ISO date', 'updatedAt');
  return { id: o.id, articleId: o.articleId, body: o.body.trim(), createdAt: o.createdAt, updatedAt: o.updatedAt };
}

export function validateReadingRoomData(d: unknown): ReadingRoomData {
  if (typeof d !== 'object' || d === null) throw new ValidationError('Data must be an object');
  const o = d as Record<string, unknown>;
  const arr = (v: unknown, name: string) => {
    if (!Array.isArray(v)) throw new ValidationError(`${name} must be an array`, name);
    return v;
  };
  const articles = arr(o.articles, 'articles').map(validateArticle);
  const highlights = arr(o.highlights, 'highlights').map(validateHighlight);
  const notes = arr(o.notes, 'notes').map(validateNote);
  const tags = arr(o.tags, 'tags').map(validateTag);
  const articleIds = new Set(articles.map((a) => a.id));
  for (const h of highlights) {
    if (!articleIds.has(h.articleId)) throw new ValidationError(`Highlight ${h.id} references unknown article ${h.articleId}`, 'highlights');
  }
  for (const n of notes) {
    if (!articleIds.has(n.articleId)) throw new ValidationError(`Note ${n.id} references unknown article ${n.articleId}`, 'notes');
  }
  const tagIds = new Set(tags.map((t) => t.id));
  for (const a of articles) {
    for (const t of a.tags) {
      if (!tagIds.has(t)) throw new ValidationError(`Article ${a.id} references unknown tag ${t}`, 'articles');
    }
  }
  return { articles, highlights, notes, tags };
}
