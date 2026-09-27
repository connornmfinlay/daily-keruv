import type { Loc } from '../calendar';
import { eventsForAppOpen } from '../lifecycle';
import type { RestOpts } from '../shabbat';
import { initialStreak, reduce, type StreakState } from '../streak';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
  name: 'Jerusalem',
};
const OPTS: RestOpts = { candleLightingMinutes: 18, havdalahMinutes: 0 };
const SHABBAT_ID = '2026-10-16-shabbat';

// Shabbat 16-17 Oct 2026 in Jerusalem (no Yom Tov nearby).
const TUE = new Date('2026-10-13T08:00:00Z');
const WED = new Date('2026-10-14T08:00:00Z');
const FRI_MORNING = new Date('2026-10-16T07:00:00Z');
const SAT_MORNING = new Date('2026-10-17T07:00:00Z');
const SUN_MORNING = new Date('2026-10-18T06:00:00Z');

describe('eventsForAppOpen', () => {
  it('on a weekday only rolls the day', () => {
    const r = eventsForAppOpen(WED, TUE, JERUSALEM, OPTS, initialStreak);
    expect(r.events).toEqual([{ type: 'dayRolled', today: '2026-10-14' }]);
    expect(r.restWindow).toBeNull();
  });

  it('after Shabbat ended emits the counter event once, then rolls the day', () => {
    const r = eventsForAppOpen(SUN_MORNING, FRI_MORNING, JERUSALEM, OPTS, initialStreak);
    expect(r.events).toEqual([
      { type: 'restWindowEnded', windowId: SHABBAT_ID },
      { type: 'dayRolled', today: '2026-10-18' },
    ]);
    expect(r.restDays.has('2026-10-17')).toBe(true);
    expect(r.restDays.has('2026-10-16')).toBe(false);
    expect(r.restDays.has('2026-10-18')).toBe(false);

    const later = new Date(SUN_MORNING.getTime() + 60 * 60 * 1000);
    const again = eventsForAppOpen(later, SUN_MORNING, JERUSALEM, OPTS, initialStreak);
    expect(again.events).toEqual([{ type: 'dayRolled', today: '2026-10-18' }]);
  });

  it('during Shabbat reports the open after rolling the day', () => {
    const r = eventsForAppOpen(SAT_MORNING, FRI_MORNING, JERUSALEM, OPTS, initialStreak);
    expect(r.events).toEqual([
      { type: 'dayRolled', today: '2026-10-17' },
      { type: 'appOpenedDuringRest', windowId: SHABBAT_ID, by: 'me' },
    ]);
    expect(r.restWindow?.id).toBe(SHABBAT_ID);
  });

  it('with no lastSeen emits no counter events', () => {
    const r = eventsForAppOpen(SUN_MORNING, null, JERUSALEM, OPTS, initialStreak);
    expect(r.events).toEqual([{ type: 'dayRolled', today: '2026-10-18' }]);
  });

  it('with no lastSeen during Shabbat still applies the rule', () => {
    const r = eventsForAppOpen(SAT_MORNING, null, JERUSALEM, OPTS, initialStreak);
    expect(r.events.map((e) => e.type)).toEqual(['dayRolled', 'appOpenedDuringRest']);
  });

  it('covers rest days back to lastCountedDay so Shabbat does not break the streak', () => {
    const state: StreakState = { ...initialStreak, current: 3, best: 3, lastCountedDay: '2026-10-16' };
    const r = eventsForAppOpen(SUN_MORNING, SUN_MORNING, JERUSALEM, OPTS, state);
    expect(r.restDays.has('2026-10-17')).toBe(true);
    const ctx = { restDays: r.restDays };
    let s = r.events.reduce((acc, e) => reduce(acc, e, ctx), state);
    s = reduce(s, { type: 'dayCompleted', day: '2026-10-18', by: 'me' }, ctx);
    expect(s.current).toBe(4);
    expect(s.graceUsedWeek).toBeNull();
  });
});
