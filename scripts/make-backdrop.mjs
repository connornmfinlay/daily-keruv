#!/usr/bin/env node
// Generates the home-screen Jerusalem scene (src/components/backdropArt.json) and, with
// --preview, PNGs of both themes in .work/preview/. The app draws the JSON with
// src/components/JerusalemBackdrop.tsx. Deterministic: the same script writes the same art.
// Usage: node scripts/make-backdrop.mjs [--preview]
//
// The scene is a realistic-illustration Jerusalem: a hazy Judean sky, layered terraced hills,
// an Old City skyline in honey-coloured stone (walls, towers, low domes, arches) and olive and
// cypress trees. It deliberately shows no specific holy site. Logo art is separate.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { Resvg } from '@resvg/resvg-js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const W = 360;
const H = 200;

// --- helpers -----------------------------------------------------------------------------

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const r1 = (n) => Math.round(n * 10) / 10;

/** Smooth closed path under a ridge through `pts` (Catmull-Rom), filled down to the bottom. */
function ridgePath(pts) {
  let d = `M${r1(pts[0][0])} ${r1(pts[0][1])}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${r1(c1[0])} ${r1(c1[1])} ${r1(c2[0])} ${r1(c2[1])} ${r1(p2[0])} ${r1(p2[1])}`;
  }
  return `${d}V${H}H${r1(pts[0][0])}Z`;
}

/** Ridge points every `step` px: base height plus layered sines and a little noise. */
function ridge(seed, base, amps, step = 30) {
  const rand = rng(seed);
  const ph = amps.map(() => rand() * 6.28);
  const pts = [];
  for (let x = -step; x <= W + step * 1.5; x += step) {
    let y = base;
    amps.forEach(([amp, period], i) => (y += amp * Math.sin(x / period + ph[i])));
    pts.push([x, y + (rand() - 0.5) * 2]);
  }
  return pts;
}

const yAt = (pts, x) => {
  for (let i = 0; i < pts.length - 1; i++) {
    if (x >= pts[i][0] && x <= pts[i + 1][0]) {
      const t = (x - pts[i][0]) / (pts[i + 1][0] - pts[i][0]);
      return pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t;
    }
  }
  return pts[pts.length - 1][1];
};

const rect = (x, y, width, height, fill, extra = {}) => ({ el: 'rect', x: r1(x), y: r1(y), width: r1(width), height: r1(height), fill, ...extra });
const circle = (cx, cy, r, fill, extra = {}) => ({ el: 'circle', cx: r1(cx), cy: r1(cy), r: r1(r), fill, ...extra });
const ellipse = (cx, cy, rx, ry, fill, extra = {}) => ({ el: 'ellipse', cx: r1(cx), cy: r1(cy), rx: r1(rx), ry: r1(ry), fill, ...extra });
const path = (d, fill, extra = {}) => ({ el: 'path', d, fill, ...extra });

const stops = (...s) => s.map(([offset, color, opacity = 1]) => ({ offset, color, opacity }));
const linear = (id, s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) => ({ id, type: 'linear', x1, y1, x2, y2, stops: s });
const radial = (id, cx, cy, r, s) => ({ id, type: 'radial', cx, cy, r, fx: cx, fy: cy, gradientUnits: 'userSpaceOnUse', stops: s });

// --- scene pieces ------------------------------------------------------------------------

/** Soft rays fanning out from the sun (light) or moon (dark). */
function rays(cx, cy, color, opacity, count, seed) {
  const rand = rng(seed);
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = ((i + rand() * 0.6) / count) * Math.PI * 2;
    const half = 0.035 + rand() * 0.05;
    const len = 150 + rand() * 60;
    const p = (ang) => `${r1(cx + Math.cos(ang) * len)} ${r1(cy + Math.sin(ang) * len)}`;
    out.push(path(`M${cx} ${cy}L${p(a - half)}L${p(a + half)}Z`, color, { opacity: r1(opacity * (0.5 + rand() * 0.8)) }));
  }
  return out;
}

function cloud(cx, cy, scale, fill, opacity, seed) {
  const rand = rng(seed);
  const out = [];
  const n = 5 + Math.floor(rand() * 3);
  for (let i = 0; i < n; i++) {
    const dx = (i - n / 2) * 9 * scale + (rand() - 0.5) * 4;
    const ry = (3 + rand() * 3) * scale;
    out.push(ellipse(cx + dx, cy - Math.abs(i - n / 2) * 0.8 * scale + rand() * 2, (9 + rand() * 6) * scale, ry, fill, { opacity }));
  }
  out.push(ellipse(cx, cy + 3 * scale, n * 5.5 * scale, 2.2 * scale, fill, { opacity: opacity * 0.8 }));
  return out;
}

/** Thin contour lines on a hill, like dry-stone terraces. */
function terraces(pts, color, opacity, rows, seed) {
  const rand = rng(seed);
  const out = [];
  for (let k = 1; k <= rows; k++) {
    const dy = k * (5 + rand() * 2);
    let d = '';
    for (let x = 0; x <= W; x += 12) {
      const y = yAt(pts, x) + dy + Math.sin(x / 17 + k) * 0.8;
      d += `${d ? 'L' : 'M'}${x} ${r1(y)}`;
    }
    out.push(path(d, 'none', { stroke: color, strokeWidth: 0.6, opacity: r1(opacity * (1 - k / (rows + 2))) }));
  }
  return out;
}

function olive(x, baseY, s, c, rand) {
  const out = [rect(x - 0.7 * s, baseY - 5 * s, 1.4 * s, 5 * s, c.trunk)];
  const blobs = [[0, -8, 5.5], [-4, -6, 4.2], [4, -6.5, 4.4], [0, -11, 4]];
  blobs.forEach(([dx, dy, rr]) => out.push(circle(x + dx * s, baseY + dy * s, rr * s * (0.9 + rand() * 0.2), c.leafDark)));
  blobs.forEach(([dx, dy, rr]) => out.push(circle(x + (dx + 0.6) * s, baseY + (dy - 0.8) * s, rr * s * 0.75, c.leaf, { opacity: 0.9 })));
  return out;
}

function cypress(x, baseY, s, c) {
  return [
    rect(x - 0.5 * s, baseY - 3 * s, s, 3 * s, c.trunk),
    ellipse(x, baseY - 12 * s, 2.8 * s, 12 * s, c.cypress),
    ellipse(x + 0.7 * s, baseY - 13 * s, 1.6 * s, 10 * s, c.cypressLit, { opacity: 0.55 }),
  ];
}

/**
 * The city: a crenellated wall with towers along the ridge and stone buildings, low domes and
 * arches behind it. `p` holds the palette; `night` lights the windows and warms the base.
 */
function city(p, night, seed) {
  const rand = rng(seed);
  const out = [];
  const baseY = 128;
  const x0 = 58;
  const x1 = 268;

  // Buildings behind the wall, back to front, taller towards the middle.
  const bx = [];
  for (let x = x0 + 6; x < x1 - 8; ) {
    const w = 10 + rand() * 14;
    bx.push([x, w]);
    x += w * (0.55 + rand() * 0.35);
  }
  bx.forEach(([x, w], i) => {
    const mid = 1 - Math.abs((x - (x0 + x1) / 2) / ((x1 - x0) / 2));
    const h = 16 + mid * 22 + rand() * 10;
    const top = baseY - h;
    const tone = i % 3;
    out.push(rect(x, top, w, h + 8, tone === 0 ? p.stone : tone === 1 ? p.stoneLit : p.stoneMid));
    out.push(rect(x, top, w * 0.28, h + 8, p.shade, { opacity: night ? 0.35 : 0.16 })); // sun/moon from the right
    out.push(rect(x - 0.6, top - 1.6, w + 1.2, 1.8, p.parapet));
    // Windows and arches.
    const cols = Math.max(1, Math.floor(w / 6));
    const rows = Math.max(1, Math.floor(h / 11));
    for (let cx = 0; cx < cols; cx++) {
      for (let cy = 0; cy < rows; cy++) {
        if (rand() < 0.28) continue;
        const wx = x + 2 + cx * (w - 3) / cols;
        const wy = top + 5 + cy * 10;
        out.push(path(`M${r1(wx)} ${r1(wy + 4.2)}V${r1(wy + 1.6)}Q${r1(wx + 1.1)} ${r1(wy - 0.4)} ${r1(wx + 2.2)} ${r1(wy + 1.6)}V${r1(wy + 4.2)}Z`, night && rand() < 0.75 ? p.window : p.windowDark, { opacity: night ? 0.95 : 0.55 }));
      }
    }
    // A low dome on some roofs.
    if (rand() < 0.22 && w > 12) {
      const dr = w * 0.32;
      out.push(rect(x + w / 2 - dr * 0.7, top - 3.5, dr * 1.4, 2, p.stoneMid));
      out.push(path(`M${r1(x + w / 2 - dr)} ${r1(top - 3.5)}A${r1(dr)} ${r1(dr)} 0 0 1 ${r1(x + w / 2 + dr)} ${r1(top - 3.5)}Z`, p.dome));
      out.push(path(`M${r1(x + w / 2 + dr * 0.1)} ${r1(top - 3.5 - dr * 0.95)}A${r1(dr * 0.9)} ${r1(dr * 0.9)} 0 0 1 ${r1(x + w / 2 + dr)} ${r1(top - 3.5)}H${r1(x + w / 2 + dr * 0.1)}Z`, p.domeLit, { opacity: 0.55 }));
      out.push(rect(x + w / 2 - 0.3, top - 3.5 - dr - 3, 0.6, 3, p.parapet));
    }
  });

  // Towers (square, crenellated) on the wall.
  [x0 + 4, 112, 176, x1 - 12].forEach((tx) => {
    const tw = 12;
    const th = 30 + rand() * 6;
    const top = baseY - th;
    out.push(rect(tx, top, tw, th + 6, p.stoneLit));
    out.push(rect(tx, top, tw * 0.3, th + 6, p.shade, { opacity: night ? 0.35 : 0.16 }));
    for (let k = 0; k < 3; k++) out.push(rect(tx + k * 4.5 - 0.3, top - 3, 3.2, 3.2, p.stoneLit));
    out.push(rect(tx - 1, top, tw + 2, 1.6, p.parapet));
    out.push(path(`M${tx + 4.6} ${r1(top + 12)}V${r1(top + 8.5)}Q${tx + 6} ${r1(top + 6.5)} ${tx + 7.4} ${r1(top + 8.5)}V${r1(top + 12)}Z`, night ? p.window : p.windowDark, { opacity: night ? 0.95 : 0.6 }));
  });

  // The wall itself.
  const wallTop = baseY - 10;
  out.push(rect(x0 - 6, wallTop, x1 - x0 + 14, 46, p.wall));
  out.push(rect(x0 - 6, wallTop + 11, x1 - x0 + 14, 35, p.wallShade, { opacity: night ? 0.5 : 0.28 }));
  for (let x = x0 - 6; x < x1 + 8; x += 6) out.push(rect(x, wallTop - 3, 3.4, 3.2, p.wall));
  for (let x = x0 - 6; x < x1 + 8; x += 8 + rand() * 6) {
    out.push(rect(x, wallTop, 0.5, 46, p.wallShade, { opacity: 0.18 }));
  }
  // A gate arch.
  const gx = 146;
  out.push(path(`M${gx} ${baseY + 12}V${baseY - 1}Q${gx + 6} ${baseY - 10} ${gx + 12} ${baseY - 1}V${baseY + 12}Z`, night ? p.gateNight : p.gate));
  out.push(path(`M${gx + 1.8} ${baseY + 12}V${baseY}Q${gx + 6} ${baseY - 7} ${gx + 10.2} ${baseY}V${baseY + 12}Z`, night ? p.gateGlow : p.gateDeep));
  return out;
}

// --- the two scenes ----------------------------------------------------------------------

function day() {
  const defs = [
    linear('sky', stops([0, '#5E9BE0'], [0.45, '#A9D0F4'], [0.8, '#F4E9CB'], [1, '#FFE9B8'])),
    radial('sunGlow', 268, 58, 120, stops([0, '#FFF3C4', 0.95], [0.25, '#FFE39A', 0.55], [1, '#FFD98A', 0])),
    radial('sunCore', 268, 58, 19, stops([0, '#FFFFFF'], [0.55, '#FFF1B8'], [1, '#FFD96B'])),
    linear('far', stops([0, '#B9C3CF'], [1, '#D8D3C4'])),
    linear('mid', stops([0, '#D9C49B'], [1, '#B79F6E'])),
    linear('near', stops([0, '#B7A66F'], [1, '#8C8A55'])),
    linear('front', stops([0, '#9C8E55'], [1, '#75703F'])),
    linear('haze', stops([0, '#FFF1CF', 0], [1, '#FFF1CF', 0.75])),
    linear('fade', stops([0, '#FFFDF8', 0], [1, '#FFFDF8', 1])),
  ];
  const shapes = [];
  shapes.push(rect(0, 0, W, H, 'url(#sky)'));
  shapes.push(circle(268, 58, 120, 'url(#sunGlow)'));
  shapes.push(...rays(268, 58, '#FFFFFF', 0.07, 18, 11));
  shapes.push(...cloud(80, 44, 1.2, '#FFFFFF', 0.7, 21));
  shapes.push(...cloud(190, 26, 0.9, '#FFFFFF', 0.55, 22));
  shapes.push(...cloud(320, 96, 1.0, '#FFF6DC', 0.6, 23));
  shapes.push(...cloud(20, 92, 0.8, '#FFFFFF', 0.5, 24));
  shapes.push(circle(268, 58, 19, 'url(#sunCore)'));

  const far = ridge(31, 104, [[9, 61], [5, 27]], 24);
  shapes.push(path(ridgePath(far), 'url(#far)'));
  shapes.push(rect(0, 96, W, 44, 'url(#haze)'));
  const mid = ridge(32, 122, [[6, 80], [3, 31]], 24);
  shapes.push(path(ridgePath(mid), 'url(#mid)'));
  shapes.push(...terraces(mid, '#8C7443', 0.5, 5, 41));

  shapes.push(...city({
    stone: '#EFDFB8', stoneLit: '#F8EDCE', stoneMid: '#E2CE9E', shade: '#8E7442', parapet: '#FFF7DF',
    dome: '#D8C79C', domeLit: '#FFF3CF', window: '#FFE7A4', windowDark: '#7C6237',
    wall: '#EBD8AC', wallShade: '#9C8250', gate: '#5B4526', gateDeep: '#3F2F19', gateNight: '#000', gateGlow: '#000',
  }, false, 51));

  const near = ridge(33, 138, [[7, 70], [3, 23]], 22);
  shapes.push(path(ridgePath(near), 'url(#near)'));
  shapes.push(...terraces(near, '#5F5A2C', 0.45, 5, 42));
  const rand = rng(61);
  const tree = { trunk: '#5E4A2E', leaf: '#8FA062', leafDark: '#5D7040', cypress: '#3F5A34', cypressLit: '#6C8A52' };
  [[22, 1.05], [46, 0.85], [300, 1.1], [330, 0.9], [284, 0.8], [8, 0.9]].forEach(([x, s]) => shapes.push(...olive(x, yAt(near, x) + 6, s, tree, rand)));
  [[36, 0.8], [312, 0.85], [346, 0.75]].forEach(([x, s]) => shapes.push(...cypress(x, yAt(near, x) + 5, s, tree)));

  const front = ridge(34, 170, [[6, 55], [2, 19]], 22);
  shapes.push(path(ridgePath(front), 'url(#front)'));
  [[70, 1.5], [250, 1.7], [160, 1.3]].forEach(([x, s]) => shapes.push(...olive(x, yAt(front, x) + 10, s, tree, rand)));
  shapes.push(rect(0, 150, W, 50, 'url(#fade)'));
  return { defs, shapes };
}

function night() {
  const defs = [
    linear('sky', stops([0, '#040A1E'], [0.55, '#0F1D46'], [0.85, '#27407C'], [1, '#4A5C8E'])),
    radial('moonGlow', 274, 52, 90, stops([0, '#DCE6FF', 0.55], [0.3, '#8FA7E6', 0.2], [1, '#5B74C0', 0])),
    radial('moonCore', 274, 52, 15, stops([0, '#FFFFFF'], [1, '#EFE7CF'])),
    radial('cityGlow', 165, 128, 120, stops([0, '#E89A4B', 0.42], [0.5, '#B8683A', 0.16], [1, '#B8683A', 0])),
    linear('far', stops([0, '#1A2757'], [1, '#243266'])),
    linear('mid', stops([0, '#262F55'], [1, '#2F3450'])),
    linear('near', stops([0, '#2A2C3E'], [1, '#232431'])),
    linear('front', stops([0, '#1B1D2A'], [1, '#12141F'])),
    linear('fade', stops([0, '#0B1633', 0], [1, '#0B1633', 1])),
  ];
  const shapes = [];
  shapes.push(rect(0, 0, W, H, 'url(#sky)'));
  const rand = rng(71);
  for (let i = 0; i < 90; i++) {
    const x = rand() * W;
    const y = rand() * 92;
    const big = rand() < 0.12;
    shapes.push(circle(x, y, big ? 1.1 : 0.4 + rand() * 0.5, '#FFFFFF', { opacity: r1((big ? 0.95 : 0.35 + rand() * 0.5) * (1 - y / 130)) }));
    if (big) shapes.push(circle(x, y, 2.6, '#BFD0FF', { opacity: 0.18 }));
  }
  shapes.push(circle(274, 52, 90, 'url(#moonGlow)'));
  shapes.push(...rays(274, 52, '#CFDBFF', 0.025, 12, 12));
  shapes.push(...cloud(120, 58, 1.3, '#7F93C8', 0.22, 25));
  shapes.push(...cloud(300, 86, 1.0, '#7F93C8', 0.2, 26));
  shapes.push(circle(274, 52, 15, 'url(#moonCore)'));
  // Craters.
  shapes.push(circle(269, 56, 2.4, '#CFC8B0', { opacity: 0.6 }));
  shapes.push(circle(276, 46, 1.6, '#CFC8B0', { opacity: 0.5 }));

  const far = ridge(31, 104, [[9, 61], [5, 27]], 24);
  shapes.push(path(ridgePath(far), 'url(#far)'));
  const mid = ridge(32, 122, [[6, 80], [3, 31]], 24);
  shapes.push(path(ridgePath(mid), 'url(#mid)'));
  shapes.push(...terraces(mid, '#4A4F7A', 0.6, 5, 41));
  shapes.push(circle(165, 128, 120, 'url(#cityGlow)'));

  shapes.push(...city({
    stone: '#9C8560', stoneLit: '#B79E6F', stoneMid: '#8A744F', shade: '#1B1830', parapet: '#D9BE86',
    dome: '#8E7B5C', domeLit: '#E1C58A', window: '#FFC865', windowDark: '#2B2233',
    wall: '#A48C63', wallShade: '#211A30', gate: '#2A1E1A', gateDeep: '#150F14', gateNight: '#2A1E1A', gateGlow: '#F2A650',
  }, true, 51));
  shapes.push(circle(165, 128, 120, 'url(#cityGlow)', { opacity: 0.55 }));

  const near = ridge(33, 138, [[7, 70], [3, 23]], 22);
  shapes.push(path(ridgePath(near), 'url(#near)'));
  shapes.push(...terraces(near, '#3C3D5C', 0.5, 5, 42));
  const rand2 = rng(61);
  const tree = { trunk: '#15151F', leaf: '#252E36', leafDark: '#14191F', cypress: '#141A22', cypressLit: '#2C3A3F' };
  [[22, 1.05], [46, 0.85], [300, 1.1], [330, 0.9], [284, 0.8], [8, 0.9]].forEach(([x, s]) => shapes.push(...olive(x, yAt(near, x) + 6, s, tree, rand2)));
  [[36, 0.8], [312, 0.85], [346, 0.75]].forEach(([x, s]) => shapes.push(...cypress(x, yAt(near, x) + 5, s, tree)));

  const front = ridge(34, 170, [[6, 55], [2, 19]], 22);
  shapes.push(path(ridgePath(front), 'url(#front)'));
  [[70, 1.5], [250, 1.7], [160, 1.3]].forEach(([x, s]) => shapes.push(...olive(x, yAt(front, x) + 10, s, tree, rand2)));
  shapes.push(rect(0, 150, W, 50, 'url(#fade)'));
  return { defs, shapes };
}

// --- output ------------------------------------------------------------------------------

const art = { viewBox: [W, H], light: day(), dark: night() };
const jsonFile = join(root, 'src/components/backdropArt.json');
writeFileSync(jsonFile, `${JSON.stringify(art)}\n`);
console.log(`wrote ${jsonFile.replace(`${root}/`, '')}`);

// Only presentation attributes are hyphenated in SVG; gradientUnits etc. stay camelCase.
const HYPHENATED = { strokeWidth: 'stroke-width' };
const kebab = (k) => HYPHENATED[k] ?? k;
const attrs = (o, skip = []) =>
  Object.entries(o)
    .filter(([k, v]) => !skip.includes(k) && v !== undefined)
    .map(([k, v]) => `${kebab(k)}="${v}"`)
    .join(' ');

function svg(scene) {
  const defs = scene.defs
    .map((g) => {
      const s = g.stops.map((t) => `<stop offset="${t.offset}" stop-color="${t.color}" stop-opacity="${t.opacity}"/>`).join('');
      return g.type === 'linear'
        ? `<linearGradient id="${g.id}" x1="${g.x1}" y1="${g.y1}" x2="${g.x2}" y2="${g.y2}">${s}</linearGradient>`
        : `<radialGradient id="${g.id}" ${attrs(g, ['id', 'type', 'stops'])}>${s}</radialGradient>`;
    })
    .join('');
  const body = scene.shapes.map((s) => `<${s.el} ${attrs(s, ['el'])}/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 3}" height="${H * 3}" viewBox="0 0 ${W} ${H}"><defs>${defs}</defs>${body}</svg>`;
}

if (process.argv.includes('--preview')) {
  const dir = join(root, '.work/preview');
  mkdirSync(dir, { recursive: true });
  for (const scheme of ['light', 'dark']) {
    const file = join(dir, `backdrop-${scheme}.png`);
    writeFileSync(file, new Resvg(svg(art[scheme])).render().asPng());
    console.log(`wrote ${file.replace(`${root}/`, '')}`);
  }
}
