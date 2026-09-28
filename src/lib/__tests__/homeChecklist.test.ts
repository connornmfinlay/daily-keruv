import { getGuideTopic } from '../guide';
import { getHoliday } from '../holidays';
import { getHomeChecklist, homeChecklistItemIds, homeChecklistProgress } from '../homeChecklist';

const TRADITIONS = ['ashkenazi', 'sephardi'] as const;

describe('home checklist content', () => {
  it('has the six groups', () => {
    expect(getHomeChecklist('ashkenazi').map((g) => g.id)).toEqual([
      'doorposts',
      'shabbat',
      'kitchen',
      'holidays',
      'tzedakah',
      'books',
    ]);
  });

  it('has unique ids and both languages, with a reason, for every group and item', () => {
    for (const tradition of TRADITIONS) {
      const ids = homeChecklistItemIds(tradition);
      expect(new Set(ids).size).toBe(ids.length);
      for (const g of getHomeChecklist(tradition)) {
        expect(g.titleEn && g.titleHe).toBeTruthy();
        expect(g.items.length).toBeGreaterThan(0);
        for (const i of g.items) expect(i.en && i.he && i.whyEn && i.whyHe).toBeTruthy();
      }
    }
  });

  it('keeps item ids unique across both traditions combined', () => {
    const all = TRADITIONS.flatMap((t) => homeChecklistItemIds(t));
    const shared = all.filter((id, n) => all.indexOf(id) !== n);
    const only = (t: (typeof TRADITIONS)[number]) =>
      getHomeChecklist(t).flatMap((g) => g.items.filter((i) => i.tradition === t).map((i) => i.id));
    expect(shared.some((id) => only('ashkenazi').includes(id) || only('sephardi').includes(id))).toBe(false);
  });

  it('shows the siddur that matches the tradition', () => {
    expect(homeChecklistItemIds('ashkenazi')).toContain('siddur-ashkenaz');
    expect(homeChecklistItemIds('ashkenazi')).not.toContain('siddur-mizrach');
    expect(homeChecklistItemIds('sephardi')).toContain('siddur-mizrach');
    expect(homeChecklistItemIds('sephardi')).not.toContain('siddur-ashkenaz');
  });

  it('links only to guide topics and holidays that exist', () => {
    for (const g of getHomeChecklist('ashkenazi')) {
      for (const l of g.links ?? []) {
        expect(l.en && l.he).toBeTruthy();
        if (l.section === 'holidays') expect(getHoliday(l.id, 'ashkenazi')).not.toBeNull();
        else expect(getGuideTopic(l.section, l.id, 'ashkenazi')).not.toBeNull();
      }
    }
  });
});

describe('homeChecklistProgress', () => {
  it('counts ticked items and ignores unknown ids and the other tradition', () => {
    const [a, b] = homeChecklistItemIds('ashkenazi');
    expect(homeChecklistProgress({}, 'ashkenazi')).toEqual({ done: 0, total: homeChecklistItemIds('ashkenazi').length });
    expect(homeChecklistProgress({ [a]: true, [b]: true, gone: true }, 'ashkenazi').done).toBe(2);
    expect(homeChecklistProgress({ 'siddur-mizrach': true }, 'ashkenazi').done).toBe(0);
  });
});
