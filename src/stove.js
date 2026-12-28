// Nana's needlepoint recipe box as a small 3D model: flat stitched panels, exactly as the
// real one is built, placed with CSS 3D transforms. Drag to turn it, tap to lift the lid.
import { YARN, SIZE, panels, faces } from './stove-pattern.js';

const U = 6;            // CSS px per stitch in model space
const CELL = 14;        // canvas px per stitch (texture resolution)

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}
// Deterministic noise so every visit stitches the same box.
function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Paint one panel: each stitch is a short diagonal strand of yarn over one mesh crossing.
function paint(panel, seed) {
  const cv = document.createElement('canvas');
  cv.width = panel.w * CELL; cv.height = panel.h * CELL;
  const g = cv.getContext('2d'); const rnd = rng(seed);
  for (let j = 0; j < panel.h; j++) for (let i = 0; i < panel.w; i++) {
    g.fillStyle = shade(YARN[panel.rows[j][i]], 0.62); g.fillRect(i * CELL, j * CELL, CELL, CELL);
  }
  g.lineCap = 'round';
  for (let j = 0; j < panel.h; j++) for (let i = 0; i < panel.w; i++) {
    const ch = panel.rows[j][i], x = i * CELL, y = j * CELL, k = 0.93 + rnd() * 0.14;
    const strand = (x0, y0, x1, y1, w) => {
      g.strokeStyle = shade(YARN[ch], 0.7 * k); g.lineWidth = w; g.beginPath(); g.moveTo(x0 + 1, y0 + 1.2); g.lineTo(x1 + 1, y1 + 1.2); g.stroke();
      g.strokeStyle = shade(YARN[ch], k); g.lineWidth = w * 0.86; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = shade(YARN[ch], 1.12 * k); g.lineWidth = w * 0.28; g.beginPath(); g.moveTo(x0 - w * 0.16, y0 - w * 0.16); g.lineTo(x1 - w * 0.16, y1 - w * 0.16); g.stroke();
    };
    if (ch === 'Y') {             // oven window: long upright stitches, two strands to a hole
      const up = panel.rows[j - 1]?.[i] !== 'Y', down = panel.rows[j + 1]?.[i] !== 'Y';
      for (const dx of [0.27, 0.73]) strand(x + CELL * dx, y + (up ? CELL * 0.25 : -2), x + CELL * dx, y + CELL - (down ? CELL * 0.25 : -2), CELL * 0.44);
    } else {
      const o = (rnd() - 0.5) * 1.2;
      strand(x + CELL * 0.2, y + CELL * 0.82 + o, x + CELL * 0.82, y + CELL * 0.2 + o, CELL * 0.62);
    }
  }
  return cv;
}

const css = (v) => [v[0] * U, -v[1] * U, v[2] * U];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function place(el, wSt, hSt, P, Uv, Vv) {
  const p = css(P), u = [Uv[0], -Uv[1], Uv[2]], v = [Vv[0], -Vv[1], Vv[2]], n = cross(u, v);
  el.style.width = `${wSt * U}px`; el.style.height = `${hSt * U}px`;
  el.style.transform = `matrix3d(${u[0]},${u[1]},${u[2]},0,${v[0]},${v[1]},${v[2]},0,${n[0]},${n[1]},${n[2]},0,${p[0]},${p[1]},${p[2]},1)`;
  el._n = n;
}

// The model's layout rules travel with the script, so it never depends on the page's stylesheet.
const CSS = ".sb { position: relative; perspective: 1100px; cursor: grab; touch-action: pan-y; user-select: none; -webkit-user-select: none; outline-offset: 4px; border-radius: 8px; }\n.sb:active { cursor: grabbing; }\n.sb-fit { position: absolute; left: 50%; top: 57%; width: 0; height: 0; transform-style: preserve-3d; }\n.sb-stove, .sb-base, .sb-lid, .sb-cards { position: absolute; left: 0; top: 0; transform-style: preserve-3d; }\n.sb-face, .sb-card, .sb-ground { position: absolute; left: 0; top: 0; transform-origin: 0 0; }\n.sb-face { backface-visibility: hidden; -webkit-backface-visibility: hidden; }\n.sb-ground { background: radial-gradient(closest-side, rgba(0,0,0,.5), rgba(0,0,0,.28) 55%, transparent); pointer-events: none; }\n.sb-card { background-color: #fbf6e6; background-image: linear-gradient(transparent 0 21px, #d98c8c 21px 22px, transparent 22px), repeating-linear-gradient(transparent 0 13px, #9db7d5 13px 14px); border-radius: 2px; box-shadow: inset 0 0 0 1px rgba(0,0,0,.12); }\n.sb-card span { display: block; padding: 4px 8px 0; font-family: 'Special Elite', monospace; font-size: 11px; color: #26211c; white-space: nowrap; }";
function styles() { if (document.getElementById('sb-css')) return; const el = document.createElement('style'); el.id = 'sb-css'; el.textContent = CSS; document.head.appendChild(el); }

export function mount(host) {
  styles();
  const P = panels(), F = faces(), { BW, BD, BH, LW, LD, LS, HS } = SIZE;
  host.classList.add('sb');
  host.innerHTML = '<div class="sb-fit"><div class="sb-stove"><div class="sb-ground"></div><div class="sb-base"></div><div class="sb-cards"></div><div class="sb-lid"></div></div></div>';
  const fit = host.querySelector('.sb-fit'), stove = host.querySelector('.sb-stove');
  const base = host.querySelector('.sb-base'), lid = host.querySelector('.sb-lid'), cardsEl = host.querySelector('.sb-cards');
  // Centre the model on the stove's middle.
  const centre = `translate3d(${-BW * U / 2}px, ${(BH + HS) * U / 2}px, ${-BD * U / 2}px)`;
  const lit = [];
  const textures = {}; let seed = 7;
  const tex = (name) => textures[name] || (textures[name] = paint(P[name], seed += 101));
  const quad = (parent, panelName, Pt, Uv, Vv, isLid) => {
    const src = tex(panelName), cv = document.createElement('canvas');
    cv.width = src.width; cv.height = src.height; cv.getContext('2d').drawImage(src, 0, 0);
    cv.className = 'sb-face'; place(cv, P[panelName].w, P[panelName].h, Pt, Uv, Vv);
    parent.appendChild(cv); lit.push({ el: cv, lid: isLid });
  };
  for (const f of F.faces) {
    quad(f.lid ? lid : base, f.panel, f.P, f.U, f.V, f.lid);
    // The back of the work, seen when the lid is up: same quad, wound the other way.
    const w = P[f.panel].w, inner = f.panel.startsWith('base') ? (P[f.panel].w === BW ? 'insideW' : 'insideD') : null;
    if (inner) quad(base, inner, [f.P[0] + f.U[0] * w, f.P[1], f.P[2] + f.U[2] * w], f.U.map((x) => -x), f.V, false);
  }
  quad(base, 'floor', [0, 0.2, BD], [1, 0, 0], [0, 0, -1], false);
  quad(lid, 'lidUnder', [F.lidBox.x0, F.top - 0.05, F.lidBox.z1], [1, 0, 0], [0, 0, -1], true);

  // Recipe cards standing in the box; they rise when the lid lifts.
  const titles = ['Snickerdoodles', 'Sand Tarts', 'Shoo Fly Pie'];
  titles.forEach((t, i) => {
    const c = document.createElement('div'); c.className = 'sb-card'; c.innerHTML = `<span>${t}</span>`;
    const w = BW - 5, h = BH - 3;
    place(c, w, h, [2.5 + (i - 1) * 0.6, h + 0.6, 6 + i * 5], [1, 0, 0], [0, -1, 0]);
    c._base = c.style.transform; c.style.setProperty('--i', i); cardsEl.appendChild(c);
  });
  host.querySelector('.sb-ground').style.cssText = `width:${(BW + 22) * U}px;height:${(BD + 22) * U}px;transform:translate3d(${-11 * U}px,0,${(BD + 11) * U}px) rotateX(-90deg);transform-origin:0 0;`;
  lid.style.transformOrigin = `0px ${-BH * U}px ${-U}px`;

  let yaw = -32, pitch = 24, open = 0, target = 0, auto = !matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now();
  const L = (() => { const v = [-0.35, -0.72, 0.6], m = Math.hypot(...v); return v.map((x) => x / m); })();
  const rot = (n, ax, ay) => {      // rotateX(ax) then rotateY(ay), both in degrees, CSS conventions
    const a = ax * Math.PI / 180, b = ay * Math.PI / 180;
    const x = n[0] * Math.cos(b) + n[2] * Math.sin(b), z0 = -n[0] * Math.sin(b) + n[2] * Math.cos(b);
    return [x, n[1] * Math.cos(a) - z0 * Math.sin(a), n[1] * Math.sin(a) + z0 * Math.cos(a)];
  };
  function draw() {
    stove.style.transform = `rotateX(${-pitch}deg) rotateY(${yaw}deg) ${centre}`;
    const ang = open * 72;
    lid.style.transform = `rotateX(${ang}deg)`;
    for (const c of cardsEl.children) { const i = +c.style.getPropertyValue('--i'); c.style.transform = `translate3d(0, ${-open * (5 + i * 2.2) * U}px, 0) ${c._base}`; }
    for (const f of lit) {
      let n = f.el._n; if (f.lid) n = rot(n, ang, 0);
      n = rot(rot(n, 0, yaw), -pitch, 0);
      const d = n[0] * L[0] + n[1] * L[1] + n[2] * L[2];
      f.el.style.filter = `brightness(${(0.66 + 0.4 * Math.max(0, d)).toFixed(3)})`;
    }
  }
  function size() { fit.style.transform = `scale(${Math.min(host.clientWidth / 340, host.clientHeight / 300)})`; }
  function tick(now) {
    let moving = false;
    if (auto) { yaw = -32 + Math.sin((now - t0) / 2600) * 16; moving = true; }
    if (Math.abs(target - open) > 0.002) { open += (target - open) * 0.12; moving = true; } else open = target;
    draw(); if (moving) requestAnimationFrame(tick); else running = false;
  }
  let running = false; const kick = () => { if (!running) { running = true; requestAnimationFrame(tick); } };
  const toggle = () => { target = target ? 0 : 1; host.setAttribute('aria-pressed', target ? 'true' : 'false'); host.classList.toggle('is-open', !!target); kick(); };

  let drag = null;
  host.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw, pitch, moved: false }; host.setPointerCapture(e.pointerId); });
  host.addEventListener('pointermove', (e) => {
    if (!drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) { drag.moved = true; auto = false; }
    if (drag.moved) { yaw = drag.yaw + dx * 0.5; pitch = Math.max(4, Math.min(70, drag.pitch + dy * 0.35)); kick(); }
  });
  host.addEventListener('pointerup', () => { if (drag && !drag.moved) toggle(); drag = null; });
  host.addEventListener('pointercancel', () => { drag = null; });
  host.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { auto = false; yaw += e.key === 'ArrowLeft' ? -12 : 12; kick(); }
  });
  addEventListener('resize', size); size(); draw(); kick();
  if (host.dataset.open) { open = target = 1; draw(); }
  if (host.dataset.yaw) { auto = false; yaw = +host.dataset.yaw; pitch = +(host.dataset.pitch || pitch); draw(); }
  return { toggle };
}

for (const el of document.querySelectorAll('[data-stovebox]')) mount(el);
