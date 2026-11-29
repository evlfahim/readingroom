// Export/import UI: buttons for Markdown/JSON/OPML export and JSON/Pocket/bookmark import.
import { escapeHtml } from './dom';

export function renderExportBar(): string {
  return `
<div class="rr-export-bar">
  <button class="rr-btn" data-export="markdown">Export Markdown</button>
  <button class="rr-btn" data-export="json">Export JSON</button>
  <button class="rr-btn" data-export="opml">Export OPML</button>
  <label class="rr-btn rr-import-label">Import
    <input type="file" class="rr-import-input" accept=".json,.opml,.html,.htm,.txt">
  </label>
  <span class="rr-export-status"></span>
</div>`;
}

export function mountExportBar(container: HTMLElement): void {
  container.innerHTML = renderExportBar();
}

export function setExportStatus(container: HTMLElement, msg: string): void {
  const el = container.querySelector('.rr-export-status');
  if (el) el.textContent = msg;
}

export function downloadText(filename: string, text: string, mime: string): void {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
