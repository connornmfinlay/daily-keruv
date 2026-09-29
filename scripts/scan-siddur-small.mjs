#!/usr/bin/env node
// Scans every siddur section (both nusachs, over the network, by hand only) for Hebrew small print.
// Usage: node --experimental-strip-types scripts/scan-siddur-small.mjs [ashkenaz|edot|all] [cacheDir] [--compare[=gitRef]]
//
// Default mode: one line per segment where parsed small print (instruction runs) covers long
// stretches, i.e. `<small>` possibly wrapping prayer text: nusach service/section ref:n kind instrChars/totalChars.
//
// --compare (default ref `main`): parses each segment with the parser from `git show <ref>:src/lib/siddurText.ts`
// and with the current one, and prints each segment whose text flipped from instruction to prayer:
// nusach service/section ref:n oldKind->newKind oldInstr->newInstr | still muted || now prayer. Check each
// flipped line by hand for text that is really an instruction.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ASHKENAZ } from '../src/content/siddur/ashkenaz.ts';
import { EDOT } from '../src/content/siddur/edot.ts';
import { parseSegment } from '../src/lib/siddurText.ts';

const URL = 'https://www.sefaria.org/api/v3/texts/';
const args = process.argv.slice(2);
const compareArg = args.find((a) => a.startsWith('--compare'));
const [onlyArg, cacheDir] = args.filter((a) => !a.startsWith('--'));
const only = onlyArg && onlyArg !== 'all' ? onlyArg : null;
const flat = (t) => (Array.isArray(t) ? t.flatMap(flat) : typeof t === 'string' ? [t] : []);

let parseOld = null;
if (compareArg) {
  const ref = compareArg.split('=')[1] || 'main';
  const src = execFileSync('git', ['show', `${ref}:src/lib/siddurText.ts`], { encoding: 'utf8' });
  const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'siddur-scan-')), 'siddurText.old.ts');
  fs.writeFileSync(tmp, src);
  parseOld = (await import(tmp)).parseSegment;
}

async function fetchHe(ref, v) {
  const key = cacheDir && path.join(cacheDir, encodeURIComponent(`${v.he ?? ''}|${ref}`) + '.json');
  if (key && fs.existsSync(key)) return JSON.parse(fs.readFileSync(key, 'utf8'));
  const he = v.he ? `hebrew|${v.he}` : 'hebrew';
  const res = await fetch(`${URL}${encodeURIComponent(ref)}?version=${encodeURIComponent(he)}`);
  const body = await res.json();
  const heV = (body.versions ?? []).find((x) => (x.actualLanguage ?? x.language) === 'he');
  const segs = heV ? flat(heV.text) : [];
  if (key) fs.writeFileSync(key, JSON.stringify(segs));
  return segs;
}

const len = (s) => s.replace(/[֑-ׇ\s]/g, '').length;
const show = (s, n) => s.replace(/[֑-ׇ]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
const textOf = (seg, keep) => seg.runs.filter((r) => keep(r.style)).map((r) => r.text).join(' ');
let flipped = 0;
for (const c of [ASHKENAZ, EDOT].filter((x) => !only || x.nusach === only)) {
  for (const [service, sections] of Object.entries(c.services)) {
    for (const section of sections) {
      for (const ref of section.refs ?? [section.ref]) {
        const segs = await fetchHe(ref, { ...c.versions, ...section.versions });
        segs.forEach((html, i) => {
          const seg = parseSegment(html, 'he');
          const instr = textOf(seg, (s) => s === 'instruction');
          const where = `${c.nusach} ${service}/${section.id} ${ref}:${i + 1}`;
          if (parseOld) {
            const old = parseOld(html, 'he');
            const oldInstr = textOf(old, (s) => s === 'instruction');
            if (len(instr) < len(oldInstr) || (old.kind === 'note' && seg.kind !== 'note')) {
              flipped++;
              const prayer = textOf(seg, (s) => s !== 'instruction');
              console.log(`${where} ${old.kind}->${seg.kind} ${len(oldInstr)}->${len(instr)} | ${show(instr, 50)} || ${show(prayer, 90)}`);
            }
          } else if (len(instr) > 40) {
            console.log(`${where} ${seg.kind} ${len(instr)}/${len(textOf(seg, () => true))} | ${show(instr, 70)}`);
          }
        });
      }
    }
  }
}
if (parseOld) console.log(`${flipped} segments flipped from instruction to prayer`);
