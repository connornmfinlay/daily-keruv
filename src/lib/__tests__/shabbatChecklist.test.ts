import { checklistItemIds, checklistProgress, checklistWeekKey, getChecklist } from '../shabbatChecklist';

describe('checklist content', () => {
  it('has unique ids and both languages for every group and item', () => {
    const ids = checklistItemIds();
    expect(new Set(ids).size).toBe(ids.length);
    for (const g of getChecklist()) {
      expect(g.titleEn && g.titleHe).toBeTruthy();
      expect(g.items.length).toBeGreaterThan(0);
      for (const i of g.items) expect(i.en && i.he).toBeTruthy();
    }
  });
});

describe('checklistProgress', () => {
  it('counts ticked items and ignores unknown ids', () => {
    const [a, b] = checklistItemIds();
    expect(checklistProgress({})).toEqual({ done: 0, total: checklistItemIds().length });
    expect(checklistProgress({ [a]: true, [b]: true, gone: true }).done).toBe(2);
  });
});

describe('checklistWeekKey', () => {
  it('prefers the rest window id', () => {
    expect(checklistWeekKey(new Date('2026-09-27T05:00:00Z'), '2026-10-02-both')).toBe('2026-10-02-both');
  });

  it('falls back to the coming Saturday, whatever day of the week it is', () => {
    // Sunday 27 Sep 2026 through Saturday 3 Oct 2026 all belong to Shabbat 3 Oct.
    for (const day of ['2026-09-27', '2026-09-30', '2026-10-02', '2026-10-03']) {
      expect(checklistWeekKey(new Date(`${day}T10:00:00Z`), null, 'UTC')).toBe('sat-2026-10-03');
    }
    expect(checklistWeekKey(new Date('2026-10-04T10:00:00Z'), null, 'UTC')).toBe('sat-2026-10-10');
  });

  it('uses the location time zone for the civil day', () => {
    // 23:30 UTC Friday is already Saturday in Jerusalem.
    expect(checklistWeekKey(new Date('2026-10-02T23:30:00Z'), null, 'Asia/Jerusalem')).toBe('sat-2026-10-03');
    expect(checklistWeekKey(new Date('2026-10-03T23:30:00Z'), null, 'Asia/Jerusalem')).toBe('sat-2026-10-10');
  });
});
