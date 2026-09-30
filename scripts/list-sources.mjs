#!/usr/bin/env node
// Lists every source-like field in the given JSON files as "file path: value", to check sources by hand.
// Usage: node scripts/list-sources.mjs <file.json>...
import { readFileSync } from 'node:fs';
const KEYS = /^(source|sources|refs|ref|sourceRef|attribution)$/;
const walk = (o, path, out) => {
  if (Array.isArray(o)) o.forEach((v, i) => walk(v, `${path}[${i}]`, out));
  else if (o && typeof o === 'object')
    for (const [k, v] of Object.entries(o)) {
      if (KEYS.test(k)) out.push(`${path}.${k}: ${JSON.stringify(v)}`);
      else walk(v, `${path}.${k}`, out);
    }
};
for (const f of process.argv.slice(2)) {
  const out = [];
  walk(JSON.parse(readFileSync(f, 'utf8')), '', out);
  for (const l of out) console.log(`${f.replace(/^.*content\//, '')}${l}`);
}
