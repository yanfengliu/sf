// An old pollard: planted about 1900, cut back to the same fists every winter. Its arms run where the laser saw them (bones.js); what the laser could not see is added here: how the trunk swells, the knuckles along the arms, and this year's rods with their leaves.
// Plain arithmetic, so the script that grows the trees for the file (tools/bake/grown.mjs), and the helper that builds the wood seen from close by (wood.worker.js), get the very same tree.
import { Light, Skel, UP, finish } from '../grow.js';
import { add, cross, dot, len, mix, mul, noise, norm, orth, rng, sat, sub } from '../util.js';
import { ARMS } from './bones.js';

const STEP = 0.065, TAU = Math.PI * 2;
const spline = (a, b, c, d, t) => { const t2 = t * t, t3 = t2 * t; return [0, 1, 2].map(k => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)); };

// The wood: a skeleton with every node's thickness, its fists (the ends) and its knuckles (where an arm was once cut and grew on).
// Each node knows its chain (one unbroken piece of wood from fork to fist) and how knotty it is there (knot, 0 to 1).
export function wood(r, seed, { arms, dbh }) {
  const A = ARMS[arms], n = A.length / 5, S = new Skel(r), R0 = dbh / 2, P = i => [A[i * 5] / 100, A[i * 5 + 1] / 100, A[i * 5 + 2] / 100], up = i => A[i * 5 + 3], thick = i => A[i * 5 + 4] / 1000;
  const kids = Array.from({ length: n }, () => []), first = new Int32Array(n).fill(-1); for (let i = 1; i < n; i++) kids[up(i)].push(i); for (let i = 0; i < n; i++) { let b = -1; for (const k of kids[i]) if (b < 0 || thick(k) > thick(b)) b = k; first[i] = b; }
  let fork = 0; for (let i = 0; i < n && A[i * 5] === 0 && A[i * 5 + 2] === 0; i++) fork = Math.max(fork, A[i * 5 + 1] / 100);
  // No trunk of a hundred years is straight: it leans a little, and comes back under its head.
  const lean = [r.s(0.055), r.s(0.055), r.s(0.02), r.s(0.02)], off = y => { const t = sat(y / fork), s = Math.sin(Math.PI * t), q = Math.sin(2 * Math.PI * t); return [lean[0] * s + lean[2] * q, 0, lean[1] * s + lean[3] * q]; };
  const at = new Int32Array(n), pts = Array.from({ length: n }, (_, i) => { const p = P(i); return p[0] === 0 && p[2] === 0 ? add(p, off(p[1])) : p; }), thin = i => Math.max(thick(i) * R0, 0.046); let chain = 0;
  const put = (i, q, c) => Object.assign(S.n[i], { r: q, fix: true, b: 1, knot: 0, chain: c }); at[0] = S.root(pts[0]); put(at[0], R0 * 1.02, 0);
  for (let i = 1; i < n; i++) {
    const j = up(i), a = pts[j], b = pts[i], main = first[j] === i, g = up(j) >= 0 && main ? pts[up(j)] : sub(mul(a, 2), b), c = first[i] >= 0 ? pts[first[i]] : sub(mul(b, 2), a), m = Math.max(1, Math.round(len(sub(b, a)) / STEP)), low = b[1] <= fork && b[0] * b[0] + b[2] * b[2] < 0.03, head = !low && a[1] <= fork + 0.01 && a[0] * a[0] + a[2] * a[2] < 0.03, turn = dot(norm(sub(a, g)), norm(sub(b, a))), id = main && !head && turn > 0.75 ? S.n[at[j]].chain : ++chain; // where an arm turns sharply, and where it leaves the head, a new chain begins: two pieces that meet at a corner would leave a seam in the skin
    const q0 = Math.min(S.n[at[j]].r, main ? 9 : thin(i) * 1.3), q1 = low ? R0 : Math.min(thin(i), S.n[at[j]].r); let e = at[j];
    for (let k = 1; k <= m; k++) { let p = spline(g, a, b, c, k / m); if (!low) { const w = 0.030 * sat((len(sub(p, pts[0])) - fork - 0.3) / 0.6); p = [p[0] + w * noise(p[0] * 4.1 + seed, p[1] * 4.1, p[2] * 4.1), p[1] + w * 0.8 * noise(p[0] * 4.1, p[1] * 4.1 + seed, p[2] * 4.1 + 7), p[2] + w * noise(p[0] * 4.1, p[1] * 4.1 + 11, p[2] * 4.1 + seed)]; } e = S.add(e, p); put(e, mix(q0, q1, k / m), id); }
    at[i] = e;
  }
  // The trunk stands on a broad foot, is slimmest at knee height and swells under its head, where a hundred years of cuts have healed over.
  for (const q of S.n) if (q.chain === 0 && q.p[1] <= fork + 0.02) { const y = q.p[1], h = fork - y; q.b = 1 + 0.20 * Math.exp(-Math.max(0, y) / 0.16) + 0.30 * Math.exp(-((h / 0.34) ** 2)) + 0.05 * noise(y * 3.1, seed, 1); q.trunk = true; q.knot = Math.exp(-((h / 0.30) ** 2)); }
  const knots = [], ends = []; let last = -1, next = 0;
  const top = Math.max(...S.n.filter(q => q.trunk).map(q => q.L)); // the head runs on into its arms
  S.n.forEach((q, i) => {
    if (q.trunk) return; { const e = Math.exp(-(((q.L - top) / 0.17) ** 2)); q.b = 1 + 0.30 * e; q.knot = Math.exp(-(((q.L - top) / 0.30) ** 2)); } if (!q.k.length) ends.push(i); if (q.chain !== last) { last = q.chain; next = q.L + r.r(0.14, 0.26); }
    if (q.L >= next) { next = q.L + r.r(0.15, 0.48); if (q.k.length) knots.push({ i, amp: r.r(0.10, 0.45) * (q.r > 0.09 ? 0.6 : 1), rough: r() < 0.5 ? 0.85 : 0.25, w: r.r(0.035, 0.075) }); }
  });
  for (const k of knots) { const c = S.n[k.i]; for (let i = Math.max(0, k.i - 3); i < Math.min(S.n.length, k.i + 4); i++) { const q = S.n[i]; if (q.chain !== c.chain) continue; const e = Math.exp(-(((q.L - c.L) / k.w) ** 2)); q.b = Math.max(q.b, 1 + k.amp * e); q.knot = Math.max(q.knot, k.rough * e); } }
  const fists = ends.map(i => { const q = S.n[i]; q.b = 1.42; q.knot = 1; const p = S.n[q.par]; if (p && p.chain === q.chain) { p.b = Math.max(p.b, 1.22); p.knot = Math.max(p.knot, 0.7); } return { i, d: q.d, q: q.r }; });
  return { S, fists, knots, fork, R0 };
}

// This year's rods: a dozen and more from every fist, a few from every knuckle, all after the light; each is two or three shoots long by September.
export function green(r, { S, fists, knots }, { rods = 12, rod = [0.5, 1.4] }) {
  const sh = [], grow = (i, d0, L, q, c, w) => {
    let d = d0; const nd = S.n[i], s = r.r(0.86, 1.12), cnt = Math.max(1, Math.round(L / (0.42 * s))), out = norm([nd.p[0], 0.3, nd.p[2]]), hue = r.s(0.5); let p = add(nd.p, d, q), prev = p;
    for (let j = 0; j < cnt; j++) { const nx = add(p, d, L / cnt), last = j === cnt - 1; sh.push({ p, y: d, z: norm(add(add(UP, out, 0.45), d, -0.2)), s: s * (last ? 0.94 : 1.03), v: last ? [0, 2][r.i(2)] : [1, 3][r.i(2)], from: prev, tr: mix(0.0066, 0.0036, j / Math.max(1, cnt)) * w, node: i, hue: hue + (last ? 0.35 : -0.1), c, rod: true }); prev = p; p = nx; d = norm(add(d, [r.s(0.14), d[1] < 0.35 ? 0.17 : r.s(0.08), r.s(0.14)])); }
  };
  fists.forEach((f, fi) => {
    const nd = S.n[f.i], out = norm([nd.p[0], 0.25, nd.p[2]]), m = Math.round(rods * r.r(0.75, 1.3));
    for (let k = 0; k < m; k++) { const y = 1 - (k + 0.5) / m * 1.22, a = k * 2.4 + fi, q = Math.sqrt(1 - y * y), d = norm(add(add([Math.cos(a) * q, y, Math.sin(a) * q], out, 0.38), [r.s(0.22), 0.20 + r.s(0.2), r.s(0.22)])); grow(f.i, d, mix(rod[0], rod[1], r() ** 1.1) * mix(0.66, 1.08, sat(d[1] * 0.8 + 0.35)), f.q * 1.3, fi, 1); }
  });
  knots.forEach((k, j) => { const nd = S.n[k.i], X = orth(nd.d), Z = cross(nd.d, X), m = r.i(3) + (nd.r < 0.1 ? 1 : 0); for (let e = 0; e < m; e++) { const a = r() * TAU, d = norm(add(add(mul(X, Math.cos(a)), Z, Math.sin(a)), [r.s(0.2), r.r(0.55, 1.1), r.s(0.2)])); grow(k.i, d, r.r(0.3, 0.95), nd.r * nd.b * 0.95, 400 + j, 0.85); } });
  return sh;
}

const OUT = { ls: 0.45, area: 0.105, cull: 0.05, nv: 4, tufts: 420, tuftK: 1.02, cell: 0.26, G: 0.44, tipHue: 0.8 };
// Arms as thick as a leg hardly move, their rods do.
const tree = (seed, o) => { const r = rng(seed), W = wood(r, seed, o), sh = green(r, W, o); W.S.sway(0.7 + W.fork); for (const q of W.S.n) q.w *= 0.30; return { ...W, sh }; };
export function old(seed, o) { const W = tree(seed, o); return finish(W.S, W.sh, { ...OUT, bark: { flare: [0.42, 0.20, 5], lump: 0.07, lumpF: 5, tile: 0.55, collar: 0.20, ring: 0.055, cap: 0.012, taper: 1.6, burl: 9, burlAmp: 0.10, burlH: W.fork } }, seed); }
// The same tree for the helper, with the light between its leaves.
export function bare(seed, o) { const W = tree(seed, o); return { ...W, light: new Light(W.sh, OUT.area, OUT.ls, OUT.cell) }; }
