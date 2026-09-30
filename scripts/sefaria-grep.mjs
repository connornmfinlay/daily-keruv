#!/usr/bin/env node
// Finds which segments of a Sefaria ref match a regex (by hand only, over the network), to locate a source.
// Usage: node scripts/sefaria-grep.mjs "<ref>" <he|en> "<regex>" [contextChars]
const [ref, lang, pattern, ctx = '120'] = process.argv.slice(2);
if (!pattern) throw new Error('usage: sefaria-grep.mjs "<ref>" <he|en> "<regex>" [contextChars]');
const clean = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/[֑-ׇ]/g, '')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const res = await fetch(
  `https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${lang === 'he' ? 'hebrew' : 'english'}`,
);
const body = await res.json();
const v = (body.versions ?? [])[0];
if (!v) {
  console.log(`no text: ${JSON.stringify(body).slice(0, 200)}`);
  process.exit(1);
}
const re = new RegExp(pattern, 'i');
const n = Number(ctx);
const walk = (t, path) => {
  if (Array.isArray(t)) t.forEach((x, i) => walk(x, [...path, i + 1]));
  else if (typeof t === 'string') {
    const s = clean(t);
    const m = s.match(re);
    if (m) console.log(`${path.join(':')}: ...${s.slice(Math.max(0, m.index - n), m.index + n)}...`);
  }
};
console.log(`[${body.ref ?? ref}] ${v.versionTitle}`);
walk(v.text, []);
