#!/usr/bin/env node
// Checks every book in src/content/tanakh.ts against Sefaria's index (chapter count) and prints
// only mismatches plus a one-line summary. Usage: node scripts/verify-tanakh.mjs
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = readFileSync(join(root, 'src/content/tanakh.ts'), 'utf8');
const books = [...src.matchAll(/title: '([^']+)'.*chapters: (\d+)/g)].map((m) => ({
  title: m[1],
  chapters: Number(m[2]),
}));

let bad = 0;
for (const b of books) {
  const res = await fetch(`https://www.sefaria.org/api/v2/raw/index/${encodeURIComponent(b.title)}`);
  const live = (await res.json())?.schema?.lengths?.[0];
  if (live !== b.chapters) {
    bad++;
    console.log(`MISMATCH ${b.title}: ours ${b.chapters}, Sefaria ${live}`);
  }
}
console.log(`${books.length} books checked, ${bad} mismatches`);
process.exit(bad ? 1 : 0);
