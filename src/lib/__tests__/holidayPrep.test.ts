import {
  getHoliday,
  isPrepOverdue,
  nextPrepItems,
  prepCardOccurrence,
  prepYearKey,
  upcomingHolidays,
} from '../holidays';

const at = (day: string) => upcomingHolidays(new Date(`${day}T10:00:00Z`), 'Asia/Jerusalem', true);

describe('prepCardOccurrence', () => {
  it('shows nothing while the next holiday is more than 21 days away', () => {
    // Sukkot is under way; Chanukah is over two months off; Rosh Chodesh never counts.
    expect(prepCardOccurrence(at('2026-09-27'))).toBeNull();
  });

  it('shows the next holiday inside the 21-day window', () => {
    const o = prepCardOccurrence(at('2026-11-20'));
    expect(o?.id).toBe('chanukah');
    expect(o?.daysUntil).toBeLessThanOrEqual(21);
    expect(prepCardOccurrence(at('2026-11-10'))).toBeNull();
  });

  it('skips Rosh Chodesh and the minor days', () => {
    const ids = at('2026-09-27').map((o) => o.id);
    expect(ids).toContain('rosh-chodesh');
    for (const o of at('2027-01-15')) {
      if (o.daysUntil <= 21 && !o.inProgress) expect(['tu-bishvat', 'rosh-chodesh']).toContain(o.id);
    }
    expect(prepCardOccurrence(at('2027-01-15'))).toBeNull();
  });
});

describe('prep helpers', () => {
  it('keys ticks by holiday and Hebrew year', () => {
    const a = at('2026-11-20').find((o) => o.id === 'chanukah')!;
    const b = at('2027-11-20').find((o) => o.id === 'chanukah')!;
    expect(prepYearKey(a)).toBe('chanukah:5787');
    expect(prepYearKey(b)).toBe('chanukah:5788');
  });

  it('marks items overdue only when their lead time has passed', () => {
    expect(isPrepOverdue({ en: '', he: '', leadDays: 14 }, 10)).toBe(true);
    expect(isPrepOverdue({ en: '', he: '', leadDays: 14 }, 14)).toBe(false);
    expect(isPrepOverdue({ en: '', he: '' }, 0)).toBe(false);
  });

  it('lists up to three unticked items, earliest lead time first', () => {
    const sukkot = getHoliday('sukkot', 'ashkenazi')!;
    const all = nextPrepItems(sukkot, () => false);
    expect(all).toHaveLength(3);
    expect(all.map((i) => i.leadDays)).toEqual([28, 21, 14]);
    const rest = nextPrepItems(sukkot, (i) => i.n === all[0].n);
    expect(rest.map((i) => i.n)).not.toContain(all[0].n);
    expect(nextPrepItems(sukkot, () => true)).toEqual([]);
  });

  it('gives each prep item a stable index across traditions', () => {
    const ash = getHoliday('pesach', 'ashkenazi')!.prep;
    const seph = getHoliday('pesach', 'sephardi')!.prep;
    const shared = ash.filter((a) => seph.some((s) => s.n === a.n));
    for (const a of shared) expect(seph.find((s) => s.n === a.n)?.en).toBe(a.en);
  });
});
