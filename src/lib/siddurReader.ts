// Siddur reader: turns a section's stored Sefaria text into display rows for today.
// Pure TypeScript, no React.
import notesJson from '@/content/siddur/amidahNotes.json';

import type { Condition, Nusach, ResolvedSection, ServiceId, SiddurSectionId } from './siddur';
import { evalCondition, normaliseHe } from './siddur';
import type { Service, SiddurFlags } from './siddurFlags';
import { normalizeDivineName, parseSegment, stripNikud, type Segment } from './siddurText';

/** The service whose calendar flags apply to a siddur service. */
export function flagsService(id: ServiceId): Service {
  switch (id) {
    case 'mincha':
    case 'maariv':
    case 'birkatHamazon':
      return id;
    case 'kriatShemaAlHamita':
      return 'maariv';
    case 'meeinShalosh':
      return 'birkatHamazon';
    default:
      return 'shacharit';
  }
}

/**
 * The everyday weekday routine (Tachanun, Monday/Thursday), as opposed to a special day.
 * LeDavid counts as routine: it is a seven-week seasonal custom, and marking it "special" every
 * day from Elul to Hoshana Rabba would dilute the marker. Rosh Chodesh and Chol HaMoed are special.
 */
const ROUTINE_KEYS = new Set(['tachanun', 'weekdays', 'ledavid', 'any']);

/**
 * True when `c` holds today because of a special day (Rosh Chodesh, Hallel, the Ten Days of
 * Repentance, the Omer…), not just the ordinary weekday routine.
 */
export function specialToday(c: Condition | undefined, flags: SiddurFlags, weekday: number): boolean {
  if (!c || !evalCondition(c, flags, weekday)) return false;
  const keys = Object.keys(c) as (keyof Condition)[];
  if (keys.some((k) => !ROUTINE_KEYS.has(k) && c[k] !== undefined && c[k] !== false)) return true;
  return !!c.any?.some((a) => specialToday(a, flags, weekday));
}

export type SiddurRow = {
  key: string;
  /** 1-based segment number within the section. */
  index: number;
  he: Segment | null;
  en: Segment | null;
  /** A conditional insert that applies today. */
  insert: boolean;
  /** A bundled instruction (e.g. when to bow in the Amidah), not part of the source text. */
  note?: boolean;
};

export type RowOptions = { nikud: boolean; kabbalisticName: boolean };

/** Flattens Sefaria's (possibly nested) text arrays into segments. */
export function flattenText(a: unknown): string[] {
  if (Array.isArray(a)) return a.flatMap(flattenText);
  return typeof a === 'string' ? [a] : [];
}

function transformHe(seg: Segment, { nikud, kabbalisticName }: RowOptions): Segment {
  const fix = (s: string) => {
    const named = normalizeDivineName(s, kabbalisticName ? 'source' : 'standard');
    return nikud ? named : stripNikud(named);
  };
  return {
    ...seg,
    runs: seg.runs.map((r) => ({ ...r, text: fix(r.text) })),
    footnotes: seg.footnotes.map(fix),
  };
}

const hasText = (s: Segment | null) => !!s && s.runs.some((r) => r.text.trim() !== '');

/** Hebrew prayers with English instructions, each in a separate directional block. */
export function englishInstructionBlocks(row: SiddurRow): { lang: 'he' | 'en'; seg: Segment }[] {
  const { he, en } = row;
  const allInstruction = he && (he.kind === 'instruction' || he.kind === 'note' ||
    he.runs.filter((r) => r.text.trim()).every((r) => r.style === 'instruction'));
  if (row.note || allInstruction) {
    const lang = hasText(en) ? 'en' : 'he';
    const seg = row[lang];
    return seg ? [{ lang, seg: { ...seg, kind: 'instruction' } }] : [];
  }
  if (!he) return [];
  const leadingCount = (seg: Segment) => {
    const end = seg.runs.findIndex((r) => r.text.trim() && r.style !== 'instruction');
    return end < 0 ? seg.runs.length : end;
  };
  const count = leadingCount(he);
  if (!count) return [{ lang: 'he', seg: he }];
  const enCount = en ? leadingCount(en) : 0;
  const translated = !!en && enCount > 0;
  const instructionRuns = translated ? en.runs.slice(0, enCount) : he.runs.slice(0, count);
  // Metsudah opens a parenthesis in the instruction and closes it after the translation.
  const rawText = instructionRuns.map((r) => r.text).join('').trim();
  const text = translated ? rawText.replace(/^\(\s*/, '') : rawText;
  return [
    { lang: translated ? 'en' : 'he', seg: { kind: 'instruction', runs: [{ text, style: 'instruction' }], footnotes: [] } },
    { lang: 'he', seg: { ...he, runs: he.runs.slice(count) } },
  ];
}

/** Today's rows for a section: inserts that do not apply are dropped, those that do are marked. */
export function buildRows(
  text: { he: unknown; en: unknown },
  resolved: ResolvedSection,
  opts: RowOptions,
): SiddurRow[] {
  const he = flattenText(text.he);
  const en = resolved.section.hebrewOnly ? [] : flattenText(text.en);
  const rows: SiddurRow[] = [];
  for (let i = 0; i < Math.max(he.length, en.length); i++) {
    const n = i + 1;
    const heHtml = he[i] ?? '';
    if (resolved.segmentFilter && !resolved.segmentFilter(n, heHtml)) continue;
    const heSeg = heHtml ? transformHe(parseSegment(heHtml, 'he'), opts) : null;
    const enSeg = en[i] ? parseSegment(en[i], 'en') : null;
    if (!hasText(heSeg) && !hasText(enSeg)) continue;
    rows.push({
      key: `${resolved.section.id}-${n}`,
      index: n,
      he: hasText(heSeg) ? heSeg : null,
      en: hasText(enSeg) ? enSeg : null,
      insert: resolved.isInsert?.(n, heHtml) ?? false,
    });
  }
  return rows;
}

/** "X 5" or "X 5-7" → the node "X" and the 1-based range; null for a node ref. */
export function segmentRange(ref: string): { node: string; from: number; to: number } | null {
  const m = /^(.*) (\d+)(?:-(\d+))?$/.exec(ref);
  if (!m) return null;
  const from = Number(m[2]);
  return { node: m[1], from, to: m[3] ? Number(m[3]) : from };
}

export type AmidahNote = {
  id: string;
  nusach: Nusach | 'both';
  /** Shown before the first Amidah segment whose `amidahMatchText` contains this. */
  beforeHe: string;
  en: string;
  he: string;
  source: string;
};

export const AMIDAH_NOTES = notesJson as AmidahNote[];

const AMIDAH_SERVICES = new Set<ServiceId>(['shacharit', 'mincha', 'maariv']);

/** Hebrew reduced to bare letters for matching: no markup, marks, punctuation or (asides). */
export function amidahMatchText(he: string): string {
  return normaliseHe(normalizeDivineName(he, 'standard'))
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^א-ת ]/g, ' ')
    .replace(/ +/g, ' ')
    .trim();
}

const instruction = (text: string, source: string): Segment => ({
  kind: 'instruction',
  runs: [{ text, style: 'instruction' }],
  footnotes: [source],
});

/**
 * Adds the bundled bowing and stepping notes to a weekday Amidah: each note goes before the
 * first matching segment of the service's Amidah sections, once per service.
 */
export function withAmidahNotes(
  sections: { id: SiddurSectionId; rows: SiddurRow[] }[],
  nusach: Nusach,
  service: ServiceId,
  notes: AmidahNote[] = AMIDAH_NOTES,
): SiddurRow[][] {
  if (!AMIDAH_SERVICES.has(service)) return sections.map((s) => s.rows);
  const pending = notes.filter((n) => n.nusach === 'both' || n.nusach === nusach);
  return sections.map(({ id, rows }) => {
    if (!id.startsWith('amidah') || !pending.length) return rows;
    const out: SiddurRow[] = [];
    for (const row of rows) {
      const text = row.he ? amidahMatchText(row.he.runs.map((r) => r.text).join('')) : '';
      for (const n of text ? pending.filter((p) => text.includes(p.beforeHe)) : []) {
        pending.splice(pending.indexOf(n), 1);
        out.push({
          key: `${id}-note-${n.id}`,
          index: row.index,
          he: instruction(n.he, n.source),
          en: instruction(n.en, n.source),
          insert: false,
          note: true,
        });
      }
      out.push(row);
    }
    return out;
  });
}
