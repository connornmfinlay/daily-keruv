// Live validation of the siddur content against Sefaria's real text (opt-in, needs network):
//   SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts
// Responses are cached under node_modules/.cache/siddur-live/ (delete it to refetch). Writes a
// report to .work/research/siddur-validation.md. It REPORTS problems; it does not fix content.
// Fails only on checks 1-3, 6 (a rule with no match), 7 and 9; the rest are warnings in the report.
import { execFile } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';

import {
  allRequests,
  normaliseHe,
  ruleMatches,
  sectionRefs,
  siddurContent,
  type Nusach,
  type ServiceId,
  type SiddurRequest,
  type SiddurSection,
} from '@/lib/siddur';
import { segmentRange } from '@/lib/siddurReader';
import { normalizeDivineName, parseSegment } from '@/lib/siddurText';
import { buildTextsUrl, fetchText, type FetchLike } from '@/services/sefaria';

const LIVE = process.env.SIDDUR_LIVE === '1';
const ROOT = path.resolve(__dirname, '../..');
const CACHE_DIR = path.join(ROOT, 'node_modules/.cache/siddur-live');
const REPORT = path.join(ROOT, '.work/research/siddur-validation.md');

const NUSACHIM: Nusach[] = ['ashkenaz', 'edot'];
const TITLE: Record<Nusach, string> = { ashkenaz: 'Siddur Ashkenaz', edot: 'Siddur Edot HaMizrach' };
const AMIDAH_SERVICES: ServiceId[] = ['shacharit', 'mincha', 'maariv'];
const ALLOWED_LICENSES = ['CC0', 'CC-BY', 'CC-BY-SA', 'Public Domain'];
/** Versions used despite their licence, by the user's decision (docs/PRODUCT.md, 2026-09-29). */
const LICENSE_EXCEPTIONS = ['Siddur Veshinantam ']; // Veyiten Lekha: licence unknown on Sefaria
// `em` is parsed like `i` (Daat Ashkenaz brachot and Tefilat HaDerech use it).
const ALLOWED_TAGS = new Set(['b', 'i', 'em', 'small', 'big', 'br', 'sup', 'span']);

/**
 * Check 4 exceptions: sections deliberately out of the Sefaria index order (skipped in the order
 * check). Each says why.
 */
const ORDER_EXCEPTIONS: { nusach: Nusach; service: ServiceId; id: string; why: string }[] = [
  {
    nusach: 'ashkenaz',
    service: 'shacharit',
    id: 'hallel',
    why: 'Hallel lives under "Festivals, Rosh Chodesh" in the index but is said right after the Amidah.',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'hallel',
    why: 'Hallel lives under "Rosh Hodesh" in the index but is said right after the Amidah.',
  },
  {
    nusach: 'edot',
    service: 'maariv',
    id: 'sefiratHaomer',
    why: 'Counting of the Omer is a top-level node in the index but is said after the Arvit Amidah.',
  },
  {
    nusach: 'ashkenaz',
    service: 'shacharit',
    id: 'avinuMalkeinu',
    why: 'Avinu Malkeinu is said before Vidui/Tachanun, whatever the index order.',
  },
  {
    nusach: 'ashkenaz',
    service: 'shacharit',
    id: 'amidahKedushah',
    why: 'Kedushah (chazan\'s repetition) is placed before Holiness of God, where it is said.',
  },
  {
    nusach: 'ashkenaz',
    service: 'shacharit',
    id: 'musafRoshChodesh',
    why: 'Rosh Chodesh Musaf (with its Half Kaddish) lives under "Festivals" in the index but is said after U\'va LeTzion, before Kaddish Shalem and Aleinu.',
  },
  {
    nusach: 'ashkenaz',
    service: 'mincha',
    id: 'halfKaddish',
    why: 'The Half Kaddish before the Amidah is the shared "Kaddish" node, which the index lists before the weekday services.',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'uvaLetzionRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'songOfTheDayRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'musafRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'barchiNafshi',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'kavehRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'ketoretRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'edot',
    service: 'shacharit',
    id: 'aleinuRoshChodesh',
    why: 'On Rosh Chodesh the Rosh Hodesh node\'s closing prayers replace the ordinary ones; that node comes later in the index, but its sections sit beside the ordinary ones they replace (only one of each pair is shown on a given day).',
  },
  {
    nusach: 'ashkenaz',
    service: 'mincha',
    id: 'amidahKedushah',
    why: 'Kedushah (chazan\'s repetition) is placed before Holiness of God, where it is said.',
  },
];

/**
 * Check 6: Edot rules (by index in the Amidah's segmentRules) not expected in a service, with why.
 * Keys are `${service}:${ruleIndex}`.
 */
const EDOT_RULE_ABSENT: Record<string, string> = {};

/** Check 5: known opening words of each insert, by the condition key the rule turns on. */
const INSERT_OPENINGS: Record<string, string[]> = {
  aseretYemeiTeshuva: ['זכרנו', 'מי כמוך', 'המלך הקדוש', 'המלך המשפט', 'וכתוב', 'בספר חיים'],
  rainPhrase: ['משיב הרוח', 'מוריד הטל'],
  rainRequest: ['ברך עלינו', 'ברכנו'],
  yaalehVeyavo: ['אלהינו ואלהי אבותינו יעלה', 'יעלה ויבא', 'יעלה ויבוא'],
  alHanissim: ['על הנסים', 'ועל הנסים', 'בימי'],
  aneinu: ['עננו', 'שים שלום', 'שלום רב'],
};

/** Check 7: the 19 weekday blessing endings, in order. Alternatives allow spelling variants. */
const AMIDAH_ENDINGS: string[][] = [
  ['מגן אברהם'],
  ['מחיה המתים'],
  ['האל הקדוש'],
  ['חונן הדעת'],
  ['הרוצה בתשובה'],
  ['חנון המרבה לסלוח'],
  ['גואל ישראל'],
  ['רופא חולי עמו ישראל'],
  ['מברך השנים'],
  ['מקבץ נדחי עמו ישראל'],
  ['מלך אוהב צדקה ומשפט'],
  ['שובר איבים ומכניע זדים', 'שובר איבים ומכניע מינים'], // Edot: "ומכניע מינים"
  ['משען ומבטח לצדיקים'],
  ['בונה ירושלים'],
  ['מצמיח קרן ישועה'],
  ['שומע תפלה'],
  ['המחזיר שכינתו לציון'],
  ['הטוב שמך ולך נאה להודות'],
  ['המברך את עמו ישראל בשלום'],
];

// --- fetching with an on-disk cache ------------------------------------------------------

type Cached = { status: number; body: unknown };

/**
 * GET with Node's own global fetch. jest-expo swaps `globalThis.fetch` for Expo's native-backed
 * fetch, which has no native module under Jest (responses come back without a status), so the
 * request runs in a child Node process where the global fetch is the real one.
 */
const FETCH_SCRIPT = `fetch(process.argv[1]).then(async (r) => {
  process.stdout.write(JSON.stringify({ status: r.status, body: r.ok ? await r.json() : null }));
}).catch((e) => { process.stdout.write(JSON.stringify({ status: 0, body: String(e) })); });`;

function nodeFetch(url: string): Promise<Cached> {
  return new Promise((resolve, reject) => {
    execFile(process.execPath, ['-e', FETCH_SCRIPT, url], { maxBuffer: 64 << 20 }, (err, stdout) => {
      if (err) reject(err);
      else resolve(JSON.parse(stdout) as Cached);
    });
  });
}
const bodies = new Map<string, unknown>();

async function cachedGet(url: string): Promise<Cached> {
  const file = path.join(CACHE_DIR, crypto.createHash('sha1').update(url).digest('hex') + '.json');
  if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8')) as Cached;
  const out = await nodeFetch(url);
  if (out.status === 200) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    fs.writeFileSync(file, JSON.stringify(out));
  }
  return out;
}

const cachedFetch: FetchLike = async (url) => {
  const c = await cachedGet(url);
  bodies.set(url, c.body);
  return { ok: c.status === 200, status: c.status, json: async () => c.body };
};

type Fetched = {
  req: SiddurRequest;
  error?: string;
  he: string[];
  en: string[];
  heVersion?: string;
  enVersion?: string;
  heLicense?: string;
  enLicense?: string;
};

async function fetchOne(req: SiddurRequest): Promise<Fetched> {
  try {
    // Same option mapping as textStore: nusach versions → versionHe/versionEn, raw HTML kept.
    const opts = { versionHe: req.versions.he, versionEn: req.versions.en, raw: true };
    const t = await fetchText(req.ref, { ...opts, isRestNow: () => false, fetch: cachedFetch });
    const body = bodies.get(buildTextsUrl(req.ref, opts)) as {
      versions?: { versionTitle?: string; license?: string; language?: string; actualLanguage?: string }[];
    };
    const lic = (lang: string, title?: string) =>
      body?.versions?.find((v) => (v.actualLanguage ?? v.language) === lang && v.versionTitle === title)?.license;
    return {
      req,
      he: t.he,
      en: t.en,
      heVersion: t.heVersion,
      enVersion: t.enVersion,
      heLicense: lic('he', t.heVersion),
      enLicense: lic('en', t.enVersion),
    };
  } catch (e) {
    return { req, error: (e as Error).message, he: [], en: [] };
  }
}

async function fetchAll(reqs: SiddurRequest[]): Promise<Fetched[]> {
  const out: Fetched[] = new Array(reqs.length);
  let next = 0;
  const worker = async () => {
    while (next < reqs.length) {
      const i = next++;
      out[i] = await fetchOne(reqs[i]);
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return out;
}

// --- index order ---------------------------------------------------------------------------

type IndexNode = { titles?: { text: string; lang: string; primary?: boolean }[]; nodes?: IndexNode[]; default?: boolean };

async function indexOrder(nusach: Nusach): Promise<string[]> {
  const url = `https://www.sefaria.org/api/v2/raw/index/${encodeURIComponent(TITLE[nusach].replace(/ /g, '_'))}`;
  const { status, body } = await cachedGet(url);
  if (status !== 200) throw new Error(`index ${status} for ${nusach}`);
  const out: string[] = [];
  const walk = (n: IndexNode, prefix: string) => {
    const title = n.default ? '' : n.titles?.find((t) => t.lang === 'en' && t.primary)?.text ?? '';
    const ref = title ? (prefix ? `${prefix}, ${title}` : title) : prefix;
    if (title) out.push(ref);
    for (const c of n.nodes ?? []) walk(c, ref);
  };
  walk((body as { schema: IndexNode }).schema, '');
  return out;
}

// --- helpers -------------------------------------------------------------------------------

const baseRef = (ref: string) => segmentRange(ref)?.node ?? ref;
const first40 = (s: string) => normaliseHe(s).slice(0, 40);
const hebrewOnly = (nusach: Nusach, ref: string) =>
  Object.values(siddurContent(nusach).services)
    .flat()
    .some((s) => s.hebrewOnly && sectionRefs(s).includes(ref));

/** Hebrew letters only, with the Name in its standard form and plene/defective ו/י ignored. */
function lettersOnly(he: string): string {
  const s = normaliseHe(normalizeDivineName(he, 'standard'))
    .replace(/[^א-ת ]/g, ' ')
    .replace(/(^| )יי(?= |$)/g, '$1יהוה')
    .replace(/[וי](?!הוה)/g, '');
  return ` ${s.replace(/\s+/g, ' ').trim()} `;
}
const PLENE = (s: string) => s.replace(/[וי](?!הוה)/g, '');

/** Hebrew and English segments of a section, slicing a node's text for "X 5-7" refs. */
function sectionText(section: SiddurSection, byRef: Map<string, Fetched>): { he: string[]; en: string[] } {
  const he: string[] = [];
  const en: string[] = [];
  for (const ref of sectionRefs(section)) {
    const direct = byRef.get(ref);
    if (direct) {
      he.push(...direct.he);
      en.push(...direct.en);
      continue;
    }
    const r = segmentRange(ref);
    const node = r && byRef.get(r.node);
    if (r && node) {
      he.push(...node.he.slice(r.from - 1, r.to));
      en.push(...node.en.slice(r.from - 1, r.to));
    }
  }
  return { he, en };
}

type Issue = { check: number; nusach: Nusach; where: string; detail: string };

function conditionKey(when: object): string {
  return Object.keys(when).find((k) => k in INSERT_OPENINGS) ?? Object.keys(when)[0] ?? '';
}

// --- the suite -----------------------------------------------------------------------------

(LIVE ? describe : describe.skip)('siddur live validation (Sefaria)', () => {
  const issues: Issue[] = [];
  const info: string[] = [];
  const add = (check: number, nusach: Nusach, where: string, detail: string) =>
    issues.push({ check, nusach, where, detail });

  beforeAll(async () => {
    for (const nusach of NUSACHIM) {
      const content = siddurContent(nusach);
      const reqs = allRequests(nusach);
      const fetched = await fetchAll(reqs);
      const byRef = new Map(fetched.map((f) => [f.req.ref, f]));
      info.push(`\n### ${nusach}: served versions\n`);

      // 1-3: fetch, versions, licences.
      for (const f of fetched) {
        const { ref, versions } = f.req;
        if (f.error) {
          add(1, nusach, ref, f.error);
          continue;
        }
        if (!f.he.some((s) => s.trim())) add(1, nusach, ref, 'empty Hebrew');
        const heOnly = hebrewOnly(nusach, ref);
        if (!heOnly && !f.en.some((s) => s.trim())) add(1, nusach, ref, 'empty English (section is not hebrewOnly)');
        if (versions.he && f.heVersion !== versions.he)
          add(2, nusach, ref, `he: asked "${versions.he}", served "${f.heVersion ?? '(none)'}"`);
        if (versions.en && f.en.length && f.enVersion !== versions.en)
          add(2, nusach, ref, `en: asked "${versions.en}", served "${f.enVersion ?? '(none)'}"`);
        if (!versions.he || !versions.en)
          info.push(
            `- ${ref}: default requested; served he "${f.heVersion ?? '-'}" (${f.heLicense ?? '-'}), en "${f.enVersion ?? '-'}" (${f.enLicense ?? '-'})`,
          );
        for (const [lang, v, lic] of [
          ['he', f.heVersion, f.heLicense],
          ['en', f.enVersion, f.enLicense],
        ] as const) {
          if (v && !ALLOWED_LICENSES.includes(lic ?? '') && !LICENSE_EXCEPTIONS.includes(v))
            add(3, nusach, ref, `${lang} "${v}" licence "${lic ?? '(none)'}"`);
        }
      }

      // 4: section order against the index.
      const order = await indexOrder(nusach);
      for (const [service, sections] of Object.entries(content.services) as [ServiceId, SiddurSection[]][]) {
        let prev: { id: string; pos: number } | null = null;
        for (const sec of sections) {
          const pos = order.indexOf(baseRef(sectionRefs(sec)[0]));
          if (pos < 0) {
            add(4, nusach, `${service}/${sec.id}`, `ref not in the index: ${sectionRefs(sec)[0]}`);
            continue;
          }
          if (ORDER_EXCEPTIONS.some((e) => e.nusach === nusach && e.service === service && e.id === sec.id)) continue;
          if (prev && pos < prev.pos) add(4, nusach, `${service}/${sec.id}`, `comes after ${prev.id} but is earlier in the index`);
          prev = { id: sec.id, pos };
        }
      }

      for (const [service, sections] of Object.entries(content.services) as [ServiceId, SiddurSection[]][]) {
        for (const sec of sections) {
          const { he, en } = sectionText(sec, byRef);
          const where = `${service}/${sec.id}`;

          // 5: Ashkenaz numbered rules.
          for (const rule of sec.segmentRules ?? []) {
            if (!('segment' in rule)) continue;
            const to = rule.to ?? rule.segment;
            const key = conditionKey(rule.when);
            const firstRaw = he[rule.segment - 1];
            const lines = [];
            for (let i = rule.segment; i <= to; i++) lines.push(`${i}: ${he[i - 1] === undefined ? '(missing)' : first40(he[i - 1])}`);
            info.push(`- ${nusach} ${sec.ref} [${rule.segment}-${to}] ${key}: ${lines.join(' | ')}`);
            if (firstRaw === undefined) {
              add(5, nusach, where, `rule ${rule.segment}-${to} (${key}): segment ${rule.segment} does not exist (${he.length} segments)`);
              continue;
            }
            const opens = (INSERT_OPENINGS[key] ?? []).map(normaliseHe);
            const text = normaliseHe(firstRaw);
            if (!/^\s*<small\b/i.test(firstRaw) && !opens.some((o) => text.includes(o)))
              add(5, nusach, where, `rule ${rule.segment}-${to} (${key}): first segment is not a heading/insert: "${first40(firstRaw)}"`);
          }

          // 6: Edot text rules.
          if (nusach === 'edot' && sec.id === 'amidah' && AMIDAH_SERVICES.includes(service)) {
            (sec.segmentRules ?? []).forEach((rule, ri) => {
              if (!('matchHe' in rule)) return;
              const hits = he.map((h, i) => (ruleMatches(rule, i + 1, h) ? i + 1 : 0)).filter(Boolean);
              const label = [rule.matchHe].flat()[0];
              info.push(
                `- edot ${service} rule ${ri} (${label}): ${hits.length ? hits.map((i) => `${i}: ${first40(he[i - 1])}`).join(' | ') : 'NO MATCH'}`,
              );
              if (!hits.length && !EDOT_RULE_ABSENT[`${service}:${ri}`])
                add(6, nusach, where, `rule ${ri} (${label}) matches no segment`);
            });
          }

          // 8: markup and segment counts.
          const tags = new Set<string>();
          const entities = new Set<string>();
          for (const [lang, segs] of [
            ['he', he],
            ['en', en],
          ] as const) {
            for (const s of segs) {
              for (const m of s.matchAll(/<\s*\/?\s*([a-z][a-z0-9]*)/gi))
                if (!ALLOWED_TAGS.has(m[1].toLowerCase())) tags.add(m[1].toLowerCase());
              const p = parseSegment(s, lang);
              for (const t of [...p.runs.map((r) => r.text), ...p.footnotes])
                for (const m of t.matchAll(/&(#x?[0-9a-f]+|[a-z]+);/gi)) entities.add(m[0]);
            }
          }
          if (tags.size) add(8, nusach, where, `unexpected tags: ${[...tags].join(', ')}`);
          if (entities.size) add(8, nusach, where, `undecoded entities: ${[...entities].join(' ')}`);

          // 9: English lines up with the Hebrew. Hebrew-only sections show no English. Otherwise a
          // count difference must be the checked `enSegments` (English index-aligned, ending early).
          if (!sec.hebrewOnly && en.length) {
            if (sec.enSegments !== undefined) {
              if (en.length !== sec.enSegments)
                add(9, nusach, where, `enSegments ${sec.enSegments}, but Sefaria has he ${he.length}, en ${en.length}: recheck the alignment`);
              else info.push(`- ${nusach} ${where}: English aligned for segments 1-${en.length} of ${he.length} (enSegments)`);
            } else if (he.length !== en.length) {
              add(9, nusach, where, `segment counts differ: he ${he.length}, en ${en.length} (set enSegments or hebrewOnly)`);
            }
          }
        }
      }

      // 7: the 19 blessing endings, in order, in each weekday Amidah.
      for (const service of AMIDAH_SERVICES) {
        const amidah = content.services[service].filter((s) => s.id.startsWith('amidah'));
        const text = lettersOnly(amidah.map((s) => sectionText(s, byRef).he.join(' ')).join(' '));
        let at = 0;
        for (const alts of AMIDAH_ENDINGS) {
          const found = alts
            .map((e) => text.indexOf(` ${PLENE(`ברוך אתה יהוה ${e}`)} `, at))
            .filter((i) => i >= 0)
            .sort((a, b) => a - b)[0];
          if (found === undefined) add(7, nusach, `${service}/amidah`, `ending "${alts[0]}" not found (in order)`);
          else at = found + 1;
        }
      }
    }

    writeReport(issues, info);
  }, 900_000);

  const failing = (check: number) => issues.filter((i) => i.check === check).map((i) => `${i.nusach} ${i.where}: ${i.detail}`);

  it('1: every request returns non-empty Hebrew (and English unless hebrewOnly)', () => expect(failing(1)).toEqual([]));
  it('2: served versions are the requested ones', () => expect(failing(2)).toEqual([]));
  it('3: every served version is freely licensed', () => expect(failing(3)).toEqual([]));
  it('6: every Edot text rule matches in each Amidah', () => expect(failing(6)).toEqual([]));
  it('7: each weekday Amidah has the 19 blessing endings in order', () => expect(failing(7)).toEqual([]));
  it('9: English counts are reconciled (enSegments) or the section is hebrewOnly', () => expect(failing(9)).toEqual([]));
});

const CHECKS: Record<number, [string, 'fail' | 'warn']> = {
  1: ['Fetch: 200, non-empty Hebrew/English', 'fail'],
  2: ['Served version = requested version', 'fail'],
  3: ['Licence is CC0/CC-BY/CC-BY-SA/PD', 'fail'],
  4: ['Section order matches the Sefaria index', 'warn'],
  5: ['Ashkenaz numbered rules start at an insert heading', 'warn'],
  6: ['Edot text rules match in each Amidah', 'fail'],
  7: ['19 Amidah blessing endings in order', 'fail'],
  8: ['Markup: tags and entities', 'warn'],
  9: ['English aligned: he/en counts equal, or enSegments / hebrewOnly', 'fail'],
};

function writeReport(issues: Issue[], info: string[]) {
  const lines = [
    '# Siddur text validation (live Sefaria)',
    '',
    `Generated by \`SIDDUR_LIVE=1 npx jest src/__tests__/siddurLive.test.ts\` on ${new Date().toISOString().slice(0, 10)}.`,
    'Report only: fixes belong to other tasks. "fail" checks fail the suite; "warn" checks do not.',
    '',
    '| # | Check | Kind | Ashkenaz | Edot |',
    '|---|---|---|---|---|',
    ...Object.entries(CHECKS).map(([n, [name, kind]]) => {
      const count = (nu: Nusach) => issues.filter((i) => i.check === Number(n) && i.nusach === nu).length;
      return `| ${n} | ${name} | ${kind} | ${count('ashkenaz') || 'OK'} | ${count('edot') || 'OK'} |`;
    }),
    '',
    '## Issues',
    '',
  ];
  for (const n of Object.keys(CHECKS).map(Number)) {
    const list = issues.filter((i) => i.check === n);
    if (!list.length) continue;
    lines.push(`### Check ${n}: ${CHECKS[n][0]} (${CHECKS[n][1]})`, '');
    for (const i of list) lines.push(`- ${i.nusach} \`${i.where}\`: ${i.detail}`);
    lines.push('');
  }
  lines.push('## Order exceptions (check 4)', '');
  for (const e of ORDER_EXCEPTIONS) lines.push(`- ${e.nusach} ${e.service}/${e.id}: ${e.why}`);
  lines.push('', '## Details', ...info, '');
  fs.mkdirSync(path.dirname(REPORT), { recursive: true });
  fs.writeFileSync(REPORT, lines.join('\n'));
}
