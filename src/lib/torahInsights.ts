/**
 * AI-written chapter insights for the Torah feed (task 104, decided 2026-11-01): one short summary
 * and one insight per chapter, generated ahead of time by an AI model (Claude) and bundled, so no
 * API key or server is needed. They are labelled as AI-written in the app, contain no quotes and no
 * halachic rulings, and point back to the verse text and the commentaries. English only for now.
 */
import type { ChapterInsights } from '../content/torahInsights/types';

export type { ChapterInsight } from '../content/torahInsights/types';

// Each book loads only when first opened, so the bundle doesn't parse all five at startup.
const LOADERS: Record<string, () => ChapterInsights> = {
  Genesis: () => require('../content/torahInsights/genesis.json'),
  Exodus: () => require('../content/torahInsights/exodus.json'),
  Leviticus: () => require('../content/torahInsights/leviticus.json'),
  Numbers: () => require('../content/torahInsights/numbers.json'),
  Deuteronomy: () => require('../content/torahInsights/deuteronomy.json'),
};

const cache = new Map<string, ChapterInsights>();

export function bookInsights(book: string): ChapterInsights | null {
  const hit = cache.get(book);
  if (hit) return hit;
  const load = LOADERS[book];
  if (!load) return null;
  const data = load();
  cache.set(book, data);
  return data;
}

/** The insight for a chapter of the Torah, or null if there is none. */
export function chapterInsight(book: string, chapter: number) {
  return bookInsights(book)?.[String(chapter)] ?? null;
}
