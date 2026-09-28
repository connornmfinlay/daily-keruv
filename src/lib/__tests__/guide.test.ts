import { getGuide, getGuideTopic, getKashrutQuestions, isGuideSection } from '../guide';

describe('guide', () => {
  it('recognises the two sections', () => {
    expect(isGuideSection('shabbat')).toBe(true);
    expect(isGuideSection('kashrut')).toBe(true);
    expect(isGuideSection('siddur')).toBe(false);
    expect(isGuideSection(undefined)).toBe(false);
  });

  it('lists topics for a section', () => {
    const ids = getGuide('kashrut', 'ashkenazi').map((t) => t.id);
    expect(ids).toContain('meat-and-dairy');
    expect(ids).toContain('pesach-kitniyot');
  });

  it('filters topic items by tradition', () => {
    const ash = getGuideTopic('kashrut', 'pesach-kitniyot', 'ashkenazi');
    const seph = getGuideTopic('kashrut', 'pesach-kitniyot', 'sephardi');
    expect(ash?.items.every((i) => i.tradition !== 'sephardi')).toBe(true);
    expect(seph?.items.every((i) => i.tradition !== 'ashkenazi')).toBe(true);
    expect(ash?.items.some((i) => i.tradition === 'ashkenazi')).toBe(true);
    expect(seph?.items.some((i) => i.tradition === 'sephardi')).toBe(true);
  });

  it('keeps untagged items for both traditions', () => {
    const ash = getGuideTopic('shabbat', 'asking-a-rabbi', 'ashkenazi');
    const seph = getGuideTopic('shabbat', 'asking-a-rabbi', 'sephardi');
    expect(ash?.items.length).toBeGreaterThan(0);
    expect(ash?.items).toEqual(seph?.items);
  });

  it('returns null for an unknown topic', () => {
    expect(getGuideTopic('shabbat', 'nope', 'sephardi')).toBeNull();
  });
});

describe('kashrut questions', () => {
  it('has both languages and unique ids, and links only to real topics', () => {
    const all = [...getKashrutQuestions('ashkenazi'), ...getKashrutQuestions('sephardi')];
    const ids = new Set(all.map((q) => q.id));
    const topics = new Set(getGuide('kashrut', 'ashkenazi').map((t) => t.id));
    for (const q of all) {
      expect(q.qEn && q.qHe && q.aEn && q.aHe).toBeTruthy();
      if (q.topic) expect(topics.has(q.topic)).toBe(true);
    }
    expect(ids.size).toBeGreaterThan(10);
  });

  it('keeps only the questions for the chosen tradition', () => {
    const ash = getKashrutQuestions('ashkenazi').map((q) => q.id);
    const seph = getKashrutQuestions('sephardi').map((q) => q.id);
    expect(ash).toContain('wait-ashkenazi');
    expect(ash).not.toContain('wait-sephardi');
    expect(seph).toContain('wait-sephardi');
    expect(seph).not.toContain('wait-ashkenazi');
    expect(ash).toContain('start-small');
    expect(seph).toContain('start-small');
  });
});
