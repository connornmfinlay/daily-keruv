import type { Loc } from '../calendar';
import {
  earliestDay,
  mergeLogs,
  rebuildStreak,
  syncCalendar,
  type SyncCalendar,
  type SyncEvent,
} from '../streakSync';

const ME = 'user-me';
const PARTNER = 'user-partner';
const SHABBAT_ID = '2026-10-16-shabbat'; // Shabbat 16-17 Oct 2026; weeks start Sun 11, Sun 18.

let seq = 0;
function done(author: string, day: string, clientId = `c${++seq}`): SyncEvent {
  return { clientId, author, kind: 'dayCompleted', day, windowId: null, createdAt: `${day}T10:00:00.000Z` };
}
function opened(author: string, windowId: string, createdAt = '2026-10-17T09:00:00.000Z'): SyncEvent {
  return { clientId: `c${++seq}`, author, kind: 'appOpenedDuringRest', day: null, windowId, createdAt };
}
function cal(today: string, ended: string[] = [], restDays: string[] = []): SyncCalendar {
  return { today, endedRestWindowIds: ended, restDays: new Set(restDays) };
}

describe('mergeLogs', () => {
  it('dedupes by clientId, preferring the remote copy', () => {
    const local = done(ME, '2026-10-12', 'x');
    const remote = { ...local, createdAt: '2026-10-12T10:00:05.000Z' };
    const merged = mergeLogs([local], [remote, done(PARTNER, '2026-10-12', 'y')]);
    expect(merged.map((e) => e.clientId)).toEqual(['y', 'x']);
    expect(merged[1].createdAt).toBe(remote.createdAt);
  });

  it('orders by day/window, then created_at, then client_id', () => {
    const a = done(ME, '2026-10-13', 'a');
    const b = { ...done(PARTNER, '2026-10-12', 'b'), createdAt: '2026-10-12T11:00:00.000Z' };
    const c = { ...done(ME, '2026-10-12', 'c'), createdAt: '2026-10-12T09:00:00.000Z' };
    const d = { ...c, clientId: 'd', author: PARTNER };
    const w = opened(PARTNER, SHABBAT_ID);
    expect(mergeLogs([a, w, b], [d, c]).map((e) => e.clientId)).toEqual([
      'c',
      'd',
      'b',
      'a',
      w.clientId,
    ]);
  });
});

describe('rebuildStreak', () => {
  it('counts both partners completing the same day once', () => {
    const events = [done(ME, '2026-10-12'), done(PARTNER, '2026-10-12'), done(PARTNER, '2026-10-13')];
    const s = rebuildStreak(events, ME, cal('2026-10-13'));
    expect(s.current).toBe(2);
    expect(s.best).toBe(2);
    expect(s.lastCountedDay).toBe('2026-10-13');
  });

  it('joins days completed by either partner into one streak', () => {
    const events = [done(ME, '2026-10-12'), done(PARTNER, '2026-10-13'), done(ME, '2026-10-14')];
    const s = rebuildStreak(events, ME, cal('2026-10-14'));
    expect(s.current).toBe(3);
    expect(s.graceUsedWeek).toBeNull();
  });

  it('counts a Shabbat kept by both and continues the streak over it', () => {
    const events = [done(ME, '2026-10-15'), done(PARTNER, '2026-10-16'), done(ME, '2026-10-18')];
    const s = rebuildStreak(events, ME, cal('2026-10-18', [SHABBAT_ID], ['2026-10-17']));
    expect(s.current).toBe(3);
    expect(s.shabbatotKept).toBe(1);
    expect(s.countedRestWindowIds).toEqual([SHABBAT_ID]);
  });

  it("breaks the joint streak and blocks the counter on the partner's Shabbat open", () => {
    const events = [
      done(ME, '2026-10-15'),
      done(ME, '2026-10-16'),
      opened(PARTNER, SHABBAT_ID),
      done(ME, '2026-10-18'),
    ];
    const s = rebuildStreak(events, ME, cal('2026-10-18', [SHABBAT_ID], ['2026-10-17']));
    expect(s.current).toBe(1);
    expect(s.best).toBe(2);
    expect(s.shabbatotKept).toBe(0);
    expect(s.brokenOnRestWindowIds).toEqual([SHABBAT_ID]);
    expect(s.countedRestWindowIds).toEqual([]);
  });

  it('shares one grace day per week between the partners', () => {
    // Tue 13 missed: grace. Thu 15 missed in the same week: reset, whoever completes next.
    const events = [
      done(ME, '2026-10-12'),
      done(PARTNER, '2026-10-14'),
      done(PARTNER, '2026-10-16'),
    ];
    const s = rebuildStreak(events, ME, cal('2026-10-16'));
    expect(s.graceUsedWeek).toBe('2026-10-11');
    expect(s.current).toBe(1);
    expect(s.best).toBe(2);
  });

  it('settles a gap up to today with the derived dayRolled', () => {
    const events = [done(ME, '2026-10-12'), done(PARTNER, '2026-10-13')];
    expect(rebuildStreak(events, ME, cal('2026-10-15')).current).toBe(2); // Wed missed: grace
    expect(rebuildStreak(events, ME, cal('2026-10-16')).current).toBe(0); // Wed + Thu missed
  });

  it('is independent of event order and of which log an event came from', () => {
    const events = [
      done(ME, '2026-10-12'),
      done(PARTNER, '2026-10-12'),
      done(PARTNER, '2026-10-14'),
      done(ME, '2026-10-15'),
      done(ME, '2026-10-16'),
      opened(PARTNER, SHABBAT_ID),
      opened(ME, SHABBAT_ID, '2026-10-17T12:00:00.000Z'),
      done(PARTNER, '2026-10-18'),
      done(ME, '2026-10-19'),
    ];
    const c = cal('2026-10-20', [SHABBAT_ID], ['2026-10-17']);
    const expected = rebuildStreak(events, ME, c);
    expect(expected.current).toBe(2); // broken on Shabbat, then Sun + Mon

    let rnd = 42;
    const random = () => ((rnd = (rnd * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (let i = 0; i < 25; i++) {
      const shuffled = [...events].sort(() => random() - 0.5);
      const cut = Math.floor(random() * shuffled.length);
      const merged = mergeLogs(shuffled.slice(0, cut), shuffled.slice(Math.max(0, cut - 1)));
      expect(rebuildStreak(merged, ME, c)).toEqual(expected);
      expect(rebuildStreak(shuffled, ME, c)).toEqual(expected);
    }
  });
});

describe('earliestDay', () => {
  it('uses the erev date of window ids', () => {
    expect(earliestDay([done(ME, '2026-10-18'), opened(ME, SHABBAT_ID)])).toBe('2026-10-16');
    expect(earliestDay([])).toBeNull();
  });
});

describe('syncCalendar', () => {
  const JERUSALEM: Loc = {
    latitude: 31.778,
    longitude: 35.235,
    timeZone: 'Asia/Jerusalem',
    elevation: 754,
    israel: true,
    name: 'Jerusalem',
  };
  const OPTS = { candleLightingMinutes: 18, havdalahMinutes: 0 };

  it('lists rest days and ended windows since the first day', () => {
    const c = syncCalendar('2026-10-12', new Date('2026-10-18T06:00:00Z'), JERUSALEM, OPTS);
    expect(c.today).toBe('2026-10-18');
    expect(c.endedRestWindowIds).toEqual([SHABBAT_ID]);
    expect(c.restDays.has('2026-10-17')).toBe(true);
    expect(c.restDays.has('2026-10-16')).toBe(false);
  });

  it('leaves out a window still in progress', () => {
    const c = syncCalendar('2026-10-12', new Date('2026-10-17T09:00:00Z'), JERUSALEM, OPTS);
    expect(c.endedRestWindowIds).toEqual([]);
  });
});
