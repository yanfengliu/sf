import { STY } from '../styles.js';
import { IO, MATT } from './plan.js';
import { carry as carried, turn } from './body.js';
export { turn };

// Small pieces the fine parts of the bridge are put together from. G: a Geo (../mesh.js), L: Lines (../members.js). Everything in the frame of a tower: x along the bridge, y up, z across it.
export const ORANGE = [IO, { rough: 0.5, sty: STY.metal, seed: 0 }], paint = (G, seed = 0, rough = MATT, col = IO) => G.use(col, { rough, sty: STY.metal, seed });
export const norm = v => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// A frame at o whose y points along d, for bolts and collars.
export const along = (o, d) => { const Y = norm(d), Z = norm(cross(Math.abs(Y[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], Y)), X = cross(Y, Z); return [X, Y, Z, o]; };
// Head of a bolt or a nut on a surface: six sides, r across its corners, h high; nut: the same without the bevel, for places nobody comes close to.
export function bolt(G, o, d, r, h, n = 6) { turn(G, along(o, d), () => { G.lathe(0, 0, [[r, -0.01], [r, h * 0.8], [r * 0.8, h], [0, h]], n); }); }
export function nut(G, o, d, r, h, n = 6) { turn(G, along(o, d), () => { G.lathe(0, 0, [[r, -0.01], [r, h], [0, h]], n); }); }
// A body turned round an axis: prof: [[how far along, radius], …], open at both ends unless the radius is 0 there.
export function spin(G, o, d, prof, n = 24) { turn(G, along(o, d), () => { G.lathe(0, 0, prof.map(([a, r]) => [r, a]), n); }); }
// A closed box between two corners; a closed body from an outline (body.js: carry).
export const box = (G, a, b) => G.box(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2]), '');
export const carry = (G, P, a, b, long = true) => carried(G, P, Math.min(a, b), Math.max(a, b), long);
// A closed box along a line, w wide, h high (up says where that is).
export const bar = (G, a, b, w, h = w, up = [0, 1, 0]) => G.beam(...a, ...b, w, h, ...up, true);
// A section [[x, y], …] carried from a to b; X, Y: where its two axes point. Angle iron: its corner runs from a to b, one flange w wide along X, the other h along Y. Channel: its back w wide lies on the line and across it along X, its flanges reach h down along -Y.
export function draw(G, S, a, b, X, Y) { const dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], d = b.map((v, i) => v - a[i]), l = Math.hypot(...d), D = d.map(v => v / l), off = (p, q) => { const k = dot(p, q); return p.map((v, i) => v - q[i] * k); }; X = norm(off(X, D)); Y = norm(off(off(Y, D), X)); const Z = cross(X, Y), e = dot(Z, D) > 0; turn(G, [X, Y, Z, a], () => carried(G, S, e ? 0 : -l, e ? l : 0)); }
export const iron = (G, a, b, X, Y, w = 0.08, h = w, th = 0.012) => draw(G, [[0, 0], [w, 0], [w, th], [th, th], [th, h], [0, h]], a, b, X, Y), channel = (G, a, b, X, Y, w = 0.12, h = 0.06, th = 0.012) => { const c = w / 2; draw(G, [[-c, 0], [-c, -h], [th - c, -h], [th - c, -th], [c - th, -th], [c - th, -h], [c, -h], [c, 0]], a, b, X, Y); };
// Head of a rivet, r wide, on a surface that looks along d.
export function rivet(G, o, d, r = 0.018, n = 6) { turn(G, along(o, d), () => { G.lathe(0, 0, [[r, -0.003], [0, r * 0.8]], n); }); }
// Rail on posts along a line of places [x, y, z] of its floor. at: heights of its rails, h: how high the posts stand, gap: greatest distance of two posts; ends: does it begin and end with a post?
export function rail(L, P, { at = [1.05, 0.56], r = 0.021, post = 0.026, gap = 1.1, h = at[0], ends = true } = {}) {
  const put = q => L.seg(q[0], q[1] - 0.02, q[2], q[0], q[1] + h, q[2], post);
  P.forEach((a, i) => { const b = P[i + 1]; if (ends || (i && b)) put(a); if (!b) return; const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / gap - 0.05)); for (const y of at) L.seg(a[0], a[1] + y, a[2], b[0], b[1] + y, b[2], r); for (let j = 1; j < n; j++) put(a.map((v, k) => v + (b[k] - v) * j / n)); });
}
// Ladder: two stiles and rungs from a to b, w wide along the direction of side.
export function ladder(L, a, b, side, { w = 0.42, r = 0.02, rung = 0.012, step = 0.305 } = {}) {
  const s = norm(side).map(v => v * w / 2), n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / step), p = (u, e) => a.map((v, k) => v + (b[k] - v) * u + s[k] * e); for (const e of [1, -1]) L.seg(...p(0, e), ...p(1, e), r); for (let i = 0; i < n; i++) L.seg(...p((i + 0.5) / n, 1), ...p((i + 0.5) / n, -1), rung);
}
