// Where the city's maps lie against the laser scan. Every public map went through a datum conversion of its own, so each is measured by itself; the results are SHIFT in kit.mjs and the table in docs/work/data.md.
//   node tools/data/offsets.mjs roofs [grid ...]     building outlines slid over the edges of roofs in data/work/lidar/<grid>.top.f32
//   node tools/data/offsets.mjs curbs [grid ...]     the city's curb lines and the digital curb slid over the steps in <grid>.ground.f32
//   node tools/data/offsets.mjs lots                 lot lines against house walls, by region
//   node tools/data/offsets.mjs streets              centre lines, curbs, lots and the digital curb against each other: on average a street is the same on both sides of its middle
import fs from 'node:fs'; import path from 'node:path'; import { RAW, WORK } from './lib.mjs'; import { lines, polygons, area2, boxOfShape, read, SETS } from './kit.mjs'; import { sheetAt } from '../../src/world/sheets.js';
const NONE = [0, 0], pages = d => fs.readdirSync(path.join(RAW, d)).filter(f => /^\d+\.json$/.test(f)).flatMap(f => read(path.join(RAW, d, f)));
const [what, ...rest] = process.argv.slice(2);
if (what === 'roofs') {
  const dir = path.join(WORK, 'lidar'), names = rest.length ? rest : fs.readdirSync(dir).filter(f => f.endsWith('.grid.json')).map(f => f.slice(0, -10)), foot = pages('datasf/footprints').flatMap(f => polygons(f.shape, NONE).map(p => p[0])).map(r => ({ r, b: boxOfShape(r) }));
  const file = path.join(SETS, 'osm-buildings.json'), osm = fs.existsSync(file) ? read(file).map(r => ({ r, b: boxOfShape(r) })) : [];
  for (const n of names) {
    const g = read(path.join(dir, n + '.grid.json')), buf = fs.readFileSync(path.join(dir, n + '.top.f32')), v = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), { W, H, x0, z0, res } = g, e = new Float32Array(W * H);
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; e[i] = Math.min(4, Math.hypot(v[i + 1] - v[i - 1], v[i + W] - v[i - W])); }
    for (const [kind, list] of [['city outlines', foot], ['OpenStreetMap', osm]]) {
      const s = []; for (const { r, b } of list) if (b[0] > g.x0 + 4 && b[1] > g.z0 + 4 && b[2] < g.x1 - 4 && b[3] < g.z1 - 4) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [ax, az] = r[j], [bx, bz] = r[i], l = Math.hypot(bx - ax, bz - az); if (l < 2) continue; for (let t = 0.5; t < l; t += 0.5) s.push(ax + (bx - ax) * t / l, az + (bz - az) * t / l); } if (s.length < 2000) continue;
      const step = s.length > 160000 ? 4 : 2, score = (dx, dz) => { let q = 0; for (let i = 0; i < s.length; i += step) { const x = Math.floor((s[i] + dx - x0) / res), z = Math.floor((s[i + 1] + dz - z0) / res); q += e[z * W + x]; } return q / (s.length / step); };
      let best = -1, at = NONE; for (let dz = -3; dz <= 3; dz += 0.25) for (let dx = -3; dx <= 3; dx += 0.25) { const q = score(dx, dz); if (q > best) { best = q; at = [dx, dz]; } } // then finer, by the centre of the peak
      let sw = 0, sx = 0, sz = 0; for (let dz = -0.75; dz <= 0.75; dz += 0.125) for (let dx = -0.75; dx <= 0.75; dx += 0.125) { const q = Math.max(0, score(at[0] + dx, at[1] + dz) - best * 0.86); sw += q; sx += q * (at[0] + dx); sz += q * (at[1] + dz); }
      console.log(n.padEnd(16), kind.padEnd(14), String(s.length / 2).padStart(7), 'places on walls; must move', (sx / sw).toFixed(2).padStart(6), 'east', (sz / sw).toFixed(2).padStart(6), 'south; edge under them', score(0, 0).toFixed(2), '->', best.toFixed(2));
    }
  }
}
if (what === 'lots') {
  const cell = 16, grid = new Map(), key = (x, z) => Math.floor(x / cell) * 100003 + Math.floor(z / cell), seen = new Set(), regions = { west: /^[B-F][5-8]$/, north: /^[G-L][1-4]$/, middle: /^[H-K][5-8]$/, south: /^[C-K]1[0-2]$/, east: /^[L-O]([7-9]|1\d)$/, all: /./ }, acc = Object.fromEntries(Object.keys(regions).map(k => [k, []]));
  for (const l of pages('datasf/lots')) { if (!l.shape || seen.has(l.mapblklot)) continue; seen.add(l.mapblklot); for (const p of polygons(l.shape, NONE)) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[j], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 12) continue; for (let t = 0; t <= L; t += cell / 2) { const k = key(a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L), q = grid.get(k); if (!q) grid.set(k, [[a, b, L]]); else q.push([a, b, L]); } } }
  for (const f of pages('datasf/footprints')) for (const p of polygons(f.shape, NONE)) { const r = p[0]; if (Math.abs(area2(r)) < 60) continue; for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[j], b = r[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 6) continue; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L, near = new Set(); let best = null, bd = 2; for (let dx = -8; dx <= 8; dx += 8) for (let dz = -8; dz <= 8; dz += 8) for (const e of grid.get(key(m[0] + dx, m[1] + dz)) ?? []) near.add(e);
    for (const e of near) { const vx = (e[1][0] - e[0][0]) / e[2], vz = (e[1][1] - e[0][1]) / e[2]; if (Math.abs(ux * vz - uz * vx) > 0.02) continue; const t = (m[0] - e[0][0]) * vx + (m[1] - e[0][1]) * vz; if (t < -1 || t > e[2] + 1) continue; const d = (e[0][0] - m[0]) * -vz + (e[0][1] - m[1]) * vx; if (Math.abs(d) < bd) { bd = Math.abs(d); best = [-vz, vx, d]; } }
    if (best) { const s = sheetAt(m[0], m[1]); if (s) for (const k in regions) if (regions[k].test(s)) acc[k].push(best); }
  } }
  // Walls stand on both sides of a line, so the shift that brings most of them onto lines is found by weighing near ones most.
  for (const [k, l] of Object.entries(acc)) { let sx = 0, sz = 0; for (let it = 0; it < 30; it++) { let a = 0, b = 0, c = 0, p = 0, q = 0; const w0 = it < 10 ? 0.5 : 0.18; for (const [nx, nz, d] of l) { const e = d - nx * sx - nz * sz, w = Math.exp(-e * e / (2 * w0 * w0)); a += w * nx * nx; b += w * nx * nz; c += w * nz * nz; p += w * nx * e; q += w * nz * e; } const D = a * c - b * b; sx += (p * c - q * b) / D; sz += (a * q - b * p) / D; } const mid = x => x.sort((a, b) => a - b)[x.length >> 1]; console.log(k.padEnd(8), l.length, 'walls; the lots lie', sx.toFixed(2), 'east', sz.toFixed(2), 'south of the outlines; median distance', mid(l.map(q => Math.abs(q[2]))).toFixed(2), '->', mid(l.map(([nx, nz, d]) => Math.abs(d - nx * sx - nz * sz))).toFixed(2)); }
}
if (what === 'streets') {
  const cell = 16, index = () => new Map(), file = (m, a, b) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); let last = null; for (let t = 0; ; t += 4) { const u = Math.min(1, L ? t / L : 1), k = Math.floor((a[0] + (b[0] - a[0]) * u) / cell) * 100003 + Math.floor((a[1] + (b[1] - a[1]) * u) / cell); if (k !== last) { const q = m.get(k); if (!q) m.set(k, [[a, b]]); else q.push([a, b]); last = k; } if (u >= 1) break; } };
  // the first line met from p in direction n, no farther than `far`
  const meet = (m, p, n, far) => { let best = far; const seen = new Set(); for (let t = 0; t <= far + 2; t += 4) for (const [dx, dz] of [[0, 0], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const k = Math.floor((p[0] + n[0] * t + dx) / cell) * 100003 + Math.floor((p[1] + n[1] * t + dz) / cell); if (seen.has(k)) continue; seen.add(k); for (const [a, b] of m.get(k) ?? []) { const ex = b[0] - a[0], ez = b[1] - a[1], D = n[0] * ez - n[1] * ex; if (Math.abs(D) < 1e-9) continue; const ax = a[0] - p[0], az = a[1] - p[1], s = (ax * ez - az * ex) / D, u = (ax * n[1] - az * n[0]) / D; if (s > 0.5 && u >= 0 && u <= 1 && s < best) best = s; } } return best < far ? best : null; };
  const maps = { lots: index(), curbs: index(), outlines: index(), 'digital curb': index() }, seen = new Set();
  for (const l of pages('datasf/lots')) if (l.shape && !seen.has(l.mapblklot)) { seen.add(l.mapblklot); for (const p of polygons(l.shape, NONE)) for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) file(maps.lots, r[j], r[i]); }
  for (const c of pages('datasf/curbs')) for (const l of lines(c.the_geom ?? c.shape, NONE)) for (let i = 1; i < l.length; i++) file(maps.curbs, l[i - 1], l[i]);
  for (const f of pages('datasf/footprints')) for (const p of polygons(f.shape, NONE)) for (let r = p[0], i = 0, j = r.length - 1; i < r.length; j = i++) file(maps.outlines, r[j], r[i]);
  const zones = new Set(); for (const c of pages('sfgov/curbzones')) if (c.shape && !zones.has(c.curb_zone_id)) { zones.add(c.curb_zone_id); for (const l of lines(c.shape, NONE)) for (let i = 1; i < l.length; i++) file(maps['digital curb'], l[i - 1], l[i]); }
  const found = Object.fromEntries(Object.keys(maps).map(k => [k, []])); let n = 0;
  for (const s of pages('sfgov/streets')) for (const l of lines(s.line, NONE)) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 40) continue; const nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; n++; for (const u of [0.35, 0.5, 0.65]) { const p = [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; for (const k in maps) { const r = meet(maps[k], p, [nx, nz], 24), q = meet(maps[k], p, [-nx, -nz], 24); if (r && q && Math.abs(r - q) < 5) found[k].push([nx, nz, (r - q) / 2, p[0], p[1]]); } } }
  const solve = l => { let sx = 0, sz = 0; for (let it = 0; it < 30; it++) { let a = 0, b = 0, c = 0, p = 0, q = 0; const w0 = it < 10 ? 1 : 0.3; for (const [nx, nz, d] of l) { const e = d - nx * sx - nz * sz, w = Math.exp(-e * e / (2 * w0 * w0)); a += w * nx * nx; b += w * nx * nz; c += w * nz * nz; p += w * nx * e; q += w * nz * e; } const D = a * c - b * b; sx += (p * c - q * b) / D; sz += (a * q - b * p) / D; } return [sx, sz]; };
  console.log(n, 'straight pieces of street'); const part = { west: q => q[3] < -3500, middle: q => q[3] >= -3500 && q[3] < 700, east: q => q[3] >= 700, all: () => true };
  for (const [k, l] of Object.entries(found)) for (const [r, f] of Object.entries(part)) { const m = l.filter(f), [x, z] = solve(m), e = m.map(([nx, nz, d]) => Math.abs(d - nx * x - nz * z)).sort((a, b) => a - b); console.log(k.padEnd(13), r.padEnd(7), String(m.length).padStart(6), 'places; lie', x.toFixed(2).padStart(6), 'east', z.toFixed(2).padStart(6), 'south of the centre lines; median rest', e[e.length >> 1].toFixed(2)); }
}
if (what === 'curbs') {
  const dir = path.join(WORK, 'lidar'), names = rest.length ? rest : fs.readdirSync(dir).filter(f => f.endsWith('.grid.json')).map(f => f.slice(0, -10)), seen = new Set(), sets = { curbs: pages('datasf/curbs').flatMap(c => lines(c.the_geom ?? c.shape, NONE)), 'digital curb': pages('sfgov/curbzones').filter(c => c.shape && !seen.has(c.curb_zone_id) && seen.add(c.curb_zone_id)).flatMap(c => lines(c.shape, NONE)) };
  for (const n of names) {
    const g = read(path.join(dir, n + '.grid.json')), buf = fs.readFileSync(path.join(dir, n + '.ground.f32')), v = new Float32Array(buf.buffer, buf.byteOffset, buf.length / 4), { W, H, x0, z0, res } = g, e = new Float32Array(W * H);
    // a step of 5 to 20 cm that the slope of the street does not explain
    for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) { const i = y * W + x, gx = v[i + 1] - v[i - 1] - (v[i + 4] - v[i - 4]) / 8 * 2, gz = v[i + W] - v[i - W] - (v[i + 4 * W] - v[i - 4 * W]) / 8 * 2, q = Math.hypot(gx, gz); e[i] = q > 0.3 ? 0 : q; }
    for (const [k, list] of Object.entries(sets)) {
      const s = []; for (const l of list) for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let t = 0.25; t < L; t += 0.5) { const x = a[0] + (b[0] - a[0]) * t / L, z = a[1] + (b[1] - a[1]) * t / L; if (x > x0 + 5 && z > z0 + 5 && x < g.x1 - 5 && z < g.z1 - 5) s.push(x, z); } } if (s.length < 1200) continue;
      const step = s.length > 80000 ? 4 : 2, score = (dx, dz) => { let q = 0; for (let i = 0; i < s.length; i += step) q += e[Math.floor((s[i + 1] + dz - z0) / res) * W + Math.floor((s[i] + dx - x0) / res)]; return q / (s.length / step); };
      let best = -1, at = NONE; for (let dz = -2.5; dz <= 2.5; dz += 0.25) for (let dx = -2.5; dx <= 2.5; dx += 0.25) { const q = score(dx, dz); if (q > best) { best = q; at = [dx, dz]; } }
      let sw = 0, sx = 0, sz = 0; for (let dz = -0.75; dz <= 0.75; dz += 0.125) for (let dx = -0.75; dx <= 0.75; dx += 0.125) { const q = Math.max(0, score(at[0] + dx, at[1] + dz) - best * 0.8); sw += q; sx += q * (at[0] + dx); sz += q * (at[1] + dz); }
      console.log(n.padEnd(16), k.padEnd(13), String(s.length / 2).padStart(7), 'places; must move', (sx / sw).toFixed(2).padStart(6), 'east', (sz / sw).toFixed(2).padStart(6), 'south; step under them', (score(0, 0) * 100).toFixed(1), '->', (best * 100).toFixed(1), 'cm');
    }
  }
}
