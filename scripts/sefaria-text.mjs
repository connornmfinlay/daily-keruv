#!/usr/bin/env node
// Prints a Sefaria text as plain lines (by hand only, over the network), to check a source.
// Usage: node scripts/sefaria-text.mjs "<ref>" [he|en] [maxChars]
// e.g. node scripts/sefaria-text.mjs "Shulchan Arukh, Orach Chayim 61:5" he
const [ref, lang = 'he', max = '4000'] = process.argv.slice(2);
if (!ref) throw new Error('usage: sefaria-text.mjs "<ref>" [he|en] [maxChars]');
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);
const version = lang === 'he' ? 'hebrew' : 'english';
const res = await fetch(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${version}`);
const body = await res.json();
const v = (body.versions ?? [])[0];
if (!v) {
  console.log(`no text: ${JSON.stringify(body).slice(0, 200)}`);
  process.exit(1);
}
const plain = flat(v.text)
  .map((s, i) => `${i + 1}. ${s.replace(/<[^>]+>/g, '').replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim()}`)
  .join('\n');
console.log(`[${body.ref ?? ref}] ${v.versionTitle}`);
console.log(plain.slice(0, Number(max)));
