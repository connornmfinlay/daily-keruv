// Action markers: a small triangle before the word where the siddur asks for an action (bend the
// knees, bow, stand straight, rise on the toes). Pure TypeScript, no React.
import marksJson from '@/content/siddur/actionMarks.json';

import type { Nusach, ServiceId, SiddurSectionId } from './siddur';
import type { ReaderRow, SiddurRow } from './siddurReader';
import { normalizeDivineName, type Segment } from './siddurText';

export type ActionText = { en: string; he: string };

export type ActionMark = {
  id: string;
  nusach: Nusach | 'both';
  /** Services it applies in; all when absent. */
  services?: ServiceId[];
  /** Sections searched for the anchor; all when absent (e.g. Kaddish, said in many sections). */
  sections?: SiddurSectionId[];
  /** Bare Hebrew words (no nikud, standard Name) the action belongs to. */
  anchorHe: string;
  /** Which word of `anchorHe` the triangle goes before (0-based, default 0). */
  at?: number;
  /** Only this match (1-based, counted through the service's sections in order); all when absent. */
  occurrence?: number;
  /** Only in segments that also contain these words. */
  withinHe?: string;
  /** Only on days when this holds (see `ActionDay`); every day when absent. */
  when?: 'sukkot' | 'tachanunDay';
  action: ActionText;
  source: string;
};

/** Today's calendar facts for marks with a `when` condition (from `SiddurFlags`). */
export type ActionDay = { sukkot?: boolean; tachanunDay?: boolean };

/** A triangle in a row: `action` in both languages and its source. */
export type RowAction = { id: string; action: ActionText; source: string };

export const ACTION_MARKS = marksJson as ActionMark[];

/** Private-use characters that stand for a row's triangles inside its Hebrew text. */
const SENTINEL_BASE = 0xe000;
const SENTINEL_RE = /[\uE000-\uE0FF]/;
export const actionSentinel = (k: number) => String.fromCharCode(SENTINEL_BASE + k);

/** Text split into plain pieces and triangle indexes (into the row's `actions`). */
export function splitActionMarks(text: string): (string | number)[] {
  if (!SENTINEL_RE.test(text)) return [text];
  const out: (string | number)[] = [];
  let buf = '';
  for (const c of text) {
    const code = c.charCodeAt(0);
    if (code >= SENTINEL_BASE && code <= SENTINEL_BASE + 0xff) {
      if (buf) out.push(buf);
      buf = '';
      out.push(code - SENTINEL_BASE);
    } else {
      buf += c;
    }
  }
  if (buf) out.push(buf);
  return out;
}

/** Text without triangle placeholders. */
export const withoutActionMarks = (text: string) => text.replace(/[\uE000-\uE0FF]/g, '');

// A Hebrew word: letters and marks (not maqaf U+05BE, paseq U+05C0 or sof pasuq U+05C3).
const WORD_RE = /[\u05D0-\u05EA\u0591-\u05BD\u05BF\u05C1\u05C2\u05C4\u05C5\u05C7]+/g;
const LETTERS_RE = /[^\u05D0-\u05EA]/g;

type Word = { token: string; start: number };

/**
 * The prayer words of a segment with their offsets in its joined text: bare letters, the Name in
 * its standard spelling; words in instructions, headings or (asides) left out. A word can run
 * across styles: a large letter (styled as a heading) inside a prayer word stays part of it, as in
 * שמ<big>ע</big>; instruction letters are never part of a word.
 */
export function prayerWords(seg: Segment): Word[] {
  if (seg.kind !== 'text') return [];
  const text = seg.runs.map((r) => r.text).join('');
  const styles = seg.runs.flatMap((r) => Array<string | undefined>(r.text.length).fill(r.style));
  const parens = (s: string) => (s.match(/\(/g)?.length ?? 0) - (s.match(/\)/g)?.length ?? 0);
  const words: Word[] = [];
  let depth = 0;
  let last = 0;
  for (const m of text.matchAll(WORD_RE)) {
    depth = Math.max(0, depth + parens(text.slice(last, m.index)));
    last = m.index + m[0].length;
    const at = Array.from({ length: m[0].length }, (_, k) => m.index + k);
    const prayer = at.some((i) => styles[i] !== 'heading' && styles[i] !== 'instruction');
    const kept = at.filter((i) => styles[i] !== 'instruction');
    if (depth > 0 || !prayer) continue;
    const token = normalizeDivineName(kept.map((i) => text[i]).join(''), 'standard').replace(LETTERS_RE, '');
    if (token) words.push({ token, start: kept[0] });
  }
  return words;
}

/** Start indexes (into `words`) where the words of `phrase` follow each other. */
function findPhrase(words: Word[], phrase: string): number[] {
  const want = phrase.split(' ').filter(Boolean);
  const hits: number[] = [];
  for (let i = 0; i + want.length <= words.length; i++) {
    if (want.every((w, j) => words[i + j].token === w)) hits.push(i);
  }
  return hits;
}

/** Inserts `text` at `offset` of a segment's joined text. */
function insertAt(seg: Segment, offset: number, text: string): Segment {
  let pos = 0;
  const runs = seg.runs.map((r, i) => {
    const end = pos + r.text.length;
    const inside = offset >= pos && (offset < end || (offset === end && i === seg.runs.length - 1));
    const out = inside ? { ...r, text: r.text.slice(0, offset - pos) + text + r.text.slice(offset - pos) } : r;
    pos = end;
    return out;
  });
  return { ...seg, runs };
}

const isRow = (r: ReaderRow): r is SiddurRow => !('refuahLink' in r);

/**
 * Adds the action triangles to a service: each mark's anchor is found in the Hebrew of its sections
 * (in order) and a placeholder goes before the anchored word; the row lists its `actions`.
 */
export function withActionMarks(
  sections: { id: SiddurSectionId; rows: ReaderRow[] }[],
  nusach: Nusach,
  service: ServiceId,
  marks: ActionMark[] = ACTION_MARKS,
  day: ActionDay = {},
): ReaderRow[][] {
  const active = marks.filter(
    (m) => (m.nusach === 'both' || m.nusach === nusach) && (!m.services || m.services.includes(service)) &&
      (!m.when || day[m.when]),
  );
  const seen = new Map<ActionMark, number>();
  return sections.map(({ id, rows }) => {
    const here = active.filter((m) => !m.sections || m.sections.includes(id));
    if (!here.length) return rows;
    return rows.map((row) => {
      if (!isRow(row) || row.note || !row.he || row.variants) return row;
      const words = prayerWords(row.he);
      if (!words.length) return row;
      const found: { offset: number; mark: ActionMark }[] = [];
      for (const mark of here) {
        if (mark.withinHe && !findPhrase(words, mark.withinHe).length) continue;
        for (const i of findPhrase(words, mark.anchorHe)) {
          const n = (seen.get(mark) ?? 0) + 1;
          seen.set(mark, n);
          if (mark.occurrence !== undefined && n !== mark.occurrence) continue;
          found.push({ offset: words[i + (mark.at ?? 0)].start, mark });
        }
      }
      if (!found.length) return row;
      const base = row.actions?.length ?? 0;
      // Insert from the end so earlier offsets stay valid; ties keep the marks' order.
      const ordered = found.map((f, k) => ({ ...f, k: base + k }));
      let he = row.he;
      for (const f of [...ordered].sort((a, b) => b.offset - a.offset || b.k - a.k)) {
        he = insertAt(he, f.offset, actionSentinel(f.k));
      }
      const actions = [
        ...(row.actions ?? []),
        ...ordered.map(({ mark }) => ({ id: mark.id, action: mark.action, source: mark.source })),
      ];
      return { ...row, he, actions };
    });
  });
}
