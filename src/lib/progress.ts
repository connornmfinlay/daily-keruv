/**
 * XP, levels and badges engine (pure). Rewarding, never shaming: XP only ever goes up.
 * Days are local civil dates as 'YYYY-MM-DD', supplied by the caller.
 */

export type Service = 'shacharit' | 'mincha' | 'maariv';

export type ProgressAction =
  | { type: 'mitzvahRead'; mitzvahId?: string }
  | { type: 'dayCompleted' }
  | { type: 'factRead'; factId: string }
  | { type: 'prayerMarked'; service: Service }
  | { type: 'learningChunk'; chunkId: string }
  | { type: 'kavanahLesson'; lessonId: string }
  | { type: 'kavanahUnitCompleted'; unitId: string }
  | { type: 'compassUsedBeforePrayer' }
  | { type: 'siddurUsed' }
  | { type: 'streakMilestone'; days: number }
  | { type: 'shabbatKept' }
  | { type: 'omerCounted'; night: number }
  | { type: 'omerCompleted'; year: number };

export type ActionType = ProgressAction['type'];

export const STREAK_MILESTONE_BONUS: Readonly<Record<number, number>> = {
  7: 50,
  30: 200,
  100: 500,
  365: 1500,
};

export const XP_RULES = {
  mitzvahRead: 5,
  dayCompleted: 10,
  factRead: 2,
  prayerMarked: 10,
  learningChunk: 10,
  kavanahLesson: 20,
  kavanahUnitCompleted: 0,
  compassUsedBeforePrayer: 3,
  siddurUsed: 0,
  streakMilestone: STREAK_MILESTONE_BONUS,
  shabbatKept: 50,
  omerCounted: 3,
  omerCompleted: 0,
} as const;

export type Bilingual = { en: string; he: string };

export type Level = { index: number; minXp: number; name: Bilingual };

/** Journey to Jerusalem. Thresholds ascending; the first must be 0. */
export const LEVELS: readonly Level[] = [
  { index: 0, minXp: 0, name: { en: 'Traveller', he: 'עובר אורח' } },
  { index: 1, minXp: 150, name: { en: 'Pilgrim', he: 'עולה רגל' } },
  { index: 2, minXp: 400, name: { en: 'Hill Climber', he: 'מטפס ההרים' } },
  { index: 3, minXp: 800, name: { en: 'At the Gates', he: 'עומד בשערים' } },
  { index: 4, minXp: 1500, name: { en: 'Dweller in Zion', he: 'יושב ציון' } },
  { index: 5, minXp: 2500, name: { en: 'Guardian of the Walls', he: 'שומר החומות' } },
  { index: 6, minXp: 4000, name: { en: 'Jerusalemite', he: 'ירושלמי' } },
];

export function levelFor(xp: number): Level {
  let level = LEVELS[0];
  for (const l of LEVELS) if (xp >= l.minXp) level = l;
  return level;
}

/** Fraction of the way from the current level to the next, 0..1. 1 at the top level. */
export function progressToNext(xp: number): number {
  const cur = levelFor(xp);
  const next = LEVELS[cur.index + 1];
  if (!next) return 1;
  const p = (xp - cur.minXp) / (next.minXp - cur.minXp);
  return Math.min(1, Math.max(0, p));
}

export type ProgressCounts = {
  mitzvotRead: number;
  prayersMarked: number;
  shabbatotKept: number;
  kavanahUnitsCompleted: number;
  siddurUses: number;
  compassUses: number;
  bestStreak: number;
  /** Omer seasons in which all 49 nights were counted. */
  omerCompleted: number;
};

export type ProgressState = {
  xp: number;
  counts: ProgressCounts;
  /** Badge ids already earned, in unlock order. */
  badges: string[];
  /** Keys `day|type|subject` already rewarded, for idempotency. */
  done: Record<string, true>;
};

export const initialProgress: ProgressState = {
  xp: 0,
  counts: {
    mitzvotRead: 0,
    prayersMarked: 0,
    shabbatotKept: 0,
    kavanahUnitsCompleted: 0,
    siddurUses: 0,
    compassUses: 0,
    bestStreak: 0,
    omerCompleted: 0,
  },
  badges: [],
  done: {},
};

export type Badge = {
  id: string;
  name: Bilingual;
  description: Bilingual;
  /** Earned together by the couple (shared streak / Shabbat). */
  joint: boolean;
  earned: (c: ProgressCounts) => boolean;
};

export const COMPASS_EXPLORER_USES = 10;

export const BADGES: readonly Badge[] = [
  {
    id: 'first-mitzvah',
    name: { en: 'First Mitzvah', he: 'מצווה ראשונה' },
    description: { en: 'Read your first daily mitzvah.', he: 'קראת את המצווה היומית הראשונה שלך.' },
    joint: false,
    earned: (c) => c.mitzvotRead >= 1,
  },
  {
    id: 'streak-7',
    name: { en: 'One Week Together', he: 'שבוע ביחד' },
    description: { en: 'Reached a 7-day joint streak.', he: 'הגעתם לרצף משותף של 7 ימים.' },
    joint: true,
    earned: (c) => c.bestStreak >= 7,
  },
  {
    id: 'streak-30',
    name: { en: 'A Month of Days', he: 'חודש ימים' },
    description: { en: 'Reached a 30-day joint streak.', he: 'הגעתם לרצף משותף של 30 ימים.' },
    joint: true,
    earned: (c) => c.bestStreak >= 30,
  },
  {
    id: 'first-shabbat',
    name: { en: 'First Shabbat', he: 'שבת ראשונה' },
    description: { en: 'Kept your first Shabbat together.', he: 'שמרתם את השבת הראשונה ביחד.' },
    joint: true,
    earned: (c) => c.shabbatotKept >= 1,
  },
  {
    id: 'shabbat-4',
    name: { en: 'Four Shabbatot', he: 'ארבע שבתות' },
    description: { en: 'Kept four Shabbatot together.', he: 'שמרתם ארבע שבתות ביחד.' },
    joint: true,
    earned: (c) => c.shabbatotKept >= 4,
  },
  {
    id: 'first-kavanah-unit',
    name: { en: 'Heart in Prayer', he: 'לב בתפילה' },
    description: { en: 'Completed your first kavanah unit.', he: 'השלמת את יחידת הכוונה הראשונה שלך.' },
    joint: false,
    earned: (c) => c.kavanahUnitsCompleted >= 1,
  },
  {
    id: 'prayers-100',
    name: { en: 'A Hundred Prayers', he: 'מאה תפילות' },
    description: { en: 'Marked 100 prayers.', he: 'סימנת 100 תפילות.' },
    joint: false,
    earned: (c) => c.prayersMarked >= 100,
  },
  {
    id: 'first-siddur',
    name: { en: 'Opened the Siddur', he: 'פתחת את הסידור' },
    description: { en: 'Prayed from the siddur for the first time.', he: 'התפללת מהסידור בפעם הראשונה.' },
    joint: false,
    earned: (c) => c.siddurUses >= 1,
  },
  {
    id: 'compass-explorer',
    name: { en: 'Compass Explorer', he: 'חוקר המצפן' },
    description: {
      en: `Faced Jerusalem with the compass before prayer ${COMPASS_EXPLORER_USES} times.`,
      he: `פנית לירושלים בעזרת המצפן לפני התפילה ${COMPASS_EXPLORER_USES} פעמים.`,
    },
    joint: false,
    earned: (c) => c.compassUses >= COMPASS_EXPLORER_USES,
  },
  {
    id: 'omer-49',
    name: { en: 'Forty-Nine Nights', he: 'תשעה וארבעים לילות' },
    description: {
      en: 'Counted all 49 nights of the Omer.',
      he: 'ספרתם את כל 49 לילות העומר.',
    },
    joint: false,
    earned: (c) => (c.omerCompleted ?? 0) >= 1,
  },
];

export type ApplyResult = {
  state: ProgressState;
  gained: number;
  newBadges: Badge[];
  levelUp?: Level;
};

function subjectOf(a: ProgressAction): string {
  switch (a.type) {
    case 'mitzvahRead':
      return a.mitzvahId ?? '';
    case 'factRead':
      return a.factId;
    case 'prayerMarked':
      return a.service;
    case 'learningChunk':
      return a.chunkId;
    case 'kavanahLesson':
      return a.lessonId;
    case 'kavanahUnitCompleted':
      return a.unitId;
    case 'streakMilestone':
      return String(a.days);
    case 'omerCounted':
      return String(a.night);
    case 'omerCompleted':
      return String(a.year);
    default:
      return '';
  }
}

function xpFor(a: ProgressAction): number {
  if (a.type === 'streakMilestone') return STREAK_MILESTONE_BONUS[a.days] ?? 0;
  return XP_RULES[a.type];
}

function bumpCounts(c: ProgressCounts, a: ProgressAction): ProgressCounts {
  switch (a.type) {
    case 'mitzvahRead':
      return { ...c, mitzvotRead: c.mitzvotRead + 1 };
    case 'prayerMarked':
      return { ...c, prayersMarked: c.prayersMarked + 1 };
    case 'shabbatKept':
      return { ...c, shabbatotKept: c.shabbatotKept + 1 };
    case 'kavanahUnitCompleted':
      return { ...c, kavanahUnitsCompleted: c.kavanahUnitsCompleted + 1 };
    case 'siddurUsed':
      return { ...c, siddurUses: c.siddurUses + 1 };
    case 'compassUsedBeforePrayer':
      return { ...c, compassUses: c.compassUses + 1 };
    case 'streakMilestone':
      return { ...c, bestStreak: Math.max(c.bestStreak, a.days) };
    case 'omerCompleted':
      return { ...c, omerCompleted: (c.omerCompleted ?? 0) + 1 };
    default:
      return c;
  }
}

/** The idempotency key of an action on a day (see `ProgressState.done`). */
export function actionKey(action: ProgressAction, dayKey: string): string {
  return `${dayKey}|${action.type}|${subjectOf(action)}`;
}

/** Whether `action` was already rewarded on `dayKey`. */
export function isDone(state: ProgressState, action: ProgressAction, dayKey: string): boolean {
  return !!state.done[actionKey(action, dayKey)];
}

/** Minutes before a prayer's start in which using the compass earns XP. */
export const COMPASS_BEFORE_PRAYER_MIN = 15;

/**
 * Whether `now` is within `COMPASS_BEFORE_PRAYER_MIN` minutes before the start of `next`
 * (the upcoming prayer, e.g. from `getNextPrayer`). A prayer already under way does not count.
 */
export function isShortlyBeforePrayer(now: Date, next: { startsAt: Date } | null): boolean {
  if (!next) return false;
  const ms = next.startsAt.getTime() - now.getTime();
  return ms > 0 && ms <= COMPASS_BEFORE_PRAYER_MIN * 60_000;
}

/** Apply one action. Idempotent per (action type, day, subject): repeats gain nothing. */
export function applyAction(state: ProgressState, action: ProgressAction, dayKey: string): ApplyResult {
  const key = actionKey(action, dayKey);
  if (state.done[key]) return { state, gained: 0, newBadges: [] };

  const gained = xpFor(action);
  const counts = bumpCounts(state.counts, action);
  const xp = state.xp + gained;
  const newBadges = BADGES.filter((b) => !state.badges.includes(b.id) && b.earned(counts));

  const before = levelFor(state.xp);
  const after = levelFor(xp);

  const next: ProgressState = {
    xp,
    counts,
    badges: [...state.badges, ...newBadges.map((b) => b.id)],
    done: { ...state.done, [key]: true },
  };
  const result: ApplyResult = { state: next, gained, newBadges };
  if (after.index > before.index) result.levelUp = after;
  return result;
}
