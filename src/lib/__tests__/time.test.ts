import { civilDay, formatDayTime, formatTime, hourIn, localNoon } from '../time';

describe('time helpers', () => {
  // 22:30 UTC on 27 Sep is already 28 Sep in Jerusalem (UTC+3) but still 27 Sep in New York.
  const instant = new Date('2026-09-27T22:30:00Z');

  it('civilDay uses the given time zone', () => {
    expect(civilDay(instant, 'Asia/Jerusalem')).toBe('2026-09-28');
    expect(civilDay(instant, 'America/New_York')).toBe('2026-09-27');
  });

  it('hourIn uses the given time zone, 0-23', () => {
    expect(hourIn(instant, 'Asia/Jerusalem')).toBe(1);
    expect(hourIn(instant, 'America/New_York')).toBe(18);
    expect(hourIn(new Date('2026-09-27T21:00:00Z'), 'Asia/Jerusalem')).toBe(0);
  });

  it('localNoon is device-local noon of the day', () => {
    const d = localNoon('2026-09-28');
    expect([d.getFullYear(), d.getMonth(), d.getDate(), d.getHours()]).toEqual([2026, 8, 28, 12]);
  });

  it('formatTime renders in the location time zone', () => {
    // Some ICU versions put a narrow no-break space before AM/PM.
    const en = (tz: string) => formatTime(instant, tz, 'en').replace(/\s/g, ' ');
    expect(en('Asia/Jerusalem')).toBe('1:30 AM');
    expect(en('America/New_York')).toBe('6:30 PM');
    expect(formatTime(instant, 'Asia/Jerusalem', 'he')).toBe('1:30');
  });

  it('formatDayTime adds the weekday in the location time zone', () => {
    const en = (tz: string) => formatDayTime(instant, tz, 'en').replace(/\s/g, ' ');
    expect(en('Asia/Jerusalem')).toBe('Mon 1:30 AM');
    expect(en('America/New_York')).toBe('Sun 6:30 PM');
    expect(formatDayTime(instant, 'Asia/Jerusalem', 'he')).toMatch(/^יום ב׳.*1:30$/);
  });
});
