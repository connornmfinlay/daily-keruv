import type { Anchor, Audience, Highlight, HighlightColor } from './highlights';

/** The server's limit on a shared note's text (and quote). */
export const SHARED_NOTE_MAX = 2000;

/** Whether a (stored, normalised) quote fits the server's limit whole, so it can be shared. */
export const canShareQuote = (quote: string): boolean => quote.length <= SHARED_NOTE_MAX;

/** Whether a highlight can be shared: its quote must fit the server's limit, whole. */
export const canShareHighlight = (h: Pick<Highlight, 'anchor'>): boolean => canShareQuote(h.anchor.quote);

export const NO_AUDIENCE: Audience = { partner: false, allFriends: false, friendIds: [] };
export const PARTNER_ONLY: Audience = { partner: true, allFriends: false, friendIds: [] };

export const isAudienceEmpty = (a: Audience): boolean => !a.partner && !a.allFriends && a.friendIds.length === 0;

/** Sorted, de-duplicated; named friends are redundant once all friends are chosen. */
export function normalizeAudience(a: Audience): Audience {
  return {
    partner: a.partner,
    allFriends: a.allFriends,
    friendIds: a.allFriends ? [] : [...new Set(a.friendIds)].sort(),
  };
}

export const sameAudience = (a: Audience, b: Audience): boolean => {
  const x = normalizeAudience(a);
  const y = normalizeAudience(b);
  return x.partner === y.partner && x.allFriends === y.allFriends && x.friendIds.join() === y.friendIds.join();
};

/** The audience of a highlight: none if private; older shared notes were partner shares. */
export const audienceOf = (h: Pick<Highlight, 'shared' | 'audience'>): Audience =>
  !h.shared ? NO_AUDIENCE : (h.audience ?? PARTNER_ONLY);

/** A note someone else shared with me, as kept on this device (read-only here). */
export type SharedNote = {
  id: string;
  authorId: string;
  /** Their display name, when known (fetched with the notes). */
  authorName?: string | null;
  anchor: Anchor;
  quote: string;
  note: string;
  color: HighlightColor;
  bookId: string;
  /** Server time (ISO) of the last change. */
  updatedAt: string;
  deleted: boolean;
};

/** What changed in the shared set between two snapshots of the highlights store. */
export type SharedChanges = { push: Highlight[]; unshare: Highlight[] };

const isShared = (h: Highlight | undefined): h is Highlight & { sharedId: string } =>
  !!h && h.shared && typeof h.sharedId === 'string';

/**
 * Shared highlights that are new or edited (push), and ones no longer shared or deleted
 * (unshare). Edits are found by object identity: the store replaces only what changed.
 */
export function sharedChanges(prev: readonly Highlight[], next: readonly Highlight[]): SharedChanges {
  const before = new Map(prev.map((h) => [h.id, h]));
  const after = new Map(next.map((h) => [h.id, h]));
  const push = next.filter((h) => isShared(h) && before.get(h.id) !== h);
  const unshare = prev.filter((h) => {
    const now = after.get(h.id);
    return isShared(h) && !(isShared(now) && now.sharedId === h.sharedId);
  });
  return { push, unshare };
}

/** Merge pulled notes into the kept list: the newer change wins; deleted notes are dropped. */
export function mergeSharedNotes(current: readonly SharedNote[], incoming: readonly SharedNote[]): SharedNote[] {
  const byId = new Map(current.map((n) => [n.id, n]));
  for (const n of incoming) {
    const old = byId.get(n.id);
    if (old && old.updatedAt > n.updatedAt) continue;
    if (n.deleted) byId.delete(n.id);
    else byId.set(n.id, n);
  }
  return [...byId.values()];
}

/** Another person's note in the shape the reader and notes list paint (never stored as one's own). */
export function sharedNoteAsHighlight(n: SharedNote): Highlight {
  const at = Date.parse(n.updatedAt) || 0;
  return {
    id: `partner:${n.id}`,
    anchor: n.anchor,
    color: n.color,
    note: n.note || undefined,
    bookId: n.bookId,
    createdAt: at,
    updatedAt: at,
    shared: true,
    sharedId: n.id,
    authorId: n.authorId,
    authorName: n.authorName ?? null,
  };
}

/** A random RFC 4122 v4 uuid (the shared note's id on the server). */
export function newUuid(random: () => number = Math.random): string {
  const hex = Array.from({ length: 32 }, () => Math.floor(random() * 16));
  hex[12] = 4;
  hex[16] = (hex[16] & 0x3) | 0x8;
  const s = hex.map((d) => d.toString(16)).join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20)}`;
}
