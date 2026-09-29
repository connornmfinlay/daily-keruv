import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { ScrollView, StyleSheet } from 'react-native';

import LearnScreen from '../../app/(tabs)/learn';
import NotesScreen from '../../app/notes';
import { BookReader } from '../components/learn/BookReader';
import { ReadingText } from '../components/learn/ReadingText';
import { bookUnits, findBook } from '../content/books';
import { setLanguage } from '../i18n';
import { tanakhHighlightBookId, type Highlight } from '../lib/highlights';
import type { SefariaText } from '../services/sefaria';
import { useHighlights } from '../state/highlights';
import { useSettings } from '../state/settings';
import { useTextStyle } from '../state/textStyle';
import { highlightTint } from '../theme/highlightColors';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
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
  has: jest.fn(async (req: { ref: string }) => texts.has(req.ref)),
  prefetch: jest.fn(async () => ({ ok: [], failed: [] })),
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const initial = {
  settings: useSettings.getState(),
  highlights: useHighlights.getState(),
  textStyle: useTextStyle.getState(),
};

let push: jest.SpyInstance;

beforeEach(async () => {
  useSettings.setState(initial.settings, true);
  useHighlights.setState(initial.highlights, true);
  useTextStyle.setState(initial.textStyle, true);
  texts.clear();
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
  await setLanguage('en');
});

afterEach(() => push.mockRestore());

const HE = ['בְּרֵאשִׁית בָּרָא אֱלֹהִים', 'וְהָאָרֶץ הָיְתָה תֹהוּ'];
const EN = ['In the beginning God created', 'Now the earth was unformed'];
const base = { ref: 'Genesis 1', segmentOffset: 0, bookId: tanakhHighlightBookId('Genesis') };
const bg = (id: string) => StyleSheet.flatten(screen.getByTestId(id).props.style)?.backgroundColor;

const saved = (over: Partial<Highlight> = {}): Highlight => ({
  id: 'h1',
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 1, end: 2, quote: 'the beginning' },
  color: 'blue',
  bookId: base.bookId,
  createdAt: 1,
  updatedAt: 1,
  shared: false,
  ...over,
});

describe('highlighting in a reader', () => {
  it('selects a range, picks a colour and saves the anchor', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    expect(screen.queryByTestId('highlight-bar')).toBeNull();
    await fireEvent(screen.getByTestId('word-0-he-0'), 'longPress');
    expect(screen.getByTestId('highlight-bar')).toBeTruthy();
    expect(screen.getByTestId('highlight-hint')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('word-0-he-1'));
    await fireEvent.press(screen.getByTestId('highlight-color-green'));
    const [h] = useHighlights.getState().highlights;
    expect(h).toMatchObject({
      color: 'green',
      bookId: 'tanakh:Genesis',
      anchor: { ref: 'Genesis 1', segment: 0, lang: 'he', start: 0, end: 1, quote: 'בראשית ברא' },
    });
    expect(screen.queryByTestId('highlight-bar')).toBeNull();
    expect(bg('word-0-he-1')).toBe(highlightTint('green', 'light'));
    expect(bg('word-0-he-2')).toBeUndefined();
  });

  it('does not select across segments, and says so', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={{ ...base, segmentOffset: 3 }} />);
    await fireEvent(screen.getByTestId('word-3-en-4'), 'longPress');
    await fireEvent.press(screen.getByTestId('word-4-en-0'));
    expect(screen.getByText(/stays within one verse/)).toBeTruthy();
    await fireEvent.press(screen.getByTestId('highlight-cancel'));
    expect(screen.queryByTestId('highlight-bar')).toBeNull();
    expect(useHighlights.getState().highlights).toEqual([]);
  });

  it('adds a note to one word, then edits and deletes it from the marker', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await fireEvent(screen.getByTestId('word-1-en-1'), 'longPress');
    await fireEvent.press(screen.getByTestId('word-1-en-1'));
    await fireEvent.press(screen.getByTestId('highlight-add-note'));
    expect(screen.getByTestId('note-sheet-quote').props.children).toBe('the');
    await fireEvent.changeText(screen.getByTestId('note-input'), '  Hayah: it became  ');
    await fireEvent.press(screen.getByTestId('note-save'));
    const [h] = useHighlights.getState().highlights;
    expect(h).toMatchObject({ color: 'gold', note: 'Hayah: it became', anchor: { segment: 1, lang: 'en', start: 1, end: 1 } });

    await fireEvent.press(screen.getByTestId(`note-marker-${h.id}`));
    expect(screen.getByTestId('note-input').props.value).toBe('Hayah: it became');
    await fireEvent.press(screen.getByTestId('note-color-blue'));
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(useHighlights.getState().highlights[0]).toMatchObject({ color: 'blue', note: 'Hayah: it became' });

    await fireEvent.press(screen.getByTestId('word-1-en-1'));
    await fireEvent.press(screen.getByTestId('note-delete'));
    expect(useHighlights.getState().highlights).toEqual([]);
  });

  it('paints a saved highlight, following its words when the text moved', async () => {
    useHighlights.setState({ highlights: [saved({ anchor: { ...saved().anchor, start: 0, end: 1 } })] });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    expect(bg('word-0-en-0')).toBeUndefined();
    expect(bg('word-0-en-1')).toBe(highlightTint('blue', 'light'));
    expect(bg('word-0-en-2')).toBe(highlightTint('blue', 'light'));
    expect(screen.queryByTestId('note-marker-h1')).toBeNull();
  });

  it('keeps no word targets without an anchor base', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" />);
    expect(screen.queryByTestId('word-0-he-0')).toBeNull();
  });

  it('highlights inside a Rema gloss in the book reader', async () => {
    const sa = findBook('shulchan-aruch-oc')!;
    const units = bookUnits(sa);
    texts.set(units[0].ref, { ref: 'x', he: ['יתגבר כארי. הגה: ועל כל פנים'], en: ['Rise. REMA: At least'] });
    useSettings.setState({ tradition: 'ashkenazi' });
    await render(<BookReader book={sa} units={units} />);
    await screen.findByTestId('reader-chunk');
    expect(screen.getAllByTestId('rema-gloss')).toHaveLength(2);
    // Word indexes run on through the gloss: "יתגבר כארי." then "הגה: ועל כל פנים".
    await fireEvent(screen.getByTestId('word-0-he-3'), 'longPress');
    await fireEvent.press(screen.getByTestId('word-0-he-5'));
    await fireEvent.press(screen.getByTestId('highlight-color-gold'));
    expect(useHighlights.getState().highlights[0]).toMatchObject({
      bookId: 'shulchan-aruch-oc',
      anchor: { ref: units[0].ref, segment: 0, start: 3, end: 5, quote: 'ועל כל פנים' },
    });
  });
});

it('opens the book reader at a note\'s place without moving progress', async () => {
  const mb = findBook('mishnah-berurah')!;
  const units = bookUnits(mb);
  const seg = (w: string) => Array.from({ length: 130 }, () => w).join(' ');
  texts.set(units[2].ref, { ref: 'x', he: [seg('אלף'), seg('בית'), seg('גימל')], en: [] });
  await render(<BookReader book={mb} units={units} focus={{ ref: units[2].ref, segment: 1 }} />);
  expect((await screen.findByTestId('reader-chunk')).props.children).toBe('Part 2 of 3');
  expect(screen.getByTestId('word-1-he-0')).toBeTruthy();
});

it('scrolls the book reader to a note\'s segment and pulses it', async () => {
  const scrollTo = (ScrollView.prototype as unknown as { scrollTo: jest.Mock }).scrollTo;
  scrollTo.mockClear();
  const mb = findBook('mishnah-berurah')!;
  const units = bookUnits(mb);
  const seg = (w: string) => Array.from({ length: 130 }, () => w).join(' ');
  texts.set(units[2].ref, { ref: 'x', he: [seg('אלף'), seg('בית'), seg('גימל')], en: [] });
  useHighlights.setState({
    highlights: [saved({
      id: 'h9', bookId: mb.id, color: 'green',
      anchor: { ref: units[2].ref, segment: 1, lang: 'he', start: 0, end: 1, quote: 'בית בית' },
    })],
  });
  await render(<BookReader book={mb} units={units} focus={{ ref: units[2].ref, segment: 1, highlightId: 'h9' }} />);
  await screen.findByTestId('reader-chunk');
  const layout = (id: string, y: number) =>
    fireEvent(screen.getByTestId(id), 'layout', { nativeEvent: { layout: { x: 0, y, width: 300, height: 50 } } });
  await layout('reader-body', 60);
  await layout('reading-text', 30);
  await layout('reading-focus', 0);
  expect(scrollTo).toHaveBeenLastCalledWith({ y: 60 + 30 + 0 - 16, animated: true });
  expect(StyleSheet.flatten(screen.getByTestId('word-1-he-0').props.style)).toMatchObject({ textShadowRadius: 8 });
  // The glow ends after about 1.5 s.
  await act(() => new Promise((r) => setTimeout(r, 1600)));
  expect(StyleSheet.flatten(screen.getByTestId('word-1-he-0').props.style)?.textShadowRadius).toBeUndefined();
  expect(StyleSheet.flatten(screen.getByTestId('word-1-he-2').props.style)?.textShadowRadius).toBeUndefined();
});

describe('notes screen', () => {
  it('is linked from the Learn tab', async () => {
    useHighlights.setState({ highlights: [saved()] });
    await render(<LearnScreen />);
    expect(screen.getByText('Highlights and notes: 1')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('learn-notes-open'));
    expect(push).toHaveBeenCalledWith('/notes');
  });

  it('explains how to highlight when there are none', async () => {
    await render(<NotesScreen />);
    expect(screen.getByTestId('notes-empty')).toBeTruthy();
    expect(screen.getByText(/long-press a word/)).toBeTruthy();
  });

  it('groups by book, searches, navigates and marks changed text', async () => {
    const talmud = bookUnits(findBook('talmud')!)[0];
    texts.set('Genesis 1', { ref: 'Genesis 1', he: HE, en: ['In the start God made'] });
    useHighlights.setState({
      highlights: [
        saved({ note: 'First words' }),
        saved({
          id: 'h2', bookId: 'talmud', createdAt: 5, color: 'gold',
          anchor: { ref: talmud.ref, segment: 2, lang: 'he', start: 0, end: 0, quote: 'מאימתי' },
        }),
      ],
    });
    await render(<NotesScreen />);
    expect(screen.getByTestId('notes-group-talmud')).toBeTruthy();
    expect(screen.getByTestId('notes-group-tanakh:Genesis')).toBeTruthy();
    expect(screen.getByText('Genesis')).toBeTruthy();
    expect(screen.getByText('First words')).toBeTruthy();
    expect(await screen.findByTestId('notes-orphan-h1')).toBeTruthy();
    expect(screen.queryByTestId('notes-orphan-h2')).toBeNull();

    await fireEvent.changeText(screen.getByTestId('notes-search'), 'first');
    expect(screen.queryByTestId('notes-item-h2')).toBeNull();
    await fireEvent.press(screen.getByTestId('notes-item-h1'));
    expect(push).toHaveBeenCalledWith({ pathname: '/tanakh/[book]/[chapter]', params: { book: 'Genesis', chapter: '1', seg: '0', hl: 'h1' } });

    await fireEvent.changeText(screen.getByTestId('notes-search'), 'nothing like this');
    expect(screen.getByTestId('notes-no-match')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('notes-search'), '');
    await fireEvent.press(screen.getByTestId('notes-item-h2'));
    expect(push).toHaveBeenLastCalledWith({
      pathname: '/learn/[bookId]',
      params: { bookId: 'talmud', at: talmud.ref, seg: '2', hl: 'h2' },
    });
  });
});
