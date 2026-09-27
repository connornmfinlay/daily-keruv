import type { FileSystemAdapter } from '../fileSystem';
import { RestWindowError } from '../sefaria';
import { createTextStore, fileNameForRef, INDEX_FILE, type TextStoreOptions } from '../textStore';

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

  it('never evicts pinned entries, even when they alone exceed the budget', async () => {
    const { store, files } = setup({ maxBytes: 1500 });
    await store.pin('siddur', ['P1', 'P2']);
    await store.get('P1');
    await store.get('P2');
    await store.get('U1');
    expect(stored(files, 'P1')).toBe(true);
    expect(stored(files, 'P2')).toBe(true);
    expect(stored(files, 'U1')).toBe(false);
    const u = await store.usage();
    expect(u.cachedBytes).toBe(0);
    expect(u.pinnedBytes).toBeGreaterThan(2000);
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
});
