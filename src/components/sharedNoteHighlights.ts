import type { TFunction } from 'i18next';
import { useMemo } from 'react';

import type { Audience, Highlight } from '../lib/highlights';
import { sharedNoteAsHighlight } from '../lib/sharedNotes';
import type { Friend } from '../services/friends';
import { useFriends } from '../state/friends';
import { usePartnerNotes } from '../state/sharedNotes';
import { usePartner } from '../state/partner';
import { usePartnerName } from './partnerName';

/**
 * Notes others shared with me (the partner's and friends'), in the shape the reader and the
 * notes list paint, each with its author's name and whether they are the partner or a friend.
 */
export function useOthersNotes(): Highlight[] {
  const notes = usePartnerNotes((s) => s.notes);
  const friends = useFriends((s) => s.friends);
  const partnerName = usePartnerName();
  const partnerId = usePartner((s) => s.partnerId);
  return useMemo(
    () =>
      notes.map((n) => {
        const h = sharedNoteAsHighlight(n);
        const friend = friends.find((f) => f.id === n.authorId);
        const kind = !friend && partnerId && n.authorId === partnerId ? 'partner' : 'friend';
        const name = n.authorName ?? friend?.name ?? (kind === 'partner' ? partnerName : null);
        return { ...h, authorKind: kind, authorName: name } as Highlight;
      }),
    [notes, friends, partnerName, partnerId],
  );
}

/** "Shared with your partner, all friends, Dana." (or a private line). */
export function audienceSummary(
  t: TFunction,
  a: Audience | null,
  partnerName: string | null | undefined,
  friends: readonly Friend[],
): string {
  if (!a || (!a.partner && !a.allFriends && a.friendIds.length === 0)) return t('highlights.sharePrivate');
  const who: string[] = [];
  if (a.partner) who.push(partnerName || t('highlights.shareWhoPartner'));
  if (a.allFriends) who.push(t('highlights.shareWhoAllFriends'));
  else for (const id of a.friendIds) who.push(friends.find((f) => f.id === id)?.name || t('highlights.shareWhoFriend'));
  return t('highlights.shareSummary', { who: who.join(', ') });
}
