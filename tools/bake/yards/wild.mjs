// Ground that nobody mows: the dunes along the ocean, the hillsides, canyons and bluffs. Late in June the grass there is straw, between dark bushes and bare paths.
//   natural({ S, load, fillRings, away, G, W, H, size })     -> for every spot 0 none, 1 a hillside, 2 sand of a beach or a dune; null where a sheet has none
//   sort({ nat, kind, big, state, crown, L, warm, leaf, index, refl, tidy, W, H, size })     sorts the spots of such places anew, by the aerial photo, and says so in kind (WILD) -> [{ stone, col, list: spots, mul: brightness of each beside the middle one }]
import { boxOf } from '../../../src/world/sheets.js';

export const WILD = { GRASS: 8, DUNE: 9, SAND: 10, SCRUB: 11, EARTH: 12, DUFF: 13 };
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
  const [bx, bz] = boxOf(S); for (const [x0, z0, x1, z1] of WHOLE) for (let k = Math.max(0, Math.floor((z0 - bz) / size)); k < Math.min(H, (z1 - bz) / size); k++) for (let i = Math.max(0, Math.floor((x0 - bx) / size)); i < Math.min(W, (x1 - bx) / size); i++) if (high(k * W + i) > 2.2) { nat[k * W + i] = 1; any = true; } // not the water around it
  if (sea) { const d = away(sandy, Math.ceil(130 / size)), dune = S[0] < 'E' && +S.slice(1) > 4 ? 130 / size : 45 / size; const low = S[0] < 'E' && +S.slice(1) > 4 ? 1e9 : 7, tilt = o => { const x = o % W, y = (o - x) / W; return x > 1 && y > 1 && x < W - 2 && y < H - 2 ? Math.hypot(high(o + 2) - high(o - 2), high(o + 2 * W) - high(o - 2 * W)) / (4 * size) : 0; }; for (let o = 0; o < W * H; o++) if (sandy[o] || nat[o] && d[o] < dune && high(o) < low && (low > 99 || tilt(o) < 0.42)) { nat[o] = 2; any = true; } } // the sand of a beach does not climb the cliff behind it
  return any ? nat : null;
}

export function sort({ nat, kind, big, crown, L, warm, leaf, index, refl, tidy, high, W, H, size }) {
  const steep = o => { const x = o % W, y = (o - x) / W; return x > 1 && y > 1 && x < W - 2 && y < H - 2 && Math.hypot(high(o + 2) - high(o - 2), high(o + 2 * W) - high(o - 2 * W)) > 0.5 * 4 * size; };
  const N = W * H, mine = new Uint8Array(N); for (let o = 0; o < N; o++) if (nat[o] && big[o] && (kind[o] || nat[o] === 2)) mine[o] = 1;
  // What the photo shows, over the spots of the same place only (r spots each way).
  const over = (v, r) => {
    const a = new Float64Array(N), b = new Float32Array(N), n = new Float64Array(N);
    for (let y = 0; y < H; y++) { let s = 0, c = 0; const p = y * W; for (let x = -r; x < W; x++) { const e = x + r, q = x - r - 1; if (e < W && mine[p + e]) { s += v[p + e]; c++; } if (q >= 0 && mine[p + q]) { s -= v[p + q]; c--; } if (x >= 0) { a[p + x] = s; n[p + x] = c; } } }
    for (let x = 0; x < W; x++) { let s = 0, c = 0; for (let y = -r; y < H; y++) { const e = y + r, q = y - r - 1; if (e < H) { s += a[e * W + x]; c += n[e * W + x]; } if (q >= 0) { s -= a[q * W + x]; c -= n[q * W + x]; } if (y >= 0 && mine[y * W + x]) b[y * W + x] = s / Math.max(1, c); } }
    return b;
  };
  const l = over(L, 1), h = over(warm, 2), g = over(index, 1), f = over(leaf, 3), round = over(L, Math.round(9 / size));
  for (let o = 0; o < N; o++) {
    if (!mine[o]) continue;
    if (nat[o] === 2) { kind[o] = h[o] > 0.150 && l[o] < 0.80 ? (g[o] > 0.36 ? WILD.SCRUB : WILD.GRASS) : h[o] > 0.082 && g[o] > -0.09 || g[o] > -0.02 ? WILD.DUNE : WILD.SAND; continue; }
    if (kind[o] === 6) continue; if (crown[o] && !(g[o] < 0.24 && l[o] > 0.45)) { kind[o] = WILD.DUFF; continue; } // leaves and needles lie under single trees
    if (nat[o] === 3) { kind[o] = g[o] > 0.24 ? WILD.SCRUB : l[o] < 0.42 && g[o] > 0.05 ? WILD.DUFF : g[o] < 0.06 && h[o] < 0.115 ? WILD.EARTH : WILD.GRASS; continue; } // a bank in the middle of the city
    if ((kind[o] === 1 || kind[o] === 2) && h[o] < 0.11 && g[o] < 0.05) { if (steep(o)) kind[o] = WILD.EARTH; continue; } // a road, the yard of a mast; on a steep slope grey rock
    kind[o] = g[o] > 0.34 ? WILD.SCRUB : g[o] < 0.07 && (l[o] > 1.22 || l[o] > 1.26 * round[o]) ? WILD.EARTH : WILD.GRASS;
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
    if (q.k === WILD.SCRUB) { const up = Math.max(1.4, 0.044 / y); c = c.map(e => e * up / 1.4); }
    if (q.dune && (q.k === WILD.GRASS || q.k === WILD.SCRUB)) { const up = Math.max(1, 0.095 / y); c = c.map((e, i) => (e * up + ICE[i]) / 2); }
    const [stone, col] = q.k === WILD.DUFF ? ['soil', [0.092, 0.070, 0.047]] : q.k === WILD.GRASS ? ['wild', c.map(e => e / y * (y * 1.25 + Math.max(0, [0.150, 0.125, 0.095][q.dry] - y * 1.25) * 0.6))] : q.k === WILD.DUNE ? ['dune', SHORE] : q.k === WILD.SAND ? ['sand', SHORE] : q.k === WILD.SCRUB ? ['wild', c.map(e => e * 1.4)] : ['soil', c.map(e => Math.min(0.34, e * 1.05))];
    return { stone, col, list: q.list, mul: q.k === WILD.SAND || q.k === WILD.DUNE || q.k === WILD.DUFF ? null : q.list.map(o => Math.max(0.62, Math.min(1.6, (refl(l[o]) / y) ** (q.k === WILD.SCRUB ? 0.6 : 1)))) };
  });
}
