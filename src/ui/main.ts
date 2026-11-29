import { ReadingRoomStore } from '../core/storage';
import { ReadingRoomApp } from './app';
import { mountExportBar } from './export-ui';

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing #${id}`);
  return el as T;
}

async function boot(): Promise<void> {
  const store = new ReadingRoomStore();
  const exportContainer = $<HTMLElement>('rr-export');
  mountExportBar(exportContainer);
  const app = new ReadingRoomApp({
    store,
    listContainer: $('rr-list'),
    detailContainer: $('rr-detail'),
    searchContainer: $('rr-search-results'),
    searchInput: $<HTMLInputElement>('rr-search'),
    exportContainer,
    addForm: $<HTMLFormElement>('rr-add-form'),
    addTitleInput: $<HTMLInputElement>('rr-add-title'),
    addUrlInput: $<HTMLInputElement>('rr-add-url'),
    addExcerptInput: $<HTMLInputElement>('rr-add-excerpt'),
    addTagsInput: $<HTMLInputElement>('rr-add-tags'),
  });
  app.bind();
  await app.refresh();
}

void boot();
