// The surface of a roof: which covering it has, and where rain, dirt, tar and moss have worked on it. A pure function of the house and of what plan.js has put on its roof. No three.js.
// A house gives a few covers (one for each level part: place, tone, kind of covering), quads that lie in the planes of the house's own roof, and one small map of the whole roof, a texel every quarter of a metre or so:
//   red: metres to the nearest edge, from half a metre outside to 3.6 m inside; green: how low the place lies, which is where rain stands; blue: dirt that things leave around them and people carry about; alpha: how little sun it gets, for moss.
// Everything finer (laps of the sheets, granules, cracks) is reckoned out in the shader, see cover.js. skinsOf() puts the roofs of a block together as the graphics card gets them.
import { clamp } from '../../buildings/geo.js';
import { KINDS } from './kinds.js';
import { slopesOf } from './slopes.js';
import { wornRoof } from '../../buildings/parts.js';
import { COAT, chance, coatOf, mainOf, startOf, traitsOf } from './coat.js';

export const COVER = 28, QUAD = 12, EDGE0 = 0.5, EDGE1 = 3.6, STRIP = 256; // numbers of a cover and of a quad; the range of red; how broad the strip of the map is that a block gets
export { COAT };
export const PART = { FLOOR: 0, UPSTAND: 1, CANT: 2, COPING: 3, HEM: 4 }; // the roof itself; where its covering is turned up a wall; the slanted strip in the corner; the sheet metal on a parapet and its edge that hangs down over the roof
const BACK = 0.16, KERB = 0.15; // the back of a parapet and of the kerb of a light well, as buildings/house.js draws them
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const grain = (i, j, s) => { let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ Math.imul(s, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const noise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f *= f * (3 - 2 * f); g *= g * (3 - 2 * g); const a = grain(i, j, s), b = grain(i + 1, j, s), c = grain(i, j + 1, s), d = grain(i + 1, j + 1, s); return a + (b - a) * f + (c - a + (a - b - c + d) * f) * g; };
const EXP = Float32Array.from({ length: 2050 }, (_, i) => Math.exp(-i / 256)), fades = x => x < 8 ? EXP[x * 256 | 0] : 0; // e to the power of -x, looked up
const OCT = [[4.6, 31, 0, 0.5], [1.9, 0, 17, 0.3], [0.8, 0, 0, 0.2]]; // the hollows in which rain stands: three noises one over the other, metres a wave, where each begins, its share
// Room for one map after the other: metres to the edge, dirt, shade; asked for once.
let D = new Float32Array(0), dirt = D, moss = D; const room = n => { if (D.length < n) { D = new Float32Array(n); dirt = new Float32Array(n); moss = new Float32Array(n); } D.fill(1e9, 0, n); dirt.fill(0, 0, n); moss.fill(0, 0, n); };

// P: what planOf() has answered for r. -> null for a house with nothing to cover, else { covers, quads, floors: how many of the quads are the roof itself, map, w, h }
export function skinOf(r, P) { const s = surfaceOf(r, P); if (s) { const map = new Uint8ClampedArray(s.w * s.h * 4); s.paint(map, s.w, 0, 0); s.map = new Uint8Array(map.buffer); } return s; }
// The same without its map, which paint(map, texels in a row of it, x, y) draws where there is room for it.
export function surfaceOf(r, P) {
  const F = P.floor; if (!F || F.area + F.pitched < 3) return null; const { st, roof } = F, S = slopesOf(r, F, r.type === 54 || /church|relig/i.test(r.use ?? '')), { eu, ev, nu } = roof, nv = ev.length - 1, T = st.type !== undefined, seed = r.seed & 255, rc = r.rc ?? [150, 150, 150], own = traitsOf(r), old = own.old / 15;
  // ---- the covering of each level. The tones and the rule for gravel, sheets and paint are those of the house itself, which is what one sees from farther away.
  const main0 = mainOf(r, T), covers = [], coverOf = new Map(), home = P.sort < 4;
  const down = P.fall, drain = P.drain ?? [1e4, 1e4], sinks = P.sinks?.length > 1 ? P.sinks : null, pools = P.pools?.length ? P.pools : null, turn = Math.abs(down[0]) > Math.abs(down[1]) ? 0 : 1; // sheets are rolled out across the fall, from the low edge upwards
  const cover = k => { let i = coverOf.get(k); if (i === undefined) { const m = r.rm?.[k] ?? main0; i = m[3] === 3 ? -1 : covers.length; coverOf.set(k, i); if (i >= 0) { const rd = m === main0 ? r.rd ?? 0 : 0; covers.push({ y: r.roof[k].h, tone: wornRoof(m.slice(0, 3), rd).map(lin), coat: coatOf(r, m, k, home) | rd << 4 | seed << 13, level: k & 3 }); } /* above the covering stand the part that was laid at another time and the number from which the house itself reckons where it lies */ } return i; };
  // ---- the level parts as few rectangles
  const quads = [], K = new Int16Array(nu * nv).fill(-1), used = new Uint8Array(nu * nv); for (let q = 0; q < nu * nv; q++) { const c = Math.max(0, r.cell[q]), m = r.roof[c]; if (m.h !== undefined && !m.well) K[q] = c; }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = K[j * nu + i]; if (k < 0 || used[j * nu + i]) continue; let a = i + 1; while (a < nu && K[j * nu + a] === k && !used[j * nu + a]) a++; let b = j + 1; for (; b < nv; b++) { let all = true; for (let q = i; q < a; q++) if (K[b * nu + q] !== k || used[b * nu + q]) { all = false; break; } if (!all) break; } for (let z = j; z < b; z++) for (let q = i; q < a; q++) used[z * nu + q] = 1; const c = cover(k); if (c < 0) continue; const u0 = Math.max(eu[i], roof.box[0]), u1 = Math.min(eu[a], roof.box[2]), v0 = Math.max(ev[j], roof.box[1]), v1 = Math.min(ev[b], roof.box[3]); if (u1 - u0 > 0.05 && v1 - v0 > 0.05) quads.push([u0, v0, r.roof[k].h, c, u1 - u0, 0, 0, v1 - v0, 0, PART.FLOOR, 0, 0]); }
  if (!quads.length && !S) return null; const slope0 = covers.length; let floors = quads.length; if (S) for (const q of S.quads) if (q[9] === 5) { quads.push([...q.slice(0, 3), slope0 + q[3], ...q.slice(4)]); floors++; }
  // ---- edges: { a, t, n (over the roof), L, back: how far inside the line the free surface ends, up: height of what stands there }
  const lines = [], add = (a, b, back, up, kind) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.06) return; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; lines.push({ a, t, n: [-t[1], t[0]], L, back, up, kind }); };
  F.rings.forEach((R, z) => R.forEach((a, i) => { const e = z ? {} : r.e[i] ?? {}; add(a, R[(i + 1) % R.length], e.back ?? BACK, z ? 0.2 : e.k === 'f' ? clamp(e.r ?? st.parapet, 0.12, 2.4) : clamp(e.r ?? 0.18, 0.1, 1.2), 'ring'); }));
  for (const { p, q, parts } of F.steps) { const foot = r.roof[parts[0][7]], rise = Math.max(...parts.map(w => Math.max(w[2] - w[4], w[3] - w[5]))); if (rise < 0.05) continue; if (foot?.well) add(p, q, KERB, 0.2, 'well'); else { add(p, q, 0, 0, 'drop'); add(q, p, 0, Math.min(0.32, rise), 'wall'); } }
  for (const s of F.sheds) { const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s.u + i * s.hw, s.v + j * s.hd]); for (let i = 0; i < 4; i++) add(q[(i + 1) % 4], q[i], 0, 0.2, 'shed'); }
  // What stands up along them: the covering turned up the wall, a slanted strip in the corner, the metal on top. Along each edge the roof may change its level.
  for (const e of lines) {
    if (e.kind === 'drop') continue; const N = Math.max(1, Math.round(e.L / 0.4)), at = s => [e.a[0] + e.t[0] * s + e.n[0] * (e.back + 0.14), e.a[1] + e.t[1] * s + e.n[1] * (e.back + 0.14)]; let run = null; const runs = [];
    for (let i = 0; i < N; i++) { const y = F.level(...at((i + 0.5) * e.L / N)); if (y === null) { run = null; continue; } if (run && Math.abs(run.y - y) < 0.02) run.s1 = (i + 1) * e.L / N; else runs.push(run = { s0: i * e.L / N, s1: (i + 1) * e.L / N, y }); }
    for (const { s0, s1, y } of runs) {
      const k = Math.max(0, F.cell(...at((s0 + s1) / 2))), c = cover(k); if (c < 0) continue; const p = [e.a[0] + e.t[0] * s0 + e.n[0] * e.back, e.a[1] + e.t[1] * s0 + e.n[1] * e.back], l = s1 - s0, high = Math.min(e.up - 0.03, 0.34), C = 0.085; if (high < 0.05) continue;
      quads.push([p[0], p[1], y, c, e.t[0] * l, e.t[1] * l, 0, 0, high, PART.UPSTAND, l, s0]); if (high > 0.12 && l > 0.5) quads.push([p[0] + e.n[0] * C, p[1] + e.n[1] * C, y, c, e.t[0] * l, e.t[1] * l, -e.n[0] * C, -e.n[1] * C, C, PART.CANT, l, s0]);
      if ((e.kind === 'ring' || e.kind === 'well') && !r.given) { const o = e.back + 0.03 + 0.02, a = [e.a[0] + e.t[0] * s0 + e.n[0] * (e.back + 0.03), e.a[1] + e.t[1] * s0 + e.n[1] * (e.back + 0.03)]; quads.push([a[0], a[1], y + e.up + 0.004, c, e.t[0] * l, e.t[1] * l, -e.n[0] * o, -e.n[1] * o, 0, PART.COPING, l, s0]); quads.push([a[0], a[1], y + e.up - 0.055, c, e.t[0] * l, e.t[1] * l, 0, 0, 0.059, PART.HEM, l, s0]); }
    }
  }
  if (S) for (const q of S.quads) if (q[9] !== 5) quads.push([...q.slice(0, 3), slope0 + q[3], ...q.slice(4)]);
  // ---- the map
  const way = F.sheds[0] ? [F.sheds[0].u - F.sheds[0].hw - 0.4, F.sheds[0].v] : P.hatch ? [P.hatch.u, P.hatch.v] : null;
  const [b0, b1, b2, b3] = roof.box, W = b2 - b0, H = b3 - b1, res = Math.max(clamp(Math.sqrt(W * H / 4200), 0.28, 0.8), W / (STRIP - 4), H / 508), w = Math.ceil(W / res) + 2, h = Math.ceil(H / res) + 2, U = i => b0 + (i - 0.5) * res, V = j => b1 + (j - 0.5) * res; // texel i has its middle half a texel before the i-th stretch: one texel lies outside on every side
  const north = n => n[0] * Math.sin(r.a) - n[1] * Math.cos(r.a); // which way north is in the axes of the house: a wall whose face over the roof looks there keeps the roof in the shade
  const paint = (map, wide, mx, my) => {
    room(w * h); const col = u => clamp(Math.floor((u - b0) / res + 0.5), 0, w - 1), row = v => clamp(Math.floor((v - b1) / res + 0.5), 0, h - 1);
    // Every texel no farther than R from a line, with its distance from it.
    const along = (e, L, R, f) => { const [ax, ay] = e.a, [tx, ty] = e.t, bx = ax + tx * L, by = ay + ty * L, i0 = col(Math.min(ax, bx) - R), i1 = col(Math.max(ax, bx) + R + res), j0 = row(Math.min(ay, by) - R), j1 = row(Math.max(ay, by) + R + res), RR = R * R; for (let j = j0; j <= j1; j++) { const dy = V(j) - ay; let dx = U(i0) - ax; for (let o = j * w + i0, z = j * w + i1; o <= z; o++, dx += res) { let t = dx * tx + dy * ty; t = t < 0 ? 0 : t > L ? L : t; const p = dx - tx * t, q = dy - ty * t, d = p * p + q * q; if (d < RR) f(o, d); } } };
    // Metres to the nearest edge, as far as the map tells them. Outside the outline they count below zero.
    const nearest = e => { const back = e.back; along(e, e.L, EDGE1 + 0.1 + back, (o, d) => { const m = D[o] + back; if (m > 0 && d < m * m) D[o] = Math.sqrt(d) - back; }); }; for (const e of lines) if (e.kind === 'ring') nearest(e);
    const cross = []; for (let j = 0; j < h; j++) { const v = V(j), o = j * w, out = new Uint8Array(w); F.rings.forEach((R, z) => { cross.length = 0; for (let i = 0, k = R.length - 1; i < R.length; k = i++) { const p = R[i], q = R[k]; if (p[1] > v !== q[1] > v) cross.push((q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]) + p[0]); } cross.sort((a, b) => a - b); for (let i = 0, k = 0; i < w; i++) { const u = U(i); while (k < cross.length && cross[k] <= u) k++; const is = cross.length - k & 1; if (z ? is : !is) out[i] = 1; } }); for (let i = 0; i < w; i++) if (out[i]) D[o + i] = -(D[o + i] + BACK) - BACK; }
    for (const e of lines) if (e.kind !== 'ring') nearest(e);
    for (const e of F.edges) { if (e.over <= 0.24 || e.k === 'drop') continue; const k = north(e.n), far = Math.min(5, e.over * 0.95) + 0.12; if (k > 0.25) along(e, e.L, far, (o, d) => { const m = k * (1 - Math.sqrt(d) / far); if (m > moss[o]) moss[o] = m; }); }
    // Dirt around a thing, most of it below, where the rain takes it: near_ and tail: metres in which it fades.
    const smear = (q, k, near_, tail, down = P.fall) => {
      const [fx, fy] = down, size = Math.hypot(q.hw, q.hd), R = size + near_ * 3.2, T = tail ? size + tail * 2.6 : 0, half = Math.min(q.hw, q.hd) + 0.12, S = half * 2.2, side = 1 / half, a0 = Math.min(-R, fx * T - Math.abs(fy) * S), a1 = Math.max(R, fx * T + Math.abs(fy) * S), c0 = Math.min(-R, fy * T - Math.abs(fx) * S), c1 = Math.max(R, fy * T + Math.abs(fx) * S), i0 = col(q.u + a0), i1 = col(q.u + a1 + res), j0 = row(q.v + c0), j1 = row(q.v + c1 + res);
      for (let j = j0; j <= j1; j++) { const y = V(j) - q.v; let x = U(i0) - q.u; for (let o = j * w + i0, z = j * w + i1; o <= z; o++, x += res) { const a = Math.max(0, Math.abs(x * q.c - y * q.s) - q.hw), b = Math.max(0, Math.abs(x * q.s + y * q.c) - q.hd), al = x * fx + y * fy; let v = k * fades(Math.sqrt(a * a + b * b) / near_); if (tail && al > 0) { const la = (x * fy - y * fx) * side; v += k * 0.8 * fades(al / tail) * fades(la * la); } const had = dirt[o]; dirt[o] = v > had ? v + had * 0.35 : had + v * 0.35; } }
    };
    const DIRT = { light: [0.7, 0.3, 1.3], hatch: [0.5, 0.35, 0.6], chimney: [0.62, 0.35, 0.9], machine: [0.75, 0.4, 1.6], plant: [0.9, 0.5, 2.4], dish: [0.25, 0.25, 0.5], aerial: [0.25, 0.2, 0.4], green: [0.6, 0.18, 0.9], odds: [0.35, 0.15, 0], seat: [0.2, 0.2, 0] };
    if (S) for (const t of P.things) if (t.lean) { const p = r.roof[Math.max(0, F.cell(t.u, t.v))].p; if (!p) continue; const h = p.map(q => q[2] + q[0] * t.u + q[1] * t.v), z = p[h.indexOf(Math.min(...h))], g = Math.hypot(z[0], z[1]) || 1; smear(t.q, 0.75, 0.10, 1.5 + 2.2 * t.seed, [-z[0] / g, -z[1] / g]); } // what the rain washes off them runs down the slope
    for (const t of P.things) if (!t.piece && !t.lean) { const [k, a, b] = DIRT[KINDS[t.k].group] ?? (t.warm ? [0.5, 0.3, 0.9] : [0.3, 0.16, 0.5]); smear(t.q, t.greasy ? 1.25 : k * (0.6 + 0.7 * t.seed), t.greasy ? 0.7 : a, b); } for (const q of F.taken) if (q.own && !q.deck && !q.sun) smear(q, q.h > 1.7 ? 0.65 : 0.6, 0.35, 0.8);
    // Where people walk: from the way up to whatever they look after.
    if (way) for (const t of [...P.things.filter(t => !t.lean && !t.piece && /machine|plant|aerial|dish/.test(KINDS[t.k].group)).slice(0, 5), ...P.decks]) { const L = Math.hypot(t.u - way[0], t.v - way[1]); if (L < 1.5 || L > 16) continue; const tx = (t.u - way[0]) / L, ty = (t.v - way[1]) / L; along({ a: way, t: [tx, ty] }, L, 1.3, o => { const j = Math.floor(o / w), u = U(o - j * w), v = V(j), dx = u + 0.5 * (noise(u * 0.6, v * 0.6, 5) - 0.5) - way[0], dy = v - way[1], s = clamp(dx * tx + dy * ty, 0, L), d = Math.hypot(dx - tx * s, dy - ty * s); if (d < 1) dirt[o] += 0.24 * fades((d / 0.36) ** 2); }); }
    // How low a place lies, and all of it as bytes. The noises are looked up at the corners of their waves, not at every texel.
    const s0 = own.waves, waves = OCT.map(([L, ox, oy, k], n) => { const at = new Int32Array(w), f = new Float32Array(w), i0 = Math.floor(U(0) / L + ox); for (let i = 0; i < w; i++) { const x = U(i) / L + ox, c = Math.floor(x); let q = x - c; q *= q * (3 - 2 * q); at[i] = c - i0; f[i] = q; } const m = at[w - 1] + 2; return { L, oy, k, s: s0 + n, at, f, i0, m, y: null, lo: new Float32Array(m), hi: new Float32Array(m), v: new Float32Array(m) }; }), [n0, n1, n2] = waves;
    const cu = (b0 + b2) / 2, cv = (b1 + b3) / 2, lean = 1 / (0.5 * (Math.abs(down[0]) * W + Math.abs(down[1]) * H) + 0.1);
    for (let j = 0; j < h; j++) {
      const v = V(j); for (const n of waves) { const y = v / n.L + n.oy, c = Math.floor(y); let g = y - c; g *= g * (3 - 2 * g); if (c !== n.y) { for (let i = 0; i < n.m; i++) { n.lo[i] = n.y === c - 1 ? n.hi[i] : grain(n.i0 + i, c, n.s); n.hi[i] = grain(n.i0 + i, c + 1, n.s); } n.y = c; } for (let i = 0; i < n.m; i++) n.v[i] = n.k * (n.lo[i] + (n.hi[i] - n.lo[i]) * g); }
      const close = sinks?.filter(q => Math.abs(q[1] - v) < 9), wet = pools?.filter(q => Math.abs(q[1] - v) < q[2]); for (let i = 0, o = j * w, z = ((my + j) * wide + mx) * 4; i < w; i++, o++, z += 4) {
        const u = U(i), d = D[o], a = n0.at[i], b = n1.at[i], c = n2.at[i], dx = u - drain[0], dy = v - drain[1], q = dx * dx + dy * dy; let low = n0.v[a] + (n0.v[a + 1] - n0.v[a]) * n0.f[i] + n1.v[b] + (n1.v[b + 1] - n1.v[b]) * n1.f[i] + n2.v[c] + (n2.v[c + 1] - n2.v[c]) * n2.f[i] + 0.08 * clamp(((u - cu) * down[0] + (v - cv) * down[1]) * lean, -1, 1) - 0.10 * (d > 0 ? fades(d / 0.35) : 1); if (close) { for (const s of close) { const x = u - s[0], y = v - s[1], g = x * x + y * y; if (g < 81) low += 0.21 * fades(Math.sqrt(g) / 2.6); } } else if (q < 100) low += 0.16 * fades(Math.sqrt(q) / 1.5);
        if (wet) for (const s of wet) { const x = u - s[0], y = v - s[1], g = (x * x + y * y) / (s[2] * s[2]); if (g < 1) low += (0.60 - Math.min(0.60, low)) * 0.85 * (1 - g) * (1 + g) + 0.10 * (1 - g); } // in the middle of a wide bare place rain stands for sure; the noises draw its shore
        map[z] = (d + EDGE0) / (EDGE0 + EDGE1) * 255; map[z + 1] = low * 255; map[z + 2] = dirt[o] * 170; map[z + 3] = moss[o] * 255;
      }
    }
  };
  // ---- a cover in the numbers of the table: place and turn; tone and covering; where its map lies and how large it is; metres a texel, the map's corner, a chance number; age, fall of the roof, how the sheets run, second tone; metal of the coping, the drain, a chance number of the house; the last repair, and the door or hatch to which its soles lead
  const metal = [0, 1, 2].map(q => lin(0.9 * (0.45 * st.sideCol[q] + 0.25 * st.trimCol[q] + 0.30 * rc[q]))), rows = covers.map((c, k) => [r.o[0], r.o[1], r.y, r.a, ...c.tone, c.coat, 0, 0, w, h, res, b0, b1, startOf(own.s, c.level ?? k), old, Math.atan2(down[1], down[0]), turn + 0.5 * chance(r.seed, 19 + k), P.mend?.[2] ?? 0, Math.round(metal[0] * 255) * 65536 + Math.round(metal[1] * 255) * 256 + Math.round(metal[2] * 255), ...drain, own.h / 255, ...(P.mend?.slice(0, 2) ?? [1e4, 1e4]), ...(way ?? [1e4, 1e4])]);
  // A plane of a slope is a cover too. Its last numbers mean something else: which way down, how much longer the slope is than its plan, how high its ridge lies along it, how much it looks to the north.
  if (S) { const paint = st.trimCol.map(v => lin(0.94 * v)), m = Math.round(paint[0] * 255) * 65536 + Math.round(paint[1] * 255) * 256 + Math.round(paint[2] * 255); for (const [k, q] of S.planes.entries()) { const g = Math.hypot(q.p[0], q.p[1]) || 1e-6, n = [-q.p[0] / g, -q.p[1] / g]; rows.push([r.o[0], r.o[1], r.y, r.a, ...q.col.map(lin), q.laid, 0, 0, w, h, res, b0, b1, chance(r.seed, 29), old, Math.atan2(n[1], n[0]), Math.hypot(1, g), 0, m, q.top, north(n) * Math.min(1, g * 1.4), own.h / 255, 1e4, 1e4, 1e4, 1e4]); } }
  return { covers: rows, quads, floors, paint, w, h, box: [W, H], seed };
}

// The roofs of a block, ready for the graphics card. list: [record, plan]. -> null, or { covers, nc, quads (the roofs themselves first, then what stands up along the edges), nq, floors, map (a strip STRIP texels broad), rows }
export function skinsOf(list, trouble = null) {
  const all = []; for (const [r, P] of list) { try { const s = surfaceOf(r, P); if (s) all.push(s); } catch (e) { trouble?.(r, e); } } if (!all.length) return null;
  // The maps stand side by side on shelves, the high ones first.
  const L = [...all].sort((a, b) => b.h - a.h); let x = 0, y = 0, high = 0; for (const s of L) { if (x + s.w > STRIP) { x = 0; y += high; high = 0; } s.at = [x, y]; x += s.w; high = Math.max(high, s.h); } const rows = y + high, map = new Uint8ClampedArray(STRIP * rows * 4); for (const s of all) s.paint(map, STRIP, ...s.at);
  const nc = all.reduce((n, s) => n + s.covers.length, 0), nq = all.reduce((n, s) => n + s.quads.length, 0), floors = all.reduce((n, s) => n + s.floors, 0), covers = new Float32Array(nc * COVER), quads = new Float32Array(nq * QUAD); let c = 0, f = 0, q = floors;
  for (const s of all) { s.quads.forEach((v, i) => { const k = i < s.floors ? f++ : q++; quads.set(v, k * QUAD); quads[k * QUAD + 3] = c + v[3]; }); for (const v of s.covers) { covers.set(v, c * COVER); covers[c * COVER + 8] = s.at[0]; covers[c * COVER + 9] = s.at[1]; c++; } }
  return { covers, nc, quads, nq, floors, map: new Uint8Array(map.buffer), rows };
}
