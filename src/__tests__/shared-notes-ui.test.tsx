import { fireEvent, render, screen } from '@testing-library/react-native';
import { router } from 'expo-router';
import { StyleSheet } from 'react-native';

import NotesScreen from '../../app/notes';
import { ReadingText } from '../components/learn/ReadingText';
import { setLanguage } from '../i18n';
import { tanakhHighlightBookId } from '../lib/highlights';
import { audienceOf, type SharedNote } from '../lib/sharedNotes';
import { useHighlights } from '../state/highlights';
import { usePartner } from '../state/partner';
import { useFriends } from '../state/friends';
import { usePartnerNotes } from '../state/sharedNotes';
import { useSettings } from '../state/settings';
import { useTextStyle } from '../state/textStyle';
import { highlightSwatch } from '../theme/highlightColors';

jest.mock('expo-router', () => ({
  ...jest.requireActual('expo-router'),
  Stack: { Screen: () => null },
}));
jest.mock('../services/fonts', () => ({ ensureFont: jest.fn(async () => 'ready') }));
const mockStore = {
  get: jest.fn(async () => {
    throw new Error('offline');
  }),
  has: jest.fn(async () => false),
  prefetch: jest.fn(async () => ({ ok: [], failed: [] })),
};
jest.mock('../state/textStore', () => ({ getTextStore: () => mockStore }));

const initial = {
  settings: useSettings.getState(),
  highlights: useHighlights.getState(),
  textStyle: useTextStyle.getState(),
  partner: usePartner.getState(),
  friends: useFriends.getState(),
};

let push: jest.SpyInstance;

beforeEach(async () => {
  useSettings.setState(initial.settings, true);
  useHighlights.setState(initial.highlights, true);
  useTextStyle.setState(initial.textStyle, true);
  usePartner.setState(initial.partner, true);
  useFriends.setState(initial.friends, true);
  usePartnerNotes.setState({ notes: [] });
  push = jest.spyOn(router, 'push').mockImplementation(() => {});
  await setLanguage('en');
});

afterEach(() => push.mockRestore());

const HE = ['בְּרֵאשִׁית בָּרָא אֱלֹהִים'];
const EN = ['In the beginning God created'];
const base = { ref: 'Genesis 1', segmentOffset: 0, bookId: tanakhHighlightBookId('Genesis') };

const theirs: SharedNote = {
  id: '00000000-0000-4000-8000-00000000000a',
  authorId: 'partner',
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 3, end: 4, quote: 'God created' },
  quote: 'God created',
  note: 'Their thought',
  color: 'green',
  bookId: base.bookId,
  updatedAt: '2026-10-01T00:00:00Z',
  deleted: false,
};

async function openNoteSheet() {
  await fireEvent(screen.getByTestId('word-0-en-0'), 'longPress');
  await fireEvent.press(screen.getByTestId('word-0-en-0'));
  await fireEvent.press(screen.getByTestId('highlight-add-note'));
}

describe('sharing a note', () => {
  it('shows no share switch when unpaired', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await openNoteSheet();
    expect(screen.queryByTestId('note-share-partner')).toBeNull();
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(useHighlights.getState().highlights[0]).toMatchObject({ shared: false });
  });

  it('shares a new note when paired, explaining what is shared, and unshares on edit', async () => {
    usePartner.setState({ paired: true });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await openNoteSheet();
    expect(screen.getByTestId('note-share-hint').props.children).toMatch(/Only this note/);
    await fireEvent(screen.getByTestId('note-share-partner'), 'valueChange', true);
    await fireEvent.changeText(screen.getByTestId('note-input'), 'For us both');
    await fireEvent.press(screen.getByTestId('note-save'));
    const [h] = useHighlights.getState().highlights;
    expect(h).toMatchObject({ shared: true, note: 'For us both', audience: { partner: true, allFriends: false, friendIds: [] } });
    expect(screen.queryByTestId('note-share-friends')).toBeNull();
    expect(h.sharedId).toMatch(/^[0-9a-f-]{36}$/);

    await fireEvent.press(screen.getByTestId(`note-marker-${h.id}`));
    expect(screen.getByTestId('note-share-partner').props.value).toBe(true);
    await fireEvent(screen.getByTestId('note-share-partner'), 'valueChange', false);
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(useHighlights.getState().highlights[0]).toMatchObject({ shared: false, sharedId: h.sharedId });
  });
});

describe('choosing who sees a note', () => {
  const friends = [
    { id: 'f1', name: 'Yoni', since: '2026-10-01T00:00:00Z' },
    { id: 'f2', name: 'Miri', since: '2026-10-01T00:00:00Z' },
  ];

  it('offers friends without a partner, and shares with chosen friends', async () => {
    useFriends.setState({ friends });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await openNoteSheet();
    expect(screen.queryByTestId('note-share-partner')).toBeNull();
    expect(screen.getByTestId('note-share-summary').props.children).toMatch(/Private/);
    await fireEvent.press(screen.getByTestId('note-share-choose'));
    await fireEvent.press(screen.getByTestId('note-friend-f2'));
    expect(screen.getByTestId('note-share-summary').props.children).toBe('Shared with Miri.');
    await fireEvent.changeText(screen.getByTestId('note-input'), 'For Miri');
    await fireEvent.press(screen.getByTestId('note-save'));
    const [h] = useHighlights.getState().highlights;
    expect(h).toMatchObject({ shared: true, audience: { partner: false, allFriends: false, friendIds: ['f2'] } });

    await fireEvent.press(screen.getByTestId(`note-marker-${h.id}`));
    expect(screen.getByTestId('note-friend-f2').props.accessibilityState.checked).toBe(true);
    expect(screen.getByTestId('note-friend-f1').props.accessibilityState.checked).toBe(false);
  });

  it('shares with the partner and all friends together, and can go back to private', async () => {
    usePartner.setState({ paired: true, partnerName: 'Dana' });
    useFriends.setState({ friends });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await openNoteSheet();
    await fireEvent(screen.getByTestId('note-share-partner'), 'valueChange', true);
    await fireEvent(screen.getByTestId('note-share-friends'), 'valueChange', true);
    expect(screen.queryByTestId('note-share-choose')).toBeNull();
    expect(screen.getByTestId('note-share-summary').props.children).toBe('Shared with Dana, all friends.');
    await fireEvent.changeText(screen.getByTestId('note-input'), 'For everyone');
    await fireEvent.press(screen.getByTestId('note-save'));
    const [h] = useHighlights.getState().highlights;
    expect(h.audience).toEqual({ partner: true, allFriends: true, friendIds: [] });

    await fireEvent.press(screen.getByTestId(`note-marker-${h.id}`));
    await fireEvent(screen.getByTestId('note-share-partner'), 'valueChange', false);
    await fireEvent(screen.getByTestId('note-share-friends'), 'valueChange', false);
    await fireEvent.press(screen.getByTestId('note-save'));
    expect(useHighlights.getState().highlights[0]).toMatchObject({ shared: false, audience: undefined });
  });

  it('keeps a partner share when an unpaired user with friends edits its text', async () => {
    useFriends.setState({ friends });
    useHighlights.setState({ highlights: [{
      id: 'h1', anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 0, end: 1, quote: 'In the' },
      color: 'gold', note: 'old', bookId: base.bookId, createdAt: 1, updatedAt: 1, shared: true,
      sharedId: '00000000-0000-4000-8000-000000000001',
    }] });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await fireEvent.press(screen.getByTestId('note-marker-h1'));
    expect(screen.getByTestId('note-share-summary').props.children).toMatch(/your partner/);
    await fireEvent.changeText(screen.getByTestId('note-input'), 'new text');
    await fireEvent.press(screen.getByTestId('note-save'));
    const [h] = useHighlights.getState().highlights;
    expect(h).toMatchObject({ shared: true, note: 'new text' });
    expect(audienceOf(h).partner).toBe(true); // Older notes have no audience: they are partner shares.
  });

  it('lists notes shared with me grouped by person, and labels a friend’s note in the reader', async () => {
    useFriends.setState({ friends });
    const friendNote: SharedNote = { ...theirs, id: '00000000-0000-4000-8000-00000000000b', authorId: 'f1', authorName: 'Yoni' };
    usePartnerNotes.setState({ notes: [friendNote] });
    await render(<NotesScreen />);
    expect(screen.getByText('From Yoni')).toBeTruthy();
    expect(screen.getByTestId('notes-from-f1')).toBeTruthy();
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    expect(screen.getByLabelText('Open Yoni’s note')).toBeTruthy();
  });
});

it('explains instead of offering to share when the quote is too long', async () => {
  usePartner.setState({ paired: true });
  const long = ['word '.repeat(450).trim()];
  await render(<ReadingText he={[]} en={long} tradition="ashkenazi" anchorBase={base} />);
  await fireEvent(screen.getByTestId('word-0-en-0'), 'longPress');
  await fireEvent.press(screen.getByTestId('word-0-en-449'));
  await fireEvent.press(screen.getByTestId('highlight-add-note'));
  expect(screen.queryByTestId('note-share-partner')).toBeNull();
  expect(screen.getByTestId('note-share-too-long').props.children).toMatch(/too long to share/);
  await fireEvent.press(screen.getByTestId('note-save'));
  expect(useHighlights.getState().highlights[0]).toMatchObject({ shared: false });
});

describe("the partner's shared notes", () => {
  it('are outlined in the reader and open read-only', async () => {
    usePartner.setState({ paired: true, partnerId: 'partner' });
    usePartnerNotes.setState({ notes: [theirs] });
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    const style = StyleSheet.flatten(screen.getByTestId('word-0-en-3').props.style);
    expect(style).toMatchObject({ textDecorationStyle: 'dashed', textDecorationColor: highlightSwatch('green', 'light') });
    expect(style.backgroundColor).toBeUndefined();
    await fireEvent.press(screen.getByTestId('word-0-en-4'));
    expect(screen.getByTestId('partner-note-sheet')).toBeTruthy();
    expect(screen.getByTestId('partner-note-text').props.children).toBe('Their thought');
    expect(screen.queryByTestId('note-input')).toBeNull();
    await fireEvent.press(screen.getByTestId('partner-note-close'));
    expect(screen.queryByTestId('partner-note-sheet')).toBeNull();
    expect(useHighlights.getState().highlights).toEqual([]);
  });

  it('are absent when nothing is shared with me', async () => {
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    expect(StyleSheet.flatten(screen.getByTestId('word-0-en-3').props.style)?.textDecorationStyle).toBeUndefined();
    await render(<NotesScreen />);
    expect(screen.queryByTestId('notes-from-partner')).toBeNull();
    expect(screen.getByTestId('notes-empty')).toBeTruthy();
  });

  it('are listed on the notes screen under "From your partner"', async () => {
    usePartner.setState({ paired: true, partnerId: 'partner' });
    usePartnerNotes.setState({ notes: [theirs] });
    await render(<NotesScreen />);
    expect(screen.getByTestId('notes-from-partner')).toBeTruthy();
    expect(screen.getByText('From your partner')).toBeTruthy();
    expect(screen.getByText('Their thought')).toBeTruthy();
    await fireEvent.press(screen.getByTestId(`notes-partner-item-${theirs.id}`));
    expect(push).toHaveBeenCalled();
  });

  it('are labelled with the partner’s name once it is known', async () => {
    usePartner.setState({ paired: true, partnerId: 'partner', partnerName: 'Dana' });
    usePartnerNotes.setState({ notes: [theirs] });
    await render(<NotesScreen />);
    expect(screen.getByText('From Dana')).toBeTruthy();
    await render(<ReadingText he={HE} en={EN} tradition="ashkenazi" anchorBase={base} />);
    await fireEvent.press(screen.getByTestId('word-0-en-4'));
    expect(screen.getByText('Dana’s note')).toBeTruthy();
  });
});
