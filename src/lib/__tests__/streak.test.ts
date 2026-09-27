import {
  initialStreak,
  isoWeekIdSundayStart,
  reduce,
  type StreakEvent,
  type StreakState,
} from '../streak';

// Reference week: Sun 2026-09-27 .. Sat 2026-10-03; next week starts Sun 2026-10-04.
const noRest = { restDays: new Set<string>() };
const shabbat = { restDays: new Set(['2026-10-03']) };

function run(
  events: StreakEvent[],
  ctx = noRest,
  from: StreakState = initialStreak,
): StreakState {
  return events.reduce((s, e) => reduce(s, e, ctx), from);
}

const done = (day: string, by: 'me' | 'partner' = 'me'): StreakEvent => ({
  type: 'dayCompleted',
  day,
  by,
});

describe('isoWeekIdSundayStart', () => {
  it('maps every day of a week to the same Sunday-start id', () => {
    const ids = [
      '2026-09-27',
      '2026-09-28',
      '2026-09-30',
      '2026-10-02',
      '2026-10-03',
    ].map(isoWeekIdSundayStart);
    expect(new Set(ids).size).toBe(1);
    expect(ids[0]).toBe('2026-09-27');
  });

  it('starts a new week on Sunday', () => {
    expect(isoWeekIdSundayStart('2026-10-04')).toBe('2026-10-04');
    expect(isoWeekIdSundayStart('2026-10-03')).not.toBe(isoWeekIdSundayStart('2026-10-04'));
  });

  it('handles month and year boundaries', () => {
    expect(isoWeekIdSundayStart('2027-01-01')).toBe('2026-12-27');
    expect(isoWeekIdSundayStart('2024-03-01')).toBe('2024-02-25');
  });
});

describe('streak reducer', () => {
  it('starts empty', () => {
    expect(initialStreak).toEqual({
      current: 0,
      best: 0,
      lastCountedDay: null,
      graceUsedWeek: null,
      shabbatotKept: 0,
      brokenOnRestWindowIds: [],
      countedRestWindowIds: [],
    });
  });

  it('counts consecutive days and tracks best', () => {
    const s = run([done('2026-09-27'), done('2026-09-28'), done('2026-09-29')]);
    expect(s.current).toBe(3);
    expect(s.best).toBe(3);
    expect(s.lastCountedDay).toBe('2026-09-29');
  });

  it('is idempotent for duplicate dayCompleted on the same day, from either partner', () => {
    const s = run([done('2026-09-27'), done('2026-09-27'), done('2026-09-27', 'partner')]);
    expect(s.current).toBe(1);
  });

  it('ignores a late completion for a day before the last counted day', () => {
    const s = run([done('2026-09-27'), done('2026-09-28'), done('2026-09-27', 'partner')]);
    expect(s.current).toBe(2);
    expect(s.lastCountedDay).toBe('2026-09-28');
  });

  it('partner completions count for both', () => {
    const s = run([done('2026-09-27', 'me'), done('2026-09-28', 'partner'), done('2026-09-29', 'me')]);
    expect(s.current).toBe(3);
  });

  it('a single missed day uses the grace day: streak survives without incrementing', () => {
    const s = run([done('2026-09-27'), done('2026-09-28'), done('2026-09-30')]);
    expect(s.current).toBe(3);
    expect(s.graceUsedWeek).toBe('2026-09-27');
  });

  it('a second miss in the same week breaks the streak', () => {
    const s = run([
      done('2026-09-27'),
      done('2026-09-29'), // missed Mon, grace
      done('2026-10-01'), // missed Wed, grace already used
    ]);
    expect(s.current).toBe(1);
    expect(s.best).toBe(2);
  });

  it('two consecutive missed days break the streak even with grace unused', () => {
    const s = run([done('2026-09-27'), done('2026-09-28'), done('2026-10-01')]);
    expect(s.current).toBe(1);
    expect(s.best).toBe(2);
    expect(s.graceUsedWeek).toBeNull();
  });

  it('grace refreshes the next week', () => {
    const s = run(
      [
        done('2026-09-27'),
        done('2026-09-29'), // miss Mon 09-28 (week of 09-27)
        done('2026-09-30'),
        done('2026-10-01'),
        done('2026-10-02'),
        // Sat 10-03 rest
        done('2026-10-04'),
        done('2026-10-06'), // miss Mon 10-05 (week of 10-04)
      ],
      shabbat,
    );
    expect(s.current).toBe(7);
    expect(s.graceUsedWeek).toBe('2026-10-04');
  });

  it('rest days are skipped: Fri completed then Sun completed keeps the streak', () => {
    const s = run([done('2026-10-01'), done('2026-10-02'), done('2026-10-04')], shabbat);
    expect(s.current).toBe(3);
    expect(s.graceUsedWeek).toBeNull();
  });

  it('without the rest day, missing Saturday would consume grace', () => {
    const s = run([done('2026-10-02'), done('2026-10-04')], noRest);
    expect(s.current).toBe(2);
    expect(s.graceUsedWeek).toBe('2026-09-27');
  });

  it('missed Fri and Sun around a rest day are consecutive misses and break the streak', () => {
    const s = run([done('2026-10-01'), done('2026-10-05')], shabbat);
    expect(s.current).toBe(1);
  });

  describe('dayRolled', () => {
    it('does nothing when yesterday was completed', () => {
      const s = run([done('2026-09-28'), { type: 'dayRolled', today: '2026-09-29' }]);
      expect(s.current).toBe(1);
      expect(s.graceUsedWeek).toBeNull();
    });

    it('uses grace for a single missed day and is idempotent', () => {
      const s = run([
        done('2026-09-27'),
        done('2026-09-28'),
        { type: 'dayRolled', today: '2026-09-30' },
        { type: 'dayRolled', today: '2026-09-30' },
        done('2026-09-30'),
      ]);
      expect(s.current).toBe(3);
      expect(s.graceUsedWeek).toBe('2026-09-27');
    });

    it('breaks the streak after two missed days', () => {
      const s = run([
        done('2026-09-27'),
        done('2026-09-28'),
        { type: 'dayRolled', today: '2026-10-01' },
      ]);
      expect(s.current).toBe(0);
      expect(s.best).toBe(2);
      expect(run([done('2026-10-01')], noRest, s).current).toBe(1);
    });

    it('breaks the streak on a second miss in a week where grace is used', () => {
      const s = run([
        done('2026-09-27'),
        { type: 'dayRolled', today: '2026-09-29' }, // grace for Mon
        done('2026-09-29'),
        { type: 'dayRolled', today: '2026-10-01' }, // miss Wed
      ]);
      expect(s.current).toBe(0);
    });

    it('skips rest days', () => {
      const s = run([done('2026-10-02'), { type: 'dayRolled', today: '2026-10-04' }], shabbat);
      expect(s.current).toBe(1);
      expect(s.graceUsedWeek).toBeNull();
    });

    it('does nothing before any day is counted', () => {
      expect(run([{ type: 'dayRolled', today: '2026-10-04' }])).toEqual(initialStreak);
    });
  });

  describe('Shabbat / Yom Tov rule', () => {
    const open = (windowId: string, by: 'me' | 'partner' = 'me'): StreakEvent => ({
      type: 'appOpenedDuringRest',
      windowId,
      by,
    });
    const ended = (windowId: string): StreakEvent => ({ type: 'restWindowEnded', windowId });

    it('opening during rest breaks the streak and records the window', () => {
      const s = run([done('2026-10-01'), done('2026-10-02'), open('shabbat-2026-10-03')], shabbat);
      expect(s.current).toBe(0);
      expect(s.best).toBe(2);
      expect(s.brokenOnRestWindowIds).toEqual(['shabbat-2026-10-03']);
    });

    it('partner opening during rest behaves identically', () => {
      const mine = run([done('2026-10-02'), open('w1', 'me')], shabbat);
      const theirs = run([done('2026-10-02'), open('w1', 'partner')], shabbat);
      expect(theirs).toEqual(mine);
    });

    it('grace does not cover an open during rest; streak restarts after', () => {
      const s = run(
        [done('2026-10-01'), done('2026-10-02'), open('w1'), ended('w1'), done('2026-10-04')],
        shabbat,
      );
      expect(s.current).toBe(1);
      expect(s.graceUsedWeek).toBeNull();
    });

    it('a kept window increments the counter once (idempotent)', () => {
      const s = run([ended('w1'), ended('w1'), ended('w2')]);
      expect(s.shabbatotKept).toBe(2);
      expect(s.countedRestWindowIds).toEqual(['w1', 'w2']);
    });

    it('an opened window is not counted as kept', () => {
      const s = run([open('w1'), open('w1', 'partner'), ended('w1')]);
      expect(s.shabbatotKept).toBe(0);
      expect(s.brokenOnRestWindowIds).toEqual(['w1']);
    });

    it('a late-synced open un-counts an already counted window', () => {
      const s = run([done('2026-10-02'), ended('w1'), open('w1', 'partner')], shabbat);
      expect(s.shabbatotKept).toBe(0);
      expect(s.countedRestWindowIds).toEqual([]);
      expect(s.current).toBe(0);
    });
  });

  it('does not mutate the input state', () => {
    const before = run([done('2026-09-27')]);
    const snapshot = JSON.parse(JSON.stringify(before));
    reduce(before, { type: 'appOpenedDuringRest', windowId: 'w', by: 'me' }, noRest);
    reduce(before, { type: 'restWindowEnded', windowId: 'x' }, noRest);
    expect(before).toEqual(snapshot);
  });
});
