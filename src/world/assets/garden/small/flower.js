// A mophead for the camera that goes right in: every petal round and with an edge one can see, the small flower in its middle, the stalks behind it. Shape only; the petals are the surfaces of petal.js, so feet and drops touch what is drawn.
// Lengths are those of the head (its radius is 1, about 10 cm). Kinds of surface: 0 petal, 1 the edge of a petal, 2 bud in the middle, 3 stalk, 4 stamen, 5 anther.
// Each corner knows its flower, its petal and the spot where the flower's stalk gives way (pivot), because a single flower nods when a bee sits down on it (blooms.js).
// The rim of a petal is what one sees against the light, so it has four times as many corners as the inside; a seam of triangles joins the two.
import { HALF, FOOT, LONG, PIVOT, flowers, outline, spot, stalk } from './petal.js';
import { TAU, add, cross, dot, norm, rng } from '../math.js';

const { sin, cos, max, min, PI, hypot } = Math, sat = x => max(0, min(1, x)), smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const KIND = { PETAL: 0, EDGE: 1, BUD: 2, STALK: 3, STAMEN: 4, ANTHER: 5 };
class Piece { // growing lists: P place, N normal and daylight, U x and y on the petal (halved), way to the rim (all in lengths of the petal) and v, K kind + 8 x petal (4: none), chance, hue, flower, B pivot and how far the corner goes with its flower
  constructor() { this.P = []; this.N = []; this.U = []; this.K = []; this.B = []; this.I = []; this.n = 0; this.pivot = [0, 0, 0]; this.go = 0; }
  vert(p, n, ao, u, k, go = this.go) { this.P.push(p[0], p[1], p[2]); this.N.push(n[0], n[1], n[2], ao); this.U.push(u[0], u[1], u[2], u[3] ?? 0); this.K.push(k[0], k[1], k[2], k[3]); this.B.push(...this.pivot, go); return this.n++; }
  tri(a, b, c) { this.I.push(a, b, c); }
  quad(a, b, c, d) { this.I.push(a, b, c, a, c, d); }
}
// How open to the sky a spot of the head is: what lies under the outermost petals is dark
const open = p => { const c = p[1] / (hypot(...p) || 1), out = hypot(p[0], p[1] / (c > 0 ? 0.80 : 0.52), p[2]); return smooth(0.62, 1.06, out) * (0.62 + 0.38 * smooth(-0.35, 0.35, c)); };
function tube(g, path, r, seg, kind, id, ao, taper = 1, go = () => g.go) {
  let X = [1, 0, 0], was = -1; path.forEach((p, i) => { const a = path[max(0, i - 1)], b = path[min(path.length - 1, i + 1)], t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let x = add(X, t, -dot(X, t)); if (hypot(...x) < 0.1) x = cross(t, [0.3, 0.9, 0.2]); x = norm(x); X = x; const y = cross(t, x), f = i / (path.length - 1), R = r * (1 + (taper - 1) * f), first = g.n; for (let k = 0; k <= seg; k++) { const w = k / seg * TAU, d = add(x.map(q => q * cos(w)), y, sin(w)); g.vert(add(p, d, R), d, ao(p), [k / seg, f, 0, 0], id(kind), go(f)); } if (was >= 0) for (let k = 0; k < seg; k++) g.quad(was + k, was + k + 1, first + k + 1, first + k); was = first; });
}
function bead(g, p, axis, r, long, rings, seg, kind, id, ao, lobes = 0) {
  const z = norm(axis), x = norm(cross(z, [0.31, 0.2, 0.9])), y = cross(z, x), rows = []; for (let j = 0; j <= rings; j++) { const th = PI * j / rings, row = [], n = j === 0 || j === rings ? 1 : seg; for (let k = 0; k < n; k++) { const w = k / seg * TAU, q = 1 - lobes * (0.5 + 0.5 * cos(w * 4)) * sin(th), s = sin(th) * r * q, d = norm(add(add(x.map(v => v * cos(w) * sin(th)), y, sin(w) * sin(th)), z, cos(th) * r / long)); row.push(g.vert(add(add(add(p, x, cos(w) * s), y, sin(w) * s), z, cos(th) * long), d, ao, [k / seg, j / rings, cos(w * 4), 0], id(kind))); } rows.push(row); }
  for (let j = 0; j < rings; j++) for (let k = 0; k < seg; k++) { const a = rows[j], b = rows[j + 1], k1 = (k + 1) % seg; if (a.length === 1) g.tri(a[0], b[k], b[k1]); else if (b.length === 1) g.tri(a[k], b[0], a[k1]); else g.quad(a[k], b[k], b[k1], a[k1]); }
}
// The rim of a petal of kind c in even steps, from the foot up the left side, over the tip and down the right: [x, y, u, v], and how far along it each one lies (0..1)
const rims = new Map();
function rim(c, n) {
  const k = c * 1000 + n; if (rims.has(k)) return rims.get(k); const L = []; for (const side of [-1, 1]) for (let i = 0; i <= 300; i++) { const t = (side < 0 ? i : 300 - i) / 300, v = 1 - (1 - t) ** 2.2; L.push([side * HALF * outline(v, c), FOOT + LONG * v, side, v]); }
  const D = [0]; for (let i = 1; i < L.length; i++) D.push(D[i - 1] + hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const all = D.at(-1), out = []; for (let i = 0, j = 0; i <= n; i++) { const d = all * i / n; while (j < L.length - 2 && D[j + 1] < d) j++; const t = (d - D[j]) / max(1e-9, D[j + 1] - D[j]), a = L[j], z = L[j + 1]; out.push([a[0] + (z[0] - a[0]) * t, a[1] + (z[1] - a[1]) * t, t < 0.5 ? a[2] : z[2], min(0.9999, max(0, a[3] + (z[3] - a[3]) * t))]); }
  out.near = (x, y) => { let b = 9; for (let i = 0; i < L.length; i += 3) b = min(b, hypot(L[i][0] - x, L[i][1] - y)); return b; }; rims.set(k, out); return out;
}
// c: which of the three heads. fine: 1 for a picture a few centimetres wide, 0 from two hands' breadths away
export function head(c, fine = 1) {
  const g = new Piece(), { flowers: F } = flowers(c), r = rng(c * 31 + 7), nu = fine ? 8 : 4, nv = fine ? 14 : 6, V = Array.from({ length: nv + 1 }, (_, j) => { const t = j / nv; return (0.62 * t + 0.38 * (0.5 - 0.5 * cos(PI * t))) * (fine ? 0.955 : 0.88); }), IN = fine ? 0.86 : 0.76, around = fine ? 64 : 20, thick = 0.0006, deep = new Map();
  for (const f of F) {
    const Z = norm([f.F[6], f.F[7], f.F[8]]), chance = r(), id0 = (kind, p) => [(kind + 8 * (p ? p.k : 4)) / 255, p ? (p.i * 0.7548 + 0.11) % 1 : chance, f.h, f.i / 255]; g.pivot = f.pivot; g.go = 1;
    for (const p of f.petals) {
      const id = kind => id0(kind, p), R = rim(p.c, around), rows = [], light = (q, v) => max(f.low * (0.66 + 0.34 * smooth(0, 0.4, v)), 0.25) * (0.55 + 0.45 * open(q.p)); let D = deep.get(p.c); if (!D) deep.set(p.c, D = V.map(v => Array.from({ length: nu + 1 }, (_, i) => R.near((i / nu * 2 - 1) * IN * HALF * outline(v, p.c), FOOT + LONG * v))));
      for (let j = 0; j <= nv; j++) { const v = V[j], row = [], w = HALF * outline(v, p.c); for (let i = 0; i <= nu; i++) { const u = (i / nu * 2 - 1) * IN, q = spot(p, u, v); row.push(g.vert(q.p, q.n, light(q, v), [u * w / 2, (FOOT + LONG * v) / 2, D[j][i], v], id(KIND.PETAL))); } rows.push(row); }
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) g.quad(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1], rows[j + 1][i]);
      const E = R.map(([x, y, u, v]) => { const q = spot(p, u, v); return { ...q, x, y, v, ao: light(q, v) }; }), outer = E.map(q => g.vert(q.p, q.n, q.ao, [q.x / 2, q.y / 2, 0, q.v], id(KIND.PETAL)));
      const inner = [...rows.map(l => l[0]), ...rows[nv].slice(1, -1), ...rows.map(l => l[nu]).reverse()], at = i => [g.P[inner[i] * 3], g.P[inner[i] * 3 + 1], g.P[inner[i] * 3 + 2]], far = [0]; for (let i = 1; i < inner.length; i++) { const a = at(i - 1), b = at(i); far.push(far[i - 1] + hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])); } const all = far.at(-1);
      for (let i = 0, j = 0; i < around || j < inner.length - 1;) { if (j >= inner.length - 1 || (i < around && (i + 1) / around <= far[j + 1] / all)) { g.tri(outer[i], inner[j], outer[i + 1]); i++; } else { g.tri(outer[i], inner[j], inner[j + 1]); j++; } }
      // the edge: a strip as wide as the petal is thick. Its corners carry the petal's own normal, for that is the way the petal bends when somebody sits on it (blooms.js, live); which way the strip itself faces the shader sees from its shape
      let was = null; E.forEach((q, i) => { const a = E[max(0, i - 1)].p, b = E[min(around, i + 1)].p, t = norm([b[0] - a[0], b[1] - a[1], b[2] - a[2]]); let o = norm(cross(q.n, t)); if (dot(o, [q.p[0] - p.mid[0], q.p[1] - p.mid[1], q.p[2] - p.mid[2]]) < 0) o = o.map(z => -z); const T = thick * (0.6 + 0.4 * sat(q.v * 4)), uv = [q.x / 2, q.y / 2, 0, q.v], k = id(KIND.EDGE), now = [1, -1].map(s => g.vert(add(add(q.p, q.n, s * T), o, T * 0.3), q.n, q.ao, uv, k)); if (was) g.quad(was[0], now[0], now[1], was[1]); was = now; });
    }
    // the small flower in the middle: mostly a bud, on every third it has opened
    const mid = add(f.p, Z, 0.010), ao = 0.8 * f.low * (0.55 + 0.45 * open(f.p)), id = kind => id0(kind), blown = fine && r() < 0.34, R = 0.0105 * (0.85 + 0.4 * r()); bead(g, mid, Z, R, R * (blown ? 0.7 : 0.95), fine ? 7 : 3, fine ? 16 : 6, KIND.BUD, id, ao, blown ? 0.05 : 0.16);
    if (blown) { const X = norm(cross(Z, [0.3, 0.8, 0.5])), Y = cross(Z, X), n = 7 + Math.floor(r() * 4); for (let k = 0; k < n; k++) { const a = (k + 0.5 * r()) / n * TAU, L = 0.036 + 0.018 * r(), d = add(X.map(x => x * cos(a)), Y, sin(a)), lean = 0.35 + 0.5 * r(), path = [0, 0.35, 0.7, 1].map(t => add(add(mid, Z, L * (t * 1.15 - 0.15 * t * t)), d, R * 0.4 + L * lean * t * t)); tube(g, path, 0.00085, 4, KIND.STAMEN, id, () => min(1, ao * 1.15), 0.8); bead(g, add(path[3], Z, 0.0015), add(Z, d, 0.8), 0.0030, 0.0038, 5, 8, KIND.ANTHER, id, min(1, ao * 1.2), 0.18); } }
    // its stalk runs back into the head
    const n = fine ? 6 : 3; tube(g, Array.from({ length: n + 1 }, (_, k) => stalk(f, k / n)), 0.0058, fine ? 7 : 3, KIND.STALK, id, p => 0.85 * f.low * (0.25 + 0.75 * open(p)), 1.25, t => max(0, 1 - t / PIVOT));
  }
  // what is behind the gaps: the dark inside of the head
  g.pivot = [0, 0, 0]; g.go = 0; const rows = []; for (let j = 0; j <= 7; j++) { const th = 2.4 * j / 7, row = [], n = j ? 14 : 1; for (let k = 0; k < n; k++) { const w = k / 14 * TAU, d = [sin(th) * cos(w), cos(th), sin(th) * sin(w)], q = [d[0] * 0.60, d[1] * (d[1] > 0 ? 0.80 : 0.52) * 0.60, d[2] * 0.60]; row.push(g.vert(q, d, 0.10, [k / 14, j / 7, 0, 1], [(KIND.STALK + 32) / 255, 0.5, 0, 1])); } rows.push(row); } for (let j = 0; j < 7; j++) for (let k = 0; k < 14; k++) { const a = rows[j], b = rows[j + 1], k1 = (k + 1) % 14; if (a.length === 1) g.tri(a[0], b[k1], b[k]); else g.quad(a[k], a[k1], b[k1], b[k]); }
  const n = g.n, N = new Int16Array(n * 4), U = new Int16Array(n * 4), K = new Uint8Array(n * 4), B = new Int16Array(n * 4); for (let i = 0; i < n * 4; i++) { B[i] = Math.round(max(-1, min(1, g.B[i])) * 32767); N[i] = Math.round(max(-1, min(1, g.N[i])) * 32767); U[i] = Math.round(max(-1, min(1, g.U[i])) * 32767); K[i] = Math.round(sat(g.K[i]) * 255); } return { n, P: Float32Array.from(g.P), N, U, K, B, I: Uint32Array.from(g.I) };
}
