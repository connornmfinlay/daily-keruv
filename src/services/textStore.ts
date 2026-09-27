/**
 * Hybrid-offline text store: memory -> disk -> network (Sefaria).
 * Each ref is stored as its own JSON file; an index file tracks size + lastAccess per ref and pinned sets.
 * Unpinned entries are evicted least-recently-used first whenever the total exceeds maxBytes.
 * Pinned refs are never evicted.
 */
import { createExpoFileSystem, type FileSystemAdapter } from './fileSystem';
import { fetchText, type FetchLike, type SefariaText } from './sefaria';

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

export type TextStore = {
  get(ref: string): Promise<SefariaText>;
  pin(setId: string, refs: string[]): Promise<void>;
  unpin(setId: string): Promise<void>;
  /** Fetches refs not yet stored. Never throws; reports which refs are available and which failed. */
  prefetch(refs: string[]): Promise<{ ok: string[]; failed: string[] }>;
  /** pinnedBytes: refs in any pinned set; cachedBytes: all other stored refs. */
  usage(): Promise<{ pinnedBytes: number; cachedBytes: number }>;
  setMaxBytes(maxBytes: number): Promise<void>;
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

export function fileNameForRef(ref: string): string {
  return `t_${encodeURIComponent(ref)}.json`;
}

export function createTextStore(opts: TextStoreOptions): TextStore {
  let fsAdapter = opts.fs;
  const fs = () => (fsAdapter ??= createExpoFileSystem());
  const now = opts.now ?? Date.now;
  let maxBytes = opts.maxBytes ?? DEFAULT_MAX_BYTES;
  const memory = new Map<string, SefariaText>();
  const inflight = new Map<string, Promise<SefariaText>>();
  let indexPromise: Promise<StoreIndex> | null = null;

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

  const pinnedRefs = (index: StoreIndex) => new Set(Object.values(index.pins).flat());

  const evict = async (index: StoreIndex) => {
    const pinned = pinnedRefs(index);
    let total = Object.values(index.entries).reduce((sum, e) => sum + e.size, 0);
    if (total <= maxBytes) return;
    const candidates = Object.entries(index.entries)
      .filter(([ref]) => !pinned.has(ref))
      .sort(([, a], [, b]) => a.lastAccess - b.lastAccess);
    for (const [ref, entry] of candidates) {
      if (total <= maxBytes) break;
      await fs().remove(entry.file);
      delete index.entries[ref];
      memory.delete(ref);
      total -= entry.size;
    }
  };

  const load = async (ref: string): Promise<SefariaText> => {
    const index = await loadIndex();
    const entry = index.entries[ref];

    const mem = memory.get(ref);
    if (mem && entry) {
      entry.lastAccess = now();
      await saveIndex(index);
      return mem;
    }

    if (entry) {
      const raw = await fs().read(entry.file);
      if (raw) {
        const text = JSON.parse(raw) as SefariaText;
        memory.set(ref, text);
        entry.lastAccess = now();
        await saveIndex(index);
        return text;
      }
      delete index.entries[ref];
    }

    const text = await fetchText(ref, {
      versionHe: opts.versionHe,
      versionEn: opts.versionEn,
      isRestNow: opts.isRestNow,
      fetch: opts.fetch,
    });
    const json = JSON.stringify(text);
    const file = fileNameForRef(ref);
    await fs().write(file, json);
    index.entries[ref] = { file, size: utf8ByteLength(json), lastAccess: now() };
    memory.set(ref, text);
    await evict(index);
    await saveIndex(index);
    return text;
  };

  const get = (ref: string) => {
    const pending = inflight.get(ref);
    if (pending) return pending;
    const p = load(ref).finally(() => inflight.delete(ref));
    inflight.set(ref, p);
    return p;
  };

  return {
    get,
    async pin(setId, refs) {
      const index = await loadIndex();
      index.pins[setId] = [...new Set(refs)];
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
      for (const ref of refs) {
        try {
          await get(ref);
          ok.push(ref);
        } catch {
          failed.push(ref);
        }
      }
      return { ok, failed };
    },
    async usage() {
      const index = await loadIndex();
      const pinned = pinnedRefs(index);
      let pinnedBytes = 0;
      let cachedBytes = 0;
      for (const [ref, e] of Object.entries(index.entries)) {
        if (pinned.has(ref)) pinnedBytes += e.size;
        else cachedBytes += e.size;
      }
      return { pinnedBytes, cachedBytes };
    },
    async setMaxBytes(n) {
      maxBytes = n;
      const index = await loadIndex();
      await evict(index);
      await saveIndex(index);
    },
  };
}
