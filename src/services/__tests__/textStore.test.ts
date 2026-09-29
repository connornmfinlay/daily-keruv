import { allRequests } from '../../lib/siddur';
import type { FileSystemAdapter } from '../fileSystem';
import { RestWindowError } from '../sefaria';
import {
  cacheKey,
  createTextStore,
  fileNameForRef,
  INDEX_FILE,
  type TextStoreOptions,
} from '../textStore';

function memoryFs() {
  const files = new Map<string, string>();
  const fs: FileSystemAdapter = {
    read: jest.fn(async (name: string) => files.get(name) ?? null),
    write: jest.fn(async (name: string, content: string) => {
      files.set(name, content);
    }),
    remove: jest.fn(async (name: string) => {
      files.delete(name);
    }),
  };
  return { fs, files };
}

/** Each ref returns ~1 KB of English text. */
function sefariaFetch() {
  return jest.fn(async (url: string) => {
    const ref = decodeURIComponent(url.split('/texts/')[1].split('?')[0]);
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ref,
        versions: [
          { language: 'he', versionTitle: 'He', text: ['<b>א</b>'] },
          { language: 'en', versionTitle: 'En', text: ['x'.repeat(1000)] },
        ],
      }),
    };
  });
}

function setup(overrides: Partial<TextStoreOptions> = {}) {
  const { fs, files } = memoryFs();
  const fetch = sefariaFetch();
  let t = 0;
  let rest = false;
  const opts: TextStoreOptions = {
    fs,
    fetch,
    now: () => ++t,
    isRestNow: () => rest,
    maxBytes: 2500, // fits two ~1.1 KB entries
    ...overrides,
  };
  const store = createTextStore(opts);
  return {
    store,
    fs,
    files,
    fetch,
    opts,
    setRest: (v: boolean) => {
      rest = v;
    },
  };
}

const stored = (files: Map<string, string>, ref: string) => files.has(fileNameForRef(ref));

describe('textStore', () => {
  it('fetches on miss, then serves from memory without refetching', async () => {
    const { store, fetch, files } = setup();
    const a = await store.get('Genesis 1');
    expect(a.en[0]).toHaveLength(1000);
    expect(a.he).toEqual(['<b>א</b>']);
    expect(await store.get('Genesis 1')).toBe(a);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(stored(files, 'Genesis 1')).toBe(true);
    const index = JSON.parse(files.get(INDEX_FILE)!);
    expect(index.entries['Genesis 1'].size).toBeGreaterThan(1000);
  });

  it('serves from disk in a fresh store (memory cold) without the network', async () => {
    const first = setup();
    await first.store.get('Genesis 1');
    const fetch = sefariaFetch();
    const second = createTextStore({ ...first.opts, fetch });
    const t = await second.get('Genesis 1');
    expect(t.ref).toBe('Genesis 1');
    expect(fetch).not.toHaveBeenCalled();
    expect(first.fs.read).toHaveBeenCalledWith(fileNameForRef('Genesis 1'));
  });

  it('dedupes concurrent gets for the same ref', async () => {
    const { store, fetch } = setup();
    await Promise.all([store.get('Genesis 1'), store.get('Genesis 1')]);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('evicts least-recently-used unpinned entries when over maxBytes', async () => {
    const { store, files, fetch } = setup();
    await store.get('A');
    await store.get('B');
    await store.get('A'); // A is now more recent than B
    await store.get('C'); // over budget -> evict B
    expect(stored(files, 'A')).toBe(true);
    expect(stored(files, 'B')).toBe(false);
    expect(stored(files, 'C')).toBe(true);
    const index = JSON.parse(files.get(INDEX_FILE)!);
    expect(Object.keys(index.entries).sort()).toEqual(['A', 'C']);

    // Evicted entries are refetched from the network.
    fetch.mockClear();
    await store.get('B');
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(stored(files, 'A')).toBe(false); // A was now the LRU
  });

  it('never evicts pinned entries, and they do not count towards the budget', async () => {
    const { store, files } = setup({ maxBytes: 1500 });
    await store.pin('siddur', ['P1', 'P2']);
    await store.get('P1');
    await store.get('P2');
    await store.get('U1'); // fits: pinned bytes are not counted
    await store.get('U2'); // over budget -> evict U1 only
    expect(stored(files, 'P1')).toBe(true);
    expect(stored(files, 'P2')).toBe(true);
    expect(stored(files, 'U1')).toBe(false);
    expect(stored(files, 'U2')).toBe(true);
    const u = await store.usage();
    expect(u.cachedBytes).toBeGreaterThan(1000);
    expect(u.cachedBytes).toBeLessThanOrEqual(1500);
    expect(u.pinnedBytes).toBeGreaterThan(2000);
  });

  it('a 30 MB pinned siddur leaves the full 25 MB cap for book texts', async () => {
    const MB = 1024 * 1024;
    const sizes: Record<string, number> = { S1: 10, S2: 10, S3: 10 };
    const fetch = jest.fn(async (url: string) => {
      const ref = decodeURIComponent(url.split('/texts/')[1].split('?')[0]);
      const mb = sizes[ref] ?? 5;
      return {
        ok: true,
        status: 200,
        json: async () => ({
          ref,
          versions: [{ language: 'en', versionTitle: 'En', text: ['x'.repeat(mb * MB - 200)] }],
        }),
      };
    });
    const { store, files } = setup({ fetch, maxBytes: 25 * MB });
    await store.pin('siddur-ashkenaz', ['S1', 'S2', 'S3']);
    await store.prefetch(['S1', 'S2', 'S3']);
    const books = ['B1', 'B2', 'B3', 'B4', 'B5'];
    await store.prefetch(books);
    for (const r of ['S1', 'S2', 'S3', ...books]) expect(stored(files, r)).toBe(true);
    const u = await store.usage();
    expect(u.pinnedBytes).toBeGreaterThan(29 * MB);
    expect(u.cachedBytes).toBeGreaterThan(24 * MB);
    expect(u.cachedBytes).toBeLessThanOrEqual(25 * MB);

    await store.get('B6'); // one more book: evicts the oldest book, never the siddur
    expect(stored(files, 'B1')).toBe(false);
    for (const r of ['S1', 'S2', 'S3', 'B2', 'B6']) expect(stored(files, r)).toBe(true);
  });

  it('unpin makes entries evictable again', async () => {
    const { store, files } = setup({ maxBytes: 1500 });
    await store.pin('siddur', ['P1', 'P2']);
    await store.prefetch(['P1', 'P2']);
    await store.unpin('siddur');
    expect(stored(files, 'P1')).toBe(false); // older one evicted
    expect(stored(files, 'P2')).toBe(true);
    const u = await store.usage();
    expect(u.pinnedBytes).toBe(0);
    expect(u.cachedBytes).toBeGreaterThan(1000);
  });

  it('setMaxBytes shrinks the cache immediately', async () => {
    const { store, files } = setup();
    await store.prefetch(['A', 'B']);
    await store.setMaxBytes(1500);
    expect(stored(files, 'A')).toBe(false);
    expect(stored(files, 'B')).toBe(true);
  });

  it('refuses network during a rest window but still serves stored texts', async () => {
    const { store, fetch, setRest } = setup();
    await store.get('A');
    setRest(true);
    expect((await store.get('A')).ref).toBe('A');
    await expect(store.get('B')).rejects.toBeInstanceOf(RestWindowError);
    expect(await store.prefetch(['A', 'B'])).toEqual({ ok: ['A'], failed: ['B'] });
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('refetches when a file is missing on disk despite an index entry', async () => {
    const first = setup();
    await first.store.get('A');
    first.files.delete(fileNameForRef('A'));
    const fetch = sefariaFetch();
    const second = createTextStore({ ...first.opts, fetch });
    await second.get('A');
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('remove deletes a stored entry so the next get refetches it', async () => {
    const { store, fetch, files } = setup();
    const v = { he: 'H' };
    await store.get('A', v);
    await store.remove({ ref: 'A', versions: v });
    expect(await store.has({ ref: 'A', versions: v })).toBe(false);
    expect(files.has(fileNameForRef(cacheKey('A', v)))).toBe(false);
    await store.remove('never stored');
    await store.get('A', v);
    expect(fetch).toHaveBeenCalledTimes(2);
  });

  it('keys entries by ref and version pair so versions never collide', async () => {
    const { store, fetch, files } = setup({ maxBytes: 10_000 });
    const a = { he: 'Ashkenaz He', en: 'Ashkenaz En' };
    const e = { he: 'Edot He', en: 'Edot En' };
    await store.get('Amidah', a);
    await store.get('Amidah', e);
    await store.get('Amidah', a);
    expect(fetch).toHaveBeenCalledTimes(2);
    expect(fetch.mock.calls[0][0]).toContain(encodeURIComponent('hebrew|Ashkenaz He'));
    expect(fetch.mock.calls[1][0]).toContain(encodeURIComponent('english|Edot En'));
    expect(files.has(fileNameForRef(cacheKey('Amidah', a)))).toBe(true);
    expect(files.has(fileNameForRef(cacheKey('Amidah', e)))).toBe(true);
    expect(await store.has({ ref: 'Amidah', versions: a })).toBe(true);
    expect(await store.has('Amidah')).toBe(false);
    expect(cacheKey('Amidah')).toBe('Amidah');
  });

  it('pins, stats and prefetches ref + version requests', async () => {
    const { store, files } = setup({ maxBytes: 1500 });
    const v = { he: 'H' };
    await store.pin('s', [{ ref: 'P1', versions: v }, 'P2']);
    expect(await store.prefetch([{ ref: 'P1', versions: v }, 'P2', 'U'])).toEqual({
      ok: ['P1', 'P2', 'U'],
      failed: [],
    });
    expect(files.has(fileNameForRef(cacheKey('P1', v)))).toBe(true);
    expect(stored(files, 'P2')).toBe(true);
    expect(stored(files, 'U')).toBe(true); // pinned bytes do not count towards the cap
    const st = await store.stat([{ ref: 'P1', versions: v }, 'P2', 'P1', 'U']);
    expect(st.stored).toBe(3); // bare 'P1' (default versions) is a different entry
    const u = await store.usage();
    expect(st.bytes).toBe(u.pinnedBytes + u.cachedBytes);
  });

  it('fetches and caches wikisource: refs from Hebrew Wikisource', async () => {
    const fetch = jest.fn(async (_url: string) => ({
      ok: true,
      status: 200,
      json: async () => ({ parse: { text: '<p>משנה ברורה</p>' } }),
    }));
    const { store } = setup({ fetch });
    const ref = 'wikisource:משנה ברורה על אורח חיים א';
    const text = await store.get(ref);
    expect(text.he).toEqual(['משנה ברורה']);
    expect(fetch.mock.calls[0][0]).toMatch(/^https:\/\/he\.wikisource\.org\/w\/api\.php\?action=parse/);
    await store.get(ref);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(await store.has(ref)).toBe(true);
  });
});

describe('fileNameForRef', () => {
  it('keeps short names readable and unchanged', () => {
    expect(fileNameForRef('Genesis 1')).toBe('t_Genesis%201.json');
  });

  it('keeps every siddur file name within the filesystem limit, and unique', () => {
    for (const nusach of ['ashkenaz', 'edot'] as const) {
      const names = allRequests(nusach).map((r) => fileNameForRef(cacheKey(r.ref, r.versions)));
      expect(Math.max(...names.map((n) => n.length))).toBeLessThanOrEqual(200);
      expect(new Set(names).size).toBe(names.length);
    }
  });
});
