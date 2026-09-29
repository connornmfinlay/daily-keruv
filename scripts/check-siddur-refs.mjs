#!/usr/bin/env node
// Checks (over the network, by hand only) that every siddur section ref in both nusachs
// resolves on Sefaria to non-empty Hebrew in the versions the app asks for.
// Usage: node --experimental-strip-types scripts/check-siddur-refs.mjs [ashkenaz|edot]
// Prints one line per broken ref and a summary; exits 1 if any are broken.
import { ASHKENAZ } from '../src/content/siddur/ashkenaz.ts';
import { EDOT } from '../src/content/siddur/edot.ts';

const URL = 'https://www.sefaria.org/api/v3/texts/';
const only = process.argv[2];
const contents = [ASHKENAZ, EDOT].filter((c) => !only || c.nusach === only);

const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);
const plain = (s) => s.replace(/<[^>]*>/g, '').replace(/[\s‎‏]+/g, '');

async function check(ref, v) {
  const he = v.he ? `hebrew|${v.he}` : 'hebrew';
  const en = v.en ? `english|${v.en}` : 'english';
  const url = `${URL}${encodeURIComponent(ref)}?version=${encodeURIComponent(he)}&version=${encodeURIComponent(en)}`;
  const res = await fetch(url);
  if (!res.ok) return `HTTP ${res.status}`;
  const body = await res.json();
  const vs = body.versions ?? [];
  const heV = vs.find((x) => (x.actualLanguage ?? x.language) === 'he');
  if (!heV) return `no Hebrew version (${v.he || 'default'})`;
  const segs = flat(heV.text);
  if (!segs.some((s) => plain(s))) return `empty Hebrew (${segs.length} segments)`;
  return null;
}

let bad = 0;
let total = 0;
for (const c of contents) {
  const seen = new Set();
  const jobs = [];
  for (const [service, sections] of Object.entries(c.services)) {
    for (const section of sections) {
      for (const ref of section.refs ?? [section.ref]) {
        if (seen.has(ref)) continue;
        seen.add(ref);
        // Same merge as sectionVersions: nusach, then section, then per-leaf overrides.
        jobs.push({ service, id: section.id, ref, v: { ...c.versions, ...section.versions, ...section.refVersions?.[ref] } });
      }
    }
  }
  for (let i = 0; i < jobs.length; i += 4) {
    await Promise.all(
      jobs.slice(i, i + 4).map(async (j) => {
        total++;
        const err = await check(j.ref, j.v).catch((e) => String(e));
        if (err) {
          bad++;
          console.log(`BROKEN ${c.nusach} ${j.service}/${j.id}: "${j.ref}" -> ${err}`);
        }
      }),
    );
  }
}
console.log(`${total - bad}/${total} refs OK`);
process.exit(bad ? 1 : 0);
