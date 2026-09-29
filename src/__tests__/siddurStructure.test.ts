// Offline structure checks for the siddur content (src/content/siddur/). The live checks against
// Sefaria's text are in siddurLive.test.ts (opt-in).
import {
  allRequests,
  siddurContent,
  SERVICE_IDS,
  sectionRefs,
  type Nusach,
  type ServiceId,
} from '@/lib/siddur';

const TITLE: Record<Nusach, string> = {
  ashkenaz: 'Siddur Ashkenaz, ',
  edot: 'Siddur Edot HaMizrach, ',
};

describe.each(['ashkenaz', 'edot'] as const)('%s siddur structure', (nusach) => {
  const content = siddurContent(nusach);

  it.each(SERVICE_IDS)('section ids are unique in %s', (service) => {
    const ids = content.services[service].map((s) => s.id);
    expect(ids.filter((id, i) => ids.indexOf(id) !== i)).toEqual([]);
  });

  it("every ref starts with the nusach's title", () => {
    const bad = Object.values(content.services)
      .flat()
      .flatMap((s) => [s.ref, ...sectionRefs(s)])
      .filter((r) => !r.startsWith(TITLE[nusach]));
    expect(bad).toEqual([]);
  });

  it('every numbered segment rule has segment <= to', () => {
    const bad = Object.values(content.services)
      .flat()
      .flatMap((s) => (s.segmentRules ?? []).map((r) => ({ ref: s.ref, r })))
      .filter(
        ({ r }) => 'segment' in r && (r.segment < 1 || (r.to !== undefined && r.segment > r.to)),
      );
    expect(bad).toEqual([]);
  });

  it.each<ServiceId>([
    'boreiNefashot',
    'brachotSights',
    'havdalah',
    'birkatHalevana',
    'chanukahLights',
  ])('downloads the pinned text for %s, including segment parents', (service) => {
    const sections = content.services[service];
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      for (const ref of sectionRefs(section)) {
        const parent = ref.replace(/ \d+(?:-\d+)?$/, '');
        const request = allRequests(nusach).find((r) => r.ref === ref || r.ref === parent);
        expect(request).toBeDefined();
        expect(request!.versions.he).toBeTruthy();
        expect(request!.versions.en).toBeTruthy();
        expect(request!.versions.he).toBe(section.versions?.he ?? content.versions.he);
        expect(request!.versions.en).toBe(section.versions?.en ?? content.versions.en);
      }
    }
  });

  it('allRequests has no duplicate refs', () => {
    const refs = allRequests(nusach).map((r) => r.ref);
    expect(refs.filter((r, i) => refs.indexOf(r) !== i)).toEqual([]);
  });
});
