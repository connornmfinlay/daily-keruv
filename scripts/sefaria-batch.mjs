#!/usr/bin/env node
// Prints several Sefaria refs as plain text (by hand only, over the network), to check sources in bulk.
// Usage: node scripts/sefaria-batch.mjs <he|en|both> <maxChars> "<ref>" ["<ref>"...]
const [lang, max, ...refs] = process.argv.slice(2);
if (!refs.length) throw new Error('usage: sefaria-batch.mjs <he|en|both> <maxChars> "<ref>"...');
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);
const clean = (s) =>
  s
    .replace(/<[^>]+>/g, '')
    .replace(/[֑-ׇ]/g, '')
    .replace(/&[a-z]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
async function one(ref, l) {
  const version = l === 'he' ? 'hebrew' : 'english';
  const res = await fetch(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(ref)}?version=${version}`);
  const body = await res.json().catch(() => ({}));
  const v = (body.versions ?? [])[0];
  if (!v) return `## ${ref} [${l}] NO TEXT ${JSON.stringify(body).slice(0, 150)}`;
  const text = flat(v.text)
    .map((s, i) => `${i + 1}. ${clean(s)}`)
    .join(' ');
  return `## ${body.ref ?? ref} [${l}] (${v.versionTitle})\n${text.slice(0, Number(max))}`;
}
for (const ref of refs) {
  for (const l of lang === 'both' ? ['he', 'en'] : [lang]) console.log(await one(ref, l));
}
