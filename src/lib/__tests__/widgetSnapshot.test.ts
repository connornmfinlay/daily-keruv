import { Loc } from '../calendar';
import { getRestWindows, RestOpts } from '../shabbat';
import { buildWidgetSnapshot, entryAt, nextRefreshAt } from '../widgetSnapshot';

const JERUSALEM: Loc = {
  latitude: 31.778,
  longitude: 35.235,
  timeZone: 'Asia/Jerusalem',
  elevation: 754,
  israel: true,
  name: 'Jerusalem',
};
const OPTS: RestOpts = { candleLightingMinutes: 18, havdalahMinutes: 0 };
const HOUR = 3600 * 1000;

// Tuesday 13 Oct 2026, 10:00 Jerusalem (07:00 UTC); Shabbat begins Friday 16 Oct.
const WEEKDAY = new Date('2026-10-13T07:00:00Z');
const shabbat = () =>
  getRestWindows(WEEKDAY, new Date(WEEKDAY.getTime() + 5 * 24 * HOUR), JERUSALEM, OPTS)[0];

describe('buildWidgetSnapshot', () => {
  it('builds consecutive prayer entries starting now', () => {
    const s = buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, 7, 'en');
    expect(s.version).toBe(1);
    expect(s.streak).toBe(7);
    expect(s.entries.length).toBeGreaterThan(1);
    expect(s.entries[0].from).toBe(WEEKDAY.getTime());
    for (let i = 1; i < s.entries.length; i++) {
      expect(s.entries[i].from).toBe(s.entries[i - 1].until);
    }
    expect(s.entries.every((e) => e.kind === 'prayer')).toBe(true);
  });

  it('contains only the fields the privacy rule allows', () => {
    const s = buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, 3, 'he');
    expect(Object.keys(s).sort()).toEqual(['entries', 'generatedAt', 'lang', 'streak', 'version']);
    expect(JSON.stringify(s)).not.toMatch(/Jerusalem|Asia|31\.7|35\.2/);
  });

  it('switches to a rest entry exactly at candle lighting and back at havdalah', () => {
    const w = shabbat();
    const s = buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, 1, 'en', 6 * 24 * HOUR);
    const idx = s.entries.findIndex((e) => e.kind === 'rest');
    expect(idx).toBeGreaterThan(0);
    const rest = s.entries[idx];
    expect(rest.from).toBe(w.start.getTime());
    expect(rest.until).toBe(w.end.getTime());
    expect(rest.kind === 'rest' && rest.rest).toBe('shabbat');
    // The entry just before stops at candle lighting; nothing with a time overlaps the window.
    expect(s.entries[idx - 1].kind).toBe('prayer');
    expect(s.entries[idx - 1].until).toBe(w.start.getTime());
    for (const e of s.entries) {
      if (e.kind === 'prayer') {
        expect(e.until <= w.start.getTime() || e.from >= w.end.getTime()).toBe(true);
      }
    }
  });

  it('starts with a rest entry when built during Shabbat', () => {
    const w = shabbat();
    const during = new Date(w.start.getTime() + 3 * HOUR);
    const s = buildWidgetSnapshot(during, JERUSALEM, OPTS, 4, 'en');
    expect(s.entries[0]).toMatchObject({
      kind: 'rest',
      from: during.getTime(),
      until: w.end.getTime(),
    });
    expect(s.entries[1]?.kind).toBe('prayer');
  });

  it('floors the streak and never goes negative', () => {
    expect(buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, -2, 'en').streak).toBe(0);
    expect(buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, 4.9, 'en').streak).toBe(4);
  });
});

describe('entryAt / nextRefreshAt', () => {
  const s = buildWidgetSnapshot(WEEKDAY, JERUSALEM, OPTS, 2, 'en');
  it('finds the entry for a time and its refresh instant', () => {
    const e = entryAt(s, WEEKDAY.getTime())!;
    expect(e.from).toBe(WEEKDAY.getTime());
    expect(nextRefreshAt(s, WEEKDAY.getTime())).toBe(e.until);
  });
  it('returns null outside the snapshot', () => {
    const end = s.entries[s.entries.length - 1].until;
    expect(entryAt(s, end + 1)).toBeNull();
    expect(nextRefreshAt(s, end + 1)).toBeNull();
    expect(entryAt(s, WEEKDAY.getTime() - 1)).toBeNull();
  });
});
