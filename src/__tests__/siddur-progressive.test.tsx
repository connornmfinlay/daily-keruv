import { act, fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { readFileSync } from 'fs';
import { join } from 'path';
import { ScrollView } from 'react-native';

import { SiddurReader } from '../components/siddur/SiddurReader';
import { nearEnd, pinnedSection } from '../components/siddur/useProgressiveSections';
import { setLanguage } from '../i18n';
import { allRequests } from '../lib/siddur';
import fixture from '../lib/__tests__/fixtures/sefaria-sample-ashkenaz.json';
import { useSettings } from '../state/settings';
import { useSiddur } from '../state/siddur';

// Task 101: the reader is a plain ScrollView that mounts sections progressively and never
// unmounts them, so nothing above the viewport changes height by itself.

jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

const version = (lang: string) => fixture.versions.find((v) => v.language === lang)!.text;
const FIXTURE = { he: version('he'), en: version('en') };
const mockStore = {
  has: jest.fn(async () => true),
  get: jest.fn(async (ref: string) => ({ ref, ...FIXTURE })),
  stat: jest.fn(async () => ({ stored: allRequests('ashkenaz').length, bytes: 1 })),
  pin: jest.fn(async () => {}),
  unpin: jest.fn(async () => {}),
  isRestNow: () => false,
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

/** Renders of each row, counted by row key. */
const mockRenders = new Map<string, number>();
jest.mock('../components/siddur/SiddurRowView', () => {
  const actual = jest.requireActual('../components/siddur/SiddurRowView');
  const { createElement } = jest.requireActual('react');
  return {
    ...actual,
    // Not memoised itself: it re-renders whenever its section does.
    SiddurRowView: (props: { row: { key: string } }) => {
      mockRenders.set(props.row.key, (mockRenders.get(props.row.key) ?? 0) + 1);
      return createElement(actual.SiddurRowView, props);
    },
  };
});

const JERUSALEM = { name: 'Jerusalem', latitude: 31.7781, longitude: 35.2354, timeZone: 'Asia/Jerusalem', israel: true };
const ORDINARY = new Date('2026-10-20T06:00:00Z');
const scrollTo = (ScrollView as unknown as { prototype: { scrollTo: jest.Mock } }).prototype.scrollTo;

/** Shacharit's section blocks, in order. */
const blocks = () =>
  screen.queryAllByTestId(/^section-block-/).map((n) => String(n.props.testID).replace('section-block-', ''));

/** Scroll the reader to near the end of what is mounted. */
const scrollNearEnd = () =>
  fireEvent.scroll(screen.getByTestId('siddur-list'), {
    nativeEvent: {
      contentOffset: { y: 1500 },
      layoutMeasurement: { height: 800, width: 400 },
      contentSize: { height: 2500, width: 400 },
    },
  });

async function open(initialSections: number) {
  await render(<SiddurReader service="shacharit" now={ORDINARY} initialSections={initialSections} />);
  await waitFor(() => expect(screen.queryByText(/will appear once it is downloaded/)).toBeNull());
}

describe('Siddur reader: progressive sections', () => {
  beforeEach(async () => {
    useSettings.setState({ location: JERUSALEM, tradition: 'ashkenazi' });
    useSiddur.setState({ nusach: 'ashkenaz', status: 'complete', lastError: null });
    await setLanguage('en');
    mockRenders.clear();
    scrollTo.mockClear();
  });

  it('is not a virtualised list', async () => {
    await open(2);
    const source = readFileSync(join(__dirname, '../components/siddur/SiddurReader.tsx'), 'utf8');
    expect(source).not.toMatch(/\b(SectionList|FlatList|VirtualizedList)\b/);
    expect(screen.getByTestId('siddur-list').type).toBe('RCTScrollView');
    // Scrolling far down unmounts nothing above.
    const mounted = blocks();
    await fireEvent.scroll(screen.getByTestId('siddur-list'), {
      nativeEvent: {
        contentOffset: { y: 90000 },
        layoutMeasurement: { height: 800, width: 400 },
        contentSize: { height: 100000, width: 400 },
      },
    });
    expect(blocks()).toEqual(mounted);
  });

  it('mounts the first sections, then appends more near the end without re-rendering earlier rows', async () => {
    await open(2);
    const first = blocks();
    expect(first).toHaveLength(2);
    // No "Prayed" button until the whole service is mounted.
    expect(screen.queryByTestId('prayed-mark')).toBeNull();
    const row = screen.getByTestId('modehAni-1-he');
    const before = new Map(mockRenders);
    expect(before.size).toBeGreaterThan(0);

    await scrollNearEnd();
    const after = blocks();
    expect(after.length).toBeGreaterThan(2);
    expect(after.slice(0, 2)).toEqual(first);
    // The earlier rows are neither re-rendered nor re-mounted.
    for (const [key, n] of before) expect(mockRenders.get(key)).toBe(n);
    expect(screen.getByTestId('modehAni-1-he')).toBe(row);
    // Far from the end, nothing more is mounted.
    await fireEvent.scroll(screen.getByTestId('siddur-list'), {
      nativeEvent: {
        contentOffset: { y: 0 },
        layoutMeasurement: { height: 800, width: 400 },
        contentSize: { height: 100000, width: 400 },
      },
    });
    expect(blocks()).toEqual(after);
  });

  it("jumps by mounting up to the section and scrolling to its measured top", async () => {
    await open(2);
    expect(screen.queryByTestId('section-amidah')).toBeNull();
    await fireEvent.press(screen.getByTestId('jump-to-amidah'));
    // Mounted (with the sections before it kept), but not scrolled until it is laid out.
    expect(screen.getByTestId('section-amidah')).toBeTruthy();
    expect(blocks()[0]).toBe('modehAni');
    expect(scrollTo).not.toHaveBeenCalled();
    await act(async () => {
      fireEvent(screen.getByTestId('section-block-amidah'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 4321, width: 400, height: 900 } },
      });
    });
    expect(scrollTo).toHaveBeenCalledWith({ y: 4321, animated: false });
    // A section already laid out scrolls at once.
    scrollTo.mockClear();
    await act(async () => {
      fireEvent(screen.getByTestId('section-block-modehAni'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 40, width: 400, height: 300 } },
      });
    });
    expect(scrollTo).not.toHaveBeenCalled();
    await fireEvent.press(screen.getByTestId('jump-modehAni'));
    expect(scrollTo).toHaveBeenCalledWith({ y: 40, animated: false });
  });

  it('pins the current section title over the text once its heading scrolls away', async () => {
    await open(1000);
    expect(screen.queryByTestId('siddur-current-section')).toBeNull();
    await act(async () => {
      fireEvent(screen.getByTestId('section-block-modehAni'), 'layout', {
        nativeEvent: { layout: { x: 0, y: 40, width: 400, height: 300 } },
      });
    });
    await fireEvent.scroll(screen.getByTestId('siddur-list'), {
      nativeEvent: {
        contentOffset: { y: 120 },
        layoutMeasurement: { height: 800, width: 400 },
        contentSize: { height: 100000, width: 400 },
      },
    });
    expect(screen.getByTestId('siddur-current-section')).toBeTruthy();
    expect(screen.getByTestId('current-section-modehAni')).toBeTruthy();
    // It sits over the text without taking its taps.
    expect(screen.getByTestId('siddur-current-section').props.pointerEvents).toBe('none');
  });

  it('pins the section scrolled to exactly, and gets out of the way of the next heading', async () => {
    await open(1000);
    const [first, second] = blocks();
    const lay = async (testID: string, y: number, height: number) =>
      act(async () => {
        fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y, width: 400, height } } });
      });
    const scrollAt = (y: number) =>
      fireEvent.scroll(screen.getByTestId('siddur-list'), {
        nativeEvent: {
          contentOffset: { y },
          layoutMeasurement: { height: 800, width: 400 },
          contentSize: { height: 100000, width: 400 },
        },
      });
    await lay(`section-block-${first}`, 40, 460);
    await lay(`section-block-${second}`, 500, 900);
    // Where a jump lands: exactly at the section's top, a little rounding included.
    await scrollAt(500);
    expect(screen.getByTestId(`current-section-${second}`)).toBeTruthy();
    await scrollAt(499.5);
    expect(screen.getByTestId(`current-section-${second}`)).toBeTruthy();
    // The bar is 60 tall: while the next heading is within 60 of the top, no old title covers it.
    await scrollAt(300);
    await lay('siddur-current-section', 0, 60);
    expect(screen.getByTestId(`current-section-${first}`)).toBeTruthy();
    await scrollAt(460);
    expect(screen.queryByTestId('siddur-current-section')).toBeNull();
    await scrollAt(430);
    expect(screen.getByTestId(`current-section-${first}`)).toBeTruthy();
  });

  it('fills the first screens when the scroll view is laid out after the content size', async () => {
    await open(2);
    const list = () => screen.getByTestId('siddur-list');
    // Short content first, before the scroll view knows its own height: nothing to compare yet.
    await fireEvent(list(), 'contentSizeChange', 400, 300);
    expect(blocks()).toHaveLength(2);
    // Its layout arrives: the content is shorter than the screens to fill, so more sections mount.
    await fireEvent(list(), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 400, height: 800 } } });
    expect(blocks().length).toBeGreaterThan(2);
    // While the content stays short, each new size mounts more, up to the whole service.
    for (let i = 0; i < 50 && !screen.queryByTestId('prayed-mark'); i++) {
      await fireEvent(list(), 'contentSizeChange', 400, 300 + i);
    }
    expect(screen.getByTestId('prayed-mark')).toBeTruthy();
  });
});

describe('pinnedSection', () => {
  it('pins the last section at or above the offset, none before the first or near the next heading', () => {
    const tops = [40, 500, 1400, undefined];
    expect(pinnedSection(tops, 0, 60)).toBeNull();
    expect(pinnedSection(tops, 40, 60)).toBe(0);
    expect(pinnedSection(tops, 499.2, 60)).toBe(1);
    expect(pinnedSection(tops, 1000, 60)).toBe(1);
    expect(pinnedSection(tops, 1350, 60)).toBeNull();
    expect(pinnedSection(tops, 5000, 60)).toBe(2);
  });
});

describe('nearEnd', () => {
  it('is true within two screens of the end', () => {
    expect(nearEnd({ offset: 1500, viewport: 800, content: 2500 })).toBe(true);
    expect(nearEnd({ offset: 0, viewport: 800, content: 5000 })).toBe(false);
    expect(nearEnd({ offset: 0, viewport: 0, content: 0 })).toBe(false);
  });
});
