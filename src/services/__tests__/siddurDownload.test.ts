import { allRequests } from '../../lib/siddur';
import type { FileSystemAdapter } from '../fileSystem';
import { RestWindowError } from '../sefaria';
import {
  downloadSiddur,
  MAX_CONCURRENCY,
  pinSetId,
  repairSiddur,
  siddurStatus,
  switchNusach,
} from '../siddurDownload';
import { cacheKey, createTextStore, INDEX_FILE } from '../textStore';

const refOf = (url: string) => decodeURIComponent(url.split('/texts/')[1].split('?')[0]);

function setup(failRefs: string[] = [], noHebrewRefs: string[] = []) {
  const files = new Map<string, string>();
  const fs: FileSystemAdapter = {
    read: async (name) => files.get(name) ?? null,
    write: async (name, content) => {
      files.set(name, content);
    },
    remove: async (name) => {
      files.delete(name);
    },
  };
  let active = 0;
  let maxActive = 0;
  const fetch = jest.fn(async (url: string) => {
    const ref = refOf(url);
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise((r) => setTimeout(r, 0));
    active--;
    if (failRefs.includes(ref)) return { ok: false, status: 500, json: async () => ({}) };
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ref,
        versions: [
          { language: 'he', versionTitle: 'He', text: noHebrewRefs.includes(ref) ? [] : ['א'] },
          { language: 'en', versionTitle: 'En', text: ['a'] },
        ],
      }),
    };
  });
  let rest = false;
  const store = createTextStore({ fs, fetch, isRestNow: () => rest });
  const index = () => JSON.parse(files.get(INDEX_FILE) ?? '{"entries":{},"pins":{}}');
  return {
    store,
    fetch,
    index,
    maxActive: () => maxActive,
    setRest: (v: boolean) => {
      rest = v;
    },
  };
}

const keys = (n: 'ashkenaz' | 'edot') => allRequests(n).map((r) => cacheKey(r.ref, r.versions));

describe('downloadSiddur', () => {
  it('fetches every ref with its versions, pins them all, at most 3 at a time', async () => {
    const t = setup();
    const progress = jest.fn();
    const total = allRequests('ashkenaz').length;
    const res = await downloadSiddur('ashkenaz', { store: t.store, onProgress: progress });
    expect(res).toEqual({ ok: total, failed: [] });
    expect(t.fetch).toHaveBeenCalledTimes(total);
    expect(t.maxActive()).toBeLessThanOrEqual(MAX_CONCURRENCY);
    expect(t.maxActive()).toBeGreaterThan(1);
    expect(t.index().pins[pinSetId('ashkenaz')].sort()).toEqual(keys('ashkenaz').sort());
    expect(progress).toHaveBeenLastCalledWith(total, total);
    // Section and per-leaf overrides reach the network: Hallel's psalms ask for Metsudah under its
    // full title, its opening blessing for Daat.
    const urlOf = (leaf: string) =>
      t.fetch.mock.calls.map((c) => c[0] as string).find((u) => refOf(u).endsWith(`Rosh Chodesh, Hallel, ${leaf}`))!;
    expect(decodeURIComponent(urlOf('Psalm 113'))).toContain('version=hebrew|The Metsudah siddur: a new linear siddur');
    expect(decodeURIComponent(urlOf('Berakhah before the Hallel'))).toContain('version=hebrew|Daat Siddur Ashkenaz&');
    expect(await siddurStatus('ashkenaz', t.store)).toEqual({
      status: 'complete',
      bytes: expect.any(Number),
    });
  });

  it('resumes: refs already stored are not fetched again', async () => {
    const t = setup();
    const reqs = allRequests('edot');
    await t.store.get(reqs[0].ref, reqs[0].versions);
    await t.store.get(reqs[1].ref, reqs[1].versions);
    t.fetch.mockClear();
    const progress = jest.fn();
    const res = await downloadSiddur('edot', { store: t.store, onProgress: progress });
    expect(res.ok).toBe(reqs.length);
    expect(t.fetch).toHaveBeenCalledTimes(reqs.length - 2);
    expect(progress).toHaveBeenNthCalledWith(1, 2, reqs.length);
  });

  it('reports failed refs and leaves status partial', async () => {
    const reqs = allRequests('ashkenaz');
    const bad = [reqs[3].ref, reqs[7].ref];
    const t = setup(bad);
    const res = await downloadSiddur('ashkenaz', { store: t.store });
    expect(res.failed.sort()).toEqual([...bad].sort());
    expect(res.ok).toBe(reqs.length - 2);
    const st = await siddurStatus('ashkenaz', t.store);
    expect(st.status).toBe('partial');
    expect(st.bytes).toBeGreaterThan(0);
    expect((await siddurStatus('edot', t.store)).status).toBe('none');
  });

  it('refuses to fetch during a rest window', async () => {
    const t = setup();
    t.setRest(true);
    await expect(downloadSiddur('ashkenaz', { store: t.store })).rejects.toBeInstanceOf(
      RestWindowError,
    );
    expect(t.fetch).not.toHaveBeenCalled();
  });

  it('stops when a rest window starts mid-download', async () => {
    const t = setup();
    t.fetch.mockImplementationOnce(async () => {
      t.setRest(true);
      throw new Error('offline');
    });
    await expect(downloadSiddur('ashkenaz', { store: t.store })).rejects.toBeInstanceOf(
      RestWindowError,
    );
    expect(t.fetch.mock.calls.length).toBeLessThanOrEqual(MAX_CONCURRENCY);
  });

  it('stops when aborted', async () => {
    const t = setup();
    const ctrl = new AbortController();
    ctrl.abort(new Error('stop'));
    await expect(
      downloadSiddur('ashkenaz', { store: t.store, signal: ctrl.signal }),
    ).rejects.toThrow('stop');
    expect(t.fetch).not.toHaveBeenCalled();
  });
});

describe('empty sections', () => {
  it('does not keep a ref that came back without Hebrew, so it is fetched again', async () => {
    const [r] = allRequests('ashkenaz');
    const t = setup([], [r.ref]);
    const result = await downloadSiddur('ashkenaz', { store: t.store });
    expect(result.failed).toEqual([r.ref]);
    expect(await t.store.has(r)).toBe(false);
    expect((await siddurStatus('ashkenaz', t.store)).status).toBe('partial');
  });

  it('repairSiddur drops stored entries with no Hebrew (e.g. from an older build)', async () => {
    const requests = allRequests('ashkenaz');
    const bad = requests.find((r) => r.ref.endsWith('Tachanun, Half Kaddish'))!;
    const t = setup([], [bad.ref]);
    // An older build stored whatever Sefaria returned: simulate that entry.
    await t.store.get(bad.ref, bad.versions);
    const others = requests.filter((r) => r !== bad);
    for (const r of others) await t.store.get(r.ref, r.versions);
    expect((await siddurStatus('ashkenaz', t.store)).status).toBe('complete');

    expect(await repairSiddur('ashkenaz', t.store)).toEqual([bad.ref]);
    expect(await t.store.has(bad)).toBe(false);
    expect(await t.store.has(others[0])).toBe(true);
    expect(await repairSiddur('ashkenaz', t.store)).toEqual([]);
  });
});

describe('switchNusach', () => {
  it('keeps the old nusach pinned until the new one is complete', async () => {
    const edot = allRequests('edot');
    const t = setup([edot[0].ref]);
    await downloadSiddur('ashkenaz', { store: t.store });

    const partial = await switchNusach('ashkenaz', 'edot', t.store);
    expect(partial.failed).toEqual([edot[0].ref]);
    expect(t.index().pins[pinSetId('ashkenaz')]).toBeDefined();
    expect((await siddurStatus('ashkenaz', t.store)).status).toBe('complete');

    t.fetch.mockClear();
    t.fetch.mockImplementation(async (url: string) => ({
      ok: true,
      status: 200,
      json: async () => ({
        ref: refOf(url),
        versions: [{ language: 'he', versionTitle: 'He', text: ['א'] }],
      }),
    }));
    const done = await switchNusach('ashkenaz', 'edot', t.store);
    expect(done).toEqual({ ok: edot.length, failed: [] });
    expect(t.fetch).toHaveBeenCalledTimes(1); // resumed
    expect(t.index().pins[pinSetId('ashkenaz')]).toBeUndefined();
    expect(t.index().pins[pinSetId('edot')]).toHaveLength(edot.length);
  });
});
