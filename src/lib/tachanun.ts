// The siddur's Tachanun note: one instruction row where Tachanun is (or would be), saying why it is
// left out today, or, when it is said, when else it is skipped. Pure TypeScript, no React.
import type { Nusach, ServiceId, SiddurSectionId } from './siddur';
import { siddurContent } from './siddur';
import type { TachanunReason, TachanunReasonKey } from './siddurFlags';
import type { SiddurRow } from './siddurReader';

/** The first Tachanun section of each service: the note goes at its start, or where it would be. */
const ANCHOR: Record<Nusach, Partial<Record<ServiceId, SiddurSectionId>>> = {
  ashkenaz: { shacharit: 'vidui', mincha: 'tachanun' },
  edot: { shacharit: 'vidui', mincha: 'vidui' },
};

/** Where each day's rule is written (see `dayReasons` in siddurFlags). */
const SOURCES: Record<TachanunReasonKey, string> = {
  shabbat: 'SA OC 267:1',
  yomTov: 'MB 131:34-35',
  roshChodesh: 'SA OC 131:6',
  cholHamoed: 'SA OC 429:2; Rema OC 131:7',
  chanukah: 'SA OC 131:6',
  purim: 'Rema OC 131:6; MB 131:33',
  purimKatan: 'SA OC 697:1',
  tishaBav: 'SA OC 559:4',
  erevRoshHashana: 'Rema OC 581:3',
  erevYomKippur: 'SA OC 604:2',
  nisan: 'SA OC 429:2',
  pesachSheni: 'Kaf HaChaim 131:98',
  lagBaOmer: 'Rema OC 131:6, 493:2',
  sivan: 'Rema OC 131:7; MB 131:36',
  tuBav: 'SA OC 131:6',
  tuBishvat: 'SA OC 131:6',
  tishrei: 'Rema OC 131:7; Kaf HaChaim 131:98',
};

export type TachanunNote = {
  /** i18n key of the sentence. */
  key: 'siddur.tachanunNote.said' | 'siddur.tachanunNote.today' | 'siddur.tachanunNote.tonight';
  /** i18n key of the day's name, for `{{reason}}`, when Tachanun is not said. */
  reasonKey?: `siddur.tachanunNote.reasons.${TachanunReasonKey}`;
  source: string;
};

/** The note for a service, from `tachanunReason` (null = Tachanun is said). */
export function tachanunNote(reason: TachanunReason | null): TachanunNote {
  if (!reason) return { key: 'siddur.tachanunNote.said', source: 'SA OC 131:4' };
  return {
    key: reason.when === 'today' ? 'siddur.tachanunNote.today' : 'siddur.tachanunNote.tonight',
    reasonKey: `siddur.tachanunNote.reasons.${reason.reason}`,
    source: reason.when === 'tonight' && reason.reason === 'tishaBav' ? 'SA OC 552:12' : SOURCES[reason.reason],
  };
}

const instruction = (text: string, source: string) => ({
  kind: 'instruction' as const,
  runs: [{ text, style: 'instruction' as const }],
  footnotes: [source],
});

/**
 * Puts the note row at the start of the service's first Tachanun section when it is shown, or
 * else at the end of the last shown section before where it would be. `sections` are the shown
 * sections in order; services without Tachanun are returned unchanged.
 */
export function withTachanunNote(
  sections: { id: SiddurSectionId; rows: SiddurRow[] }[],
  nusach: Nusach,
  service: ServiceId,
  text: { en: string; he: string; source: string },
): SiddurRow[][] {
  const out = sections.map((s) => s.rows);
  const anchor = ANCHOR[nusach][service];
  if (!anchor) return out;
  const order = siddurContent(nusach).services[service].map((s) => s.id);
  const anchorAt = order.indexOf(anchor);
  const row: SiddurRow = {
    key: `${anchor}-tachanun`,
    index: 0,
    he: instruction(text.he, text.source),
    en: instruction(text.en, text.source),
    insert: false,
    note: true,
  };
  const shownAt = sections.findIndex((s) => s.id === anchor);
  if (shownAt >= 0) {
    out[shownAt] = [row, ...out[shownAt]];
    return out;
  }
  // The shown sections are a subsequence of the service's order: find each one's place in it.
  let p = 0;
  let before = -1;
  sections.forEach((s, i) => {
    while (p < order.length && order[p] !== s.id) p++;
    if (p++ < anchorAt) before = i;
  });
  if (before >= 0) out[before] = [...out[before], row];
  return out;
}
