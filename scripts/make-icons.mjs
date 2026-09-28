#!/usr/bin/env node
// Renders the Daily Keruv logo (cartoon Third Temple on white) to assets/logo.svg and the app icons.
// Usage: node scripts/make-icons.mjs [--preview]
// The artwork lives in src/components/logoArt.json, shared with src/components/Logo.tsx.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const assets = join(root, 'assets');
const art = JSON.parse(readFileSync(join(root, 'src/components/logoArt.json'), 'utf8'));
const C = art.palette;

const ATTRS = ['cx', 'cy', 'r', 'x', 'y', 'width', 'height', 'rx', 'd', 'opacity'];

/**
 * The shapes as SVG. `full` includes the white-tile-only glow. `mono` draws a single-colour
 * line version (Android themed icon).
 */
function shapes({ full = false, mono = false } = {}) {
  return art.shapes
    .filter((s) => (full || !s.fullOnly) && !(mono && s.decor))
    .map((s) => {
      const a = ATTRS.filter((k) => s[k] !== undefined).map((k) => `${k}="${s[k]}"`);
      const line = s.line ?? (s.stroke ? s.strokeWidth : 0);
      if (mono) {
        a.push('fill="none"', `stroke="#FFFFFF"`, `stroke-width="${line || 3}"`);
      } else {
        a.push(`fill="${s.fill === 'none' ? 'none' : C[s.fill]}"`);
        if (s.line) a.push(`stroke="${C.outline}"`, `stroke-width="${s.line}"`);
        if (s.stroke) a.push(`stroke="${C[s.stroke]}"`, `stroke-width="${s.strokeWidth}"`);
      }
      return `<${s.el} ${a.join(' ')} stroke-linejoin="round" stroke-linecap="round"/>`;
    })
    .join('');
}

const wrap = (body, size = 256) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 256 256">${body}</svg>\n`;

/** Full logo: white tile with the sun glow and the Temple. `rounded` = app-tile corners. */
const full = ({ rounded = true } = {}) =>
  wrap(`<rect width="256" height="256" rx="${rounded ? 56 : 0}" fill="${C.white}"/>${shapes({ full: true })}`);

/** Mark: the Temple with its sun, on transparent. */
const mark = () => wrap(shapes());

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
png(scaled(shapes({ full: true }), 0.62), 1024, join(assets, 'android-icon-foreground.png'));
png(wrap(`<rect width="256" height="256" fill="${C.white}"/>`), 1024, join(assets, 'android-icon-background.png'));
png(scaled(shapes({ mono: true }), 0.62), 1024, join(assets, 'android-icon-monochrome.png'));

if (process.argv.includes('--preview')) {
  const dir = join(root, '.work', 'preview');
  png(full(), 512, join(dir, 'logo.png'));
  // Size sheet: the mark at 256, 64, 48 and 24px on the light and dark backgrounds.
  const inner = shapes();
  const at = (x, y, px) => `<g transform="translate(${x} ${y}) scale(${px / 256})">${inner}</g>`;
  const row = (y, bg) =>
    `<rect x="0" y="${y}" width="480" height="272" fill="${bg}"/>` +
    at(8, y + 8, 256) + at(280, y + 8, 64) + at(360, y + 8, 48) + at(420, y + 8, 24);
  const sheet = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="544" viewBox="0 0 480 544">${row(0, '#FFFFFF')}${row(272, '#0B1633')}</svg>`;
  png(sheet, 480, join(dir, 'logo-sizes.png'));
  png(scaled(shapes({ mono: true }), 0.62).replace('<g', `<rect width="256" height="256" fill="#333"/><g`), 256, join(dir, 'logo-mono.png'));
}
