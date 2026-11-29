# ReadingRoom

> A local-first reading list that stores articles, highlights and notes as plain searchable files instead of a locked-down cloud feed.

Task: ReadingRoom: offline reading list with highlights, notes and export; better than Pocket by keeping everything local and searchable #productivity #web #obsidian _(idea from Jarvis)_

## Why it is better than what exists
- Pocket: everything stays local and searchable, no account or subscription required
- Notion/Evernote: no vendor lock-in, export is just files you own
- Plain reading-list repos: personal highlights, notes and full-text search instead of a static link dump

## Features
- Local-first library of saved articles/links with tags, status and reading progress
- Highlight capture with quoted text, color and optional note
- Per-item notes and a global search across titles, URLs, highlights and notes
- Full-text search over saved content (offline, no cloud)
- Export to Markdown/JSON/OPML and import from browser/Pocket-style exports
- Obsidian-compatible Markdown export and optional Obsidian plugin wrapper
- Offline-first PWA/web UI with local storage and no required backend

## Stack
TypeScript + Vite + plain web UI, local storage via IndexedDB, core logic in a framework-free TS package, Vitest for tests

## Becoming a plugin
Keep core logic (library, highlights, notes, search, export) in a framework-free TypeScript package with a small API; wrap it as an Obsidian plugin (or browser extension) that calls the same package, so the UI is replaceable and the logic is reusable

## Steps
- [x] 1. Initialize the project (npm/pnpm), add Vitest, and commit a passing smoke test
- [x] 2. Define the data model (Article, Highlight, Note, Tag, Status) as TypeScript types with validation
- [x] 3. Implement a storage layer over IndexedDB with CRUD for articles, highlights and notes
- [x] 4. Add full-text search over titles, URLs, highlights and notes with ranking
- [x] 5. Add highlight capture with quote, color and optional note
- [x] 6. Add per-item notes and a global search UI
- [x] 7. Implement Markdown/JSON/OPML export and import from browser/Pocket-style exports
- [x] 8. Build the offline web UI (list, detail, search, export) on top of the core package
- [x] 9. Add Obsidian-compatible Markdown export and a thin plugin wrapper around the core package
- [x] 10. Add end-to-end tests for save, highlight, search and export flows
- [x] 11. Add a local dev server and a production build that runs fully offline
- [x] 12. Write the README with how to run it and how to turn it into an Obsidian/browser plugin
- [x] 13. Fix OPML export/import to nest notes (articles → highlights → notes) and restore notes on import
- [x] 14. Remove dead code (src/ui/notes-ui.ts or wire it in) and smoke-test leftovers in src/core/index.ts
- [x] 15. Add real icons to public/manifest.webmanifest and verify PWA installability
- [x] 16. Add delete/edit UI for articles, highlights and notes in the detail view
