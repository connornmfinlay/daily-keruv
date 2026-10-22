// Weekday siddur structure: which Sefaria refs make up each service, and which sections and
// inline inserts apply today. Pure TypeScript, no React. Data lives in src/content/siddur/.
// Spec: .work/research/sefaria.md §B (versions, licences) and §C (refs, insert positions).
import { HDate, months } from '@hebcal/core';
import { dayIn, getZmanim, type Loc } from './calendar';
import { ASHKENAZ } from '@/content/siddur/ashkenaz';
import { EDOT } from '@/content/siddur/edot';
import type { SiddurFlags } from './siddurFlags';

export type Nusach = 'ashkenaz' | 'edot';

export type ServiceId =
  | 'shacharit'
  | 'mincha'
  | 'maariv'
  | 'kriatShemaAlHamita'
  | 'birkatHamazon'
  | 'meeinShalosh'
  | 'asherYatzar'
  | 'brachotFood'
  | 'tefilatHaderech'
  | 'boreiNefashot'
  | 'brachotSights'
  | 'havdalah'
  | 'birkatHalevana'
  | 'chanukahLights';

export const SERVICE_IDS: readonly ServiceId[] = [
  'shacharit',
  'mincha',
  'maariv',
  'kriatShemaAlHamita',
  'birkatHamazon',
  'meeinShalosh',
  'boreiNefashot',
  'asherYatzar',
  'brachotFood',
  'tefilatHaderech',
  'brachotSights',
  'havdalah',
  'birkatHalevana',
  'chanukahLights',
];

/**
 * Keep candle lighting available from 24 Kislev through the eighth day of Chanukah.
 * Absolute-day arithmetic also handles years with a short Kislev.
 */
export function visibleServices(now: Date, location: Loc | null): readonly ServiceId[] {
  let day = new HDate(location ? dayIn(now, location.timeZone) : now);
  const sunset = location ? getZmanim(now, location).sunset : null;
  if (sunset && now >= sunset) day = day.next();
  const start = new HDate(25, months.KISLEV, day.getFullYear()).abs();
  const inSeason = day.abs() >= start - 1 && day.abs() <= start + 7;
  return SERVICE_IDS.filter((id) => id !== 'chanukahLights' || inSeason);
}

/**
 * A section of a service. Ids are unique within a service; the same id is reused across
 * services for the same prayer (e.g. `amidah` is where the Amidah starts in Shacharit,
 * Mincha and Maariv), which is what kavanah lessons link to.
 */
export type SiddurSectionId =
  // Preparatory prayers
  | 'modehAni'
  | 'netilatYadayim'
  | 'tzitzit'
  | 'torahStudy'
  | 'tallit'
  | 'tefillin'
  | 'maTovu'
  | 'adonOlam'
  | 'yigdal'
  | 'akedah'
  | 'sovereigntyOfHeaven'
  | 'petichatEliyahu'
  | 'hannahsPrayer'
  | 'morningPrayer'
  | 'ketoret'
  | 'asherYatzar'
  | 'torahBlessings'
  | 'elokaiNeshama'
  | 'morningBlessings'
  | 'hodu'
  | 'pesukeiDezimra'
  | 'offerings'
  // Shema
  | 'vehuRachum'
  | 'viyehiNoam'
  | 'veyitenLekha'
  | 'barchu'
  | 'shema'
  // Amidah (`amidah` is its first blessing, or the whole Amidah where Sefaria has one node)
  | 'amidah'
  | 'amidahDivineMight'
  | 'amidahKedushah'
  | 'amidahHolinessOfGod'
  | 'amidahKnowledge'
  | 'amidahRepentance'
  | 'amidahForgiveness'
  | 'amidahRedemption'
  | 'amidahHealing'
  | 'amidahProsperity'
  | 'amidahIngathering'
  | 'amidahJustice'
  | 'amidahAgainstEnemies'
  | 'amidahRighteous'
  | 'amidahJerusalem'
  | 'amidahKingdomOfDavid'
  | 'amidahResponseToPrayer'
  | 'amidahTempleService'
  | 'amidahThanksgiving'
  | 'amidahBirkatKohanim'
  | 'amidahPeace'
  | 'amidahConcluding'
  // After the Amidah
  | 'hallel'
  | 'avinuMalkeinu'
  | 'vidui'
  | 'tachanun'
  | 'tachanunMonThu'
  | 'nefilatApayim'
  | 'tachanunGodOfIsrael'
  | 'shomerYisrael'
  | 'halfKaddish'
  | 'torahReading'
  | 'ashrei'
  | 'lamenatzeach'
  | 'uvaLetzion'
  | 'beitYaakov'
  | 'musafRoshChodesh'
  | 'kaddishShalem'
  | 'songOfTheDay'
  | 'barchiNafshi'
  | 'kaveh'
  | 'sefiratHaomer'
  | 'aleinu'
  | 'mournersKaddish'
  | 'ledavid'
  | 'sixRemembrances'
  | 'thirteenPrinciples'
  // Edot Rosh Chodesh versions of the closing prayers (the `Rosh Hodesh` node)
  | 'uvaLetzionRoshChodesh'
  | 'songOfTheDayRoshChodesh'
  | 'kavehRoshChodesh'
  | 'ketoretRoshChodesh'
  | 'aleinuRoshChodesh'
  // Other services
  | 'kriatShemaAlHamita'
  | 'birkatHamazon'
  | 'meeinShalosh'
  | 'brachot'
  | 'tefilatHaderech'
  | 'boreiNefashot'
  | 'brachotSights'
  | 'havdalah'
  | 'birkatHalevana'
  | 'chanukahLights';

/**
 * Declarative predicate over SiddurFlags and the weekday. Every key given must hold (AND);
 * `any` holds when at least one of its conditions does. For nullable flags, `true` means
 * "set to anything" and `false` means "not set".
 */
export type Condition = {
  yaalehVeyavo?: boolean;
  alHanissim?: boolean | 'chanukah' | 'purim';
  hallel?: boolean | 'full' | 'partial';
  hallelBracha?: boolean;
  tachanun?: boolean;
  lamenatzeach?: boolean;
  avinuMalkeinu?: boolean;
  rainPhrase?: SiddurFlags['rainPhrase'];
  rainRequest?: SiddurFlags['rainRequest'];
  aseretYemeiTeshuva?: boolean;
  aneinu?: boolean;
  motzaeiShabbat?: boolean;
  motzaeiYomTov?: boolean | NonNullable<SiddurFlags['motzaeiYomTov']>;
  /** Shabbat or Yom Tov (at Maariv: the coming day). */
  isRestDay?: boolean;
  yomTovThisWeek?: boolean;
  roshChodesh?: boolean;
  cholHamoed?: boolean;
  ledavid?: boolean;
  /** `true` = any public fast; a name = that fast only. */
  fastDay?: boolean | NonNullable<SiddurFlags['fastDay']>;
  /** omerDay != null */
  omer?: boolean;
  /** 0 = Sunday … 6 = Saturday */
  weekdays?: number[];
  any?: Condition[];
};

/**
 * An inline insert inside a section. A segment that the rule matches is shown only when
 * `when` holds.
 * - By number (Ashkenaz): 1-based segment `segment`, or the range `segment`..`to`.
 * - By text (Edot, whose numbering differs between services): matches a segment whose
 *   leading `<small>`/`<big>` heading contains, or whose text starts with, one of
 *   `matchHe` (tags and nikud are ignored). `notHe` vetoes the match when found anywhere
 *   in the segment, e.g. a segment that offers both the summer and winter wording inline.
 */
/**
 * Hides segments when `when` does not hold; when it holds they are today's inserts, unless `quiet`
 * (part of the text on the days it is said at all, e.g. the spices in Havdalah after Shabbat).
 */
export type SegmentRule = (
  | { segment: number; to?: number; when: Condition }
  | { matchHe: string | string[]; notHe?: string | string[]; when: Condition }
) & { quiet?: boolean };

export type SiddurSection = {
  id: SiddurSectionId;
  titleEn: string;
  titleHe: string;
  /** Full Sefaria ref, e.g. "Siddur Ashkenaz, Weekday, Shacharit, Amidah, Patriarchs". */
  ref: string;
  /**
   * For a parent node ("Siddur Ashkenaz, Weekday, Shacharit, Pesukei Dezimra"), which Sefaria's
   * text API refuses to serve: the leaf refs to fetch instead, shown in order as one section.
   * `ref` is then only the section's identity.
   */
  refs?: string[];
  /** No freely licensed English exists (research §B): show Hebrew only. */
  hebrewOnly?: boolean;
  /**
   * Version titles for this section, overriding the nusach's `versions` (e.g. where Sefaria has
   * the Hebrew only in another version). An empty string means Sefaria's default version.
   */
  versions?: Partial<SiddurVersions>;
  /**
   * Per-leaf version overrides, keyed by full ref (one of `refs`), on top of `versions`: pins each
   * leaf to one source where Sefaria's default would mix versions.
   */
  refVersions?: Record<string, Partial<SiddurVersions>>;
  /**
   * Checked alignment where Sefaria's English has fewer segments than the Hebrew: the English is
   * index-aligned (blank where untranslated) but stops after this many segments, so the rest is
   * Hebrew only. The reader shows no English past it; the live suite checks the count.
   */
  enSegments?: number;
  when?: Condition;
  segmentRules?: SegmentRule[];
  kavanahLessonIds?: string[];
};

export type SiddurVersions = { he: string; en: string };

export type SiddurContent = {
  nusach: Nusach;
  versions: SiddurVersions;
  services: Record<ServiceId, SiddurSection[]>;
};

export type ResolvedSection = {
  section: SiddurSection;
  include: boolean;
  /** Keep segment `i` (1-based) whose Hebrew is `heText`? Present when the section has inserts. */
  segmentFilter?: (i: number, heText: string) => boolean;
  /** Is segment `i` (1-based) a conditional insert (matched by any rule)? Present with `segmentFilter`. */
  isInsert?: (i: number, heText: string) => boolean;
};

const CONTENT: Record<Nusach, SiddurContent> = {
  ashkenaz: ASHKENAZ,
  edot: EDOT,
};

export function siddurContent(nusach: Nusach): SiddurContent {
  return CONTENT[nusach];
}

function nullableMatches(want: boolean | string | undefined, actual: string | null): boolean {
  if (want === undefined) return true;
  if (typeof want === 'boolean') return (actual !== null) === want;
  return actual === want;
}

function boolMatches(want: boolean | undefined, actual: boolean): boolean {
  return want === undefined || want === actual;
}

export function evalCondition(c: Condition | undefined, f: SiddurFlags, weekday: number): boolean {
  if (!c) return true;
  return (
    boolMatches(c.yaalehVeyavo, f.yaalehVeyavo) &&
    nullableMatches(c.alHanissim, f.alHanissim) &&
    nullableMatches(c.hallel, f.hallel) &&
    boolMatches(c.hallelBracha, f.hallelBracha) &&
    boolMatches(c.tachanun, f.tachanun) &&
    boolMatches(c.lamenatzeach, f.lamenatzeach) &&
    boolMatches(c.avinuMalkeinu, f.avinuMalkeinu) &&
    (c.rainPhrase === undefined || c.rainPhrase === f.rainPhrase) &&
    (c.rainRequest === undefined || c.rainRequest === f.rainRequest) &&
    boolMatches(c.aseretYemeiTeshuva, f.aseretYemeiTeshuva) &&
    boolMatches(c.aneinu, f.aneinu) &&
    boolMatches(c.motzaeiShabbat, f.motzaeiShabbat) &&
    nullableMatches(c.motzaeiYomTov, f.motzaeiYomTov) &&
    boolMatches(c.isRestDay, f.isRestDay) &&
    boolMatches(c.yomTovThisWeek, f.yomTovThisWeek) &&
    boolMatches(c.roshChodesh, f.roshChodesh) &&
    boolMatches(c.cholHamoed, f.cholHamoed) &&
    boolMatches(c.ledavid, f.ledavid) &&
    nullableMatches(c.fastDay, f.fastDay) &&
    (c.omer === undefined || (f.omerDay !== null) === c.omer) &&
    (c.weekdays === undefined || c.weekdays.includes(weekday)) &&
    (c.any === undefined || c.any.some((a) => evalCondition(a, f, weekday)))
  );
}

/** Strip markup, nikud/te'amim and direction marks; collapse whitespace. */
export function normaliseHe(s: string): string {
  return s
    .replace(/<[^>]*>/g, ' ')
    .replace(/־/g, ' ')
    .replace(/[֑-ׇ‎‏]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Text of a leading `<small>` or `<big>` element (nesting-aware), normalised; else null. Sefaria
 * often leaves the `<small>` open around a whole instruction-plus-prayer segment, so only its
 * first line (up to a `<br>`) counts as the heading.
 */
function leadingHeading(raw: string): string | null {
  const s = raw.replace(/^[\s‎‏]+/, '');
  const open = /^<(small|big)\b[^>]*>/.exec(s);
  if (!open) return null;
  const re = new RegExp(`<(/?)${open[1]}\\b[^>]*>`, 'g');
  let depth = 0;
  let heading = s;
  for (let t = re.exec(s); t; t = re.exec(s)) {
    depth += t[1] ? -1 : 1;
    if (depth === 0) {
      heading = s.slice(0, t.index + t[0].length);
      break;
    }
  }
  return normaliseHe(heading.split(/<br\s*\/?>/i)[0]);
}

const asList = (x: string | string[] | undefined): string[] =>
  x === undefined ? [] : (Array.isArray(x) ? x : [x]).map(normaliseHe);

export function ruleMatches(rule: SegmentRule, i: number, he: string): boolean {
  if ('segment' in rule) return i >= rule.segment && i <= (rule.to ?? rule.segment);
  const text = normaliseHe(he);
  if (asList(rule.notHe).some((n) => text.includes(n))) return false;
  const heading = leadingHeading(he);
  return asList(rule.matchHe).some((m) => text.startsWith(m) || !!heading?.includes(m));
}

/** Sections of a service in order, with today's inclusion and insert filter applied. */
export function resolveService(
  nusach: Nusach,
  service: ServiceId,
  flags: SiddurFlags,
  weekday: number,
): ResolvedSection[] {
  return CONTENT[nusach].services[service].map((section) => {
    const include = evalCondition(section.when, flags, weekday);
    const rules = section.segmentRules;
    if (!rules?.length) return { section, include };
    const segmentFilter = (i: number, heText: string) =>
      !rules.some((r) => ruleMatches(r, i, heText) && !evalCondition(r.when, flags, weekday));
    const isInsert = (i: number, heText: string) => rules.some((r) => !r.quiet && ruleMatches(r, i, heText));
    return { section, include, segmentFilter, isInsert };
  });
}

/** The refs that hold a section's text: its leaf `refs`, or just its `ref`. */
export const sectionRefs = (section: SiddurSection): string[] => section.refs ?? [section.ref];

/**
 * Unique refs to download and pin for a nusach. A segment ref ("X 5") is dropped when its
 * node ("X") is already listed.
 */
export function allRefs(nusach: Nusach): string[] {
  const refs = [...new Set(Object.values(CONTENT[nusach].services).flatMap((s) => s.flatMap(sectionRefs)))];
  const set = new Set(refs);
  return refs.filter((r) => {
    const m = /^(.*) \d+(?:-\d+)?$/.exec(r);
    return !(m && set.has(m[1]));
  });
}

/**
 * Version titles to fetch a section (or one of its leaf `ref`s) in: the nusach's versions with the
 * section's overrides, then the leaf's.
 */
export function sectionVersions(nusach: Nusach, section: SiddurSection, ref?: string): SiddurRequestVersions {
  const leaf = ref === undefined ? undefined : section.refVersions?.[ref];
  return { ...CONTENT[nusach].versions, ...section.versions, ...leaf, raw: true };
}

/** Siddur text is stored as Sefaria's raw HTML: its headings and instructions drive the inserts. */
export type SiddurRequestVersions = SiddurVersions & { raw: true };
export type SiddurRequest = { ref: string; versions: SiddurRequestVersions };

/** `allRefs(nusach)`, each with the versions to fetch it in. */
export function allRequests(nusach: Nusach): SiddurRequest[] {
  const sections = Object.values(CONTENT[nusach].services).flat();
  return allRefs(nusach).map((ref) => {
    const section = sections.find((x) => sectionRefs(x).includes(ref));
    return {
      ref,
      versions: section ? sectionVersions(nusach, section, ref) : { ...CONTENT[nusach].versions, raw: true },
    };
  });
}
