// Every small light of the city after dark: what show windows, lit signs, neon, strings of lanterns and lobbies send out into the street, the lamps beside garage doors and at back doors, the bulbs over the doors on roofs. By rule, from the same numbers that draw them (../../buildings/), so what shines also lights. And the red lamps on whatever is tall.
// Runs in a helper and in Node (tools/nighttest.mjs). The engine's side is ../../../engine/lamps.small.js.
import { GRID } from '../../../engine/lamps.table.js';
import { ALL, BLADE, BOX, DOWN, PANE, PORCH, SHOP, SIGN, WALL, pack } from '../../../engine/lamps.small.table.js';
import { FAR, recordOf, unfold } from '../../town/record.js';
import { corners, dress, openShops, share, trading, LOBBY } from '../../buildings/shops.js';
import { groundOf, levelsOf, roofOf } from '../../buildings/levels.js';
import { towersOf } from '../../buildings/towers.js';
import { shopLampOf } from '../../buildings/lights.js';
import { measure } from '../../buildings/front.js';
import { styleOf } from '../../buildings/style.js';
import { inPoly } from '../../buildings/geo.js';

const WARM = [1.94, 0.80, 0.19], SOFT = [1.77, 0.845, 0.272], COOL = [1.36, 0.94, 0.56], SILK = [4.2, 0.12, 0.03], mixed = n => { n = Math.imul(n ^ n >>> 15, 0x2C1B3C6D); n = Math.imul(n ^ n >>> 12, 0x297A2D39); return ((n ^ n >>> 15) >>> 0) / 4294967296; };
const lin = c => c.map(v => (v / 255) ** 2.2), times = (c, k) => c.map(v => v * k), most = c => Math.max(c[0], c[1], c[2]), through = c => { const m = Math.max(most(c), 0.004); return c.map(v => v * v / m); }, face = d => { const a = lin(d.board), b = lin(d.ink); return through(a.map((v, i) => v * 0.81 + b[i] * 0.19)); }; // as in the shader of the houses: coloured plastic makes light purer
const TUBE = [[255, 70, 50], [255, 140, 60], [90, 200, 255], [255, 90, 170], [120, 255, 150]].map(lin);
// Candelas: of a metre of show window, of a square metre of a lit box (as bright as the shader draws it), of a gooseneck lamp, a neon sign, the word OPEN in red and blue, a lantern of silk, a lamp at a wall.
const PER_METRE = 130, FACE = 150, NECK = 200, NEON = 46, OPEN = [17, 4.2, 18.7], LANTERN = 15, BULB = 52;

// The lights of one house. put(x, y, z, facing, { lobe, when, seed, cd, half, size, drop, bulb }): see pack() in the engine.
export function lightsOf(r, put) {
  if (r.gone || r.o2?.traced) return; const n = r.ring.length, c = Math.cos(r.a), s = Math.sin(r.a), P = i => r.ring[((i % n) + n) % n], out = (u, v) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c], turned = (u, v) => Math.atan2(-u * s + v * c, u * c + v * s), dice = k => mixed(Math.imul(r.seed + 1, 0x9E3779B1) + k * 7919);
  // A point of wall e: s metres along it, d before it.
  const wall = e => { const a = P(e), b = P(e + 1), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], g = groundOf(r, e); return { L, t, n: [t[1], -t[0]], at: (q, d) => out(a[0] + t[0] * q + t[1] * d, a[1] + t[1] * q - t[0] * d), low: q => r.y + g(Math.max(0, Math.min(L, q))) }; };
  // ---- beside the garage door, at the back door
  const shown = r.bank ? r.gar?.filter((_, i) => !(r.bank & (1 << i))) : r.gar; shown?.forEach((q, i) => { if (dice(i + 3) > 0.42) return; const w = wall(q.e), left = q.s - q.w / 2 - 0.3, right = q.s + q.w / 2 + 0.3, s0 = dice(i + 5) < 0.5 ? [left, right] : [right, left], at = s0.find(v => v > 0.22 && v < w.L - 0.22), [x, z] = w.at(at ?? q.s, 0.13); put(x, w.low(at ?? q.s) + (at === undefined ? 2.55 : 2.1), z, turned(...w.n), { lobe: WALL, when: PORCH, seed: r.seed + i * 91, cd: times(dice(i + 9) < 0.7 ? WARM : SOFT, BULB * (0.6 + 0.8 * dice(i + 11))), size: 0.075, drop: 7, bulb: 1 }); });
  if (dice(21) < 0.15 && r.h > 3.5 && !shown?.some(q => r.e[q.e].k === 'o')) { let e = -1, l = 3; r.e.forEach((q, i) => { if (q.k !== 'o') return; const L = Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]); if (L > l) { l = L; e = i; } }); if (e >= 0) { const w = wall(e), at = w.L * (0.3 + 0.4 * dice(23)), [x, z] = w.at(at, 0.13); put(x, w.low(at) + 2.3, z, turned(...w.n), { lobe: WALL, when: PORCH, seed: r.seed + 57, cd: times(dice(25) < 0.6 ? WARM : COOL, BULB * (0.6 + 0.9 * dice(27))), size: 0.075, drop: 7, bulb: 1 }); } }
  // ---- over the doors on the roof
  (r.up ?? []).forEach(([u, v, w, d, t, y], i) => { if (t < 1.75 || w * d < 1.2 || w * d > 30 || !inPoly(r.ring, u, v) || dice(31 + i) > 0.42) return; const [x, z] = out(u - w / 2 - 0.12, v); put(x, r.y + y + Math.min(2.25, t - 0.12), z, turned(-1, 0), { lobe: WALL, when: PORCH, seed: r.seed + 131 + i, cd: times(dice(41 + i) < 0.55 ? WARM : COOL, BULB * (0.7 + 0.8 * dice(43 + i))), size: 0.06, drop: 2.6, bulb: 1 }); });
  // ---- strings of lanterns that begin here
  for (const { a, b } of r.strings ?? []) { const L = Math.hypot(b[0] - a[0], b[2] - a[2]), m = Math.max(2, Math.round(L / 1.75)), k = Math.max(1, Math.round(m / 2)), sag = 0.12 + 0.045 * L; for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; put(r.o[0] + a[0] + (b[0] - a[0]) * t, r.y + a[1] + (b[1] - a[1]) * t - 4 * sag * t * (1 - t) - 0.4, r.o[1] + a[2] + (b[2] - a[2]) * t, 0, { lobe: ALL, when: SIGN, seed: 0, cd: times(SILK, LANTERN * m / k / 2), size: 0.3, drop: 12 }); } }
  // ---- shops and lobbies
  const trade = trading(r); if (!trade) return; const st = styleOf(r), V = levelsOf(r, st, roofOf(r)), { faces, gh, G, shopTop } = V, meets = corners(r, faces), top = Math.max(G, shopTop) - 0.2, lobby = trade === LOBBY;
  for (const f of faces) if (f.sells) {
    const a = P(f.i), b = P(f.i + f.m), chord = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, t = [(b[0] - a[0]) / chord, (b[1] - a[1]) / chord], g0 = r.g[f.i], g1 = r.g[(f.i + f.m) % n], k = chord / f.L, at = (q, d) => out(a[0] + t[0] * q * k + t[1] * d, a[1] + t[1] * q * k - t[0] * d), lo = q => g0 + (g1 - g0) * Math.max(0, Math.min(1, q / f.L)), front = turned(t[1], -t[0]), along = turned(...t), off = q => { let o = 0; for (let e = f.i; e !== q.e; e = (e + 1) % n) o += Math.hypot(P(e + 1)[0] - P(e)[0], P(e + 1)[1] - P(e)[1]); return o + q.s; }, known = f.shops.map(q => q.e === undefined ? q : { ...q, c: off(q) });
    const { units } = share({ r, st, L: f.L, busy: f.gar.map(q => ({ s0: off(q) - q.w / 2, s1: off(q) + q.w / 2 })), known, own: true, flat: gh > 1 && !lobby && (!faces.some(q => q !== f && !q.sells && q.L > 4.5) || f.L > 16), bias: (meets.some(q => q.b === f && q.a.sells) ? -1 : 0) + (meets.some(q => q.a === f && q.b.sells) ? 1 : 0), seed: r.seed * 5 + f.i * 97 + 3, lobby: lobby && !known.length });
    units.forEach((u, i) => {
      const d = dress(u, { r, st, i, side: faces.indexOf(f) }), M = measure(u, d, lo, top); if (!M) return; const mid = (M.a + M.b) / 2, seed = d.seed, high = M.y1 - M.floor - d.base.h, lay = (q, y, out, dir, o) => { const [x, z] = at(q, out); put(x, r.y + y, z, dir, { seed, ...o }); }, wide = u.s1 - u.s0;
      if (!d.shut && d.trade !== 'vacant') lay(mid, M.floor + d.base.h + high * 0.45, 0.12, front, { lobe: PANE, when: SHOP, cd: times(shopLampOf(seed), PER_METRE * M.W * Math.min(1.6, high / 2)), half: Math.max(0, M.W / 2 - 0.4), size: 0.6, drop: 9 });
      if (d.trade === 'vacant' || lobby && d.lobby) return;
      if (M.sign && d.sign !== 'boxawning') { const [p0, p1] = M.sign, H = p1 - p0, y = (p0 + p1) / 2, W = d.sign === 'box' ? Math.min(wide - 0.16, Math.max(wide * 0.62, 1.8)) : wide - 0.3, area = W * H; if (d.sign === 'box') lay((u.s0 + u.s1) / 2, y, 0.26, front, { lobe: BOX, when: SIGN, cd: times(face(d), FACE * area), half: Math.max(0, W / 2 - 0.4), size: 0.4, drop: 9 }); else if (d.sign === 'letters') lay((u.s0 + u.s1) / 2, y, 0.12, front, { lobe: BOX, when: SIGN, cd: times(through(lin(d.ink)), FACE * 0.5 * 0.18 * area), half: Math.max(0, W / 2 - 0.6), size: 0.3, drop: 9 }); if (d.lamps) lay((u.s0 + u.s1) / 2, Math.min(p1 + 0.28, M.top - 0.02) - 0.2, 0.47, front, { lobe: DOWN, when: SIGN, cd: times(WARM, NECK * Math.max(2, Math.round(W / 1.7))), half: Math.max(0, W / 2 - 0.85), size: 0.1, drop: 9 }); }
      if (d.sign === 'boxawning' || d.awning === 'box') { const up = M.sign ? M.sign[1] : M.top - 0.05, H = Math.min(1.1, Math.max(0.5, up - M.head)); lay((u.s0 + u.s1) / 2, up - H * 0.6, d.out + 0.05, front, { lobe: BOX, when: SIGN, cd: times(face(d), FACE * 0.55 * wide * H), half: Math.max(0, wide / 2 - 0.5), size: 0.4, drop: 9 }); }
      if (d.neon) lay(mid + (seed % 2 ? 0.2 : -0.2) * M.W, M.floor + 1.55, 0.06, front, { lobe: PANE, when: SIGN, cd: OPEN, size: 0.25, drop: 7 });
      if (d.blade && d.blade !== 'board') { const q = d.bladeAt ? u.s1 - 0.42 : u.s0 + 0.42, z0 = d.awning ? d.out + 0.12 : 0.22, foot = lo(q) + 2.75; if (d.blade === 'neon') lay(q, foot + 0.1, z0 + 0.41, along, { lobe: ALL, when: SIGN, cd: times(TUBE[seed % 5], NEON), size: 0.3, drop: 9 }); else { const tall = d.blade === 'tall', w = tall ? (d.han ? 0.78 : 0.62) : 1.15, h = tall ? Math.min(4.2, Math.max(1.6, r.h - foot - 0.4)) : 0.78; for (const p of tall && h > 2.4 ? [0.25, 0.75] : [0.5]) lay(q, foot + h * p, z0 + w / 2, along, { lobe: BLADE, when: SIGN, cd: times(face(d), FACE * w * h / (tall && h > 2.4 ? 2 : 1)), size: 0.35, drop: 10 }); } }
    });
  }
}

// The rules for obstacles to aircraft: steady red lamps, two together, at the edge of the highest roof of whatever is 61 m high or more; in a city full of towers the lower ones among them often do without. From 150 m on, or where a hill lifts a tower as high, a slow red flash above them.
const LOW = 61, TALL = 95, FLASH = 150, TOP = 185, STEPS = 14;
// -> tell(x, y, z, flash)
export function topsOf(r, tell) {
  if (r.gone) return; const all = [r, ...towersOf(r)].map(q => { const roof = roofOf(q), [u0, v0, u1, v1] = roof.box, c = Math.cos(q.a), s = Math.sin(q.a), spots = []; let top = -1e9; for (let i = 0; i <= STEPS; i++) for (let j = 0; j <= STEPS; j++) { const u = u0 + (u1 - u0) * (0.02 + 0.96 * i / STEPS), v = v0 + (v1 - v0) * (0.02 + 0.96 * j / STEPS); if (!inPoly(q.ring, u, v)) continue; const h = roof.at(u, v); top = Math.max(top, h); spots.push([q.o[0] + u * c + v * s, h, q.o[1] - u * s + v * c]); } return { top, spots }; }), h = Math.max(...all.map(q => q.top)); if (h < LOW || h < TALL && mixed(Math.imul(r.seed + 7, 0x9E3779B1)) > 0.35 + 0.55 * (h - LOW) / (TALL - LOW)) return;
  const L = all.find(q => q.top === h).spots.filter(q => q[1] > h - 0.6); let best = [L[0], L[0], -1]; for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) { const d = Math.hypot(L[a][0] - L[b][0], L[a][2] - L[b][2]); if (d > best[2]) best = [L[a], L[b], d]; } const [A, B] = best; tell(A[0], r.y + h + 1.5, A[2], 0); if (best[2] > 3) tell(B[0], r.y + h + 1.5, B[2], 0); if (h > FLASH || r.y + h > TOP) tell((A[0] + B[0]) / 2, r.y + h + 4, (A[2] + B[2]) / 2, 1);
}

// tables: the houses, unfolded, one after the other. shops: openShops(). ground(x, z). mark: what regions say about a house.
// -> n sources, spot: four whole numbers each (pack), cell and list: which of them reach each square of 16 m, bulbs: how many of them, the first ones, are seen as a bare lamp, tops: x, y, z, flash.
export function smallOf(tables, shops, ground, mark = r => r) {
  const bare = [], rest = [], tops = [], bad = [], put = (x, y, z, facing, o) => { const q = pack(x, y, z, facing, o); if (q) (o.bulb ? bare : rest).push(...q); };
  for (const T of tables) for (let i = 0; i < T.n; i++) { const id = i + T.from; try { const tall = (T.y[i * 3 + 1] - T.y[i * 3 + 2]) / 50 >= LOW || T.tow, r = recordOf(T, id, ground, FAR), q = shops.city.get(id), l = shops.strings.get(id); if (q) r.shops = q; if (l) r.strings = l; mark(r); lightsOf(r, put); if (tall && (r.h >= LOW || r.towers?.length)) topsOf(r, (...p) => tops.push(...p)); } catch (e) { bad.push(id + ': ' + e.message); } }
  const n = (bare.length + rest.length) / 4, { cell: C, n: N } = GRID, S = new Uint32Array(n * 4), count = new Uint32Array(N * N), each = f => { for (let i = 0; i < n; i++) { const x = (S[i * 4] >>> 12) * C * N / 2 ** 20, z = ((S[i * 4] & 4095) << 8 | S[i * 4 + 1] >>> 24) * C * N / 2 ** 20, R = (S[i * 4 + 3] >>> 22 & 31) + 1 + (S[i * 4 + 3] & 127) * 0.05; for (let b = Math.max(0, Math.floor((z - R) / C)); b <= Math.min(N - 1, Math.floor((z + R) / C)); b++) for (let a = Math.max(0, Math.floor((x - R) / C)); a <= Math.min(N - 1, Math.floor((x + R) / C)); a++) { const dx = Math.max(a * C - x, 0, x - (a + 1) * C), dz = Math.max(b * C - z, 0, z - (b + 1) * C); if (dx * dx + dz * dz < R * R) f(b * N + a, i); } } };
  S.set(bare); S.set(rest, bare.length); each(k => count[k]++); let sum = 0, high = 0; const cell = new Uint32Array(N * N), fill = new Uint8Array(N * N), from = new Uint32Array(N * N); for (let k = 0; k < N * N; k++) { from[k] = sum; const m = Math.min(127, count[k]); high = Math.max(high, count[k]); cell[k] = sum * 128 + m; sum += m; } const list = new Uint32Array(2048 * Math.max(1, Math.ceil(sum / 2048))); each((k, i) => { if (fill[k] < 127) list[from[k] + fill[k]++] = i; });
  const flat = new Uint32Array(2048 * Math.max(1, Math.ceil(n / 2048)) * 4); flat.set(S); return { n, spot: flat, cell, list, entries: sum, high, bulbs: bare.length / 4, tops: Float32Array.from(tops), bad };
}

// In the helper: it fetches what it needs itself, all of these files lie ready since the page began.
export async function small() {
  const [{ unpack }, { sampler }, { marker }] = await Promise.all([import('../../pack.js'), import('../../town/record.js'), import('../../regions.js')]), get = async f => { const r = await fetch('/world/' + f); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(f + ' is missing'); return unpack(await r.arrayBuffer()); };
  const [mark, shops, [l], ...homes] = await Promise.all([marker(), get('shops.bin').then(openShops), get('land.bin'), ...Array.from({ length: 12 }, (_, i) => get(`homes/${i}.bin`))]), out = smallOf(homes.map(([it, tow]) => unfold(it, tow)), shops, sampler({ x0: l.x0, z0: l.z0, res: l.res, W: l.W, H: l.H, k: l.k, b: l.b, a: l.data.city.array }), mark); if (out.bad.length) console.error('[sf] small lights:', out.bad.length, 'houses left out,', out.bad.slice(0, 3).join(' | ')); return out;
}
