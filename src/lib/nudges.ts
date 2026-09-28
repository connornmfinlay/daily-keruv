/**
 * Partner nudges (pure). A nudge is a small preset encouragement one partner sends the other.
 * Sent at most once a day, never during a Shabbat / Yom Tov window, and shown to the receiver
 * the next time the app is opened outside such a window. Only id, kind and dates leave the device.
 */

export const NUDGE_KINDS = ['cheer', 'thinking', 'together'] as const;
export type NudgeKind = (typeof NUDGE_KINDS)[number];

export function isNudgeKind(value: unknown): value is NudgeKind {
  return typeof value === 'string' && (NUDGE_KINDS as readonly string[]).includes(value);
}

/** One row of the shared `nudges` table. */
export type NudgeEvent = {
  /** Unique per nudge; the dedupe key. */
  clientId: string;
  /** Supabase user id of the sender. */
  sender: string;
  kind: NudgeKind;
  /** The sender's civil day, 'YYYY-MM-DD'; the rate limit is one nudge per sender per day. */
  day: string;
  /** ISO timestamp. */
  createdAt: string;
};

/** Why a nudge cannot be sent (or shown) right now. */
export type NudgeBlock = 'off' | 'rest' | 'limit';

/** Nudges older than this many days are not shown. */
export const NUDGE_MAX_AGE_DAYS = 2;
/** How many seen nudge ids are remembered on the device. */
export const NUDGE_SEEN_CAP = 50;

const DAY_MS = 24 * 60 * 60 * 1000;

function dayNumber(day: string): number {
  return Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS);
}

/** First reason a nudge may not be sent now, or null if it may. */
export function sendBlock(o: {
  enabled: boolean;
  restNow: boolean;
  lastSentDay: string | null;
  today: string;
}): NudgeBlock | null {
  if (!o.enabled) return 'off';
  if (o.restNow) return 'rest';
  if (o.lastSentDay !== null && o.lastSentDay >= o.today) return 'limit';
  return null;
}

/** One nudge per clientId (the first seen), oldest first. */
export function dedupeNudges(list: NudgeEvent[]): NudgeEvent[] {
  const byId = new Map<string, NudgeEvent>();
  for (const n of list) if (!byId.has(n.clientId)) byId.set(n.clientId, n);
  return [...byId.values()].sort((a, b) => {
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? -1 : 1;
    return a.clientId < b.clientId ? -1 : 1;
  });
}

/**
 * The nudge to show: the newest one from my partner that I have not seen, from today or
 * the last few days. Nothing while in a rest window or with nudges turned off.
 */
export function pickIncoming(
  nudges: NudgeEvent[],
  o: { myId: string; seen: string[]; today: string; restNow: boolean; enabled: boolean },
): NudgeEvent | null {
  if (!o.enabled || o.restNow) return null;
  const seen = new Set(o.seen);
  const todayN = dayNumber(o.today);
  const fresh = dedupeNudges(nudges).filter((n) => {
    if (n.sender === o.myId || seen.has(n.clientId)) return false;
    const age = todayN - dayNumber(n.day);
    // A day ahead is allowed: the sender may be in an earlier timezone.
    return age >= -1 && age <= NUDGE_MAX_AGE_DAYS;
  });
  return fresh.length > 0 ? fresh[fresh.length - 1] : null;
}

/** The oldest day (inclusive) worth fetching from the server. */
export function oldestNudgeDay(today: string): string {
  return new Date((dayNumber(today) - NUDGE_MAX_AGE_DAYS) * DAY_MS).toISOString().slice(0, 10);
}

/** Add an id to the remembered seen list, newest last, capped. */
export function markSeen(seen: string[], id: string): string[] {
  return [...seen.filter((s) => s !== id), id].slice(-NUDGE_SEEN_CAP);
}
