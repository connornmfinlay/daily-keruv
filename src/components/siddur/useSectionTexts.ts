import { useEffect, useState } from 'react';

import { allRequests, sectionRefs, sectionVersions, type Nusach, type SiddurSection } from '../../lib/siddur';
import { flattenText, segmentRange } from '../../lib/siddurReader';
import { hasText, type SefariaText } from '../../services/sefaria';
import type { TextStore } from '../../services/textStore';
import { getTextStore } from '../../state/textStore';

export type SectionText = { he: string[]; en: string[] };

/** One empty map, so a nusach switch does not hand the reader a new object every render. */
const NONE: Record<string, SectionText> = {};

/**
 * A section's text from the store, only if it is already stored (never fetches: the siddur
 * download fetches). A segment ref ("X 5") whose node was downloaded instead is sliced from it.
 */
export async function loadSection(
  store: Pick<TextStore, 'has' | 'get'>,
  nusach: Nusach,
  section: SiddurSection,
): Promise<SectionText | null> {
  const pick = (t: SefariaText) => ({ he: flattenText(t.he), en: flattenText(t.en) });
  const loadRef = async (ref: string): Promise<SectionText | null> => {
    const versions = sectionVersions(nusach, section, ref);
    if (await store.has({ ref, versions })) return pick(await store.get(ref, versions));
    const range = segmentRange(ref);
    if (!range) return null;
    const node = allRequests(nusach).find((r) => r.ref === range.node);
    if (!node || !(await store.has(node))) return null;
    const t = pick(await store.get(node.ref, node.versions));
    return { he: t.he.slice(range.from - 1, range.to), en: t.en.slice(range.from - 1, range.to) };
  };
  try {
    const parts: SectionText[] = [];
    for (const ref of sectionRefs(section)) {
      const part = await loadRef(ref);
      // No Hebrew means a bad stored response (the download drops and refetches those): show
      // the section as pending rather than as an empty one.
      if (!part || !hasText(part.he)) return null;
      // Pad to equal length so Hebrew and English stay aligned across the joined parts.
      const n = Math.max(part.he.length, part.en.length);
      const pad = (a: string[]) => [...a, ...Array<string>(n - a.length).fill('')];
      parts.push({ he: pad(part.he), en: pad(part.en) });
    }
    return { he: parts.flatMap((p) => p.he), en: parts.flatMap((p) => p.en) };
  } catch {
    return null;
  }
}

/**
 * Texts of `sections` that are stored, keyed by ref. Looks again for missing ones whenever
 * `refreshKey` changes (e.g. download progress), so sections render as they arrive.
 */
export function useSectionTexts(
  nusach: Nusach,
  sections: SiddurSection[],
  refreshKey: unknown,
): Record<string, SectionText> {
  const [texts, setTexts] = useState<{ nusach: Nusach; byRef: Record<string, SectionText> }>({
    nusach,
    byRef: {},
  });
  const byRef = texts.nusach === nusach ? texts.byRef : NONE;
  const missing = sections.filter((s) => !byRef[s.ref]);
  const missingKey = missing.map((s) => s.ref).join('\n');

  useEffect(() => {
    if (!missingKey) return;
    let active = true;
    const store = getTextStore();
    void Promise.all(missing.map((s) => loadSection(store, nusach, s).then((t) => [s.ref, t] as const))).then(
      (loaded) => {
        if (!active) return;
        const found = loaded.filter((x): x is readonly [string, SectionText] => x[1] !== null);
        if (!found.length) return;
        setTexts((prev) => ({
          nusach,
          byRef: { ...(prev.nusach === nusach ? prev.byRef : {}), ...Object.fromEntries(found) },
        }));
      },
    );
    return () => {
      active = false;
    };
    // `missing` is derived from missingKey.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nusach, missingKey, refreshKey]);

  return byRef;
}
