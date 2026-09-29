import AsyncStorage from '@react-native-async-storage/async-storage';
import type { SupabaseClient } from '@supabase/supabase-js';

import type { Highlight } from '../../lib/highlights';
import { createSharedNotesSync, SHARED_NOTES_STORAGE_KEY, type SharedNotesDeps } from '../sharedNotes';

const ME = 'user-me';
const PARTNER = 'user-partner';
const COUPLE = 'couple-1';

type Row = Record<string, unknown> & { id: string; author_id: string; couple_id: string; updated_at: string };

/** In-memory stand-in for the Supabase client: just the calls sharedNotes makes. */
function fakeSupabase(opts: { members?: string[]; pushError?: boolean; rejectIds?: string[] } = {}) {
  const rows: Row[] = [];
  let clock = Date.parse('2026-10-18T08:00:00Z');
  const tick = () => new Date((clock += 1000)).toISOString();
  const members = (opts.members ?? [ME, PARTNER]).map((user_id) => ({ user_id, couple_id: COUPLE }));
  const upsert = jest.fn(async (list: Omit<Row, 'updated_at'>[]) => {
    if (opts.pushError) return { error: { message: 'offline' } };
    if (list.some((r) => opts.rejectIds?.includes(r.id as string))) return { error: { message: 'check', code: '23514' } };
    for (const r of list) {
      const i = rows.findIndex((x) => x.id === r.id);
      const row = { ...r, updated_at: tick() } as Row;
      if (i >= 0) rows[i] = row;
      else rows.push(row);
    }
    return { error: null };
  });
  const from = jest.fn((table: string) => {
    const filters: ((r: Row) => boolean)[] = [];
    const b = {
      select: () => b,
      eq: (col: string, v: string) => (filters.push((r) => r[col] === v), b),
      neq: (col: string, v: string) => (filters.push((r) => r[col] !== v), b),
      gte: (col: string, v: string) => (filters.push((r) => (r[col] as string) >= v), b),
      order: async () => {
        if (table === 'members') return { data: members, error: null };
        return { data: rows.filter((r) => filters.every((f) => f(r))), error: null };
      },
      upsert,
    };
    return b;
  });
  const auth = {
    getSession: jest.fn(async () => ({ data: { session: { user: { id: ME } } } })),
    signInAnonymously: jest.fn(),
  };
  const client = { from, auth } as unknown as SupabaseClient;
  /** The partner writes a row directly (as their device would). */
  const partnerWrites = (id: string, over: Record<string, unknown> = {}) => {
    const i = rows.findIndex((x) => x.id === id);
    const row: Row = {
      id,
      couple_id: COUPLE,
      author_id: PARTNER,
      anchor: highlight.anchor,
      quote: 'In the',
      note: 'their thought',
      color: 'green',
      book_id: 'tanakh:Genesis',
      deleted: false,
      ...over,
      updated_at: tick(),
    };
    if (i >= 0) rows[i] = row;
    else rows.push(row);
  };
  return { client, rows, from, upsert, partnerWrites };
}

const highlight: Highlight = {
  id: 'h1',
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 0, end: 1, quote: 'In the' },
  color: 'gold',
  note: 'my thought',
  bookId: 'tanakh:Genesis',
  createdAt: 1,
  updatedAt: 1,
  shared: true,
  sharedId: '00000000-0000-4000-8000-000000000001',
};

function setup(over: Partial<SharedNotesDeps> & { fake?: ReturnType<typeof fakeSupabase> } = {}) {
  const fake = over.fake ?? fakeSupabase();
  let rest = false;
  const onNotes = jest.fn();
  const sync = createSharedNotesSync({ client: fake.client, isRestNow: () => rest, onNotes, ...over });
  return { fake, sync, onNotes, setRest: (r: boolean) => (rest = r) };
}

beforeEach(async () => {
  await AsyncStorage.clear();
});

it('pushes a shared note with only its quote, place and note, as this user in this couple', async () => {
  const { fake, sync } = setup();
  await sync.push(highlight);
  expect(fake.rows).toHaveLength(1);
  expect(fake.rows[0]).toMatchObject({
    id: highlight.sharedId,
    couple_id: COUPLE,
    author_id: ME,
    anchor: highlight.anchor,
    quote: 'In the',
    note: 'my thought',
    color: 'gold',
    book_id: 'tanakh:Genesis',
    deleted: false,
  });
  expect(Object.keys(fake.rows[0]).sort()).toEqual(
    ['anchor', 'author_id', 'book_id', 'color', 'couple_id', 'deleted', 'id', 'note', 'quote', 'updated_at'],
  );
});

it('edits in place and unshares with a soft delete', async () => {
  const { fake, sync } = setup();
  await sync.push(highlight);
  await sync.push({ ...highlight, note: 'edited' });
  expect(fake.rows).toHaveLength(1);
  expect(fake.rows[0].note).toBe('edited');
  await sync.unshare(highlight);
  expect(fake.rows[0].deleted).toBe(true);
});

it('queues changes during a rest window without touching the network, and flushes after', async () => {
  const { fake, sync, setRest } = setup();
  setRest(true);
  await sync.push(highlight);
  await sync.push({ ...highlight, note: 'second' });
  expect(await sync.syncNow()).toBe('rest');
  expect(fake.from).not.toHaveBeenCalled();
  const saved = JSON.parse((await AsyncStorage.getItem(SHARED_NOTES_STORAGE_KEY)) ?? '{}');
  expect(Object.values(saved.outbox)).toHaveLength(1);

  setRest(false); // After havdalah.
  expect(await sync.syncNow()).toBe('synced');
  expect(fake.upsert).toHaveBeenCalledTimes(1);
  expect(fake.rows[0].note).toBe('second');
  const after = JSON.parse((await AsyncStorage.getItem(SHARED_NOTES_STORAGE_KEY)) ?? '{}');
  expect(after.outbox).toEqual({});
});

it('keeps the outbox when sending fails', async () => {
  const { sync } = setup({ fake: fakeSupabase({ pushError: true }) });
  await sync.push(highlight);
  expect(await sync.syncNow()).toBe('error');
  const saved = JSON.parse((await AsyncStorage.getItem(SHARED_NOTES_STORAGE_KEY)) ?? '{}');
  expect(Object.keys(saved.outbox)).toEqual([highlight.sharedId]);
});

it("pulls the partner's shared notes, not this user's own, and drops unshared ones", async () => {
  const { fake, sync, onNotes } = setup();
  await sync.push(highlight);
  fake.partnerWrites('p1');
  expect(await sync.syncNow()).toBe('synced');
  const notes = onNotes.mock.calls.at(-1)?.[0];
  expect(notes).toEqual([expect.objectContaining({ id: 'p1', authorId: PARTNER, note: 'their thought', color: 'green' })]);
  expect(await sync.cached()).toHaveLength(1);

  fake.partnerWrites('p1', { deleted: true });
  await sync.syncNow();
  expect(onNotes.mock.calls.at(-1)?.[0]).toEqual([]);
});

it('does nothing while unpaired and without config', async () => {
  const unpaired = setup({ fake: fakeSupabase({ members: [ME] }) });
  expect(await unpaired.sync.syncNow()).toBe('unpaired');
  expect(unpaired.onNotes).toHaveBeenLastCalledWith([]);

  const solo = createSharedNotesSync({ client: null, isRestNow: () => false });
  await solo.push(highlight);
  expect(await solo.syncNow()).toBe('disabled');
  expect(await AsyncStorage.getItem(SHARED_NOTES_STORAGE_KEY)).toBeNull();
});

it('forgets partner notes after unlinking', async () => {
  const fake = fakeSupabase();
  const { sync } = setup({ fake });
  fake.partnerWrites('p1');
  await sync.syncNow();
  expect(await sync.cached()).toHaveLength(1);
  const unlinked = createSharedNotesSync({ client: fakeSupabase({ members: [] }).client, isRestNow: () => false });
  expect(await unlinked.syncNow()).toBe('unpaired');
  expect(await unlinked.cached()).toEqual([]);
});

it('still pulls when sending fails, and keeps the change queued', async () => {
  const fake = fakeSupabase({ pushError: true });
  const { sync, onNotes } = setup({ fake });
  fake.partnerWrites('p1');
  await sync.push(highlight);
  expect(await sync.syncNow()).toBe('error');
  expect(onNotes).toHaveBeenLastCalledWith([expect.objectContaining({ id: 'p1' })]);
  expect(await sync.cached()).toHaveLength(1);
});

it('drops a row the server rejects so it does not block the others', async () => {
  const bad = { ...highlight, id: 'h2', sharedId: '00000000-0000-4000-8000-000000000002' };
  const { fake, sync, setRest } = setup({ fake: fakeSupabase({ rejectIds: [bad.sharedId] }) });
  setRest(true);
  await sync.push(bad);
  await sync.push(highlight);
  setRest(false);
  expect(await sync.syncNow()).toBe('synced');
  expect(fake.rows.map((r) => r.id)).toEqual([highlight.sharedId]);
  const saved = JSON.parse((await AsyncStorage.getItem(SHARED_NOTES_STORAGE_KEY)) ?? '{}');
  expect(saved.outbox).toEqual({});
  await sync.push({ ...highlight, note: 'later' });
  expect(fake.rows[0].note).toBe('later');
});

it('never queues a highlight whose quote is too long to share', async () => {
  const { fake, sync } = setup();
  await sync.push({ ...highlight, anchor: { ...highlight.anchor, quote: 'א'.repeat(2001) } });
  expect(fake.upsert).not.toHaveBeenCalled();
});

it('clears saved partner notes when the couple has one member left', async () => {
  const fake = fakeSupabase();
  const { sync } = setup({ fake });
  fake.partnerWrites('p1');
  await sync.syncNow();
  const alone = createSharedNotesSync({ client: fakeSupabase({ members: [ME] }).client, isRestNow: () => false });
  expect(await alone.syncNow()).toBe('unpaired');
  expect(await alone.cached()).toEqual([]);
});

it('re-shares every note marked shared with a new couple after unlinking', async () => {
  const local: Highlight[] = [highlight, { ...highlight, id: 'h2', shared: false, sharedId: undefined }];
  let members: string[] = [ME, PARTNER];
  let fake = fakeSupabase({ members });
  const client = new Proxy({} as SupabaseClient, { get: (_, k) => (fake.client as never)[k] });
  const sync = createSharedNotesSync({ client, isRestNow: () => false, sharedHighlights: () => local });
  await sync.syncNow();
  expect(fake.rows.map((r) => r.id)).toEqual([highlight.sharedId]);

  members = [];
  fake = fakeSupabase({ members }); // Unlinked.
  expect(await sync.syncNow()).toBe('unpaired');

  fake = fakeSupabase({ members: [ME, 'user-new'] }); // Paired with a new couple.
  expect(await sync.syncNow()).toBe('synced');
  expect(fake.rows).toEqual([expect.objectContaining({ id: highlight.sharedId, author_id: ME, deleted: false })]);
});
