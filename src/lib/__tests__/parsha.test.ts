import { Locale } from '@hebcal/core';

import { formatRef, formatWeekRange, getParshaWeek, loadParsha, PARSHA_IDS } from '../parsha';

const HEBREW = /[א-ת]/;
const LATIN = /[A-Za-z]/;
const REF = /^(Genesis|Exodus|Leviticus|Numbers|Deuteronomy) \d+:\d+-(\d+:)?\d+$/;

describe('parsha content', () => {
  it('has one distinct file per parsha, 54 in all', () => {
    expect(PARSHA_IDS).toHaveLength(54);
    const loaded = new Set(PARSHA_IDS.map((id) => loadParsha(id)));
    expect(loaded.size).toBe(54);
    expect(loaded.has(null)).toBe(false);
  });

  it.each([...PARSHA_IDS])('%s is complete in English and Hebrew', (id) => {
    const p = loadParsha(id);
    expect(p).not.toBeNull();
    if (!p) return;
    expect(p.id).toBe(id);
    expect(p.titleEn).toBe(id);
    expect(p.titleHe).toBe(Locale.gettext(id, 'he-x-NoNikud'));
    for (const en of [p.recapEn, p.questionEn]) {
      expect(en).toMatch(LATIN);
      expect(en).not.toMatch(HEBREW);
    }
    for (const he of [p.recapHe, p.questionHe]) expect(he).toMatch(HEBREW);
    expect(p.recapEn.length).toBeGreaterThan(200);
    expect(p.recapHe.length).toBeGreaterThan(150);
    expect(p.themes.length).toBeGreaterThanOrEqual(2);
    expect(p.themes.length).toBeLessThanOrEqual(3);
    for (const t of p.themes) {
      expect(t.en).toMatch(LATIN);
      expect(t.he).toMatch(HEBREW);
    }
    expect(p.refs.length).toBeGreaterThan(0);
    for (const r of p.refs) expect(r).toMatch(REF);
  });

  it('returns null for an unknown parsha and caches loads', () => {
    expect(loadParsha('Nope')).toBeNull();
    expect(loadParsha('Bereshit')).toBe(loadParsha('Bereshit'));
  });
});

describe('getParshaWeek', () => {
  it('returns the Sunday-to-Shabbat week and its parsha', () => {
    const week = getParshaWeek(new Date(2026, 9, 12, 12), false);
    expect(week.ids).toEqual(['Noach']);
    expect(week.holiday).toBe(false);
    expect(week.start.toDateString()).toBe(new Date(2026, 9, 11).toDateString());
    expect(week.end.toDateString()).toBe(new Date(2026, 9, 17).toDateString());
  });

  it('returns both parts of a combined parsha', () => {
    expect(getParshaWeek(new Date(2027, 6, 15, 12), false).ids).toEqual(['Chukat', 'Balak']);
  });

  it('flags a holiday week with no parsha', () => {
    const week = getParshaWeek(new Date(2026, 8, 28, 12), false);
    expect(week.holiday).toBe(true);
    expect(week.ids).toEqual([]);
  });

  it('formats the Hebrew date range', () => {
    const week = getParshaWeek(new Date(2026, 9, 12, 12), false);
    expect(formatWeekRange(week, 'en')).toBe('30 Tishrei 5787 – 6 Cheshvan 5787');
    expect(formatWeekRange(week, 'he')).toMatch(HEBREW);
  });
});

describe('formatRef', () => {
  it('localises the book name and uses an en dash', () => {
    expect(formatRef('Genesis 1:1-6:8', 'en')).toBe('Genesis 1:1–6:8');
    expect(formatRef('Genesis 1:1-6:8', 'he')).toBe('בראשית 1:1–6:8');
  });
});
