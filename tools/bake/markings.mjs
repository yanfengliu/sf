// Paint, patches, covers and ramp pads, clipped onto the road and sidewalk surfaces.
import { rng } from '../build/geo.mjs';
import { CLS } from './layout.mjs';
import { heroMargin } from './surface.mjs';
import { EXT, clamp, dist, inBox, inPoly, resample } from './lib.mjs';
import * as SV from './surveyed-marks.mjs';
import { GLYPH } from './glyphs.mjs'; import fs from 'node:fs'; import path from 'node:path'; import { WORK } from '../data/lib.mjs';
const SEEN = JSON.parse(fs.readFileSync(path.join(WORK, 'paint.json'))); // paint found in the lidar's reflectivity, tools/bake/paint.mjs: rules below only fill in outside the area it covers

export const PAINT = { WHITE: 0, YELLOW: 1, BLACK: 2, RUBBER: 3, ON_BRICK: 4 }, COVER = { MANHOLE: 0, VALVE: 1, GRATE: 2, METER: 3, VAULT: 4 };
const cross = (a, b, c, d) => { const r = [b[0] - a[0], b[1] - a[1]], s = [d[0] - c[0], d[1] - c[1]], k = r[0] * s[1] - r[1] * s[0]; if (Math.abs(k) < 1e-9) return null; const t = ((c[0] - a[0]) * s[1] - (c[1] - a[1]) * s[0]) / k, u = ((c[0] - a[0]) * r[1] - (c[1] - a[1]) * r[0]) / k; return t >= 0 && t <= 1 && u >= -0.05 && u <= 1.05 ? [a[0] + r[0] * t, a[1] + r[1] * t] : null; };
export function markings({ S, L, curbs, median, HALF, ways, roadD, walkD, brickD, tileOf, MAT, log, project, lateral }) {
  const R = rng(41), out = { stops: [], crosswalks: [], drains: [], pads: [], covers: [] }; let pieces = 0;
  // poly corners are [x, z, u, v]; size and seed reach the shader for edge wear.
  function put(D, poly, mat, sub, lift, { size = [0, 0], wear = 128, seed = Math.floor(R() * 255), allow = null } = {}) {
    let c = [0, 0]; for (const p of poly) { c[0] += p[0] / poly.length; c[1] += p[1] / poly.length; } const m = tileOf(c[0], c[1]);
    return D.lay(poly, (q, n) => { const id = q.map(p => m.v(p[0], p[1] + lift, p[2], n[0], n[1], n[2], [p[3], p[4], p[5] ?? size[0], size[1]], [mat, sub, wear, seed])); for (let i = 1; i < id.length - 1; i++) m.tri(id[0], id[i], id[i + 1]); pieces++; }, allow);
  }
  const quad = (D, c, d, hl, hw, mat, sub, lift, opt = {}) => { const n = [-d[1], d[0]], P = (a, b) => [c[0] + d[0] * a + n[0] * b, c[1] + d[1] * a + n[1] * b, b, a]; return put(D, [P(-hl, -hw), P(hl, -hw), P(hl, hw), P(-hl, hw)], mat, sub, lift, { size: [hw, hl], ...opt }); };
  const LIFT = { patch: 0.002, cover: 0.004, paint: 0.0035 };
  // A line of paint along a polyline at a sideways offset, broken into short pieces that follow the road.
  function stripe(line, off, w, sub, ok, opt = {}) {
    const p = resample(line, 2); let al = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], l = dist(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], c = [(a[0] + b[0]) / 2 - d[1] * off, (a[1] + b[1]) / 2 + d[0] * off]; al += l; if (!inBox(EXT, c[0], c[1], 2) || (ok && !ok(c[0], c[1], al))) continue; const n = [-d[1], d[0]], hw = w / 2 + 0.02, P = (t, s) => [c[0] + d[0] * t + n[0] * s, c[1] + d[1] * t + n[1] * s, s, al + t]; put(roadD, [P(-l / 2 - 0.02, -hw), P(l / 2 + 0.02, -hw), P(l / 2 + 0.02, hw), P(-l / 2 - 0.02, hw)], MAT.PAINT, sub, LIFT.paint, { size: [w / 2, 1000], seed: 40, ...opt }); }
  }
  const named = ways.filter(w => w.name), wayDir = (w, x, z) => { const q = project(w.p, x, z), a = w.p[q.i], b = w.p[q.i + 1], l = dist(a, b) || 1; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const halfWidth = (x, z, n) => { const f = s => { for (let d = 1.5; d < 14; d += 0.25) if (roadD.height(x + n[0] * d * s, z + n[1] * d * s) == null) return d - 0.125; return 14; }; return [f(1), f(-1)]; };

  // ---- crosswalks
  const walks = [], bars = [];
  for (const c of S.crossings) {
    if (/^(no|unmarked)$/.test(c.mark) || c.p.length < 2) continue; let hit = null, best = 1e9;
    for (const w of named) for (let i = 0; i < w.p.length - 1; i++) for (let k = 0; k < c.p.length - 1; k++) { const q = cross(w.p[i], w.p[i + 1], c.p[k], c.p[k + 1]); if (q) { const m = [(c.p[0][0] + c.p.at(-1)[0]) / 2, (c.p[0][1] + c.p.at(-1)[1]) / 2], d = dist(q, m); if (d < best) { best = d; hit = { q, w }; } } }
    if (!hit || heroMargin(...hit.q) > 0) continue;
    const l = dist(c.p[0], c.p.at(-1)), t = [(c.p.at(-1)[0] - c.p[0][0]) / l, (c.p.at(-1)[1] - c.p[0][1]) / l], d = wayDir(hit.w, hit.q[0], hit.q[1]); const reach = s => { for (let k = 0.5; k < 26; k += 0.25) if (roadD.height(hit.q[0] + t[0] * k * s, hit.q[1] + t[1] * k * s) == null) return k - 0.125; return l / 2; }, r1 = reach(1), r0 = reach(-1);
    walks.push({ q: hit.q, t, d, r0, r1, way: hit.w, half: 1.95, ladder: false }); const near = heroMargin(hit.q[0], hit.q[1]) > -30, lift = near ? LIFT.paint : 0.012, wear = Math.floor(60 + R() * 120);
    if (/lines/.test(c.mark) && !near) { for (const s of [-1.6, 1.6]) { const m = (r1 - r0) / 2; quad(roadD, [hit.q[0] + t[0] * m + d[0] * s, hit.q[1] + t[1] * m + d[1] * s], t, (r0 + r1) / 2 - 0.3, 0.17, MAT.PAINT, PAINT.WHITE, lift, { wear }); } continue; }
    const L = r0 + r1, n = Math.max(2, Math.floor((L - 0.9) / 1.42)), s0 = -r0 + (L - (n - 1) * 1.42) / 2; for (let k = 0; k < n; k++) { const s = s0 + k * 1.42; bars.push({ own: walks.length - 1, c: [hit.q[0] + t[0] * s, hit.q[1] + t[1] * s], d, lift, wear: clamp(wear + Math.floor((R() - 0.5) * 50), 20, 235) }); }
  }
  for (const w of SEEN.walks) { let way = null, bd = 1e9; for (const n of named) { const q = project(n.p, w.q[0], w.q[1]); if (q.d < bd) { bd = q.d; way = n; } } walks.push({ ...w, way, ladder: false }); }
  for (const m of SEEN.marks) { if (m.c === 1 && m.kind !== 'lane' && dist([(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2], [135.95, -79.9]) < 6.4) continue; const l = dist(m.a, m.b); if (l < 0.2) continue; quad(roadD, [(m.a[0] + m.b[0]) / 2, (m.a[1] + m.b[1]) / 2], [(m.b[0] - m.a[0]) / l, (m.b[1] - m.a[1]) / l], l / 2 + (m.kind === 'centre' ? 0.03 : 0), m.w / 2, MAT.PAINT, m.c ? PAINT.YELLOW : PAINT.WHITE, LIFT.paint, { wear: clamp(Math.round(290 - 270 * m.k), 72, 245), ...(m.kind === 'centre' ? { size: [m.w / 2, 1000] } : {}) }); }
  // Where two crosswalks meet at a corner neither has bars in the other's strip.
  const within = (w, c, m) => { const a = c[0] - w.q[0], b = c[1] - w.q[1], s = a * w.t[0] + b * w.t[1]; return Math.abs(a * w.d[0] + b * w.d[1]) < w.half + m && s > -w.r0 && s < w.r1; };
  const onSlab = (x, z, m = 0) => z > -556 && z < 418 && Math.abs(Math.abs(lateral(median, x, z)[0]) - HALF) < 0.82 + m; // nobody repaints the concrete around the rails
  for (const b of bars) if (b.known || !onSlab(b.c[0], b.c[1], 0.12) && !walks.some((w, i) => i !== b.own && Math.abs(w.d[0] * b.d[0] + w.d[1] * b.d[1]) < 0.7 && within(w, b.c, 0.45))) quad(roadD, b.c, b.d, b.h || 1.97, b.w || 0.31, MAT.PAINT, PAINT.WHITE, b.lift, { wear: b.wear });
  for (const w of walks) if (w.ladder) for (const s of [-1, 1]) for (let k = -w.r0 + 0.3; k < w.r1 - 0.2; k += 0.8) { const c = [w.q[0] + w.t[0] * (k + 0.4) + w.d[0] * s * (w.half - 0.07), w.q[1] + w.t[1] * (k + 0.4) + w.d[1] * s * (w.half - 0.07)]; if (onSlab(c[0], c[1], 0.3) || walks.some(o => o !== w && Math.abs(o.d[0] * w.d[0] + o.d[1] * w.d[1]) < 0.7 && within(o, c, 0.1))) continue; quad(roadD, c, w.t, 0.41, 0.075, MAT.PAINT, PAINT.WHITE, LIFT.paint, { wear: 170, size: [0.075, 1000] }); }
  out.crosswalks = walks.map(w => ({ q: w.q, t: w.t, d: w.d, r0: w.r0, r1: w.r1, street: w.way.name }));

  // ---- stop lines and legends
  const cw = (x, z, r = 3) => walks.some(w => { const a = x - w.q[0], b = z - w.q[1]; return Math.abs(a * w.d[0] + b * w.d[1]) < w.half + r && a * w.t[0] + b * w.t[1] > -w.r0 - 1 && a * w.t[0] + b * w.t[1] < w.r1 + 1; });
  const junctions = []; for (let i = 0; i < named.length; i++) for (let j = i + 1; j < named.length; j++) if (named[i].name !== named[j].name) for (let a = 0; a < named[i].p.length - 1; a++) for (let b = 0; b < named[j].p.length - 1; b++) { const q = cross(named[i].p[a], named[i].p[a + 1], named[j].p[b], named[j].p[b + 1]); if (q && inBox(EXT, q[0], q[1]) && !junctions.some(k => dist(k, q) < 4)) junctions.push(q); }
  const inJunction = (x, z, r = 9) => junctions.some(q => dist(q, [x, z]) < r);
  const letters = (word, c, d, w, h, { D = roadD, sub = PAINT.WHITE, wear = 175, lift = 0.0005, gap = 0.12 } = {}) => { const n = [-d[1], d[0]]; const W = (w - gap * (word.length - 1)) / word.length; [...word].forEach((ch, i) => { const u0 = -w / 2 + i * (W + gap); for (const g of GLYPH[ch]) put(D, g.map(([a, b]) => { const u = u0 + a * W, v = (b - 0.5) * h; return [c[0] + n[0] * u + d[0] * v, c[1] + n[1] * u + d[1] * v, 0, 0]; }), MAT.PAINT, sub, LIFT.paint + lift, { size: [9, 9], wear, seed: 90 + i }); }); };
  for (const n of S.nodes) {
    const k = n.t.highway; if (k !== 'stop' && k !== 'traffic_signals') continue; let w = null, bd = 2.5; for (const q of named) { const d = project(q.p, n.p[0], n.p[1]).d; if (d < bd) { bd = d; w = q; } } if (!w) continue;
    let J = null, jd = 30; for (const q of junctions) { const d = dist(q, n.p); if (d < jd) { jd = d; J = q; } } if (!J || jd < 3) continue; let d = wayDir(w, n.p[0], n.p[1]); if (d[0] * (J[0] - n.p[0]) + d[1] * (J[1] - n.p[1]) < 0) d = [-d[0], -d[1]];
    // Set back behind the crosswalk when there is one on this approach.
    let back = jd; for (const c of walks) if (c.way === w || c.way.name === w.name) { const a = [c.q[0] - J[0], c.q[1] - J[1]], s = -(a[0] * d[0] + a[1] * d[1]); if (s > 3 && s < 16) back = s + c.half + 1.25; }
    const c = [J[0] - d[0] * back, J[1] - d[1] * back], q = project(w.p, c[0], c[1]), a = w.p[q.i], b = w.p[q.i + 1], on = [a[0] + (b[0] - a[0]) * q.t, a[1] + (b[1] - a[1]) * q.t], right = [-d[1], d[0]], [hr] = halfWidth(on[0], on[1], right), lo = 0.25, hi = Math.max(1.8, hr - (hr > 5 ? 2.2 : 0.35)), m = (lo + hi) / 2;
    const sc = [on[0] + right[0] * m, on[1] + right[1] * m]; if (heroMargin(sc[0], sc[1]) < -40 || heroMargin(sc[0], sc[1]) > 0) continue; quad(roadD, sc, right, (hi - lo) / 2, 0.16, MAT.PAINT, PAINT.WHITE, LIFT.paint, { wear: Math.floor(90 + R() * 90) }); out.stops.push({ p: sc, d, street: w.name, kind: k });
    if (k === 'stop' && w.name === 'Hyde Street') letters('STOP', [on[0] + right[0] * (HALF + 0.1) - d[0] * 7.5, on[1] + right[1] * (HALF + 0.1) - d[1] * 7.5], d, 2.0, 2.5);
  }

  for (const w of SEEN.words) letters(w.t, w.p, w.d, 2.45, 2.5, { wear: clamp(Math.round(330 - 330 * w.s), 60, 200) });

  // ---- lines along the streets
  const mid = (x, z) => !inJunction(x, z, 9) && !cw(x, z, 0.6), hydeS = median.filter(p => p[1] > -556 && p[1] < 418); // Hyde: two broad ragged yellow lines between the tracks, white line outside the parked cars
  for (const o of [-0.09, 0.09]) stripe(hydeS, o, 0.115, PAINT.YELLOW, mid, { wear: 150, seed: o < 0 ? 40 : 44 });
  for (const s of [1, -1]) { const w = resample(hydeS, 6).map(p => { const q = project(hydeS, p[0], p[1]), a = hydeS[q.i], b = hydeS[Math.min(q.i + 1, hydeS.length - 1)], l = dist(a, b) || 1, n = [-(b[1] - a[1]) / l * s, (b[0] - a[0]) / l * s]; return halfWidth(p[0], p[1], n)[0]; }).filter(v => v > 5 && v < 9).sort((a, b) => a - b), hw = w[w.length >> 1] || 6.2; out.hydeHalf = hw; stripe(hydeS, s * 3.12, 0.11, PAINT.WHITE, mid, { wear: 110 }); }
  for (const w of named) {
    if (w.name === 'Hyde Street' || !w.p.some(p => inBox(EXT, p[0], p[1]))) continue; const busy = /secondary|primary|trunk/.test(w.kind), ter = w.kind === 'tertiary'; if (!busy && !ter) continue; const far = p => heroMargin(p[0], p[1]) < -40;
    const clear = (x, z) => mid(x, z) && heroMargin(x, z) < 0; if (!w.oneway && !(/Columbus/.test(w.name))) for (const o of [-0.13, 0.13]) stripe(w.p, o, 0.11, PAINT.YELLOW, clear, { wear: 95 });
    if (busy) { const n = Math.max(1, Math.round((w.lanes || (w.oneway ? 2 : 4)) / (w.oneway ? 1 : 2))); for (let i = 1; i < n; i++) for (const s of w.oneway ? [1] : [1, -1]) { const o = w.oneway ? (i - n / 2) * 3.2 : s * i * 3.2; stripe(w.p, o, 0.11, PAINT.WHITE, (x, z, al) => clear(x, z) && al % 12 < 4.2, { wear: 90 }); } }
  }

  // ---- what the overhead photographs show at the ends of the crooked block
  for (const t of SV.THRESHOLDS) { const l = dist(t.a, t.b), d = [(t.b[0] - t.a[0]) / l, (t.b[1] - t.a[1]) / l], n = [d[1], -d[0]], s = t.a[0] < 60 ? -1 : 1; quad(roadD, [(t.a[0] + t.b[0]) / 2 + n[0] * s * t.w / 2, (t.a[1] + t.b[1]) / 2 + n[1] * s * t.w / 2], d, l / 2 + 0.3, t.w / 2, MAT.DRIVE, 0, LIFT.patch, {}); }
  for (const g of SV.LEGENDS) {
    const sign = g.kind === 'sign', n = [-g.d[1], g.d[0]]; if (sign) quad(roadD, g.p, g.d, 0.2, 0.92, MAT.PAINT, PAINT.BLACK, LIFT.paint, { wear: 60 });
    letters(g.t, g.p, g.d, g.w, g.h, g.kind === 'ghost' ? { sub: PAINT.BLACK, wear: 150 } : g.kind === 'brick' ? { D: brickD, sub: PAINT.ON_BRICK, wear: 235, lift: 0.001 } : { wear: g.wear ?? (sign ? 60 : 110), lift: sign ? 0.002 : 0.0005, gap: sign ? 0.05 : 0.12 });
    if (sign) for (const s of [-1, 1]) { const at = (u, v) => [g.p[0] + n[0] * u * s + g.d[0] * v, g.p[1] + n[1] * u * s + g.d[1] * v, 0, 0], T = [at(0.66, -0.11), at(0.84, 0), at(0.66, 0.11)]; put(roadD, s > 0 ? T : T.reverse(), MAT.PAINT, PAINT.WHITE, LIFT.paint + 0.002, { size: [9, 9], wear: 60 }); }
  }
  const dash = (a, b, hl, sub, hw, wear) => { const l = dist(a, b) || 1; quad(roadD, a, [(b[0] - a[0]) / l, (b[1] - a[1]) / l], hl, hw, MAT.PAINT, sub, LIFT.paint, { wear }); };
  for (const l of [SV.DASHES, SV.TURN]) l.forEach((p, i) => dash(p, l[i + 1] || [2 * p[0] - l[i - 1][0], 2 * p[1] - l[i - 1][1]], 0.17, PAINT.YELLOW, 0.055, 60)); for (const [c, hl, hw, col] of SV.CREW) quad(roadD, c, [0.1634, 0.9866], hl, hw, MAT.PAINT, col, LIFT.paint + (col === 2 ? 0.0005 : 0.0015), { wear: col === 2 ? 70 : 45 });
  for (const [a, b, w, col] of SV.CREW_LINES) { const l = dist(a, b); quad(roadD, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], [(b[0] - a[0]) / l, (b[1] - a[1]) / l], l / 2, w / 2, MAT.PAINT, col, LIFT.paint + 0.0012, { wear: 45 }); }
  SV.MENDS.forEach(({ sub, p }, k) => { const at = [0]; for (let i = 1; i < p.length; i++) at.push(at[i - 1] + dist(p[i - 1], p[i])); const half = at.at(-1) / 2, side = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = dist(a, b); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }, P = (i, s) => { const [x, z, w] = p[i], n = side(i), h = w + 0.04; return [x + n[0] * h * s, z + n[1] * h * s, h * s, at[i] - half, w]; }; for (let i = 0; i + 1 < p.length; i++) put(roadD, [P(i, -1), P(i + 1, -1), P(i + 1, 1), P(i, 1)], MAT.PATCH, sub, LIFT.patch, { size: [0, half], seed: 31 + k * 40, wear: 0 }); });
  for (const c of SV.LIDS) { quad(roadD, c, [0.1634, 0.9866], 0.43, 0.43, MAT.COVER, COVER.MANHOLE, LIFT.cover, {}); out.covers.push([...c, 0]); }
  for (const [x, z, r, a0, a1, w, k] of SV.SKIDS) { const n = Math.max(6, Math.round((a1 - a0) * r * 6.283 / 0.45)); for (let i = 0; i < n; i++) { const t0 = (a0 + (a1 - a0) * i / n) * 6.2832, t1 = (a0 + (a1 - a0) * (i + 1.04) / n) * 6.2832, hw = w / 2, P = (t, q, s) => [x + Math.cos(t) * q, z + Math.sin(t) * q, s, 0.5], fade = Math.min(1, 6 * Math.min(i + 1, n - i) / n + (a1 - a0 === 1 ? 1 : 0)); put(roadD, [P(t0, r - hw, -hw), P(t0, r + hw, hw), P(t1, r + hw, hw), P(t1, r - hw, -hw)], MAT.PAINT, PAINT.RUBBER, 0.0028, { size: [hw, 1000], wear: Math.round(255 * k * fade), seed: 7 }); } }

  // ---- asphalt repairs and iron covers
  const roads = [...named.filter(w => w.name !== 'Hyde Street' && w.p.some(p => heroMargin(p[0], p[1]) > 0)).map(w => ({ w, hyde: false })), { w: { p: hydeS, name: 'Hyde Street' }, hyde: true }];
  for (const { w, hyde } of roads) {
    const p = resample(w.p, 1).filter(q => heroMargin(q[0], q[1]) > -60 || hyde), at = i => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = dist(a, b) || 1; return [p[i], [(b[0] - a[0]) / l, (b[1] - a[1]) / l]]; }; if (p.length < 8) continue; const hw = 5.4;
    for (let i = 6; i < p.length - 6; i += 7 + Math.floor(R() * 16)) {
      const [c, d] = at(i), n = [-d[1], d[0]], o = hyde ? (R() < 0.5 ? -1 : 1) * (3.2 + R() * (hw - 3.6)) : (R() * 2 - 1) * (hw - 0.6), kind = R(); let hl, hw2; if (kind < 0.38) { hl = 4 + R() * 13; hw2 = 0.32 + R() * 0.35; } else if (kind < 0.75) { hl = 0.6 + R() * 1.8; hw2 = 0.5 + R() * 0.8; } else { hl = 0.45; hw2 = 2 + R() * 2.5; }
      if (heroMargin(...c) > 0) continue; if (hyde) hw2 = Math.min(hw2, Math.abs(o) - 2.55); if (hw2 < 0.2) continue; const steps = Math.max(1, Math.round(hl / 1.5)), sub = Math.floor(R() * 4), seed = Math.floor(R() * 255), wear = Math.floor(R() * 255);
      // Long trenches bend with the street.
      for (let k = 0; k < steps; k++) { const s = -hl + (k + 0.5) * 2 * hl / steps, j = clamp(Math.round(i + s), 0, p.length - 1), [e, f] = at(j), g = [-f[1], f[0]], P = (a, b) => [e[0] + f[0] * a + g[0] * (o + b), e[1] + f[1] * a + g[1] * (o + b), b, s + a], h = hl / steps; put(roadD, [P(-h, -hw2), P(h, -hw2), P(h, hw2), P(-h, hw2)], MAT.PATCH, sub, LIFT.patch, { size: [hw2, hl], seed, wear }); }
    }
    for (let i = 10 + Math.floor(R() * 20); i < p.length - 8; i += 26 + Math.floor(R() * 34)) { const [c, d] = at(i), n = [-d[1], d[0]], o = hyde ? (R() < 0.75 ? 0.75 : -3.6) : (R() < 0.6 ? 1.4 : -1.7) + R() * 0.5, q = [c[0] + n[0] * o, c[1] + n[1] * o]; quad(roadD, q, d, 0.43, 0.43, MAT.COVER, COVER.MANHOLE, LIFT.cover, {}); out.covers.push([...q, 0]); if (R() < 0.7) quad(roadD, [q[0] + n[0] * (1.1 + R()) * Math.sign(o) + d[0] * (2 + R() * 6), q[1] + n[1] * (1.1 + R()) * Math.sign(o) + d[1] * (2 + R() * 6)], d, 0.15, 0.15, MAT.COVER, COVER.VALVE, LIFT.cover, {}); }
  }
  // ---- curbside: drains at low points, ramp pads, meter boxes
  for (const r of curbs.list) {
    if (!r.hero) continue; const n = r.p.length;
    for (let i = 0; i < n; i++) { if (r.kind[i] !== 'curb' || r.cut[i] || r.ramp[i]) continue; let low = true; for (let k = 1; k <= 18 && low; k++) if (r.hr[(i + k) % n] < r.hr[i] || r.hr[(i - k + n) % n] <= r.hr[i]) low = false; if (!low) continue; const [x, z] = r.p[i], [nx, nz] = r.N[i], d = [-nz, nx], c = [x - nx * 0.28, z - nz * 0.28]; quad(roadD, c, d, 0.46, 0.24, MAT.COVER, COVER.GRATE, LIFT.cover, {}); out.drains.push([x, r.hr[i], z, nx, nz]); }
    for (const i of r.pads) { // a grey apron sloping up from the curb, 3.4 m wide there and 1.2 m at its back, with the yellow pad where the scan shows it
      const [x, z] = r.p[i], [nx, nz] = r.N[i], tile = r.tiles?.[i], tx = -nz, tz = nx; if (heroMargin(x, z) < 0) continue; const deep = tile ? clamp((tile.p[0] - x) * nx + (tile.p[1] - z) * nz, 0.55, 1.5) : 0.72, side = tile ? clamp((tile.p[0] - x) * tx + (tile.p[1] - z) * tz, -0.6, 0.6) : 0, c = [x + nx * deep + tx * side, z + nz * deep + tz * side], A = (d, s) => [x + nx * d + tx * (s + side), z + nz * d + tz * (s + side), s, d], brick = inPoly(L.X.paved, c[0], c[1]);
      if (!brick) put(walkD, [A(0.16, -1.6), A(0.16, 1.6), A(deep + 1.25, 0.62), A(deep + 1.25, -0.62)].reverse(), MAT.DRIVE, 1, 0.002, { size: [9, 9] }); quad(walkD, c, [nx, nz], tile ? clamp(Math.min(...tile.s) / 2, 0.38, 0.5) : 0.42, tile ? clamp(Math.max(...tile.s) / 2, 0.45, 0.66) : 0.55, MAT.TILE, 0, 0.004, {}); out.pads.push([x, z, nx, nz]); }
    for (let i = 5; i < n; i += Math.round((7.4 + R() * 1.4) / r.ds)) { if (r.kind[i] !== 'curb' || r.ramp[i]) continue; const [x, z] = r.p[i], [nx, nz] = r.N[i], big = R() < 0.14, o = big ? 1.5 : 0.42 + R() * 0.1, c = [x + nx * o, z + nz * o]; if (heroMargin(x, z) < 2) continue; quad(walkD, c, [-nz, nx], big ? 0.62 : 0.27, big ? 0.38 : 0.17, MAT.COVER, big ? COVER.VAULT : COVER.METER, 0.004, {}); }
  }
  log('markings', pieces, 'pieces; crosswalks', walks.length, 'stop lines', out.stops.length, 'drains', out.drains.length, 'pads', out.pads.length);
  return out;
}
