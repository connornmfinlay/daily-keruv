import { fireEvent, render, screen } from '@testing-library/react-native';
import { router, useLocalSearchParams } from 'expo-router';

import LearnScreen from '../../app/(tabs)/learn';
import TanakhBookScreen from '../../app/tanakh/[book]';
import TanakhChapterScreen from '../../app/tanakh/[book]/[chapter]';
import TanakhScreen from '../../app/tanakh/index';
import { TANAKH_VERSIONS } from '../content/tanakh';
import { setLanguage } from '../i18n';
import { XP_RULES } from '../lib/progress';
import type { SefariaText } from '../services/sefaria';
import { useProgress } from '../state/progress';
import { useSettings } from '../state/settings';
import { useStreak } from '../state/streak';
import { useTanakh } from '../state/tanakh';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  useLocalSearchParams: jest.fn(() => ({})),
  Stack: { Screen: () => null },
}));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));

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

const params = useLocalSearchParams as jest.Mock;
const initial = {
  settings: useSettings.getState(),
  tanakh: useTanakh.getState(),
  progress: useProgress.getState(),
  streak: useStreak.getState(),
};

let push: jest.SpyInstance;
let replace: jest.SpyInstance;

beforeEach(async () => {
  useSettings.setState(initial.settings, true);
  useTanakh.setState(initial.tanakh, true);
  useProgress.setState(initial.progress, true);
  useStreak.setState(initial.streak, true);
  texts.clear();
  mockStore.get.mockClear();
  mockStore.prefetch.mockClear();
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
  replace = jest.spyOn(router, 'replace').mockImplementation(() => {});
  await setLanguage('en');
});

afterEach(() => {
  push.mockRestore();
  replace.mockRestore();
});

describe('Learn tab Tanakh card', () => {
  it('browses, and continues the last chapter opened', async () => {
    useTanakh.setState({ last: { book: 'Exodus', chapter: 3 } });
    await render(<LearnScreen />);
    expect(screen.getByText('Continue: Exodus 3')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('learn-tanakh-continue'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'Exodus', chapter: '3' } });
    await fireEvent.press(screen.getByTestId('learn-tanakh-browse'));
    expect(push).toHaveBeenCalledWith('/tanakh');
  });

  it('shows only the browse button before any chapter is opened', async () => {
    await render(<LearnScreen />);
    expect(screen.queryByTestId('learn-tanakh-continue')).toBeNull();
    expect(screen.getByTestId('learn-tanakh-browse')).toBeTruthy();
  });
});

describe('Tanakh browse', () => {
  it('switches between Torah, Nevi\'im and Ketuvim and opens a book', async () => {
    useTanakh.setState({ read: { Genesis: [1, 2] } });
    await render(<TanakhScreen />);
    expect(screen.getByTestId('tanakh-book-Genesis')).toBeTruthy();
    expect(screen.getByText('2 of 50 chapters read')).toBeTruthy();
    expect(screen.queryByTestId('tanakh-book-Isaiah')).toBeNull();
    await fireEvent.press(screen.getByTestId('tanakh-switch-neviim'));
    expect(screen.getByTestId('tanakh-book-Isaiah')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('tanakh-switch-ketuvim'));
    await fireEvent.press(screen.getByTestId('tanakh-book-Ruth'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tanakh/[book]', params: { book: 'Ruth' } });
  });

  it('opens on the section of the last chapter read', async () => {
    useTanakh.setState({ last: { book: 'Psalms', chapter: 23 } });
    await render(<TanakhScreen />);
    expect(screen.getByTestId('tanakh-book-Psalms')).toBeTruthy();
  });

  it('shows the chapter grid with Hebrew letters in the Hebrew UI', async () => {
    await setLanguage('he');
    params.mockReturnValue({ book: 'Ruth' });
    useTanakh.setState({ read: { Ruth: [2] } });
    await render(<TanakhBookScreen />);
    expect(screen.getByText('ב')).toBeTruthy();
    expect(screen.getByTestId('tanakh-chapter-2').props.accessibilityState).toMatchObject({ checked: true });
    expect(screen.getByTestId('tanakh-chapter-1').props.accessibilityState).toMatchObject({ checked: false });
    await fireEvent.press(screen.getByTestId('tanakh-chapter-4'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'Ruth', chapter: '4' } });
  });
});

describe('Tanakh chapter reader', () => {
  beforeEach(() => {
    texts.set('Genesis 50', { he: ['פסוק ראשון', 'פסוק שני'], en: ['First verse', 'Second verse'] } as SefariaText);
    params.mockReturnValue({ book: 'Genesis', chapter: '50' });
  });

  it('renders the chapter with verse numbers and prefetches the next chapter', async () => {
    await render(<TanakhChapterScreen />);
    expect(await screen.findByText('First verse')).toBeTruthy();
    expect(mockStore.get).toHaveBeenCalledWith('Genesis 50', expect.objectContaining(TANAKH_VERSIONS));
    expect(screen.getAllByTestId('reading-label').map((n) => n.props.children)).toEqual(['1', '2']);
    expect(mockStore.prefetch).toHaveBeenCalledWith([{ ref: 'Exodus 1', versions: expect.objectContaining(TANAKH_VERSIONS) }]);
    expect(useTanakh.getState().last).toEqual({ book: 'Genesis', chapter: 50 });
  });

  it('marks as read once (no XP on re-marking) and updates the book ring', async () => {
    await render(<TanakhChapterScreen />);
    await screen.findByText('First verse');
    await fireEvent.press(screen.getByTestId('tanakh-mark-read'));
    expect(screen.getByTestId('tanakh-result').props.children).toBe(`+${XP_RULES.learningChunk} XP. Lovely work!`);
    await fireEvent.press(screen.getByTestId('tanakh-mark-read'));
    expect(screen.getByText(/Already read/)).toBeTruthy();
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.learningChunk);
    expect(useTanakh.getState().read).toEqual({ Genesis: [50] });

    params.mockReturnValue({ book: 'Genesis' });
    await render(<TanakhBookScreen />);
    expect(screen.getByText('1 of 50 chapters read')).toBeTruthy();
    expect(screen.getByText('2%')).toBeTruthy();
  });

  it('navigates across book boundaries', async () => {
    await render(<TanakhChapterScreen />);
    await fireEvent.press(screen.getByTestId('tanakh-next'));
    expect(replace).toHaveBeenCalledWith({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'Exodus', chapter: '1' } });
    await fireEvent.press(screen.getByTestId('tanakh-prev'));
    expect(replace).toHaveBeenCalledWith({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'Genesis', chapter: '49' } });
  });

  it('shows the offline message and retries', async () => {
    params.mockReturnValue({ book: 'Genesis', chapter: '1' });
    await render(<TanakhChapterScreen />);
    expect(await screen.findByTestId('tanakh-error')).toBeTruthy();
    texts.set('Genesis 1', { he: ['בראשית'], en: ['In the beginning'] } as SefariaText);
    await fireEvent.press(screen.getByTestId('tanakh-retry'));
    expect(await screen.findByText('In the beginning')).toBeTruthy();
  });

  it('shows not found for an invalid chapter', async () => {
    params.mockReturnValue({ book: 'Ruth', chapter: '9' });
    await render(<TanakhChapterScreen />);
    expect(screen.getByText('This book could not be found.')).toBeTruthy();
  });
});
