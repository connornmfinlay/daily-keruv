import AsyncStorage from '@react-native-async-storage/async-storage';
import { act, renderHook, waitFor } from '@testing-library/react-native';

import { allRequests } from '../../lib/siddur';
import type { FileSystemAdapter } from '../../services/fileSystem';
import { pinSetId } from '../../services/siddurDownload';
import { createTextStore, INDEX_FILE, type TextStore } from '../../services/textStore';
import { useSettings } from '../settings';
import {
  ensureSiddur,
  nusachFor,
  SIDDUR_CONTENT_VERSION,
  SIDDUR_STORAGE_KEY,
  useSiddur,
  useSiddurDownload,
} from '../siddur';

const files = new Map<string, string>();
let rest = false;
const fetchMock = jest.fn(async (url: string) => ({
  ok: true,
  status: 200,
  json: async () => ({
    ref: decodeURIComponent(url.split('/texts/')[1].split('?')[0]),
    versions: [{ language: 'he', versionTitle: 'He', text: ['א'] }],
  }),
}));

function memoryStore(): TextStore {
  const fs: FileSystemAdapter = {
    read: async (n) => files.get(n) ?? null,
    write: async (n, c) => {
      files.set(n, c);
    },
    remove: async (n) => {
      files.delete(n);
    },
  };
  return createTextStore({ fs, fetch: fetchMock, isRestNow: () => rest });
}

let mockStore: TextStore;
jest.mock('../textStore', () => ({ getTextStore: () => mockStore }));

const pins = () => JSON.parse(files.get(INDEX_FILE) ?? '{"pins":{}}').pins;
const initialSiddur = useSiddur.getState();
const initialSettings = useSettings.getState();

beforeEach(async () => {
  files.clear();
  rest = false;
  fetchMock.mockClear();
  mockStore = memoryStore();
  useSiddur.setState(initialSiddur, true);
  useSettings.setState(initialSettings, true);
  await AsyncStorage.clear();
});

describe('ensureSiddur', () => {
  it('downloads the nusach and records progress and status', async () => {
    await ensureSiddur('ashkenaz');
    const total = allRequests('ashkenaz').length;
    expect(useSiddur.getState()).toMatchObject({
      nusach: 'ashkenaz',
      status: 'complete',
      progress: { done: total, total },
      lastError: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(total);
  });

  it('shares one run between concurrent calls for the same nusach', async () => {
    await Promise.all([ensureSiddur('edot'), ensureSiddur('edot')]);
    expect(fetchMock).toHaveBeenCalledTimes(allRequests('edot').length);
  });

  it('records a rest-window block without fetching', async () => {
    rest = true;
    await ensureSiddur('ashkenaz');
    expect(useSiddur.getState()).toMatchObject({ status: 'none', lastError: 'rest' });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('releases the other nusach once the new one is complete', async () => {
    await ensureSiddur('ashkenaz');
    expect(pins()[pinSetId('ashkenaz')]).toBeDefined();
    await ensureSiddur('edot');
    expect(pins()[pinSetId('ashkenaz')]).toBeUndefined();
    expect(pins()[pinSetId('edot')]).toBeDefined();
  });

  it('re-downloads sections an older build stored without Hebrew, once per content version', async () => {
    const edot = allRequests('edot');
    const bad = edot[edot.length - 1];
    const englishOnly = async (url: string) => ({
      ok: true,
      status: 200,
      json: async () => ({
        ref: decodeURIComponent(url.split('/texts/')[1].split('?')[0]),
        versions: [{ language: 'en', versionTitle: 'En', text: ['a'] }],
      }),
    });
    fetchMock.mockImplementationOnce(englishOnly);
    await mockStore.get(bad.ref, bad.versions);
    for (const r of edot.slice(0, -1)) await mockStore.get(r.ref, r.versions);
    fetchMock.mockClear();

    await ensureSiddur('edot');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toContain(encodeURIComponent(bad.ref));
    expect(useSiddur.getState()).toMatchObject({
      status: 'complete',
      contentVersion: SIDDUR_CONTENT_VERSION,
    });

    fetchMock.mockClear();
    await ensureSiddur('edot');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('does not persist an in-progress status', async () => {
    useSiddur.setState({ nusach: 'edot', status: 'downloading' });
    const saved = JSON.parse((await AsyncStorage.getItem(SIDDUR_STORAGE_KEY))!);
    expect(saved.state.status).toBe('partial');
  });
});

describe('nusachFor', () => {
  it('maps the tradition setting to a nusach', () => {
    expect(nusachFor('ashkenazi')).toBe('ashkenaz');
    expect(nusachFor('sephardi')).toBe('edot');
  });
});

describe('useSiddurDownload', () => {
  it('starts on mount and again when the tradition changes', async () => {
    const { result } = await renderHook(() => useSiddurDownload());
    await waitFor(() => expect(result.current.status).toBe('complete'));
    expect(result.current.nusach).toBe('ashkenaz');

    await act(async () => useSettings.getState().setTradition('sephardi'));
    await waitFor(() =>
      expect(result.current).toMatchObject({ nusach: 'edot', status: 'complete' }),
    );
    expect(pins()[pinSetId('ashkenaz')]).toBeUndefined();
  });
});
