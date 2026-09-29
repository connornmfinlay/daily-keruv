import AsyncStorage from '@react-native-async-storage/async-storage';

import { HIGHLIGHTS_STORAGE_KEY, selectHighlightsByBook, selectHighlightsByRef, useHighlights } from '../highlights';

const initial = useHighlights.getState();
const input = {
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'he' as const, start: 0, end: 0, quote: 'בָּרָא' },
  color: 'gold' as const, bookId: 'tanakh',
};
beforeEach(() => useHighlights.setState(initial, true));
afterEach(() => jest.restoreAllMocks());

it('adds unique private highlights with stripped quotes and timestamps', () => {
  jest.spyOn(Date, 'now').mockReturnValue(100);
  const a = useHighlights.getState().add(input);
  const b = useHighlights.getState().add(input);
  expect(a).not.toBe(b);
  expect(useHighlights.getState().highlights[0]).toEqual({
    ...input, anchor: { ...input.anchor, quote: 'ברא' }, id: a, createdAt: 100, updatedAt: 100, shared: false,
  });
  expect(input.anchor.quote).toBe('בָּרָא');
});

it('keeps paseq in stored quotes', () => {
  const id = useHighlights.getState().add({ ...input, anchor: { ...input.anchor, end: 2, quote: 'אֱלֹהִ֤ים ׀ לָאוֹר֙' } });
  expect(useHighlights.getState().highlights.find((h) => h.id === id)?.anchor.quote).toBe('אלהים ׀ לאור');
});

it('updates notes and colors, clears notes, toggles sharing and deletes', () => {
  jest.spyOn(Date, 'now').mockReturnValue(100);
  const { add, update, toggleShared, remove } = useHighlights.getState();
  const id = add(input);
  jest.spyOn(Date, 'now').mockReturnValue(200);
  update(id, { note: 'מחשבה', color: 'blue' });
  toggleShared(id);
  expect(useHighlights.getState().highlights[0]).toMatchObject({ note: 'מחשבה', color: 'blue', shared: true, createdAt: 100, updatedAt: 200 });
  toggleShared(id);
  update(id, { note: undefined });
  expect(useHighlights.getState().highlights[0]).toMatchObject({ note: undefined, shared: false });
  update('missing', { color: 'green' });
  toggleShared('missing');
  remove('missing');
  expect(useHighlights.getState().highlights).toHaveLength(1);
  remove(id);
  expect(useHighlights.getState().highlights).toEqual([]);
});

it('selects by ref or book newest first without mutating storage order', () => {
  const { add } = useHighlights.getState();
  jest.spyOn(Date, 'now').mockReturnValue(100);
  const a = add(input);
  jest.spyOn(Date, 'now').mockReturnValue(200);
  const b = add({ ...input, anchor: { ...input.anchor, ref: 'Genesis 2' } });
  const c = add({ ...input, bookId: 'another' });
  const state = useHighlights.getState();
  expect(selectHighlightsByRef(state, 'Genesis 1').map((h) => h.id)).toEqual([c, a]);
  expect(selectHighlightsByBook(state, 'tanakh').map((h) => h.id)).toEqual([b, a]);
  expect(selectHighlightsByBook(state, 'missing')).toEqual([]);
  expect(state.highlights.map((h) => h.id)).toEqual([a, b, c]);
});

it('persists data only and rehydrates from device storage', async () => {
  const id = useHighlights.getState().add({ ...input, note: 'private' });
  await new Promise((resolve) => setTimeout(resolve, 0));
  const raw = await AsyncStorage.getItem(HIGHLIGHTS_STORAGE_KEY);
  const saved = JSON.parse(raw!);
  expect(Object.keys(saved.state)).toEqual(['highlights']);
  expect(saved.state.highlights[0]).toMatchObject({ id, note: 'private', shared: false });
  useHighlights.setState({ highlights: [] });
  await AsyncStorage.setItem(HIGHLIGHTS_STORAGE_KEY, raw!);
  await useHighlights.persist.rehydrate();
  expect(useHighlights.getState().highlights).toEqual(saved.state.highlights);
});

it('never shares a highlight whose quote is too long', () => {
  const id = useHighlights.getState().add({ ...input, anchor: { ...input.anchor, quote: 'x'.repeat(2001) } });
  useHighlights.getState().setShared(id, true);
  expect(useHighlights.getState().highlights[0]).toMatchObject({ shared: false });
  expect(useHighlights.getState().highlights[0].sharedId).toBeUndefined();
});
