import { allRefs, type Nusach } from '../siddur';
import leaves from './fixtures/siddur-leaves.json';

const LEAVES: Record<Nusach, string[]> = { ashkenaz: leaves.ashkenaz, edot: leaves.edot };

/** A ref is fine if it is a leaf, or a leaf plus a segment: "Node, Leaf 5" or "Node, Leaf 5-7". */
const isLeaf = (known: Set<string>, ref: string) =>
  known.has(ref) || known.has(ref.replace(/ \d+(?:-\d+)?$/, ''));

describe.each(['ashkenaz', 'edot'] as const)('%s siddur refs', (nusach) => {
  it('every ref to download is a leaf node that exists on Sefaria', () => {
    const known = new Set(LEAVES[nusach]);
    const bad = allRefs(nusach).filter((r) => !isLeaf(known, r));
    expect(bad).toEqual([]);
  });
});
