/**
 * Bite-sized reading (pure): chunking fetched units, walking progress, Daf Yomi and the
 * tradition filter for the Rema's glosses in the Shulchan Aruch.
 */
import { DafYomi } from '@hebcal/learning/dafYomiBase';

import { TALMUD_TRACTATES } from '../content/books';
import type { Tradition } from './daily';

export const CHUNK_MIN_WORDS = 120;
export const CHUNK_MAX_WORDS = 200;

/** Segments [start, end) of a unit's text that make up one chunk. */
export type Chunk = { start: number; end: number; words: number };

/** Where a reader is in a book. `unitIndex === unitCount` means the book is finished. */
export type Position = { unitIndex: number; chunkIndex: number };

/** Words in a segment, ignoring markup. */
export function wordCount(segment: string): number {
  const text = segment.replace(/<[^>]*>/g, ' ').trim();
  return text ? text.split(/\s+/).length : 0;
}

/**
 * Split a unit's segments into bite-size chunks of about CHUNK_MIN_WORDS–CHUNK_MAX_WORDS Hebrew
 * words, never breaking a segment: a long segment is a chunk on its own. English word counts are
 * used where a segment has no Hebrew.
 */
export function chunkSegments(
  he: readonly string[],
  en: readonly string[] = [],
  { min = CHUNK_MIN_WORDS, max = CHUNK_MAX_WORDS }: { min?: number; max?: number } = {},
): Chunk[] {
  const n = Math.max(he.length, en.length);
  const chunks: Chunk[] = [];
  let start = 0;
  let words = 0;
  const flush = (end: number) => {
    if (end > start) chunks.push({ start, end, words });
    start = end;
    words = 0;
  };
  for (let i = 0; i < n; i++) {
    const w = wordCount(he[i] ?? '') || wordCount(en[i] ?? '');
    if (i > start && words + w > max) flush(i);
    words += w;
    if (words >= min) flush(i + 1);
  }
  flush(n);
  return chunks;
}

/** The position after `pos`, or null when `pos` was the book's last chunk. */
export function nextChunk(pos: Position, chunkCount: number, unitCount: number): Position | null {
  if (pos.chunkIndex + 1 < chunkCount) return { unitIndex: pos.unitIndex, chunkIndex: pos.chunkIndex + 1 };
  if (pos.unitIndex + 1 < unitCount) return { unitIndex: pos.unitIndex + 1, chunkIndex: 0 };
  return null;
}

/**
 * Units to prefetch so the next `n` chunks read offline: chunks left in the current unit need
 * nothing; each later unit is assumed to hold at least one chunk.
 */
export function unitsToPrefetch(pos: Position, chunkCount: number, unitCount: number, n = 3): number[] {
  const need = n - Math.max(0, chunkCount - pos.chunkIndex - 1);
  const out: number[] = [];
  for (let u = pos.unitIndex + 1; u < unitCount && out.length < need; u++) out.push(u);
  return out;
}

export function chunkId(bookId: string, pos: Position): string {
  return `${bookId}:${pos.unitIndex}:${pos.chunkIndex}`;
}

/** First chunk of a unit not yet completed, or null when the whole unit is done. */
export function firstOpenChunk(
  bookId: string,
  unitIndex: number,
  chunkCount: number,
  completed: Readonly<Record<string, boolean>>,
): number | null {
  for (let c = 0; c < chunkCount; c++) if (!completed[chunkId(bookId, { unitIndex, chunkIndex: c })]) return c;
  return null;
}

/** 0..1 through the book; `chunkCount` (of the current unit) refines it when known. */
export function bookFraction(pos: Position, unitCount: number, chunkCount?: number): number {
  if (unitCount <= 0) return 0;
  const within = chunkCount ? Math.min(1, pos.chunkIndex / chunkCount) : 0;
  return Math.min(1, (pos.unitIndex + within) / unitCount);
}

/** hebcal's tractate names → Sefaria's titles (only those that differ). */
const HEBCAL_TO_SEFARIA: Record<string, string> = {
  Berachot: 'Berakhot',
  'Rosh Hashana': 'Rosh Hashanah',
  Gitin: 'Gittin',
  'Baba Kamma': 'Bava Kamma',
  'Baba Metzia': 'Bava Metzia',
  'Baba Batra': 'Bava Batra',
  Bechorot: 'Bekhorot',
  Arachin: 'Arakhin',
  Midot: 'Middot',
};

export type DafYomiDay = {
  /** Sefaria tractate title. */
  tractate: string;
  daf: number;
  /** Index into the Talmud book's units, or -1 (Kinnim and Middot have no Gemara). */
  unitIndex: number;
};

function toLocalDate(date: Date | string): Date {
  if (date instanceof Date) return date;
  const [y, m, d] = date.split('-').map(Number);
  return new Date(y, m - 1, d);
}

/** Today's page in the worldwide Daf Yomi cycle (via @hebcal/learning). Accepts 'YYYY-MM-DD'. */
export function dafYomiFor(date: Date | string): DafYomiDay {
  const daf = new DafYomi(toLocalDate(date));
  const name = daf.getName();
  const tractate = HEBCAL_TO_SEFARIA[name] ?? name;
  const blatt = Number(daf.getBlatt());
  let offset = 0;
  for (const t of TALMUD_TRACTATES) {
    if (t.name === tractate) {
      const inRange = blatt >= t.first && blatt <= t.last;
      return { tractate, daf: blatt, unitIndex: inRange ? offset + blatt - t.first : -1 };
    }
    offset += t.last - t.first + 1;
  }
  return { tractate, daf: blatt, unitIndex: -1 };
}

export type GlossPart = { text: string; rema: boolean };

// "הגה" opens the Rema's gloss (Hebrew); the English translations write "REMA:" or "Hagahah:".
const REMA_HE = /(^|[\s(>])((?:<[bi]>)?הגה)(?=[\s:.,)<]|$)/;
const REMA_EN = /(^|[\s(>])((?:<[bi]>)?(?:REMA|Rema|Rama|Hagahah|Hagah)\b\s*:)/;

/**
 * Split a Shulchan Aruch segment into the Mechaber's text and the Rema's gloss. The gloss runs
 * from its marker to the end of the segment (se'if), as printed.
 */
export function splitRema(segment: string, lang: 'he' | 'en'): GlossPart[] {
  const m = (lang === 'he' ? REMA_HE : REMA_EN).exec(segment);
  if (!m) return [{ text: segment, rema: false }];
  const at = m.index + m[1].length;
  const before = segment.slice(0, at).trim();
  const gloss = segment.slice(at).trim();
  return before ? [{ text: before, rema: false }, { text: gloss, rema: true }] : [{ text: gloss, rema: true }];
}

/** Sephardi readers follow the Mechaber: the Rema's glosses are hidden. Ashkenazi keep them (marked). */
export function filterRema(parts: readonly GlossPart[], tradition: Tradition): GlossPart[] {
  return tradition === 'sephardi' ? parts.filter((p) => !p.rema) : [...parts];
}
