import {
  getFactOfDay,
  getFamilyFact,
  filterByTradition,
  getKashrutFact,
  getMitzvahOfDay,
  getShabbatFact,
  pickOfTheDay,
} from '../daily';

const items = Array.from({ length: 10 }, (_, i) => ({ id: `item-${i}` }));

describe('pickOfTheDay', () => {
  it('returns the same item for the same day and salt', () => {
    const a = pickOfTheDay(items, '2026-09-27', 'mitzvot');
    const b = pickOfTheDay([...items], '2026-09-27', 'mitzvot');
    expect(items).toContain(a);
    expect(b.id).toBe(a.id);
  });

  it('gives a different item on consecutive days, across month and year ends', () => {
    const days = ['2026-09-29', '2026-09-30', '2026-10-01', '2026-12-31', '2027-01-01'];
    for (let i = 1; i < days.length; i++) {
      if (i === 3) continue; // 10-01 -> 12-31 are not consecutive
      expect(pickOfTheDay(items, days[i], 's').id).not.toBe(pickOfTheDay(items, days[i - 1], 's').id);
    }
  });

  it('shows every item once over a run of items.length days', () => {
    const seen = new Set<string>();
    for (let d = 1; d <= 10; d++) {
      seen.add(pickOfTheDay(items, `2026-03-${String(d).padStart(2, '0')}`, 's').id);
    }
    expect(seen.size).toBe(10);
  });

  it('uses an independent sequence for a different salt', () => {
    const month = (salt: string) =>
      Array.from({ length: 10 }, (_, d) =>
        pickOfTheDay(items, `2026-03-${String(d + 1).padStart(2, '0')}`, salt).id,
      ).join(',');
    expect(month('mitzvot')).not.toBe(month('shabbat'));
  });

  it('rejects an empty list and a malformed day', () => {
    expect(() => pickOfTheDay([], '2026-09-27', 's')).toThrow();
    expect(() => pickOfTheDay(items, '27/09/2026', 's')).toThrow();
  });

  it('always returns the only item of a one-item list', () => {
    expect(pickOfTheDay([{ id: 'only' }], '2026-09-27', 's').id).toBe('only');
  });
});

describe('filterByTradition', () => {
  const facts = [
    { id: 'general' },
    { id: 'ash', tradition: 'ashkenazi' as const },
    { id: 'seph', tradition: 'sephardi' as const },
  ];

  it('keeps untagged items and items tagged with the chosen tradition', () => {
    expect(filterByTradition(facts, 'ashkenazi').map((f) => f.id)).toEqual(['general', 'ash']);
    expect(filterByTradition(facts, 'sephardi').map((f) => f.id)).toEqual(['general', 'seph']);
  });
});

describe('content loaders', () => {
  const days = Array.from({ length: 60 }, (_, i) =>
    new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10),
  );

  it('returns the same mitzvah all day and a different one the next day', () => {
    const today = getMitzvahOfDay('2026-09-27', 'ashkenazi');
    expect(getMitzvahOfDay('2026-09-27', 'ashkenazi').id).toBe(today.id);
    expect(getMitzvahOfDay('2026-09-28', 'ashkenazi').id).not.toBe(today.id);
    expect(today.titleEn).toBeTruthy();
    expect(today.titleHe).toBeTruthy();
  });

  it.each([
    ['getShabbatFact', getShabbatFact],
    ['getKashrutFact', getKashrutFact],
    ['getFamilyFact', getFamilyFact],
  ])('%s never shows the other tradition', (_name, get) => {
    for (const day of days) {
      expect(get(day, 'ashkenazi').tradition).not.toBe('sephardi');
      expect(get(day, 'sephardi').tradition).not.toBe('ashkenazi');
    }
  });

  it('shows tradition-specific facts to the matching tradition over time', () => {
    const tags = new Set(days.map((day) => getKashrutFact(day, 'sephardi').tradition));
    expect(tags).toContain('sephardi');
  });
});

describe('getFactOfDay', () => {
  const addDays = (day: string, n: number) =>
    new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
  const from = '2026-09-26';
  const span = Array.from({ length: 300 }, (_, i) => addDays(from, i));

  it('takes turns through Shabbat, Kashrut and Family day by day', () => {
    const kinds = span.slice(0, 9).map((d) => getFactOfDay(d, 'ashkenazi').kind);
    expect(new Set(kinds.slice(0, 3)).size).toBe(3);
    expect(kinds.slice(3, 6)).toEqual(kinds.slice(0, 3));
    expect(kinds.slice(6, 9)).toEqual(kinds.slice(0, 3));
  });

  it('is deterministic: the same day always gives the same fact', () => {
    for (const day of span.slice(0, 6)) {
      expect(getFactOfDay(day, 'sephardi')).toEqual(getFactOfDay(day, 'sephardi'));
    }
  });

  it('never shows the same fact on consecutive days', () => {
    for (let i = 1; i < span.length; i++) {
      expect(getFactOfDay(span[i], 'ashkenazi').fact.id).not.toBe(
        getFactOfDay(span[i - 1], 'ashkenazi').fact.id,
      );
    }
  });

  it('filters by tradition', () => {
    for (const day of span) {
      expect(getFactOfDay(day, 'ashkenazi').fact.tradition).not.toBe('sephardi');
      expect(getFactOfDay(day, 'sephardi').fact.tradition).not.toBe('ashkenazi');
    }
  });

  it('reaches every family fact for a tradition (no facts are skipped by the rotation)', () => {
    const seen = new Set(
      Array.from({ length: 3 * 40 }, (_, i) => addDays(from, i))
        .map((d) => getFactOfDay(d, 'ashkenazi'))
        .filter((f) => f.kind === 'family')
        .map((f) => f.fact.id),
    );
    const all = new Set(span.map((d) => getFamilyFact(d, 'ashkenazi').id));
    expect(seen).toEqual(all);
  });
});
