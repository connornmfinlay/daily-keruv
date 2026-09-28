import AsyncStorage from '@react-native-async-storage/async-storage';

import { DEFAULT_CUSTOMS, MAX_ENTRIES, type Entry } from '../../lib/familyPurity';
import { newEntryId, useFamilyPurity } from '../familyPurity';
import { useSettings } from '../settings';

// In-memory SecureStore, recording every key and the options used.
const mockStore = new Map<string, string>();
const mockOptions: unknown[] = [];
jest.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 'this-device-only',
  getItemAsync: jest.fn(async (key: string, opts: unknown) => {
    mockOptions.push(opts);
    return mockStore.get(key) ?? null;
  }),
  setItemAsync: jest.fn(async (key: string, value: string, opts: unknown) => {
    mockOptions.push(opts);
    mockStore.set(key, value);
  }),
  deleteItemAsync: jest.fn(async (key: string) => {
    mockStore.delete(key);
  }),
}));

const initial = useFamilyPurity.getState();

function entry(id: string, over: Partial<Entry> = {}): Entry {
  return {
    id,
    createdAt: '2026-10-01T00:00:00.000Z',
    dayOne: '2026-10-05',
    customsSnapshot: DEFAULT_CUSTOMS,
    ...over,
  };
}

const flush = () => new Promise((r) => setTimeout(r, 0));
async function settle() {
  await flush();
  await flush();
  await flush();
}

beforeEach(() => {
  mockStore.clear();
  mockOptions.length = 0;
  useFamilyPurity.setState({ ...initial, loaded: false }, true);
});

describe('family purity store', () => {
  it('is off by default in settings', () => {
    expect(useSettings.getState().familyPurityEnabled).toBe(false);
  });

  it('keeps one small SecureStore key per entry, never in AsyncStorage', async () => {
    useFamilyPurity.getState().saveEntry(entry('aaaa1111', { hefsek: '2026-10-10' }));
    useFamilyPurity.getState().saveEntry(entry('bbbb2222'));
    await settle();
    expect([...mockStore.keys()].sort()).toEqual(['fp.entry.aaaa1111', 'fp.entry.bbbb2222', 'fp.index']);
    for (const value of mockStore.values()) expect(value.length).toBeLessThan(600);
    expect(await AsyncStorage.getAllKeys()).not.toEqual(expect.arrayContaining([expect.stringContaining('fp.')]));
    const stored = JSON.stringify([...mockStore.values()]);
    expect(stored).not.toMatch(/note|result|colou?r/i);
  });

  it('uses the this-device-only keychain class for every read and write', async () => {
    useFamilyPurity.getState().saveEntry(entry('aaaa1111'));
    await settle();
    expect(mockOptions.length).toBeGreaterThan(0);
    for (const o of mockOptions) expect(o).toEqual({ keychainAccessible: 'this-device-only' });
  });

  it('loads back what was saved, newest first, with customs, lock and reminders', async () => {
    const s = useFamilyPurity.getState();
    s.markIntroSeen();
    s.setLockEnabled(true);
    s.setCustoms({ ...DEFAULT_CUSTOMS, cleanDays: 6 });
    s.updateReminder('mikvehNight', { enabled: true, daysBefore: 1 });
    s.saveEntry(entry('aaaa1111'));
    s.saveEntry(entry('bbbb2222', { hefsek: '2026-10-10' }));
    await settle();

    useFamilyPurity.setState({ ...initial, loaded: false }, true);
    await useFamilyPurity.getState().load();
    const loaded = useFamilyPurity.getState();
    expect(loaded.loaded).toBe(true);
    expect(loaded.introSeen).toBe(true);
    expect(loaded.lockEnabled).toBe(true);
    expect(loaded.customs.cleanDays).toBe(6);
    expect(loaded.entries.map((e) => e.id)).toEqual(['bbbb2222', 'aaaa1111']);
    const rule = loaded.reminders.find((r) => r.id === 'mikvehNight')!;
    expect(rule).toMatchObject({ enabled: true, daysBefore: 1 });
    expect(loaded.reminders.find((r) => r.id === 'earliestHefsek')!.enabled).toBe(false);
  });

  it('skips damaged entries', async () => {
    mockStore.set('fp.index', JSON.stringify(['good0000', 'bad00000']));
    mockStore.set('fp.entry.good0000', JSON.stringify(entry('good0000')));
    mockStore.set('fp.entry.bad00000', JSON.stringify({ id: 'bad00000', dayOne: 'nope' }));
    await useFamilyPurity.getState().load();
    expect(useFamilyPurity.getState().entries.map((e) => e.id)).toEqual(['good0000']);
  });

  it('caps the history and refuses a new entry when full', async () => {
    const s = useFamilyPurity.getState();
    for (let i = 0; i < MAX_ENTRIES; i++) expect(s.saveEntry(entry(`id${String(i).padStart(6, '0')}`))).toBe(true);
    expect(s.saveEntry(entry('overflow0'))).toBe(false);
    expect(useFamilyPurity.getState().entries).toHaveLength(MAX_ENTRIES);
    // Editing an existing entry is still fine.
    expect(s.saveEntry(entry('id000000', { hefsek: '2026-10-10' }))).toBe(true);
    await settle();
  });

  it('removes one entry and its key', async () => {
    const s = useFamilyPurity.getState();
    s.saveEntry(entry('aaaa1111'));
    s.saveEntry(entry('bbbb2222'));
    await settle();
    s.removeEntry('aaaa1111');
    await settle();
    expect(mockStore.has('fp.entry.aaaa1111')).toBe(false);
    expect(JSON.parse(mockStore.get('fp.index')!)).toEqual(['bbbb2222']);
  });

  it('delete all removes every fp. key and resets lock, customs and reminders', async () => {
    const s = useFamilyPurity.getState();
    s.markIntroSeen();
    s.setLockEnabled(true);
    s.setCustoms({ ...DEFAULT_CUSTOMS, minNiddahDays: 4 });
    s.updateReminder('dayBeforeRest', { enabled: true });
    s.saveEntry(entry('aaaa1111'));
    await settle();
    expect(mockStore.size).toBeGreaterThan(3);

    await useFamilyPurity.getState().deleteAll();
    expect([...mockStore.keys()].filter((k) => k.startsWith('fp.'))).toEqual([]);
    const after = useFamilyPurity.getState();
    expect(after.entries).toEqual([]);
    expect(after.lockEnabled).toBe(false);
    expect(after.customs).toEqual(DEFAULT_CUSTOMS);
    expect(after.reminders.every((r) => !r.enabled)).toBe(true);
  });

  it('generates short unique ids', () => {
    const id = newEntryId(['x']);
    expect(id).toMatch(/^[a-z0-9]{8}$/);
  });
});
