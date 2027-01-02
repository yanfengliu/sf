// Where everything in a harbour stands, from plan.js. No three.js, so that test.mjs checks exactly what the page draws.
// Metres, x east, z south. A boat's bow points along -z of its model; yaw turns it about y as in three.js.
import { SEA, rand } from '../../../src/world/assets/waterfront/geo.js';
import PLAN from './plan.js';
import { HARBOURS } from './near.js';
export { SEA };
export const DECK = SEA + 0.5; // the top of a floating dock: it rides half a metre over the water
export { HARBOURS };
// Nominal length and beam of every hull (models.js), and the deck height where its lines are made fast.
export const HULLS = {
  sloop: [10.8, 3.4, 1.15], cruiser: [12, 4, 1.35], skiff: [6.4, 2.25, 0.72], yacht: [13.4, 4.1, 1.35], pocket: [7.6, 2.6, 0.85], ketch: [12.2, 3.7, 1.2],
  trawler: [11.6, 4.1, 1.35], sport: [9.6, 3.2, 1.0], console: [6.2, 2.35, 0.7], tarp: [7.4, 2.55, 0.8], dinghy: [3.2, 1.45, 0.42],
};
const hyp = Math.hypot, clamp = (x, a, b) => x < a ? a : x > b ? b : x;
export const pairs = f => { const o = []; for (let i = 0; i + 1 < f.length; i += 2) o.push([f[i], f[i + 1]]); return o; };
// A rectangle turned about its middle: half length along u, half width across.
export const box = (x, z, ux, uz, hl, hw) => ({ x, z, ux, uz, hl, hw, R: hyp(hl, hw) });
export const corners = b => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([s, t]) => [b.x + b.ux * b.hl * s - b.uz * b.hw * t, b.z + b.uz * b.hl * s + b.ux * b.hw * t]);
export function overlap(a, b, m = 0) { // separating axes
  const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > (a.R + b.R + m) ** 2) return false;
  for (const [ux, uz] of [[a.ux, a.uz], [-a.uz, a.ux], [b.ux, b.uz], [-b.uz, b.ux]]) {
    const d = Math.abs(dx * ux + dz * uz), ra = a.hl * Math.abs(a.ux * ux + a.uz * uz) + a.hw * Math.abs(-a.uz * ux + a.ux * uz), rb = b.hl * Math.abs(b.ux * ux + b.uz * uz) + b.hw * Math.abs(-b.uz * ux + b.ux * uz);
    if (d > ra + rb + m) return false;
  }
  return true;
}
const cross = (ax, az, bx, bz) => ax * bz - az * bx;
export function segSeg(a, b, c, d) { const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], q = cross(rx, rz, sx, sz); if (Math.abs(q) < 1e-9) return null; const t = cross(c[0] - a[0], c[1] - a[1], sx, sz) / q, u = cross(c[0] - a[0], c[1] - a[1], rx, rz) / q; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null; }
export function near(p, a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1), x = a[0] + dx * t, z = a[1] + dz * t; return { x, z, t, d: hyp(p[0] - x, p[1] - z) }; }
export const inRing = (p, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
export const hits = (b, a, c) => { // does the segment a-c touch the rectangle?
  const C = corners(b); if (C.some((p, i) => segSeg(a, c, p, C[(i + 1) % 4]) != null)) return true; const u = (a[0] - b.x) * b.ux + (a[1] - b.z) * b.uz, v = -(a[0] - b.x) * b.uz + (a[1] - b.z) * b.ux; return Math.abs(u) <= b.hl && Math.abs(v) <= b.hw;
};
class Hash { constructor() { this.m = new Map(); } add(b) { for (let i = Math.floor((b.x - b.R) / 20); i <= Math.floor((b.x + b.R) / 20); i++) for (let j = Math.floor((b.z - b.R) / 20); j <= Math.floor((b.z + b.R) / 20); j++) { const k = i * 4096 + j; let l = this.m.get(k); if (!l) this.m.set(k, l = []); l.push(b); } } hit(b, m = 0) { for (let i = Math.floor((b.x - b.R - m) / 20); i <= Math.floor((b.x + b.R + m) / 20); i++) for (let j = Math.floor((b.z - b.R - m) / 20); j <= Math.floor((b.z + b.R + m) / 20); j++) for (const o of this.m.get(i * 4096 + j) ?? []) if (overlap(b, o, m)) return o; return null; } }

// What the map gives, sorted: walks (long docks), fingers with their foot on a walk, short links between walks.
// The map runs a dock line up onto the quay where its gangway is: what lies on land is cut off.
function afloat(l, ring) {
  if (!ring) return l; const edge = p => Math.min(...ring.map((a, i) => near(p, a, ring[(i + 1) % ring.length]).d)), wet = p => inRing(p, ring) || edge(p) < 0.5; l = l.slice();
  for (const end of [0, 1]) while (l.length > 1) {
    const i = end ? l.length - 1 : 0, out = l[i], inn = l[end ? i - 1 : 1]; if (wet(out)) break; let cut = null; for (let k = 0; k < ring.length; k++) { const t = segSeg(out, inn, ring[k], ring[(k + 1) % ring.length]); if (t != null && (cut == null || t > cut)) cut = t; }
    if (cut == null) { end ? l.pop() : l.shift(); continue; } const L = hyp(inn[0] - out[0], inn[1] - out[1]), t = cut + 0.7 / L; if (t >= 1) { end ? l.pop() : l.shift(); continue; } l[i] = [out[0] + (inn[0] - out[0]) * t, out[1] + (inn[1] - out[1]) * t]; break;
  }
  return l;
}
export function docks(key) {
  const P = PLAN[key], ring = P.ring && pairs(P.ring), lines = P.lines.map(f => afloat(pairs(f), ring)).filter(l => l.length > 1), len = l => l.reduce((s, q, i) => i ? s + hyp(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) : 0, 0);
  const big = { south: 40 }[key] ?? 30, walks = lines.filter(l => len(l) >= big), rest = lines.filter(l => len(l) < big), segs = [];
  for (const [w, l] of walks.entries()) { let s = 0; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], L = hyp(b[0] - a[0], b[1] - a[1]); if (L < 0.05) continue; segs.push({ a, b, w, s, L, ux: (b[0] - a[0]) / L, uz: (b[1] - a[1]) / L }); s += L; } }
  const onWalk = p => { let best = null; for (const g of segs) { const n = near(p, g.a, g.b); if (!best || n.d < best.d) best = { ...n, g }; } return best; };
  const fingers = [], links = [], add = (root, tip, q) => { const L = hyp(tip[0] - root[0], tip[1] - root[1]); if (L < 1.6) return; const dx = (tip[0] - root[0]) / L, dz = (tip[1] - root[1]) / L, g = q.g; fingers.push({ root, tip, len: L, dx, dz, w: g.w, s: g.s + q.t * g.L, ux: g.ux, uz: g.uz, side: Math.sign(cross(g.ux, g.uz, dx, dz)) || 1 }); };
  for (const l of rest) {
    const a = l[0], b = l.at(-1), qa = onWalk(a), qb = onWalk(b);
    if (!qa) { links.push([a, b]); continue; }
    if (qa.d < 1.7 && qb.d > 1.7) add(a, b, qa); else if (qb.d < 1.7 && qa.d > 1.7) add(b, a, qb);
    else {
      let cut = null; for (const g of segs) { const t = segSeg(a, b, g.a, g.b); if (t != null && t > 0.08 && t < 0.92) { const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; cut = { p, q: { ...near(p, g.a, g.b), g } }; break; } }
      if (cut) { add(cut.p, a, cut.q); add(cut.p, b, cut.q); } else links.push([a, b]);
    }
  }
  // A short float the map leaves by itself, with nothing within a few metres, is left out: it would lie loose in the basin.
  const shore = P.shore.map(pairs), held = (p, l) => segs.some(g => near(p, g.a, g.b).d < 3) || links.some(o => o !== l && near(p, o[0], o[1]).d < 3) || shore.some(s => s.some((q, i) => i && near(p, s[i - 1], q).d < 6));
  return { walks, segs, fingers, links: links.filter(l => held(l[0], l) || held(l[1], l)), solid: P.solid.map(pairs), shore, ring };
}

export function layout(key) {
  const H = HARBOURS[key], M = docks(key), r = rand(H.seed), U = (a, b) => a + (b - a) * r(), WW = 2.4, FW = 0.95;
  const deck = []; // every piece of floating deck as a rectangle, with its width
  const put = (a, b, w, kind, more = 0) => { const L = hyp(b[0] - a[0], b[1] - a[1]); if (L < 0.3) return; const ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L; deck.push({ ...box((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ux, uz, L / 2 + more, w / 2), a, b, w, kind }); };
  for (const g of M.segs) put(g.a, g.b, WW, 'walk', g.s > 0.1 ? 0.15 : 0); for (const f of M.fingers) put(f.root, f.tip, FW, 'finger'); for (const [a, b] of M.links) put(a, b, 1.5, 'link');
  const ground = M.solid, shore = []; for (const s of M.shore) for (let i = 1; i < s.length; i++) shore.push([s[i - 1], s[i]]);
  const D = new Hash(); for (const d of deck) D.add(d); const B = new Hash(), boats = [];
  // Is a rectangle free water? from: a point on its own dock that the boat must be able to see without land between.
  const dry = (b, from) => { for (const [a, c] of shore) { if (hits(b, a, c)) return true; if (from && segSeg(from, [b.x, b.z], a, c) != null) return true; } for (const p of ground) { if (inRing([b.x, b.z], p)) return true; for (let i = 0; i < p.length; i++) if (hits(b, p[i], p[(i + 1) % p.length])) return true; } if (M.ring && !corners(b).every(c => inRing(c, M.ring))) return true; return false; };
  const free = (b, from, m = 0.12) => !D.hit(b, 0.06) && !B.hit(b, m) && !dry(b, from);
  const addBoat = o => { const b = box(o.x, o.z, -Math.sin(o.yaw), -Math.cos(o.yaw), o.L / 2, o.B / 2); o.box = b; boats.push(o); B.add(b); return o; };
  const pick = L => { const k = r(); return L < 6.8 ? (k < 0.68 ? 'console' : 'tarp') : L < 9.2 ? (k < 0.52 ? 'pocket' : k < 0.64 ? 'tarp' : k < 0.76 ? 'console' : 'sport') : L < 12.4 ? (k < 0.56 ? 'sloop' : k < 0.66 ? 'ketch' : k < 0.82 ? 'cruiser' : k < 0.9 ? 'sport' : 'trawler') : (k < 0.4 ? 'yacht' : k < 0.58 ? 'ketch' : k < 0.78 ? 'trawler' : 'cruiser'); };
  // One boat against finger f, on the side n of it.
  function berth(f, nx, nz, depth, maxB) {
    if (maxB < 1.45) return null; const inward = r() < 0.8;
    for (let tries = 0, L = clamp(depth + U(-1.6, 1.4), 4.6, 15.5); tries < 4; tries++, L *= 0.86) {
      const home = H.homes && maxB > 3.4 && L > 7 && r() < 0.85, type = home ? 'house' : maxB < 1.9 || L < 4.8 ? 'dinghy' : pick(L), [L0, B0, deckY] = home ? [10, 4.6, 0.7] : HULLS[type];
      let s = L / L0, Bm = home ? Math.min(maxB, U(4.2, 5.4)) : B0 * Math.pow(s, 0.75) * U(0.95, 1.05); if (Bm > maxB) { Bm = maxB; if (!home && maxB < B0 * s * 0.82) s = maxB / B0 / 0.82; }
      const Ln = home ? Math.min(L, 12.5) : L0 * s; if (Ln < (type === 'dinghy' ? 2.4 : 4.4)) return null;
      const along = (WW / 2) + (home ? 0.5 : 0.35) + Ln / 2 + r() * 0.35, out = FW / 2 + 0.14 + Bm / 2 + r() * 0.08, x = f.root[0] + f.dx * along + nx * out, z = f.root[1] + f.dz * along + nz * out;
      const sgn = inward ? -1 : 1, yaw = Math.atan2(-sgn * f.dx, -sgn * f.dz) + (r() - 0.5) * (home ? 0.02 : 0.036), b = box(x, z, -Math.sin(yaw), -Math.cos(yaw), Ln / 2, Bm / 2);
      if (!free(b, f.root, home ? 0.25 : 0.12)) continue;
      return addBoat({ type, x, z, yaw, L: Ln, B: Bm, s, sy: home ? 1 : Math.pow(s, 0.8), deckY, finger: f, n: [nx, nz], inward, id: boats.length });
    }
    return null;
  }
  const groups = new Map(); for (const f of M.fingers) { const k = f.w + ':' + f.side; (groups.get(k) ?? groups.set(k, []).get(k)).push(f); }
  const occupied = () => r() < 0.86;
  for (const list of groups.values()) {
    list.sort((a, b) => a.s - b.s);
    for (let i = 0; i < list.length; i++) {
      const f = list[i], g = list[i + 1], prev = list[i - 1]; const nx = -f.dz, nz = f.dx; // one of the two sides of this finger
      const toNext = g && (g.root[0] - f.root[0]) * nx + (g.root[1] - f.root[1]) * nz, s = toNext ? Math.sign(toNext) : Math.sign((f.ux * nx + f.uz * nz)) || 1;
      if (g && Math.abs(toNext) > 2.4 && Math.abs(toNext) < 19 && f.dx * g.dx + f.dz * g.dz > 0.9) {
        const clear = Math.abs(toNext) - FW, depth = Math.min(f.len, g.len);
        if (clear >= 5.6) { if (occupied()) berth(f, nx * s, nz * s, depth, Math.min(4.7, clear / 2 - 0.3)); if (occupied()) berth(g, -nx * s, -nz * s, depth, Math.min(4.7, clear / 2 - 0.3)); }
        else if (occupied()) { if (r() < 0.5) berth(f, nx * s, nz * s, depth, Math.min(4.7, clear - 0.5)); else berth(g, -nx * s, -nz * s, depth, Math.min(4.7, clear - 0.5)); }
      } else if (r() < 0.75) berth(f, nx * s, nz * s, f.len, 3.9); // the outer side of the last finger
      const gap = prev && Math.abs((prev.root[0] - f.root[0]) * nx + (prev.root[1] - f.root[1]) * nz); if (!prev || gap >= 19) if (r() < 0.75) berth(f, -nx * s, -nz * s, f.len, 3.9);
    }
  }
  // Boats lying alongside walks where there are no fingers: fuel dock, guest docks, the ends.
  for (const g of M.segs) for (const side of [1, -1]) for (let at = 3; at < g.L - 3; at += 3) {
    const nx = -g.uz * side, nz = g.ux * side, p = [g.a[0] + g.ux * at, g.a[1] + g.uz * at];
    if (M.fingers.some(f => hyp(f.root[0] - p[0], f.root[1] - p[1]) < 13 && f.dx * nx + f.dz * nz > 0.5) || r() < 0.45) continue;
    const L = U(6, 12), type = H.homes ? 'skiff' : pick(L), [L0, B0, deckY] = HULLS[type], s = L / L0, Bm = B0 * Math.pow(s, 0.75), x = p[0] + nx * (WW / 2 + 0.16 + Bm / 2), z = p[1] + nz * (WW / 2 + 0.16 + Bm / 2), dir = r() < 0.5 ? 1 : -1, yaw = Math.atan2(-g.ux * dir, -g.uz * dir) + (r() - 0.5) * 0.02, b = box(x, z, -Math.sin(yaw), -Math.cos(yaw), L / 2, Bm / 2);
    if (free(b, p, 1.2)) addBoat({ type, x, z, yaw, L, B: Bm, s, sy: Math.pow(s, 0.8), deckY, walk: g, n: [nx, nz], at, inward: false, id: boats.length });
  }
  // Guide piles: at the ends of every second finger and along the walks, wherever no boat lies.
  const piles = [], boxes = [], posts = [], lamps = [], cleats = [], lines = [], cords = [];
  const clearAt = (x, z, rad) => !B.hit(box(x, z, 1, 0, rad, rad)) && !shore.some(([a, b]) => near([x, z], a, b).d < rad + 0.3);
  const pile = (x, z) => { if (clearAt(x, z, 0.28) && !piles.some(p => hyp(p[0] - x, p[1] - z) < 5)) piles.push([x, z]); };
  M.fingers.forEach((f, i) => { if (i % 2 === 0) pile(f.tip[0] + f.dx * 0.32, f.tip[1] + f.dz * 0.32); });
  for (const g of M.segs) { for (let at = 1; at < g.L; at += 17) for (const side of [1, -1]) pile(g.a[0] + g.ux * at - g.uz * side * (WW / 2 + 0.24), g.a[1] + g.uz * at + g.ux * side * (WW / 2 + 0.24)); }
  // Furniture: a power post and a box at the foot of fingers, lamps along the walks.
  M.fingers.forEach((f, i) => { const p = (u, v) => [f.root[0] + f.ux * u + f.dx * v, f.root[1] + f.uz * u + f.dz * v]; if (i % 2 === 0) posts.push([...p(0.75, 0.82), Math.atan2(f.dx, f.dz)]); if (r() < 0.7) boxes.push([...p(-1.0 - r() * 0.3, 0.76), Math.atan2(f.dx, f.dz), r()]); });
  for (const g of M.segs) for (let at = 4 + ((g.s * 7) % 5); at < g.L; at += 23) lamps.push([g.a[0] + g.ux * at + g.uz * 0.98, g.a[1] + g.uz * at - g.ux * 0.98]);
  // Lines from cleat to cleat. [boat, where on the boat (its own frame), where on the dock, sag]
  const local = (b, wx, wz) => { const dx = wx - b.x, dz = wz - b.z, c = Math.cos(b.yaw), s = Math.sin(b.yaw); return [c * dx - s * dz, s * dx + c * dz]; };
  const Y = DECK + 0.08;
  // A cleat is on the deck: the nearest place of any float to where it was wanted.
  const snap = (x, z) => { let best = null, least = 1e9; for (const d of deck) { if (Math.abs(x - d.x) > d.R + 3 || Math.abs(z - d.z) > d.R + 3) continue; const u = (x - d.x) * d.ux + (z - d.z) * d.uz, v = -(x - d.x) * d.uz + (z - d.z) * d.ux, cu = clamp(u, 0.12 - d.hl, d.hl - 0.12), cv = clamp(v, 0.09 - d.hw, d.hw - 0.09), q = hyp(u - cu, v - cv); if (q < least) { least = q; best = [d.x + d.ux * cu - d.uz * cv, d.z + d.uz * cu + d.ux * cv]; } } return best ?? [x, z]; };
  for (const b of boats) {
    if (b.type === 'house') { const f = b.finger, [fx] = local(b, f.root[0], f.root[1]), sx = Math.sign(fx) || 1; for (const k of [-0.4, 0.4]) { const q = [sx * b.B * 0.5, 0.62, k * b.L], d = (b.x - f.root[0]) * f.dx + (b.z - f.root[1]) * f.dz + (b.inward ? k : -k) * b.L; const p = [f.root[0] + f.dx * clamp(d, 1.4, f.len) + b.n[0] * FW * 0.32, f.root[1] + f.dz * clamp(d, 1.4, f.len) + b.n[1] * FW * 0.32]; const o = snap(...p); lines.push({ b: b.id, q, p: [o[0], Y, o[1]], sag: 0.16 }); cleats.push([o[0], o[1], Math.atan2(f.dx, f.dz)]); } continue; }
    const H2 = b.deckY * b.sy, ux = -Math.sin(b.yaw), uz = -Math.cos(b.yaw);
    const W = (qx, qz) => [b.x + Math.cos(b.yaw) * qx + Math.sin(b.yaw) * qz, b.z - Math.sin(b.yaw) * qx + Math.cos(b.yaw) * qz];
    const make = (qx, qy, qz, p, sag) => { const o = snap(p[0], p[1]); lines.push({ b: b.id, q: [qx, qy, qz], p: [o[0], Y, o[1]], sag }); cleats.push([o[0], o[1], Math.atan2(p[2] ?? ux, p[3] ?? uz)]); };
    if (b.finger) {
      const f = b.finger, [fx] = local(b, f.root[0] + f.dx * (b.L / 2 + 1.5), f.root[1] + f.dz * (b.L / 2 + 1.5)), sx = Math.sign(fx) || 1;
      const onFinger = d => { d = clamp(d, 0.7, f.len - 0.15); return [f.root[0] + f.dx * d + b.n[0] * FW * 0.32, f.root[1] + f.dz * d + b.n[1] * FW * 0.32, f.dx, f.dz]; };
      const along = qz => { const w = W(0, qz); return (w[0] - f.root[0]) * f.dx + (w[1] - f.root[1]) * f.dz; };
      const end = b.inward ? -0.42 : 0.42, far = -end; // which end of the boat is at the walk
      const q = W(sx * b.B * 0.28, end * b.L), o = (q[0] - f.root[0]) * f.ux + (q[1] - f.root[1]) * f.uz, side = Math.sign(b.n[0] * f.ux + b.n[1] * f.uz) || 1;
      make(sx * b.B * 0.24, H2, end * b.L, [f.root[0] + f.ux * (o + side * 0.9) + f.dx * 0.98, f.root[1] + f.uz * (o + side * 0.9) + f.dz * 0.98, f.ux, f.uz], 0.14);
      make(sx * b.B * 0.42, H2, far * b.L, onFinger(along(far * b.L) + 0.9), 0.2); make(sx * b.B * 0.48, H2, 0, onFinger(along(0) - (b.inward ? -1 : 1) * b.L * 0.2), 0.08);
      const post = posts.find(p => hyp(p[0] - f.root[0], p[1] - f.root[1]) < 2.5); if (post && b.L > 7 && r() < 0.5) cords.push({ b: b.id, q: [sx * b.B * 0.4, H2 + 0.05, end * b.L * 0.7], p: [post[0], DECK + 0.75, post[1]], sag: 0.75 });
    } else {
      const g = b.walk, [fx] = local(b, b.x - b.n[0], b.z - b.n[1]), sx = Math.sign(fx) || 1;
      const onWalk = d => [g.a[0] + g.ux * d + b.n[0] * (WW / 2 - 0.16), g.a[1] + g.uz * d + b.n[1] * (WW / 2 - 0.16), g.ux, g.uz], dir = Math.sign(ux * g.ux + uz * g.uz) || 1;
      for (const [k, sag] of [[-0.42, 0.18], [0.42, 0.18]]) make(sx * b.B * 0.36, H2, k * b.L, onWalk(clamp(b.at - k * b.L * dir * 1.18, 0.2, g.L - 0.2)), sag);
    }
  }
  // Gangways come down from the quay to the walk ends that reach the shore.
  const gangways = [];
  for (const [w, l] of M.walks.entries()) for (const end of [0, 1]) {
    const e = end ? l.at(-1) : l[0], nxt = end ? l.at(-2) : l[1]; let best = null; for (const [a, c] of shore) { const n = near(e, a, c); if (!best || n.d < best.d) best = n; }
    if (!best || best.d > 9) continue; const Lw = hyp(nxt[0] - e[0], nxt[1] - e[1]), ix = (nxt[0] - e[0]) / Lw, iz = (nxt[1] - e[1]) / Lw;
    let ox = best.x - e[0], oz = best.z - e[1], d = hyp(ox, oz); if (d < 0.4) { ox = -ix; oz = -iz; d = 1; } ox /= d; oz /= d;
    const q = [best.x + ox * 1.4, best.z + oz * 1.4], foot = [e[0] + ix * 2.6, e[1] + iz * 2.6];
    if (!gangways.some(g => hyp(g.q[0] - q[0], g.q[1] - q[1]) < 8)) gangways.push({ q, foot, walk: w });
  }
  // Posts, boxes and lamps may not stand where a gangway lands.
  const landing = p => gangways.some(g => near(p, g.foot, g.q).d < 1.3);
  return { key, H, deck, solid: M.solid, shore, ring: M.ring, fingers: M.fingers, segs: M.segs, boats, piles, boxes: boxes.filter(p => !landing(p)), posts: posts.filter(p => !landing(p)), lamps: lamps.filter(p => !landing(p)), cleats, lines, cords, gangways };
}
