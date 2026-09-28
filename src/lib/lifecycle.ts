// Turns an app open (or return to foreground) into streak events. Pure, no React.
import type { Loc } from './calendar';
import { getRestWindows, type RestOpts, type RestWindow } from './shabbat';
import type { StreakEvent, StreakState } from './streak';
import { civilDay, hourIn } from './time';

export type AppOpenResult = {
  /** In order: restWindowEnded..., dayRolled, then appOpenedDuringRest if in a window. */
  events: StreakEvent[];
  /** Civil dates ('YYYY-MM-DD') of Shabbat / Yom Tov days, for the reducer context. */
  restDays: Set<string>;
  /** The rest window in effect at `now`, or null. */
  restWindow: RestWindow | null;
};

const DAY_MS = 86_400_000;
// Rest days are only needed to settle the gap since lastCountedDay; any older gap has
// enough missed weekdays to reset the streak anyway, so the lookback can be bounded.
const MAX_LOOKBACK_DAYS = 31;

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

/** The civil days a window covers, excluding erev (the day candles are lit). */
export function daysOf(w: RestWindow, timeZone: string): string[] {
  const erev = civilDay(w.start, timeZone);
  let last = civilDay(w.end, timeZone);
  // Havdalah after midnight (far north in summer) still belongs to the previous day.
  if (hourIn(w.end, timeZone) < 12 && last > erev) last = addDays(last, -1);
  const days: string[] = [];
  for (let d = addDays(erev, 1); d <= last; d = addDays(d, 1)) days.push(d);
  return days;
}

export function eventsForAppOpen(
  now: Date,
  lastSeen: Date | null,
  loc: Loc,
  opts: RestOpts,
  state: StreakState,
): AppOpenResult {
  let from = lastSeen && lastSeen < now ? lastSeen : now;
  if (state.lastCountedDay !== null) {
    const counted = new Date(`${state.lastCountedDay}T12:00:00Z`);
    const floor = new Date(now.getTime() - MAX_LOOKBACK_DAYS * DAY_MS);
    const start = counted < floor ? floor : counted;
    if (start < from) from = start;
  }

  const windows = getRestWindows(from, now, loc, opts);
  const restDays = new Set(windows.flatMap((w) => daysOf(w, loc.timeZone)));
  const restWindow = windows.find((w) => w.start <= now && now < w.end) ?? null;

  const events: StreakEvent[] = [];
  if (lastSeen) {
    for (const w of windows) {
      if (w.end > lastSeen && w.end <= now) {
        events.push({ type: 'restWindowEnded', windowId: w.id });
      }
    }
  }
  events.push({ type: 'dayRolled', today: civilDay(now, loc.timeZone) });
  if (restWindow) {
    events.push({ type: 'appOpenedDuringRest', windowId: restWindow.id, by: 'me' });
  }
  return { events, restDays, restWindow };
}
