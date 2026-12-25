// Retaining walls and parapets of the home area. home-streets.mjs says roughly where they run; the laser scan moves each line onto its wall and gives the heights on both sides.
//   node tools/bake/home-walls.mjs   -> data/work/home-walls.json: [{ id, wide, traced: [[x, z]...], line: [[x, z, foot, up, top, slope below, slope above]...], pieces: [[from, to]...] }]
// Points every 0.5 m, the upper level on the right of the line. Run it before layout.mjs is used (setback, ground, streets, trees).
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { WORK } from '../data/lib.mjs'; import { lidar } from '../build/geo.mjs'; import { HERO, Segments, clamp, dist, inPoly, project, resample } from './lib.mjs';
const FILE = path.join(WORK, 'home-walls.json'), DS = 0.5;
export const homeWalls = () => fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE)) : [];

const med = l => { const s = l.filter(v => v > -50).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
const soft = (l, w) => l.map((_, i) => { let s = 0, c = 0; for (let j = Math.max(0, i - Math.ceil(w * 3)); j <= Math.min(l.length - 1, i + Math.ceil(w * 3)); j++) { if (!Number.isFinite(l[j])) continue; const g = Math.exp(-((j - i) ** 2) / (2 * w * w)); s += l[j] * g; c += g; } return c ? s / c : NaN; });
const mid = (l, w) => l.map((_, i) => med(l.slice(Math.max(0, i - w), i + w + 1).map(v => v + 100)) - 100);
const whole = l => { const o = l.slice(); for (let i = 0; i < o.length; i++) if (!Number.isFinite(o[i])) { let a = i - 1, b = i + 1; while (a >= 0 && !Number.isFinite(l[a])) a--; while (b < l.length && !Number.isFinite(l[b])) b++; o[i] = a < 0 ? b < l.length ? l[b] : 0 : b >= l.length ? l[a] : l[a] + (l[b] - l[a]) * (i - a) / (b - a); } return o; };
const normal = (p, i, r = 3) => { const a = p[Math.max(0, i - r)], b = p[Math.min(p.length - 1, i + r)], l = dist(a, b) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };
// Straight line through heights beside the wall: median slope of all pairs, then the median height.
const fit = (d, y, most) => { const k = []; for (let i = 0; i < d.length; i++) for (let j = i + 1; j < d.length; j++) if (y[i] > -50 && y[j] > -50 && d[j] - d[i] > 0.35) k.push((y[j] - y[i]) / (d[j] - d[i])); k.sort((a, b) => a - b); const s = clamp(k.length ? k[k.length >> 1] : 0, -most, most); return [med(y.map((v, i) => v - s * d[i])), s]; };
const bent = (p, tol) => { const keep = new Set([0, p.length - 1]), cut = (a, b) => { let m = 0, w = -1; const l = dist(p[a], p[b]) || 1; for (let i = a + 1; i < b; i++) { const e = Math.abs((p[b][0] - p[a][0]) * (p[i][1] - p[a][1]) - (p[b][1] - p[a][1]) * (p[i][0] - p[a][0])) / l; if (e > m) { m = e; w = i; } } if (m > tol) { keep.add(w); cut(a, w); cut(w, b); } }; cut(0, p.length - 1); return [...keep].sort((a, b) => a - b).map(i => p[i]); };

async function measure() {
  const { WALLS } = await import('./home-streets.mjs'), { terrainOf } = await import('./ground/read.mjs'), G = lidar('hero', 'ground.f32'), U = lidar('hero', 'top.f32'), F = terrainOf('J3', { raw: true }), inn = (x, z) => x > HERO[0] + 1 && x < HERO[2] - 1 && z > HERO[1] + 1 && z < HERO[3] - 1, gy = (x, z) => inn(x, z) ? G.at(x, z) : F.at(x, z), ty = (x, z) => inn(x, z) ? U.at(x, z) : NaN, out = [];
  for (const w of WALLS) {
    const p = resample(w.line, DS), along = [-0.6, -0.3, 0, 0.3, 0.6], look = (q, n, d, f) => med(along.map(o => f(q[0] + n[0] * d - n[1] * -o, q[1] + n[1] * d + n[0] * -o))), seek = w.rail ? 0.8 : 1.6, D = Array.from({ length: Math.round(seek * 20) + 1 }, (_, i) => -seek + i * 0.1), [cl, cu] = w.near ?? [0.6, 0.75], tall = w.tall ?? [w.rail * 0.5, w.rail * 1.5];
    // ---- where the wall stands: the ridge of its parapet, or half way up the step in the ground
    const off = p.map((q, i) => {
      const n = normal(p, i), up = med([0, 0.3, 0.6, 0.9, 1.2].map(d => look(q, n, cu + 0.4 + d, gy)));
      if (w.rail) { let best = NaN; const t = D.map(d => look(q, n, d, ty) - up); for (let a = 0; a < D.length; a++) { if (!(t[a] > tall[0] && t[a] < tall[1])) continue; let b = a; while (b + 1 < D.length && t[b + 1] > tall[0] && t[b + 1] < tall[1]) b++; const c = (D[a] + D[b]) / 2, l = D[b] - D[a]; if (l > 0.15 && l < 1.5 && (!(Math.abs(best) < Math.abs(c)))) best = c; a = b; } return best; }
      const lo = med([-2.4, -2.1, -1.8, -1.5, -1.2].map(d => look(q, n, d, gy))); if (!(up - lo > 0.3)) return NaN; const half = lo + Math.min((up - lo) * 0.5, 0.9); for (const d of D) if (look(q, n, d, gy) >= half) return d + w.wide / 2 - 0.05; return NaN; });
    if (process.argv.includes(w.id)) for (let i = 0; i < p.length; i += 2) { const n = normal(p, i), up = med([0, 0.3, 0.6, 0.9, 1.2].map(d => look(p[i], n, cu + 0.4 + d, gy))); console.log('  ', p[i].map(v => v.toFixed(1)).join().padEnd(15), off[i].toFixed(2).padStart(6), [-1.6, -1.4, -1.2, -1, -0.8, -0.6, -0.4, -0.2, 0, 0.2, 0.4, 0.6, 0.8].map(d => (look(p[i], n, d, ty) - up).toFixed(1).padStart(5)).join('')); }
    const o1 = w.fixed ? off.map(() => 0) : soft(whole(mid(off, 4)), 2), line = resample(bent(p.map((q, i) => { const n = normal(p, i); return [q[0] + n[0] * o1[i], q[1] + n[1] * o1[i]]; }), 0.07), DS);
    // ---- heights on both sides, free of the ramp the survey draws between them. deck: paved up to the wall, but the bare earth of the survey slides down from up to that many metres away; there the highest returns count, unless a tree or a car stands on them
    const paved = (q, n, look, w) => { const d = [0.7, 1.1, 1.5, 1.9, 2.3, 2.7, 3.1, 3.5], ref = med([0.3, 0.7, 1.1, 1.5].map(e => look(q, n, w.deck + e, gy))); return fit(d, d.map(e => { const y = look(q, n, e, ty); return Math.abs(y - ref) < 0.75 ? y : NaN; }), w.steep?.[1] ?? 0.9); };
    const rows = line.map((q, i) => { const n = normal(line, i), far = !inn(...q), ds = c => (far ? [1.4, 1.8, 2.2, 2.6, 3, 3.4] : [0, 0.2, 0.4, 0.65, 0.95, 1.25, 1.55].map(d => c + d)), [foot, sl] = fit(ds(cl), ds(cl).map(d => look(q, n, -d, gy)), w.steep?.[0] ?? 0.9), [up, sh] = w.deck ? paved(q, n, look, w) : fit(ds(cu), ds(cu).map(d => look(q, n, d, gy)), w.steep?.[1] ?? 0.9), t = Math.max(...[-0.2, 0, 0.2].map(d => look(q, n, d, ty)).filter(Number.isFinite)) - up; return { foot: foot + sl * w.wide / 2, up: up + sh * w.wide / 2, sl, sh, t }; });
    const even = (k, a = 4, b = 3) => soft(whole(mid(rows.map(r => r[k]), a)), b), up = even('up'), foot = (w.straight ? (f => f.map((_, i) => { const m = Math.min(4, f.length >> 1), a = mid(f.slice(0, m), 9)[0], b = mid(f.slice(-m), 9)[0]; return a + (b - a) * i / (f.length - 1); }))(even('foot')) : even('foot')).map((v, i) => Math.min(v, up[i])), sl = even('sl', 6, 4), sh = even('sh', 6, 4), rise = w.rail ? soft(whole(mid(rows.map(r => r.t > tall[0] && r.t < tall[1] ? r.t : NaN), 8)), 5) : null;
    const l2 = line.map((q, i) => [q[0], q[1], foot[i], up[i], Math.max(up[i], foot[i]) + (rise ? rise[i] : w.lip), sl[i], sh[i]].map(v => Math.round(v * 1000) / 1000)), gone = (w.open ?? []).map(g => { const s = project(line, g[0], g[1]); return [(s.i + s.t) - g[2] / 2 / DS, (s.i + s.t) + g[2] / 2 / DS]; }), pieces = []; let from = 0; for (const [a, b] of gone.sort((x, y) => x[0] - y[0])) { pieces.push([from, Math.round(a)]); from = Math.round(b); } pieces.push([from, l2.length - 1]);
    out.push({ id: w.id, wide: w.wide, ...(w.deck ? { deck: w.deck } : {}), snap: w.snap ?? 0, look: w.look ?? 1, traced: p.map(q => q.map(v => Math.round(v * 1000) / 1000)), line: l2, pieces: pieces.filter(([a, b]) => b - a > 1) });
    console.log(w.id.padEnd(12), (l2.length * DS).toFixed(0).padStart(4) + ' m', 'moved', Math.min(...o1).toFixed(2), '...', Math.max(...o1).toFixed(2), 'seen', off.filter(Number.isFinite).length + '/' + off.length); for (let i = 0; i < l2.length; i += 10) console.log('   ', l2[i].slice(0, 2).map(v => v.toFixed(1)).join().padEnd(15), 'moved', o1[Math.min(i, o1.length - 1)].toFixed(2).padStart(5), 'foot', l2[i][2].toFixed(2), 'up', (l2[i][3] - l2[i][2]).toFixed(2).padStart(5), 'top', (l2[i][4] - l2[i][3]).toFixed(2).padStart(5), 'slopes', l2[i][5].toFixed(2), l2[i][6].toFixed(2));
  }
  fs.writeFileSync(FILE, JSON.stringify(out)); console.log('walls', out.length);
}

// ---- for the builders
// Lines of all walls as segments, tag { w, i }; pieces only where a wall stands (openings left out).
export function wallSegments(walls = homeWalls(), { all = false } = {}) { const S = new Segments(3); for (const w of walls) for (const [a, b] of all ? [[0, w.line.length - 1]] : w.pieces) for (let i = a; i < b; i++) S.add(w.line[i], w.line[i + 1], { w, i }); return S; }
export const on = (q, x, z) => { const a = q.a, b = q.b, dx = b[0] - a[0], dz = b[1] - a[1], l = dx * dx + dz * dz || 1, t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l, 0, 1), at = k => a[k] + (b[k] - a[k]) * t; return { t, s: (q.tag.i + t) * DS, side: Math.sign((x - a[0]) * -dz + (z - a[1]) * dx), foot: at(2), up: at(3), top: at(4), sl: at(5), sh: at(6) }; };
// Outline of the flat top of every standing piece: [{ w, ring, box, from, to }]
export function wallTops(walls = homeWalls()) {
  const out = []; for (const w of walls) for (const [a, b] of w.pieces) { const L = [], R = [], p = w.line; for (let i = a; i <= b; i++) { const n = normal(p.slice(a, b + 1), i - a, 1), h = w.wide / 2; L.push([p[i][0] - n[0] * h, p[i][1] - n[1] * h]); R.push([p[i][0] + n[0] * h, p[i][1] + n[1] * h]); } const ring = [...L, [p[b][0], p[b][1]], ...R.reverse(), [p[a][0], p[a][1]]], xs = ring.map(q => q[0]), zs = ring.map(q => q[1]); out.push({ w, ring, from: a, to: b, box: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)] }); } return out;
}
export const onTop = (tops, x, z) => tops.find(o => x >= o.box[0] && x <= o.box[2] && z >= o.box[1] && z <= o.box[3] && inPoly(o.ring, x, z));
// Upright steps in a height grid instead of ramps.
export function burn(T, walls = homeWalls(), reach = T.res < 0.5 ? 1.4 : 2.2) {
  const S = wallSegments(walls, { all: true }); let n = 0; const v = T.v; for (const w of walls) { const xs = w.line.map(q => q[0]), zs = w.line.map(q => q[1]); const r = Math.max(reach, w.deck ?? 0, w.straight ?? 0); w.box = [Math.min(...xs) - r, Math.min(...zs) - r, Math.max(...xs) + r, Math.max(...zs) + r]; }
  const done = new Set(); for (const w of walls) for (let k = Math.max(0, Math.floor((w.box[1] - T.z0) / T.res)); k <= Math.min(T.H - 1, (w.box[3] - T.z0) / T.res); k++) for (let i = Math.max(0, Math.floor((w.box[0] - T.x0) / T.res)); i <= Math.min(T.W - 1, (w.box[2] - T.x0) / T.res); i++) {
    const o = k * T.W + i, x = T.x0 + (i + 0.5) * T.res, z = T.z0 + (k + 0.5) * T.res; if (done.has(o)) continue; const q = S.near(x, z, Math.max(reach, w.deck ?? 0, w.straight ?? 0)); if (!q.tag) continue; const e = on(q, x, z); if (q.d > reach && !(e.side > 0 && q.d < (q.tag.w.deck ?? 0)) && !(e.side < 0 && q.d < (q.tag.w.straight ?? 0))) continue; const open = !q.tag.w.pieces.some(([a, b]) => q.tag.i + e.t >= a && q.tag.i + e.t <= b); if (open || (e.t <= 0 || e.t >= 1) && q.d > 0.3 && (q.tag.i === 0 || q.tag.i === q.tag.w.line.length - 2)) continue; done.add(o); const h = e.side < 0 ? e.foot + e.sl * q.d : e.up + e.sh * q.d;
    if (e.side < 0 ? v[o] > h + 0.03 : v[o] < h - 0.03) { v[o] = h; n++; }
  }
  return n;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) measure(); // not awaited: home-streets.mjs imports this file
