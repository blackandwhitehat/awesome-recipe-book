// Nana's needlepoint recipe box, charted stitch by stitch from photos of the real one:
// a plastic-canvas stove whose lid is the cooktop. One character is one stitch.
//   c cream   b brown   y yellow   Y yellow long stitch (oven window)   i inside (back of the work)
// Shared by the 3D model in the browser (stove.js) and the logo generator (scripts/make_logo.mjs).

export const YARN = { c: '#efe5c4', b: '#4b2d1e', y: '#e8bf22', Y: '#e8bf22', i: '#cdbf98' };

// Sizes in stitches. The lid overhangs the base by one stitch all round.
export const SIZE = { BW: 36, BD: 24, BH: 20, LW: 38, LD: 26, LS: 6, HS: 6, SD: 2 };

const grid = (w, h, fill = 'c') => Array.from({ length: h }, () => Array(w).fill(fill));
const rect = (g, x, y, w, h, ch) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (g[j] && i >= 0 && i < g[j].length) g[j][i] = ch; };
const frame = (g, x, y, w, h, ch) => { rect(g, x, y, w, 1, ch); rect(g, x, y + h - 1, w, 1, ch); rect(g, x, y, 1, h, ch); rect(g, x + w - 1, y, 1, h, ch); };
const done = (g) => ({ w: g[0].length, h: g.length, rows: g.map((r) => r.join('')) });

// A burner: rings of brown and yellow, brown on the outside, worked on the square grid.
function burner(g, cx, cy, rings) {
  for (let j = cy - rings; j <= cy + rings; j++) for (let i = cx - rings; i <= cx + rings; i++) {
    const r = Math.round(Math.hypot(i - cx, j - cy) - 0.12);
    if (r <= rings && g[j] && g[j][i] !== undefined) g[j][i] = (rings - r) % 2 === 0 ? 'b' : 'y';
  }
}
// A knob: three stitches square with one stitch of the other colour in the middle.
const knob = (g, x, y, outer, inner) => { rect(g, x, y, 3, 3, outer); g[y + 1][x + 1] = inner; };

export function panels() {
  const { BW, BD, BH, LW, LD, LS, HS, SD } = SIZE;
  const p = {};

  // Cooktop: two smaller burners at the back, two larger at the front.
  let g = grid(LW, LD - SD);
  burner(g, 9, 5, 4); burner(g, 28, 5, 4); burner(g, 9, 17, 5); burner(g, 28, 17, 5);
  p.top = done(g);

  // Backsplash, front: brown along the top edge, two pairs of yellow knobs.
  g = grid(LW, HS); rect(g, 0, 0, LW, 1, 'b');
  for (const x of [3, 7, LW - 10, LW - 6]) knob(g, x, 2, 'y', 'b');
  p.splashFront = done(g);
  p.splashTop = done(grid(LW, SD, 'b'));
  g = grid(SD, HS); rect(g, 0, 0, SD, 1, 'b'); p.splashEnd = done(g);

  // Lid skirt: brown along the bottom edge; the front carries two pairs of brown knobs.
  g = grid(LW, LS); rect(g, 0, LS - 1, LW, 1, 'b');
  for (const x of [9, 13, LW - 16, LW - 12]) knob(g, x, 1, 'b', 'y');
  p.lidFront = done(g);
  g = grid(LD, LS); rect(g, 0, LS - 1, LD, 1, 'b'); p.lidSide = done(g);
  g = grid(LW, LS + HS); rect(g, 0, 0, LW, 1, 'b'); rect(g, 0, LS + HS - 1, LW, 1, 'b'); p.lidBack = done(g);

  // Base, front: two oven doors, each a double brown frame with a handle and a yellow window.
  g = grid(BW, BH); rect(g, 0, BH - 3, BW, 3, 'b');
  for (const x of [2, BW - 17]) {
    frame(g, x, 2, 15, 14, 'b');
    frame(g, x + 2, 4, 11, 10, 'b');
    rect(g, x + 2, 4, 3, 1, 'c'); rect(g, x + 10, 13, 3, 1, 'c');
    rect(g, x + 5, 6, 5, 1, 'b');
    rect(g, x + 4, 8, 7, 4, 'Y');
  }
  p.baseFront = done(g);
  g = grid(BD, BH); rect(g, 0, BH - 3, BD, 3, 'b'); p.baseSide = done(g);
  g = grid(BW, BH); rect(g, 0, BH - 3, BW, 3, 'b'); p.baseBack = done(g);

  p.insideW = done(grid(BW, BH, 'i')); p.insideD = done(grid(BD, BH, 'i')); p.floor = done(grid(BW, BD, 'i'));
  p.lidUnder = done(grid(LW, LD, 'i'));
  return p;
}

// Every outside face as a quad: P is the top-left corner seen from outside, U runs along the
// stitched width, V down the rows. Model space is in stitches, y up, z towards the front.
// `lid` faces belong to the lid and swing with it.
export function faces() {
  const { BW, BD, BH, LW, LD, LS, HS, SD } = SIZE;
  const top = BH + 1;                 // height of the cooktop
  const skirt = top - LS;             // bottom edge of the lid skirt
  const f = [];
  const add = (name, panel, P, U, V, lid = false) => f.push({ name, panel, P, U, V, lid });
  // base (x 0..BW, z 0..BD)
  add('baseFront', 'baseFront', [0, BH, BD], [1, 0, 0], [0, -1, 0]);
  add('baseRight', 'baseSide', [BW, BH, BD], [0, 0, -1], [0, -1, 0]);
  add('baseLeft', 'baseSide', [0, BH, 0], [0, 0, 1], [0, -1, 0]);
  add('baseBack', 'baseBack', [BW, BH, 0], [-1, 0, 0], [0, -1, 0]);
  // lid (x -1..BW+1, z -1..BD+1)
  const x0 = -1, x1 = BW + 1, z0 = -1, z1 = BD + 1;
  add('top', 'top', [x0, top, z0 + SD], [1, 0, 0], [0, 0, 1], true);
  add('lidFront', 'lidFront', [x0, top, z1], [1, 0, 0], [0, -1, 0], true);
  add('lidRight', 'lidSide', [x1, top, z1], [0, 0, -1], [0, -1, 0], true);
  add('lidLeft', 'lidSide', [x0, top, z0], [0, 0, 1], [0, -1, 0], true);
  add('lidBack', 'lidBack', [x1, top + HS, z0], [-1, 0, 0], [0, -1, 0], true);
  add('splashFront', 'splashFront', [x0, top + HS, z0 + SD], [1, 0, 0], [0, -1, 0], true);
  add('splashTop', 'splashTop', [x0, top + HS, z0], [1, 0, 0], [0, 0, 1], true);
  add('splashRight', 'splashEnd', [x1, top + HS, z0 + SD], [0, 0, -1], [0, -1, 0], true);
  add('splashLeft', 'splashEnd', [x0, top + HS, z0], [0, 0, 1], [0, -1, 0], true);
  return { faces: f, top, skirt, lidBox: { x0, x1, z0, z1 } };
}
