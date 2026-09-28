// Home-screen widget snapshot: a small, privacy-minimal timeline the app writes to shared
// storage on each open / background refresh. Pure TypeScript: no React imports, no network.
//
// The snapshot is a list of consecutive entries, so a widget can keep showing the right thing
// without waking the app's JS. During a Shabbat / Yom Tov window the entry is a rest message
// with no times. Only the prayer key, an instant, the streak number and the UI language are
// stored: no name, coordinates, time zone or place name (the widget formats times on-device).
import { getNextPrayer, Lang, Loc, Prayer } from './calendar';
import { getRestWindows, RestKind, RestOpts } from './shabbat';

export type WidgetEntry =
  | {
      kind: 'prayer';
      /** Epoch ms from which this entry is shown. */
      from: number;
      /** Epoch ms after which the next entry (or a refresh) takes over. */
      until: number;
      prayer: Prayer;
      /** Epoch ms at which the prayer's window opens (may already have passed). */
      startsAt: number;
    }
  | { kind: 'rest'; from: number; until: number; rest: RestKind };

export type WidgetSnapshot = {
  version: 1;
  generatedAt: number;
  lang: Lang;
  streak: number;
  /** Consecutive from `generatedAt`; after the last `until` the widget shows a neutral fallback. */
  entries: WidgetEntry[];
};

const HOUR_MS = 60 * 60 * 1000;
export const SNAPSHOT_HORIZON_MS = 36 * HOUR_MS;
const MAX_ENTRIES = 12;

export function buildWidgetSnapshot(
  now: Date,
  loc: Loc,
  restOpts: RestOpts,
  streak: number,
  lang: Lang,
  horizonMs: number = SNAPSHOT_HORIZON_MS,
): WidgetSnapshot {
  const nowMs = now.getTime();
  const horizon = nowMs + horizonMs;
  const windows = getRestWindows(now, new Date(horizon), loc, restOpts);
  const entries: WidgetEntry[] = [];
  let t = nowMs;

  while (t < horizon && entries.length < MAX_ENTRIES) {
    const at = new Date(t);
    const inRest = windows.find((w) => w.start.getTime() <= t && t < w.end.getTime());
    if (inRest) {
      const until = inRest.end.getTime();
      entries.push({ kind: 'rest', from: t, until, rest: inRest.kind });
      t = until;
      continue;
    }
    const next = getNextPrayer(at, loc);
    if (!next) break; // no sunrise/sunset (polar): show the neutral fallback
    const nextRest = windows.find((w) => w.start.getTime() > t);
    let until = (next.endsAt ?? next.startsAt).getTime();
    if (nextRest) until = Math.min(until, nextRest.start.getTime());
    if (until <= t) break; // defensive: never loop without progress
    entries.push({
      kind: 'prayer',
      from: t,
      until,
      prayer: next.prayer,
      startsAt: next.startsAt.getTime(),
    });
    t = until;
  }

  return {
    version: 1,
    generatedAt: nowMs,
    lang,
    streak: Math.max(0, Math.floor(streak)),
    entries,
  };
}

/** The entry to draw at `nowMs`, or null when the snapshot has run out (draw a neutral fallback). */
export function entryAt(snapshot: WidgetSnapshot, nowMs: number): WidgetEntry | null {
  return snapshot.entries.find((e) => e.from <= nowMs && nowMs < e.until) ?? null;
}

/** When the widget should next redraw: the end of the current entry, else null. */
export function nextRefreshAt(snapshot: WidgetSnapshot, nowMs: number): number | null {
  return entryAt(snapshot, nowMs)?.until ?? null;
}
