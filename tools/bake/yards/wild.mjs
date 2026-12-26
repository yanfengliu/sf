// Ground that nobody mows: the dunes along the ocean, the hillsides, canyons and bluffs. Late in June the grass there is straw, between dark bushes and bare paths.
//   natural({ S, load, fillRings, away, G, W, H, size })     -> for every spot 0 none, 1 a hillside, 2 sand of a beach or a dune; null where a sheet has none
//     nat.trail: spots beside an earth path of the open map: what the photo shows grey there is trodden earth or sand, no asphalt
//   sort({ nat, kind, big, state, crown, L, warm, leaf, index, refl, tidy, W, H, size })     sorts the spots of such places anew, by the aerial photo, and says so in kind (WILD) -> [{ stone, col, list: spots, mul: brightness of each beside the middle one }]
import fs from 'node:fs'; import path from 'node:path'; import { boxOf } from '../../../src/world/sheets.js'; import { openScan } from '../houses/roofs.mjs';

// The ground of a thicket, seen between its bushes: shade, litter and thin grass, a dull grey green. What the aerial picture gives alone is as dark as wet asphalt.
export const brushGround = c => { const y = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; if (y > 0.0575) return c; const k = c[0] < 0.6 * y ? 1 : 0.5, to = 0.059; return [0.98, 1.04, 0.62].map((v, i) => (v * k + c[i] / y * (1 - k)) * to); };
export const WILD = { GRASS: 8, DUNE: 9, SAND: 10, SCRUB: 11, EARTH: 12, DUFF: 13, IVY: 14, UNDER: 15 };
export const SHORE = [0.330, 0.285, 0.225]; // dry sand of the ocean, as light thrown back
const ICE = [0.118, 0.112, 0.050]; // the mats of ice plant on the bluffs of the ocean: fingers of dull green with red tips
const STRAW = [1, 0.85, 0.57], ZOO = [-7560, 7380, -6880, 7860]; // the "grassland" of the zoo is enclosures of animals

const WHOLE = [[-5620, -3540, -4580, -2220], [-420, -3540, 620, -2220], [3900, -1560, 4900, -700]]; // places where nobody mows at all: the headland at the northern end of the Golden Gate Bridge, Alcatraz, Yerba Buena Island

export async function natural({ S, load, fillRings, away, high, G, W, H, size }) {
  const nat = new Uint8Array(W * H), sandy = new Uint8Array(W * H); let any = false, sea = false;
  const fill = (q, f) => { for (const poly of q.shape) fillRings(poly, G, f); };
  const n = [...await load('nature', { sheet: S, reach: 130 })].filter(q => q.shape && !(q.x > ZOO[0] && q.x < ZOO[2] && q.z > ZOO[1] && q.z < ZOO[3]));
  for (const q of n) if (q.kind === 'beach' || q.kind === 'sand' && q.area > 30000) { fill(q, o => { sandy[o] = 1; }); sea = true; }
  for (const q of n) if (/^(scrub|heath|grassland|nature_reserve)$/.test(q.kind)) fill(q, o => { nat[o] = 1; any = true; });
  for (const q of [...await load('grounds', { sheet: S, reach: 40 })]) if (q.shape && /natural resource|non-landscaped/.test(q.kind)) fill(q, o => { nat[o] = 1; any = true; });
  for (const q of n) if (q.kind === 'park' && q.name === 'Lands End') fill(q, o => { nat[o] = 1; any = true; }); // nobody mows there, and the laser that would tell ends at the parking lot
  const [bx, bz] = boxOf(S); for (const [x0, z0, x1, z1] of WHOLE) for (let k = Math.max(0, Math.floor((z0 - bz) / size)); k < Math.min(H, (z1 - bz) / size); k++) for (let i = Math.max(0, Math.floor((x0 - bx) / size)); i < Math.min(W, (x1 - bx) / size); i++) if (high(k * W + i) > 2.2) { nat[k * W + i] = 1; any = true; } // not the water around it
  if (sea) { const d = away(sandy, Math.ceil(130 / size)), ocean = S[0] < 'E' && +S.slice(1) > 4, dune = ocean ? 130 / size : 45 / size; const low = S[0] < 'E' && +S.slice(1) > 4 ? 1e9 : 7, tilt = o => { const x = o % W, y = (o - x) / W; return x > 1 && y > 1 && x < W - 2 && y < H - 2 ? Math.hypot(high(o + 2) - high(o - 2), high(o + 2 * W) - high(o - 2 * W)) / (4 * size) : 0; }; for (let o = 0; o < W * H; o++) if (sandy[o] || nat[o] && high(o) < low && (d[o] < dune && (ocean || tilt(o) < 0.42) || d[o] < 130 / size && tilt(o) < 0.12 /* level land behind the beaches of the bay is their old dunes */)) { nat[o] = 2; any = true; } } // the sand of a beach does not climb the cliff behind it
  if (any) { const trail = nat.trail = new Uint8Array(W * H), r = Math.ceil(2.4 / size), earth = /^(sand|dirt|ground|unpaved|compacted|earth|gravel|fine_gravel|grass|woodchips|mud)$/;
    for (const q of [...await load('roads', { sheet: S, reach: 20 })]) if (q.line && (earth.test(q.surface ?? '') || !q.surface && q.kind === 'path')) for (let i = 1; i < q.line.length; i++) { const [a, b] = [q.line[i - 1], q.line[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / size)); for (let k = 0; k <= n; k++) { const x = Math.floor((a[0] + (b[0] - a[0]) * k / n - bx) / size), y = Math.floor((a[1] + (b[1] - a[1]) * k / n - bz) / size); for (let v = -r; v <= r; v++) for (let u = -r; u <= r; u++) if (u * u + v * v <= r * r && x + u >= 0 && y + v >= 0 && x + u < W && y + v < H) trail[(y + v) * W + x + u] = 1; } } }
  if (any && sea) nat.sandy = sandy;
  return any ? nat : null;
}

// The wind blows the sand of a beach beyond the edge the map gives it, and up the foot of the bluff: what touches a beach and has its colour is sand too, up to 32 m from it and 12 m high.
//   strand({ nat, state, calm, hue, high, big, parked, dHouse, dWalk, W, H, size }) -> square metres that joined; nat.sand marks them
export function strand({ nat, state, calm, hue, high, big, parked, dHouse, dWalk, W, H, size }) {
  const N = W * H, S = nat.sandy, l = [], w = []; for (let o = 0; o < N; o++) if (S[o] && state[o] === 1 && high(o) > 2.6) { l.push(calm[o]); w.push(hue[o]); } if (l.length < 400) return 0;
  const mid = v => v.sort((a, b) => a - b)[v.length >> 1], L = mid(l), T = mid(w), far = 32 / size, D = new Float32Array(N).fill(1e9), sand = nat.sand = new Uint8Array(N); let ring = [], n = 0;
  const same = o => big[o] && !parked[o] && !S[o] && state[o] === 1 && calm[o] > L * 0.70 && calm[o] < L * 1.30 && Math.abs(hue[o] - T) < 0.055 && high(o) < 12 && high(o) > 1.4 && dHouse[o] * size > 9 && dWalk[o] * size > 3;
  for (let o = 0; o < N; o++) if (S[o]) { D[o] = 0; ring.push(o); }
  while (ring.length) { const next = []; for (const o of ring) { const x = o % W; for (const q of [x ? o - 1 : -1, x < W - 1 ? o + 1 : -1, o - W, o + W]) if (q >= 0 && q < N && D[q] > D[o] + 1 && D[o] + 1 < far && same(q)) { if (D[q] > 1e8) n++; D[q] = D[o] + 1; sand[q] = 1; nat[q] = 2; next.push(q); } } ring = next; }
  return n * size * size;
}

// Is what grows there ever mown? The laser says it: spread, in metres, of the highest points over the bare ground within 4.5 m, trees and what stands beside them left out. A lawn has 0.01 to 0.03, the bluffs, Twin Peaks and Bernal Hill 0.07 to 0.25.
//   rough({ S, x0, z0, W, H, rx, rz, raster }) -> for every spot, NaN where there are too few points
export function rough({ S, x0, z0, W, H, rx, rz, raster }) {
  const J = JSON.parse(fs.readFileSync(path.join(raster, `dem_${S}.json`))), B = fs.readFileSync(path.join(raster, `dem_${S}.f32`)), D = new Float32Array(B.buffer, B.byteOffset, B.byteLength / 4), scan = openScan([x0 - 8, z0 - 8, x0 + W * rx + 8, z0 + H * rz + 8]), w = scan.W, h = scan.H, res = scan.res;
  const ground = (x, z) => { const u = Math.min(J.W - 1.01, Math.max(0, x - x0 + 9.5)), v = Math.min(J.H - 1.01, Math.max(0, z - z0 + 9.5)), i = Math.floor(u), k = Math.floor(v), a = u - i, b = v - k, o = k * J.W + i; return (D[o] * (1 - a) + D[o + 1] * a) * (1 - b) + (D[o + J.W] * (1 - a) + D[o + J.W + 1] * a) * b; };
  const V = new Float32Array(w * h).fill(NaN), tall = new Uint8Array(w * h), T = 4; for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) { const t = scan.cell(i, k); if (!(t > -40)) continue; const v = t - ground(scan.x0 + (i + 0.5) * res, scan.z0 + (k + 0.5) * res); if (v > 2.2) { for (let b = Math.max(0, k - T); b <= Math.min(h - 1, k + T); b++) for (let a = Math.max(0, i - T); a <= Math.min(w - 1, i + T); a++) tall[b * w + a] = 1; } else if (v > -0.5 && v < 0.8) V[k * w + i] = v; }
  const Q = W + 1, S0 = new Float64Array(Q * (H + 1)), S1 = new Float64Array(Q * (H + 1)), S2 = new Float64Array(Q * (H + 1));
  for (let k = 0; k < h; k++) for (let i = 0; i < w; i++) { const v = V[k * w + i]; if (v !== v || tall[k * w + i]) continue; const a = Math.floor((scan.x0 + (i + 0.5) * res - x0) / rx), b = Math.floor((scan.z0 + (k + 0.5) * res - z0) / rz); if (a < 0 || b < 0 || a >= W || b >= H) continue; const o = (b + 1) * Q + a + 1; S0[o]++; S1[o] += v; S2[o] += v * v; }
  for (const I of [S0, S1, S2]) for (let b = 1; b <= H; b++) for (let a = 1; a <= W; a++) I[b * Q + a] += I[b * Q + a - 1] + I[(b - 1) * Q + a] - I[(b - 1) * Q + a - 1];
  const out = new Float32Array(W * H), r = Math.round(4.5 / rx); for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const a0 = Math.max(0, a - r), a1 = Math.min(W, a + r + 1), b0 = Math.max(0, b - r), b1 = Math.min(H, b + r + 1), sum = I => I[b1 * Q + a1] - I[b0 * Q + a1] - I[b1 * Q + a0] + I[b0 * Q + a0], n = sum(S0); out[b * W + a] = n < 12 ? NaN : Math.sqrt(Math.max(0, sum(S2) / n - (sum(S1) / n) ** 2)); }
  return out;
}

// Ground below a closed wood: the photo shows the tops of the trees and not what lies under them.
const speck = (a, b) => { let t = Math.imul(a * 73856093 ^ b * 19349663, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return ((t ^ t >>> 13) >>> 0) / 4294967296; };
export const patch = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (speck(i, j) * (1 - u) + speck(i + 1, j) * u) * (1 - v) + (speck(i, j + 1) * (1 - u) + speck(i + 1, j + 1) * u) * v; };

export function sort({ nat, wood, kind, big, crown, L, warm, leaf, index, refl, tidy, high, W, H, size }) {
  const steep = o => { const x = o % W, y = (o - x) / W; return x > 1 && y > 1 && x < W - 2 && y < H - 2 && Math.hypot(high(o + 2) - high(o - 2), high(o + 2 * W) - high(o - 2 * W)) > 0.5 * 4 * size; };
  const N = W * H, mine = new Uint8Array(N); for (let o = 0; o < N; o++) if (nat[o] && big[o] && (kind[o] || nat[o] === 2)) mine[o] = 1;
  // What the photo shows, over the spots of the same place only (r spots each way).
  const over = (v, r) => {
    const a = new Float64Array(N), b = new Float32Array(N), n = new Float64Array(N);
    for (let y = 0; y < H; y++) { let s = 0, c = 0; const p = y * W; for (let x = -r; x < W; x++) { const e = x + r, q = x - r - 1; if (e < W && mine[p + e]) { s += v[p + e]; c++; } if (q >= 0 && mine[p + q]) { s -= v[p + q]; c--; } if (x >= 0) { a[p + x] = s; n[p + x] = c; } } }
    for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let y = -r; y < H; y++) { const e = y + r, q = y - r - 1; if (e < H) { s += a[e * W + x]; c += n[e * W + x]; } if (q >= 0) { s -= a[q * W + x]; c -= n[q * W + x]; } if (y >= 0 && mine[y * W + x]) b[y * W + x] = s / Math.max(1, c); } }
    return b;
  };
  const litter = o => { const x = o % W, y = (o - x) / W; return 0.62 * patch(x * size / 7, y * size / 7) + 0.38 * patch(x * size / 2.3 + 40, y * size / 2.3) < 0.42 + 0.30 * wood[o]; }, below = o => { const x = (o % W) * size, y = Math.floor(o / W) * size, a = 0.7 * patch(x / 9 + 90, y / 9) + 0.3 * patch(x / 2.1, y / 2.1 + 70); return a > 0.52 ? WILD.IVY : a > 0.40 || litter(o) ? WILD.DUFF : WILD.UNDER; };
  const l = over(L, 1), h = over(warm, 2), g = over(index, 1), f = over(leaf, 3), round = over(L, Math.round(9 / size));
  for (let o = 0; o < N; o++) {
    if (!mine[o]) continue;
    if (nat.sand?.[o]) { kind[o] = WILD.SAND; continue; }
    if (nat[o] === 2) { kind[o] = kind[o] === 6 || crown[o] && !(g[o] < 0.24 && l[o] > 0.45) ? WILD.DUFF /* the thicket behind the dunes has dropped its leaves on the sand */ : h[o] > 0.150 && l[o] < 0.80 ? (g[o] > 0.36 ? WILD.SCRUB : WILD.GRASS) : h[o] > 0.082 && g[o] > -0.09 || g[o] > -0.02 ? WILD.DUNE : WILD.SAND; continue; }
    if (kind[o] === 6) { kind[o] = below(o); continue; } // below a closed wood: leaves and bark, ivy, and grass where some light comes through
    if (crown[o] && !(g[o] < 0.24 && l[o] > 0.45)) { kind[o] = WILD.DUFF; continue; } // leaves and needles lie under single trees
    if (nat[o] === 3) { kind[o] = g[o] > 0.24 ? WILD.SCRUB : l[o] < 0.42 && g[o] > 0.05 ? WILD.DUFF : g[o] < 0.06 && h[o] < 0.115 ? WILD.EARTH : WILD.GRASS; continue; } // a bank in the middle of the city
    if ((kind[o] === 1 || kind[o] === 2) && h[o] < 0.11 && g[o] < 0.05) { kind[o] = steep(o) || nat.trail?.[o] ? WILD.EARTH : 1; continue; } // a road, the yard of a mast: old asphalt, however pale; on a steep slope grey rock, along a trail trodden earth
    kind[o] = g[o] > 0.34 ? WILD.SCRUB : g[o] < 0.07 && (l[o] > 1.22 || l[o] > 1.26 * round[o]) ? WILD.EARTH : WILD.GRASS;
    if (wood[o] > 0.34 && kind[o] !== WILD.EARTH && litter(o)) kind[o] = below(o);
  }
  const wild = o => mine[o] === 1 && kind[o] > 7; tidy(kind, 14, wild);
  // Grass thins out towards a bare patch: over three metres on either side of its edge it stands in tufts, closer and closer together.
  { const was = kind.slice(), chance = (a, b) => { let t = Math.imul(a * 73856093 ^ b * 19349663, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return ((t ^ t >>> 13) >>> 0) / 4294967296; }, soft = (x, y) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j; return (chance(i, j) * (1 - f) + chance(i + 1, j) * f) * (1 - g) + (chance(i, j + 1) * (1 - f) + chance(i + 1, j + 1) * f) * g; }, bare = k => k === WILD.EARTH, R = 5;
    for (let y = R; y < H - R; y++) for (let x = R; x < W - R; x++) { const o = y * W + x; if (!wild(o) || nat[o] === 2) continue; let edge = false; for (const [u, v] of [[R, 0], [-R, 0], [0, R], [0, -R], [3, 3], [-3, 3], [3, -3], [-3, -3], [2, 0], [0, 2], [-2, 0], [0, -2]]) if (wild(o + v * W + u) && bare(was[o + v * W + u]) !== bare(was[o])) { edge = true; break; } if (!edge) continue;
      let n = 0, b = 0, other = 0; for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) { const q = o + v * W + u; if (u * u + v * v > R * R || !wild(q) || nat[q] === 2) continue; n++; if (bare(was[q])) b++; else other = was[q]; } const f = b / n; kind[o] = f > 0.12 + 0.76 * (0.45 * chance(x, y) + 0.55 * soft(x / 2.4, y / 2.4)) ? WILD.EARTH : other || was[o]; } }
  // Dry grass is lighter than the photo says, which sees the shade between the blades as well (the blades we draw throw that shade themselves).
  // Tones: grass in three (dry, half dry, green), scrub in two, everything else in one. Its brightness from spot to spot goes on in mul.
  const groups = new Map();
  for (let o = 0; o < N; o++) { if (!wild(o)) continue; const k = kind[o], dry = g[o] < 0.10 ? 0 : g[o] < 0.21 ? 1 : 2, t = nat[o] * 100 + (k === WILD.GRASS ? 80 + dry : k === WILD.SCRUB ? 90 + (g[o] < 0.52 ? 0 : 1) : k === WILD.EARTH && h[o] < 0.11 ? 70 : k); let q = groups.get(t); if (!q) groups.set(t, q = { k, dry, dune: nat[o] === 2, bank: nat[o] === 3, list: [] }); q.list.push(o); }
  const mid = (list, v) => { const a = new Float32Array(Math.ceil(list.length / 3)); for (let i = 0, j = 0; i < list.length; i += 3) a[j++] = v[list[i]]; a.sort(); return a[a.length >> 1]; };
  return [...groups.values()].map(q => {
    const y = refl(mid(q.list, l)), w = Math.max(mid(q.list, h), q.bank && q.k === WILD.EARTH ? 0.17 : -1) /* the soil of a bank between houses is brown: grey is the shade in the photo */, G = (1 + mid(q.list, f)) / 3, straw = q.k === WILD.GRASS ? [0.80, 0.68, 0.42][q.dry] : q.k === WILD.SCRUB ? 0.12 : 0;
    let c = [(1 - G + w) / 2, G, (1 - G - w) / 2].map((e, i) => e * (1 - straw) + STRAW[i] / 2.42 * straw); const s = 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; c = c.map(e => e / s * y);
    if (q.k === WILD.SCRUB) c = brushGround(c.map(e => e * 1.4)).map(e => e / 1.4);
    if (q.dune && (q.k === WILD.GRASS || q.k === WILD.SCRUB)) { const up = Math.max(1, 0.095 / y); c = c.map((e, i) => (e * up + ICE[i]) / 2); }
    const [stone, col] = q.k === WILD.IVY ? ['mulch', [0.056, 0.046, 0.031]] : q.k === WILD.UNDER ? ['wild', [0.062, 0.078, 0.034]] : q.k === WILD.DUFF ? ['soil', [0.060, 0.044, 0.029]] : q.k === WILD.GRASS ? ['wild', c.map(e => e / y * (y * 1.25 + Math.max(0, [0.150, 0.125, 0.095][q.dry] - y * 1.25) * 0.6))] : q.k === WILD.DUNE ? ['dune', SHORE] : q.k === WILD.SAND ? ['sand', SHORE] : q.k === WILD.SCRUB ? ['wild', c.map(e => e * 1.4)] : ['soil', c.map(e => Math.min(0.34, e * 1.05))];
    return { stone, col, list: q.list, mul: q.k === WILD.SAND || q.k === WILD.DUNE || q.k >= WILD.DUFF ? null : q.list.map(o => Math.max(0.62, Math.min(1.6, (refl(l[o]) / y) ** (q.k === WILD.SCRUB ? 0.6 : 1)))) };
  });
}
