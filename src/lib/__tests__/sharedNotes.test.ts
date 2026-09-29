import type { Highlight } from '../highlights';
import { mergeSharedNotes, newUuid, sharedChanges, sharedNoteAsHighlight, type SharedNote } from '../sharedNotes';

const base: Highlight = {
  id: 'h1',
  anchor: { ref: 'Genesis 1', segment: 0, lang: 'en', start: 0, end: 1, quote: 'In the' },
  color: 'gold',
  bookId: 'tanakh:Genesis',
  createdAt: 1,
  updatedAt: 1,
  shared: false,
};

const note = (over: Partial<SharedNote>): SharedNote => ({
  id: 'n1',
  authorId: 'p',
  anchor: base.anchor,
  quote: 'In the',
  note: 'x',
  color: 'blue',
  bookId: 'tanakh:Genesis',
  updatedAt: '2026-10-01T00:00:00Z',
  deleted: false,
  ...over,
});

describe('sharedChanges', () => {
  const shared = { ...base, shared: true, sharedId: 's1' };

  it('pushes newly shared and edited shared highlights only', () => {
    expect(sharedChanges([base], [shared])).toEqual({ push: [shared], unshare: [] });
    expect(sharedChanges([shared], [shared])).toEqual({ push: [], unshare: [] });
    const edited = { ...shared, note: 'new' };
    expect(sharedChanges([shared], [edited]).push).toEqual([edited]);
    const privateEdit = { ...base, note: 'p' };
    expect(sharedChanges([base], [privateEdit])).toEqual({ push: [], unshare: [] });
  });

  it('unshares highlights turned private or deleted', () => {
    expect(sharedChanges([shared], [{ ...shared, shared: false }]).unshare).toEqual([shared]);
    expect(sharedChanges([shared], []).unshare).toEqual([shared]);
  });
});

describe('mergeSharedNotes', () => {
  it('keeps the newer change and drops deleted notes', () => {
    const old = note({});
    const newer = note({ note: 'y', updatedAt: '2026-10-02T00:00:00Z' });
    expect(mergeSharedNotes([old], [newer])).toEqual([newer]);
    expect(mergeSharedNotes([newer], [old])).toEqual([newer]);
    expect(mergeSharedNotes([old], [note({ deleted: true, updatedAt: '2026-10-03T00:00:00Z' })])).toEqual([]);
    expect(mergeSharedNotes([], [note({ id: 'n2' })]).map((n) => n.id)).toEqual(['n2']);
  });
});

it('paints a partner note as a read-only highlight with its own id space', () => {
  const h = sharedNoteAsHighlight(note({ note: '' }));
  expect(h).toMatchObject({ id: 'partner:n1', color: 'blue', note: undefined, sharedId: 'n1', shared: true });
});

it('makes v4 uuids', () => {
  expect(newUuid()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(newUuid()).not.toBe(newUuid());
});
