// Siddur reader: turns a section's stored Sefaria text into display rows for today.
// Pure TypeScript, no React.
import type { Condition, ResolvedSection, ServiceId } from './siddur';
import { evalCondition } from './siddur';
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

/** The everyday weekday routine (Tachanun, Monday/Thursday), as opposed to a special day. */
const ROUTINE_KEYS = new Set(['tachanun', 'weekdays', 'any']);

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
