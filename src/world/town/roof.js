// The roof of a house in a handful of bytes, as the laser scan shows it (tools/bake/houses/roofs.mjs): straight cuts through the plan, what lies on each part, and the sheds that stand on it.
// A plain level roof takes two or three bytes, a gable eleven. box: extent of the plan in the house's own axes [u0, v0, u1, v1]; cuts and sheds are counted from its corner in steps of 0.1 and 0.2 m, coarser on very large plans.
// Byte 0: cuts along u (3 bits), along v (3 bits), 64: sheds follow, 128: the height of the front over the roof follows. Then the cuts, that height, the number of kinds (0: one level part at the height of the house), the kinds, the cells, the sheds.
// Light wells and low corners (tools/bake/houses/wells.mjs) lie among the sheds, their last byte from 200 on: how far the floor lies below the highest point of the house, in half metres; 255 says 27.5 m or more, and the floor then lies six metres below the roof around it (the base of a tower).
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), CM = 20, NONE = 63, WELL = 200; // heights in 5 cm, slopes in 1/50
const fine = (a, b, s) => s * Math.ceil((b - a) / (s * 255) - 1e-6); // so that 255 steps span the plan
export function writeRoof({ us, vs, cell, kinds, up: sheds, wells = [], par }, h, [u0, v0, u1, v1]) {
  const up = [...sheds, ...wells.map(([u, v, w, d, y]) => [u, v, w, d, (WELL + clamp(Math.round((h - y) * 2), 0, 255 - WELL)) / 5])];
  const cu = fine(u0, u1, 0.1), cv = fine(v0, v1, 0.1), su = fine(u0, u1, 0.2), sv = fine(v0, v1, 0.2), B = [], U = (v, s, a = 0) => clamp(Math.round(v / s), a, 255), H = (v, top = 0) => { const q = clamp(Math.round(v * CM), 0, 0x7fff); B.push(q & 255, q >> 8 | top); }, plain = kinds.length === 1 && kinds[0].h !== undefined && Math.abs(kinds[0].h - h) < 0.05;
  B.push(us.length | vs.length << 3 | (up.length ? 64 : 0) | (par !== null ? 128 : 0)); for (const c of us) B.push(U(c - u0, cu)); for (const c of vs) B.push(U(c - v0, cv)); if (par !== null) B.push(clamp(Math.round((par + 1) * 20), 0, 255)); B.push(plain ? 0 : kinds.length);
  if (!plain) { for (const k of kinds) { B.push(k.p ? k.p.length : 0); if (k.p) for (const [a, b, c] of k.p) { const along = Math.abs(a) >= Math.abs(b); H(c, along ? 0 : 128); B.push(clamp(Math.round((along ? a : b) * 50), -127, 127) & 255); } else H(k.h); } if (kinds.length > 1) for (let i = 0; i < cell.length; i += 2) B.push(cell[i] & 15 | ((cell[i + 1] ?? 0) & 15) << 4); }
  if (up.length) { B.push(up.length); for (const [u, v, w, d, t] of up) B.push(U(u - u0, su), U(v - v0, sv), U(w, su, 1), U(d, sv, 1), clamp(Math.round(t * 5), 0, 255)); }
  return B;
}
export function readRoof(B, o, h, [u0, v0, u1, v1]) {
  const cu = fine(u0, u1, 0.1), cv = fine(v0, v1, 0.1), su = fine(u0, u1, 0.2), sv = fine(v0, v1, 0.2), f = B[o++], us = [], vs = [], H = () => { const q = B[o] | (B[o + 1] & 127) << 8, v = B[o + 1] >> 7; o += 2; return [q / CM, v]; }; for (let i = f & 7; i--;) us.push(u0 + B[o++] * cu); for (let i = f >> 3 & 7; i--;) vs.push(v0 + B[o++] * cv);
  const par = f & 128 ? B[o++] / 20 - 1 : null, nk = B[o++], roof = [], cells = (us.length + 1) * (vs.length + 1), cell = [], up = [], wells = []; if (!nk) roof.push({ h }); for (let k = 0; k < nk; k++) { let n = B[o++]; if (!n) { roof.push({ h: H()[0] }); continue; } const p = []; while (n--) { const [c, x] = H(), s = (B[o++] << 24 >> 24) / 50; p.push(x ? [0, s, c] : [s, 0, c]); } roof.push({ p }); }
  if (nk > 1) for (let i = 0; i < cells; i++) cell.push(i & 1 ? B[o++] >> 4 : B[o] & 15); else for (let i = 0; i < cells; i++) cell.push(0); if (nk > 1 && cells & 1) o++;
  const over = (u, v) => { let i = 0, j = 0; while (i < us.length && u > us[i]) i++; while (j < vs.length && v > vs[j]) j++; const m = roof[cell[j * (us.length + 1) + i]] ?? roof[0]; return m.h ?? Math.min(...m.p.map(p => p[2] + p[0] * u + p[1] * v)); };
  if (f & 64) for (let n = B[o++]; n--; o += 5) { const q = [u0 + B[o] * su, v0 + B[o + 1] * sv, B[o + 2] * su, B[o + 3] * sv], t = B[o + 4]; if (t < WELL) up.push([...q, t / 5]); else { const y = h - (t - WELL) / 2; wells.push([...q, t < 255 ? y : Math.min(y, Math.max(0.05, over(q[0], q[1]) - 6))]); } }
  return { us, vs, cell, roof, up, wells, par };
}

// In the files the bytes of all roofs are sorted by what they mean, 18 kinds of them, because like shrinks best beside like. next(k) hands on one byte of kind k; done() ends a roof.
export const SORTS = 18;
function through(n, next, done) {
  for (let i = 0; i < n; i++) { const f = next(0, i); if (f !== NONE) { const nu = f & 7, nv = f >> 3 & 7; for (let k = nu; k--;) next(1); for (let k = nv; k--;) next(2); if (f & 128) next(3); const nk = next(4); for (let k = nk; k--;) { let m = next(5); if (m) while (m--) { next(6); next(7); next(8); } else { next(9); next(10); } } if (nk > 1) for (let k = (nu + 1) * (nv + 1) + 1 >> 1; k--;) next(11); if (f & 64) for (let k = next(12); k--;) for (let z = 13; z < SORTS; z++) next(z); } done(i); }
}
// list: the bytes of each house, or null. -> a column per kind
export function sortRoofs(list) { const out = Array.from({ length: SORTS }, () => []); let B, o; through(list.length, (k, i) => { if (!k) { B = list[i]; o = 0; if (!B) { out[0].push(NONE); return NONE; } } const v = B[o++]; out[k].push(v); return v; }, () => { if (B && o !== B.length) throw new Error('a roof came out longer than it went in'); }); return out.map(a => Uint8Array.from(a)); }
// -> the bytes of all houses one after the other, and where each begins
export function gatherRoofs(cols, n) { const at = new Uint32Array(SORTS), start = new Uint32Array(n + 1), B = new Uint8Array(cols.reduce((a, c) => a + c.length, 0)); let o = 0; through(n, k => { const v = cols[k][at[k]++]; if (k || v !== NONE) B[o++] = v; return v; }, i => { start[i + 1] = o; }); return { start, bytes: B.slice(0, o) }; }
