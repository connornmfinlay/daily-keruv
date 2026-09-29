/**
 * Hybrid-offline text store: memory -> disk -> network (Sefaria, or Hebrew Wikisource for
 * refs prefixed `wikisource:`).
 * Entries are keyed by ref + Hebrew/English version pair (see `cacheKey`), so different versions of
 * the same ref (e.g. two nusachim) never collide. Each entry is its own JSON file; an index file
 * tracks size + lastAccess per key and pinned sets (lists of keys).
 * Unpinned entries are evicted least-recently-used first whenever their total exceeds maxBytes.
 * Pinned refs are never evicted and do not count towards maxBytes.
 */
import { createExpoFileSystem, type FileSystemAdapter } from './fileSystem';
import { fetchText, type FetchLike, type SefariaText } from './sefaria';
import { fetchWikisourcePage, WIKISOURCE_REF_PREFIX } from './wikisource';

export const DEFAULT_MAX_BYTES = 25 * 1024 * 1024;
export const INDEX_FILE = 'index.json';

type IndexEntry = { file: string; size: number; lastAccess: number };
type StoreIndex = { entries: Record<string, IndexEntry>; pins: Record<string, string[]> };

export type TextStoreOptions = {
  /** Rest-window guard, forwarded to fetchText: no network while it returns true. */
  isRestNow: () => boolean;
  maxBytes?: number;
  versionHe?: string;
  versionEn?: string;
  fs?: FileSystemAdapter;
  fetch?: FetchLike;
  now?: () => number;
};

/**
 * Version titles to request. Omitted fields fall back to the store's defaults; an empty string
 * means Sefaria's default version for that language.
 */
export type TextVersions = { he?: string; en?: string; raw?: boolean };

/** A ref with the store's default versions, or a ref with explicit versions. */
export type TextRequest = string | { ref: string; versions?: TextVersions };

export type TextStore = {
  get(ref: string, versions?: TextVersions): Promise<SefariaText>;
  /** True when the ref + versions is stored on disk (per the index); never fetches. */
  has(req: TextRequest): Promise<boolean>;
  /** Deletes a stored ref + versions (file and index entry); a no-op if it is not stored. */
  remove(req: TextRequest): Promise<void>;
  /** How many of `reqs` are stored, and their total bytes. */
  stat(reqs: TextRequest[]): Promise<{ stored: number; bytes: number }>;
  pin(setId: string, refs: TextRequest[]): Promise<void>;
  unpin(setId: string): Promise<void>;
  /** Fetches refs not yet stored. Never throws; reports which refs are available and which failed. */
  prefetch(refs: TextRequest[]): Promise<{ ok: string[]; failed: string[] }>;
  /** pinnedBytes: refs in any pinned set; cachedBytes: all other stored refs. */
  usage(): Promise<{ pinnedBytes: number; cachedBytes: number }>;
  setMaxBytes(maxBytes: number): Promise<void>;
  /** The rest-window guard the store was created with: no network while it returns true. */
  isRestNow(): boolean;
};

export function utf8ByteLength(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    if (c < 0x80) n += 1;
    else if (c < 0x800) n += 2;
    else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
      n += 4;
      i++;
    } else n += 3;
  }
  return n;
}

/** Longest file name we write; filesystems cap a name at 255 bytes. */
const MAX_FILE_NAME = 200;

/** cyrb53: a small, stable, non-cryptographic hash, used only to keep long names unique. */
function hashKey(s: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/**
 * File name for a cache key. Short keys keep their readable name (so files stored earlier stay
 * valid); a key whose name would be too long, such as a siddur ref with both version titles,
 * gets a truncated prefix plus a hash of the whole key.
 */
export function fileNameForRef(ref: string): string {
  const name = `t_${encodeURIComponent(ref)}`;
  if (name.length + 5 <= MAX_FILE_NAME) return `${name}.json`;
  // Cut on an encoded-character boundary so the prefix never ends mid "%XX".
  let prefix = name.slice(0, 120);
  prefix = prefix.replace(/%[0-9A-Fa-f]?$/, '');
  return `${prefix}_${hashKey(ref)}.json`;
}

/**
 * Index/file key for a ref and version pair. With no versions it is the bare ref, so entries
 * stored before versions were part of the key stay valid.
 */
export function cacheKey(ref: string, versions: TextVersions = {}): string {
  const { he, en, raw } = versions;
  const key = he || en ? `${ref}|he:${he ?? ''}|en:${en ?? ''}` : ref;
  // Raw HTML is stored apart from the stripped text of the same ref.
  return raw ? `${key}|raw` : key;
}

export function createTextStore(opts: TextStoreOptions): TextStore {
  let fsAdapter = opts.fs;
  const fs = () => (fsAdapter ??= createExpoFileSystem());
  const now = opts.now ?? Date.now;
  let maxBytes = opts.maxBytes ?? DEFAULT_MAX_BYTES;
  const memory = new Map<string, SefariaText>();
  const inflight = new Map<string, Promise<SefariaText>>();
  let indexPromise: Promise<StoreIndex> | null = null;

  const resolve = (req: TextRequest) => {
    const ref = typeof req === 'string' ? req : req.ref;
    const v = typeof req === 'string' ? undefined : req.versions;
    const versions = { he: v?.he ?? opts.versionHe, en: v?.en ?? opts.versionEn, raw: v?.raw };
    return { ref, versions, key: cacheKey(ref, versions) };
  };

  const loadIndex = () =>
    (indexPromise ??= (async () => {
      const raw = await fs().read(INDEX_FILE);
      if (raw) {
        try {
          const parsed = JSON.parse(raw) as StoreIndex;
          return { entries: parsed.entries ?? {}, pins: parsed.pins ?? {} };
        } catch {
          // Corrupt index: start fresh; orphaned files are overwritten on next fetch.
        }
      }
      return { entries: {}, pins: {} };
    })());

  const saveIndex = async (index: StoreIndex) => {
    await fs().write(INDEX_FILE, JSON.stringify(index));
  };

  const pinnedKeys = (index: StoreIndex) => new Set(Object.values(index.pins).flat());

  const evict = async (index: StoreIndex) => {
    const pinned = pinnedKeys(index);
    // Pinned entries (e.g. the siddur) neither count towards maxBytes nor get evicted.
    const unpinned = Object.entries(index.entries).filter(([key]) => !pinned.has(key));
    let total = unpinned.reduce((sum, [, e]) => sum + e.size, 0);
    if (total <= maxBytes) return;
    const candidates = unpinned
      .sort(([, a], [, b]) => a.lastAccess - b.lastAccess);
    for (const [key, entry] of candidates) {
      if (total <= maxBytes) break;
      await fs().remove(entry.file);
      delete index.entries[key];
      memory.delete(key);
      total -= entry.size;
    }
  };

  const load = async (
    ref: string,
    key: string,
    versions: TextVersions,
  ): Promise<SefariaText> => {
    const index = await loadIndex();
    const entry = index.entries[key];

    const mem = memory.get(key);
    if (mem && entry) {
      entry.lastAccess = now();
      await saveIndex(index);
      return mem;
    }

    if (entry) {
      const raw = await fs().read(entry.file);
      if (raw) {
        const text = JSON.parse(raw) as SefariaText;
        memory.set(key, text);
        entry.lastAccess = now();
        await saveIndex(index);
        return text;
      }
      delete index.entries[key];
    }

    // Refs prefixed `wikisource:` name a Hebrew Wikisource page; everything else is Sefaria.
    const text = ref.startsWith(WIKISOURCE_REF_PREFIX)
      ? await fetchWikisourcePage(ref.slice(WIKISOURCE_REF_PREFIX.length), {
          isRestNow: opts.isRestNow,
          fetch: opts.fetch,
        })
      : await fetchText(ref, {
          versionHe: versions.he,
          versionEn: versions.en,
          raw: versions.raw,
          isRestNow: opts.isRestNow,
          fetch: opts.fetch,
        });
    const json = JSON.stringify(text);
    const file = fileNameForRef(key);
    await fs().write(file, json);
    index.entries[key] = { file, size: utf8ByteLength(json), lastAccess: now() };
    memory.set(key, text);
    await evict(index);
    await saveIndex(index);
    return text;
  };

  const get = (ref: string, v?: TextVersions) => {
    const { key, versions } = resolve({ ref, versions: v });
    const pending = inflight.get(key);
    if (pending) return pending;
    const p = load(ref, key, versions).finally(() => inflight.delete(key));
    inflight.set(key, p);
    return p;
  };

  return {
    get,
    async has(req) {
      const index = await loadIndex();
      return resolve(req).key in index.entries;
    },
    async remove(req) {
      const index = await loadIndex();
      const { key } = resolve(req);
      const entry = index.entries[key];
      memory.delete(key);
      if (!entry) return;
      await fs().remove(entry.file);
      delete index.entries[key];
      await saveIndex(index);
    },
    async stat(reqs) {
      const index = await loadIndex();
      let stored = 0;
      let bytes = 0;
      for (const key of new Set(reqs.map((r) => resolve(r).key))) {
        const e = index.entries[key];
        if (!e) continue;
        stored++;
        bytes += e.size;
      }
      return { stored, bytes };
    },
    async pin(setId, refs) {
      const index = await loadIndex();
      index.pins[setId] = [...new Set(refs.map((r) => resolve(r).key))];
      await saveIndex(index);
    },
    async unpin(setId) {
      const index = await loadIndex();
      delete index.pins[setId];
      await evict(index);
      await saveIndex(index);
    },
    async prefetch(refs) {
      const ok: string[] = [];
      const failed: string[] = [];
      for (const req of refs) {
        const { ref, versions } = typeof req === 'string' ? { ref: req, versions: undefined } : req;
        try {
          await get(ref, versions);
          ok.push(ref);
        } catch {
          failed.push(ref);
        }
      }
      return { ok, failed };
    },
    async usage() {
      const index = await loadIndex();
      const pinned = pinnedKeys(index);
      let pinnedBytes = 0;
      let cachedBytes = 0;
      for (const [key, e] of Object.entries(index.entries)) {
        if (pinned.has(key)) pinnedBytes += e.size;
        else cachedBytes += e.size;
      }
      return { pinnedBytes, cachedBytes };
    },
    isRestNow: () => opts.isRestNow(),
    async setMaxBytes(n) {
      maxBytes = n;
      const index = await loadIndex();
      await evict(index);
      await saveIndex(index);
    },
  };
}
