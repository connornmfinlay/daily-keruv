import { allMitzvot, filterMitzvot, groupMitzvot, MITZVAH_CATEGORIES } from '../mitzvot';

describe('mitzvot filter', () => {
  const all = allMitzvot();
  it('returns everything with no filter', () => {
    expect(filterMitzvot(all, null, '  ')).toHaveLength(all.length);
  });
  it('filters by category', () => {
    const r = filterMitzvot(all, 'kashrut', '');
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((m) => m.category === 'kashrut')).toBe(true);
  });
  it('matches English and Hebrew title/summary, case-insensitively', () => {
    expect(filterMitzvot(all, null, 'TEFILLIN').some((m) => m.id === 'tefillin')).toBe(true);
    expect(filterMitzvot(all, null, 'תפילין').some((m) => m.id === 'tefillin')).toBe(true);
    expect(filterMitzvot(all, null, 'zzzqqq')).toHaveLength(0);
  });
  it('combines category and query', () => {
    expect(filterMitzvot(all, 'kashrut', 'tefillin')).toHaveLength(0);
  });
  it('groups in display order without empty groups', () => {
    const g = groupMitzvot(all);
    expect(g.map((x) => x.category)).toEqual(MITZVAH_CATEGORIES.filter((c) => all.some((m) => m.category === c)));
    expect(groupMitzvot([])).toEqual([]);
  });
});
