// Draws the logo from the same stitch chart as the 3D box (src/stove-pattern.js):
// public/logo.svg (every stitch a block of colour), public/favicon.svg (the same on the
// site's red, squared up for a tab) and public/apple-touch-icon.png.
//   node scripts/make_logo.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import sharp from 'sharp';
import { YARN, panels, faces } from '../src/stove-pattern.js';
import { root } from './lib.mjs';

const YAW = -32, PITCH = 24;
const rad = (d) => d * Math.PI / 180;
function view(p) {                       // model (y up) -> screen (x right, y down, z towards the eye)
  const x = p[0], y = -p[1], z = p[2], b = rad(YAW), a = rad(-PITCH);
  const x1 = x * Math.cos(b) + z * Math.sin(b), z1 = -x * Math.sin(b) + z * Math.cos(b);
  return [x1, y * Math.cos(a) - z1 * Math.sin(a), y * Math.sin(a) + z1 * Math.cos(a)];
}
const sub = (a, b) => a.map((v, i) => v - b[i]);
const hex = (c, f) => { const n = parseInt(c.slice(1), 16); return '#' + [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))).toString(16).padStart(2, '0')).join(''); };
const L = (() => { const v = [-0.35, -0.72, 0.6], m = Math.hypot(...v); return v.map((x) => x / m); })();

function draw({ gap = 0 } = {}) {
  const P = panels(), F = faces().faces;
  const shapes = []; let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
  for (const f of F) {
    const pan = P[f.panel];
    const at = (i, j) => view([f.P[0] + f.U[0] * i + f.V[0] * j, f.P[1] + f.U[1] * i + f.V[1] * j, f.P[2] + f.U[2] * i + f.V[2] * j]);
    const o = at(0, 0), u = sub(at(1, 0), o), v = sub(at(0, 1), o);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    if (n[2] <= 0.01) continue;          // faces away
    const lit = 0.7 + 0.36 * Math.max(0, (n[0] * L[0] + n[1] * L[1] + n[2] * L[2]) / Math.hypot(...n));
    const depth = at(pan.w / 2, pan.h / 2)[2];
    const polys = [];
    for (let j = 0; j < pan.h; j++) for (let i = 0; i < pan.w;) {
      const ch = pan.rows[j][i]; let k = i; while (k < pan.w && pan.rows[j][k] === ch) k++;
      const pts = [at(i + gap, j + gap), at(k - gap, j + gap), at(k - gap, j + 1 - gap), at(i + gap, j + 1 - gap)];
      for (const p of pts) { minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0]); minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
      polys.push({ fill: hex(YARN[ch], lit), pts }); i = k;
    }
    // one backing shape per face so no background shows between rows
    const back = [at(0, 0), at(pan.w, 0), at(pan.w, pan.h), at(0, pan.h)];
    shapes.push({ depth, polys, back, fill: hex(YARN.c, lit * 0.9) });
  }
  shapes.sort((a, b) => a.depth - b.depth);
  return { shapes, box: [minX, minY, maxX - minX, maxY - minY] };
}
const pt = (p, s, ox, oy) => `${((p[0] - ox) * s).toFixed(2)},${((p[1] - oy) * s).toFixed(2)}`;
function body(d, s, ox, oy) {
  let out = '';
  for (const sh of d.shapes) {
    out += `<path fill="${sh.fill}" d="M${sh.back.map((p) => pt(p, s, ox, oy)).join('L')}Z"/>`;
    const byFill = {};
    for (const p of sh.polys) (byFill[p.fill] ||= []).push(`M${p.pts.map((q) => pt(q, s, ox, oy)).join('L')}Z`);
    for (const [fill, ds] of Object.entries(byFill)) out += `<path fill="${fill}" d="${ds.join('')}"/>`;
  }
  return out;
}

const d = draw();
const [bx, by, bw, bh] = d.box;
const S = 10, pad = 6;
const logo = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${(bw * S + pad * 2).toFixed(0)} ${(bh * S + pad * 2).toFixed(0)}" role="img" aria-label="Nana's Box"><title>Nana's Box</title><g transform="translate(${pad} ${pad})" shape-rendering="geometricPrecision" stroke-linejoin="round">${body(d, S, bx, by)}</g></svg>`;
const out = join(root, 'public'); mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'logo.svg'), logo);

// Favicon: the stove centred on the site's red.
const side = 512, m = 52, s = (side - m * 2) / Math.max(bw, bh);
const fx = (side - bw * s) / 2, fy = (side - bh * s) / 2;
const fav = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}"><rect width="${side}" height="${side}" rx="96" fill="#9c1c26"/><g transform="translate(${fx.toFixed(1)} ${fy.toFixed(1)})">${body(d, s, bx, by)}</g></svg>`;
writeFileSync(join(out, 'favicon.svg'), fav);
await sharp(Buffer.from(fav.replace('rx="96"', 'rx="0"'))).resize(180, 180).png().toFile(join(out, 'apple-touch-icon.png'));
await sharp(Buffer.from(logo), { density: 144 }).resize({ width: 1200 }).png().toFile(join(out, 'logo.png'));
console.log(`logo ${(logo.length / 1024).toFixed(0)} KB, favicon ${(fav.length / 1024).toFixed(0)} KB`);
