/** Received friend nudges (pure): which ones to show. */
import { NUDGE_MAX_AGE_DAYS } from './nudges';

type Received = { id: string; sender: string; day: string; createdAt: string };

const DAY_MS = 24 * 60 * 60 * 1000;
const dayNumber = (day: string) => Math.floor(Date.parse(`${day}T00:00:00Z`) / DAY_MS);

/**
 * Nudges from current friends that I have not seen, from today or the last few days, one per
 * id, newest first.
 */
export function pickFriendIncoming<T extends Received>(
  nudges: T[],
  o: { friendIds: string[]; seen: string[]; today: string },
): T[] {
  const friends = new Set(o.friendIds);
  const seen = new Set(o.seen);
  const ids = new Set<string>();
  const out: T[] = [];
  for (const n of nudges) {
    if (!friends.has(n.sender) || seen.has(n.id) || ids.has(n.id)) continue;
    const age = dayNumber(o.today) - dayNumber(n.day);
    // A day ahead is allowed: the sender may be in an earlier timezone.
    if (age < -1 || age > NUDGE_MAX_AGE_DAYS) continue;
    ids.add(n.id);
    out.push(n);
  }
  return out.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
}
