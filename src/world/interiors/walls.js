// The walls of a plan with their thickness: for every room the outline between its walls, and along it what stands behind each stretch, the doors and the windows.
// A room outline runs with the room on its left. All lengths in millimetres of the plan.
import { area, inset, tidy } from './shape.js';
import { onLanding } from './stoop.js';

export const THIN = 60, THICK = 95; // half a wall: inside a home, and between homes or towards a stair
const SOLID = /stair|well|lift|void/;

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
        r.forEach(([q, o], i) => behind.set(q[0] + ',' + q[1] + '>' + r[(i + 1) % r.length][0].join(), o)); loops.push(r.map(q => q[0])); }
      const get = (a, b) => behind.get(a[0] + ',' + a[1] + '>' + b[0] + ',' + b[1]), inner = z.use === 'stair' ? loops : inset(loops, (a, b) => thickOf(z, get(a, b) ?? null)); if (!inner || !inner.length || area(inner) < 0.12) { out.set(z.id, { loops: [], segs: [], area: 0 }); continue; }
      // which stretch of the old outline does each inner wall come from? The one that lies right behind it.
      const old = loops.flatMap(p => p.map((a, i) => ({ a, b: p[(i + 1) % p.length], o: get(a, p[(i + 1) % p.length]) ?? null }))).map(e => { const L = Math.hypot(e.b[0] - e.a[0], e.b[1] - e.a[1]); return { ...e, L, t: [(e.b[0] - e.a[0]) / L, (e.b[1] - e.a[1]) / L], w: thickOf(z, e.o) }; });
      const segs = []; for (const p of inner) for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 2) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-t[1], t[0]], s = { a, b, t, n, L, to: -1, doors: [], wins: [], parts: [] }; let best = 0; for (const e of old) { if (e.t[0] * t[0] + e.t[1] * t[1] < 0.999) continue; const off = (a[0] - e.a[0]) * n[0] + (a[1] - e.a[1]) * n[1]; if (Math.abs(off - e.w) > 40) continue; const u0 = (e.a[0] - a[0]) * t[0] + (e.a[1] - a[1]) * t[1], c = Math.min(L, u0 + e.L) - Math.max(0, u0); if (c > 30) s.parts.push({ s0: Math.max(0, u0), s1: Math.min(L, u0 + e.L), to: e.o ? e.o.id : -1, w: e.w }); if (c > best) { best = c; s.to = e.o ? e.o.id : -1; s.w = e.w; } } segs.push(s); }
      out.set(z.id, { loops: inner, segs, area: area(inner) });
      for (const q of [...l.wins, ...l.doors.filter(d => d.kind === 'garage')]) hang(segs, q.at, [-q.n[0], -q.n[1]], q.w * 1000, 130, (s, s0, s1) => { if (q.kind === 'garage') s.doors.push({ s0, s1, garage: true, head: 2100 }); else { const d = rise(z), sill = Math.max(z.step?.up > 0 && onLanding(z.step, q.at) ? -Math.round(z.step.up * 1000) : 0, q.sill - d), head = Math.min(q.head - d, Math.round(z.h * 1000) - 25); if (head > sill + 60) s.wins.push({ s0, s1, sill, head, win: q }); } });
      const caps = (l.caps ?? []).map(c => cap(c, segs, rise(z), Math.round(z.h * 1000))).filter(Boolean); if (caps.length) out.get(z.id).caps = caps;
    }
    // a room beside a light shaft has a window onto it, with frosted glass
    for (const z of zs) { const r = out.get(z.id); if (!r || SOLID.test(z.use) || /closet|store|hall|corridor/.test(z.name)) continue; for (const s of r.segs) for (const p of s.parts) { if (p.to < 0 || !P.zones[p.to].well || s.wins.some(w => w.win.shaft !== undefined)) continue; const L = p.s1 - p.s0, w = Math.min(L - 160, /bath|wc/.test(z.name) ? 560 : 760); if (w < 420) continue; const m = (p.s0 + p.s1) / 2; s.wins.push({ s0: m - w / 2, s1: m + w / 2, sill: /bath|wc|kitchen/.test(z.name) ? 1250 : 950, head: Math.min(2080, l.h * 1000 - 200), win: { shaft: p.to, cover: 0, seed: (z.id * 37 + 11) % 256, deep: 130, w: w / 1000, frame: 1 } }); } }
    for (const d of P.doors) if (d.k === k) for (const id of [d.a, d.b]) { const r = out.get(id); if (!r) continue; const z = P.zones[id], H = Math.round(z.h * 1000), y = d.b < 0 ? d.y ?? z.y : Math.max(P.zones[d.a].y, P.zones[d.b].y), sill = Math.abs(y - z.y) < 0.02 ? 0 : Math.round((y - z.y) * 1000), head = d.head ? sill + d.head : d.top ? Math.min(H - 40, sill + 2600, Math.max(sill + 1950, Math.round((d.top - z.y) * 1000))) : 0; const c = [(d.p[0] + d.q[0]) / 2, (d.p[1] + d.q[1]) / 2]; hang(r.segs, c, null, d.w, 420, (s, s0, s1) => s.doors.push({ s0, s1, door: d, ...(head ? { head } : {}), ...(sill ? { sill } : {}) }), d); }
  } return out;
}
// The lights above a shop's windows go straight on where the door stands back in its recess. There the walls of the recess end under the lights and the room goes on above it, up to the glass.
// -> { loop: the recess in plan, y: height of its roof, seg: the wall with the lights in it }; the walls of the recess get low: how high they stand.
function cap(c, segs, d, top) {
  const L = Math.hypot(c.q[0] - c.p[0], c.q[1] - c.p[1]), y = c.sill - d - 40, head = Math.min(c.head - d, top - 25), i0 = segs.findIndex(s => s.to === -1 && Math.hypot(s.a[0] - c.p[0], s.a[1] - c.p[1]) < 160); if (i0 < 0 || y < 1800 || head < y + 100) return null; const chain = [];
  for (let s = segs[i0]; s && s.to === -1 && chain.length < 9;) { chain.push(s); if (Math.hypot(s.b[0] - c.q[0], s.b[1] - c.q[1]) < 160) break; const b = s.b; s = segs.find(q => q.a[0] === b[0] && q.a[1] === b[1]); if (!s) return null; } const e = chain.at(-1); if (chain.length < 2 || Math.hypot(e.b[0] - c.q[0], e.b[1] - c.q[1]) >= 160) return null; for (const s of chain) s.low = y;
  const a = chain[0].a, b = e.b, M = Math.hypot(b[0] - a[0], b[1] - a[1]), t = [(b[0] - a[0]) / M, (b[1] - a[1]) / M], g = M / 2 - L / 2; return { loop: [a, b, ...chain.slice(1).map(s => s.a).reverse()], y, seg: { a, b, t, n: [-t[1], t[0]], L: M, to: -1, w: 0, doors: [], wins: [{ s0: Math.max(0, g), s1: Math.min(M, g + L), sill: y + 40, head, win: c }], parts: [{ s0: 0, s1: M, to: -1, w: 0 }], cap: y } };
}
function slant(z, zs, a, b) { const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2, L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const o of zs) if (o !== z) for (const p of o.loops) for (let i = 0; i < p.length; i++) { const c = p[i], d = p[(i + 1) % p.length]; if ((d[0] - c[0]) * (b[0] - a[0]) + (d[1] - c[1]) * (b[1] - a[1]) >= 0) continue; const M = Math.hypot(d[0] - c[0], d[1] - c[1]), off = ((mx - c[0]) * (d[1] - c[1]) - (mz - c[1]) * (d[0] - c[0])) / M, s = ((mx - c[0]) * (d[0] - c[0]) + (mz - c[1]) * (d[1] - c[1])) / M; if (Math.abs(off) < 5 && s > 0 && s < M && Math.abs((d[0] - c[0]) * (b[1] - a[1]) - (d[1] - c[1]) * (b[0] - a[0])) < 0.02 * L * M) return o; } return null; }
// Finds the wall of a room at a point and cuts the opening into it.
function hang(segs, at, n, w, reach, add, door) {
  let best = null, bd = reach; for (const s of segs) { if (n && s.n[0] * n[0] + s.n[1] * n[1] < 0.985) continue; if (door) { const x = door.q[0] - door.p[0], y = door.q[1] - door.p[1]; if (Math.abs(x * s.t[0] + y * s.t[1]) < (door.b < 0 ? 0.8 : 0.96) * Math.hypot(x, y)) continue; } const u = (at[0] - s.a[0]) * s.t[0] + (at[1] - s.a[1]) * s.t[1], v = Math.abs((at[0] - s.a[0]) * s.n[0] + (at[1] - s.a[1]) * s.n[1]); if (u < -w * 0.4 || u > s.L + w * 0.4 || v > bd) continue; bd = v; best = [s, u]; }
  if (!best) return false; const [s, u] = best; add(s, Math.max(0, u - w / 2), Math.min(s.L, u + w / 2)); return true;
}
export { tidy };
