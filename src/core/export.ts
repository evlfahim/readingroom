// Export/import: Markdown, JSON, OPML, Pocket-style JSON and Netscape bookmark HTML.
// Framework-free: pure functions over ReadingRoomData.

import {
  Article, ReadingRoomData, Tag, validateReadingRoomData, validateArticle,
  validateHighlight, validateNote, validateTag, normalizeTagName,
} from './model';

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function unesc(s: string): string {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function tagName(tags: Tag[], id: string): string {
  return tags.find((t) => t.id === id)?.name ?? id;
}

// ---- Markdown ----
export function exportToMarkdown(data: ReadingRoomData): string {
  const d = validateReadingRoomData(data);
  const lines: string[] = ['# ReadingRoom Export', ''];
  for (const a of d.articles) {
    lines.push(`## ${a.title}`, '');
    lines.push(`- URL: ${a.url}`);
    lines.push(`- Status: ${a.status}`);
    lines.push(`- Progress: ${Math.round(a.progress * 100)}%`);
    if (a.siteName) lines.push(`- Site: ${a.siteName}`);
    if (a.tags.length) lines.push(`- Tags: ${a.tags.map((t) => '#' + tagName(d.tags, t)).join(' ')}`);
    lines.push(`- Saved: ${a.createdAt}`);
    if (a.excerpt) lines.push('', a.excerpt);
    const highlights = d.highlights.filter((h) => h.articleId === a.id);
    if (highlights.length) {
      lines.push('', '### Highlights');
      for (const h of highlights) {
        lines.push('', `> ${h.quote.replace(/\n/g, '\n> ')}`, `> _color: ${h.color}_`);
        if (h.note) lines.push(`> note: ${h.note}`);
      }
    }
    const notes = d.notes.filter((n) => n.articleId === a.id);
    if (notes.length) {
      lines.push('', '### Notes');
      for (const n of notes) lines.push(`- ${n.body}`);
    }
    lines.push('');
  }
  return lines.join('\n');
}

// ---- JSON ----
export function exportToJSON(data: ReadingRoomData): string {
  return JSON.stringify(validateReadingRoomData(data), null, 2);
}

export function importFromJSON(text: string): ReadingRoomData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error(`Invalid JSON export: ${(e as Error).message}`);
  }
  return validateReadingRoomData(parsed);
}

// ---- OPML ----
export function exportToOPML(data: ReadingRoomData): string {
  const d = validateReadingRoomData(data);
  const outlines = d.articles.map((a) => {
    const tags = a.tags.map((t) => tagName(d.tags, t)).join(',');
    const attrs = [
      `text="${esc(a.title)}"`,
      `xmlUrl="${esc(a.url)}"`,
      `status="${esc(a.status)}"`,
      `progress="${a.progress}"`,
      tags ? `tags="${esc(tags)}"` : '',
      `created="${esc(a.createdAt)}"`,
    ].filter(Boolean).join(' ');
    const children = d.highlights.filter((h) => h.articleId === a.id)
      .map((h) => {
        const note = h.note ? ` note="${esc(h.note)}"` : '';
        return `<outline text="${esc(h.quote)}" type="highlight" color="${esc(h.color)}" created="${esc(h.createdAt)}"${note}/>`;
      })
      .concat(d.notes.filter((n) => n.articleId === a.id)
        .map((n) => `<outline text="${esc(n.body)}" type="note" created="${esc(n.createdAt)}" updated="${esc(n.updatedAt)}"/>`))
      .join('');
    return `<outline ${attrs}>${children}</outline>`;
  }).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<opml version="2.0">\n<head><title>ReadingRoom</title></head>\n<body>\n${outlines}\n</body>\n</opml>\n`;
}

function attr(tag: string, name: string): string | undefined {
  const m = tag.match(new RegExp(`${name}="([^"]*)"`));
  return m && m[1] !== undefined ? unesc(m[1]) : undefined;
}

export function importFromOPML(text: string): ReadingRoomData {
  const articles: Article[] = [];
  const highlights: ReturnType<typeof validateHighlight>[] = [];
  const notes: ReturnType<typeof validateNote>[] = [];
  const tags: Tag[] = [];
  const tagIdByName = new Map<string, string>();
  const now = new Date().toISOString();
  // Find top-level <outline> blocks by depth counting.
  const topOutlines: string[] = [];
  const tokenRe = /<\/?outline\b[^>]*>/g;
  let depth = 0;
  let startIdx = -1;
  let m: RegExpExecArray | null;
  while ((m = tokenRe.exec(text)) !== null) {
    const tok = m[0];
    if (tok.startsWith('</')) {
      depth--;
      if (depth === 0 && startIdx >= 0) {
        topOutlines.push(text.slice(startIdx, m.index + tok.length));
        startIdx = -1;
      }
      continue;
    }
    if (tok.endsWith('/>')) {
      if (depth === 0) topOutlines.push(tok);
      continue;
    }
    if (depth === 0) startIdx = m.index;
    depth++;
  }
  for (const raw of topOutlines) {
    const title = attr(raw, 'text');
    const url = attr(raw, 'xmlUrl');
    if (!title || !url) continue;
    const id = `art-${Math.random().toString(36).slice(2, 10)}`;
    const created = attr(raw, 'created') ?? now;
    const status = (attr(raw, 'status') ?? 'unread') as Article['status'];
    const progress = Number(attr(raw, 'progress') ?? '0');
    const tagNames = (attr(raw, 'tags') ?? '').split(',').map((s) => s.trim()).filter(Boolean);
    const tagIds: string[] = [];
    for (const tn of tagNames) {
      let name: string;
      try { name = normalizeTagName(tn); } catch { continue; }
      let tid = tagIdByName.get(name);
      if (!tid) {
        tid = `tag-${Math.random().toString(36).slice(2, 10)}`;
        tagIdByName.set(name, tid);
        tags.push({ id: tid, name, createdAt: now });
      }
      tagIds.push(tid);
    }
    articles.push(validateArticle({
      id, title, url, status, progress: Number.isFinite(progress) ? progress : 0,
      tags: tagIds, createdAt: created, updatedAt: created,
    }));
    // Nested highlight/note outlines (not the top-level one).
    const inner = raw.replace(/^<outline\b[^>]*>/, '').replace(/<\/outline>\s*$/, '');
    const innerRe = /<outline\b[^>]*>/g;
    let im: RegExpExecArray | null;
    while ((im = innerRe.exec(inner)) !== null) {
      const tok = im[0];
      const type = attr(tok, 'type');
      const text = attr(tok, 'text');
      if (!text) continue;
      if (type === 'highlight') {
        const color = (attr(tok, 'color') ?? 'yellow') as never;
        const note = attr(tok, 'note');
        try {
          highlights.push(validateHighlight({
            id: `hl-${Math.random().toString(36).slice(2, 10)}`,
            articleId: id, quote: text, color,
            note: note || undefined,
            createdAt: attr(tok, 'created') ?? created,
          }));
        } catch { /* skip invalid highlight */ }
      } else if (type === 'note') {
        const nCreated = attr(tok, 'created') ?? created;
        const nUpdated = attr(tok, 'updated') ?? nCreated;
        try {
          notes.push(validateNote({
            id: `nt-${Math.random().toString(36).slice(2, 10)}`,
            articleId: id, body: text, createdAt: nCreated, updatedAt: nUpdated,
          }));
        } catch { /* skip invalid note */ }
      }
    }
  }
  return validateReadingRoomData({ articles, highlights, notes, tags });
}

// ---- Pocket-style JSON ----
export function importFromPocket(text: string): ReadingRoomData {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    throw new Error(`Invalid Pocket export: ${(e as Error).message}`);
  }
  const items = Array.isArray(parsed) ? parsed : (parsed as { items?: unknown[] })?.items;
  if (!Array.isArray(items)) throw new Error('Pocket export must be an array of items');
  const articles: Article[] = [];
  const tags: Tag[] = [];
  const tagIdByName = new Map<string, string>();
  for (const raw of items) {
    const o = raw as Record<string, unknown>;
    const url = typeof o.url === 'string' ? o.url : (typeof o.href === 'string' ? o.href : undefined);
    const title = typeof o.title === 'string' ? o.title : (typeof o.resolved_title === 'string' ? o.resolved_title : undefined);
    if (!url || !title) continue;
    const ts = typeof o.time_added === 'number' ? o.time_added * 1000 : (typeof o.time_added === 'string' ? Date.parse(o.time_added) : NaN);
    const created = Number.isFinite(ts) ? new Date(ts).toISOString() : new Date().toISOString();
    const rawTags = Array.isArray(o.tags) ? o.tags : (typeof o.tags === 'string' ? o.tags.split(/[,\s]+/) : []);
    const tagIds: string[] = [];
    for (const rt of rawTags) {
      let name: string;
      try { name = normalizeTagName(String(rt)); } catch { continue; }
      if (!name) continue;
      let tid = tagIdByName.get(name);
      if (!tid) {
        tid = `tag-${Math.random().toString(36).slice(2, 10)}`;
        tagIdByName.set(name, tid);
        tags.push({ id: tid, name, createdAt: created });
      }
      tagIds.push(tid);
    }
    const status = o.status === 'archived' || o.status === 'done' ? o.status : 'unread';
    articles.push(validateArticle({
      id: typeof o.id === 'string' ? o.id : `art-${Math.random().toString(36).slice(2, 10)}`,
      title, url, status, progress: 0, tags: tagIds, createdAt: created, updatedAt: created,
      excerpt: typeof o.excerpt === 'string' ? o.excerpt : undefined,
      siteName: typeof o.site_name === 'string' ? o.site_name : undefined,
    }));
  }
  return validateReadingRoomData({ articles, highlights: [], notes: [], tags });
}

// ---- Netscape bookmark HTML ----
export function importFromBookmarks(html: string): ReadingRoomData {
  const articles: Article[] = [];
  const linkRe = /<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let m: RegExpExecArray | null;
  while ((m = linkRe.exec(html)) !== null) {
    const url = unesc(m[1]!);
    const title = unesc((m[2] ?? '').replace(/<[^>]+>/g, '').trim());
    if (!url || !title || url.startsWith('place:')) continue;
    let created = new Date().toISOString();
    const tag = m[0];
    const addDate = tag.match(/add_date="(\d+)"/i);
    if (addDate) created = new Date(Number(addDate[1]) * 1000).toISOString();
    try {
      articles.push(validateArticle({
        id: `art-${Math.random().toString(36).slice(2, 10)}`,
        title, url, status: 'unread', progress: 0, tags: [], createdAt: created, updatedAt: created,
      }));
    } catch { /* skip invalid */ }
  }
  return validateReadingRoomData({ articles, highlights: [], notes: [], tags: [] });
}
