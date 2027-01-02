// What lies flat on the streets of a grown sheet: paint, repairs, iron covers, driveway aprons, ramp pads, tree pits, paths, tram rails. Each piece is cut to the triangles under it and lifted a few millimetres.
// Whatever the facts do not say is strewn by numbers drawn from the place itself, so two sheets agree about what lies on their common edge.
import { GROUND as M } from '../heights.js';
import { GLYPH } from './glyphs.js';
import { POURED, chance } from './grow.js';
import { CROSS, LINE, MARK, PATH, RAIL, TRACK, lines, turnOf } from './facts.js'; import { lieAt } from './yards.js';

export const PAINT = { WHITE: 0, YELLOW: 1, BLACK: 2, RUBBER: 3, ON_BRICK: 4, WORN: 5, RAIL: 6, RED: 7 }, COVER = { MANHOLE: 0, VALVE: 1, GRATE: 2, METER: 3, VAULT: 4 }, LIFT = { coat: 0.0010, patch: 0.002, slab: 0.003, cover: 0.004, paint: 0.0035, lane: 0.0027 };
const dice = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

export function flat({ laidAt, yard, D, O, lay, box, ways, cross, curbs, axis, under, surface, beside, onCurb, WL, wref, J, PLACE, dropped }) {
  const { ROAD, WALK, LOT, ISLE, GREEN, APRON } = PLACE, onRoad = k => k === ROAD, onWalk = k => k === WALK || k === ISLE || k === APRON, onLot = k => k === LOT || k === GREEN, at = (x, z) => [Math.round(x * 2), Math.round(z * 2)];
  const wayAt = (x, z, max = 14) => { const q = WL.near(x, z, max); return q < 0 ? null : ways[wref[q][0]]; };
  const put = (poly, ok, mat, sub, lift, c = 0, d = 0, t = 128, w = 0, turned = null) => {
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    for (const p of poly) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }
    if (x1 < box[0] || x0 > box[2] || z1 < box[1] || z0 > box[3]) return 0;
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, onAsphalt = mat === M.PAINT || mat === M.PATCH;
    if (mat === M.PATCH) {
      if (laidAt(cx, cz)) return 0; // nobody mends brick with asphalt
      // On a re-centred approach the two estimates of the lane width can
      // disagree. One continuous trench then becomes two offset rectangles.
      // Only lay a repair if it fits on one side of the surveyed cut.
      if (D.pins?.length && (x0 < box[0] || z0 < box[1] || x1 > box[2] || z1 > box[3])) {
        for (let i = 0; i < D.pins.length; i += 4) {
          const u = D.pins[i + 2], v = D.pins[i + 3];
          if (u >= x0 - 15 && u <= x1 + 15 && v >= z0 - 15 && v <= z1 + 15) return 0;
        }
      }
    }
    const own = onAsphalt ? surface(under(cx, cz)) : null, ax = onAsphalt ? Math.max(-127, Math.min(127, Math.round(((own?.tone ?? 128) / 128 - 1) * 127))) : turned ?? axis(cx, cz); if (own?.concrete) sub += POURED; // on the street's own ground, dark or light, asphalt or concrete
    return lay.over(poly, ok, (q, nx, nz) => { const id = q.map(p => O.v(p[0], p[1] + lift, p[2], nx, 1, nz, ax, p[3], p[4], c, d, mat, sub, t, w)); for (let i = 1; i < id.length - 1; i++) O.face(id[0], id[i], id[i + 1], nx, 1, nz); }); };
  // A rectangle: middle, direction of its length, half length, half width. The shader wants to know how far each spot is from the middle.
  const quad = (x, z, dx, dz, hl, hw, ok, mat, sub, lift, t = 128, w = 0, pad = 0) => { const a = hl + pad, b = hw + pad, P = (s, r) => [x + dx * s - dz * r, z + dz * s + dx * r, r, s]; return put([P(-a, -b), P(a, -b), P(a, b), P(-a, b)], ok, mat, sub, lift, hw, hl, t, w); };
  const paint = (x, z, dx, dz, hl, hw, sub, wear, seed) => quad(x, z, dx, dz, hl, hw, onRoad, M.PAINT, sub, LIFT.paint, wear, seed, 0.015);
  // Nobody repaints the concrete around cable car rails.
  const slab = (w, x, z, m = 0) => { if (!w?.track) return false; const l = beside(w, x, z)[0] - w.at; return w.track === TRACK.TWO ? Math.abs(Math.abs(l) - 1.525) < 0.82 + m : Math.abs(l) < 0.82 + m; };

  // ---- crosswalks
  for (const [i, c] of cross.entries()) {
    if (!c.kind) continue; const by = cross.slice(0, i).filter(o => o.kind && Math.hypot(o.x - c.x, o.z - c.z) < 45), taken = (x, z) => by.some(o => { const e = x - o.x, f = z - o.z, D = o.t[0] * o.d[1] - o.t[1] * o.d[0], u = (e * o.d[1] - f * o.d[0]) / D; return u > -o.r0 && u < o.r1 && Math.abs((f * o.t[0] - e * o.t[1]) / D) < o.half + 0.1; }); // where two meet at a corner, one stops at the other's edge
    const w = wayAt(c.x, c.z), R = dice(at(c.x, c.z)[0] * 7919 + at(c.x, c.z)[1]), wear = 50 + R() * 125, sub = c.yellow ? PAINT.YELLOW : PAINT.WHITE, L = c.r0 + c.r1, [tx, tz] = c.t, [dx, dz] = c.d;
    if (c.kind !== CROSS.LINES) { const n = Math.max(2, Math.floor((L - 0.8) / 1.31)), s0 = -c.r0 + (L - (n - 1) * 1.31) / 2; for (let k = 0; k < n; k++) { const s = s0 + k * 1.31, x = c.x + tx * s, z = c.z + tz * s; if (slab(w, x, z, 0.12) || by.length && [-0.75, 0, 0.75].some(v => taken(x + dx * c.half * v, z + dz * c.half * v))) continue; /* how far beside this bar the nearer track of wheels runs: that is where it wears through */ const at0 = w ? beside(w, x, z)[0] : 0, turn = w && beside(w, x - dz * 0.1, z + dx * 0.1)[0] < at0 ? -1 : 1, lat = at0 + 1.65 * Math.max(1, w?.lanes ?? 2), off = ((lat % 3.3) + 3.3) % 3.3 - 1.65, by2 = ((off < 0 ? -0.8 : 0.8) - off) * turn; paint(x, z, dx, dz, c.half, 0.3, sub, Math.max(20, Math.min(235, wear + (R() - 0.5) * 40)), Math.round((Math.max(-1.6, Math.min(1.6, by2)) / 3.3 + 0.5) * 255)); } }
    if (c.kind !== CROSS.BARS) for (const e of [-1, 1]) { const o = c.half - 0.15, hl = L / 2 - 0.2, s = (c.r1 - c.r0) / 2, n = Math.ceil(hl / 2.5); for (let k = 0; k < n; k++) { const u = s - hl + (k + 0.5) * 2 * hl / n, x = c.x + tx * u + dx * e * o, z = c.z + tz * u + dz * e * o; if (slab(w, x, z, 0.3) || by.length && taken(x, z)) continue; put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const r = a * (hl / n + 0.01), q = b * 0.165; return [x + tx * r - tz * q, z + tz * r + tx * q, q, u + r]; }), onRoad, M.PAINT, sub, LIFT.paint, 0.15, 1000, wear, 60); } }
  }

  // ---- who stops where: a line across the lanes, STOP before it
  const letters = (word, x, z, dx, dz, w, h, wear) => { const gap = 0.12, W = (w - gap * (word.length - 1)) / word.length; [...word].forEach((ch, i) => { const u0 = -w / 2 + i * (W + gap); for (const g of GLYPH[ch]) put(g.map(([a, b]) => { const u = u0 + a * W, v = (b - 0.5) * h; return [x - dz * u + dx * v, z + dx * u + dz * v, 0, 0]; }), onRoad, M.PAINT, PAINT.WHITE, LIFT.paint + 0.0005, 9, 9, wear, 90 + i); }); };
  for (let i = 0; i < D.sk.length; i++) {
    const a = turnOf(D.sa[i]), dx = Math.cos(a), dz = Math.sin(a), x = D.sp[i * 2], z = D.sp[i * 2 + 1], lo = D.sr[i * 2], hi = D.sr[i * 2 + 1], k = D.sk[i], R = dice(at(x, z)[0] * 31 + at(x, z)[1] * 7), w = wayAt(x, z); // -dz, dx points to the right of the traffic
    if (k & 2) { const n = Math.max(1, Math.round((hi - lo) / 1.6)), wear = 70 + R() * 110; for (let j = 0; j < n; j++) { const c = lo + (j + 0.5) * (hi - lo) / n, px = x - dz * c, pz = z + dx * c; if (slab(w, px, pz, 0.4)) continue; const r = (hi - lo) / n / 2 + 0.01; put([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([s, t]) => { const u = s * (r + (j + (s > 0) === 0 || j + (s > 0) === n ? 0.01 : 0)), v = t * 0.165; return [px - dz * u + dx * v, pz + dx * u + dz * v, v, c + u - (lo + hi) / 2]; }), onRoad, M.PAINT, PAINT.WHITE, LIFT.paint, 0.15, (hi - lo) / 2, wear, 77); } }
    if (k & 1) { const c = (lo + Math.min(hi, lo + 3.4)) / 2, b = 5.6; if (!slab(w, x - dz * c - dx * b, z + dx * c - dz * b, 1)) letters('STOP', x - dz * c - dx * b, z + dx * c - dz * b, dx, dz, Math.min(2.2, hi - lo), 2.7, 80 + R() * 110); }
  }

  // ---- lines along the lanes
  const DASH = 2.13, GAP = 7.32, stripe = (p, off, hw, sub, wear, seed, dashed = false, lift = LIFT.paint, on = onRoad) => { let al = NaN; for (let i = 1; i < p.length; i++) { const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az); if (l < 0.02) continue; const dx = (bx - ax) / l, dz = (bz - az) / l; if (Number.isNaN(al)) al = ax * dx + az * dz + 1e5; const piece = (s, e) => { const m = Math.ceil((e - s) / 8); for (let j = 0; j < m; j++) { const a = s + (e - s) * j / m, b = s + (e - s) * (j + 1) / m, c = (a + b) / 2, h = (b - a) / 2 + 0.02, x = ax + dx * c - dz * off, z = az + dz * c + dx * off, P = (u, v) => [x + dx * u - dz * v, z + dz * u + dx * v, v, al % 1000 + c + u]; put([P(-h, -hw - 0.02), P(h, -hw - 0.02), P(h, hw + 0.02), P(-h, hw + 0.02)], on, M.PAINT, sub, lift, hw, 1000, wear, seed); } }; if (!dashed) piece(0, l); else for (let k = Math.floor(al / GAP); k * GAP < al + l; k++) { const s = Math.max(0, k * GAP - al), e = Math.min(l, k * GAP + DASH - al); if (e > s + 0.05) piece(s, e); } al += l; } };
  lines(D.mp, D.mn, (p, i) => { const k = D.mk[i], w = 60 + chance(Math.round(p[0][0] / 40), Math.round(p[0][1] / 40)) * 90; if (k === MARK.CENTRE) { for (const o of [-0.13, 0.13]) stripe(p, o, 0.055, PAINT.YELLOW, w, 40 + (o > 0 ? 4 : 0)); /* where the lanes were laid out anew the old pair was ground off, never quite */ if (chance(Math.round(p[0][0] / 90) + 7, Math.round(p[0][1] / 90)) < 0.3) for (const o of [0.33, 0.59]) stripe(p, o, 0.06, PAINT.WORN, 226, 47); } else if (k === MARK.LANE) stripe(p, 0, 0.055, PAINT.WHITE, w, 40, true); else if (k === MARK.BIKE) stripe(p, 0, 0.075, PAINT.WHITE, w, 41); else if (k === MARK.EDGE) stripe(p, 0, 0.055, PAINT.WHITE, w, 42);
    else if (k === MARK.RED) { stripe(p, 0, 1.65, PAINT.RED, w, 45 + i % 40, false, LIFT.lane); for (const o of [-1.65, 1.65]) stripe(p, o, 0.05, PAINT.WHITE, w, 42); let s = 0; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]), dx = (p[j][0] - p[j - 1][0]) / l, dz = (p[j][1] - p[j - 1][1]) / l; for (const [word, at] of [['BUS', 7], ['ONLY', 12.4]]) for (let q = at; q < s + l; q += 84) if (q >= s) letters(word, p[j - 1][0] + dx * (q - s), p[j - 1][1] + dz * (q - s), dx, dz, 2.1, 2.5, w); s += l; } }
    else { const s = k === MARK.TURN_R ? 1 : -1; stripe(p, 0.09 * s, 0.055, PAINT.YELLOW, w, 43); stripe(p, -0.09 * s, 0.055, PAINT.YELLOW, w, 44, true); } });
  // metered stalls end in a T
  const curbAt = (c, s) => { if (c.loop) s = (s % c.len + c.len) % c.len; let j = 0; while (j < c.p.length - 2 && c.L[j + 1] < s) j++; const l = c.L[j + 1] - c.L[j] || 1, t = (s - c.L[j]) / l, dx = (c.p[j + 1][0] - c.p[j][0]) / l, dz = (c.p[j + 1][1] - c.p[j][1]) / l; return [c.p[j][0] + dx * l * t, c.p[j][1] + dz * l * t, dx, dz]; };
  for (let i = 0; i < D.gn.length; i++) { const l = D.gl[i] / 20, n = D.gn[i], q = onCurb(D.gp[i * 2], D.gp[i * 2 + 1], 1); if (!q || 2 * l / n < 4 || 2 * l / n > 9) continue; for (let j = 0; j <= n; j++) { const s = q.s - l + 2 * l * j / n; if (!q.c.loop && (s < 0 || s > q.c.len)) continue; const [x, z, dx, dz] = curbAt(q.c, s), nx = dz, nz = -dx, wear = 90 + chance(...at(x, z)) * 100; paint(x + nx * 1.85, z + nz * 1.85, nx, nz, 0.35, 0.05, PAINT.WHITE, wear, 9); paint(x + nx * 2.2, z + nz * 2.2, dx, dz, 0.32, 0.05, PAINT.WHITE, wear, 9); } }

  // ---- repairs and iron covers, strewn along each street at fixed stations
  // A manhole is lifted to the new surface each time a street is paved, and the ring dug out round it filled again: two in three show it.
  const ringed = (x, z, dx, dz) => { const u = chance(Math.round(x * 20), Math.round(z * 20)), v = chance(Math.round(z * 20) + 77, Math.round(x * 20)); if (u < 0.66) quad(x, z, dx, dz, 0.60 + v * 0.22, 0.60 + v * 0.22, onRoad, M.PATCH, 6, LIFT.patch + 0.0010, v * 200, u * 385); };
  // no box for a meter lies where a tree grows
  const pits = new Map(), pitKey = (x, z) => Math.floor(x / 2) * 65536 + Math.floor(z / 2); for (let i = 0; i + 1 < D.tp.length; i += 2) { const k = pitKey(D.tp[i], D.tp[i + 1]), l = pits.get(k); if (l) l.push(i); else pits.set(k, [i]); }
  const inPit = (x, z, r) => { for (const u of [-2, 0, 2]) for (const v of [-2, 0, 2]) for (const i of pits.get(pitKey(x + u, z + v)) ?? []) if (Math.hypot(D.tp[i] - x, D.tp[i + 1] - z) < r) return true; return false; };
  // Of trees that stand closer than three metres only one has the ground round its pit stained: two such pieces would lie in each other.
  const first = i => { const x = D.tp[i], z = D.tp[i + 1], k = chance(Math.round(x * 20), Math.round(z * 20)); for (let u = -4; u < 5; u += 2) for (let v = -4; v < 5; v += 2) for (const j of pits.get(pitKey(x + u, z + v)) ?? []) if (j !== i && Math.hypot(D.tp[j] - x, D.tp[j + 1] - z) < 2.9 && chance(Math.round(D.tp[j] * 20), Math.round(D.tp[j + 1] * 20)) < k) return false; return true; };
  const stations = (p0, dx, dz, len, period, f) => { const c = p0[0] * dx + p0[1] * dz, side = Math.round((p0[0] * -dz + p0[1] * dx) / 10); for (let k = Math.ceil(c / period); k * period < c + len; k++) { const R = dice(k * 7919 + side * 104729 + Math.round(dx * 40) * 31), s = k * period - c + (R() - 0.5) * period * 0.8; if (s > 0 && s < len) f(s, R); } };
  const inWalk = (x, z, m) => cross.some(c => { const a = x - c.x, b = z - c.z; if (a * a + b * b > 400) return false; const s = a * c.t[0] + b * c.t[1]; return Math.abs(a * c.d[0] + b * c.d[1]) < c.half + m && s > -c.r0 - 0.5 && s < c.r1 + 0.5; }), onStreet = (w, s, o) => { let j = 0; while (j < w.p.length - 2 && w.L[j + 1] < s) j++; const l = w.L[j + 1] - w.L[j] || 1, dx = (w.p[j + 1][0] - w.p[j][0]) / l, dz = (w.p[j + 1][1] - w.p[j][1]) / l, t = s - w.L[j]; return [w.p[j][0] + dx * t - dz * o, w.p[j][1] + dz * t + dx * o, dx, dz]; };
  for (const w of ways) {
    const len = w.L.at(-1), hw = Math.min(w.hw[0], w.hw[1]) - 0.4; if (len < 12 || hw < 1.2) continue; const a = w.p[0], l = Math.hypot(w.p[1][0] - a[0], w.p[1][1] - a[1]) || 1, dx = (w.p[1][0] - a[0]) / l, dz = (w.p[1][1] - a[1]) / l, keep = w.track ? 2.55 : 0;
    stations(a, dx, dz, len, w.concrete ? 34 : 13, (s, R) => {
      const kind = R(), sub = Math.floor(R() * 4), seed = R() * 255, wear = R() * 255; let hl, h2; if (kind < 0.38) { hl = 4 + R() * 13; h2 = 0.32 + R() * 0.35; } else if (kind < 0.75) { hl = 0.6 + R() * 1.8; h2 = 0.5 + R() * 0.8; } else { hl = 0.45; h2 = 2 + R() * 2.5; }
      h2 = Math.min(h2, (hw - keep) / 2); if (h2 < 0.2) return; const o = keep ? (R() < 0.5 ? -1 : 1) * (keep + h2 + R() * (hw - keep - 2 * h2)) : (R() * 2 - 1) * (hw - h2), n = Math.max(1, Math.round(hl / 4)); // long trenches bend with the street
      for (let k = 0; k < n; k++) { const m = -hl + (k + 0.5) * 2 * hl / n; if (s + m < 1 || s + m > len - 1) continue; const [x, z, ex, ez] = onStreet(w, s + m, o), h = hl / n, P = (u, v) => [x + ex * u - ez * v, z + ez * u + ex * v, v, m + u]; put([P(-h, -h2), P(h, -h2), P(h, h2), P(-h, h2)], onRoad, M.PATCH, sub, LIFT.patch - 0.0007 + 0.0014 * seed / 255, h2, hl, wear, seed); } }); /* each at a height of its own: where two overlap, one lies on the other */
    stations(a, dx, dz, len, 46, (s, R) => { const o = (keep ? (R() < 0.75 ? 0.75 : -3.6) : (R() < 0.6 ? 1.2 : -1.6) + R() * 0.5), [x, z, ex, ez] = onStreet(w, s, Math.abs(o) < hw - 0.4 ? o : 0); if (inWalk(x, z, 0.3)) return; quad(x, z, ex, ez, 0.43, 0.43, onRoad, M.COVER, COVER.MANHOLE, LIFT.cover); ringed(x, z, ex, ez); if (R() < 0.7) { const g = Math.sign(o) * (1.1 + R()), f = 2 + R() * 6; quad(x + ex * f - ez * g, z + ez * f + ex * g, ex, ez, 0.15, 0.15, onRoad, M.COVER, COVER.VALVE, LIFT.cover); } });
  }
  for (const { x, z } of J) { const R = dice(at(x, z)[0] * 131 + at(x, z)[1]), w = wayAt(x, z), n = 1 + (R() < 0.45); for (let k = 0; k < n; k++) { const a = R() * 6.28, r = 0.4 + R() * 2.6 + k * 1.5, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (!slab(w, px, pz, 0.5)) { quad(px, pz, 1, 0, 0.43, 0.43, onRoad, M.COVER, COVER.MANHOLE, LIFT.cover); if (!slab(w, px, pz, 0.9)) ringed(px, pz, 1, 0); } } }

  // ---- along the curbs: pads on the ramps, drains, boxes for the water meters
  for (const c of curbs) {
    if (c.k !== LINE.CURB) continue;
    for (let j = 1; j < c.p.length; j++) { const l = c.L[j] - c.L[j - 1]; if (l < 4) continue; const p = c.p[j - 1], dx = (c.p[j][0] - p[0]) / l, dz = (c.p[j][1] - p[1]) / l; stations(p, dx, dz, l, 8, (u, R) => { const s = c.L[j - 1] + u; if (dropped(c, s) < c.step - 0.01 || dropped(c, s + 0.4) < c.step - 0.01 || dropped(c, s - 0.4) < c.step - 0.01 || R() < 0.2) return; const big = R() < 0.14, o = big ? 1.5 : 0.42 + R() * 0.1, x = p[0] + dx * u - dz * o, z = p[1] + dz * u + dx * o; if (!inPit(x, z, big ? 1.4 : 1.05)) quad(x, z, dx, dz, big ? 0.62 : 0.27, big ? 0.38 : 0.17, onWalk, M.COVER, big ? COVER.VAULT : COVER.METER, LIFT.cover); }); }
  }
  for (const c of cross) for (const [b, s] of c.ramps) {
    const [x, z, dx, dz] = curbAt(b, s), nx = -dz, nz = dx, R = dice(at(x, z)[0] * 17 + at(x, z)[1] * 3); if (c.kind && R() < 0.85) quad(x + nx * 0.72, z + nz * 0.72, nx, nz, 0.45, 0.6, onWalk, M.TILE, 0, LIFT.cover);
    // the drain sits just uphill of the crosswalk
    const h = u => lay.find(x + dx * u - nx * 0.4, z + dz * u - nz * 0.4, onRoad) < 0 ? null : lay.y, a = h(-3.4), e = h(3.4); if (a !== null && e !== null && Math.abs(a - e) > 0.03 && R() < 0.6) { const u = a > e ? -2.7 : 2.7, q = curbAt(b, s + u); quad(q[0] + q[3] * 0.28, q[1] - q[2] * 0.28, q[2], q[3], 0.46, 0.24, onRoad, M.COVER, COVER.GRATE, LIFT.cover); } }
  // from the sidewalk to the garage door
  for (let i = 0; i < D.dw.length; i++) { const vx = D.dq[i * 2], vz = D.dq[i * 2 + 1], l = Math.hypot(vx, vz); if (l < 1) continue; const h = Math.min(D.dw[i] / 20, 2.6) + 0.1, x = D.dp[i * 2] + vx / 2, z = D.dp[i * 2 + 1] + vz / 2; quad(x, z, vx / l, vz / l, l / 2 + 0.05, h, onLot, M.DRIVE, 0, LIFT.slab); }
  for (let i = 0; i < D.tp.length / 2; i++) { const x = D.tp[i * 2], z = D.tp[i * 2 + 1], q = onCurb(x, z, 3), d = q ? curbAt(q.c, q.s) : [0, 0, 1, 0], R = dice(at(x, z)[0] * 13 + at(x, z)[1]), hl = 0.45 + R() * 0.3, hw = 0.42 + R() * 0.16, t = q && first(i * 2) ? lay.find(x, z) : -1;
    if (t < 0 || lay.k !== WALK) { quad(x, z, d[2], d[3], hl, hw, onWalk, M.SOIL, 0, LIFT.slab + 0.0004); continue; }
    // The piece reaches a metre farther than the pit: there the shader draws the sidewalk as it lies below, and on it what falls from the tree. So its squares have to run like those below it. vG: metres from the middle, away from the curb first; how far the middle is from the curb; half the length of the pit
    const o = (z - d[1]) * d[2] - (x - d[0]) * d[3], g = o < 0 ? -1 : 1, a = hl + 1, b = hw + 1, P = (s, r) => [x + d[2] * s - d[3] * r, z + d[3] * s + d[2] * r, r * g, s]; put([P(-a, -b), P(a, -b), P(a, b), P(-a, b)], k => k === WALK, M.SOIL, 2, LIFT.slab - 0.0008 + 0.0006 * R(), Math.abs(o), hl, Math.round(hw * 200), R() * 255, O.N[lay.I[t * 3 + 2] * 4 + 3]); }

  // ---- paths through parks and yards. Across a paved square or a parking lot the map's path is only a way people take: nothing of its own lies there.
  const laid = yard ? lieAt(yard, box) : null, bare = (x, z, nx, nz) => { const a = laid(x + nx, z + nz), b = laid(x - nx, z - nz); return a < 2 && b < 2 && a + b > 0; };
  lines(D.pp, D.pn, (p, i) => { const k = D.pa[i * 4], hw = D.pa[i * 4 + 2] / 20; if (k === PATH.STEPS) return; const [mat, sub] = k === PATH.ASPHALT ? [M.ASPHALT, 0] : k === PATH.EARTH ? [M.SOIL, 1] : k === PATH.BRICK ? [M.WALK, 2] : [M.DRIVE, 0]; for (let j = 1; j < p.length; j++) { const l = Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]); if (l < 0.05) continue; const dx = (p[j][0] - p[j - 1][0]) / l, dz = (p[j][1] - p[j - 1][1]) / l, n = Math.ceil(l / (laid ? 3 : 8)); for (let q = 0; q < n; q++) { if (laid && (k === PATH.CONCRETE || k === PATH.ASPHALT)) { const m = l * (q + 0.5) / n, r = hw + 0.9; if (bare(p[j - 1][0] + dx * m, p[j - 1][1] + dz * m, -dz * r, dx * r)) continue; } const a = l * q / n - (q ? 0 : hw * 0.3), b = l * (q + 1) / n + (q === n - 1 ? hw * 0.3 : 0), P = (s, r) => { const x = p[j - 1][0] + dx * s - dz * r, z = p[j - 1][1] + dz * s + dx * r; return [x, z, mat === M.ASPHALT ? 99 : mat === M.WALK ? r + 50 : mat === M.SOIL ? r : 0, mat === M.WALK ? s + 200 : mat === M.SOIL ? hw : 0]; }; put([P(a, -hw), P(b, -hw), P(b, hw), P(a, hw)], onLot, mat, sub, 0.02, 9, mat === M.ASPHALT ? 1 : 0, mat === M.ASPHALT ? D.pa[i * 4 + 3] || 128 : 0, mat === M.WALK ? 17 : 0); } } });
  // ---- streetcar rails
  lines(D.rp, D.rn, (p, i) => { if (D.rk[i] !== RAIL.TRAM) return; for (const o of [-0.7525, 0.7525]) stripe(p, o, 0.085, PAINT.RAIL, o > 0 ? 1 : 0, 0, false, LIFT.paint + 0.0012 /* wheels keep the steel free of paint */, () => true); });
}
