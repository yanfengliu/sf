// The farthest level, beyond 300 metres: the outline of the same bus in some two hundred triangles. It takes its places from the plan and the masks, so it sits exactly inside the other levels.
import { face, mixd } from './mesh.js';
import { mask, REAR, ofZ, ofX } from './mask.js';
import { L } from './look.js';
import { Y, wallX } from './plan.js';
import { section, capTop } from './roof.js';
import { sectionT, lipT, CAP } from './trolley.js';
import { flatSign } from './front.js';
import { wallEnd } from './joint.js';

export function far(b, P) {
  const v = (p, n) => b.v(p[0], p[1], p[2], n[0], n[1], n[2]), fan = (id) => { for (let i = 1; i < id.length - 1; i++) face(b, id[0], id[i], id[i + 1]); }, fold = (Q, m, up) => { b.use(m); const [p, q, r] = Q, a = q.map((x, i) => x - p[i]), c = r.map((x, i) => x - p[i]); let n = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]]; const l = (Math.hypot(...n) || 1) * (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0 ? -1 : 1); n = n.map(x => x / l); fan(Q.map(x => v(x, n))); };
  // a flat piece of a mask, with one normal, so that its light does not swim over the corner; t0, t1: only a part of its width
  const patch = (S, s0, s1, y0, y1, m, h = 0, t0 = 0, t1 = 1) => { const f = typeof s0 === 'function' ? s0 : () => s0, g = typeof s1 === 'function' ? s1 : () => s1, on = (y, t) => { const p = [...S.at(f(y), y)], q = S.at(g(y), y); return p.map((v, i) => mixd(v, q[i], t)); }, Q = [on(y0, t0), on(y0, t1), on(y1, t1), on(y1, t0)], n = [0, 1, 2].map(i => Q.reduce((a, p) => a + p[i + 3], 0)), l = Math.hypot(...n); fold(Q.map(p => p.slice(0, 3).map((v, i) => v + n[i] / l * h)), m, n); };
  const Z0 = P.front ? -5.34 : P.z0, Z1 = P.rear ? 6.02 : P.z1, ZR = P.rear ? 6.46 : P.z1, slope = y => y > 2.4 ? 0.098 : 0, wall = (sg, z0, z1, y0, y1, m, h = 0) => { b.use(m); fan([[z0, y0], [z1, y0], [z1, y1], [z0, y1]].map(([z, y]) => v([sg * ((y > 2.81 ? 1.2495 : wallX(y)) + h), y, z], [sg, slope(y), 0]))); };
  for (const [sg, side] of [[1, P.right], [-1, P.left]]) {
    wall(sg, Z0, ZR, 0.30, Y.red, L.red); wall(sg, Z0, ZR, Y.red, Y.rail, L.silver); if (P.rear) wall(sg, Z1, ZR, Y.rail, 2.88, L.silver); if (P.joins) wall(sg, Z0, Z1, Y.rail + 0.02, Y.drip, L.red); else { wall(sg, Z0, Z1, Y.rail, Y.top, L.red); wall(sg, Z0, Z1, Y.top, Y.drip, L.silver); }
    const row = P.joins ? side.windows.reduce((o, w) => { const l = o.at(-1); if (l && w[0] - l[1] < 0.10 && !w[3] === !l[3] && l[2] !== 'drive') l[1] = w[1]; else o.push([...w]); return o; }, []) : side.windows; for (const w of row) wall(sg, w[0] + 0.056, w[1] - 0.056, (w[2] === 'drive' ? Y.drive : w[3] ? Y.high : Y.sill) + 0.056, Y.head - 0.056, L.farSide, 0.004);
    for (const d of side.doors) { wall(sg, d.a, d.b, 0.30, Y.red, L.doorFarR, 0.003); wall(sg, d.a, d.b, Y.red, Y.head, d.kind === 'front' ? L.doorFarF : L.doorFar, 0.003); }
    const slim = !!P.joins, disc = (z, r, n, m, h, w0 = 0, w1 = Math.PI * 2, y = 0.476) => { b.use(m); fan(Array.from({ length: n }, (_, i) => { const w = w0 + (w1 - w0) * i / (w1 - w0 > 6 ? n : n - 1); return v([sg * (1.295 + h), y + Math.sin(w) * r, z + Math.cos(w) * r], [sg, 0, 0]); })); };
    for (const [z, m, f] of P.wheelsAt) { disc(z, 0.585, slim ? 5 : 7, L.under, 0.003, -0.30, Math.PI + 0.30); disc(z, 0.487, slim ? 7 : 8, L.tyre, 0.005); disc(z, 0.285, slim ? 5 : 6, L[m], 0.007); const q = z + f * 0.40; if (f) fold([[sg * 0.98, 0, q], [sg * 1.29, 0, q], [sg * 1.29, 0.36, q], [sg * 0.98, 0.36, q]], L.tyre, [0, 0, f]); }
    // shroud along the edge of the roof: grows out of the cap, two facets, bent in at its end
    const end = P.shroud[1] - (P.joins > 0 ? 0 : P.trolley ? 0.14 : 0.33), st = z => { const s = P.trolley ? sectionT(P.rear ? z : Math.min(z, 0.4), 4) : section(z, 4); return [s[0], s[2], s[4]].map(([x, y]) => [sg * x, y, z]); }, F = P.trolley ? P.rear ? [st(P.front ? CAP : P.shroud[0]), st(0.50), st(1.40), st(end)] : [st(CAP), st(end)] : P.front ? [st(-4.45), st(-3.24), st(end)] : [st(Math.max(P.shroud[0], -3.24)), st(end)], out = [sg, 0.6, 0]; for (let i = 0; i < F.length - 1; i++) for (const k of [0, 1]) fold([F[i][k], F[i + 1][k], F[i + 1][k + 1], F[i][k + 1]], L.silver, out);
    if (P.front) { const T = P.trolley, a = T ? [sg * 0.992, 3.000, -4.80] : [sg * 0.80, 2.985, -4.90]; for (const k of [0, 1]) fold([a, F[0][k], F[0][k + 1]], L.silver, out); fold([[sg * wallX(Y.top), Y.top, Z0], [sg * 1.2495, Y.drip, P.cap], ...(T ? [a] : [F[1][0], F[0][0]])], L.silver, out); }
    if (P.rear) { const e = F.at(-1), p = P.trolley ? [sg * 0.98, 2.95, P.shroud[1]] : [sg * 0.93, 2.90, end + 0.30]; for (const k of [0, 1]) fold([e[k], e[k + 1], p], L.silver, [sg * 0.4, 0.5, 1]); }
  }
  { const z0 = P.front ? -4.7 : P.shroud[0], z1 = P.shroud[1] - (P.rear ? 0.2 : 0); if (P.joins) wallEnd(b, P, 3); b.use(L.roofFar); const flat = (x0, x1, a, c, y) => fan([[x0, a], [x1, a], [x1, c], [x0, c]].map(([x, z]) => v([x, y, z], [0, 1, 0]))); flat(-0.93, 0.93, z0, z1, P.trolley ? 2.98 : 3.02); if (P.packs) { b.use(L.roofW); flat(-0.638, 0.872, P.packs[0][0], P.packs.at(-1)[1], 3.417); } }
  if (P.front) {
    const S = mask(), a = y => ofZ(-5.36, y), am = y => -a(y), c = 1.32; for (const g of [1, -1]) { const lo = g > 0 ? [c, a] : [am, -c]; for (const [y0, y1] of P.joins ? [[0.62, 2.80]] : [[0.62, 1.70], [1.70, 2.80]]) patch(S, ...lo, y0, y1, L.silver); const [q, r] = g > 0 ? [0, c] : [-c, 0]; patch(S, q, r, 0.62, 1.30, L.silver); patch(S, q, r, 1.30, 2.80, L.farW); patch(S, ...lo, 0.30, 0.655, L.bumper, 0.04); patch(S, q, r, 0.30, 0.655, L.bumper, 0.045); const [u, w] = [ofX(0.70, 0.9), ofX(1.14, 0.9)]; patch(S, Math.min(g * u, g * w), Math.max(g * u, g * w), 0.85, 1.00, L.beamFar, 0.006); for (const [y0, y1] of P.joins ? [[0.62, 2.80]] : [[0.62, 1.70], [1.70, 2.80]]) { const e = y => S.at(g > 0 ? a(y) : am(y), y).slice(0, 3); fold([[...e(y0)], [g * wallX(y0), y0, Z0], [g * wallX(y1), y1, Z0], [...e(y1)]], y0 > 1 ? L.silver : L.silver, [g, 0, -0.3]); } }
    flatSign(b, S);
    const U = [am(2.80), -c, 0, c, a(2.80)].map(s => { const H = S.at(s, 2.80); return [H[0], H[1], H[2]]; }), T = P.trolley ? [[-0.992, 3.000, -4.80], lipT(-0.431), lipT(0), lipT(0.431), [0.992, 3.000, -4.80]] : [[-1.08, 2.973, -4.45], capTop(-0.80), capTop(0), capTop(0.80), [1.08, 2.973, -4.45]]; for (let i = 0; i < 4; i++) fold([U[i], U[i + 1], T[i + 1], T[i]], L.silver, [0, 0.7, -0.7]);
    for (const [x, y, z] of [[1.40, 2.20, -5.89], [-1.47, 2.05, -5.30]]) fold([[x - 0.09, y - 0.18, z], [x + 0.09, y - 0.18, z], [x + 0.09, y + 0.18, z], [x - 0.09, y + 0.18, z]], L.shell, [0, 0, -1]);
  }
  if (P.rear) {
    const S = REAR.surface(), a = y => REAR.ofZ(ZR, y), am = y => -a(y), c = 1.18; for (const g of [1, -1]) { const co = g > 0 ? [c, a] : [am, -c]; patch(S, ...co, 0.60, 2.95, L.silver); patch(S, ...co, 0.44, 0.768, L.bumper, 0.045); }
    patch(S, -c, c, 0.70, 2.95, L.silver); for (const [x0, x1, y0, y1, m] of [[-0.96, 0.96, 0.70, 0.912, L.trim], [-0.83, 0.83, 1.204, 1.507, L.meshFar], [-0.90, 0.87, 2.65, 2.93, L.black]]) patch(S, x0, x1, y0, y1, m, 0.005); patch(S, -c, c, 0.44, 0.768, L.bumper, 0.055); for (const g of [1, -1]) for (const y of P.lampsAt) patch(S, g * 1.165 - 0.058, g * 1.165 + 0.058, y - 0.058, y + 0.058, L.brakeFar, 0.006);
    const z = P.shroud[1] - 0.2, R = [am(2.95), -c, c, a(2.95)].map(s => { const H = S.at(s, 2.95); return [H[0], H[1], H[2]]; }); fold([[-0.93, 3.02, z], [0.93, 3.02, z], R[2], R[1]], L.silver, [0, 1, 0.2]); for (const g of [1, -1]) fold([[g * 1.2495, Y.drip, z], [g * 0.93, 2.95, z], g > 0 ? R[2] : R[1], g > 0 ? R[3] : R[0]], L.silver, [g * 0.3, 1, 0.2]);
  }
}
