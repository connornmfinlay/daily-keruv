/**
 * Offline search over the bundled content: mitzvot, guide topics and questions, holidays,
 * Kavanah lessons and parsha recaps. The index is built lazily (first use) per tradition and
 * kept in memory. Books and siddur text are not searched. No React.
 */

import mitzvotJson from '@/content/mitzvot.json';

import type { Lang } from './calendar';
import type { Mitzvah, Tradition } from './daily';
import { getGuide, getKashrutQuestions, type GuideSection } from './guide';
import { getHolidays } from './holidays';
import { foundationsPath, pathLessons, type Block } from './kavanah';
import { PARSHA_IDS, loadParsha } from './parsha';

export type SearchType = 'mitzvah' | 'topic' | 'question' | 'holiday' | 'lesson' | 'parsha';

/** Result groups, in display order. */
export const SEARCH_TYPES: readonly SearchType[] = [
  'mitzvah',
  'topic',
  'question',
  'holiday',
  'lesson',
  'parsha',
];

/** Where a result leads; the screen turns this into a route. */
export type SearchTarget =
  | { kind: 'mitzvah'; id: string }
  | { kind: 'topic'; section: GuideSection; id: string }
  /** The Guide tab, for a question with no topic of its own. */
  | { kind: 'guide' }
  | { kind: 'holiday'; id: string }
  | { kind: 'lesson'; id: string }
  | { kind: 'parsha'; id: string };

export type SearchEntry = {
  key: string;
  type: SearchType;
  /** Guide section, for topic and question results. */
  section?: GuideSection;
  titleEn: string;
  titleHe: string;
  target: SearchTarget;
  /** Short preview lines, one per language. */
  snippetEn: string;
  snippetHe: string;
  /** Normalised searchable text (both languages). */
  titleNorm: string;
  bodyNorm: string;
};

export type SearchIndex = { tradition: Tradition; entries: SearchEntry[] };

export type SearchResult = { entry: SearchEntry; score: number };

// Hebrew points and cantillation (U+0591-U+05C7) except the maqaf (U+05BE), which joins words.
const HEBREW_MARKS = /[֑-ֽֿ-ׇ]/g;
const COMBINING = /[̀-ͯ]/g;
const APOSTROPHES = /['‘’׳״"“”]/g;
const NOT_WORD = /[^a-z0-9א-ת]+/g;

/**
 * Lowercase, accent-free, nikud-free text with punctuation turned into single spaces.
 * The maqaf and hyphens split words; apostrophes and quotes vanish (Sh'lach = shlach).
 */
export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(HEBREW_MARKS, '')
    .replace(COMBINING, '')
    .toLowerCase()
    .replace(APOSTROPHES, '')
    .replace(NOT_WORD, ' ')
    .trim();
}

function clip(text: string, max = 140): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length <= max ? flat : `${flat.slice(0, max).trimEnd()}…`;
}

type Draft = {
  type: SearchType;
  id: string;
  section?: GuideSection;
  titleEn: string;
  titleHe: string;
  target: SearchTarget;
  /** Body texts; the first is used as the preview. */
  bodyEn: string[];
  bodyHe: string[];
};

function toEntry(d: Draft): SearchEntry {
  return {
    key: `${d.type}:${d.section ?? ''}:${d.id}`,
    type: d.type,
    section: d.section,
    titleEn: d.titleEn,
    titleHe: d.titleHe,
    target: d.target,
    snippetEn: clip(d.bodyEn[0] ?? ''),
    snippetHe: clip(d.bodyHe[0] ?? ''),
    titleNorm: normalize(`${d.titleEn} ${d.titleHe}`),
    bodyNorm: normalize([...d.bodyEn, ...d.bodyHe].join(' ')),
  };
}

function blockTexts(b: Block): { en: string[]; he: string[] } {
  switch (b.type) {
    case 'text':
    case 'source':
    case 'practice':
      return { en: [b.en], he: [b.he] };
    case 'reflect':
      return { en: [b.promptEn], he: [b.promptHe] };
    case 'quiz':
      return { en: [b.questionEn, b.explainEn], he: [b.questionHe, b.explainHe] };
  }
}

const mitzvot = mitzvotJson as Mitzvah[];

function draftsFor(tradition: Tradition): Draft[] {
  const drafts: Draft[] = [];

  for (const m of mitzvot) {
    const note = m.traditionNote?.[tradition];
    drafts.push({
      type: 'mitzvah',
      id: m.id,
      titleEn: m.titleEn,
      titleHe: m.titleHe,
      target: { kind: 'mitzvah', id: m.id },
      bodyEn: [m.summaryEn, ...(note ? [note.en] : [])],
      bodyHe: [m.summaryHe, ...(note ? [note.he] : [])],
    });
  }

  for (const section of ['shabbat', 'kashrut', 'family'] as const) {
    for (const topic of getGuide(section, tradition)) {
      drafts.push({
        type: 'topic',
        id: topic.id,
        section,
        titleEn: topic.titleEn,
        titleHe: topic.titleHe,
        target: { kind: 'topic', section, id: topic.id },
        bodyEn: topic.items.map((i) => i.en),
        bodyHe: topic.items.map((i) => i.he),
      });
    }
  }

  for (const q of getKashrutQuestions(tradition)) {
    drafts.push({
      type: 'question',
      id: q.id,
      section: 'kashrut',
      titleEn: q.qEn,
      titleHe: q.qHe,
      target: q.topic ? { kind: 'topic', section: 'kashrut', id: q.topic } : { kind: 'guide' },
      bodyEn: [q.aEn],
      bodyHe: [q.aHe],
    });
  }

  for (const h of getHolidays(tradition)) {
    const items = [...h.prep, ...h.observe, ...h.avoid, ...h.customs, ...(h.siddur ?? [])];
    drafts.push({
      type: 'holiday',
      id: h.id,
      titleEn: h.titleEn,
      titleHe: h.titleHe,
      target: { kind: 'holiday', id: h.id },
      bodyEn: [h.blurbEn, ...items.map((i) => i.en)],
      bodyHe: [h.blurbHe, ...items.map((i) => i.he)],
    });
  }

  for (const lesson of pathLessons(foundationsPath)) {
    const texts = lesson.blocks.map(blockTexts);
    drafts.push({
      type: 'lesson',
      id: lesson.id,
      titleEn: lesson.titleEn,
      titleHe: lesson.titleHe,
      target: { kind: 'lesson', id: lesson.id },
      bodyEn: texts.flatMap((t) => t.en),
      bodyHe: texts.flatMap((t) => t.he),
    });
  }

  for (const id of PARSHA_IDS) {
    const p = loadParsha(id);
    if (!p) continue;
    drafts.push({
      type: 'parsha',
      id: p.id,
      titleEn: p.titleEn,
      titleHe: p.titleHe,
      target: { kind: 'parsha', id: p.id },
      bodyEn: [p.recapEn, ...p.themes.map((t) => t.en), p.questionEn],
      bodyHe: [p.recapHe, ...p.themes.map((t) => t.he), p.questionHe],
    });
  }

  return drafts;
}

/** Builds the index for a tradition: items written for the other tradition are left out. */
export function buildSearchIndex(tradition: Tradition): SearchIndex {
  return { tradition, entries: draftsFor(tradition).map(toEntry) };
}

let cached: SearchIndex | null = null;

/** The shared index, built on first use and rebuilt if the tradition changed. */
export function getSearchIndex(tradition: Tradition): SearchIndex {
  if (!cached || cached.tradition !== tradition) cached = buildSearchIndex(tradition);
  return cached;
}

/** Points for one query word in one text: a word start counts more than the middle of a word. */
function tokenScore(padded: string, token: string, wordStart: number, anywhere: number): number {
  if (padded.includes(` ${token}`)) return wordStart;
  if (padded.includes(token)) return anywhere;
  return 0;
}

const MIN_QUERY = 2;
const TITLE_START = 20;
const TITLE_ANYWHERE = 12;
const BODY_START = 3;
const BODY_ANYWHERE = 1;

/**
 * Entries containing every word of the query (in either language), best first. Title matches
 * outrank body matches; ties keep the content order.
 */
export function search(index: SearchIndex, query: string): SearchResult[] {
  const q = normalize(query);
  if (q.length < MIN_QUERY) return [];
  const tokens = q.split(' ');
  const results: SearchResult[] = [];
  for (const entry of index.entries) {
    const title = ` ${entry.titleNorm}`;
    const body = ` ${entry.bodyNorm}`;
    let score = 0;
    let all = true;
    for (const token of tokens) {
      const s =
        tokenScore(title, token, TITLE_START, TITLE_ANYWHERE) ||
        tokenScore(body, token, BODY_START, BODY_ANYWHERE);
      if (!s) {
        all = false;
        break;
      }
      score += s;
    }
    if (all) results.push({ entry, score });
  }
  return results.sort((a, b) => b.score - a.score);
}

/** Results grouped by type in display order; empty groups are dropped. */
export function groupResults(results: SearchResult[]): { type: SearchType; results: SearchResult[] }[] {
  return SEARCH_TYPES.map((type) => ({ type, results: results.filter((r) => r.entry.type === type) })).filter(
    (g) => g.results.length > 0,
  );
}

/** A result's title in the given language. */
export function resultTitle(entry: SearchEntry, lang: Lang): string {
  return lang === 'he' ? entry.titleHe : entry.titleEn;
}

/** A result's preview line in the given language. */
export function resultSnippet(entry: SearchEntry, lang: Lang): string {
  return lang === 'he' ? entry.snippetHe : entry.snippetEn;
}
