#!/usr/bin/env node
// Prints a Shulchan Aruch se'if with the Rema's glosses (Sefaria marks them <small>) shown as [REMA: ...],
// to tell the Mechaber's words from the Rema's (by hand only, over the network).
// Usage: node scripts/sa-rema.mjs "<OC|YD> <siman:seif>" [maxChars]
const [ref, max = '500'] = process.argv.slice(2);
if (!ref) throw new Error('usage: sa-rema.mjs "OC 131:6" [maxChars]');
const [part, loc] = ref.split(' ');
const book = part === 'YD' ? "Shulchan Arukh, Yoreh De'ah" : 'Shulchan Arukh, Orach Chayim';
const res = await fetch(`https://www.sefaria.org/api/v3/texts/${encodeURIComponent(`${book} ${loc}`)}?version=hebrew`);
const v = ((await res.json()).versions ?? [])[0];
if (!v) throw new Error(`no text for ${ref}`);
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : [t]);
const text = flat(v.text)
  .join(' ')
  .replace(/<i [^>]*><\/i>/g, '')
  .replace(/<small>/g, '[REMA: ')
  .replace(/<\/small>/g, ']')
  .replace(/<[^>]+>/g, '')
  .replace(/[֑-ׇ]/g, '')
  .replace(/\s+/g, ' ');
console.log(`${ref}: ${text.slice(0, Number(max))}`);
