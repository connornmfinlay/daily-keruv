#!/usr/bin/env node
// Checks (over the network, by hand only) the bite-sized books in src/content/books.ts and
// src/content/tanakh.ts: every Talmud tractate's daf range against Sefaria's shape, sample
// units of each book in the version titles the app asks for (served title, licence, non-empty),
// and sample Mishnah Berurah Wikisource pages via the MediaWiki `action=parse` API.
// Usage: node scripts/check-book-refs.mjs
// Prints one line per sample and every problem; exits 1 if any.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const books = readFileSync(join(root, 'src/content/books.ts'), 'utf8');
const tanakh = readFileSync(join(root, 'src/content/tanakh.ts'), 'utf8');
const q = (re, src) => {
  const m = re.exec(src);
  if (!m) throw new Error(`not found: ${re}`);
  return m[1];
};

const TALMUD = {
  he: q(/id: 'talmud'[\s\S]*?versions: \{ he: '([^']+)'/, books),
  en: q(/id: 'talmud'[\s\S]*?versions: \{ he: '[^']+', en: '([^']+)'/, books),
};
const SA = {
  he: q(/he: '(Maginei Eretz[^']+)'/, books),
  en: q(/Maginei Eretz[^\n]+\n\s+en: '([^']+)'/, books),
};
const MB = { he: q(/versions: \{ he: '(On Your Way)' \}/, books) };
const TANAKH = { he: q(/TANAKH_VERSIONS = \{\n\s+he: '([^']+)'/, tanakh), en: q(/TANAKH_VERSIONS = \{\n[^\n]+\n\s+en: '([^']+)'/, tanakh) };
const tractates = [...books.matchAll(/\{ name: '([^']+)', he: '[^']+', first: (\d+), last: (\d+) \}/g)].map((m) => ({
  name: m[1],
  first: Number(m[2]),
  last: Number(m[3]),
}));

let bad = 0;
const problem = (s) => {
  bad++;
  console.log(`PROBLEM ${s}`);
};
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);
const getJson = async (url) => {
  const res = await fetch(url, { headers: { 'User-Agent': 'daily-keruv-verify/1.0 (by hand)' } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
};

// 1. Talmud daf ranges: Sefaria's shape lists amudim from 1a (index 0).
for (const t of tractates) {
  const body = await getJson(`https://www.sefaria.org/api/shape/${encodeURIComponent(t.name)}`);
  const shape = Array.isArray(body) ? body[0] : undefined;
  if (!shape?.chapters) {
    problem(`Talmud ${t.name}: no shape (${JSON.stringify(body).slice(0, 100)})`);
    continue;
  }
  const amudim = shape.chapters;
  const firstIdx = amudim.findIndex((n) => n > 0);
  const first = Math.floor(firstIdx / 2) + 1;
  const last = Math.floor((amudim.length - 1) / 2) + 1;
  if (first !== t.first || last !== t.last) problem(`Talmud ${t.name}: app ${t.first}-${t.last}, Sefaria ${first}-${last}`);
}
console.log(`Talmud: ${tractates.length} tractates checked against Sefaria's shape`);

// 2. Sample units in the requested versions.
const samples = [
  ['Berakhot 2a-2b', TALMUD],
  ['Berakhot 64a-64b', TALMUD],
  ['Shabbat 2a-2b', { he: TALMUD.he }],
  ['Tamid 25a-25b', { he: TALMUD.he }],
  ['Niddah 73a-73b', { he: TALMUD.he }],
  // The CC0 English is missing on some simanim (e.g. 1): the app shows Hebrew only there.
  ['Shulchan Arukh, Orach Chayim 1', SA, 'optional en'],
  ['Shulchan Arukh, Orach Chayim 697', SA],
  ['Mishnah Berurah 187', MB],
  ['Mishnah Berurah 697', MB],
  ['Genesis 1', TANAKH],
  ['Malachi 3', TANAKH],
  ['Psalms 150', TANAKH],
  ['II Chronicles 36', TANAKH],
  ['Exodus 18:1-20:23', TANAKH],
];
for (const [ref, v, optionalEn] of samples) {
  const params = [`version=${encodeURIComponent(`hebrew|${v.he}`)}`];
  if (v.en) params.push(`version=${encodeURIComponent(`english|${v.en}`)}`);
  const body = await getJson(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?${params.join('&')}`);
  const vs = body.versions ?? [];
  const line = [];
  for (const [lang, title] of [['he', v.he], ['en', v.en]]) {
    if (!title) continue;
    const got = vs.find((x) => (x.actualLanguage ?? x.language) === lang);
    if (!got) {
      if (lang === 'en' && optionalEn) line.push('en: none (Hebrew only, expected)');
      else problem(`${ref}: no ${lang} version "${title}"`);
      continue;
    }
    if (got.versionTitle !== title) problem(`${ref}: asked ${lang} "${title}", got "${got.versionTitle}"`);
    const n = flat(got.text).filter((s) => s.trim()).length;
    if (!n) problem(`${ref}: empty ${lang}`);
    line.push(`${lang}="${got.versionTitle}" [${got.license}] ${n} segs`);
  }
  console.log(`${ref}: ${line.join('; ')}`);
}

// 3. Mishnah Berurah on Hebrew Wikisource (same title format as src/services/wikisource.ts).
const G = (n) => {
  const H = ['', 'ק', 'ר', 'ש', 'ת'];
  const T = ['', 'י', 'כ', 'ל', 'מ', 'נ', 'ס', 'ע', 'פ', 'צ'];
  const O = ['', 'א', 'ב', 'ג', 'ד', 'ה', 'ו', 'ז', 'ח', 'ט'];
  const r = n % 100;
  return H[Math.floor(n / 100)] + (r === 15 ? 'טו' : r === 16 ? 'טז' : T[Math.floor(r / 10)] + O[r % 10]);
};
for (const siman of [1, 15, 25, 100, 186]) {
  const page = `משנה ברורה על אורח חיים ${G(siman)}`;
  const url = `https://he.wikisource.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=text&format=json&formatversion=2&redirects=1`;
  const body = await getJson(url);
  if (body.error) {
    problem(`Wikisource "${page}": ${body.error.code}`);
    continue;
  }
  const text = (body.parse?.text ?? '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ');
  console.log(`Wikisource MB ${siman} "${body.parse?.title}": ${text.length} chars`);
  if (text.length < 200) problem(`Wikisource "${page}": only ${text.length} chars`);
}
console.log(bad ? `${bad} problem(s)` : 'all OK');
process.exit(bad ? 1 : 0);
