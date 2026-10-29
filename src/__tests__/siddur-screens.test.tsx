import { HDate, months } from '@hebcal/core';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react-native';

import { ServiceList } from '../components/siddur/ServiceList';
import { BANNER_DELAY_MS, SiddurReader } from '../components/siddur/SiddurReader';
import { loadSection } from '../components/siddur/useSectionTexts';
import { setLanguage } from '../i18n';
import { getNextPrayer } from '../lib/calendar';
import { allRequests, siddurContent } from '../lib/siddur';
import { getSiddurFlags } from '../lib/siddurFlags';
import fixture from '../lib/__tests__/fixtures/sefaria-sample-ashkenaz.json';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';
import { useTextStyle } from '../state/textStyle';

jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

const version = (lang: string) => fixture.versions.find((v) => v.language === lang)!.text;
const FIXTURE = { he: version('he'), en: version('en') };
// Temple Service shaped like Sefaria's: segments 2-4 are the Rosh Chodesh insert (heading,
// Ya'aleh V'Yavo, halachic note); segment 1 uses a Kabbalistic vocalisation of the Name.
const TEMPLE = {
  he: [
    '<b>רְצֵה</b> יֹהֵוָהֵ אֱלֹהֵינוּ',
    'בראש חדש ובחול המועד אומרים זה:',
    'יַעֲלֶה וְיָבֹא',
    'שכח ולא אמר יעלה ויבא',
    'וְתֶחֱזֶינָה עֵינֵינוּ',
  ],
  en: ['Be pleased, our God', 'On Rosh Chodesh say:', "Ya'aleh V'Yavo", 'If you forgot', 'May our eyes behold'],
};

const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) =>
    ref.endsWith('Temple Service') ? { ref, ...TEMPLE } : { ref, ...FIXTURE },
  ),
  stat: jest.fn(async () => ({ stored: allRequests('ashkenaz').length, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const JERUSALEM = {
  name: 'Jerusalem',
  latitude: 31.7781,
  longitude: 35.2354,
  timeZone: 'Asia/Jerusalem',
  israel: true,
};
const ROSH_CHODESH = new Date('2026-10-12T06:00:00Z'); // 1 Cheshvan 5787, 09:00 in Jerusalem
const ORDINARY = new Date('2026-10-20T06:00:00Z');
const initialStyle = useTextStyle.getState();

const reader = (now: Date) => <SiddurReader service="shacharit" now={now} initialNumToRender={1000} />;

/** Sections render once their text is read from the store. */
async function textsLoaded() {
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

async function renderReader(now = ORDINARY) {
  await render(reader(now));
  await textsLoaded();
}

describe('Siddur', () => {
  beforeEach(async () => {
    useTextStyle.setState(initialStyle, true);
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
  });

  it('service list highlights the current prayer and notes the printed siddur', async () => {
    const now = new Date('2026-10-20T10:00:00Z'); // 13:00 in Jerusalem
    expect(getNextPrayer(now, JERUSALEM)?.prayer).toBe('mincha');
    await render(<ServiceList now={now} />);
    const mincha = await screen.findByTestId('service-mincha');
    expect(within(mincha).getByTestId('service-highlight')).toHaveTextContent('Now');
    expect(within(screen.getByTestId('service-shacharit')).queryByTestId('service-highlight')).toBeNull();
    expect(screen.getByTestId('siddur-printed-note')).toHaveTextContent(/printed siddur/);
  });

  it.each([5784, 5786])('shows Chanukah lights only in season in %s', async (year) => {
    const start = new HDate(25, months.KISLEV, year).abs();
    for (const offset of [-2, -1, 0, 7, 8]) {
      const now = new HDate(start + offset).greg();
      now.setHours(12);
      const view = await render(<ServiceList now={now} />);
      expect(!!screen.queryByTestId('service-chanukahLights')).toBe(offset >= -1 && offset <= 7);
      for (const id of ['boreiNefashot', 'brachotSights', 'havdalah', 'birkatHalevana']) {
        expect(screen.getByTestId('service-' + id)).toBeTruthy();
      }
      expect(within(screen.getByTestId('service-havdalah')).getByText('For after Shabbat has ended.')).toBeTruthy();
      await view.unmount();
    }
  });

  it('offers the download while the siddur is not downloaded', async () => {
    useSiddur.setState({ status: 'none' });
    mockStore.stat.mockResolvedValue({ stored: 0, bytes: 0 });
    try {
      await render(<ServiceList now={ORDINARY} />);
      expect(await screen.findByTestId('siddur-download-button')).toHaveTextContent('Download siddur');
    } finally {
      mockStore.stat.mockResolvedValue({ stored: allRequests('ashkenaz').length, bytes: 1 });
    }
  });

  it("shows Ya'aleh V'Yavo only on Rosh Chodesh, marked as added today", async () => {
    expect(getSiddurFlags(ROSH_CHODESH, JERUSALEM, 'ashkenazi', 'shacharit').yaalehVeyavo).toBe(true);
    await renderReader(ROSH_CHODESH);
    expect(screen.getByTestId('amidahTempleService-3-insert')).toHaveTextContent(/Added today/);
    expect(screen.getByTestId('amidahTempleService-3-he')).toHaveTextContent('יַעֲלֶה וְיָבֹא');
    // Hallel (Hebrew only) is added today.
    expect(screen.getByTestId('section-hallel')).toHaveTextContent(/Added today/);
    expect(screen.getByTestId('section-hallel-no-english')).toBeTruthy();
    expect(screen.queryByTestId('hallel-1-en')).toBeNull();

    await screen.rerender(reader(ORDINARY));
    await textsLoaded();
    expect(screen.queryByTestId('amidahTempleService-3-he')).toBeNull();
    expect(screen.queryByTestId('amidahTempleService-4-he')).toBeNull();
    expect(screen.getByTestId('amidahTempleService-5-he')).toBeTruthy();
    expect(screen.queryByTestId('section-hallel')).toBeNull();
  });

  it('renders fixture segments with footnotes hidden behind a marker', async () => {
    await renderReader();
    const en = screen.getByTestId('amidah-1-en');
    expect(en).toHaveTextContent(/are You, Adonoy/);
    expect(en).not.toHaveTextContent(/eighteen/);
    await fireEvent.press(screen.getByTestId('amidah-1-en-footnote'));
    expect(screen.getByTestId('amidah-1-en')).toHaveTextContent(/eighteen/);
    expect(screen.getByTestId('jump-to-amidah')).toBeTruthy();
  });

  it('gives the section buttons a comfortable touch target', async () => {
    await renderReader();
    for (const id of ['jump-to-amidah', 'jump-shema']) {
      const chip = screen.getByTestId(id);
      expect(chip).toHaveStyle({ minHeight: 40, justifyContent: 'center' });
      expect(chip.props.hitSlop).toBe(6);
    }
  });

  it('jumps by starting the list at the section, and puts the earlier prayers back on request', async () => {
    await renderReader();
    expect(screen.getByTestId('section-modehAni')).toBeTruthy();
    expect(screen.queryByTestId('show-earlier')).toBeNull();
    await fireEvent.press(screen.getByTestId('jump-to-amidah'));
    expect(screen.queryByTestId('section-modehAni')).toBeNull();
    expect(screen.getByTestId('section-amidah')).toBeTruthy();
    expect(screen.getByTestId('amidah-1-en')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('show-earlier'));
    expect(await screen.findByTestId('section-modehAni')).toBeTruthy();
    expect(screen.getByTestId('section-amidah')).toBeTruthy();
    expect(screen.queryByTestId('show-earlier')).toBeNull();
    // Any section's button, earlier or later, starts the list there.
    await fireEvent.press(screen.getByTestId('jump-shema'));
    expect(screen.queryByTestId('section-amidah')).toBeTruthy();
    expect(screen.queryByTestId('section-modehAni')).toBeNull();
    expect(screen.getByTestId('section-shema')).toBeTruthy();
  });

  // Left on, the native list anchors to the pinned section header and pulls the view back.
  it('keeps the view in place only while the earlier prayers are put back', async () => {
    await renderReader();
    // Read on the native scroll view, where VirtualizedList adds 1 to the reader's
    // minIndexForVisible (0) to skip the list header.
    const anchor = () => screen.getByTestId('siddur-list').props.maintainVisibleContentPosition;
    expect(anchor()).toBeUndefined();
    await fireEvent.press(screen.getByTestId('jump-to-amidah'));
    expect(anchor()).toBeUndefined();
    await fireEvent.press(screen.getByTestId('show-earlier'));
    // The anchor (the first cell after the list header) is set before the sections go back in.
    expect(anchor()).toEqual({ minIndexForVisible: 1 });
    expect(await screen.findByTestId('section-modehAni')).toBeTruthy();
    expect(anchor()).toEqual({ minIndexForVisible: 1 });
    // Scrolling on turns it off again.
    await fireEvent(screen.getByTestId('siddur-list'), 'scrollBeginDrag');
    expect(anchor()).toBeUndefined();
    expect(screen.getByTestId('section-modehAni')).toBeTruthy();
  });

  it('keeps row keys when more texts arrive, and the no-location note in the list header', async () => {
    /** testIDs of the rendered rows, in order (each row's testIDs start with its key). */
    const rowIds = () => {
      const ids: string[] = [];
      const walk = (n: unknown): void => {
        if (!n || typeof n !== 'object') return;
        if (Array.isArray(n)) return n.forEach(walk);
        const node = n as { props?: { testID?: string }; children?: unknown };
        const id = node.props?.testID;
        if (id && /-(he|en)$/.test(id)) ids.push(id);
        walk(node.children);
      };
      walk(screen.toJSON());
      return ids;
    };
    // The Amidah's first blessing is still downloading at first.
    let stored = false;
    mockStore.has.mockImplementation(
      async (...args: unknown[]) => stored || !(args[0] as { ref: string }).ref.endsWith('Patriarchs'),
    );
    useSettings.setState({ location: null });
    try {
      await render(reader(ORDINARY));
      await waitFor(() => expect(screen.getByTestId('modehAni-1-he')).toBeTruthy());
      expect(screen.getAllByText(/will appear once it is downloaded/)).toHaveLength(1);
      // The no-location note scrolls away with the list header; the download banner never sits in it.
      expect(within(screen.getByTestId('siddur-list')).getByTestId('siddur-no-location')).toHaveTextContent(/location/i);
      expect(within(screen.getByTestId('siddur-list')).queryByTestId('siddur-download')).toBeNull();
      const before = rowIds();
      stored = true;
      await act(async () => useSiddur.setState({ progress: { done: 999, total: 999 } }));
      await textsLoaded();
      const after = rowIds();
      expect(after.some((id) => id.startsWith('amidah-'))).toBe(true);
      // Only the arrived section changes (its bowing note moves back into it from the next one).
      const others = (ids: string[]) => ids.filter((id) => !id.startsWith('amidah-') && !id.includes('-note-avot-'));
      expect(others(after)).toEqual(others(before));
    } finally {
      mockStore.has.mockImplementation(async () => true);
    }
  });

  it('shows the download banner above the list only once the download stays unfinished', async () => {
    await renderReader();
    // Opening re-checks the download: a quick downloading -> complete never shows the banner.
    await act(async () => useSiddur.setState({ status: 'downloading' }));
    await act(async () => useSiddur.setState({ status: 'complete' }));
    await act(() => new Promise((r) => setTimeout(r, BANNER_DELAY_MS + 100)));
    expect(screen.queryByTestId('siddur-download')).toBeNull();
    expect(screen.queryByTestId('siddur-status')).toBeNull();
    // A download that stays unfinished shows it, in the slot above the list.
    await act(async () => useSiddur.setState({ status: 'partial' }));
    expect(screen.queryByTestId('siddur-download')).toBeNull();
    await waitFor(() =>
      expect(within(screen.getByTestId('siddur-status')).getByTestId('siddur-download')).toBeTruthy(),
    );
    expect(within(screen.getByTestId('siddur-list')).queryByTestId('siddur-download')).toBeNull();
    await act(async () => useSiddur.setState({ status: 'complete' }));
    expect(screen.queryByTestId('siddur-download')).toBeNull();
  });

  it.each(['he', 'en', 'sideBySide', 'interlinear', 'koren'] as const)('renders the %s layout', async (layout) => {
    useTextStyle.setState({ layouts: { siddur: layout, tanakh: layout, books: layout } });
    await renderReader();
    const he = screen.queryByTestId('amidahTempleService-5-he');
    const en = screen.queryByTestId('amidahTempleService-5-en');
    expect(!!he).toBe(layout !== 'en');
    expect(!!en).toBe(layout !== 'he');
    expect(!!screen.queryByTestId('amidahTempleService-5-columns')).toBe(layout === 'sideBySide');
    if (layout === 'koren') expect(he).toHaveTextContent('וְתֶחֱזֶינָה עֵינֵינוּ');
  });

  it('switches to English instructions while keeping only Hebrew prayers', async () => {
    await renderReader();
    await act(() => useTextStyle.getState().setLayout('siddur', 'heEnInstructions'));
    expect(screen.queryByTestId('amidah-1-en')).toBeNull();
    expect(screen.getByTestId('amidah-1-he')).toBeTruthy();
    expect(screen.getByTestId('amidah-2-en')).toHaveTextContent('During the Ten Days of Penitence add:');
    expect(screen.getByTestId('amidah-2-en')).not.toHaveTextContent('Remember us');
    expect(screen.getByTestId('amidah-2-en')).toHaveStyle({ writingDirection: 'ltr', textAlign: 'left' });
    expect(screen.queryByTestId('amidah-note-avot-he')).toBeNull();
    expect(screen.getByTestId('amidah-note-avot-en')).toHaveTextContent(/bend your knees/);
    expect(screen.queryByText('May our eyes behold')).toBeNull();
  });

  it('normalises the Name by default', async () => {
    await renderReader();
    expect(screen.getByTestId('amidahTempleService-1-he')).toHaveTextContent(/יְהֹוָה/);
  });

  it('keeps the Kabbalistic Name when the option is on', async () => {
    useTextStyle.setState({ kabbalisticName: true });
    await renderReader();
    expect(screen.getByTestId('amidahTempleService-1-he')).toHaveTextContent(/יֹהֵוָהֵ/);
  });

  it('strips nikud when it is off', async () => {
    useTextStyle.setState({ nikud: false });
    await renderReader();
    expect(screen.getByTestId('amidahTempleService-5-he')).toHaveTextContent('ותחזינה עינינו');
  });

  it('shows the bowing note before the Amidah opens, with its source', async () => {
    await renderReader();
    const note = screen.getByTestId('amidah-note-avot-note');
    expect(within(note).getByTestId('amidah-note-avot-en')).toHaveTextContent(/bend your knees/);
    expect(within(note).getByTestId('amidah-note-avot-he')).toHaveTextContent(/כורעים/);
    // The source shows once, after both languages, left to right.
    expect(within(note).getAllByText(/113:7/)).toHaveLength(1);
    const source = within(note).getByTestId('amidah-note-avot-source');
    expect(source).toHaveStyle({ writingDirection: 'ltr' });
    expect(note.children.at(-1)).toBe(source);
    // Shown once per service, though every Amidah section here holds the same fixture text.
    expect(screen.getAllByTestId(/-note-avot-note$/)).toHaveLength(1);
  });

  it.each(['he', 'en'] as const)('shows the bowing note in the %s layout only in that language', async (layout) => {
    useTextStyle.setState({ layouts: { siddur: layout, tanakh: layout, books: layout } });
    await renderReader();
    expect(!!screen.queryByTestId('amidah-note-avot-he')).toBe(layout === 'he');
    expect(!!screen.queryByTestId('amidah-note-avot-en')).toBe(layout === 'en');
    expect(within(screen.getByTestId('amidah-note-avot-note')).getAllByText(/113:7/)).toHaveLength(1);
  });
});

describe('loadSection', () => {
  const asherYatzar = siddurContent('edot').services.asherYatzar.find((x) => x.id === 'asherYatzar')!;

  it('slices a segment ref from its downloaded node, and never fetches what is not stored', async () => {
    expect(asherYatzar.ref).toMatch(/ 5$/);
    const node = asherYatzar.ref.replace(/ 5$/, '');
    const store = {
      has: jest.fn(async (r: string | { ref: string }) => (typeof r === 'string' ? r : r.ref) === node),
      get: jest.fn(async () => ({ ref: node, he: ['a', 'b', 'c', 'd', 'e', 'f'], en: ['A', 'B', 'C', 'D', 'E', 'F'] })),
    };
    expect(await loadSection(store, 'edot', asherYatzar)).toEqual({ he: ['e'], en: ['E'] });
    store.has.mockResolvedValue(false);
    store.get.mockClear();
    expect(await loadSection(store, 'edot', asherYatzar)).toBeNull();
    expect(store.get).not.toHaveBeenCalled();
  });

  it('joins the leaves of a parent section in order, keeping Hebrew and English aligned', async () => {
    const shema = siddurContent('ashkenaz').services.maariv.find((x) => x.id === 'shema')!;
    expect(shema.refs).toHaveLength(7);
    const texts: Record<string, { he: string[]; en: string[] }> = {
      [shema.refs![0]]: { he: ['a1', 'a2'], en: ['A1'] },
      [shema.refs![1]]: { he: ['b1'], en: ['B1'] },
    };
    const store = {
      has: jest.fn(async (r: string | { ref: string }) => (typeof r === 'string' ? r : r.ref) in texts),
      get: jest.fn(async (ref: string) => ({ ref, ...texts[ref] })),
    };
    // Not every leaf is stored yet: nothing is shown.
    expect(await loadSection(store, 'ashkenaz', shema)).toBeNull();
    for (const ref of shema.refs!.slice(2)) texts[ref] = { he: ['x'], en: ['X'] };
    const joined = await loadSection(store, 'ashkenaz', shema);
    expect(joined?.he.slice(0, 4)).toEqual(['a1', 'a2', 'b1', 'x']);
    expect(joined?.en.slice(0, 4)).toEqual(['A1', '', 'B1', 'X']);
  });

  it("looks each leaf up in its own pinned versions (Hallel's opening blessing in Daat)", async () => {
    const hallel = siddurContent('ashkenaz').services.shacharit.find((x) => x.id === 'hallel')!;
    const reqs = allRequests('ashkenaz');
    const store = {
      has: jest.fn(async (r: { ref: string; versions: unknown }) =>
        reqs.some((q) => q.ref === r.ref && JSON.stringify(q.versions) === JSON.stringify(r.versions)),
      ),
      get: jest.fn(async (ref: string) => ({ ref, he: ['x'], en: [] })),
    };
    expect(await loadSection(store as never, 'ashkenaz', hallel)).not.toBeNull();
    const before = store.has.mock.calls.find(([r]) => r.ref.endsWith('Berakhah before the Hallel'))![0];
    expect(before.versions).toMatchObject({ he: 'Daat Siddur Ashkenaz' });
  });
});
