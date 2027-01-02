// San Francisco National Cemetery in the Presidio: 30,000 graves in their rows (rows.js, copies of one stone, field.js), the wall of stone round it with its iron gates,
// the flagpole, the monument to the unknown dead and a few older private monuments. Laid out from the open map (lay.mjs); what the monuments look like is guessed.
import { Field, celled } from '../../grounds/field.js';
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { flag } from '../../../src/world/assets/landmarks/hoists.js';
import * as plan from './plan.js';
import { graves } from './rows.js';
import { upright, distant, marker, SURFACE } from './stone.js';

const MID = [-3900, 220], WALL = 0x8b8273, CAP = 0x9a9488, GRANITE = 0xa7a39a, IRON = 0x15181a;
export function open(engine, ctx, ground) {
  const { upright: U, flat } = graves(plan), [ux, uz] = plan.UNKNOWN;
  const old = new Set(U.filter(q => Math.hypot(q.x - ux, q.z - uz) < 48 && q.seed < 0.05));
  const a = celled(U.filter(q => !old.has(q)), 16), b = celled(flat, 16);
  const stones = new Field(engine, { name: 'headstones', lods: [{ shape: upright(12, 0.009), to: 19 }, { shape: upright(5, 0), to: 72 }, { shape: distant(), to: 1500 }], copies: a.copies, cells: a.cells, surface: SURFACE, cast: 1, shade: 70, ground });
  const markers = new Field(engine, { name: 'grave-markers', lods: [{ shape: marker(), to: 130 }], copies: b.copies, cells: b.cells, surface: SURFACE, cast: 0, shade: 25, ground });
  let wait = 0, done = false; const at = ground ?? ((x, z) => globalThis.sf.groundAt(x, z));
  engine.sets.push({ main() { if (done) return; const p = engine.camera.position, S = globalThis.sf?.sheets; if (Math.hypot(p.x - MID[0], p.z - MID[1]) > 900) return; if (S?.of && !S.of(...MID) && ++wait < 900) return; done = true; statics(ctx, at, [...old]); }, shadow() {} });
  return { stones, markers };
}

// A block on the ground turned by yaw: w wide, d deep, from y0 to y1.
const block = (G, x, z, yaw, w, d, y0, y1) => { G.at(x, 0, z, yaw).box(-w / 2, y0, -d / 2, w / 2, y1, d / 2, ''); G.at(); };
function wall(G, at) {
  for (const [x0, z0, x1, z1] of plan.wall) {
    const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / 3)), tx = (x1 - x0) / L, tz = (z1 - z0) / L, nx = -tz, nz = tx;
    const P = Array.from({ length: n + 1 }, (_, i) => { const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n; return { x, z, y: at(x, z), u: L * i / n }; });
    const skin = (col, sty, w, lo, hi) => { G.use(col, { sty, rough: 0.9 }); for (let i = 0; i < n; i++) { const p = P[i], q = P[i + 1], c = (e, h, o) => [o.x + nx * e * w / 2, o.y + h, o.z + nz * e * w / 2];
      G.quad(...c(1, lo, p), ...c(1, lo, q), ...c(1, hi, q), ...c(1, hi, p), p.u, lo, q.u, hi); G.quad(...c(-1, lo, q), ...c(-1, lo, p), ...c(-1, hi, p), ...c(-1, hi, q), -q.u, lo, -p.u, hi); G.quad(...c(1, hi, p), ...c(1, hi, q), ...c(-1, hi, q), ...c(-1, hi, p), p.u, 0, q.u, w); } };
    skin(WALL, STY.ashlar, 0.46, -0.3, 0.92); skin(CAP, STY.smooth, 0.58, 0.9, 1.02);
    for (const [i, o] of [[0, -1], [n, 1]]) { const p = P[i]; G.use(CAP, { sty: STY.smooth, rough: 0.85 }); block(G, p.x + tx * o * 0.26, p.z + tz * o * 0.26, Math.atan2(tx, tz), 0.66, 0.62, p.y - 0.3, p.y + 1.18); }
  }
}
function gate(G, B, at, [x, z, dir, w]) {
  const tx = Math.sin(dir), tz = Math.cos(dir), nx = tz, nz = -tx, into = Math.sign((MID[0] - x) * tx + (MID[1] - z) * tz) || 1, half = w / 2 + 0.25, main = z < 120;
  for (const side of [-1, 1]) {
    const px = x + nx * side * (half + 0.4), pz = z + nz * side * (half + 0.4), y = at(px, pz);
    G.use(WALL, { sty: STY.ashlar, rough: 0.9 }); block(G, px, pz, dir, 0.8, 0.8, y - 0.3, y + 2.45); G.use(CAP, { sty: STY.smooth, rough: 0.8 }); block(G, px, pz, dir, 1.0, 1.0, y - 0.1, y + 0.28); block(G, px, pz, dir, 1.04, 1.04, y + 2.45, y + 2.64);
    G.lathe(px, pz, [[0.4, y + 2.64], [0.2, y + 2.78], [0.1, y + 2.84], [0.19, y + 2.96], [0.14, y + 3.06], [0, y + 3.1]], 12, { smooth: true });
    // the leaf of the gate, swung in: bars with spear heads between two rails
    const hx = x + nx * side * half, hz = z + nz * side * half, open_ = 1.35, cx = -nx * side * Math.cos(open_) + tx * into * Math.sin(open_), cz = -nz * side * Math.cos(open_) + tz * into * Math.sin(open_), L = half - 0.04, yg = at(hx, hz), m = Math.round(L / 0.13);
    const q = (u, h) => [hx + cx * u, yg + h, hz + cz * u], high = u => 1.75 + (main ? 0.4 * (u / L) ** 2 : 0);
    B.use(IRON, { sty: STY.smooth, rough: 0.5 }); for (const h of [0.16, 0.42, 1.5]) B.beam(...q(0, h), ...q(L, h), 0.035, 0.05);
    for (let i = 0; i <= m; i++) { const u = L * i / m, t = high(u), end = i === 0 || i === m; B.tube(...q(u, 0.07), ...q(u, t), end ? 0.03 : 0.011, end ? 0.03 : 0.011, 5); if (!end) B.tube(...q(u, t), ...q(u, t + 0.11), 0.026, 0, 4); }
    for (let i = 0; i < m; i++) B.tube(...q(L * i / m, 1.5), ...q(L * (i + 1) / m, high(L * (i + 1) / m) - 0.12), 0.007, 0.007, 4);
  }
}
function flagpole(G, F, at) {
  const [x, z] = plan.FLAG, y = at(x, z);
  G.use(CAP, { sty: STY.smooth, rough: 0.85 }); G.lathe(x, z, [[2.3, y - 0.4], [2.3, y + 0.16], [1.5, y + 0.16], [1.5, y + 0.34], [0.42, y + 0.36], [0.36, y + 0.7], [0, y + 0.72]], 28);
  G.use(0xe7e6e0, { sty: STY.smooth, rough: 0.35 }); G.lathe(x, z, [[0.17, y + 0.3], [0.14, y + 8], [0.1, y + 16], [0.065, y + 22.4]], 14, { smooth: true });
  G.use(0xc9a23c, { sty: STY.smooth, rough: 0.25 }); G.lathe(x, z, [[0.05, y + 22.4], [0.14, y + 22.52], [0.15, y + 22.62], [0.11, y + 22.72], [0, y + 22.76]], 14, { smooth: true });
  flag(F, x + 0.1, y + 22.25, z, 4.6, 2.8, 'us', { n: 22, seed: 5 });
}
// A granite die on three steps, a wreath of bronze on its face: what stands on the graves of the unknown is not copied from a photograph.
function memorial(G, at) {
  const [x, z] = plan.UNKNOWN, y = at(x, z), yaw = Math.PI * 0.75;
  G.use(GRANITE, { sty: STY.smooth, rough: 0.6 }); for (const [w, d, h] of [[3.0, 2.6, 0.17], [2.5, 2.1, 0.34], [2.0, 1.6, 0.51]]) block(G, x, z, yaw, w, d, y - 0.3, y + h);
  block(G, x, z, yaw, 1.5, 1.1, y + 0.51, y + 0.92); G.use(0xb4b0a6, { sty: STY.smooth, rough: 0.45 }); block(G, x, z, yaw, 1.24, 0.86, y + 0.92, y + 2.44);
  G.use(GRANITE, { sty: STY.smooth, rough: 0.6 }); block(G, x, z, yaw, 1.48, 1.1, y + 2.44, y + 2.66); block(G, x, z, yaw, 1.1, 0.74, y + 2.66, y + 2.9);
  G.at(x, y, z, yaw); G.use(0x4a3f2a, { sty: STY.smooth, rough: 0.35 }); for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2, b = (i + 1) / 36 * Math.PI * 2, r = 0.34; G.tube(r * Math.cos(a), 1.78 + r * Math.sin(a), 0.45, r * Math.cos(b), 1.78 + r * Math.sin(b), 0.45, 0.05 + 0.014 * (i % 2), 0.05 + 0.014 * ((i + 1) % 2), 6); }
  G.use(0x6d6a63, { sty: STY.smooth, rough: 0.7 }); for (const [w, h] of [[0.8, 1.22], [0.66, 1.13], [0.72, 1.04]]) G.box(-w / 2, h, 0.43, w / 2, h + 0.035, 0.434, ''); G.at();
}
function monuments(G, at, old) {
  old.forEach((q, i) => {
    const y = at(q.x, q.z), k = Math.floor(q.seed * 400) % 4; G.use([0xb3afa5, 0x9d9a93, 0xbdb9ae, 0x8f8a83][(k + i) % 4], { sty: STY.smooth, rough: 0.65 });
    G.at(q.x, y, q.z, q.yaw); G.box(-0.34, -0.25, -0.24, 0.34, 0.16, 0.24, '');
    if (k === 0) { const h = 1.5 + (i % 3) * 0.28; G.loft([[-0.19, -0.19], [-0.19, 0.19], [0.19, 0.19], [0.19, -0.19]], 0.16, [[-0.12, -0.12], [-0.12, 0.12], [0.12, 0.12], [0.12, -0.12]], h); G.pyramid([[-0.12, -0.12], [-0.12, 0.12], [0.12, 0.12], [0.12, -0.12]], h, 0, h + 0.24, 0); }
    else if (k === 1) { G.box(-0.27, 0.16, -0.07, 0.27, 0.92, 0.07, ''); G.gable([[-0.27, -0.07], [-0.27, 0.07], [0.27, 0.07], [0.27, -0.07]], 0.92, 0.2, { over: 0, thick: 0.02 }); }
    else if (k === 2) { G.box(-0.08, 0.16, -0.065, 0.08, 1.24, 0.065, ''); G.box(-0.34, 0.82, -0.065, 0.34, 0.98, 0.065, ''); }
    else { G.box(-0.3, 0.16, -0.18, 0.3, 0.52, 0.18, ''); G.box(-0.25, 0.52, -0.14, 0.25, 0.6, 0.14, ''); }
    G.at();
  });
}
export function statics(ctx, at, old) {
  const W = ctx.geo(), P = ctx.geo(), B = ctx.geo(), M = ctx.geo(), F = ctx.geo();
  wall(W, at); ctx.put('cemetery wall', W, { feature: 0.6 });
  for (const g of plan.gates) gate(P, B, at, g); ctx.put('cemetery gate posts', P, { feature: 0.4 }); ctx.put('cemetery gates', B, { feature: 0.06 });
  flagpole(M, F, at); memorial(M, at); ctx.put('cemetery flagpole and memorial', M); ctx.put('cemetery flag', F);
  const O = ctx.geo(); monuments(O, at, old); ctx.put('cemetery monuments', O, { feature: 0.3 });
}
