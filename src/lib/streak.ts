/**
 * Joint streak engine (pure). Two partners share one streak.
 * Days are local civil dates as 'YYYY-MM-DD'. Rest days (Shabbat / Yom Tov) are supplied by the caller.
 */

export type Partner = 'me' | 'partner';

export type StreakState = {
  current: number;
  best: number;
  /** Last day already accounted for (completed, or covered by grace), 'YYYY-MM-DD' local. */
  lastCountedDay: string | null;
  /** Week id (see isoWeekIdSundayStart) of the last grace use. */
  graceUsedWeek: string | null;
  shabbatotKept: number;
  brokenOnRestWindowIds: string[];
  countedRestWindowIds: string[];
};

export type StreakEvent =
  | { type: 'dayCompleted'; day: string; by: Partner }
  | { type: 'appOpenedDuringRest'; windowId: string; by: Partner }
  | { type: 'restWindowEnded'; windowId: string }
  | { type: 'dayRolled'; today: string };

export type StreakContext = { restDays: Set<string> };

export const initialStreak: StreakState = {
  current: 0,
  best: 0,
  lastCountedDay: null,
  graceUsedWeek: null,
  shabbatotKept: 0,
  brokenOnRestWindowIds: [],
  countedRestWindowIds: [],
};

const DAY_MS = 86_400_000;

function toUtcMs(day: string): number {
  const [y, m, d] = day.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function fromUtcMs(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function addDays(day: string, n: number): string {
  return fromUtcMs(toUtcMs(day) + n * DAY_MS);
}

/** Week id for a week starting on Sunday: the 'YYYY-MM-DD' of that week's Sunday. */
export function isoWeekIdSundayStart(day: string): string {
  const ms = toUtcMs(day);
  return fromUtcMs(ms - new Date(ms).getUTCDay() * DAY_MS);
}

/** Non-rest days strictly between `from` and `to`. Stops after 2, which is enough to decide. */
function missedDays(from: string, to: string, restDays: Set<string>): string[] {
  const missed: string[] = [];
  for (let d = addDays(from, 1); d < to && missed.length < 2; d = addDays(d, 1)) {
    if (!restDays.has(d)) missed.push(d);
  }
  return missed;
}

/** Apply missed days between lastCountedDay and `until` (exclusive): grace or reset. */
function settleGap(state: StreakState, until: string, ctx: StreakContext): StreakState {
  if (state.lastCountedDay === null || state.current === 0) return state;
  const missed = missedDays(state.lastCountedDay, until, ctx.restDays);
  if (missed.length === 0) return state;
  if (missed.length === 1) {
    const week = isoWeekIdSundayStart(missed[0]);
    if (state.graceUsedWeek !== week) {
      // Grace covers the day: it is accounted for, but does not increment the streak.
      return { ...state, graceUsedWeek: week, lastCountedDay: missed[0] };
    }
  }
  return { ...state, current: 0 };
}

export function reduce(state: StreakState, event: StreakEvent, ctx: StreakContext): StreakState {
  switch (event.type) {
    case 'dayCompleted': {
      if (state.lastCountedDay !== null && event.day <= state.lastCountedDay) return state;
      const settled = settleGap(state, event.day, ctx);
      const current = settled.current + 1;
      return {
        ...settled,
        current,
        best: Math.max(settled.best, current),
        lastCountedDay: event.day,
      };
    }
    case 'dayRolled':
      return settleGap(state, event.today, ctx);
    case 'appOpenedDuringRest': {
      const id = event.windowId;
      const wasCounted = state.countedRestWindowIds.includes(id);
      return {
        ...state,
        current: 0,
        brokenOnRestWindowIds: state.brokenOnRestWindowIds.includes(id)
          ? state.brokenOnRestWindowIds
          : [...state.brokenOnRestWindowIds, id],
        // A partner's open may sync after havdalah, once the window was already counted.
        countedRestWindowIds: wasCounted
          ? state.countedRestWindowIds.filter((w) => w !== id)
          : state.countedRestWindowIds,
        shabbatotKept: wasCounted ? state.shabbatotKept - 1 : state.shabbatotKept,
      };
    }
    case 'restWindowEnded': {
      const id = event.windowId;
      if (state.brokenOnRestWindowIds.includes(id) || state.countedRestWindowIds.includes(id)) {
        return state;
      }
      return {
        ...state,
        shabbatotKept: state.shabbatotKept + 1,
        countedRestWindowIds: [...state.countedRestWindowIds, id],
      };
    }
  }
}
