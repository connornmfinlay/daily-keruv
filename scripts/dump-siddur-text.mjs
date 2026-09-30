#!/usr/bin/env node
// Dumps the stored Hebrew of every siddur section (both nusachs, over the network, by hand only) as
// plain text, one segment per line, to look for action-mark anchors (task 083).
// Usage: node --experimental-strip-types scripts/dump-siddur-text.mjs <cacheDir> [ashkenaz|edot|all] [--json=out.json]
//
// Each line: `nusach service/section:n kind | text`, nikud removed and the Name in its standard
// spelling; instruction runs in ⟦…⟧, heading runs in ⟪…⟫. Segments are numbered 1-based across a
// section's refs, as the reader numbers its rows. --json also writes { nusach: { service: { section:
// [[n, html]] } } } with the raw HTML of every segment.
import fs from 'node:fs';
import path from 'node:path';
import { ASHKENAZ } from '../src/content/siddur/ashkenaz.ts';
import { EDOT } from '../src/content/siddur/edot.ts';
import { normalizeDivineName, parseSegment, stripNikud } from '../src/lib/siddurText.ts';

const URL = 'https://www.sefaria.org/api/v3/texts/';
const args = process.argv.slice(2);
const jsonArg = args.find((a) => a.startsWith('--json='));
const [cacheDir, onlyArg] = args.filter((a) => !a.startsWith('--'));
if (!cacheDir) throw new Error('usage: dump-siddur-text.mjs <cacheDir> [nusach] [--json=file]');
fs.mkdirSync(cacheDir, { recursive: true });
const only = onlyArg && onlyArg !== 'all' ? onlyArg : null;
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);

async function fetchHe(ref, v) {
  const key = path.join(cacheDir, encodeURIComponent(`${v.he ?? ''}|${ref}`) + '.json');
  if (fs.existsSync(key)) return JSON.parse(fs.readFileSync(key, 'utf8'));
  const he = v.he ? `hebrew|${v.he}` : 'hebrew';
  const res = await fetch(`${URL}${encodeURIComponent(ref)}?version=${encodeURIComponent(he)}`);
  const body = await res.json();
  const heV = (body.versions ?? []).find((x) => (x.actualLanguage ?? x.language) === 'he');
  const segs = heV ? flat(heV.text) : [];
  fs.writeFileSync(key, JSON.stringify(segs));
  return segs;
}

const plain = (t) => stripNikud(normalizeDivineName(t, 'standard')).replace(/\s+/g, ' ');
const json = {};
for (const c of [ASHKENAZ, EDOT].filter((x) => !only || x.nusach === only)) {
  for (const [service, sections] of Object.entries(c.services)) {
    for (const section of sections) {
      let n = 0;
      for (const ref of section.refs ?? [section.ref]) {
        for (const html of await fetchHe(ref, { ...c.versions, ...section.versions })) {
          n++;
          ((json[c.nusach] ??= {})[service] ??= {})[section.id] ??= [];
          json[c.nusach][service][section.id].push([n, html]);
          const seg = parseSegment(html, 'he');
          const text = seg.runs
            .map((r) => (r.style === 'instruction' ? `⟦${plain(r.text)}⟧` : r.style === 'heading' ? `⟪${plain(r.text)}⟫` : plain(r.text)))
            .join('')
            .trim();
          console.log(`${c.nusach} ${service}/${section.id}:${n} ${seg.kind} | ${text}`);
        }
      }
    }
  }
}
if (jsonArg) fs.writeFileSync(jsonArg.slice(7), JSON.stringify(json));
