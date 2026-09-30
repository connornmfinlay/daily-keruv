#!/usr/bin/env node
// Compares each src/content/parsha/*.json "refs" with Sefaria's Parasha structure (by hand only, over the network).
// Prints only mismatches and a count. Usage: node scripts/check-parsha-refs.mjs
import { readdirSync, readFileSync } from 'node:fs';
const books = ['Genesis', 'Exodus', 'Leviticus', 'Numbers', 'Deuteronomy'];
const sefaria = [];
for (const b of books) {
  const idx = await (await fetch(`https://www.sefaria.org/api/v2/raw/index/${b}`)).json();
  for (const n of idx.alt_structs.Parasha.nodes) sefaria.push({ title: n.sharedTitle ?? n.title, ref: n.wholeRef });
}
const norm = (s) => s.toLowerCase().replace(/[^a-z]/g, '');
const dir = new URL('../src/content/parsha/', import.meta.url);
let ok = 0;
for (const f of readdirSync(dir).filter((x) => x.endsWith('.json'))) {
  const d = JSON.parse(readFileSync(new URL(f, dir), 'utf8'));
  const want = sefaria.find((s) => norm(s.title) === norm(d.id));
  const ref = (d.refs ?? [])[0];
  if (!want) console.log(`${f}: id "${d.id}" not found on Sefaria; refs ${JSON.stringify(d.refs)}`);
  else if (ref !== want.ref) console.log(`${f}: app "${ref}" vs Sefaria "${want.ref}"`);
  else ok++;
}
console.log(`${ok} match; Sefaria has ${sefaria.length} parashot`);
