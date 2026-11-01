import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import LearnScreen from '../../app/(tabs)/learn';
import TorahFeedScreen from '../../app/torah';
import { setLanguage } from '../i18n';
import type { SefariaText } from '../services/sefaria';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useStreak } from '../state/streak';
import { useTanakh } from '../state/tanakh';
import { useTorahFeed } from '../state/torahFeed';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  usePathname: () => '/torah',
  Stack: { Screen: () => null },
}));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));
// This week is always Bereshit in these tests.
jest.mock('../lib/parsha', () => ({
  ...jest.requireActual('../lib/parsha'),
  getParshaWeek: () => ({ ids: ['Bereshit'], holiday: false, reading: null, start: new Date(2026, 9, 11), end: new Date(2026, 9, 17) }),
}));

/** Placeholder chapters: `n` verses, "he c:v" / "en c:v". */
const chapter = (c: number, n: number): SefariaText =>
  ({
    ref: `Genesis ${c}`,
    he: Array.from({ length: n }, (_, i) => `he ${c}:${i + 1}`),
    en: Array.from({ length: n }, (_, i) => `en ${c}:${i + 1}`),
  }) as SefariaText;

const texts = new Map<string, SefariaText>();
const mockStore = {
  get: jest.fn(async (ref: string) => {
    const text = texts.get(ref);
    if (!text) throw new Error('offline');
    return text;
  }),
  prefetch: jest.fn(async () => ({ ok: [], failed: [] })),
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const initial = {
  settings: useSettings.getState(),
  tanakh: useTanakh.getState(),
  progress: useProgress.getState(),
  streak: useStreak.getState(),
  feed: useTorahFeed.getState(),
};

beforeEach(async () => {
  useSettings.setState(initial.settings, true);
  useTanakh.setState(initial.tanakh, true);
  useProgress.setState(initial.progress, true);
  useStreak.setState(initial.streak, true);
  useTorahFeed.setState(initial.feed, true);
  texts.clear();
  texts.set('Genesis 1', chapter(1, 3));
  texts.set('Genesis 2', chapter(2, 4));
  texts.set('Genesis 3', chapter(3, 2));
  mockStore.get.mockClear();
  mockStore.prefetch.mockClear();
  await setLanguage('en');
});

/** Renders the feed and gives it a screen height, as onLayout would on a device. */
async function renderFeed() {
  await render(<TorahFeedScreen />);
  await act(async () => {});
  // The feed body is only there once loading hasn't failed.
  const body = screen.queryByTestId('torah-body');
  if (body) await fireEvent(body, 'layout', { nativeEvent: { layout: { height: 700, width: 400 } } });
  await act(async () => {});
}

/** Simulates a verse card coming on screen. */
async function show(key: string) {
  const list = screen.getByTestId('torah-feed');
  const item = (list.props.data as { key: string }[]).find((it) => it.key === key);
  expect(item).toBeDefined();
  await act(async () => list.props.onViewableItemsChanged({ viewableItems: [{ item, isViewable: true }] }));
}

it('starts at Genesis 1:1 with Hebrew and English on the card', async () => {
  await renderFeed();
  expect(mockStore.get).toHaveBeenCalledWith('Genesis 1', expect.anything());
  expect(screen.getByTestId('torah-verse-Genesis.1.1')).toBeTruthy();
  expect(screen.getByText('he 1:1')).toBeTruthy();
  expect(screen.getByText('en 1:1')).toBeTruthy();
  expect(screen.getByText('Genesis 1:1')).toBeTruthy();
  // The chapter after the loaded one is prefetched for offline swiping.
  expect(mockStore.prefetch).toHaveBeenCalledWith([{ ref: 'Genesis 2', versions: expect.anything() }]);
});

it('loads the next chapter as the end comes near and remembers the verse on screen', async () => {
  await renderFeed();
  await act(async () => screen.getByTestId('torah-feed').props.onEndReached());
  const keys = (screen.getByTestId('torah-feed').props.data as { key: string }[]).map((it) => it.key);
  expect(keys).toEqual(['Genesis.1.1', 'Genesis.1.2', 'Genesis.1.3', 'Genesis.2.1', 'Genesis.2.2', 'Genesis.2.3', 'Genesis.2.4']);
  await show('Genesis.2.2');
  expect(useTorahFeed.getState().position).toEqual({ book: 'Genesis', chapter: 2, verse: 2 });
});

it('marks a chapter read (XP once) when its last verse is reached', async () => {
  await renderFeed();
  const before = useProgress.getState().progress.xp;
  await show('Genesis.1.3');
  expect(useTanakh.getState().read.Genesis).toEqual([1]);
  const gained = useProgress.getState().progress.xp - before;
  expect(gained).toBeGreaterThan(0);
  await show('Genesis.1.3');
  expect(useProgress.getState().progress.xp - before).toBe(gained);
});

it('resumes at the saved verse and offers the chapter before', async () => {
  useTorahFeed.setState({ position: { book: 'Genesis', chapter: 2, verse: 3 } });
  await renderFeed();
  const list = screen.getByTestId('torah-feed');
  const keys = (list.props.data as { key: string }[]).map((it) => it.key);
  expect(keys[0]).toMatch(/^back\./);
  expect(list.props.initialScrollIndex).toBe(keys.indexOf('Genesis.2.3'));
  // The back card points to the chapter before (the list opens scrolled past it).
  const back = (list.props.data as { kind: string; to?: unknown }[])[0];
  expect(back).toMatchObject({ kind: 'back', to: { book: 'Genesis', chapter: 1 } });
});

it("switches to this week's parsha and stays inside its verses", async () => {
  await renderFeed();
  await fireEvent.press(screen.getByTestId('torah-mode-parsha'));
  await act(async () => {});
  await fireEvent(screen.getByTestId('torah-body'), 'layout', { nativeEvent: { layout: { height: 702, width: 400 } } });
  await act(async () => {});
  expect(useTorahFeed.getState().mode).toBe('parsha');
  expect(screen.getByTestId('torah-parsha-name').props.children).toContain('Bereshit');
  expect(screen.getByTestId('torah-verse-Genesis.1.1')).toBeTruthy();
  await show('Genesis.1.2');
  expect(useTorahFeed.getState().parsha?.position).toEqual({ book: 'Genesis', chapter: 1, verse: 2 });
  // The continue position is untouched by parsha mode.
  expect(useTorahFeed.getState().position).toEqual({ book: 'Genesis', chapter: 1, verse: 1 });
});

it('shows an offline message with a retry', async () => {
  texts.clear();
  await renderFeed();
  expect(screen.getByTestId('torah-error')).toBeTruthy();
  texts.set('Genesis 1', chapter(1, 3));
  await fireEvent.press(screen.getByTestId('torah-retry'));
  await act(async () => {});
  await fireEvent(screen.getByTestId('torah-body'), 'layout', { nativeEvent: { layout: { height: 703, width: 400 } } });
  await act(async () => {});
  expect(screen.getByTestId('torah-verse-Genesis.1.1')).toBeTruthy();
});

it('opens from the Learn tab', async () => {
  const push = jest.spyOn(router, 'push').mockImplementation(() => {});
  await render(<LearnScreen />);
  await fireEvent.press(screen.getByTestId('learn-torah-open'));
  expect(push).toHaveBeenCalledWith('/torah');
  push.mockRestore();
});

it('opens the AI insight for the chapter, clearly labelled', async () => {
  await renderFeed();
  await fireEvent.press(screen.getByTestId('torah-insight-Genesis.1.1'));
  expect(screen.getByTestId('torah-insight-sheet')).toBeTruthy();
  expect(screen.getByText('About Genesis 1')).toBeTruthy();
  expect(screen.getByTestId('torah-insight-ai').props.children).toMatch(/Written by AI/);
  await fireEvent.press(screen.getByTestId('torah-insight-close'));
  expect(screen.queryByTestId('torah-insight-sheet')).toBeNull();
});
