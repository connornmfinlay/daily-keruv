import type { CalendarEvent, CalendarEventType } from '../../lib/jewishCalendar';
import type { Theme } from '../../theme/tokens';

/**
 * How an event shows in a day cell: a shape as well as a colour, so the kinds can be told
 * apart without colour (a major fast is a solid triangle, a minor fast an outline one).
 */
export type MarkKey = CalendarEventType | 'fastMajor' | 'fastMinor';

export const MARK_GLYPHS: Record<MarkKey, string> = {
  shabbat: '●',
  yomtov: '◆',
  cholhamoed: '◇',
  fastMajor: '▲',
  fastMinor: '△',
  fast: '△',
  chanukah: '✦',
  purim: '★',
  roshchodesh: '◐',
  minor: '■',
  personal: '♥',
  omer: '·',
};

/** The marks listed in the legend, in order. The daily Omer count is not marked in cells. */
export const LEGEND_MARKS: MarkKey[] = [
  'shabbat',
  'yomtov',
  'cholhamoed',
  'fastMajor',
  'fastMinor',
  'chanukah',
  'purim',
  'roshchodesh',
  'minor',
  'personal',
];

export function markKey(event: CalendarEvent): MarkKey {
  if (event.type === 'fast') return event.fast?.kind === 'major' ? 'fastMajor' : 'fastMinor';
  return event.type;
}

export function markColor(theme: Theme, key: MarkKey): string {
  const c = theme.colors;
  switch (key) {
    case 'shabbat':
    case 'minor':
      return c.primary;
    case 'yomtov':
    case 'cholhamoed':
    case 'chanukah':
      return c.accent;
    case 'fastMajor':
    case 'fastMinor':
    case 'fast':
      return c.danger;
    case 'purim':
    case 'personal':
      return c.success;
    default:
      return c.textMuted;
  }
}

/** The distinct marks for a day's events (the daily Omer count is left out). */
export function dayMarks(events: CalendarEvent[]): MarkKey[] {
  const seen: MarkKey[] = [];
  for (const e of events) {
    if (e.type === 'omer') continue;
    const k = markKey(e);
    if (!seen.includes(k)) seen.push(k);
  }
  return seen;
}
