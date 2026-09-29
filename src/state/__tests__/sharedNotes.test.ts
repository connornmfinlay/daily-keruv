import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import { useHighlights } from '../highlights';
import { resetSharedNotesForTests, startSharedNotes, syncSharedNotesNow, usePartnerNotes } from '../sharedNotes';

/** A paired client that records upserts and returns one partner note. */
function fakeClient() {
  const upserts: Record<string, unknown>[][] = [];
  const partnerRow = {
    id: 'p1', couple_id: 'c', author_id: 'them', anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 0, end: 0, quote: 'In' },
    quote: 'In', note: 'hi', color: 'blue', book_id: 'b', deleted: false, updated_at: '2026-10-01T00:00:00Z',
  };
  const from = (table: string) => {
    const b = {
      select: () => b,
      eq: () => b,
      neq: () => b,
      gte: () => b,
      order: async () =>
        table === 'members'
          ? { data: [{ user_id: 'me', couple_id: 'c' }, { user_id: 'them', couple_id: 'c' }], error: null }
          : { data: [partnerRow], error: null },
      upsert: async (rows: Record<string, unknown>[]) => (upserts.push(rows), { error: null }),
    };
    return b;
  };
  const auth = { getSession: async () => ({ data: { session: { user: { id: 'me' } } } }) };
  return { client: { from, auth } as unknown as SupabaseClient, upserts };
}

const input = {
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'en' as const, start: 0, end: 0, quote: 'In' },
  color: 'gold' as const, bookId: 'b', note: 'mine',
};
const flush = () => new Promise((r) => setTimeout(r, 0));

beforeEach(async () => {
  resetSharedNotesForTests();
  useHighlights.setState({ highlights: [] });
  await AsyncStorage.clear();
});

it('is off without config', async () => {
  expect(startSharedNotes(null)).toBeNull();
  expect(await syncSharedNotesNow()).toBe('disabled');
});

it('pushes a highlight when it is shared, and soft-deletes it when it is removed', async () => {
  const { client, upserts } = fakeClient();
  startSharedNotes(client);
  const id = useHighlights.getState().add(input);
  await flush();
  expect(upserts).toEqual([]); // Private by default.
  useHighlights.getState().setShared(id, true);
  await flush();
  await syncSharedNotesNow();
  expect(upserts.flat().at(-1)).toMatchObject({ note: 'mine', deleted: false, author_id: 'me' });
  useHighlights.getState().remove(id);
  await flush();
  await syncSharedNotesNow();
  expect(upserts.flat().at(-1)).toMatchObject({ deleted: true });
  expect(usePartnerNotes.getState().notes).toEqual([expect.objectContaining({ id: 'p1', note: 'hi' })]);
});
