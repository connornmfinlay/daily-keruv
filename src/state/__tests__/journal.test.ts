import AsyncStorage from '@react-native-async-storage/async-storage';

import { JOURNAL_STORAGE_KEY, useJournal } from '../journal';

const initial = useJournal.getState();

beforeEach(() => useJournal.setState(initial, true));

const base = { date: '2026-09-28', kind: 'mitzvah', refId: 'm1' } as const;

describe('journal store', () => {
  it('adds a trimmed entry and returns its id', () => {
    const id = useJournal.getState().add({ ...base, text: '  a quiet moment  ' });
    expect(id).toBeTruthy();
    expect(useJournal.getState().entries).toEqual([{ id, ...base, text: 'a quiet moment' }]);
  });

  it('ignores blank text', () => {
    expect(useJournal.getState().add({ ...base, text: '   ' })).toBeNull();
    expect(useJournal.getState().entries).toEqual([]);
  });

  it('gives each entry its own id and keeps Hebrew text', () => {
    const a = useJournal.getState().add({ ...base, text: 'שלום' });
    const b = useJournal.getState().add({ ...base, kind: 'kavanah', refId: 'l1', text: 'hello' });
    expect(a).not.toBe(b);
    expect(useJournal.getState().entries.map((e) => e.text)).toEqual(['שלום', 'hello']);
  });

  it('edits, deletes and wipes', () => {
    const { add, update, remove, clear } = useJournal.getState();
    const a = add({ ...base, text: 'one' }) as string;
    const b = add({ ...base, text: 'two' }) as string;
    update(a, 'uno');
    update(b, '  ');
    expect(useJournal.getState().entries.map((e) => e.text)).toEqual(['uno', 'two']);
    remove(a);
    expect(useJournal.getState().entries.map((e) => e.id)).toEqual([b]);
    clear();
    expect(useJournal.getState().entries).toEqual([]);
  });

  it('persists on-device only, under its own key', async () => {
    useJournal.getState().add({ ...base, text: 'kept here' });
    await new Promise((r) => setTimeout(r, 0));
    const raw = await AsyncStorage.getItem(JOURNAL_STORAGE_KEY);
    expect(raw).toContain('kept here');
  });
});
