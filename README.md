# ReadingRoom

A local-first reading list that stores articles, highlights and notes as plain,
searchable files instead of a locked-down cloud feed. No account, no subscription,
no required backend — everything lives in your browser's IndexedDB and can be
exported as Markdown / JSON / OPML.

## Why it is better than what exists

- **Pocket**: everything stays local and searchable — no account or subscription.
- **Notion / Evernote**: no vendor lock-in; export is just files you own.
- **Plain reading-list repos**: personal highlights, notes and full-text search
  instead of a static link dump.

## Features

- Local-first library of saved articles/links with tags, status and reading progress
- Highlight capture with quoted text, color and optional note
- Per-item notes and a global search across titles, URLs, highlights and notes
- Full-text search over saved content (offline, no cloud)
- Export to Markdown / JSON / OPML and import from browser/Pocket-style exports
- Obsidian-compatible Markdown export (one note per article, YAML frontmatter)
- Offline-first PWA/web UI with local storage and no required backend

## Tech stack

TypeScript + Vite + plain web UI. Core logic lives in a framework-free TypeScript
package (`src/core/`) with a small API; the UI (`src/ui/`) and the Obsidian plugin
wrapper (`src/plugin/`) are thin layers on top of it. Storage is IndexedDB
(`fake-indexeddb` in tests). Vitest for tests.

## Getting started

```bash
npm install
npm run dev        # local dev server (Vite)
```

Open the printed URL (usually http://localhost:5173). The app works fully offline
once loaded — it is a static PWA.

### Other scripts

```bash
npm test           # run the full test suite (Vitest)
npm run typecheck  # tsc --noEmit
npm run build      # production build into dist/
npm run preview    # serve the production build locally
```

## Project layout

```
src/core/      Framework-free core: model, storage (IndexedDB), search,
               highlights, notes, export (Markdown/JSON/OPML/Pocket/bookmarks),
               Obsidian export
src/ui/        Plain-DOM UI layer (list, detail, search, export bar, app controller)
src/plugin/    Thin Obsidian plugin wrapper around the core package
public/        PWA manifest + service worker (offline cache-first)
test/          Vitest suites (unit + end-to-end)
```

## Data model

- **Article**: title, url, excerpt, siteName, status (`unread|reading|done|archived`),
  progress (0–1), tags, createdAt/updatedAt/readAt
- **Highlight**: articleId, quote, color (`yellow|green|blue|pink|orange`), note, createdAt
- **Note**: articleId, body, createdAt/updatedAt
- **Tag**: id, name

All data is validated on write (`src/core/model.ts`) and stored in IndexedDB
(`readingroom` database).

## Export & import

- **Markdown**: one document with all articles, highlights and notes
- **JSON**: full round-trip export (`importFromJSON` restores a fresh store)
- **OPML**: nested outlines (articles → highlights → notes)
- **Obsidian**: one `.md` note per article with YAML frontmatter (`exportToObsidianMarkdown` / `exportToObsidianVault`)
- **Import**: JSON, Pocket-style JSON (`importFromPocket`), Netscape bookmark HTML (`importFromBookmarks`), OPML (`importFromOPML`)

## Turning it into an Obsidian plugin

The core logic is framework-free, so the same package can back an Obsidian plugin:

1. `src/plugin/obsidian-plugin.ts` exports `createObsidianPlugin(store)`, which
   returns an `ObsidianPluginAPI` (addArticle, captureHighlight, addNote, search,
   exportMarkdown/JSON/Obsidian, getData, …).
2. In an Obsidian plugin, instantiate a `ReadingRoomStore` (or an in-memory store),
   call `createObsidianPlugin(store)`, and wire the API to your plugin commands/ribbon.
3. For vault output, use `exportToObsidianMarkdown(data)` / `exportToObsidianVault(data)`
   and write the returned `{ path, content }` files into your vault — each note has
   YAML frontmatter (title, url, status, progress, tags, timestamps) so Obsidian
   can index it natively.

## Turning it into a browser extension

The same core package works in a browser extension:

1. Import from `src/core` (or the built bundle) — no DOM or Obsidian dependency.
2. Use `ReadingRoomStore` for persistence (IndexedDB is available in extension
   service workers/pages) or swap in a storage adapter.
3. Expose the UI as a popup/side panel, or call `searchReadingRoom`,
   `captureHighlight`, `addNote`, `exportToJSON`, etc. directly from the popup.
4. The web UI in `src/ui/` can be embedded as the extension's popup page.

## Offline / PWA

`public/manifest.webmanifest` + `public/sw.js` give the app a manifest and a
cache-first service worker with an offline `index.html` fallback. After the first
load, the app works with no network.

## Testing

```bash
npm test
```

Covers the data model, storage CRUD, search ranking, highlights, notes, export/import
(Markdown/JSON/OPML/Pocket/bookmarks), Obsidian export, the UI controller, offline
PWA assets and end-to-end save → highlight → note → search → export flows.
