import { getGuide, getGuideTopic, isGuideSection } from '../guide';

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
