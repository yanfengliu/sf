// The way to every front door. Where the photograph shows only plants between a door and the sidewalk, or nothing because a tree hides the ground, people still walk there:
// a paved path as wide as the steps, straight from the sidewalk to the wall, or along the steps that climb the bank (../ground/lotwalls.mjs).
//   doorways({ at, id, house, kindAt }, { doors, flights, look, plain, bearing }) -> { ways: [{ x, z, dx, dz, long, half, look }], say }   x, z at the door, dx, dz the way out
import { PLACE } from '../../../src/world/ground/facts.js'; import { FENCE, FINE, SOFT } from '../../../src/world/ground/yards.js';
import { Segments } from '../lib.mjs';
const STEP = 0.3, FAR = 15, rnd = (a, b, n) => { let h = Math.imul(Math.round(a * 10) + 7919 * n, 2654435761) ^ Math.imul(Math.round(b * 10) + 104729, 1597334677); h ^= h >>> 15; h = Math.imul(h, 2246822519); return ((h ^ h >>> 13) >>> 0) / 4294967296; };

export function doorways({ at, id, house, kindAt }, { doors, flights, look, plain, bearing }) {
  const ways = [], say = { doors: 0, paths: 0, blocked: 0, far: 0 }, C = 16, grid = new Map(), cell = (x, z) => Math.floor(z / C) * 65536 + Math.floor(x / C); for (const f of flights) { const k = cell(...f[1]), l = grid.get(k); if (l) l.push(f); else grid.set(k, [f]); }
  for (const [x, z, ox, oz] of doors) {
    if (at(x, z) < 0 && at(x + ox * 6, z + oz * 6) < 0) continue; say.doors++; let p = [x, z], d = [ox, oz], half = 0.56 + 0.16 * rnd(x, z, 1);
    for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) for (const [a, b] of grid.get(cell(x + i * C, z + k * C)) ?? []) { const l = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, e = [(a[0] - b[0]) / l, (a[1] - b[1]) / l], u = (x - b[0]) * e[0] + (z - b[1]) * e[1]; if (u < -6 || u > 0.6 || e[0] * ox + e[1] * oz < 0.6 || Math.abs((x - b[0]) * -e[1] + (z - b[1]) * e[0]) > 0.45) continue; d = e; p = [b[0] + e[0] * u, b[1] + e[1] * u]; half = 0.65; }
    let to = -1, soft = 0, out = false; for (let t = 0.35; t < FAR; t += STEP) { const u = p[0] + d[0] * t, v = p[1] + d[1] * t, k = kindAt(u, v); if (k === PLACE.WALK || k === PLACE.ROAD || k === PLACE.APRON) { to = t; break; } const o = at(u, v); if (o < 0) continue; if (house[o]) { if (out || t > 2.4) { to = -2; break; } continue; /* the porch */ } out = true; if (id[o] >= SOFT) soft++; }
    if (to === -2) { say.blocked++; continue; } if (to < 0) { say.far++; continue; } if (to < 0.9 || soft < 2) continue;
    const r = rnd(x, z, 2), s = 0.80 + 0.45 * rnd(x, z, 3), stone = r < 0.74 ? 'concrete' : r < 0.87 ? 'brick' : r < 0.94 ? 'slate' : 'tile', col = r > 0.66 && r < 0.74 ? [0.262, 0.138, 0.104] /* painted red, as steps often are here */ : plain[stone].map(v => v * s);
    say.paths++; ways.push({ x: p[0], z: p[1], dx: d[0], dz: d[1], long: Math.min(21, to + 1.1) /* the ground cuts it off at the sidewalk's edge */, half, look: look(stone, col, { turn: bearing(p, d) }) });
  }
  return { ways, say };
}

// Fences leave a gap where somebody goes through: open where steps begin, with a gate in it where a path leads to a door behind boards.
//   gaps(runs, through, GATE, wood) with through = [{ a, b, r, gate }]
export function gaps(runs, through, GATE, wood) {
  const C = 16, grid = new Map(), out = []; for (const f of through) for (let k = Math.floor((Math.min(f.a[1], f.b[1]) - 2) / C); k <= Math.floor((Math.max(f.a[1], f.b[1]) + 2) / C); k++) for (let i = Math.floor((Math.min(f.a[0], f.b[0]) - 2) / C); i <= Math.floor((Math.max(f.a[0], f.b[0]) + 2) / C); i++) { const key = k * 65536 + i, l = grid.get(key); if (l) l.push(f); else grid.set(key, [f]); }
  const on = p => (grid.get(Math.floor(p[1] / C) * 65536 + Math.floor(p[0] / C)) ?? []).find(f => { const dx = f.b[0] - f.a[0], dz = f.b[1] - f.a[1], t = Math.max(0, Math.min(1, ((p[0] - f.a[0]) * dx + (p[1] - f.a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(p[0] - f.a[0] - dx * t, p[1] - f.a[1] - dz * t) < f.r; }); let gates = 0;
  for (const r of runs) { const L = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), n = Math.max(1, Math.ceil(L / 0.15)), P = t => [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1] + (r.b[1] - r.a[1]) * t], hit = Array.from({ length: n + 1 }, (_, k) => on(P(k / n))); if (!hit.some(Boolean)) { out.push(r); continue; }
    for (let k = 0; k <= n;) { let e = k; if (hit[k]) { while (e < n && hit[e + 1]) e++; const a = Math.max(0, k - 1), b = Math.min(n, e + 1), l = (b - a) / n * L; if (k && e < n && l > 0.9 && l < 2.4 && r.high > 1.2 && wood(r.kind) && hit.slice(k, e + 1).every(f => f.gate)) { out.push({ ...r, kind: GATE, a: P(a / n), b: P(b / n) }); gates++; } } else { while (e < n && !hit[e + 1]) e++; if ((e - k) / n * L > 0.4) out.push({ ...r, a: P(k / n), b: P(e / n) }); } k = e + 1; } }
  return { runs: out, gates };
}

// The path finder only lays paving on soft ground. A lot line can
// cross a front stair on hard ground too. Work in the final rounded
// coordinates so the opening survives the same way on both sheets.
export function clearEntries({ fa, fk }, [x0, z0], doors) {
  if (!fa.array.length || !doors?.length) return 0;
  const fences = new Segments(8), cuts = new Map(), a = fa.array, k = fk.array;
  const point = i => [x0 + a[i] / FINE, z0 + a[i + 1] / FINE];
  for (let j = 0; j < k.length; j += 4) {
    if (k[j] === FENCE.BOARDS || k[j] === FENCE.LATTICE) fences.add(point(j), point(j + 2), j);
  }
  for (const [x, z, u, v, garage, width = 0.95] of doors) {
    if (garage) continue;
    for (const { a: A, b: B, tag } of fences.around(x, z, 3.2)) {
      const dx = B[0] - A[0], dz = B[1] - A[1];
      const d = (A[0] - x) * u + (A[1] - z) * v, h = (A[1] - z) * u - (A[0] - x) * v;
      const along = dx * u + dz * v, side = dz * u - dx * v;
      // Require an obstruction right in the approach. A fence beside
      // the steps can stay. Once blocked, clear the shoulders too.
      const half = Math.min(1.4, Math.max(0.98, width / 2 + 0.23));
      let start = 0, end = 1;
      const clip = (p, t, lo, hi) => {
        if (Math.abs(t) < 1e-8) return p >= lo && p <= hi;
        const l = (lo - p) / t, r = (hi - p) / t;
        start = Math.max(start, Math.min(l, r));
        end = Math.min(end, Math.max(l, r));
        return start < end;
      };
      if (!clip(d, along, -0.08, 2.6)) continue;
      const left = h + side * start, right = h + side * end;
      if (Math.min(left, right) > 0.5 || Math.max(left, right) < -0.5) continue;
      start = 0; end = 1;
      if (!clip(d, along, -0.14, 2.7) || !clip(h, side, -half, half)) continue;
      if (!cuts.has(tag)) cuts.set(tag, []);
      cuts.get(tag).push([start, end]);
    }
  }
  if (!cuts.size) return 0;
  const runs = [], styles = [];
  for (let i = 0; i < k.length; i += 4) {
    const dx = a[i + 2] - a[i], dz = a[i + 3] - a[i + 1];
    const keep = (from, to) => {
      if (cuts.has(i) && (to - from) * Math.hypot(dx, dz) < 0.42 * FINE) return;
      for (const t of [from, to]) runs.push(Math.round(a[i] + t * dx), Math.round(a[i + 1] + t * dz));
      styles.push(k[i], k[i + 1], k[i + 2], k[i + 3]);
    };
    let from = 0;
    for (const [s, e] of cuts.get(i)?.sort((l, r) => l[0] - r[0]) ?? []) {
      if (s > from) keep(from, s);
      from = Math.max(from, e);
    }
    if (from < 1) keep(from, 1);
  }
  fa.array = Uint16Array.from(runs);
  fk.array = Uint8Array.from(styles);
  return cuts.size;
}
