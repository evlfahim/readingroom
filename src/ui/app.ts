// App controller: wires the core package to the DOM.
import { ReadingRoomStore } from '../core/storage';
import { searchReadingRoom, SearchMatch } from '../core/search';
import { listNotes } from '../core/notes';
import { Note } from '../core/model';
import { mountSearchResults } from './search-ui';
import { mountNotes } from './notes-ui';

export interface AppDeps {
  store: ReadingRoomStore;
  searchContainer: HTMLElement;
  notesContainer: HTMLElement;
  searchInput: HTMLInputElement;
  articleId: () => string | undefined;
}

export class ReadingRoomApp {
  constructor(private deps: AppDeps) {}

  async runSearch(): Promise<SearchMatch[]> {
    const q = this.deps.searchInput.value;
    const data = await this.deps.store.exportAll();
    const matches = searchReadingRoom(data, q);
    mountSearchResults(this.deps.searchContainer, matches);
    return matches;
  }

  async renderNotes(): Promise<Note[]> {
    const id = this.deps.articleId();
    if (!id) { this.deps.notesContainer.innerHTML = '<p class="rr-empty">Select an article.</p>'; return []; }
    const notes = await listNotes(this.deps.store, id);
    mountNotes(this.deps.notesContainer, notes);
    return notes;
  }

  bind(): void {
    this.deps.searchInput.addEventListener('input', () => { void this.runSearch(); });
  }
}
