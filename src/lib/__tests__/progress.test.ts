import {
  applyAction,
  BADGES,
  COMPASS_EXPLORER_USES,
  initialProgress,
  isDone,
  isShortlyBeforePrayer,
  LEVELS,
  levelFor,
  ProgressAction,
  ProgressState,
  progressToNext,
  XP_RULES,
} from '../progress';

const D1 = '2026-09-27';
const D2 = '2026-09-28';

function run(steps: [ProgressAction, string][], from: ProgressState = initialProgress) {
  let state = from;
  const results = [];
  for (const [a, d] of steps) {
    const r = applyAction(state, a, d);
    results.push(r);
    state = r.state;
  }
  return { state, results };
}

describe('XP_RULES', () => {
  it('matches the spec', () => {
    expect(XP_RULES.mitzvahRead).toBe(5);
    expect(XP_RULES.factRead).toBe(2);
    expect(XP_RULES.prayerMarked).toBe(10);
    expect(XP_RULES.learningChunk).toBe(10);
    expect(XP_RULES.kavanahLesson).toBe(20);
    expect(XP_RULES.compassUsedBeforePrayer).toBe(3);
    expect(XP_RULES.shabbatKept).toBe(50);
    expect(XP_RULES.streakMilestone).toEqual({ 7: 50, 30: 200, 100: 500, 365: 1500 });
  });
});

describe('applyAction XP accumulation', () => {
  it('sums XP across actions', () => {
    const { state, results } = run([
      [{ type: 'mitzvahRead' }, D1],
      [{ type: 'factRead', factId: 'shabbat-1' }, D1],
      [{ type: 'factRead', factId: 'kashrut-1' }, D1],
      [{ type: 'prayerMarked', service: 'shacharit' }, D1],
      [{ type: 'prayerMarked', service: 'mincha' }, D1],
      [{ type: 'learningChunk', chunkId: 'avot-1-1' }, D1],
      [{ type: 'kavanahLesson', lessonId: 'shema-1' }, D1],
      [{ type: 'compassUsedBeforePrayer' }, D1],
      [{ type: 'shabbatKept' }, D1],
    ]);
    expect(results.map((r) => r.gained)).toEqual([5, 2, 2, 10, 10, 10, 20, 3, 50]);
    expect(state.xp).toBe(112);
  });

  it('awards streak milestone bonuses only at 7/30/100/365', () => {
    const { results } = run([
      [{ type: 'streakMilestone', days: 7 }, D1],
      [{ type: 'streakMilestone', days: 8 }, D1],
      [{ type: 'streakMilestone', days: 30 }, D1],
      [{ type: 'streakMilestone', days: 100 }, D1],
      [{ type: 'streakMilestone', days: 365 }, D1],
    ]);
    expect(results.map((r) => r.gained)).toEqual([50, 0, 200, 500, 1500]);
  });

  it('does not mutate the input state', () => {
    const before = JSON.stringify(initialProgress);
    applyAction(initialProgress, { type: 'mitzvahRead' }, D1);
    expect(JSON.stringify(initialProgress)).toBe(before);
  });
});

describe('applyAction idempotency', () => {
  it('rewards the same (action, day, subject) once', () => {
    const { state, results } = run([
      [{ type: 'prayerMarked', service: 'shacharit' }, D1],
      [{ type: 'prayerMarked', service: 'shacharit' }, D1],
      [{ type: 'mitzvahRead' }, D1],
      [{ type: 'mitzvahRead' }, D1],
      [{ type: 'factRead', factId: 'f1' }, D1],
      [{ type: 'factRead', factId: 'f1' }, D1],
    ]);
    expect(results.map((r) => r.gained)).toEqual([10, 0, 5, 0, 2, 0]);
    expect(state.xp).toBe(17);
    expect(state.counts.prayersMarked).toBe(1);
  });

  it('returns the same state object on a repeat', () => {
    const a = applyAction(initialProgress, { type: 'compassUsedBeforePrayer' }, D1);
    const b = applyAction(a.state, { type: 'compassUsedBeforePrayer' }, D1);
    expect(b.state).toBe(a.state);
    expect(b.newBadges).toEqual([]);
    expect(b.levelUp).toBeUndefined();
  });

  it('rewards the same action again on a different day', () => {
    const { state } = run([
      [{ type: 'prayerMarked', service: 'maariv' }, D1],
      [{ type: 'prayerMarked', service: 'maariv' }, D2],
    ]);
    expect(state.xp).toBe(20);
  });
});

describe('levels', () => {
  it('has bilingual names, ascending thresholds, starting at Traveller and ending at Jerusalemite', () => {
    expect(LEVELS[0]).toMatchObject({ minXp: 0, name: { en: 'Traveller', he: 'עובר אורח' } });
    expect(LEVELS[1].name).toEqual({ en: 'Pilgrim', he: 'עולה רגל' });
    expect(LEVELS[LEVELS.length - 1].name).toEqual({ en: 'Jerusalemite', he: 'ירושלמי' });
    for (let i = 1; i < LEVELS.length; i++) {
      expect(LEVELS[i].minXp).toBeGreaterThan(LEVELS[i - 1].minXp);
      expect(LEVELS[i].index).toBe(i);
    }
  });

  it('levelFor respects boundaries', () => {
    const t = LEVELS[1].minXp;
    expect(levelFor(0).index).toBe(0);
    expect(levelFor(t - 1).index).toBe(0);
    expect(levelFor(t).index).toBe(1);
    expect(levelFor(1_000_000).index).toBe(LEVELS.length - 1);
  });

  it('progressToNext is 0 at a threshold, between 0 and 1 inside, 1 at the top', () => {
    const [a, b] = [LEVELS[1].minXp, LEVELS[2].minXp];
    expect(progressToNext(a)).toBe(0);
    expect(progressToNext((a + b) / 2)).toBeCloseTo(0.5);
    expect(progressToNext(b - 1)).toBeLessThan(1);
    expect(progressToNext(LEVELS[LEVELS.length - 1].minXp + 99)).toBe(1);
  });

  it('reports levelUp when crossing a threshold', () => {
    const near: ProgressState = { ...initialProgress, xp: LEVELS[1].minXp - 5 };
    const r = applyAction(near, { type: 'prayerMarked', service: 'shacharit' }, D1);
    expect(r.levelUp).toEqual(LEVELS[1]);
    const r2 = applyAction(r.state, { type: 'prayerMarked', service: 'mincha' }, D1);
    expect(r2.levelUp).toBeUndefined();
  });
});

describe('badges', () => {
  it('all have unique ids and bilingual name + description', () => {
    const ids = BADGES.map((b) => b.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const b of BADGES) {
      expect(b.name.en && b.name.he && b.description.en && b.description.he).toBeTruthy();
    }
    expect(ids).toEqual(
      expect.arrayContaining([
        'first-mitzvah',
        'streak-7',
        'streak-30',
        'first-shabbat',
        'shabbat-4',
        'first-kavanah-unit',
        'prayers-100',
        'first-siddur',
        'compass-explorer',
      ]),
    );
  });

  it('flags streak and Shabbat badges as joint', () => {
    const joint = BADGES.filter((b) => b.joint).map((b) => b.id).sort();
    expect(joint).toEqual(['first-shabbat', 'shabbat-4', 'streak-30', 'streak-7']);
  });

  it('unlocks first mitzvah once', () => {
    const { state, results } = run([
      [{ type: 'mitzvahRead' }, D1],
      [{ type: 'mitzvahRead' }, D2],
    ]);
    expect(results[0].newBadges.map((b) => b.id)).toEqual(['first-mitzvah']);
    expect(results[1].newBadges).toEqual([]);
    expect(state.badges).toEqual(['first-mitzvah']);
  });

  it('unlocks streak badges from milestones', () => {
    const { results } = run([
      [{ type: 'streakMilestone', days: 7 }, D1],
      [{ type: 'streakMilestone', days: 30 }, D2],
    ]);
    expect(results[0].newBadges.map((b) => b.id)).toEqual(['streak-7']);
    expect(results[1].newBadges.map((b) => b.id)).toEqual(['streak-30']);
  });

  it('unlocks Shabbat badges at 1 and 4', () => {
    const days = ['2026-10-03', '2026-10-10', '2026-10-17', '2026-10-24', '2026-10-31'];
    const { results } = run(days.map((d) => [{ type: 'shabbatKept' }, d] as [ProgressAction, string]));
    expect(results.map((r) => r.newBadges.map((b) => b.id))).toEqual([
      ['first-shabbat'],
      [],
      [],
      ['shabbat-4'],
      [],
    ]);
  });

  it('unlocks kavanah unit, siddur and compass explorer badges', () => {
    expect(
      applyAction(initialProgress, { type: 'kavanahUnitCompleted', unitId: 'u1' }, D1).newBadges.map((b) => b.id),
    ).toEqual(['first-kavanah-unit']);
    expect(applyAction(initialProgress, { type: 'siddurUsed' }, D1).newBadges.map((b) => b.id)).toEqual([
      'first-siddur',
    ]);
    const steps: [ProgressAction, string][] = [];
    for (let i = 0; i < COMPASS_EXPLORER_USES; i++) {
      steps.push([{ type: 'compassUsedBeforePrayer' }, `2026-10-${String(i + 1).padStart(2, '0')}`]);
    }
    const { results } = run(steps);
    expect(results.slice(0, -1).every((r) => r.newBadges.length === 0)).toBe(true);
    expect(results[results.length - 1].newBadges.map((b) => b.id)).toEqual(['compass-explorer']);
  });

  it('awards a little XP once per Omer night and a badge when all 49 are counted', () => {
    const first = applyAction(initialProgress, { type: 'omerCounted', night: 1 }, 'omer-5786');
    expect(first.gained).toBe(XP_RULES.omerCounted);
    const again = applyAction(first.state, { type: 'omerCounted', night: 1 }, 'omer-5786');
    expect(again.gained).toBe(0);
    expect(applyAction(first.state, { type: 'omerCounted', night: 2 }, 'omer-5786').gained).toBe(XP_RULES.omerCounted);
    expect(first.newBadges).toEqual([]);
    const done = applyAction(first.state, { type: 'omerCompleted', year: 5786 }, 'omer-5786');
    expect(done.newBadges.map((b) => b.id)).toEqual(['omer-49']);
    expect(done.gained).toBe(0);
  });

  it('unlocks 100 prayers on the 100th', () => {
    const near: ProgressState = {
      ...initialProgress,
      counts: { ...initialProgress.counts, prayersMarked: 99 },
    };
    const r = applyAction(near, { type: 'prayerMarked', service: 'maariv' }, D1);
    expect(r.newBadges.map((b) => b.id)).toEqual(['prayers-100']);
  });
});

describe('dayCompleted', () => {
  it('awards XP once per day', () => {
    const { state, results } = run([
      [{ type: 'dayCompleted' }, D1],
      [{ type: 'dayCompleted' }, D1],
      [{ type: 'dayCompleted' }, D2],
    ]);
    expect(results.map((r) => r.gained)).toEqual([XP_RULES.dayCompleted, 0, XP_RULES.dayCompleted]);
    expect(state.xp).toBe(2 * XP_RULES.dayCompleted);
    expect(isDone(state, { type: 'dayCompleted' }, D1)).toBe(true);
    expect(isDone(state, { type: 'dayCompleted' }, '2026-09-29')).toBe(false);
  });
});

describe('isShortlyBeforePrayer', () => {
  const now = new Date('2026-09-27T12:00:00Z');
  const at = (min: number) => ({ startsAt: new Date(now.getTime() + min * 60_000) });

  it('is true within 15 minutes before the start', () => {
    expect(isShortlyBeforePrayer(now, at(1))).toBe(true);
    expect(isShortlyBeforePrayer(now, at(15))).toBe(true);
  });

  it('is false further ahead, once started, or with no prayer', () => {
    expect(isShortlyBeforePrayer(now, at(16))).toBe(false);
    expect(isShortlyBeforePrayer(now, at(0))).toBe(false);
    expect(isShortlyBeforePrayer(now, at(-5))).toBe(false);
    expect(isShortlyBeforePrayer(now, null)).toBe(false);
  });
});
