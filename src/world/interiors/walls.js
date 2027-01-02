// The walls of a plan with their thickness: for every room the outline between its walls, and along it what stands behind each stretch, the doors and the windows.
// A room outline runs with the room on its left. All lengths in millimetres of the plan.
import { area, clip, holds, inset, tidy } from './shape.js';
import { onLanding } from './stoop.js';
import { ceiling, heads } from './lids.js';

// A dead end that nobody can stand in is walled up: what a slanting house wall leaves beside a stair, or two closets between them. p: outline with the room on its left. keep(q): something in this piece has to stay in reach.
function pockets(p, keep) {
  if (area([p]) < 0) return p;
  for (let go = true; go && p.length > 4;) { go = false; const n = p.length, whole = area([p]);
    for (let i = 0; i < n && !go; i++) for (let m = 1; m <= 4 && m < n - 2; m++) {
      const a = p[i], b = p[(i + 1) % n], c = p[(i + m) % n], d = p[(i + m + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), M = Math.hypot(d[0] - c[0], d[1] - c[1]); if (L < 300 || M < 300) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; if ((t[0] * (d[0] - c[0]) + t[1] * (d[1] - c[1])) / M > -0.96) continue; // two walls that face each other, and what closes the end between them
      const u = v => (v[0] - a[0]) * t[0] + (v[1] - a[1]) * t[1], w = v => (v[1] - a[1]) * t[0] - (v[0] - a[0]) * t[1], uc = u(c), ud = u(d), wc = w(c), wd = w(d); if (wc < -5 || wd < -5 || uc - ud < 300) continue; let s = Math.max(0, ud); const at = x => wd + (wc - wd) * (x - ud) / (uc - ud); if (at(s) > NARROW) { if (wd <= wc) continue; s = ud + (NARROW - wd) / (wc - wd) * (uc - ud); } if (Math.max(L, uc) - s < 500 || s > L - 200 || s > uc - 200) continue;
      const mid = Array.from({ length: m }, (_, k) => p[(i + 1 + k) % n]); if (mid.some(v => w(v) < -5 || w(v) > NARROW + 5 || u(v) < s + 100)) continue; const P0 = [a[0] + t[0] * s, a[1] + t[1] * s].map(Math.round), f = (s - ud) / (uc - ud), P1 = [d[0] + (c[0] - d[0]) * f, d[1] + (c[1] - d[1]) * f].map(Math.round), piece = [P0, ...mid, P1], size = area([piece]); if (size > whole * 0.4 || whole - size < 0.8 || keep(piece)) continue;
      const rest = []; for (let k = i + m + 1; k <= i + n; k++) rest.push(p[k % n]); const near = (q, v) => Math.hypot(q[0] - v[0], q[1] - v[1]) < 12; if (!near(rest.at(-1), P0)) rest.push(P0); if (!near(rest[0], P1)) rest.push(P1); if (rest.length < 3 || area([rest]) < whole * 0.55) continue; p = rest; go = true; break;
    } }
  return p;
}
// Does a piece of a room hold a window, a door, steps, or the foot or head of a flight?
function needed(P, z, l, q) {
  const near = (v, far) => { if (holds([q], v[0], v[1])) return true; return q.some((a, i) => { const b = q[(i + 1) % q.length], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((v[0] - a[0]) * x + (v[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(v[0] - a[0] - x * t, v[1] - a[1] - y * t) < far; }); };
  if (l.wins.some(w => near(w.at, 260)) || l.doors.some(d => near(d.at, 400)) || P.doors.some(d => d.k === z.k && (d.a === z.id || d.b === z.id) && near([(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2], 330))) return true; if (z.step && near([(z.step.rect[0] + z.step.rect[2]) / 2, (z.step.rect[1] + z.step.rect[3]) / 2], 300)) return true;
  return P.stairs.some(f => f.from === z.k && near([f.path[0][0], f.path[0][2]], 520) || f.to === z.k && near([f.path.at(-1)[0], f.path.at(-1)[2]], 520));
}
export const under = (top, a, b) => { let h = 1e9; for (const [u0, u1, h0, h1] of top) { if (u1 < a || u0 > b) continue; const at = u => h0 + (h1 - h0) * (u - u0) / (u1 - u0); h = Math.min(h, at(Math.max(a, u0)), at(Math.min(b, u1))); } return h; }; // the lowest place of a sloping top between a and b
export const THIN = 60, THICK = 95; // half a wall: inside a home, and between homes or towards a stair
const SOLID = /stair|well|lift|void/, SLOT = 180, NARROW = 460; // SLOT: what is left of a room beside a stair must be deeper than this; NARROW: a dead end must be wider than this

// -> Map of zone id -> { loops, segs: [{ a, b, t, n, L, to, doors: [{ s0, s1, door }], wins: [{ s0, s1, sill, head, win }] }] }; to: the zone behind the wall, -1 outside. n points into the room.
export function roomsOf(P) {
  const out = new Map(), levels = new Map(); for (const z of P.zones) { if (!levels.has(z.k)) levels.set(z.k, []); levels.get(z.k).push(z); }
  for (const [k, zs] of levels) {
    const l = P.at.get(k), lines = new Map(), key = (c, w) => c * 2 + w; // borders of all zones on this floor by their line
    for (const z of zs) for (const p of z.loops) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], w = a[0] === b[0] ? 0 : a[1] === b[1] ? 1 : -1; if (w < 0) continue; const q = key(w ? a[1] : a[0], w); if (!lines.has(q)) lines.set(q, []); lines.get(q).push([w ? a[0] : a[1], w ? b[0] : b[1], z]); }
    const rise = z => Math.round((z.y - l.y) * 1000), thickOf = (z, o) => (o === null ? 0 : SOLID.test(o.use) || SOLID.test(z.use) || o.home !== z.home || o.public !== z.public ? THICK : THIN);
    for (const z of zs) {
      if (SOLID.test(z.use) && z.use !== 'stair') continue; const behind = new Map(), loops = [];
      for (const p of z.loops) { const r = []; for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], w = a[0] === b[0] ? 0 : a[1] === b[1] ? 1 : -1; if (w < 0) { r.push([a, slant(z, zs, a, b)]); continue; } // where another zone begins behind the wall, the outline gets a point
        const s0 = w ? a[0] : a[1], s1 = w ? b[0] : b[1], dir = Math.sign(s1 - s0), hit = (lines.get(key(w ? a[1] : a[0], w)) ?? []).filter(e => e[2] !== z && Math.sign(e[1] - e[0]) === -dir && Math.min(Math.max(e[0], e[1]), Math.max(s0, s1)) - Math.max(Math.min(e[0], e[1]), Math.min(s0, s1)) > 0), cuts = [s0, s1]; for (const e of hit) for (const v of [e[0], e[1]]) if ((v - s0) * dir > 0 && (s1 - v) * dir > 0) cuts.push(v); cuts.sort((q, v) => (q - v) * dir); let last; for (let j = 0; j + 1 < cuts.length; j++) { if (cuts[j] === cuts[j + 1]) continue; const mid = (cuts[j] + cuts[j + 1]) / 2, e = hit.find(h => (h[0] - mid) * (h[1] - mid) < 0), o = e ? e[2] : null; if (j && last === o) continue; last = o; r.push([w ? [cuts[j], a[1]] : [a[0], cuts[j]], o]); } }
        level(r); r.forEach(([q, o], i) => behind.set(q[0] + ',' + q[1] + '>' + r[(i + 1) % r.length][0].join(), o)); loops.push(r.map(q => q[0])); }
      const get = (a, b) => behind.get(a[0] + ',' + a[1] + '>' + b[0] + ',' + b[1]), whole = z.use === 'stair' ? loops : inset(loops, (a, b) => thickOf(z, get(a, b) ?? null)), inner = z.use === 'stair' || !whole ? whole : whole.map(p => pockets(p, q => needed(P, z, l, q))); if (!inner || !inner.length || area(inner) < 0.12) { out.set(z.id, { loops: [], segs: [], area: 0 }); continue; }
      // which stretch of the old outline does each inner wall come from? The one that lies right behind it.
      const old = loops.flatMap(p => p.map((a, i) => ({ a, b: p[(i + 1) % p.length], o: get(a, p[(i + 1) % p.length]) ?? null }))).map(e => { const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]); return { ...e, L, t: [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L], w: z.use === 'stair' ? 0 : thickOf(z, e.o) }; }); // a stairwell keeps its full size, the walls around it belong to its neighbours
      const segs = []; for (const p of inner) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], s = { a, b, t, n, L, to: -1, doors: [], wins: [], parts: [] }; let best = 0; for (const e of old) { if (e.t[0] * t[0] + e.t[1] * t[1] < 0.999) continue; const off = (a[0] - e.a[0]) * n[0] + (a[1] - e.a[1]) * n[1]; if (Math.abs(off - e.w) > 40) continue; const u0 = (e.a[0] - a[0]) * t[0] + (e.a[1] - a[1]) * t[1], c = Math.min(L, u0 + e.L) - Math.max(0, u0); if (c > 30) s.parts.push({ s0: Math.max(0, u0), s1: Math.min(L, u0 + e.L), to: e.o ? e.o.id : -1, w: e.w }); if (c > best) { best = c; s.to = e.o ? e.o.id : -1; s.w = e.w; } } segs.push(s); }
      out.set(z.id, { loops: inner, segs, area: area(inner) });
      // A low entrance can have a window in the taller wall above it.
      // Keep this wall out of the walking plan below the ceiling.
      const soffit = z.step?.soffit, high = soffit && overLanding(inner, soffit);
      const faces = high ? [...segs, high] : segs;
      for (const q of [...l.wins, ...l.doors.filter(d => d.kind === 'garage')]) hang(faces, q.at, [-q.n[0], -q.n[1]], q.w * 1000, 130, (s, s0, s1) => { if (q.kind === 'garage') s.doors.push({ s0, s1, garage: true, head: 2100 }); else { const d = rise(z), sill = Math.max(z.step?.up > 0 && onLanding(z.step, q.at) ? -Math.round(z.step.up * 1000) : 0, q.sill - d), head = Math.min(q.head - d, Math.round(z.h * 1000) - 25); if (head > sill + 60) s.wins.push({ s0, s1, sill, head, win: q }); } });
      for (const q of l.seats ?? []) { const h = q.h - rise(z), b = h > 40 && h < z.h * 600 && inBay(q, inner, segs, h); if (b) (out.get(z.id).seats ??= []).push(b); }
      if (z.lid || high) { const c = ceiling(P.S.tops, high ? [soffit, ...(l.over ?? [])] : l.over ?? [], inner, z.y * 1000, z.h * 1000); if (c) { out.get(z.id).lid = c; if (high) c.above = high; for (const s of segs) { const t = heads(c, s); if (!t) continue; s.top = t; for (const w of s.wins) w.head = Math.max(w.sill + 60, Math.min(w.head, under(t, w.s0, w.s1) - 20)); } } }
      const caps = (l.caps ?? []).map(c => cap(c, segs, rise(z), Math.round(z.h * 1000))).filter(Boolean); if (high) caps.push({ seg: high, y: high.cap, loop: [] }); if (caps.length) out.get(z.id).caps = caps;
    }
    // A wall may end in the middle of a window. past: how far this room closes the window beyond its own part, in metres, left and right: to the end of the window, or half way to the part of the next room (windowIn in solids.js).
    const shares = new Map(); for (const z of zs) for (const s of out.get(z.id)?.segs ?? []) for (const w of s.wins) { const m = (w.win.at[0] - s.a[0]) * s.t[0] + (w.win.at[1] - s.a[1]) * s.t[1]; if (!shares.has(w.win)) shares.set(w.win, []); shares.get(w.win).push({ w, lo: w.s0 - m, hi: w.s1 - m }); }
    for (const [q, l] of shares) { l.sort((p, o) => p.lo - o.lo); l.forEach((p, i) => { p.w.past = [i ? (p.lo - l[i - 1].hi) / 2 : p.lo + q.w * 500, i < l.length - 1 ? (l[i + 1].lo - p.hi) / 2 : q.w * 500 - p.hi].map(v => Math.max(0, v) / 1000); }); }
    // Between a stairwell and a house wall that does not run square to it a strip of the hall is left, too thin to be there at all: nothing is open on that side.
    const thin = (o, s, m, d) => !holds(o.loops, s.a[0] + s.t[0] * m - s.n[0] * d, s.a[1] + s.t[1] * m - s.n[1] * d);
    for (const z of zs) { if (z.use !== 'stair') continue; for (const s of out.get(z.id)?.segs ?? []) s.parts = s.parts.flatMap(p => { const o = p.to >= 0 && !SOLID.test(P.zones[p.to].use) ? out.get(p.to) : null; if (!o) return [p]; const n = Math.max(1, Math.round((p.s1 - p.s0) / 120)), L = []; for (let i = 0; i < n; i++) { const a = p.s0 + (p.s1 - p.s0) * i / n, b = p.s0 + (p.s1 - p.s0) * (i + 1) / n, to = thin(o, s, (a + b) / 2, THICK + SLOT) ? -1 : p.to; if (L.at(-1)?.to === to) L.at(-1).s1 = b; else L.push({ ...p, s0: a, s1: b, to }); } return L; }); }
    // a room beside a light shaft has a window onto it, with frosted glass
    for (const z of zs) { const r = out.get(z.id); if (!r || SOLID.test(z.use) || /closet|store|hall|corridor/.test(z.name)) continue; for (const s of r.segs) for (const p of s.parts) { if (p.to < 0 || !P.zones[p.to].well || s.wins.some(w => w.win.shaft !== undefined)) continue; const L = p.s1 - p.s0, w = Math.min(L - 160, /bath|wc/.test(z.name) ? 560 : 760); if (w < 420) continue; const m = (p.s0 + p.s1) / 2; s.wins.push({ s0: m - w / 2, s1: m + w / 2, sill: /bath|wc|kitchen/.test(z.name) ? 1250 : 950, head: Math.min(2080, l.h * 1000 - 200), win: { shaft: p.to, cover: 0, seed: (z.id * 37 + 11) % 256, deep: 130, w: w / 1000, frame: 1 } }); } }
    for (const d of P.doors) if (d.k === k) for (const id of [d.a, d.b]) { const r = out.get(id); if (!r) continue; const z = P.zones[id], H = Math.round(z.h * 1000), y = d.b < 0 ? d.y ?? z.y : Math.max(P.zones[d.a].y, P.zones[d.b].y), sill = Math.abs(y - z.y) < 0.02 ? 0 : Math.round((y - z.y) * 1000), head = d.head ? sill + d.head : d.top ? Math.min(H - 40, sill + 2600, Math.max(sill + 1950, Math.round((d.top - z.y) * 1000))) : 0; const c = [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2]; hang(r.segs, c, null, d.w, 420, (s, s0, s1) => s.doors.push({ s0, s1, door: d, ...(head ? { head } : {}), ...(sill ? { sill } : {}) }), d); }
  } return out;
}
// The part that belongs to this room of a bay that is filled up to its foot. Its walls get foot: [[s0, s1, where they begin], ...].
// -> { loop, n, h, at, w, d: the rectangle round it, front: length of its open side }
function inBay(q, inner, segs, h) {
  const { n } = q, t = [n[1], -n[0]], loop = inner.filter(p => area([p]) > 0).map(p => clip(p, q.loop)).filter(p => p.length > 2).sort((a, b) => area([b]) - area([a]))[0]; if (!loop || area([loop]) < 0.06) return null; const us = loop.map(v => v[0] * t[0] + v[1] * t[1]), vs = loop.map(v => v[0] * n[0] + v[1] * n[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), open = us.filter((u, i) => vs[i] > v1 - 8), front = Math.max(...open) - Math.min(...open); if (v1 < q.v - 60 || front < 200) return null; // a wall shuts it off from the room
  loop.forEach((a, i) => { const j = (i + 1) % loop.length, b = loop[j]; if (vs[i] > v1 - 8 && vs[j] > v1 - 8) return; const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const s of segs) { if ((b[0] - a[0]) * s.t[0] + (b[1] - a[1]) * s.t[1] < 0.998 * L || Math.abs((a[0] - s.a[0]) * s.n[0] + (a[1] - s.a[1]) * s.n[1]) > 25) continue; const u = (a[0] - s.a[0]) * s.t[0] + (a[1] - s.a[1]) * s.t[1], c = Math.max(0, u), e = Math.min(s.L, u + L); if (e - c > 15) (s.foot ??= []).push([c < 12 ? 0 : c, e > s.L - 12 ? s.L : e, h]); } });
  return { loop, n, h, at: [0, 1].map(e => Math.round(t[e] * (u0 + u1) / 2 + n[e] * (v0 + v1) / 2)), w: Math.round(u1 - u0), d: Math.round(v1 - v0), front: Math.round(front) };
}
function overLanding(inner, { loop, end, h }) {
  const part = inner.filter(p => area([p]) > 0).map(p => clip(p, loop)).find(p => p.some(t => t[1] === end));
  const edge = part?.filter(t => t[1] === end).sort((p, q) => p[0] - q[0]);
  if (!edge || edge.length < 2) return null;
  const a = edge[0], b = edge.at(-1), L = b[0] - a[0];
  if (L < 720) return null;
  return { a, b, t: [1, 0], n: [0, 1], L, to: -1, w: 0, doors: [], wins: [],
    parts: [{ s0: 0, s1: L, to: -1, w: 0 }], cap: h };
}
// The lights above a shop's windows go straight on where the door stands back in its recess. There the walls of the recess end under the lights and the room goes on above it, up to the glass.
// -> { loop: the recess in plan, y: height of its roof, seg: the wall with the lights in it }; the walls of the recess get low: how high they stand.
function cap(c, segs, d, top) {
  const L = Math.hypot(c.q[0] - c.p[0], c.q[1] - c.p[1]), y = c.sill - d - 40, head = Math.min(c.head - d, top - 25), i0 = segs.findIndex(s => s.to === -1 && Math.hypot(s.a[0] - c.p[0], s.a[1] - c.p[1]) < 160); if (i0 < 0 || y < 1800 || head < y + 100) return null; const chain = [];
  for (let s = segs[i0]; s && s.to === -1 && chain.length < 9;) { chain.push(s); if (Math.hypot(s.b[0] - c.q[0], s.b[1] - c.q[1]) < 160) break; const b = s.b; s = segs.find(q => q.a[0] === b[0] && q.a[1] === b[1]); if (!s) return null; } const e = chain.at(-1); if (chain.length < 2 || Math.hypot(e.b[0] - c.q[0], e.b[1] - c.q[1]) >= 160) return null; for (const s of chain) s.low = y;
  const a = chain[0].a, b = e.b, M = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / M, (b[1] - a[1]) / M], g = M / 2 - L / 2; return { loop: [a, b, ...chain.slice(1).map(s => s.a).reverse()], y, seg: { a, b, t, n: [-t[1], t[0]], L: M, to: -1, w: 0, doors: [], wins: [{ s0: Math.max(0, g), s1: Math.min(M, g + L), sill: y + 40, head, win: c }], parts: [{ s0: 0, s1: M, to: -1, w: 0 }], cap: y } };
}
function slant(z, zs, a, b) { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const o of zs) if (o !== z) for (const p of o.loops) for (let i = 0; i < p.length; i++) { const c = p[i], d = p[(i + 1) % p.length]; if ((d[0] - c[0]) * (b[0] - a[0]) + (d[1] - c[1]) * (b[1] - a[1]) >= 0) continue; const M = Math.hypot(d[0] - c[0], d[1] - c[1]), off = ((mx - c[0]) * (d[1] - c[1]) - (mz - c[1]) * (d[0] - c[0])) / M, s = ((mx - c[0]) * (d[0] - c[0]) + (mz - c[1]) * (d[1] - c[1])) / M; if (Math.abs(off) < 5 && s > 0 && s < M && Math.abs((d[0] - c[0]) * (b[1] - a[1]) - (d[1] - c[1]) * (b[0] - a[0])) < 0.02 * L * M) return o; } return null; }
// Cutting and joining leaves bends of a millimetre or two in a slanted wall. A wall with the same thing behind it all along goes straight over them.
function level(r) { for (let go = true; go && r.length > 4;) { go = false; for (let i = 0; i < r.length; i++) { const n = r.length, [a, o] = r[(i + n - 1) % n], [p, q] = r[i], b = r[(i + 1) % n][0]; if ((o ?? null) !== (q ?? null) || a[0] === p[0] && p[0] === b[0] || a[1] === p[1] && p[1] === b[1]) continue; const x = b[0] - a[0], z = b[1] - a[1], L = Math.hypot(x, z), u = L ? ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / L : -1; if (u < 1 || u > L - 1 || Math.abs((p[0] - a[0]) * z - (p[1] - a[1]) * x) / L > 3) continue; r.splice(i, 1); go = true; break; } } }
// Finds the wall of a room at a point and cuts the opening into it: the nearest one, and rather one that is as wide as the opening than the short piece beside it.
function hang(segs, at, n, w, reach, add, door) {
  let best = null, bd = 1e9; for (const s of segs) { if (n && s.n[0] * n[0] + s.n[1] * n[1] < 0.985) continue; if (door) { const x = door.q[0] - door.p[0], y = door.q[1] - door.p[1]; if (Math.abs(x * s.t[0] + y * s.t[1]) < (door.b < 0 ? 0.8 : 0.96) * Math.hypot(x, y)) continue; } const u = (at[0] - s.a[0]) * s.t[0] + (at[1] - s.a[1]) * s.t[1], v = Math.abs((at[0] - s.a[0]) * s.n[0] + (at[1] - s.a[1]) * s.n[1]); if (u < -w * 0.4 || u > s.L + w * 0.4 || v > reach) continue; const c = v + (1 - (Math.min(s.L, u + w / 2) - Math.max(0, u - w / 2)) / w) * 400; if (c < bd) { bd = c; best = [s, u]; } }
  if (!best) return false; const [s, u] = best; add(s, Math.max(0, u - w / 2), Math.min(s.L, u + w / 2)); return true;
}
export { tidy };
