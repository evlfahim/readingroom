// Obsidian-compatible Markdown export: one note per article with YAML frontmatter.
// Framework-free: pure functions over ReadingRoomData.

import { ReadingRoomData, Article, Tag, validateReadingRoomData } from './model';

export interface ObsidianNote {
  path: string; // vault-relative path, e.g. "ReadingRoom/my-article.md"
  content: string;
}

export function slugify(title: string): string {
  const s = title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return s || 'untitled';
}

function yamlEscape(s: string): string {
  return s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');
}

function tagName(tags: Tag[], id: string): string {
  return tags.find((t) => t.id === id)?.name ?? id;
}

export function articleToObsidianNote(data: ReadingRoomData, a: Article): ObsidianNote {
  const tags = a.tags.map((id) => tagName(data.tags, id));
  const lines: string[] = ['---'];
  lines.push(`title: "${yamlEscape(a.title)}"`);
  lines.push(`url: "${yamlEscape(a.url)}"`);
  lines.push(`status: ${a.status}`);
  lines.push(`progress: ${Math.round(a.progress * 100)}`);
  if (a.siteName) lines.push(`site: "${yamlEscape(a.siteName)}"`);
  if (tags.length) lines.push(`tags: [${tags.map((t) => `"${yamlEscape(t)}"`).join(', ')}]`);
  lines.push(`created: ${a.createdAt}`);
  lines.push(`updated: ${a.updatedAt}`);
  if (a.readAt) lines.push(`read: ${a.readAt}`);
  lines.push('---', '', `# ${a.title}`, '', `[${a.url}](${a.url})`);
  if (a.excerpt) lines.push('', a.excerpt);
  const highlights = data.highlights.filter((h) => h.articleId === a.id);
  if (highlights.length) {
    lines.push('', '## Highlights');
    for (const h of highlights) {
      lines.push('', `> ${h.quote.replace(/\n/g, '\n> ')}`);
      lines.push(`> _${h.color}_`);
      if (h.note) lines.push(`> note: ${h.note}`);
    }
  }
  const notes = data.notes.filter((n) => n.articleId === a.id);
  if (notes.length) {
    lines.push('', '## Notes');
    for (const n of notes) lines.push(`- ${n.body}`);
  }
  lines.push('');
  const path = `ReadingRoom/${slugify(a.title)}.md`;
  return { path, content: lines.join('\n') };
}

export function exportToObsidianMarkdown(data: ReadingRoomData): ObsidianNote[] {
  const d = validateReadingRoomData(data);
  const used = new Map<string, number>();
  return d.articles.map((a) => {
    const note = articleToObsidianNote(d, a);
    const count = used.get(note.path) ?? 0;
    used.set(note.path, count + 1);
    if (count > 0) {
      const base = note.path.replace(/\.md$/, '');
      return { path: `${base}-${count + 1}.md`, content: note.content };
    }
    return note;
  });
}

export function exportToObsidianVault(data: ReadingRoomData): string {
  return exportToObsidianMarkdown(data)
    .map((n) => `<!-- ${n.path} -->\n${n.content}`)
    .join('\n---\n\n');
}
