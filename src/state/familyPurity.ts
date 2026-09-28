import { create } from 'zustand';

import {
  DEFAULT_CUSTOMS,
  MAX_ENTRIES,
  defaultReminderRules,
  isIsoDate,
  sanitizeCustoms,
  type Entry,
  type FamilyPurityCustoms,
  type ReminderRule,
} from '../lib/familyPurity';
import { KEYS, readJson, removeKey, writeJson } from './familyPurityStorage';

/**
 * Private family purity data. Stored only in SecureStore on this device: never in AsyncStorage,
 * never in the partner sync, never exported. Holds dates and the user's customs only. No XP.
 */
export type FamilyPurityValues = {
  /** True once the stored data has been read. */
  loaded: boolean;
  introSeen: boolean;
  lockEnabled: boolean;
  customs: FamilyPurityCustoms;
  /** Newest first. */
  entries: Entry[];
  reminders: ReminderRule[];
};

type StoredState = { version: 1; introSeen: boolean; lockEnabled: boolean; reminders: ReminderRule[] };

export type FamilyPurityStore = FamilyPurityValues & {
  load: () => Promise<void>;
  markIntroSeen: () => void;
  setLockEnabled: (enabled: boolean) => void;
  setCustoms: (customs: FamilyPurityCustoms) => void;
  /** Saves a new or edited entry (matched by id). Returns false when the history is full. */
  saveEntry: (entry: Entry) => boolean;
  removeEntry: (id: string) => void;
  updateReminder: (id: string, patch: Partial<Omit<ReminderRule, 'id' | 'kind'>>) => void;
  /** Removes every stored key and resets the lock, customs and reminders. */
  deleteAll: () => Promise<void>;
};

export function newEntryId(existing: string[] = []): string {
  let id = '';
  do id = Math.random().toString(36).slice(2, 10).padEnd(8, '0');
  while (existing.includes(id));
  return id;
}

const initial = (): FamilyPurityValues => ({
  loaded: false,
  introSeen: false,
  lockEnabled: false,
  customs: DEFAULT_CUSTOMS,
  entries: [],
  reminders: defaultReminderRules(),
});

function validEntry(e: unknown): e is Entry {
  const x = e as Partial<Entry> | null;
  return (
    !!x &&
    typeof x.id === 'string' &&
    typeof x.dayOne === 'string' &&
    isIsoDate(x.dayOne) &&
    (x.hefsek === undefined || isIsoDate(x.hefsek)) &&
    (x.mikveh === undefined || isIsoDate(x.mikveh))
  );
}

function mergeReminders(stored: unknown): ReminderRule[] {
  const list = Array.isArray(stored) ? (stored as ReminderRule[]) : [];
  return defaultReminderRules().map((d) => {
    const s = list.find((r) => r?.id === d.id);
    return s ? { ...d, enabled: s.enabled === true, at: s.at ?? d.at, daysBefore: s.daysBefore === 1 ? 1 : 0 } : d;
  });
}

// Writes go through one queue so overlapping saves cannot interleave.
let queue: Promise<unknown> = Promise.resolve();
function enqueue(job: () => Promise<void>): Promise<void> {
  const next = queue.then(job);
  queue = next.catch(() => undefined);
  return next;
}

export const useFamilyPurity = create<FamilyPurityStore>()((set, get) => {
  const persistState = () =>
    enqueue(async () => {
      const { introSeen, lockEnabled, reminders } = get();
      await writeJson(KEYS.state, { version: 1, introSeen, lockEnabled, reminders } satisfies StoredState);
    });
  const persistIndex = () => enqueue(() => writeJson(KEYS.index, get().entries.map((e) => e.id)));

  return {
    ...initial(),
    load: async () => {
      if (get().loaded) return;
      const [state, customs, index] = await Promise.all([
        readJson<StoredState>(KEYS.state),
        readJson<FamilyPurityCustoms>(KEYS.customs),
        readJson<string[]>(KEYS.index),
      ]);
      const ids = Array.isArray(index) ? index.filter((i) => typeof i === 'string') : [];
      const entries = (await Promise.all(ids.map((id) => readJson<Entry>(KEYS.entry(id)))))
        .filter(validEntry)
        .map((e) => ({ ...e, customsSnapshot: sanitizeCustoms(e.customsSnapshot) }));
      set({
        loaded: true,
        introSeen: state?.introSeen === true,
        lockEnabled: state?.lockEnabled === true,
        reminders: mergeReminders(state?.reminders),
        customs: sanitizeCustoms(customs),
        entries,
      });
    },
    markIntroSeen: () => {
      set({ introSeen: true });
      void persistState();
    },
    setLockEnabled: (lockEnabled) => {
      set({ lockEnabled });
      void persistState();
    },
    setCustoms: (customs) => {
      const clean = sanitizeCustoms(customs);
      set({ customs: clean });
      void enqueue(() => writeJson(KEYS.customs, clean));
    },
    saveEntry: (entry) => {
      const { entries } = get();
      const isNew = !entries.some((e) => e.id === entry.id);
      if (isNew && entries.length >= MAX_ENTRIES) return false;
      set({ entries: isNew ? [entry, ...entries] : entries.map((e) => (e.id === entry.id ? entry : e)) });
      void enqueue(() => writeJson(KEYS.entry(entry.id), entry));
      if (isNew) void persistIndex();
      return true;
    },
    removeEntry: (id) => {
      set({ entries: get().entries.filter((e) => e.id !== id) });
      // Update the index first, so a crash never leaves an index pointing at nothing.
      void persistIndex().then(() => enqueue(() => removeKey(KEYS.entry(id))));
    },
    updateReminder: (id, patch) => {
      set({ reminders: get().reminders.map((r) => (r.id === id ? { ...r, ...patch } : r)) });
      void persistState();
    },
    deleteAll: async () => {
      const ids = new Set(get().entries.map((e) => e.id));
      const stored = await readJson<string[]>(KEYS.index);
      for (const id of Array.isArray(stored) ? stored : []) ids.add(id);
      set({ ...initial(), loaded: true });
      await enqueue(async () => {
        for (const id of ids) await removeKey(KEYS.entry(id));
        await removeKey(KEYS.index);
        await removeKey(KEYS.customs);
        await removeKey(KEYS.state);
      });
    },
  };
});

/** Unlocked state for this app session; never persisted. */
export type FamilyLockStore = {
  unlocked: boolean;
  /** When the app last left the foreground (ms), or null while it is active. */
  backgroundedAt: number | null;
  unlock: () => void;
  lock: () => void;
  setBackgroundedAt: (at: number | null) => void;
};

export const useFamilyLock = create<FamilyLockStore>()((set) => ({
  unlocked: false,
  backgroundedAt: null,
  unlock: () => set({ unlocked: true }),
  lock: () => set({ unlocked: false }),
  setBackgroundedAt: (backgroundedAt) => set({ backgroundedAt }),
}));
