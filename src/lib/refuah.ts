// Names of the sick, filled into the Healing blessing (Refa'einu). Pure TypeScript, no React.
// Personal requests may be added in the relevant blessing of the Amidah (SA OC 119:1).

export type RefuahGender = 'm' | 'f';

export type RefuahEntry = {
  id: string;
  name: string;
  /** The mother's name. */
  parentName: string;
  gender: RefuahGender;
  /** Only active names are filled into the prayer. */
  active: boolean;
};

export type RefuahNames = { he: string; en: string };

const clean = (s: string) => s.trim().replace(/\s+/g, ' ');

/**
 * The active names as they are said in the prayer, or null when there are none (the source's
 * placeholder is then shown unchanged).
 * Hebrew: `לַחוֹלֶה א בֶּן ב וְלַחוֹלָה ג בַּת ד`; English: `for the ailing A son of B, and …`.
 */
export function formatRefuahNames(entries: readonly RefuahEntry[]): RefuahNames | null {
  const list = entries
    .filter((e) => e.active && clean(e.name))
    .map((e) => ({ ...e, name: clean(e.name), parentName: clean(e.parentName) }));
  if (!list.length) return null;
  const he = list
    .map((e, i) => {
      const who = e.gender === 'f' ? 'לַחוֹלָה' : 'לַחוֹלֶה';
      const of = e.gender === 'f' ? 'בַּת' : 'בֶּן';
      const one = e.parentName ? `${who} ${e.name} ${of} ${e.parentName}` : `${who} ${e.name}`;
      return i === 0 ? one : `וְ${one}`;
    })
    .join(' ');
  const en = list
    .map((e) => {
      const of = e.gender === 'f' ? 'daughter of' : 'son of';
      return e.parentName ? `for the ailing ${e.name} ${of} ${e.parentName}` : `for the ailing ${e.name}`;
    })
    .join(', and ');
  return { he, en };
}
