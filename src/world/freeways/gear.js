// What stands over and beside the roadways, grown from the short lists of the recipe (tools/bake/freeways/signs.mjs): lamps, high masts, trusses with their walkways and lights, signs on posts, cameras, crash cushions. Pure, for the helper.
// Whatever is long and thin goes into rods (exact share of a pixel at any distance); plates, heads and signs are faces, which fade out where they get smaller than a pixel.
import { Shape, PART, MADE, box, clamp, face, spot, side } from './shape.js';
import { compose } from './signface.js';
import { set, sheet } from '../things/letters.js';

// aTag of a face: what it is made of | how thick it is in decimetres (0: never fades) | a number | another. For signs the two numbers are the face (10 bits) and how it is lit (<< 2: 0 by cars, 1 from lamps below, 2 by itself).
export const STUFF = { sign: 0, zinc: 1, sheet: 2, lens: 3, wood: 4, red: 5, dark: 6, nose: 7, board: 8, guard: 9 };
const ZINC = 0x888d8d, RED = 0x8c3c2e, WOOD = 0x6f6150;
// A box on the plan of a frame: u along, l across.
function brick(S, M, u0, u1, l0, l1, y0, y1, stuff, size, seed = 0, faces = 'fblrtu') {
  const V = (u, l, y) => { const [x, z] = spot(M, u, l); return [x, y, z]; }, F = (P, N, UV) => face(S, P, N, UV, stuff, size, seed, 0);
  if (faces.includes('f')) F([V(u1, l0, y0), V(u1, l1, y0), V(u1, l1, y1), V(u1, l0, y1)], side(M, 1, 0), [[l0, y0 - y0], [l1, 0], [l1, y1 - y0], [l0, y1 - y0]]); if (faces.includes('b')) F([V(u0, l0, y0), V(u0, l1, y0), V(u0, l1, y1), V(u0, l0, y1)], side(M, -1, 0), [[l0, 0], [l1, 0], [l1, y1 - y0], [l0, y1 - y0]]);
  if (faces.includes('l')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l0, y1), V(u0, l0, y1)], side(M, 0, -1), [[u0, 0], [u1, 0], [u1, y1 - y0], [u0, y1 - y0]]); if (faces.includes('r')) F([V(u0, l1, y0), V(u1, l1, y0), V(u1, l1, y1), V(u0, l1, y1)], side(M, 0, 1), [[u0, 0], [u1, 0], [u1, y1 - y0], [u0, y1 - y0]]);
  if (faces.includes('t')) F([V(u0, l0, y1), V(u1, l0, y1), V(u1, l1, y1), V(u0, l1, y1)], [0, 1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]); if (faces.includes('u')) F([V(u0, l0, y0), V(u1, l0, y0), V(u1, l1, y0), V(u0, l1, y0)], [0, -1, 0], [[u0, l0], [u1, l0], [u1, l1], [u0, l1]]);
}
const disc = (S, x, y, z, r, stuff, size) => face(S, Array.from({ length: 12 }, (_, i) => [x + Math.cos(i / 6 * Math.PI) * r, y, z + Math.sin(i / 6 * Math.PI) * r]), [0, 1, 0], Array.from({ length: 12 }, (_, i) => [Math.cos(i / 6 * Math.PI) * r, Math.sin(i / 6 * Math.PI) * r]), stuff, size);
// A tapered pole: rods of falling thickness.
function pole(W, x, z, y0, y1, r0, r1, n = 5) { for (let i = 0; i < n; i++) W.seg(x, y0 + (y1 - y0) * i / n, z, x, y0 + (y1 - y0) * (i + 1) / n, z, r0 + (r1 - r0) * (i + 0.5) / n); }

// ---- lamps. Their arms are a quarter of an ellipse: upright where they leave the pole, level where they carry the light.
function lamp(o, q) {
  const { S, B, W, posts } = o, [x, z, foot, top, deck, red, start, ...a] = q, high = foot > deck - 0.75, rise = red ? 2.4 : clamp(-start / 0.61, 0.5, 2.3), neck = top - rise, y0 = foot + (high ? 0.32 : 0.12), r0 = red ? 0.112 : 0.104, r1 = red ? 0.092 : 0.060, M = { x, z, ux: a[1], uz: a[2] };
  box(B, M, -0.31, 0.31, -0.31, 0.31, foot - (high ? 0.4 : 0.5), y0, { kind: MADE.block, foot: foot - 1 }); B.piece(); brick(S, M, -0.19, 0.19, -0.19, 0.19, y0, y0 + 0.035, red ? STUFF.red : STUFF.zinc, 2, 0, 'fblrt');
  W.use(0x6d7071); for (const [u, l] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) { const [bx, bz] = spot(M, u, l); W.seg(bx, y0, bz, bx, y0 + 0.09, bz, 0.014); }
  W.use(red ? RED : ZINC); pole(W, x, z, y0, neck, r0, r1);
  for (let k = 0; k < a.length; k += 3) {
    const [len, dx, dz] = a.slice(k, k + 3), m = red ? 10 : 7; let u0 = 0, h0 = neck; W.use(red ? RED : ZINC); for (let i = 1; i <= m; i++) { const t = i / m * Math.PI / 2, u = len * (1 - Math.cos(t)), h = neck + rise * Math.sin(t); W.seg(x + dx * u0, h0, z + dz * u0, x + dx * u, h, z + dz * u, r1 * (1 - 0.42 * (i - 0.5) / m)); u0 = u; h0 = h; }
    const H = { x: x + dx * len, z: z + dz * len, ux: dx, uz: dz }, w = red ? 0.17 : 0.145, l = red ? 0.74 : 0.60; brick(S, H, -0.12, l, -w, w, top - 0.075, top + 0.03, red ? STUFF.dark : STUFF.zinc, 1); brick(S, H, 0.04, l - 0.05, -w + 0.03, w - 0.03, top - 0.082, top - 0.076, STUFF.lens, 1, 0, 'u'); brick(S, H, 0.02, 0.09, -0.035, 0.035, top + 0.03, top + 0.10, STUFF.dark, 1, 0, 'fblrt');
    W.use(red ? 0x3a3432 : ZINC); W.seg(H.x - dx * 0.1, top - 0.03, H.z - dz * 0.1, H.x + dx * (l - 0.02), top - 0.03, H.z + dz * (l - 0.02), 0.045); posts.push(H.x + dx * l * 0.5, deck, H.z + dz * l * 0.5, Math.atan2(-dx, -dz), Math.round(top - deck));
  } S.piece();
}
// A mast of thirty metres with a ring of eight lights that can be lowered.
function mast(o, [x, z, ground, top]) {
  const { S, B, W } = o, M = { x, z, ux: 1, uz: 0 }; box(B, M, -0.75, 0.75, -0.75, 0.75, ground - 0.5, ground + 0.35, { kind: MADE.block, foot: ground - 1 }); B.piece(); W.use(ZINC); pole(W, x, z, ground + 0.35, top, 0.31, 0.115, 12); disc(S, x, top + 0.005, z, 0.16, STUFF.zinc, 3); const y = top - 1.2, R = 1.15; W.use(0x7b8080);
  for (let i = 0; i < 24; i++) { const a = i / 12 * Math.PI, b = (i + 1) / 12 * Math.PI; for (const h of [0, 0.26]) W.seg(x + Math.cos(a) * R * 0.8, y + h, z + Math.sin(a) * R * 0.8, x + Math.cos(b) * R * 0.8, y + h, z + Math.sin(b) * R * 0.8, 0.028); }
  for (let i = 0; i < 8; i++) { const a = i / 4 * Math.PI, dx = Math.cos(a), dz = Math.sin(a), H = { x: x + dx * R, z: z + dz * R, ux: dx, uz: dz }; if (!(i & 1)) W.seg(x + dx * 0.12, y + 0.14, z + dz * 0.12, x + dx * R, y + 0.14, z + dz * R, 0.025); brick(S, H, -0.22, 0.36, -0.22, 0.22, y - 0.10, y + 0.16, STUFF.zinc, 3); brick(S, H, -0.17, 0.31, -0.17, 0.17, y - 0.108, y - 0.101, STUFF.lens, 3, 0, 'u'); }
  S.piece(); o.masts.push(x, y, z);
}
// ---- the face of a sign: its left lower corner u0, y0 on the plan of a frame whose second axis looks at the reader. how: see STUFF
function plate(o, M, u0, y0, f, no, out, how, size) {
  const { S } = o, V = (u, l, y) => { const [x, z] = spot(M, u, l); return [x, y, z]; }, N = side(M, 0, 1), R = Math.min(f.w, f.h) < 1.3 && !f.shape ? 0.05 : 0, tag = [STUFF.sign, size, no & 255, no >> 8 | how << 2]; let P;
  if (f.shape) P = [[f.w / 2, 0], [f.w, f.h / 2], [f.w / 2, f.h], [0, f.h / 2]]; else if (R) { P = []; for (const [cx, cy, a0] of [[f.w - R, R, -0.5], [f.w - R, f.h - R, 0], [R, f.h - R, 0.5], [R, R, 1]]) for (const k of [0, 1, 2]) { const a = (a0 + k * 0.25) * Math.PI; P.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R]); } } else P = [[0, 0], [f.w, 0], [f.w, f.h], [0, f.h]];
  face(S, P.map(([u, y]) => V(u0 + u, out, y0 + y)), N, P, ...tag); return P;
}
// ---- a sign bridge
function truss(o, q) {
  const { S, B, W, Q, faces } = o, [ax, az, bx, bz, y0, y1, turn, , posts, panels, mx, mz] = q, len = Math.hypot(bx - ax, bz - az), dx = (bx - ax) / len, dz = (bz - az) / len, n = mx === undefined ? [-dz * turn, dx * turn] : [mx, mz], M = { x: (ax + bx) / 2, z: (az + bz) / 2, ux: n[1], uz: -n[0] }, way = M.ux * dx + M.uz * dz > 0 ? 1 : -1, half = len / 2, red = q[7] === 2, bar = (R, u0, l0, h0, u1, l1, h1, r) => { const [xa, za] = spot(M, u0, l0), [xb, zb] = spot(M, u1, l1); R.seg(xa, h0, za, xb, h1, zb, r); };
  const signs = panels.map(([m, w, h, say]) => { const f = faces[say]; return { m, w, h, say, f, y: f.kind === 'm' || red ? (y0 + y1) / 2 - h / 2 : y0 - 0.24 + Math.max(0, (y1 - y0 + 0.48 - h) / 2) }; }), low = Math.min(y0 - 0.24, ...signs.map(s => s.y));
  if (red) { // the parkway's: one thick tube, bent down at both ends
    const y = y0 + (y1 - y0) * 0.6, R = 1.25, r = 0.205, feet = posts.map(([t, g]) => [(t - 0.5) * len * way, g]).sort((a, b) => a[0] - b[0]); W.use(RED); const u0 = feet[0][0], u1 = feet.at(-1)[0]; bar(W, u0, 0, feet[0][1], u0, 0, y - R, r); bar(W, u1, 0, feet.at(-1)[1], u1, 0, y - R, r); for (let i = 0; i < 9; i++) { const a = i / 18 * Math.PI, b = (i + 1) / 18 * Math.PI; for (const [u, d] of [[u0, 1], [u1, -1]]) bar(W, u + d * R * (1 - Math.cos(a)), 0, y - R + R * Math.sin(a), u + d * R * (1 - Math.cos(b)), 0, y - R + R * Math.sin(b), r); } bar(W, u0 + R, 0, y, u1 - R, 0, y, r);
    for (const [u, g] of feet) { const [x, z] = spot(M, u, 0), P = { ...M, x, z }; box(B, P, -0.5, 0.5, -0.5, 0.5, g - 0.6, g + 0.12, { kind: MADE.block, foot: g - 1 }); B.piece(); brick(S, P, -0.33, 0.33, -0.33, 0.33, g + 0.12, g + 0.17, STUFF.red, 0, 0, 'fblrt'); } for (const s of signs) for (const t of [-0.32, 0.32]) { bar(Q, s.m + s.w * t, 0.20, s.y + 0.1, s.m + s.w * t, 0.20, s.y + s.h - 0.1, 0.045); bar(Q, s.m + s.w * t, 0.1, y, s.m + s.w * t, 0.22, y, 0.06); }
  } else {
    Q.use(ZINC); bar(Q, -half, 0, y0, half, 0, y0, 0.088); bar(Q, -half, 0, y1, half, 0, y1, 0.088); const k = Math.max(1, Math.round(len / 2.4)), e = len / k; for (let i = 0; i <= k; i++) { const u = -half + i * e; bar(Q, u, 0, y0, u, 0, y1, i % k ? 0.040 : 0.075); if (i < k) bar(Q, u, 0, i & 1 ? y1 : y0, u + e, 0, i & 1 ? y0 : y1, 0.034); }
    const one = posts.length === 1, r = one ? 0.29 : 0.23; for (const [t, g] of posts) { const u = (t - 0.5) * len * way, [x, z] = spot(M, u, -0.36), P = { ...M, x, z }, high = g > y0 - 7.6 && g > (o.deck ?? -1e9), h = high ? 0.85 : 0.2; box(B, P, -0.55, 0.55, -0.55, 0.55, g - 0.6, g + h, { kind: MADE.block, foot: g - 1 }); B.piece(); W.use(ZINC); W.seg(x, g + h, z, x, y1 + 0.18, z, r); disc(S, x, y1 + 0.185, z, r, STUFF.zinc, 0); brick(S, P, -r - 0.14, r + 0.14, -r - 0.14, r + 0.14, g + h, g + h + 0.05, STUFF.zinc, 0, 0, 'fblrt'); for (const y of [y0, y1]) { bar(Q, u, -0.4, y, u, 0, y, 0.11); brick(S, { ...M, x: spot(M, u, 0)[0], z: spot(M, u, 0)[1] }, -0.24, 0.24, -0.09, 0.10, y - 0.2, y + 0.2, STUFF.zinc, 0); } }
  }
  for (const s of signs) {
    const { f } = s, u0 = s.m - s.w / 2, u1 = s.m + s.w / 2, led = f.kind === 'm'; if (led) { brick(S, M, u0 - 0.16, u1 + 0.16, -0.72, 0.26, s.y - 0.14, s.y + s.h + 0.14, STUFF.board, 0); plate(o, M, u0, s.y, f, s.say, 0.265, 2, 0); continue; }
    plate(o, M, u0, s.y, f, s.say, 0.262, red ? 0 : 1, 0); brick(S, M, u0, u1, 0.215, 0.258, s.y, s.y + s.h, STUFF.sheet, 0, 0, 'fblrtu'.replace('r', '')); if (red) continue; Q.use(ZINC); const m = Math.max(2, Math.round(s.w / 1.6)); for (let i = 0; i < m; i++) { const u = u0 + s.w * (i + 0.5) / m; bar(Q, u, 0.16, s.y + 0.04, u, 0.16, s.y + s.h - 0.04, 0.034); }
  }
  const lit = signs.filter(s => s.f.kind !== 'm'); if (!red && lit.length) { // what the painters stand on, and the lamps that light the signs from below
    const u0 = Math.min(...lit.map(s => s.m - s.w / 2)) - 0.25, u1 = Math.max(...lit.map(s => s.m + s.w / 2)) + 0.25, y = low - 0.10, k = Math.max(1, Math.round((u1 - u0) / 2.2)); Q.use(0x7c8181); for (const l of [0.44, 0.66, 0.88, 1.10]) bar(Q, u0, l, y, u1, l, y, l > 1 || l < 0.5 ? 0.026 : 0.011); for (let i = 0; i <= k; i++) { const u = u0 + 0.05 + (u1 - u0 - 0.1) * i / k; bar(Q, u, 0.05, y - 0.03, u, 1.12, y - 0.03, 0.028); bar(Q, u, 0.05, y0, u, 0.05, y - 0.04, 0.028); }
    for (const s of lit) { const m = Math.max(1, Math.round(s.w / 3)); for (let i = 0; i < m; i++) { const u = s.m - s.w / 2 + s.w * (i + 0.5) / m; bar(Q, u, 1.1, y, u, 1.36, y + 0.02, 0.024); const [x, z] = spot(M, u, 1.42), P = { ...M, x, z }; brick(S, P, -0.31, 0.31, -0.13, 0.12, y - 0.03, y + 0.11, STUFF.zinc, 1); brick(S, P, -0.27, 0.27, -0.10, 0.09, y + 0.111, y + 0.114, STUFF.lens, 1, 0, 't'); bar(Q, u - 0.3, 1.42, y + 0.04, u + 0.3, 1.42, y + 0.04, 0.05); } }
  } S.piece();
}
// ---- signs on posts of their own
function stand(o, [x, z, y, up, nx, nz, say, posts]) {
  const { S, Q, faces } = o, f = faces[say], M = { x, z, ux: nz, uz: -nx }, u0 = -f.w / 2, yb = y + up, size = Math.max(1, Math.round(Math.min(f.w, f.h) * 10)), wood = f.kind === 'f' || f.kind === 'h'; Q.use(wood ? WOOD : ZINC); for (const t of posts === 2 ? [-0.29, 0.29] : [0]) { const [px, pz] = spot(M, f.w * t, -0.05); Q.seg(px, y - 0.25, pz, px, yb + f.h - 0.05, pz, posts === 2 ? 0.05 : wood ? 0.048 : 0.032); }
  const P = plate(o, M, u0, yb, f, say, 0.012, 0, size), V = ([u, h]) => { const [a, c] = spot(M, u0 + u, 0); return [a, yb + h, c]; }; face(S, P.map(V), side(M, 0, -1), P, STUFF.sheet, size); S.piece();
}
function camera(o, [x, z, foot, top, ax, az]) {
  const { S, B, W } = o, M = { x, z, ux: ax, uz: az }; box(B, M, -0.3, 0.3, -0.3, 0.3, foot - 0.5, foot + 0.12, { kind: MADE.block, foot: foot - 1 }); B.piece(); W.use(ZINC); pole(W, x, z, foot + 0.12, top, 0.10, 0.055); W.seg(x, top - 0.25, z, x + ax * 0.55, top - 0.18, z + az * 0.55, 0.026); const H = { x: x + ax * 0.55, z: z + az * 0.55, ux: ax, uz: az }; brick(S, H, -0.13, 0.13, -0.13, 0.13, top - 0.20, top - 0.05, STUFF.board, 2); brick(S, H, -0.09, 0.09, -0.09, 0.09, top - 0.33, top - 0.20, STUFF.dark, 2); W.use(0xb8bab8); W.seg(H.x, top - 0.32, H.z, H.x, top - 0.06, H.z, 0.09); brick(S, M, -0.16, 0.16, 0.14, 0.44, foot + 1.1, foot + 1.9, STUFF.board, 3); S.piece();
}
// ---- crash cushions in front of the tips: bays of folded steel that slide into each other, and a yellow nose
function cushion(o, [x, z, y, ux, uz, wide]) {
  const { S } = o, M = { x, z, ux, uz }, n = 4, e = 0.92; for (let i = 0; i < n; i++) { const w = wide / 2 - 0.05 * (n - 1 - i) / n - 0.03 * (n - 1 - i); brick(S, M, -(i + 1) * e - 0.05, -i * e, -w - (n - 1 - i) * -0.006, w + (n - 1 - i) * -0.006, y + 0.12, y + 0.82, STUFF.guard, 0); } const w = wide / 2 - 0.13; brick(S, M, -n * e - 0.42, -n * e - 0.05, -w, w, y + 0.06, y + 0.84, STUFF.nose, 0); S.piece();
}

// ---- the table the shader reads the signs from: two texels a sign, then two texels for every piece of it; and the letters of all words
function signs(says) {
  const W = 1024, no = new Map(), L = [], T = [], word = (s, track) => { const k = s + '|' + (track ?? ''); let i = no.get(k); if (i === undefined) { const w = set(s, track ? { track } : undefined); no.set(k, i = T.length / 4); T.push(L.length / 4, w.out.length, w.W, w.ink); for (const [c, x] of w.out) L.push(c, x, 0, 0); } return i; }, faces = says.map(o => ({ ...compose(o), kind: o.k ?? 'g' })), A = []; let at = faces.length * 2; const E = [];
  for (const f of faces) { const el = [...f.el.filter(e => e.k), ...f.el.filter(e => !e.k)]; A.push(f.w, f.h, at, el.length, f.bg, f.rim, f.shape ?? 0, f.kind === 'm' ? 1 : 0); for (const e of el) { E.push(e.k, e.x, e.y, e.c, e.col, e.w, e.k ? 0 : word(e.s, e.track), 0); at += 2; } }
  const pad = v => { const o = new Float32Array(W * 4 * Math.max(1, Math.ceil(v.length / 4 / W))); o.set(v); return o; }; return { faces, table: { signs: pad([...A, ...E]), words: pad(T), places: pad(L), sheet: sheet() } };
}
// Everything. W, Q: the round and the square rods of the freeways, filled up here.
export function gear(F, W, Q) {
  const G = F.gear, { faces, table } = signs(G.says ?? []), o = { S: new Shape(PART), B: new Shape(PART), W, Q, faces, posts: [], masts: [] }; for (const q of G.lamps ?? []) lamp(o, q); for (const q of G.masts ?? []) mast(o, q); for (const q of G.trusses ?? []) truss(o, q); for (const q of G.stands ?? []) stand(o, q); for (const q of G.cams ?? []) camera(o, q); for (const q of G.gores ?? []) cushion(o, q);
  return { gear: o.S.done(), foot: o.B.done(), signs: { table: table.signs, words: table.words, places: table.places, sheet: table.sheet.a, W: table.sheet.W, H: table.sheet.H }, lights: { posts: Float32Array.from(o.posts), masts: Float32Array.from(o.masts) } };
}
