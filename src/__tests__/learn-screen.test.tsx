import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';

import LearnScreen from '../../app/(tabs)/learn';
import { BookReader } from '../components/learn/BookReader';
import { bookUnits, findBook, parshaBook } from '../content/books';
import { setLanguage } from '../i18n';
import { XP_RULES } from '../lib/progress';
import type { SefariaText } from '../services/sefaria';
import { useProgress } from '../state/progress';
import { useReading } from '../state/reading';
import { useSettings } from '../state/settings';
import { useStreak } from '../state/streak';
import { useTextStyle } from '../state/textStyle';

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

const words = (n: number, w = 'מילה') => Array.from({ length: n }, () => w).join(' ');
const initial = {
  settings: useSettings.getState(),
  reading: useReading.getState(),
  progress: useProgress.getState(),
  streak: useStreak.getState(),
  textStyle: useTextStyle.getState(),
};

beforeEach(async () => {
  useSettings.setState(initial.settings, true);
  useReading.setState(initial.reading, true);
  useProgress.setState(initial.progress, true);
  useStreak.setState(initial.streak, true);
  useTextStyle.setState(initial.textStyle, true);
  texts.clear();
  mockStore.get.mockClear();
  mockStore.prefetch.mockClear();
  await setLanguage('en');
});

const mb = findBook('mishnah-berurah')!;
const mbUnits = bookUnits(mb);

describe('Learn tab', () => {
  it('lists the books for the tradition with progress rings', async () => {
    useSettings.setState({ tradition: 'sephardi' });
    await render(<LearnScreen />);
    expect(screen.getByTestId('learn-book-talmud')).toBeTruthy();
    expect(screen.getByTestId('learn-book-shulchan-aruch-oc')).toBeTruthy();
    expect(screen.queryByTestId('learn-book-mishnah-berurah')).toBeNull();
    expect(screen.getByTestId('learn-ring-shulchan-aruch-oc')).toBeTruthy();
    expect(screen.getByText(/Choose a book/)).toBeTruthy();
  });

  it('continues the last book and toggles Daf Yomi', async () => {
    const push = jest.spyOn(router, 'push').mockImplementation(() => {});
    useSettings.setState({ tradition: 'ashkenazi' });
    useReading.setState({ lastBookId: 'mishnah-berurah', positions: { 'mishnah-berurah': { unitIndex: 1, chunkIndex: 0 } } });
    await render(<LearnScreen />);
    expect(screen.getAllByText(mbUnits[1].labelEn).length).toBeGreaterThan(0);
    await fireEvent.press(screen.getByTestId('learn-continue'));
    expect(push).toHaveBeenCalledWith({ pathname: '/learn/[bookId]', params: { bookId: 'mishnah-berurah' } });
    await fireEvent(screen.getByTestId('learn-daf-yomi-toggle'), 'valueChange', true);
    expect(useReading.getState().dafYomi).toBe(true);
    expect(screen.getByText(/Today's daf:/)).toBeTruthy();
    push.mockRestore();
  });
});

describe('BookReader', () => {
  it.each(['he', 'heEnInstructions'] as const)('shows Hebrew only with %s layout', async (layout) => {
    useTextStyle.setState({ layouts: { siddur: layout, tanakh: layout, books: layout } });
    const { book, units } = parshaBook('Exodus 18:1-20:23');
    texts.set(units[0].ref, { ref: 'x', he: ['וַיִּשְׁמַע יִתְרוֹ'], en: ['Jethro heard'] });
    await render(<BookReader book={book} units={units} />);
    expect(await screen.findByText('וַיִּשְׁמַע יִתְרוֹ')).toBeTruthy();
    expect(screen.queryByText('Jethro heard')).toBeNull();
  });

  it.each(['he', 'heEnInstructions'] as const)('falls back to English with %s layout when Hebrew is absent', async (layout) => {
    useTextStyle.setState({ layouts: { siddur: layout, tanakh: layout, books: layout } });
    const { book, units } = parshaBook('Exodus 18:1-20:23');
    texts.set(units[0].ref, { ref: 'x', he: [], en: ['Jethro heard'] });
    await render(<BookReader book={book} units={units} />);
    expect(await screen.findByText('Jethro heard')).toBeTruthy();
  });

  it('shows a chunk, awards XP once per chunk and counts the day', async () => {
    texts.set(mbUnits[0].ref, { ref: 'x', he: [words(150), words(150)], en: ['one', 'two'] });
    await render(<BookReader book={mb} units={mbUnits} />);
    expect(await screen.findByTestId('reader-chunk')).toHaveTextContent(/Part 1 of 2/);
    // Mishnah Berurah has no free English: only Hebrew is shown.
    expect(screen.getByText(/Hebrew only/)).toBeTruthy();
    expect(screen.queryByText('one')).toBeNull();
    expect(useReading.getState().lastBookId).toBe('mishnah-berurah');

    await fireEvent.press(screen.getByTestId('reader-done'));
    expect(screen.getByTestId('reader-result')).toHaveTextContent(new RegExp(`\\+${XP_RULES.learningChunk} XP`));
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.learningChunk);
    expect(useStreak.getState().current).toBe(1);
    expect(screen.getByTestId('reader-chunk')).toHaveTextContent(/Part 2 of 2/);

    // Reading the same chunk again gives no more XP.
    await act(async () => useReading.setState({ positions: { 'mishnah-berurah': { unitIndex: 0, chunkIndex: 0 } } }));
    await fireEvent.press(screen.getByTestId('reader-done'));
    expect(screen.getByTestId('reader-result')).toHaveTextContent(/Already read/);
    expect(useProgress.getState().progress.xp).toBe(XP_RULES.learningChunk);
  });

  it('prefetches the units the next 3 chunks need', async () => {
    texts.set(mbUnits[0].ref, { ref: 'x', he: [words(150)], en: [] });
    await render(<BookReader book={mb} units={mbUnits} />);
    await screen.findByTestId('reader-chunk');
    expect(mockStore.prefetch).toHaveBeenCalledWith(
      [1, 2, 3].map((i) => ({ ref: mbUnits[i].ref, versions: mbUnits[i].versions })),
    );
  });

  it('hides the Rema for Sephardi and marks it for Ashkenazi', async () => {
    const sa = findBook('shulchan-aruch-oc')!;
    const units = bookUnits(sa);
    texts.set(units[0].ref, { ref: 'x', he: ['יתגבר כארי. הגה: ועל כל פנים'], en: ['Rise. REMA: At least'] });
    useSettings.setState({ tradition: 'sephardi' });
    const view = await render(<BookReader book={sa} units={units} />);
    await screen.findByTestId('reader-chunk');
    expect(screen.queryByTestId('rema-gloss')).toBeNull();
    expect(screen.getByText('Rise.')).toBeTruthy();
    await view.unmount();

    useSettings.setState({ tradition: 'ashkenazi' });
    await render(<BookReader book={sa} units={units} />);
    await screen.findByTestId('reader-chunk');
    expect(screen.getAllByTestId('rema-gloss')).toHaveLength(2);
  });

  it('explains when a text is not downloaded and offline', async () => {
    await render(<BookReader book={mb} units={mbUnits} />);
    expect(await screen.findByTestId('reader-error')).toBeTruthy();
  });

  it('reads a Torah portion ref with English', async () => {
    const { book, units } = parshaBook('Exodus 18:1-20:23');
    texts.set('Exodus 18:1-20:23', { ref: 'x', he: ['וַיִּשְׁמַע יִתְרוֹ'], en: ['Jethro heard'] });
    await render(<BookReader book={book} units={units} progressId="parsha:Exodus 18:1-20:23" />);
    expect(await screen.findByText('Jethro heard')).toBeTruthy();
    expect(useReading.getState().lastBookId).toBeNull();
  });
});
