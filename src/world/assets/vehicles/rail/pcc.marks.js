// Lettering on the outside of the PCC car: the number four times and on the roof, the sign of access, the words at the doors, the roll sign. Places measured on cars 1052, 1053 and 1058.
import * as THREE from 'three';
import { body, roof, sAt, SF, SR } from './pcc.shape.js';
import { add, normal, span, lerp, unit, cross } from './shape.js';
import { LOOK as F } from './look.js';
import { DOOR, onShell } from './pcc.body.js';
import { sign, xf, xb } from './pcc.ends.js';
import { cells } from './figures.js';
const FLIP = new THREE.Matrix4().makeScale(-1, 1, 1);

// A patch of the skin that carries a decal over the paint of its ground. s0 is the edge where the text begins, as one reads it from outside. `cut` takes a part of the decal: [from, to]
function patch(m, S, s0, s1, y0, y1, look, decal, { n = 2, rows = [0, 1], lift = 0.0012, cut = [0, 1], out = null, side = 1 } = {}) {
  m.use({ ...look, decal }); const id = span(0, 1, n).map(t => { const s = lerp(s0, s1, t), u = lerp(cut[0], cut[1], t); return rows.map(j => { const y = lerp(y0, y1, j), N = out ? out(s, y) : normal(S, s, y); return m.vert(add(S(s, y), N, lift), N, u, j); }); }); for (let i = 0; i < n; i++) for (let j = 0; j < rows.length - 1; j++) { const a = id[i][j], d = id[i][j + 1], b = id[i + 1][j], c = id[i + 1][j + 1]; if (side > 0) { m.face(a, b, c); m.face(a, c, d); } else { m.face(a, c, b); m.face(a, d, c); } }
}
// The number of the car or, with part, two of its four figures
function figures(m, S, s0, s1, y0, y1, look, R, { part = [0, 4], ...o } = {}) { const C = cells('1050', R).slice(...part), n = C.length; C.forEach((c, i) => patch(m, S, lerp(s0, s1, i / n), lerp(s0, s1, (i + 1) / n), y0, y1, look, c.decal, { n: 1, ...o })); }
export function marks(m, q, D) {
  sign(m, q, D.roll); const o = { lift: q ? 0.004 : 0.0012 };
  // front: two digits on either side of the chin of the headlamp
  const Sf = (x, y) => body(xf(-x, y), y), Nf = (x, y) => normal(body, xf(-x, y), y); figures(m, Sf, -0.256, -0.058, 0.784, 0.898, F.tint, D.pfig, { ...o, part: [0, 2], out: Nf }); figures(m, Sf, 0.052, 0.256, 0.784, 0.898, F.tint, D.pfig, { ...o, part: [2, 4], out: Nf });
  // back, left half of the panel
  const Sb = (x, y) => body(xb(x, y), y), Nb = (x, y) => normal(body, xb(x, y), y); figures(m, Sb, -0.44, -0.12, 0.925, 1.035, F.tint, D.pfig, { ...o, out: Nb });
  // sides: behind the centre door on the right, in front of the middle on the left
  figures(m, body, 3.5, 3.05, 1.005, 1.155, F.tint, D.pfig, o); m.push(FLIP); figures(m, body, -3.13, -2.68, 1.005, 1.155, F.tint, D.pfig, { ...o, side: -1 }); m.pop();
  // number on the brow of the roof, front and back
  for (const [e, z] of [[-1, SF], [1, SR]]) { const T = (x, h) => { const t0 = e < 0 ? 0.505 : 0.32, t1 = e < 0 ? 0.66 : 0.44, w = Math.abs(x), s = near(z, w, lerp(t0, t1, h), e); const p = onShell(q)(s, lerp(t0, t1, h)); return [x < 0 ? -p[0] : p[0], p[1], p[2]]; }, S = (x, h) => T(x * -e, h), N = (x, h) => { const a = S(x, h - 0.05), b = S(x, h + 0.05), c = S(x - 0.02, h), d = S(x + 0.02, h), n = unit(cross([d[0] - c[0], d[1] - c[1], d[2] - c[2]], [b[0] - a[0], b[1] - a[1], b[2] - a[2]])); return n[1] < 0 ? n.map(v => -v) : n; }; figures(m, (x, h) => S(x * 1, h), 0.215, -0.215, 0, 1, F.roof, D.pfigi, { ...o, n: q ? 1 : 2, rows: e > 0 ? [0, 0.5, 1] : q ? [0, 0.613, 1] : [0, 0.3, 0.613, 0.8, 1], out: N, lift: 0.003, side: 1 }); }
  if (q) return m;
  // sign of access at the corner beside the front door, words on the jambs
  const s0 = DOOR.front[0]; patch(m, body, s0 - 0.022, s0 - 0.155, 1.26, 1.417, F.tint, D.access, { n: 3 }); patch(m, body, sAt(-5.105), sAt(-5.15) , 1.66, 1.98, F.cream, D.entrance, { n: 1 }); patch(m, body, 0.39, 0.345, 1.66, 1.81, F.cream, D.exitdoor, { n: 1 }); return m;
}
// Place on the roof's end at a distance x from the middle for a share t of the way up
const near = (z, x, t, e) => { let a = z, b = z - e * 1.5; for (let i = 0; i < 26; i++) { const c = (a + b) / 2; if (roof(c, t)[0] < x) a = c; else b = c; } return (a + b) / 2; };
