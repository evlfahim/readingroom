// Full-text search over titles, URLs, highlights and notes with ranking.
// Framework-free: pure functions over ReadingRoomData.

import { Article, Highlight, Note, ReadingRoomData } from './model';

export interface SearchMatch {
  article: Article;
  score: number;
  titleMatch: boolean;
  urlMatch: boolean;
  highlights: Highlight[];
  notes: Note[];
}

export interface SearchOptions {
  limit?: number;
}

function tokenize(s: string): string[] {
  return s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}

function countOccurrences(haystack: string, needle: string): number {
  if (!needle) return 0;
  let count = 0;
  let i = 0;
  while ((i = haystack.indexOf(needle, i)) !== -1) {
    count++;
    i += needle.length;
  }
  return count;
}

function fieldScore(text: string, terms: string[], phrase: string, weight: number): number {
  const hay = text.toLowerCase();
  if (!hay) return 0;
  let score = 0;
  if (phrase && hay.includes(phrase)) score += weight * 3;
  for (const t of terms) {
    const n = countOccurrences(hay, t);
    if (n > 0) score += weight * (1 + Math.log2(n));
  }
  return score;
}

export function searchReadingRoom(
  data: ReadingRoomData,
  query: string,
  opts: SearchOptions = {},
): SearchMatch[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const terms = tokenize(q);
  if (terms.length === 0) return [];
  const phrase = q.replace(/\s+/g, ' ');

  const highlightsByArticle = new Map<string, Highlight[]>();
  for (const h of data.highlights) {
    const arr = highlightsByArticle.get(h.articleId) ?? [];
    arr.push(h);
    highlightsByArticle.set(h.articleId, arr);
  }
  const notesByArticle = new Map<string, Note[]>();
  for (const n of data.notes) {
    const arr = notesByArticle.get(n.articleId) ?? [];
    arr.push(n);
    notesByArticle.set(n.articleId, arr);
  }

  const results: SearchMatch[] = [];
  for (const article of data.articles) {
    const titleScore = fieldScore(article.title, terms, phrase, 10);
    const urlScore = fieldScore(article.url, terms, phrase, 4);
    const excerptScore = fieldScore(article.excerpt ?? '', terms, phrase, 3);

    const matchedHighlights = (highlightsByArticle.get(article.id) ?? []).filter((h) => {
      const hay = `${h.quote} ${h.note ?? ''}`.toLowerCase();
      return terms.every((t) => hay.includes(t)) || (phrase && hay.includes(phrase));
    });
    const matchedNotes = (notesByArticle.get(article.id) ?? []).filter((n) => {
      const hay = n.body.toLowerCase();
      return terms.every((t) => hay.includes(t)) || (phrase && hay.includes(phrase));
    });

    let score = titleScore + urlScore + excerptScore;
    let highlightScore = 0;
    for (const h of matchedHighlights) {
      highlightScore += fieldScore(h.quote, terms, phrase, 5) + fieldScore(h.note ?? '', terms, phrase, 2);
    }
    let noteScore = 0;
    for (const n of matchedNotes) {
      noteScore += fieldScore(n.body, terms, phrase, 4);
    }
    score += highlightScore + noteScore;

    const titleMatch = titleScore > 0;
    const urlMatch = urlScore > 0;
    if (score === 0 && !titleMatch && !urlMatch && matchedHighlights.length === 0 && matchedNotes.length === 0) {
      continue;
    }
    // Require at least one term to appear somewhere in the article's content
    const hay = [article.title, article.url, article.excerpt ?? '',
      ...(highlightsByArticle.get(article.id) ?? []).map((h) => `${h.quote} ${h.note ?? ''}`),
      ...(notesByArticle.get(article.id) ?? []).map((n) => n.body)].join(' ').toLowerCase();
    if (!terms.some((t) => hay.includes(t))) continue;

    results.push({
      article,
      score,
      titleMatch,
      urlMatch,
      highlights: matchedHighlights,
      notes: matchedNotes,
    });
  }

  results.sort((a, b) => b.score - a.score);
  return opts.limit ? results.slice(0, opts.limit) : results;
}
