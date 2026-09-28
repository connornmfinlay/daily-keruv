/**
 * Friday weekly recap (pure): what the user did this week, read from the progress log
 * (`ProgressState.done`, keys `day|type|subject`) and the streak numbers. The week runs
 * Sunday to Friday. Only what happened is counted: quiet days and empty categories are never
 * called out, and the wording is always encouraging. Journal text is deliberately not an input.
 */
import { STREAK_MILESTONE_BONUS, XP_RULES } from './progress';
import { isoWeekIdSundayStart } from './streak';

export type RecapCounts = {
  /** Daily mitzvot read. */
  mitzvot: number;
  /** Bite-sized reading chunks finished. */
  chunks: number;
  /** Kavanah lessons completed. */
  lessons: number;
  /** Prayers marked. */
  prayers: number;
};

export type RecapMessage = 'fresh' | 'gentle' | 'steady' | 'strong';

export type WeeklyRecap = {
  /** The week's Sunday and Friday, 'YYYY-MM-DD'. */
  weekStart: string;
  weekEnd: string;
  counts: RecapCounts;
  xp: number;
  /** Days this week with any activity. */
  activeDays: number;
  streak: number;
  bestStreak: number;
  /** The grace day was used this week (shown neutrally, as a fact). */
  graceUsed: boolean;
  /** i18n key suffix of the encouraging line: `recap.message.<message>`. */
  message: RecapMessage;
};

export type RecapInput = {
  /** The civil day the recap is for (normally a Friday), 'YYYY-MM-DD'. */
  today: string;
  /** `ProgressState.done`. */
  done: Record<string, true>;
  streak: { current: number; best: number; graceUsedWeek: string | null };
};

const DAY_MS = 86_400_000;
const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + n * DAY_MS).toISOString().slice(0, 10);
}

/** Sunday..Friday of the week containing `day` (a Saturday belongs to the week that just ended). */
export function recapWeek(day: string): { start: string; end: string } {
  const start = isoWeekIdSundayStart(day);
  return { start, end: addDays(start, 5) };
}

function xpOf(type: string, subject: string): number {
  if (type === 'streakMilestone') return STREAK_MILESTONE_BONUS[Number(subject)] ?? 0;
  const rule = (XP_RULES as Record<string, number | Record<number, number>>)[type];
  return typeof rule === 'number' ? rule : 0;
}

function messageFor(activeDays: number): RecapMessage {
  if (activeDays === 0) return 'fresh';
  if (activeDays <= 2) return 'gentle';
  if (activeDays <= 4) return 'steady';
  return 'strong';
}

/** Build the recap for the week containing `input.today`, counting only days up to today. */
export function buildWeeklyRecap({ today, done, streak }: RecapInput): WeeklyRecap {
  const { start, end } = recapWeek(today);
  const counts: RecapCounts = { mitzvot: 0, chunks: 0, lessons: 0, prayers: 0 };
  const days = new Set<string>();
  let xp = 0;
  for (const key of Object.keys(done)) {
    const [day, type, ...rest] = key.split('|');
    // Rest-window ids (Shabbat kept) are not dates, so they are skipped here.
    if (!DAY_RE.test(day) || day < start || day > end || day > today) continue;
    switch (type) {
      case 'mitzvahRead':
        counts.mitzvot++;
        break;
      case 'learningChunk':
        counts.chunks++;
        break;
      case 'kavanahLesson':
        counts.lessons++;
        break;
      case 'prayerMarked':
        counts.prayers++;
        break;
    }
    days.add(day);
    xp += xpOf(type, rest.join('|'));
  }
  return {
    weekStart: start,
    weekEnd: end,
    counts,
    xp,
    activeDays: days.size,
    streak: streak.current,
    bestStreak: streak.best,
    graceUsed: streak.graceUsedWeek === start,
    message: messageFor(days.size),
  };
}

/** True on Friday (the day the recap is offered), for a civil day 'YYYY-MM-DD'. */
export function isRecapDay(day: string): boolean {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 5;
}
