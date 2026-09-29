/**
 * Downloads the whole weekday siddur for a nusach once and pins it in the text store, so it
 * works fully offline and is never evicted. Nothing is fetched during a rest window.
 */
import { allRequests, type Nusach } from '../lib/siddur';
import { hasText, RestWindowError } from './sefaria';
import type { TextStore } from './textStore';

export const MAX_CONCURRENCY = 3;

export type SiddurStatus = 'none' | 'partial' | 'complete';

export type SiddurStore = Pick<
  TextStore,
  'get' | 'has' | 'remove' | 'stat' | 'pin' | 'unpin' | 'isRestNow'
>;

export type DownloadOptions = {
  store: SiddurStore;
  /** Called with (refs stored, total refs) at the start and after each ref. */
  onProgress?: (done: number, total: number) => void;
  signal?: AbortSignal;
};

export const pinSetId = (nusach: Nusach) => `siddur-${nusach}`;

/**
 * Fetches every siddur ref for `nusach` (with its he/en versions) that is not already stored,
 * at most MAX_CONCURRENCY at a time, and pins the set. Resumable: stored refs are skipped.
 * `ok` counts refs now stored; `failed` lists refs whose fetch failed.
 * Throws RestWindowError (before or during the download) when a rest window is in effect, and
 * the signal's reason when aborted.
 */
export async function downloadSiddur(
  nusach: Nusach,
  { store, onProgress, signal }: DownloadOptions,
): Promise<{ ok: number; failed: string[] }> {
  if (store.isRestNow()) throw new RestWindowError();
  const requests = allRequests(nusach);
  // Pin first so refs fetched so far are protected from cache eviction while resuming later.
  await store.pin(pinSetId(nusach), requests);

  const todo: typeof requests = [];
  for (const r of requests) if (!(await store.has(r))) todo.push(r);

  const total = requests.length;
  let done = total - todo.length;
  const failed: string[] = [];
  onProgress?.(done, total);

  let next = 0;
  let rest = false;
  const worker = async () => {
    while (next < todo.length && !signal?.aborted && !rest) {
      if (store.isRestNow()) {
        rest = true;
        return;
      }
      const { ref, versions } = todo[next++];
      try {
        const text = await store.get(ref, versions);
        // Every siddur section has Hebrew: a text without it is a bad response, so drop it
        // rather than pin an empty section for good.
        if (!hasText(text.he)) {
          await store.remove({ ref, versions });
          failed.push(ref);
          continue;
        }
        done++;
        onProgress?.(done, total);
      } catch (e) {
        if (e instanceof RestWindowError) rest = true;
        else failed.push(ref);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(MAX_CONCURRENCY, todo.length) }, worker));

  if (rest) throw new RestWindowError();
  if (signal?.aborted) throw signal.reason ?? new Error('Siddur download aborted');
  return { ok: done, failed };
}

/**
 * Removes stored siddur refs of `nusach` that hold no Hebrew text (an older build could store
 * an empty Sefaria response, which then showed as an empty section for good), so the next
 * download fetches them again. Reads only what is stored, never the network. Returns the refs
 * removed.
 */
export async function repairSiddur(
  nusach: Nusach,
  store: Pick<TextStore, 'get' | 'has' | 'remove'>,
): Promise<string[]> {
  const removed: string[] = [];
  for (const r of allRequests(nusach)) {
    if (!(await store.has(r))) continue;
    try {
      if (hasText((await store.get(r.ref, r.versions)).he)) continue;
    } catch {
      continue; // unreadable now (e.g. a rest window): leave it for the next run
    }
    await store.remove(r);
    removed.push(r.ref);
  }
  return removed;
}

/** How much of the nusach's siddur is stored, and its size on disk. */
export async function siddurStatus(
  nusach: Nusach,
  store: Pick<TextStore, 'stat'>,
): Promise<{ status: SiddurStatus; bytes: number }> {
  const requests = allRequests(nusach);
  const { stored, bytes } = await store.stat(requests);
  const status = stored === 0 ? 'none' : stored < requests.length ? 'partial' : 'complete';
  return { status, bytes };
}

/**
 * Downloads `to`, then unpins `from` only once `to` is complete, so the user always has a
 * working siddur. Returns the download result for `to`.
 */
export async function switchNusach(
  from: Nusach,
  to: Nusach,
  store: SiddurStore,
  opts: Omit<DownloadOptions, 'store'> = {},
): Promise<{ ok: number; failed: string[] }> {
  const result = await downloadSiddur(to, { ...opts, store });
  if (from !== to && (await siddurStatus(to, store)).status === 'complete') {
    await store.unpin(pinSetId(from));
  }
  return result;
}
