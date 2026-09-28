/**
 * Joint streak sync (pure). Each device appends its own events to a shared per-couple log;
 * every device merges both logs deterministically and replays them through `reduce`.
 * `restWindowEnded` / `dayRolled` are derived locally from the calendar, never synced.
 */
import type { Loc } from './calendar';
import { daysOf } from './lifecycle';
import { getRestWindows, type RestOpts } from './shabbat';
import { initialStreak, reduce, type StreakEvent, type StreakState } from './streak';
import { civilDay } from './time';

export type SyncKind = 'dayCompleted' | 'appOpenedDuringRest';

/** One row of the shared `streak_events` log. */
export type SyncEvent = {
  /** Unique per event, generated on the authoring device; the dedupe key. */
  clientId: string;
  /** Supabase user id of the author. */
  author: string;
  kind: SyncKind;
  /** 'YYYY-MM-DD' for dayCompleted, else null. */
  day: string | null;
  /** Rest window id (starts with the erev date) for appOpenedDuringRest, else null. */
  windowId: string | null;
  /** ISO timestamp. */
  createdAt: string;
};

export type SyncCalendar = {
  /** Civil dates of Shabbat / Yom Tov days over the replayed span. */
  restDays: Set<string>;
  /** Rest windows that have already ended (havdalah passed) over the replayed span. */
  endedRestWindowIds: string[];
  /** Today's civil date, 'YYYY-MM-DD'. */
  today: string;
};

// Within one day: completions, then rest-window opens, then window ends.
const RANK = { dayRolled: -1, dayCompleted: 0, appOpenedDuringRest: 1, restWindowEnded: 2 } as const;

/** The civil day an event is ordered by: its day, or the erev date that starts a window id. */
function dayKey(e: Pick<SyncEvent, 'day' | 'windowId'>): string {
  return e.day ?? (e.windowId ?? '').slice(0, 10);
}

function cmp(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function compareEvents(a: SyncEvent, b: SyncEvent): number {
  return (
    cmp(dayKey(a), dayKey(b)) ||
    RANK[a.kind] - RANK[b.kind] ||
    cmp(a.windowId ?? '', b.windowId ?? '') ||
    cmp(a.createdAt, b.createdAt) ||
    cmp(a.clientId, b.clientId)
  );
}

/**
 * Union of both logs, deduped by clientId (the remote copy wins, as the server's
 * created_at is authoritative), in a stable order independent of input order.
 */
export function mergeLogs(local: SyncEvent[], remote: SyncEvent[]): SyncEvent[] {
  const merged = earliestById(local);
  for (const [id, e] of earliestById(remote)) merged.set(id, e);
  return [...merged.values()].sort(compareEvents);
}

/** One event per clientId; among duplicates within one log keep the first in sort order. */
function earliestById(list: SyncEvent[]): Map<string, SyncEvent> {
  const byId = new Map<string, SyncEvent>();
  for (const e of list) {
    const prev = byId.get(e.clientId);
    if (!prev || compareEvents(e, prev) < 0) byId.set(e.clientId, e);
  }
  return byId;
}

type Timed = { key: string; rank: number; tie: string; event: StreakEvent };

/**
 * Replays the merged log into a joint StreakState. Derived events are inserted:
 * `dayRolled` before each new day and for `today` at the end, and `restWindowEnded`
 * after any open of that window.
 */
export function rebuildStreak(events: SyncEvent[], myId: string, cal: SyncCalendar): StreakState {
  const timed: Timed[] = [];
  const days = new Set<string>();
  for (const e of mergeLogs([], events)) {
    const by = e.author === myId ? 'me' : 'partner';
    const key = dayKey(e);
    if (e.kind === 'dayCompleted' && e.day) {
      timed.push({ key, rank: RANK.dayCompleted, tie: '', event: { type: 'dayCompleted', day: e.day, by } });
    } else if (e.kind === 'appOpenedDuringRest' && e.windowId) {
      timed.push({
        key,
        rank: RANK.appOpenedDuringRest,
        tie: e.windowId,
        event: { type: 'appOpenedDuringRest', windowId: e.windowId, by },
      });
    } else {
      continue;
    }
    days.add(key);
  }
  for (const id of new Set(cal.endedRestWindowIds)) {
    const key = id.slice(0, 10);
    timed.push({ key, rank: RANK.restWindowEnded, tie: id, event: { type: 'restWindowEnded', windowId: id } });
  }
  for (const d of days) {
    timed.push({ key: d, rank: RANK.dayRolled, tie: '', event: { type: 'dayRolled', today: d } });
  }
  // Stable sort: equal entries keep mergeLogs order.
  timed.sort((a, b) => cmp(a.key, b.key) || a.rank - b.rank || cmp(a.tie, b.tie));

  const ctx = { restDays: cal.restDays };
  let state = initialStreak;
  for (const t of timed) state = reduce(state, t.event, ctx);
  return reduce(state, { type: 'dayRolled', today: cal.today }, ctx);
}

/** The earliest civil day any event refers to, or null for an empty log. */
export function earliestDay(events: SyncEvent[]): string | null {
  let min: string | null = null;
  for (const e of events) {
    const k = dayKey(e);
    if (k && (min === null || k < min)) min = k;
  }
  return min;
}

/** Calendar context for replaying a log that starts on `fromDay`, computed locally. */
export function syncCalendar(fromDay: string, now: Date, loc: Loc, opts: RestOpts): SyncCalendar {
  const windows = getRestWindows(new Date(`${fromDay}T12:00:00Z`), now, loc, opts);
  return {
    restDays: new Set(windows.flatMap((w) => daysOf(w, loc.timeZone))),
    endedRestWindowIds: windows
      .filter((w) => w.end <= now && w.id.slice(0, 10) >= fromDay)
      .map((w) => w.id),
    today: civilDay(now, loc.timeZone),
  };
}
