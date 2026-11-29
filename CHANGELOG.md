# Changelog

All notable changes to this project are documented here. The format is based on
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [0.1.0] - 2026-11-29

First public release.

### Added

- Local-first library of saved articles/links with tags, status and reading progress
- Highlight capture with quoted text, color and optional note
- Per-item notes and a global search across titles, URLs, highlights and notes
- Full-text search over saved content (offline, no cloud)
- Export to Markdown / JSON / OPML and import from browser/Pocket-style exports
- Obsidian-compatible Markdown export (one note per article, YAML frontmatter)
- Offline-first PWA/web UI with local storage and no required backend
- Edit/delete for articles, highlights and notes
- Framework-free core package (`src/core/`) with a thin Obsidian plugin wrapper
- Vitest suite covering model, storage, search, highlights, notes, export/import,
  Obsidian export, UI controller, offline PWA assets and end-to-end flows
