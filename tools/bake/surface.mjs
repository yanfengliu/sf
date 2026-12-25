// Heights for every surface, and the measured curb line of each block: road level, curb step, driveway cuts and corner ramps.
import fs from 'node:fs'; import path from 'node:path';
import { lidar, grid } from '../build/geo.mjs'; import { WORK } from '../data/lib.mjs';
import { CLS } from './layout.mjs'; import { seenIn } from './seen.mjs';
import { burn, homeWalls, wallSegments } from './home-walls.mjs';
import { EXT, HERO, Segments, clamp, dist, fitter, inBox, inPoly, normals, resample, smoothValues, smoothstep } from './lib.mjs';

const SIGMA = { [CLS.ROAD]: 1.0, [CLS.WALK]: 0.4, [CLS.LOT]: 0.45, [CLS.BRICK]: 0.6, [CLS.BED]: 0.7, [CLS.DRIVE]: 1.1, [CLS.STAIR]: 0.4 };
export const heroMargin = (x, z) => Math.min(x - HERO[0], z - HERO[1], HERO[2] - x, HERO[3] - z);

const seenFile = path.join(WORK, 'paint.json'), SEEN = fs.existsSync(seenFile) ? (JSON.parse(fs.readFileSync(seenFile)).pads || []) : []; // ramp pads found by paint.mjs
export function surfaces(cls) {
  cls.edges(8);
  const G0 = lidar('hero', 'ground.f32'), G = lidar('hero', 'terrain.f32'), D = grid('dem_hero'), walls = homeWalls(), W = walls.length ? wallSegments(walls) : null; if (W) burn(D, walls); const sG = seenIn(G), sD = seenIn(D); for (let i = 0; i < sG.length; i++) if (Math.abs(G.v[i] - G0.v[i]) > 0.04) sG[i] = 255; /* set by hand or by setback.mjs */ const fG = fitter(G, cls, W, sG), fD = fitter(D, cls, W, sD), WIDE = { [CLS.WALK]: 8, [CLS.DRIVE]: 4, [CLS.LOT]: 2 }, walled = (x, z) => [[0, 0], [0.6, 0], [-0.6, 0], [0, 0.6], [0, -0.6]].some(([a, b]) => Math.abs(G.at(x + a, z + b) - G0.at(x + a, z + b)) > 0.04);
  // Returns [height, slope x, slope z]. Laser scan inside the measured area, survey terrain outside, blended at the seam.
  function ground(c, x, z, sigma = SIGMA[c]) {
    const m = heroMargin(x, z), a = m > 2 ? fG(c, x, z, sigma, 1, 12, c === CLS.STAIR || c === CLS.LOT || c === CLS.BED ? 0.95 : 0.46, WIDE[c] ?? 1) : null, b = !a || m < 8 ? fD(c, x, z, c === CLS.ROAD ? 2.6 : 1.9, 1, 6, 0.6, Math.min(2, WIDE[c] ?? 1)) || [D.at(x, z), 0, 0] : null;
    if (c !== CLS.ROAD && c !== CLS.BRICK) { // stray roof or wall returns: never leave the band the survey terrain spans nearby
      let lo = 1e9, hi = -1e9, sure = false; for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { const px = x + i * 1.2, pz = z + k * 1.2, v = D.at(px, pz); if (v < lo) lo = v; if (v > hi) hi = v; if (sD[clamp(Math.floor(pz - D.z0), 0, D.H - 1) * D.W + clamp(Math.floor(px - D.x0), 0, D.W - 1)] > 30) sure = true; } if (!sure) lo -= 4; // where nothing was seen the terrain is a guess, and too high beside houses
      if (hi > -50) { if (a && !walled(x, z)) a[0] = clamp(a[0], lo - 0.5, hi + 0.5); if (b) b[0] = clamp(b[0], lo - 0.5, hi + 0.5); }
    }
    if (!a) return b; if (!b) return a;
    const t = smoothstep(2, 8, m); return [0, 1, 2].map(i => b[i] * (1 - t) + a[i] * t);
  }
  return { ground, raw: G, dem: D };
}

// Runs of consecutive true values around a closed line, as [start, length].
export function runs(flag) {
  const n = flag.length, out = []; if (flag.every(Boolean)) return [[0, n]];
  for (let i = 0; i < n; i++) if (flag[i] && !flag[(i + n - 1) % n]) { let len = 0; while (flag[(i + len) % n]) len++; out.push([i, len]); }
  return out;
}
// Spans where the measured step stays low are driveways, unless a car was parked there during the survey: it hides the curb and proves there is no driveway.
function driveways(step, seen, ds) {
  const n = step.length, low = step.map((v, i) => v < 0.085 && seen[i] !== 'car' && !(seen[i] === 'tree' && v > 0.03)), cut = new Array(n).fill(false);
  for (const [i, len] of runs(low)) {
    const L = len * ds; if (L < 1.9) continue;
    if (L <= 9.5) { for (let q = 0; q < len; q++) cut[(i + q) % n] = true; continue; }
    // Longer spans are several garages side by side: keep short raised pieces between them.
    const k = Math.round(L / 6.4), each = len / k; for (let j = 0; j < k; j++) for (let q = Math.floor(j * each); q < Math.floor((j + 1) * each) - 1.5 / ds; q++) cut[(i + q) % n] = true;
  }
  return cut;
}

export function curbLines(L, ground, { log = console.log } = {}) {
  const T = lidar('hero', 'top.f32');
  // What the survey saw in the parking lane beside each curb point.
  const parked = (x, z, nx, nz, h) => { let car = 0, tree = 0, c = 0; for (let d = 0.5; d < 1.95; d += 0.25) { const v = T.at(x - nx * d, z - nz * d) - h; if (!(v > -5)) continue; c++; if (v > 0.55 && v < 2.5) car++; else if (v >= 2.5) tree++; } return !c ? '' : car / c > 0.55 ? 'car' : tree / c > 0.5 ? 'tree' : ''; };
  const W = wallSegments(), { blocks, cls, S } = L, crossings = S.crossings.filter(c => c.p.length > 1), out = [], seg = new Segments(3);
  for (const b of blocks) {
    if (!b.p.some(p => inBox(EXT, p[0], p[1], 1))) continue;
    const hero = b.p.some(p => heroMargin(p[0], p[1]) > 0), ds = hero ? 0.5 : 1.6, p = resample(b.p, ds, true); let N = normals(p, true, 2);
    let s = 0; for (let i = 0; i < p.length; i += 7) s += inPoly(b.p, p[i][0] + N[i][0] * 0.4, p[i][1] + N[i][1] * 0.4) ? 1 : -1; if (s < 0) N = N.map(q => [-q[0], -q[1]]);
    const n = p.length, hr = new Array(n), hw = new Array(n), kind = new Array(n), raw = new Array(n), seen = new Array(n).fill('');
    for (let i = 0; i < n; i++) {
      const [x, z] = p[i], [nx, nz] = N[i], out0 = cls.at(x - nx * 0.45, z - nz * 0.45), in0 = cls.at(x + nx * 0.45, z + nz * 0.45);
      // Edges that face brick, water or open ground are not street curbs.
      kind[i] = W.near(x, z, 0.35).tag ? 'wall' : out0 === CLS.ROAD && in0 !== CLS.ROAD ? 'curb' : out0 === CLS.BRICK ? 'brick' : 'none';
      const r = ground(out0 === CLS.BRICK ? CLS.BRICK : CLS.ROAD, x - nx * 0.35, z - nz * 0.35); hr[i] = r[0] + (r[1] * nx + r[2] * nz) * 0.35;
      if (heroMargin(x, z) > 4 && kind[i] === 'curb') { const w = ground(in0 === CLS.LOT ? CLS.LOT : CLS.WALK, x + nx * 0.4, z + nz * 0.4); hw[i] = w[0] - (w[1] * nx + w[2] * nz) * 0.4; raw[i] = clamp(hw[i] - hr[i], -0.05, 0.3); seen[i] = parked(x, z, nx, nz, hr[i]); } else { hw[i] = null; raw[i] = 0.15; }
    }
    const hrS = smoothValues(hr, 1.0, true), st = smoothValues(raw, 1.2, true), cut = driveways(st, seen, ds), broad = smoothValues(st.map((v, i) => cut[i] ? 0.15 : clamp(v, 0.11, 0.19)), 8, true);
    // Corner ramps where a crossing meets this curb.
    const ramp = new Array(n).fill(0), pads = [], tiles = {}, w = Math.round(0.7 / ds), dip = i => { for (let k = -w; k <= w; k++) ramp[(i + k + n) % n] = 1; };
    for (const q of SEEN) { let bi = -1, bd = 3.0; for (let i = 0; i < n; i++) if (kind[i] === 'curb') { const d = dist(p[i], q.p); if (d < bd) { bd = d; bi = i; } } if (bi < 0 || (q.d ?? 9) <= bd) continue; q.d = bd; if (q.at) { const [t, i] = q.at; delete t[i]; } q.at = [tiles, bi]; tiles[bi] = q; }
    for (const c of crossings) for (const e of [[c.p[0], c.p[1]], [c.p.at(-1), c.p.at(-2)]]) {
      const [end, inner] = e; let bi = -1, bd = 5; for (let i = 0; i < n; i++) if (kind[i] === 'curb') { const d = Math.min(dist(p[i], end), dist(p[i], [(end[0] + inner[0]) / 2, (end[1] + inner[1]) / 2]) + 1.5); if (d < bd) { bd = d; bi = i; } }
      if (bi < 0) continue; if (heroMargin(p[bi][0], p[bi][1]) > 3) { if (SEEN.some(q => dist(q.p, p[bi]) < 3.4)) continue; let low = 1; for (let k = -2 * w; k <= 2 * w; k++) low = Math.min(low, st[(bi + k + n) % n]); if (low < 0.07) dip(bi); continue; } dip(bi); pads.push(bi); // in the surveyed area only what the scan shows
    }
    for (const i of Object.keys(tiles)) { dip(+i); pads.push(+i); }
    const target = broad.map((v, i) => ramp[i] ? 0.012 : cut[i] ? 0.028 : v), wing = Math.max(1, Math.round(0.45 / ds)), step = smoothValues(target, wing * 0.75, true);
    const rec = { p, N, hr: hrS, hw, step, cut, ramp, kind, seen, ds, hero, pads, tiles, block: b, top: hrS.map((h, i) => h + step[i]) };
    out.push(rec); for (let i = 0; i < n; i++) seg.add(p[i], p[(i + 1) % n], { r: rec, i });
  }
  log('curb lines', out.length, 'points', out.reduce((a, r) => a + r.p.length, 0), 'driveway metres', Math.round(out.reduce((a, r) => a + (r.hero ? r.cut.filter(Boolean).length * r.ds : 0), 0)));
  return { list: out, seg };
}
// Interpolated curb data at the closest point of the closest curb.
export function curbAt(seg, x, z, max) {
  const q = seg.near(x, z, max); if (!q.tag) return null;
  const { r, i } = q.tag, k = (i + 1) % r.p.length, a = r.p[i], b = r.p[k], dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz, t = l ? clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1) : 0, mix = v => v[i] * (1 - t) + v[k] * t;
  return { d: q.d, r, i, t, hr: mix(r.hr), top: mix(r.top), step: mix(r.step), hw: r.hw[i] != null && r.hw[k] != null ? mix(r.hw) : null, kind: r.kind[i], cut: r.cut[i] };
}
