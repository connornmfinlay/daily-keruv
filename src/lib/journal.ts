/** Pure helpers for the private journal: prompt rotation, resurfacing, export. No React. */

import { getMitzvah } from './daily';
import { foundationsPath, pathLessons } from './kavanah';

export type JournalKind = 'mitzvah' | 'kavanah';

export type JournalEntry = {
  id: string;
  /** Civil day the entry was written, 'YYYY-MM-DD'. */
  date: string;
  kind: JournalKind;
  /** The mitzvah id or Kavanah lesson id the reflection is about. */
  refId: string;
  text: string;
};

/** i18n keys of the gentle prompts, rotated by day. */
export const JOURNAL_PROMPT_KEYS = [
  'journal.prompts.stayed',
  'journal.prompts.noticed',
  'journal.prompts.grateful',
] as const;

const MS_PER_DAY = 86_400_000;

const parseDay = (day: string): [number, number, number] => {
  const [y, m, d] = day.split('-').map(Number);
  return [y, m, d];
};

/** The prompt for a civil day: rotates through the list, one step per day. */
export function promptKeyFor(day: string): (typeof JOURNAL_PROMPT_KEYS)[number] {
  const [y, m, d] = parseDay(day);
  const n = Math.floor(Date.UTC(y, m - 1, d) / MS_PER_DAY);
  const count = JOURNAL_PROMPT_KEYS.length;
  return JOURNAL_PROMPT_KEYS[((n % count) + count) % count];
}

const pad = (n: number) => String(n).padStart(2, '0');
const daysIn = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

/** Same day one month earlier, clamped to the month's length (31 Mar -> 28/29 Feb). */
export function monthAgo(today: string): string {
  const [y, m, d] = parseDay(today);
  const py = m === 1 ? y - 1 : y;
  const pm = m === 1 ? 12 : m - 1;
  return `${py}-${pad(pm)}-${pad(Math.min(d, daysIn(py, pm)))}`;
}

/** Same day one year earlier, clamped (29 Feb -> 28 Feb). */
export function yearAgo(today: string): string {
  const [y, m, d] = parseDay(today);
  return `${y - 1}-${pad(m)}-${pad(Math.min(d, daysIn(y - 1, m)))}`;
}

export type Resurfaced = { lastMonth: JournalEntry[]; lastYear: JournalEntry[] };

/** Entries written on this day last month and on this day last year. */
export function resurfaced(entries: JournalEntry[], today: string): Resurfaced {
  const month = monthAgo(today);
  const year = yearAgo(today);
  return {
    lastMonth: entries.filter((e) => e.date === month),
    lastYear: entries.filter((e) => e.date === year),
  };
}

/** Entries grouped by day, newest day first; entries within a day keep their order. */
export function groupByDate(entries: JournalEntry[]): { date: string; entries: JournalEntry[] }[] {
  const groups = new Map<string, JournalEntry[]>();
  for (const e of entries) groups.set(e.date, [...(groups.get(e.date) ?? []), e]);
  return [...groups.keys()]
    .sort((a, b) => (a < b ? 1 : a > b ? -1 : 0))
    .map((date) => ({ date, entries: groups.get(date) ?? [] }));
}

/** A readable day such as "27 September 2026" in the UI language. */
export function formatJournalDay(day: string, lang: 'en' | 'he'): string {
  const [y, m, d] = parseDay(day);
  return new Intl.DateTimeFormat(lang === 'he' ? 'he-IL' : 'en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(Date.UTC(y, m - 1, d)));
}

/**
 * Title of what an entry is about, in the given language, resolved at display time.
 * Null when the mitzvah or lesson no longer exists (callers fall back to the generic label).
 */
export function entryTitle(entry: Pick<JournalEntry, 'kind' | 'refId'>, lang: 'en' | 'he'): string | null {
  if (entry.kind === 'mitzvah') {
    const m = getMitzvah(entry.refId);
    return m ? (lang === 'he' ? m.titleHe : m.titleEn) : null;
  }
  const l = pathLessons(foundationsPath).find((x) => x.id === entry.refId);
  return l ? (lang === 'he' ? l.titleHe : l.titleEn) : null;
}

/** Plain-text export, oldest first, for the share sheet. */
export function exportText(
  entries: JournalEntry[],
  opts: { title: string; kindLabel: (kind: JournalKind) => string; lang: 'en' | 'he' },
): string {
  const sorted = [...entries].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const body = sorted.map((e) => {
    const title = entryTitle(e, opts.lang);
    const label = title ? `${opts.kindLabel(e.kind)}: ${title}` : opts.kindLabel(e.kind);
    return `${formatJournalDay(e.date, opts.lang)} · ${label}\n${e.text}`;
  });
  return [opts.title, ...body].join('\n\n');
}
