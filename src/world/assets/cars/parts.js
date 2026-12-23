// Bolt-on parts: wheels, seats, steering wheel, mirrors, lamp innards, plates. Each is built once and copied in with a matrix.
import { decal } from '../../decals.js';
import { Buf, mat, spin, sheet, box, sweep, circle, tube } from './mesh.js';

const store = new Map(), once = (key, make) => { let b = store.get(key); if (!b) { b = new Buf(1024, 4096); make(b); store.set(key, b); } return b; };
export const clearParts = () => store.clear();
export const N = {
  tyre: mat({ color: '#1b1b1c', rough: 0.9 }), tread: mat({ color: '#171717', rough: 0.94 }), disc: mat({ color: '#8b8d8f', rough: 0.38, metal: 0.85 }), hub: mat({ color: '#4d4540', rough: 0.75, metal: 0.3 }), caliper: mat({ color: '#6d6f71', rough: 0.6, metal: 0.5 }), well: mat({ color: '#141414', rough: 0.95, kind: 'INTERIOR' }), nut: mat({ color: '#a7a9ab', rough: 0.3, metal: 0.9 }),
  mirror: mat({ color: '#c4ccd2', rough: 0.03, metal: 1 }), chrome: mat({ color: '#d4d6d8', rough: 0.12, metal: 1 }), black: mat({ color: '#18191a', rough: 0.55 }), bulb: mat({ color: '#e9ecee', rough: 0.18, metal: 0.55 }), eye: mat({ color: '#48545c', rough: 0.1, kind: 'PAINT' }), housing: mat({ color: '#45494c', rough: 0.24, metal: 0.55 }), white: mat({ color: '#e3e6e6', rough: 0.35 }), amber: mat({ color: '#d9690e', rough: 0.3 }), red: mat({ color: '#a50f12', rough: 0.25 }),
};

// ---------------------------------------------------------------- wheels: axle along x, outer face towards +x
const tyreProfile = (w, R, r, lod) => {
  const W = w / 2, h = R - r; if (lod === 2) return [[-W * 0.9, R - 0.012], [W * 0.84, R], [W, R - h * 0.45], [W * 0.88, r]]; if (lod === 1) return [[-W * 0.96, R - h * 0.3], [-W * 0.82, R - 0.004], [0, R], [W * 0.82, R - 0.004], [W * 0.97, R - h * 0.28], [W, R - h * 0.55], [W * 0.88, r + 0.004]];
  const P = [[-W * 0.97, R - h * 0.4], [-W * 0.95, R - h * 0.16], [-W * 0.86, R - 0.006], [-W * 0.72, R - 0.001]]; for (const g of [-0.4, 0.4]) P.push([g * W - 0.0072, R], [g * W - 0.0052, R - 0.0075], [g * W + 0.0052, R - 0.0075], [g * W + 0.0072, R]);
  P.push([W * 0.72, R - 0.001], [W * 0.86, R - 0.006], [W * 0.95, R - h * 0.15], [W * 0.985, R - h * 0.31], [W, R - h * 0.52], [W * 0.985, R - h * 0.74], [W * 0.95, r + 0.014], [W * 0.9, r + 0.002]); return P;
};
// st: { n spokes, pair [angle at hub, at rim], w [hub, waist, rim half widths], x [hub, rim face position], d depth, face, side, cap, nuts }
export function wheel(t, st, lod = 0) {
  return once(['w', t.w, t.R, t.rim, st.id, lod].join(), b => {
    const { w, R, rim: r } = t, W = w / 2, seg = [36, 22, 11][lod], face = mat({ color: st.face ?? '#aeb1b4', rough: 0.4, metal: st.metal ?? 0.35, kind: 'PAINT' }), side = mat({ color: st.side ?? '#3d4042', rough: 0.5, metal: 0.3, kind: 'PAINT' }); b.m = N.tyre; spin(b, tyreProfile(w, R, r, lod), seg);
    const xh = W * (st.x?.[0] ?? 0.6), xr = W * (st.x?.[1] ?? 0.82), X = q => xh + (xr - xh) * Math.pow(Math.max(0, q), 1.4), r0 = st.r0 ?? 0.052, r1 = r - 0.008;
    if (lod === 2) { b.m = mat({ color: st.far ?? '#6c6e71', rough: 0.5, metal: 0.2 }); spin(b, [[W * 0.86, r + 0.004], [W * 0.62, r * 0.2], [W * 0.62, 0]], seg); return; }
    if (lod === 1) { b.m = face; spin(b, [[W * 0.9, r + 0.006], [W * 0.84, r - 0.009]], seg); b.m = side; spin(b, [[W * 0.84, r - 0.009], [W * 0.3, r - 0.02]], 16); b.m = N.well; spin(b, [[W * 0.1, r - 0.012], [W * 0.1, 0]], 12); b.m = N.disc; spin(b, [[W * 0.16, r * 0.67], [W * 0.16, 0.08]], 14); b.m = face; spin(b, [[xh, r0 + 0.004], [xh + 0.003, 0]], 10); } else {
      b.m = face; spin(b, [[W * 0.9, r + 0.003], [W * 0.945, r + 0.0075], [W * 0.95, r + 0.001], [W * 0.89, r - 0.0075], [W * 0.8, r - 0.012]], seg); b.m = side; spin(b, [[W * 0.8, r - 0.012], [W * 0.2, r - 0.022], [-W * 0.5, r - 0.026]], seg);
      b.m = N.disc; const rd = st.rd ?? r * 0.69; spin(b, [[W * 0.1, rd], [W * 0.13, rd - 0.003], [W * 0.13, 0.082], [W * 0.13, 0.082]], 30); b.m = N.hub; spin(b, [[W * 0.13, 0.082], [W * 0.36, 0.076], [W * 0.42, 0.06], [W * 0.42, 0]], 16); b.m = N.well; spin(b, [[-W * 0.12, r - 0.02], [-W * 0.12, 0]], 20);
      b.m = N.caliper; { const pth = []; for (let i = 0; i <= 5; i++) { const a = (st.cal ?? 0.1) + (i / 5 - 0.5) * 0.95; pth.push([W * 0.12, Math.sin(a) * rd * 0.86, Math.cos(a) * rd * 0.86]); } sweep(b, [[-0.026, -0.03], [0.022, -0.03], [0.03, -0.012], [0.03, 0.016], [0.018, 0.034], [-0.026, 0.034]], pth, pth.map(p => { const l = Math.hypot(p[1], p[2]); return [0, p[1] / l, p[2] / l]; })); }
      b.m = face; spin(b, [[xh - 0.012, r0 + 0.004], [xh, r0], [xh + 0.0015, 0.036]], 24); b.m = st.capDark ? N.black : face; spin(b, [[xh - 0.002, 0.034], [xh + 0.005, 0.031], [xh + 0.008, 0.026], [xh + 0.009, 0]], 16);
      const nn = st.nuts ?? 5; for (let i = 0; i < nn; i++) { const a = (i + 0.5) / nn * Math.PI * 2, q = 0.0555, y = Math.sin(a) * q, z = Math.cos(a) * q; b.m = N.well; spin(b, [[xh + 0.0012, 0.0115], [xh + 0.0012, 0.008], [xh + 0.0012, 0.008]], 8, { y, z }); b.m = N.nut; spin(b, [[xh, 0.0082], [xh + 0.004, 0.0078], [xh + 0.005, 0.0055], [xh + 0.005, 0]], 6, { y, z }); }
    }
    // Spokes: stations along the radius, blended into hub and rim by flaring their width.
    const wh = st.w[0], wm = st.w[1], wr = st.w[2], K = lod ? [0, 0.3, 1] : [0, 0.07, 0.16, 0.32, 0.58, 0.82, 0.94, 1], sp = st.pair ? [-1, 1] : [0], d0 = st.d ?? 0.032, n = st.n;
    for (let i = 0; i < n; i++) for (const s of sp) {
      const mid = i / n * Math.PI * 2 + (st.turn ?? 0), S = K.map(q => { const rr = r0 - 0.006 + (r1 + 0.004 - r0 + 0.006) * q, fl = Math.exp(-q * 9), fo = Math.exp((q - 1) * 14), hw = Math.min(wm + (wr - wm) * q * q + (wh - wm) * fl + wr * 0.55 * fo, rr * Math.PI / (n * sp.length) * (q < 0.05 ? 1.02 : 1)), a = mid + (st.sweep ?? 0) * q + s * (st.pair ? st.pair[0] + (st.pair[1] - st.pair[0]) * q : 0); return { rr, hw, a, x: X(q) - (st.dish ?? 0) * Math.sin(q * Math.PI), d: d0 * (1 - 0.35 * q) }; });
      const put = (k, t, x) => { const c = S[k], ca = Math.cos(c.a), sa = Math.sin(c.a); return [x, sa * c.rr + ca * t, ca * c.rr - sa * t]; }, bv = 0.0035, cr = st.crown ?? 0.0015;
      b.m = face; if (lod) { sheet(b, K.length, 2, (k, j) => put(k, (j ? -1 : 1) * S[k].hw, S[k].x)); continue; } sheet(b, K.length, 5, (k, j) => put(k, [1, 1 - bv / S[k].hw * 1.2, 0, -1 + bv / S[k].hw * 1.2, -1][j] * S[k].hw, S[k].x + [-bv, 0, cr, 0, -bv][j])); b.m = side; sheet(b, K.length, 2, (k, j) => put(k, S[k].hw, S[k].x - (j ? bv : S[k].d))); sheet(b, K.length, 2, (k, j) => put(k, -S[k].hw, S[k].x - (j ? S[k].d : bv)));
    }
    if (st.cover) { b.m = side; spin(b, [[xr - 0.012, r1], [xh - 0.012, r0]], lod ? 14 : 30); }
  });
}

// ---------------------------------------------------------------- cabin
const cloth = c => mat({ color: c, rough: 0.92, kind: 'INTERIOR' });
export function seat(c = '#2a2b2d', w = 0.5, post = true) { // seated reference point at the origin, facing -z
  return once(['seat', c, w, post].join(), b => {
    b.m = cloth(c); const H = w / 2, ring = (hx, hz, cy, cz, k, bol) => { const o = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), k), z = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), k); o.push([x * hx, cy, cz + z * hz - (z < 0 ? bol * x * x * x * x : 0)]); } return o; };
    // Backrest: rings up a line leaning back 24 degrees, bolsters pushed forward at the sides.
    const B = [[0.0, 0.8, 0.5, 0], [0.04, 0.96, 0.85, 0.02], [0.2, 1, 1, 0.045], [0.38, 0.98, 0.9, 0.04], [0.52, 0.86, 0.72, 0.02], [0.59, 0.7, 0.5, 0.005], [0.615, 0.45, 0.2, 0]].map(([t, sx, sz, bo]) => ring(H * sx, 0.07 * sz, t * 0.93 - 0.05, 0.05 + t * 0.4, 0.55, bo)); sheet(b, 12, B.length, (i, j) => B[j][i], { wrapU: true, flip: true });
    const C = [[-0.42, 0.7, 0.3], [-0.405, 0.92, 0.75], [-0.3, 1, 1], [-0.1, 1, 0.95], [0.07, 0.94, 0.8], [0.1, 0.8, 0.4]].map(([z, sx, sy]) => { const o = []; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.5), y = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.6); o.push([x * H * sx, -0.09 - z * 0.12 + y * 0.075 * sy + (y > 0 ? 0.022 * x * x * x * x : 0), z]); } return o; }); sheet(b, 12, C.length, (i, j) => C[j][i], { wrapU: true });
    if (post) head(b, 0, 0.565, 0.3, 0.128);
  });
}
function head(b, x, y, z, hw) { const R = [[0, 0.5, 0.35], [0.012, 0.9, 0.8], [0.06, 1, 1], [0.13, 0.96, 0.9], [0.165, 0.8, 0.6], [0.175, 0.4, 0.2]].map(([t, sx, sz]) => { const o = []; for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; o.push([x + Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), 0.55) * hw * sx, y + t, z + Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), 0.7) * 0.05 * sz - 0.012 * t]); } return o; }); sheet(b, 10, R.length, (i, j) => R[j][i], { wrapU: true, flip: true }); const m = b.m; b.m = N.black; for (const s of [-1, 1]) tube(b, [[x + s * 0.05, y - 0.05, z - 0.02], [x + s * 0.05, y + 0.02, z]], 0.006, 5, [0, 0, 1], { caps: false }); b.m = m; }
export function bench(c = '#2a2b2d', w = 1.28, heads = 3) { return once(['bench', c, w, heads].join(), b => { b.m = cloth(c); box(b, 0, -0.1, -0.16, w, 0.17, 0.52, 0.05, 1); const n = b.nv; box(b, 0, 0.21, 0.16, w, 0.6, 0.15, 0.055, 1); for (let i = n; i < b.nv; i++) b.P[i * 3 + 2] += (b.P[i * 3 + 1] - 0.0) * 0.45; for (const x of heads === 3 ? [-0.4, 0, 0.4] : [-0.36, 0.36]) head(b, x, 0.5, 0.375, 0.12); }); }
export const steering = (c = '#1b1c1d') => once('steer' + c, b => { const R = 0.182, p = []; for (let i = 0; i < 22; i++) { const a = i / 22 * Math.PI * 2; p.push([Math.cos(a) * R, Math.sin(a) * R, 0]); } b.m = cloth(c); tube(b, p, 0.0145, 6, [0, 0, 1], { loop: true }); box(b, 0, -0.012, -0.012, 0.13, 0.11, 0.05, 0.02, 1); for (const s of [-1, 1]) box(b, s * 0.115, -0.005, -0.012, 0.12, 0.034, 0.02, 0.006, 1); box(b, 0, -0.11, -0.012, 0.05, 0.12, 0.018, 0.006, 1); tube(b, [[0, 0, -0.03], [0, 0, -0.26]], 0.04, 8, [0, 1, 0], { caps: false }); });

// ---------------------------------------------------------------- outside parts
// Door mirror for the right-hand side: housing as rings from the glass rim forwards. Origin at the root on the door, x outwards.
export function doorMirror({ w = 0.205, h = 0.14, d = 0.11, shell = 0, foot = 0.045, lod = 0, square = 0.5 } = {}) {
  return once(['mirror', w, h, d, shell, foot, lod, square].join(), b => {
    const n = [18, 8, 6][lod], cx = foot + w / 2, ring = (kx, ky, z, ox = 0, oy = 0) => { const o = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) / n * Math.PI * 2, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), square), y = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), square); o.push([cx + ox + x * w / 2 * kx, h * 0.5 + 0.012 + oy + y * h / 2 * ky * (1 + 0.12 * x), z]); } return o; };
    b.m = shell; const S = lod === 2 ? [ring(1, 1, 0.03), ring(0.96, 0.94, -d * 0.5), ring(0.5, 0.45, -d)] : lod ? [ring(1, 1, 0.03), ring(0.98, 0.96, -d * 0.45), ring(0.55, 0.5, -d)] : [ring(0.965, 0.95, 0.034), ring(0.99, 0.985, 0.032), ring(1, 1, 0.026), ring(1.01, 1.01, -d * 0.1), ring(0.985, 0.97, -d * 0.36, -0.002), ring(0.91, 0.87, -d * 0.62, -0.005), ring(0.74, 0.67, -d * 0.84, -0.009), ring(0.42, 0.36, -d * 0.97, -0.013), ring(1e-4, 1e-4, -d, -0.015)]; sheet(b, n, S.length, (i, j) => S[j][i], { wrapU: true });
    b.m = lod ? N.mirror : N.black; const G = lod ? [ring(1, 1, 0.03), ring(0.02, 0.02, 0.03)] : [ring(0.965, 0.95, 0.034), ring(0.925, 0.89, 0.026)]; sheet(b, n, G.length, (i, j) => G[j][i], { wrapU: true, flip: true }); b.m = N.mirror; if (!lod) { const g = [ring(0.925, 0.89, 0.026), ring(0.5, 0.48, 0.0275), ring(0.02, 0.02, 0.028)]; sheet(b, n, 3, (i, j) => g[j][i], { wrapU: true, flip: true }); }
    b.m = N.black; if (!lod) sweep(b, [[-0.03, -0.008], [0.026, -0.008], [0.034, 0], [0.026, 0.01], [-0.03, 0.012], [-0.04, 0]], [[-0.035, 0.0, -0.012], [0.02, 0.004, -0.014], [foot + 0.04, 0.014, -0.016], [foot + 0.075, 0.03, -0.016]], [0, 1, 0]); else if (lod === 1) sweep(b, [[-0.03, -0.012], [0.03, -0.012], [0.03, 0.016], [-0.03, 0.016]], [[-0.03, 0, -0.012], [foot + 0.06, 0.02, -0.016]], [0, 1, 0]);
  });
}
// Lamp innards face +x; turn them forwards when placing.
export const projector = (r = 0.032) => once('proj' + r, b => { b.m = N.eye; spin(b, [[-0.004, r], [0.007, r * 0.88], [0.015, r * 0.62], [0.0195, r * 0.32], [0.021, 0]], 18); b.m = N.bulb; spin(b, [[-0.004, r * 1.15], [0, r * 1.12], [-0.001, r * 1.05], [-0.005, r]], 18); b.m = N.housing; spin(b, [[-0.04, r * 1.7], [-0.02, r * 1.42], [-0.004, r * 1.15]], 18); });
// Rectangular LED module: two dark lens blocks in a bright frame.
export const module = (w = 0.07, h = 0.03) => once('mod' + w + h, b => { b.m = N.bulb; box(b, -0.004, 0, 0, 0.012, h + 0.008, w + 0.008, 0.003, 1); b.m = N.eye; for (const s of [-1, 1]) box(b, 0.004, 0, s * w / 4, 0.012, h, w / 2 - 0.004, 0.004, 1); });
export const bowl = (r = 0.06, d = 0.05) => once('bowl' + r + d, b => { b.m = N.housing; spin(b, [[-d * 1.1, r * 1.16], [0, r * 1.1], [0.003, r * 1.05]], 20); b.m = N.bulb; spin(b, [[0.003, r * 1.05], [0, r], [-d * 0.4, r * 0.82], [-d * 0.75, r * 0.55], [-d * 0.95, r * 0.28], [-d, 0]], 20); b.m = N.chrome; spin(b, [[-d, 0.011], [-d * 0.5, 0.011], [-d * 0.42, 0.008], [-d * 0.4, 0]], 8); });
export const fin = (shell, lod = 0) => once('fin' + shell + lod, b => { b.m = shell; const S = [[-0.085, 0.012, 0.002], [-0.05, 0.02, 0.014], [0, 0.021, 0.034], [0.045, 0.017, 0.056], [0.072, 0.009, 0.064], [0.085, 0.004, 0.05], [0.09, 0.002, 0.002]].filter((_, i) => !lod || i % 2 === 0), n = lod ? 3 : 7; sheet(b, n, S.length, (i, j) => { const t = i / (n - 1) * Math.PI, [z, w, h] = S[j]; return [Math.cos(t) * w * (1 - 0.45 * Math.sin(t)), Math.sin(t) * h - 0.004, z]; }, { flip: true }); });

// Californian plates, 32 of them on one block of the lettering sheet; the shader gives every car its own (PLATES in src/world/assets.js). Red script above seven dark blue characters.
// The letter group starts with an I, O or Q, which the state never issues there, so no plate here belongs to anybody.
export const lettering = () => { let seed = 7411; const rnd = n => { seed = seed * 48271 % 2147483647; return Math.floor(seed / 2147483647 * n); }, L = 'ABCDEFGHJKLMNPRSTUVWXYZ', [W, H] = [192, 96];
  return decal('car-plates', W * 8, H * 4, c => { for (let n = 0; n < 32; n++) { c.save(); c.translate(n % 8 * W, (n >> 3) * H);
    c.fillStyle = '#d9dcdb'; c.fillRect(0, 0, W, H); c.strokeStyle = '#b4b9b8'; c.lineWidth = 1.5; c.strokeRect(2.5, 2.5, W - 5, H - 5); c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#a02c33'; c.font = 'italic 700 17px Georgia, "Times New Roman", serif'; c.fillText('California', W / 2, 14); c.fillStyle = '#26315e'; c.font = '700 53px "Arial Narrow", "Liberation Sans Narrow", Arial, sans-serif';
    [`${6 + rnd(4)}`, 'IOQ'[rnd(3)], L[rnd(L.length)], L[rnd(L.length)], `${rnd(10)}`, `${rnd(10)}`, `${rnd(10)}`].forEach((q, k) => { c.save(); c.translate(W / 2 + (k - 3) * 23.8, 54.5); c.scale(Math.min(1, 19.5 / c.measureText(q).width), 1.02); c.fillText(q, 0, 1); c.restore(); });
    c.fillStyle = '#c9a53a'; c.fillRect(W - 33, 6, 18, 10); c.fillStyle = '#8d8f8e'; for (const x of [27, 165]) for (const y of [9, 87]) { c.beginPath(); c.arc(x, y, 3, 0, 7); c.fill(); } c.restore(); } });
};
export function plate(b, id, w = 0.305, h = 0.152) { // facing +z, centred on the origin
  const q0 = lettering(), d = { u0: q0.u0, u1: q0.u0 + (q0.u1 - q0.u0) / 8, v0: q0.v1 - (q0.v1 - q0.v0) / 4, v1: q0.v1 };
  b.m = N.black; box(b, 0, 0, -0.004, w + 0.012, h + 0.012, 0.008, 0.002, 1); b.m = N.white; const q = [[-1, -1, d.u0, d.v0], [1, -1, d.u1, d.v0], [1, 1, d.u1, d.v1], [-1, 1, d.u0, d.v1]].map(([x, y, u, v]) => { const i = b.v(x * w / 2, y * h / 2, 0.0022, 0, 0, 1); b.D.push([i, u, v, 1]); return i; }); b.q(q[0], q[1], q[2], q[3]);
}
