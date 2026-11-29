// App controller: wires the core package to the DOM.
import { ReadingRoomStore } from '../core/storage';
import { searchReadingRoom, SearchMatch } from '../core/search';
import { listNotes, addNote, updateNote, deleteNote } from '../core/notes';
import { listHighlights, captureHighlight, updateHighlight, deleteHighlight } from '../core/highlights';
import { exportToMarkdown, exportToJSON, exportToOPML, importFromJSON, importFromPocket, importFromBookmarks, importFromOPML } from '../core/export';
import { Article, HighlightColor, ReadingRoomData, validateArticle, normalizeTagName } from '../core/model';
import { mountArticleList } from './list-ui';
import { mountDetail, renderArticleEditForm, renderHighlightEditForm, renderNoteEditForm } from './detail-ui';
import { mountSearchResults } from './search-ui';
import { mountExportBar, setExportStatus, downloadText } from './export-ui';
import { escapeHtml } from './dom';

export interface AppDeps {
  store: ReadingRoomStore;
  listContainer: HTMLElement;
  detailContainer: HTMLElement;
  searchContainer: HTMLElement;
  searchInput: HTMLInputElement;
  exportContainer: HTMLElement;
  addForm: HTMLFormElement;
  addTitleInput: HTMLInputElement;
  addUrlInput: HTMLInputElement;
  addExcerptInput: HTMLInputElement;
  addTagsInput: HTMLInputElement;
}

const COLOR_HEX: Record<string, string> = { yellow: '#fde047', green: '#86efac', blue: '#93c5fd', pink: '#f9a8d4', orange: '#fdba74' };

function newId(): string {
  const c = globalThis.crypto;
  if (c && typeof c.randomUUID === 'function') return c.randomUUID();
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export class ReadingRoomApp {
  private selectedId: string | undefined;

  constructor(private deps: AppDeps) {}

  get selected(): string | undefined { return this.selectedId; }

  async refresh(): Promise<void> {
    await this.renderList();
    await this.renderDetail();
    await this.runSearch();
  }

  async renderList(): Promise<Article[]> {
    const articles = await this.deps.store.listArticles();
    mountArticleList(this.deps.listContainer, articles, this.selectedId);
    return articles;
  }

  async renderDetail(): Promise<void> {
    const id = this.selectedId;
    if (!id) { this.deps.detailContainer.innerHTML = '<p class="rr-empty">Select an article to view details.</p>'; return; }
    const article = await this.deps.store.getArticle(id);
    if (!article) { this.selectedId = undefined; this.deps.detailContainer.innerHTML = '<p class="rr-empty">Article not found.</p>'; return; }
    const [highlights, notes, tags] = await Promise.all([
      listHighlights(this.deps.store, id),
      listNotes(this.deps.store, id),
      this.deps.store.listTags(),
    ]);
    mountDetail(this.deps.detailContainer, article, highlights, notes, tags);
  }

  async runSearch(): Promise<SearchMatch[]> {
    const q = this.deps.searchInput.value;
    const data = await this.deps.store.exportAll();
    const matches = searchReadingRoom(data, q);
    mountSearchResults(this.deps.searchContainer, matches);
    return matches;
  }

  async addArticle(): Promise<Article | undefined> {
    const title = this.deps.addTitleInput.value.trim();
    const url = this.deps.addUrlInput.value.trim();
    if (!title || !url) return undefined;
    const now = new Date().toISOString();
    const tagsRaw = this.deps.addTagsInput.value.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    const tagIds: string[] = [];
    for (const raw of tagsRaw) {
      let name: string;
      try { name = normalizeTagName(raw); } catch { continue; }
      if (!name) continue;
      const existing = (await this.deps.store.listTags()).find((t) => t.name === name);
      if (existing) { tagIds.push(existing.id); continue; }
      const tag = await this.deps.store.addTag({ id: newId(), name, createdAt: now });
      tagIds.push(tag.id);
    }
    const article = validateArticle({
      id: newId(), title, url,
      excerpt: this.deps.addExcerptInput.value.trim() || undefined,
      status: 'unread', progress: 0, tags: tagIds, createdAt: now, updatedAt: now,
    });
    await this.deps.store.addArticle(article);
    this.deps.addTitleInput.value = '';
    this.deps.addUrlInput.value = '';
    this.deps.addExcerptInput.value = '';
    this.deps.addTagsInput.value = '';
    this.selectedId = article.id;
    await this.refresh();
    return article;
  }

  async setStatus(id: string, status: Article['status']): Promise<void> {
    const a = await this.deps.store.getArticle(id);
    if (!a) return;
    const now = new Date().toISOString();
    const next: Article = { ...a, status, updatedAt: now, readAt: status === 'done' ? (a.readAt ?? now) : a.readAt };
    await this.deps.store.updateArticle(next);
    await this.refresh();
  }

  async setProgress(id: string, progress: number): Promise<void> {
    const a = await this.deps.store.getArticle(id);
    if (!a) return;
    const next: Article = { ...a, progress: Math.max(0, Math.min(1, progress)), updatedAt: new Date().toISOString() };
    await this.deps.store.updateArticle(next);
    await this.renderList();
  }

  async addHighlightTo(articleId: string, quote: string, color: HighlightColor, note?: string): Promise<void> {
    if (!quote.trim()) return;
    await captureHighlight(this.deps.store, { articleId, quote, color, note });
    await this.renderDetail();
  }

  async addNoteTo(articleId: string, body: string): Promise<void> {
    if (!body.trim()) return;
    await addNote(this.deps.store, { articleId, body });
    await this.renderDetail();
  }

  async updateArticle(id: string, patch: { title?: string; url?: string; excerpt?: string }): Promise<void> {
    const a = await this.deps.store.getArticle(id);
    if (!a) return;
    const next = {
      ...a,
      title: patch.title?.trim() || a.title,
      url: patch.url?.trim() || a.url,
      excerpt: patch.excerpt === undefined ? a.excerpt : (patch.excerpt.trim() || undefined),
      updatedAt: new Date().toISOString(),
    };
    await this.deps.store.updateArticle(next);
    await this.refresh();
  }

  async deleteArticle(id: string): Promise<void> {
    await this.deps.store.deleteArticle(id);
    if (this.selectedId === id) this.selectedId = undefined;
    await this.refresh();
  }

  async updateHighlight(id: string, patch: { quote?: string; color?: HighlightColor; note?: string | null }): Promise<void> {
    await updateHighlight(this.deps.store, id, patch);
    await this.renderDetail();
  }

  async deleteHighlight(id: string): Promise<void> {
    await deleteHighlight(this.deps.store, id);
    await this.renderDetail();
  }

  async updateNote(id: string, body: string): Promise<void> {
    await updateNote(this.deps.store, id, { body });
    await this.renderDetail();
  }

  async deleteNote(id: string): Promise<void> {
    await deleteNote(this.deps.store, id);
    await this.renderDetail();
  }

  private async startArticleEdit(id: string): Promise<void> {
    const head = this.deps.detailContainer.querySelector('.rr-detail-head');
    if (!head) return;
    const article = await this.deps.store.getArticle(id);
    if (!article) return;
    head.innerHTML = renderArticleEditForm(article);
    const form = head.querySelector('form') as HTMLFormElement;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      await this.updateArticle(id, {
        title: String(fd.get('title') ?? ''),
        url: String(fd.get('url') ?? ''),
        excerpt: String(fd.get('excerpt') ?? ''),
      });
    });
    head.querySelector('.rr-cancel')?.addEventListener('click', () => { void this.renderDetail(); });
  }

  private async startHighlightEdit(id: string): Promise<void> {
    const li = this.deps.detailContainer.querySelector(`.rr-hl[data-id="${CSS.escape(id)}"]`);
    if (!li) return;
    const h = await this.deps.store.getHighlight(id);
    if (!h) return;
    li.innerHTML = renderHighlightEditForm(h);
    const form = li.querySelector('form') as HTMLFormElement;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      await this.updateHighlight(id, {
        quote: String(fd.get('quote') ?? ''),
        color: String(fd.get('color') ?? 'yellow') as HighlightColor,
        note: String(fd.get('note') ?? '') || null,
      });
    });
    li.querySelector('.rr-cancel')?.addEventListener('click', () => { void this.renderDetail(); });
  }

  private async startNoteEdit(id: string): Promise<void> {
    const li = this.deps.detailContainer.querySelector(`.rr-note-card[data-id="${CSS.escape(id)}"]`);
    if (!li) return;
    const n = await this.deps.store.getNote(id);
    if (!n) return;
    li.innerHTML = renderNoteEditForm(n);
    const form = li.querySelector('form') as HTMLFormElement;
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      await this.updateNote(id, String(fd.get('body') ?? ''));
    });
    li.querySelector('.rr-cancel')?.addEventListener('click', () => { void this.renderDetail(); });
  }

  async exportData(format: 'markdown' | 'json' | 'opml'): Promise<void> {
    const data = await this.deps.store.exportAll();
    const stamp = new Date().toISOString().slice(0, 10);
    if (format === 'markdown') downloadText(`readingroom-${stamp}.md`, exportToMarkdown(data), 'text/markdown');
    else if (format === 'json') downloadText(`readingroom-${stamp}.json`, exportToJSON(data), 'application/json');
    else downloadText(`readingroom-${stamp}.opml`, exportToOPML(data), 'text/xml');
    setExportStatus(this.deps.exportContainer, `Exported ${format}.`);
  }

  async importFile(file: File): Promise<void> {
    const text = await file.text();
    const lower = file.name.toLowerCase();
    let data: ReadingRoomData;
    try {
      if (lower.endsWith('.opml')) data = importFromOPML(text);
      else if (lower.endsWith('.html') || lower.endsWith('.htm')) data = importFromBookmarks(text);
      else {
        try { data = importFromJSON(text); }
        catch { data = importFromPocket(text); }
      }
    } catch (e) {
      setExportStatus(this.deps.exportContainer, `Import failed: ${(e as Error).message}`);
      return;
    }
    await this.deps.store.importAll(data);
    setExportStatus(this.deps.exportContainer, `Imported ${data.articles.length} article(s).`);
    await this.refresh();
  }

  bind(): void {
    this.deps.searchInput.addEventListener('input', () => { void this.runSearch(); });
    this.deps.addForm.addEventListener('submit', (e) => { e.preventDefault(); void this.addArticle(); });

    this.deps.listContainer.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('.rr-list-btn') as HTMLElement | null;
      if (!btn) return;
      const id = btn.dataset.id;
      if (id) { this.selectedId = id; void this.refresh(); }
    });

    this.deps.detailContainer.addEventListener('change', (e) => {
      const t = e.target as HTMLElement;
      if (t.classList.contains('rr-status')) {
        const id = t.dataset.id!;
        void this.setStatus(id, (t as HTMLSelectElement).value as Article['status']);
      } else if (t.classList.contains('rr-progress')) {
        const id = t.dataset.id!;
        void this.setProgress(id, Number((t as HTMLInputElement).value) / 100);
      }
    });

    this.deps.detailContainer.addEventListener('input', (e) => {
      const t = e.target as HTMLElement;
      if (t.classList.contains('rr-progress')) {
        const span = t.parentElement?.querySelector('span');
        if (span) span.textContent = `${t.getAttribute('value')}%`;
      }
    });

    this.deps.detailContainer.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      const id = t.dataset?.id;
      if (t.classList.contains('rr-article-edit') && id) { void this.startArticleEdit(id); return; }
      if (t.classList.contains('rr-article-delete') && id) {
        if (confirm('Delete this article and all its highlights/notes?')) void this.deleteArticle(id);
        return;
      }
      if (t.classList.contains('rr-hl-edit') && id) { void this.startHighlightEdit(id); return; }
      if (t.classList.contains('rr-hl-delete') && id) {
        if (confirm('Delete this highlight?')) void this.deleteHighlight(id);
        return;
      }
      if (t.classList.contains('rr-note-edit') && id) { void this.startNoteEdit(id); return; }
      if (t.classList.contains('rr-note-delete') && id) {
        if (confirm('Delete this note?')) void this.deleteNote(id);
        return;
      }
    });

    this.deps.detailContainer.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const id = form.dataset.id!;
      if (form.classList.contains('rr-hl-form')) {
        const fd = new FormData(form);
        const quote = String(fd.get('quote') ?? '');
        const color = String(fd.get('color') ?? 'yellow') as HighlightColor;
        const note = String(fd.get('note') ?? '') || undefined;
        void this.addHighlightTo(id, quote, color, note).then(() => { form.reset(); });
      } else if (form.classList.contains('rr-note-form')) {
        const fd = new FormData(form);
        const body = String(fd.get('body') ?? '');
        void this.addNoteTo(id, body).then(() => { form.reset(); });
      }
    });

    this.deps.exportContainer.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest('[data-export]') as HTMLElement | null;
      if (!btn) return;
      void this.exportData(btn.dataset.export as 'markdown' | 'json' | 'opml');
    });

    this.deps.exportContainer.addEventListener('change', (e) => {
      const input = e.target as HTMLInputElement;
      if (!input.classList.contains('rr-import-input')) return;
      const file = input.files?.[0];
      if (file) void this.importFile(file);
      input.value = '';
    });
  }
}

export { COLOR_HEX };
