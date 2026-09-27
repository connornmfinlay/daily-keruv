#!/usr/bin/env node
// Renders the Daily Keruv logo (cartoon Third Temple) to assets/logo.svg and the app icons.
// Usage: node scripts/make-icons.mjs [--preview]
// The artwork mirrors src/components/Logo.tsx; keep the two in sync when editing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'assets');

const C = {
  skyTop: '#A9D2F5',
  skyBottom: '#FFF6E0',
  sun: '#F9CF55',
  sunCore: '#FFE9A6',
  ray: '#F7C948',
  hillFar: '#D9C9A6',
  hillNear: '#C7B084',
  mound: '#D9C9A6',
  stone: '#F6EEDC',
  stoneShade: '#E6D6B4',
  gold: '#E3AC24',
  blue: '#0038B8',
  outline: '#7A5A2E',
  lightBg: '#FFFDF8',
};

const RAY_ANGLES = Array.from({ length: 12 }, (_, i) => i * 30);

const rays = () =>
  RAY_ANGLES.map((a) => {
    const r = (a * Math.PI) / 180;
    const p = (d) => [128 + d * Math.cos(r), 100 + d * Math.sin(r)].map((n) => n.toFixed(1));
    const [x1, y1] = p(74);
    const [x2, y2] = p(90);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${C.ray}" stroke-width="8" stroke-linecap="round" opacity="0.75"/>`;
  }).join('');

const sun = () =>
  `<circle cx="128" cy="100" r="64" fill="${C.sun}"/><circle cx="128" cy="100" r="48" fill="${C.sunCore}" opacity="0.6"/>`;

const hills = () =>
  `<path d="M0 178 C40 156 84 164 116 174 C152 186 200 154 256 168 L256 256 L0 256 Z" fill="${C.hillFar}"/>` +
  `<path d="M0 212 C56 194 116 204 156 210 C196 216 228 202 256 204 L256 256 L0 256 Z" fill="${C.hillNear}"/>`;

const mound = () => `<ellipse cx="128" cy="216" rx="108" ry="22" fill="${C.mound}"/>`;

/** The Temple itself. `mono` draws a single-colour line version (Android themed icon). */
function temple(mono = false) {
  const k = mono
    ? { stone: 'none', shade: 'none', gold: 'none', blue: '#FFFFFF', line: '#FFFFFF' }
    : { stone: C.stone, shade: C.stoneShade, gold: C.gold, blue: C.blue, line: C.outline };
  const s = `stroke="${k.line}" stroke-width="5" stroke-linejoin="round"`;
  return [
    // side wings and their golden roof trim
    `<rect x="62" y="124" width="132" height="68" rx="10" fill="${k.stone}" ${s}/>`,
    `<rect x="56" y="114" width="144" height="16" rx="8" fill="${k.gold}" ${s}/>`,
    // tall central porch (Ulam) with golden cap and the roof spikes
    `<circle cx="108" cy="58" r="5" fill="${k.gold}" ${s}/>`,
    `<circle cx="128" cy="56" r="5" fill="${k.gold}" ${s}/>`,
    `<circle cx="148" cy="58" r="5" fill="${k.gold}" ${s}/>`,
    `<rect x="96" y="72" width="64" height="120" rx="10" fill="${k.stone}" ${s}/>`,
    `<rect x="90" y="62" width="76" height="16" rx="8" fill="${k.gold}" ${s}/>`,
    // arched windows
    `<path d="M120 116 V100 A8 8 0 0 1 136 100 V116 Z" fill="${k.blue}" ${s}/>`,
    `<path d="M72 168 V152 A7 7 0 0 1 86 152 V168 Z" fill="${k.blue}" ${s}/>`,
    `<path d="M170 168 V152 A7 7 0 0 1 184 152 V168 Z" fill="${k.blue}" ${s}/>`,
    // the two pillars and the doorway
    `<rect x="100" y="134" width="10" height="58" rx="4" fill="${k.gold}" ${s}/>`,
    `<rect x="146" y="134" width="10" height="58" rx="4" fill="${k.gold}" ${s}/>`,
    `<path d="M114 192 V158 A14 14 0 0 1 142 158 V192 Z" fill="${k.blue}" ${s}/>`,
    // steps
    `<rect x="50" y="188" width="156" height="14" rx="6" fill="${k.shade}" ${s}/>`,
    `<rect x="40" y="200" width="176" height="14" rx="7" fill="${k.shade}" ${s}/>`,
  ].join('');
}

const sky = (id) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.skyTop}"/><stop offset="1" stop-color="${C.skyBottom}"/></linearGradient>`;

const wrap = (body, size = 256) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">${body}</svg>\n`;

/** Full logo: sky tile with sun rays, hills and the Temple. `rounded` = app-tile corners. */
function full({ rounded = true } = {}) {
  const rx = rounded ? 56 : 0;
  return wrap(
    `<defs>${sky('sky')}<clipPath id="tile"><rect width="256" height="256" rx="${rx}"/></clipPath></defs>` +
      `<g clip-path="url(#tile)"><rect width="256" height="256" fill="url(#sky)"/>${rays()}${sun()}${hills()}${temple()}</g>`,
  );
}

/** Mark: sun, Temple and a small hill, on transparent. */
const mark = () => wrap(`${sun()}${mound()}${temple()}`);

/** Scales artwork about the centre (for Android's adaptive-icon safe zone). */
const scaled = (inner, f) =>
  wrap(`<g transform="translate(128 128) scale(${f}) translate(-128 -128)">${inner}</g>`);

function png(svg, size, file) {
  const out = new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng();
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, out);
  console.log(`wrote ${file.replace(`${root}/`, '')} (${size}px)`);
}

writeFileSync(join(assets, 'logo.svg'), full());
console.log('wrote assets/logo.svg');

png(full({ rounded: false }), 1024, join(assets, 'icon.png'));
png(full(), 48, join(assets, 'favicon.png'));
png(mark(), 1024, join(assets, 'splash-icon.png'));
png(scaled(`${sun()}${temple()}`, 0.6), 1024, join(assets, 'android-icon-foreground.png'));
png(wrap(`<defs>${sky('sky')}</defs><rect width="256" height="256" fill="url(#sky)"/>${hills()}`), 1024, join(assets, 'android-icon-background.png'));
png(scaled(temple(true), 0.6), 1024, join(assets, 'android-icon-monochrome.png'));

if (process.argv.includes('--preview')) {
  const dir = join(root, '.work', 'preview');
  png(full(), 512, join(dir, 'logo.png'));
  // Size sheet: the mark at 256, 64, 48 and 24px on the light and dark backgrounds.
  const inner = `${sun()}${mound()}${temple()}`;
  const at = (x, y, px) => `<g transform="translate(${x} ${y}) scale(${px / 256})">${inner}</g>`;
  const row = (y, bg) =>
    `<rect x="0" y="${y}" width="480" height="272" fill="${bg}"/>` +
    at(8, y + 8, 256) + at(280, y + 8, 64) + at(360, y + 8, 48) + at(420, y + 8, 24);
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="544" viewBox="0 0 480 544">${row(0, C.lightBg)}${row(272, '#0B1633')}</svg>`;
  png(sheet, 480, join(dir, 'logo-sizes.png'));
}
