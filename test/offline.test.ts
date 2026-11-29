import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync } from 'node:fs';

describe('offline build assets', () => {
  it('ships a web manifest and service worker', () => {
    expect(existsSync('public/manifest.webmanifest')).toBe(true);
    expect(existsSync('public/sw.js')).toBe(true);
    const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'));
    expect(manifest.name).toBe('ReadingRoom');
    expect(manifest.display).toBe('standalone');
  });

  it('index.html references manifest and registers the service worker', () => {
    const html = readFileSync('index.html', 'utf8');
    expect(html).toContain('manifest.webmanifest');
    expect(html).toContain('serviceWorker');
  });

  it('service worker uses cache-first with offline fallback', () => {
    const sw = readFileSync('public/sw.js', 'utf8');
    expect(sw).toContain('caches.match');
    expect(sw).toContain('index.html');
  });
});
