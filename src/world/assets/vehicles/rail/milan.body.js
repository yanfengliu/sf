// Shell of the Milan car: riveted plates, belt strip, window posts and sashes, drip rails, letterboard, the two platforms and the facets of the nose.
import { W, ZA, Y, SIDE, PLAT, FACET, BOW, PANES, DOOR, CORNER, NOSE, HEMS, hemRight, hemPlat, around, rail, straight, q4, board, bezel, bar, steps, cuts, row } from './milan.shape.js';
import { openings } from './milan.doors.js';
import { add, run, rivets, bend, hash, unit, abs, wave, dot, cross, sub } from './shape.js';
const pick = (L, a) => L.some(([u, v]) => a > u && a < v), E = 0.006; // E: bevel at the edge of an opening
// Upright sheet along plan points
export function bent(m, P, H, { d = 0, dent = 0, back = false } = {}) {
  const F = rail(P, 0), id = H.map(h => F.map((f, i) => { const y = typeof h === 'function' ? h(i / (F.length - 1), f.p) : h, n = back ? f.n.map(v => -v) : f.n; return m.vert(add([f.p[0], y, f.p[2]], f.n, d), dent ? unit([n[0] + dent * wave(f.p[0] * 2 + 5, y * 2.6), n[1] + dent * wave(f.p[0] * 2.3 + f.p[2], y * 2.4 + 3), n[2]]) : n, i / (F.length - 1), 0); })), u = sub(F[1].p, F[0].p), s = dot(cross(u, [0, 1, 0]), F[0].n) > 0 !== back;
  for (let j = 0; j < H.length - 1; j++) for (let i = 0; i < F.length - 1; i++) { const a = id[j][i], b = id[j][i + 1], c = id[j + 1][i + 1], e = id[j + 1][i]; if (s) { m.face(a, b, c); m.face(a, c, e); } else { m.face(a, c, b); m.face(a, e, c); } } return m;
}
// Two panes with a rail between them, seen as dark sashes behind the plate; every pane leans a little, so that each mirrors another piece of the street
export function window2(m, w, [a0, a1], [y0, t0, t1, y1], q, F, { seed = 0, drop = 0 } = {}) {
  const T = w.t, g = (u, v, b, c, k) => { const n = unit(add(w.n, T, (hash(seed + k, a0 * 7) - 0.5) * 0.022, [0, 1, 0], (hash(seed + k + 9, a1 * 5) - 0.5) * 0.016)); m.use(F.glass); q4(m, w.P(u, b, -0.04), w.P(v, b, -0.04), w.P(v, c, -0.04), w.P(u, c, -0.04), n); };
  m.use(F.up); if (q) { for (const [u, v] of [[a0, 1], [a1, -1]]) q4(m, w.P(u, y0, 0), w.P(u, y1, 0), w.P(u, y1, -0.04), w.P(u, y0, -0.04), T.map(k => k * v)); q4(m, w.P(a0, y1, 0), w.P(a1, y1, 0), w.P(a1, y1, -0.04), w.P(a0, y1, -0.04), [0, -1, 0]); q4(m, w.P(a0, y0, 0), w.P(a1, y0, 0), w.P(a1, y0, -0.04), w.P(a0, y0, -0.04), [0, 1, 0]); } else bezel(m, w, [a0, a1, y0, y1], [[0, -0.04], [0, -E], [E, 0]]);
  bar(m, w, a0, a1, t0, t1, -0.04, -0.012, { ends: false }); if (!q) { m.use(F.sash); for (const [b, c] of [[y0, t0 - drop], [t1, y1]]) bezel(m, w, [a0, a1, b, c], [[0, -0.047], [-0.013, -0.040], [0, -0.033]]); }
  const e = q ? 0 : 0.013; g(a0 + e, a1 - e, y0 + e, t0 - drop - e, 1); g(a0 + e, a1 - e, t1 + e, y1 - e, 2);
}
// Belt strip: half round below, flat strip, small ledge on top
const BELT = [[0, 0], [0, 0.009], [0.004, 0.013], [0.011, 0.013], [0.015, 0.008], [0.017, 0.006], [0.050, 0.006], [0.052, 0.011], [0.058, 0.011], [0.060, 0]], LIP = [[0.004, 0], [0, 0.024], [0.003, 0.031], [0.010, 0.032], [0.038, 0.004], [0.040, 0]];
export const belt = (m, L, q, F, { rivet = true } = {}) => { m.use(F.belt); if (q) { run(m, L, [[0, 0], [0, 0.008], [0.058, 0.008], [0.058, 0]], { loop: false }); return; } run(m, L, BELT, { loop: false }); m.use(F.line); run(m, L.map(f => ({ ...f, p: [f.p[0], f.p[1] - 0.012, f.p[2]] })), [[0, 0], [0, 0.0015], [0.012, 0.0015], [0.012, 0]], { loop: false }); void rivet; };
const capLip = (m, w, a, sg) => { const P = LIP.slice(0, 5).map(([u, b]) => w.P(a, Y.lip0 + u, b)), n = w.t.map(v => v * sg); for (let i = 1; i < P.length - 1; i++) { const A = P[0], B = P[i], C = P[i + 1]; if (dot(cross(sub(B, A), sub(C, A)), n) > 0) m.tri(A, B, C, n); else m.tri(A, C, B, n); } };
export const lip = (m, w, a0, a1, q, F) => { m.use(F.up); if (q) { run(m, straight(w, [a0, a1], Y.lip0), [[0, 0], [0, 0.03], [0.038, 0]], { loop: false }); return; } run(m, straight(w, [a0, a1], Y.lip0), LIP, { loop: false }); capLip(m, w, Math.min(a0, a1), -1); capLip(m, w, Math.max(a0, a1), 1); };

// One long side with its windows; on the right a door in the middle
function side(m, s, q, F, R) {
  const w = SIDE(s), right = s > 0, G = right ? PANES.right : PANES.left, all = G.flat(), D = DOOR.half, l = q ? 2.4 : 0.55, seams = [-1.757, 1.757], parts = right ? [[-ZA + 0.05, -D], [D, ZA - 0.05]] : [[-ZA + 0.05, ZA - 0.05]], hem = right ? hemRight : () => Y.hem, dent = q ? 0 : 0.018;
  for (const [a, b] of parts) { const A = cuts([a, b, ...seams.filter(z => z > a && z < b), ...(right ? HEMS.flatMap(z => [z, -z]) : [])].filter(z => z >= a && z <= b)), C = cuts(...A.slice(1).map((v, i) => steps(A[i], v, l))); m.use(F.low); board(m, w, C, [z => hem(z) + 0.048, z => Math.max(0.9, hem(z) + 0.1), 1.2, Y.belt0], { dent }); board(m, w, C, [hem, z => hem(z) + 0.048], { d: -0.005 }); if (!q) { m.use(F.gap); for (let i = 1; i < C.length; i++) q4(m, w.P(C[i - 1], hem(C[i - 1]) + 0.048, 0), w.P(C[i], hem(C[i]) + 0.048, 0), w.P(C[i], hem(C[i]) + 0.0465, -0.005), w.P(C[i - 1], hem(C[i - 1]) + 0.0465, -0.005), [0, -1, 0]); } }
  if (right) { m.use(F.low); board(m, w, steps(-D, D, l), [Y.well + 0.048, DOOR.sill - 0.02], { dent }); board(m, w, [-D, D], [Y.well, Y.well + 0.048], { d: -0.005 }); }
  if (!q) { m.use(F.gap); for (const z of seams) bar(m, w, z - 0.0018, z + 0.0018, Y.plate, Y.belt0, -0.001, 0.0007, { ends: false }); }
  // band of windows, drip rails, letterboard
  const top = Y.lip1, cols = cuts([-ZA + 0.05, ZA - 0.05], all.flatMap(([a, b]) => [a - E, b + E]), right ? [-D, D] : []), open = (z, y) => (y > Y.sill - E && y < Y.glass + E && pick(all, z)) || (right && abs(z) < D && y < DOOR.top);
  m.use(F.up); board(m, w, cols, [Y.belt0, Y.sill - E, 2.1, Y.glass + E, top], { hole: open, dent: q ? 0 : 0.006 }); board(m, w, steps(-ZA + 0.05, ZA - 0.05, q ? 2.4 : 0.8), [Y.lip1, Y.rim0 + 0.02], { dent: q ? 0 : 0.012 });
  all.forEach(([a, b], i) => window2(m, w, [a, b], [Y.sill, Y.tr0, Y.tr1, Y.glass], q, F, { seed: i + s * 20 }));
  const g0 = right ? [[BACKS[0], BACKS[1]], [-BACKS[1], -BACKS[0]]] : [[BACKS[0], -BACKS[0]]]; for (const [a, b] of g0) { lip(m, w, a - 0.03, b + 0.03, q, F); belt(m, straight(w, [a - 0.045, right ? (a < 0 ? -D - 0.02 : ZA - 0.115) : b + 0.045].map((v, i) => (right && i === 0 && a > 0 ? D + 0.02 : v)), Y.belt0), q, F); m.use(F.up); if (!q) bar(m, w, a - 0.045, b + 0.045, Y.belt1 + 0.001, Y.sill - E, 0, 0.007); }
  if (!q) { m.use(F.up); for (const z of seams) bar(m, w, z - 0.013, z + 0.013, Y.lip1, Y.rim0, 0, 0.004, { ends: false }); }
  if (R) sideRivets(R, w, s, right, all, D);
}
const BACKS = [-4.655, -1.037];
// Rivets: columns at every window post, a row at half height, one above the lower edge, one on the belt strip, a cluster over each truck
function sideRivets(R, w, s, right, all, D) {
  const put = (k, z, y, d = 0) => R[k].push([w.P(z, y, d), w.n]), on = z => !right || abs(z) > D + 0.02, hem = right ? hemRight : () => Y.hem, V = [-4.7, -3.947, -3.207, -2.457, -0.985, -0.81, 0, 0.81, 0.985, 2.457, 3.207, 3.947, 4.7];
  for (const z of V) if (on(z)) for (const y of row(Y.mid + 0.08, 1.504, 0.081)) put('low', z, y); for (const z of V) if (on(z)) for (const y of row(Math.max(hem(z) + 0.066, Y.low + 0.075), Y.mid - 0.08, 0.077)) if (y < Y.mid - 0.05) put('low', z, y);
  for (const [a, b] of right ? [[-4.7, -1.8], [1.8, 4.7]] : [[-4.7, -1.8], [-1.71, 1.71], [1.8, 4.7]]) for (const z of row(a, b, 0.083)) put('low', z, Y.mid);
  for (const [a, b] of right ? [[-4.18, -1.79], [1.79, 4.18]] : [[-4.75, -1.79], [-1.72, 1.72], [1.79, 4.75]]) for (const z of row(a, b, 0.067)) put('low', z, Y.low); if (right) for (const [z, y] of [[4.31, 0.735], [4.38, 0.735], [4.45, 0.735], [4.5, 0.61], [4.66, 0.735], [4.74, 0.735], [4.74, 0.6]]) { put('big', z, y, -0.005); put('big', -z, y, -0.005); }
  for (const z of V) if (on(z)) put('low', z, hem(z) + 0.03, -0.005);
  for (const [a, b] of right ? [[-4.62, -D - 0.06], [D + 0.06, 4.62]] : [[-4.66, 4.66]]) for (const z of row(a, b, 0.083)) put('belt', z, Y.belt0 + 0.033, 0.006);
  for (const c of [-3.64, 3.64]) for (const [dz, y] of [[-0.227, 1.024], [-0.076, 1.024], [0.075, 1.024], [0.226, 1.024], [-0.151, 0.963], [0, 0.963], [0.151, 0.963], [-0.227, 0.902], [-0.076, 0.902], [0.075, 0.902], [0.226, 0.902]]) put('low', c + dz, y); for (const c of [-3.64, 3.64]) for (const [dz, y] of [[-0.227, 0.834], [-0.137, 0.834], [0.137, 0.834], [0.227, 0.834], [-0.227, 0.751], [-0.137, 0.751], [0.137, 0.751], [0.222, 0.751]]) put('big', c + dz, y, y < Y.plate ? -0.005 : 0);
  for (const z of [-4.735, 4.735]) for (const y of row(1.69, 2.86, 0.062)) put('up', z, y); for (const z of right ? [-0.97, 0.97] : [-0.97, -0.757, 0.757, 0.97]) for (const y of row(1.69, 2.66, 0.082)) put('up', z, y); if (right) for (const z of [-0.90, -0.785, 0.785, 0.90]) for (const y of row(1.72, 2.62, 0.16)) put('up', z, y);
  for (const z of [-3.947, -3.207, -2.457, -0.867, 0, 0.867, 2.457, 3.207, 3.947]) if (on(z)) for (const y of [2.79, 2.862]) put('up', z, y);
}
// Corner between side and platform: a rounded post, below the belt in the paint of the door posts on the right
function corner(m, s, e, q, F, R) {
  const z = e ? 1 : -1, w = PLAT(s, e), a = SIDE(s).P(z * (ZA - 0.115), 0), c = SIDE(s).P(z * ZA, 0), b = w.P(0.076, 0), P = bend([a, c, b], 0.05, q ? 1 : 4), right = s > 0, H = [right ? Y.sole + 0.005 : Y.plate, Y.belt0];
  m.use(right ? F.post : F.low); bent(m, P, H, { d: 0.003 }); m.use(F.up); bent(m, P, [Y.belt0, Y.rim0 + 0.02], { d: 0.003 }); m.use(F.low); bent(m, P, right ? [Y.hem - 0.16, Y.sole + 0.005] : [Y.hem, Y.plate], { d: right ? 0.001 : -0.003 });
  if (R) { if (right) for (const y of [0.815, 0.862]) R.nut.push([w.P(0.055, y, 0.003), w.n]); for (const y of row(1.69, 2.86, 0.0885)) R.up.push([w.P(0.055, y, 0.003), w.n]); if (!right) for (const y of row(0.8, 1.5, 0.08)) R.low.push([w.P(0.055, y, 0.003), w.n]); }
}
// Platform on the left: two windows; on the right: posts, header and threshold of the door (doors: milan.doors.js)
function platform(m, s, e, q, F, R) {
  const w = PLAT(s, e), L = w.L, right = s > 0, dent = q ? 0 : 0.014, l = q ? 2 : 0.45;
  m.use(F.up); board(m, w, steps(0.076, L, l), [Y.lip1, Y.rim0 + 0.02], { dent });
  if (right) {
    m.use(F.up); board(m, w, [0.076, DOOR.a0], [Y.belt0, Y.lip1], { d: 0.003 }); board(m, w, [DOOR.a0, DOOR.a1], [DOOR.top, Y.lip1]); board(m, w, [DOOR.a1, L - 0.022], [Y.belt0, Y.lip1], { d: -0.002 }); m.use(F.post); board(m, w, [0.076, DOOR.a0], [Y.sole + 0.005, Y.belt0], { d: 0.003 }); board(m, w, [DOOR.a1, L - 0.022], [Y.bump1, Y.belt0], { d: -0.002 });
    m.use(F.soot); bar(m, w, L - 0.05, L + 0.004, Y.bump0, 2.76, -0.034, -0.012, { ends: false }); lip(m, w, 0.05, L - 0.005, q, F);
    m.use(F.low); board(m, w, [0.076, L], [Y.hem - 0.16, Y.sole - 0.01], { d: 0.001 }); if (R) { for (const a of [0.12, 0.2]) for (const y of [0.6, 0.735]) R.big.push([w.P(a, y, 0.001), w.n]); }
    if (R) { for (const a of [0.16, 0.86, 1.5]) for (const y of [2.79, 2.862]) R.up.push([w.P(a, y), w.n]); for (const a of row(0.25, 1.45, 0.4)) R.up.push([w.P(a, 2.752), w.n]); }
    return;
  }
  const G = PANES.plat[e], hem = a => hemPlat(a, L), end = L - 0.012, A = cuts(steps(0.076, L - 0.18, l), [L - 0.17, L - 0.15, L - 0.12, L - 0.08, L - 0.045, L - 0.03, end]);
  m.use(F.low); board(m, w, A, [a => Math.max(hem(a) + 0.048, 0.66), 1.2, Y.belt0], { dent }); board(m, w, A, [hem, a => Math.max(hem(a) + 0.048, 0.66)], { d: -0.004 }); if (!q) { m.use(F.gap); q4(m, w.P(0.076, Y.plate, 0), w.P(L - 0.18, Y.plate, 0), w.P(L - 0.18, Y.plate, -0.005), w.P(0.076, Y.plate, -0.005), [0, -1, 0]); }
  m.use(F.up); board(m, w, cuts([0.076, end], G.flatMap(([a, b]) => [a - E, b + E])), [Y.belt0, Y.sill - E, 2.1, Y.glass + E, Y.lip1], { hole: (a, y) => y > Y.sill - E && y < Y.glass + E && pick(G, a) }); G.forEach((g, i) => window2(m, w, g, [Y.sill, Y.tr0, Y.tr1, Y.glass], q, F, { seed: 50 + i + e * 5 }));
  lip(m, w, 0.12, L - 0.03, q, F); belt(m, straight(w, [0.085, end], Y.belt0), q, F); m.use(F.up); if (!q) bar(m, w, 0.13, L - 0.04, Y.belt1 + 0.001, Y.sill - E, 0, 0.007);
  if (R) { const put = (k, a, y, d = 0) => R[k].push([w.P(a, y, d), w.n]); for (const a of row(0.13, L - 0.05, 0.083)) { put('low', a, Y.mid); if (a < L - 0.2) put('low', a, Y.low); put('belt', a, Y.belt0 + 0.033, 0.006); } for (const a of [0.88, L - 0.035]) for (const y of row(0.86, 1.504, 0.08)) put('low', a, y); for (const [a, y] of [[L - 0.13, 0.74], [L - 0.19, 0.74], [0.88, 0.75]]) put('low', a, y, -0.004); for (const a of [0.88]) for (const y of [2.79, 2.862]) put('up', a, y); }
}
// Nose: three windows above, one bent plate below. Front: transom at 2.47 and 2.51; rear: 2.48, the middle pane higher because of its sign
export const NOSEWIN = [{ side: [[0.10, 0.525], [Y.sill, 2.470, 2.522, 2.767]], mid: [0.048, [Y.sill, 2.510, 2.562, 2.767]] }, { side: [[0.105, 0.535], [Y.sill, 2.479, 2.518, 2.712]], mid: [0.044, [Y.sill, 2.488, 2.540, 2.778]] }];
function nose(m, e, q, F, R) {
  const N = NOSEWIN[e], b = BOW(e), top = Y.rim0 + 0.02, x = NOSE[e][0], z = NOSE[e][1], c = CORNER[e], P = bend([[c[0], 0, c[1]], [x, 0, z], [-x, 0, z], [-c[0], 0, c[1]]], 0.2, q ? 2 : 6);
  m.use(F.low); bent(m, P, [0.60, Y.bump1, 1.05, 1.32, Y.belt0], { dent: q ? 0 : 0.01 }); belt(m, rail(P, Y.belt0), q, F, { rivet: false });
  for (const s of [1, -1]) { const w = FACET(s, e), [[a0, a1], H] = N.side; m.use(F.up); board(m, w, cuts([0, w.L], [a0 - E, a1 + E]), [Y.belt0, Y.sill - E, 2.1, H[3] + E, top], { hole: (a, y) => y > Y.sill - E && y < H[3] + E && a > a0 - E && a < a1 + E }); window2(m, w, [a0, a1], H, q, F, { seed: 70 + e * 7 + s }); if (!q) bar(m, w, 0.02, w.L, Y.belt1 + 0.001, Y.sill - E, 0, 0.007, { ends: false }); }
  { const [k, H] = N.mid, a0 = k, a1 = b.L - k; m.use(F.up); board(m, b, [0, a0 - E, a1 + E, b.L], [Y.belt0, Y.sill - E, 2.1, H[3] + E, top], { hole: (a, y) => y > Y.sill - E && y < H[3] + E && a > a0 - E && a < a1 + E }); window2(m, b, [a0, a1], H, q, F, { seed: 90 + e }); if (!q) bar(m, b, 0, b.L, Y.belt1 + 0.001, Y.sill - E, 0, 0.007, { ends: false }); }
  if (!q) { m.use(F.up); const T = rail(bend([[c[0], 0, c[1]], [x, 0, z], [-x, 0, z], [-c[0], 0, c[1]]], 0.02, 1), 2.786 + (e ? 0.006 : 0)); run(m, T, [[0, 0], [0, 0.010], [0.012, 0.006], [0.014, 0]], { loop: false }); }
  if (R) { for (const f of rail(bend([[c[0], 0, c[1]], [x, 0, z], [-x, 0, z], [-c[0], 0, c[1]]], 0.2, 6), 0).filter((_, i, A) => i % 2 === 0 || i === A.length - 1)) R.low.push([add([f.p[0], 0.822, f.p[2]], [0, 0, 0], 1), unit(f.n)]); const w = FACET(1, e), k = FACET(-1, e); if (!e) for (const [f, a, y] of [[w, 0.12, 1.51], [w, 0.33, 1.51], [w, 0.12, 1.2], [w, 0.33, 1.19], [k, 0.3, 1.47], [k, 0.3, 1.2]]) R.low.push([f.P(a, y), f.n]); }
}
// Rim of the roof: a riveted band around the whole car
export const RIM = 0.040; const RIMSEC = [[0.012, -0.02], [0, 0.0], [0, 0.026], [0.007, 0.033], [0.028, 0.033], [0.032, 0.039], [0.058, 0.040], [0.069, 0.036]];
function rim(m, q, F, R) { const P = around(0, [0.3, 0.22, 0.35], { n: q ? 2 : 5 }), L = rail(P, Y.rim0, { loop: true }); m.use(F.rim); run(m, L, q ? [[0, 0], [0, 0.036], [0.069, 0.036]] : RIMSEC, { loop: true }); if (R) { let gap = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length], v = sub(b.p, a.p), l = Math.hypot(...v); for (let t = gap; t < l; t += 0.16) R.rim.push([add(add(a.p, v, t / l), unit(a.n), 0.040, [0, 1, 0], 0.045), unit(a.n)]); gap = (gap - l) % 0.16; if (gap < 0) gap += 0.16; } } }

export function shell(m, q, F) {
  const R = q ? null : { low: [], big: [], up: [], belt: [], rim: [], nut: [], jamb: [] };
  for (const s of [1, -1]) { side(m, s, q, F, R); for (const e of [0, 1]) { corner(m, s, e, q, F, R); platform(m, s, e, q, F, R); } } for (const e of [0, 1]) nose(m, e, q, F, R); openings(m, q, F, R); rim(m, q, F, R);
  if (R) { m.use(F.low); rivets(m, R.low, 0.0085, 0.005, 5); rivets(m, R.big, 0.0125, 0.008, 6); m.use(F.up); rivets(m, R.up, 0.0075, 0.004, 4); m.use(F.belt); rivets(m, R.belt, 0.0065, 0.004, 4); m.use(F.rim); rivets(m, R.rim, 0.006, 0.004, 4); m.use(F.post); rivets(m, R.nut, 0.013, 0.009, 6); for (const c of [F.post, F.up]) { m.use(c); rivets(m, R.jamb.filter(r => r[2] === c), 0.0075, 0.005, 5); } }
  return m;
}
void W;
