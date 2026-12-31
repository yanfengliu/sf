// Finds places for furniture: the floor of a room on small squares, and a helper that tries every spot along the walls or on the open floor and takes the best one that leaves the room walkable and every door free.
// Millimetres of the plan. A piece: { kind, room, at: [x, z] middle, n: [x, z] the way its front looks, w (along the wall), d, h, y (height above the floor), v (0..1, its own chance number) }.
import { Grid, box, holds } from './shape.js';
import { ceilingOf } from './trades.js';
import { liftOpening, splitStair } from './solids.js';

export const CELL = 100, dot = (a, b) => a[0] * b[0] + a[1] * b[1], side = n => [n[1], -n[0]]; // the right-hand side of something that looks towards n
export const pick = (R, list) => list[Math.min(list.length - 1, Math.floor(R() * list.length))], chance = (R, p) => R() < p;

// Does a rectangle on the floor (middle, way it looks, half width, half depth) stand in another one [x, z, nx, nz, half width, half depth]?
function hits(x, z, nx, nz, hw, hd, q) {
  const dx = q[0] - x, dz = q[1] - z, c = Math.abs(nx * q[2] + nz * q[3]), s = Math.abs(nz * q[2] - nx * q[3]);
  return Math.abs(dx * nx + dz * nz) < hd + q[5] * c + q[4] * s && Math.abs(dx * nz - dz * nx) < hw + q[5] * s + q[4] * c && Math.abs(dx * q[2] + dz * q[3]) < q[5] + hd * c + hw * s && Math.abs(dx * q[3] - dz * q[2]) < q[4] + hd * s + hw * c;
}
// ---- the floor of a room on squares of 10 cm: 0 free, 1 taken, 2 keep free (in front of doors); r: what stands there, to the millimetre
class Floor {
  constructor(room) { this.loops = room.loops; this.c = room.area > 300 ? CELL * 2 : CELL; this.g = new Grid(room.loops, this.c); this.u = new Uint8Array(this.g.a.length); this.b = box(room.loops); this.pts = []; this.r = []; }
  each(c, n, w, d, f) { const g = this.g, s = side(n), ex = Math.abs(s[0]) * w / 2 + Math.abs(n[0]) * d / 2, ez = Math.abs(s[1]) * w / 2 + Math.abs(n[1]) * d / 2, i0 = g.col(c[0] - ex), i1 = g.col(c[0] + ex), j0 = g.row(c[1] - ez), j1 = g.row(c[1] + ez); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const x = g.x0 + (i + 0.5) * this.c - c[0], z = g.z0 + (j + 0.5) * this.c - c[1]; if (Math.abs(x * s[0] + z * s[1]) > w / 2 || Math.abs(x * n[0] + z * n[1]) > d / 2) continue; if (f(i >= 0 && j >= 0 && i < g.w && j < g.h ? j * g.w + i : -1) === false) return false; } return true; }
  fits(c, n, w, d, flat = false) { const s = side(n); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) if (!holds(this.loops, c[0] + s[0] * a * (w / 2 - 12) + n[0] * b * (d / 2 - 12), c[1] + s[1] * a * (w / 2 - 12) + n[1] * b * (d / 2 - 12))) return false; return (flat || this.clear(c, n, w, d)) && this.each(c, n, w - 60, d - 60, k => k >= 0 && this.g.a[k] === 1 && (flat || this.u[k] !== 2)); }
  take(c, n, w, d, v = 1) { if (v === 1) this.r.push([c[0], c[1], n[0], n[1], w / 2, d / 2]); this.each(c, n, w, d, k => { if (k >= 0 && this.u[k] !== 1) this.u[k] = v; }); }
  clear(c, n, w, d) { for (const q of this.r) if (hits(c[0], c[1], n[0], n[1], w / 2 - 4, d / 2 - 4, q)) return false; return true; }
  mark() { return [this.u.slice(), this.r.length]; }
  back(m) { this.u = m[0]; this.r.length = m[1]; }
  // Can one walk (50 cm wide) between all the points?
  open(pts) { if (pts.length < 2) return true; const { w, h, a } = this.g, n = w * h, sum = new Int32Array((w + 1) * (h + 1)); for (let j = 0; j < h; j++) { let r = 0; for (let i = 0; i < w; i++) { const k = j * w + i; r += a[k] && this.u[k] !== 1 ? 0 : 1; sum[(j + 1) * (w + 1) + i + 1] = sum[j * (w + 1) + i + 1] + r; } } const ok = new Uint8Array(n), R = this.c > CELL ? 1 : 2, most = 1; for (let j = R; j < h - R; j++) for (let i = R; i < w - R; i++) { const i0 = i - R, i1 = i + R + 1, j0 = j - R, j1 = j + R + 1; if (sum[j1 * (w + 1) + i1] - sum[j0 * (w + 1) + i1] - sum[j1 * (w + 1) + i0] + sum[j0 * (w + 1) + i0] <= most) ok[j * w + i] = 1; }
    const near = p => { const i = this.g.col(p[0]), j = this.g.row(p[1]); let b = -1, bd = 99; for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const q = (j + y) * w + i + x; if (i + x < 0 || j + y < 0 || i + x >= w || j + y >= h || !ok[q]) continue; const d = x * x + y * y; if (d < bd) { bd = d; b = q; } } return b; }, at = pts.map(near); if (at.some(q => q < 0)) return false; const s = [at[0]]; ok[at[0]] = 2; while (s.length) { const k = s.pop(), i = k % w; if (i > 0 && ok[k - 1] === 1) { ok[k - 1] = 2; s.push(k - 1); } if (i < w - 1 && ok[k + 1] === 1) { ok[k + 1] = 2; s.push(k + 1); } if (k >= w && ok[k - w] === 1) { ok[k - w] = 2; s.push(k - w); } if (k + w < n && ok[k + w] === 1) { ok[k + w] = 2; s.push(k + w); } } return at.every(q => ok[q] === 2); }
}

export class Room {
  constructor(P, z, room, R, t, out, uses) {
    Object.assign(this, { P, z, room, R, t, out, uses, from: out.length, F: new Floor(room), old: P.F.era === 'edwardian' || P.F.era === 'marina', A: room.area, H: Math.round(z.h * 1000) }); const b = this.F.b; this.mid = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2]; this.W = b[2] - b[0]; this.D = b[3] - b[1]; this.doors = [];
    for (const s of room.segs) s.open = s.parts.flatMap(p => p.to >= 0 && P.zones[p.to].use === 'stair' ? splitStair(P, z, s, p).filter(q => q[2] !== 'wall') : []); // where there is no wall: the way onto a flight, or a rail beside the hole
    for (const s of room.segs) for (const d of s.doors) { const m = [s.a[0] + s.t[0] * (d.s0 + d.s1) / 2, s.a[1] + s.t[1] * (d.s0 + d.s1) / 2], w = d.s1 - d.s0, wide = d.door?.kind === 'wide', step = d.sill > 60 && d.door?.b >= 0 ? (Math.max(1, Math.ceil(d.sill / 200 - 0.02)) - 1) * 250 : 0, deep = d.garage ? 0 : Math.min(wide ? 650 : Math.max(620, w), Math.min(this.W, this.D) * 0.6) + step; if (!d.garage) { this.F.take([m[0] + s.n[0] * deep / 2, m[1] + s.n[1] * deep / 2], s.n, w + 60, deep, 2); this.doors.push([m[0] + s.n[0] * (330 + step), m[1] + s.n[1] * (330 + step)]); } }
    // Keep the lift door, its button and a place to stand clear.
    if (P.lift && z.home < 0) for (const s of room.segs) for (const p of s.parts) {
      const opening = liftOpening(P, z, s, p);
      if (!opening) continue;
      const { m, half, button, call } = opening;
      const at = (u, depth) => s.a.map((v, i) => v + s.t[i] * u + s.n[i] * depth);
      const lo = Math.min(m - half - 70, button - 40), hi = Math.max(m + half + 70, button + 40);
      s.open.push([lo, hi, 'lift', m, call]);
      this.F.take(at(m, 450), s.n, 2 * half + 320, 900, 2);
      this.F.take(at(call, 450), s.n, 860, 900, 2);
      this.doors.push(at(m, 360), at(call, 360));
    }
    for (const f of P.stairs) for (const [to, p, q] of [[f.a, f.path[0], f.path[1]], [f.b, f.path.at(-1), f.path.at(-2)]]) { if (to !== z.id) continue; const l = Math.hypot(p[0] - q[0], p[2] - q[2]) || 1, n = [(p[0] - q[0]) / l, (p[2] - q[2]) / l]; this.F.take([p[0] + n[0] * 500, p[2] + n[1] * 500], n, f.w + 60, 1000, 2); this.doors.push([p[0] + n[0] * 420, p[2] + n[1] * 420]); } // and so does the floor before the first and after the last step of a flight
    if (z.step) { const r = z.step.rect; this.F.take([(r[0] + r[2]) / 2, (r[1] + r[3]) / 2], [0, 1], r[2] - r[0], r[3] - r[1], 2); this.no = [r[0] - 60, r[1] - 60, r[2] + 60, r[3] + 60]; } // the steps behind the street door stay free, of rugs too
    // Keep the turn from the lift return into the bedroom clear
    // of low fittings, in particular the radiator under a window.
    if (z.liftLane) {
      const [x, y, X, Y] = z.liftLane;
      this.F.take([(x + X) / 2, (y + Y) / 2], [0, 1], X - x, Y - y, 2);
    }
    for (const q of room.seats ?? []) this.F.take(q.at, q.n, q.w, q.d);
    for (const p of this.doors) if (this.F.open([...this.F.pts, p])) this.F.pts.push(p); if (!this.F.pts.length) this.F.pts = this.doors.slice(0, 1); this.lights = room.segs.flatMap(s => s.wins.map(w => [s.a[0] + s.t[0] * (w.s0 + w.s1) / 2, s.a[1] + s.t[1] * (w.s0 + w.s1) / 2]));
  }
  add(kind, at, n, w, d, h, more = {}) { const most = this.H - 25 - (more.y ?? 0); if (h > most && most > 200 && !/lamp|curtain|detector|exit|duct|vent|sign|clock|heater|telly/.test(kind)) { if (kind === 'picture') more = { ...more, y: Math.max(300, more.y - (h - most) - 40) }; else h = most; } const p = { kind, room: this.z.id, k: this.z.k, at: [Math.round(at[0]), Math.round(at[1])], n, w, d, h, y: 0, v: this.R(), ...more }; this.out.push(p); return p; }
  use(kind, at, n, places = 1, piece = null) { const u = { id: this.uses.length, kind, room: this.z.id, unit: this.z.home, at: [Math.round(at[0]), Math.round(at[1])], n, places, piece: piece ? piece.kind : null }; this.uses.push(u); this.F.pts.push(at); this.F.take(at, n, 500, 440, 2); return u; }
  // A piece with its back to a wall. score(o) with o = { s, seg, at, end (mm to the nearer corner), win (share under windows), door (mm to the nearest door), front } - lower is better. keep: how much floor before it stays free (mm). use: [kind, distance of the person from the piece's front, places]
  wall(kind, w, d, h, { front = 600, score = () => 0, gap = 15, use = null, keep = 0, more, sill = 0, prefer = null, optional = false, segs = this.room.segs } = {}) {
    const c = []; for (const s of segs) { if (s.L < w - 5) continue; const n = s.n, busy = []; for (const q of s.doors) busy.push([q.s0 - 70, q.s1 + 70, 1]); for (const q of s.wins) if (h > q.sill + sill) busy.push([q.s0 - 20, q.s1 + 20, 1]); for (const q of s.open) if (q[2] === 'open' || (more?.y ?? 0) + h > 950) busy.push([q[0], q[1], 1]); const N = Math.max(1, Math.ceil((s.L - w) / 150));
      // A bed near a studio corner can take the last usable strip
      // of the route between two doors. Try the first interval closer
      // to the wall, with the same fit and access checks.
      const close = kind === 'bed' && this.z.name === 'studio' && this.doors.length > 1 && N > 3;
      for (let i = 0; i <= N; i++) {
        let s0 = (s.L - w) * i / N;
        if (close && i === 1) s0 *= .5;
        if (close && i === N - 1) s0 = (s.L - w + s0) * .5;
        const s1 = s0 + w; if (busy.some(q => q[0] < s1 && q[1] > s0)) continue; const m = [s.a[0] + s.t[0] * (s0 + w / 2) + n[0] * (d / 2 + gap), s.a[1] + s.t[1] * (s0 + w / 2) + n[1] * (d / 2 + gap)]; let win = 0; for (const q of s.wins) win += Math.max(0, Math.min(s1, q.s1) - Math.max(s0, q.s0)); let door = 1e5; for (const q of this.doors) door = Math.min(door, Math.hypot(q[0] - m[0], q[1] - m[1])); const o = { s, at: m, n, s0, s1, end: Math.min(s0, s.L - s1), win: win / w, door, mid: Math.abs(s0 + w / 2 - s.L / 2) / s.L }; c.push([score(o) + this.R() * 0.12, o]); } }
    c.sort((a, b) => a[0] - b[0]);
    let tries = 0, best, fallback;
    const shut = [];
    for (const [v, o] of c) {
      if (v > 50) break;
      if (shut.some(q => q.s === o.s && Math.abs(q.s0 - o.s0) < 420)) continue;
      if (!this.F.fits(o.at, o.n, w, d) || !this.under(o.at, o.n, w, d, (more?.y ?? 0) + h)) continue;
      const f = [o.at[0] + o.n[0] * (d / 2 + front / 2), o.at[1] + o.n[1] * (d / 2 + front / 2)];
      if (front > 60 && !this.F.fits(f, o.n, Math.max(300, w - 200), front - 40, true)) continue;
      if (front > 60 && !this.free(f, o.n, Math.max(300, w - 200), front - 40)) continue;
      if (++tries > 14) break;
      const was = this.F.mark();
      this.F.take(o.at, o.n, w, d);
      const pts = this.F.pts.slice(), depth = d / 2 + Math.min(front, 520) * .62;
      const stand = [o.at[0] + o.n[0] * depth, o.at[1] + o.n[1] * depth];
      if (use || front > 400) pts.push(stand);
      if (!this.F.open(pts)) { this.F.back(was); shut.push(o); continue; }
      // Try the next position with the same size before settling for
      // a tight approach. Keep the first valid fit if none is better.
      if (prefer && !prefer(o, w, d, stand)) {
        if (!optional) fallback ??= { o, stand };
        this.F.back(was);
        continue;
      }
      best = { o, stand };
      break;
    }
    if (!best && !fallback) return null;
    const { o, stand } = best ?? fallback;
    if (!best) this.F.take(o.at, o.n, w, d);
    if (keep) this.F.take([o.at[0] + o.n[0] * (d + keep) / 2, o.at[1] + o.n[1] * (d + keep) / 2], o.n, w, keep, 2);
    const p = this.add(kind, o.at, o.n, w, d, h, more);
    p.s = o.s; p.s0 = o.s0; p.s1 = o.s1;
    if (use) this.use(use[0], stand, use[3] ?? [-o.n[0], -o.n[1]], use[2] ?? 1, p);
    else if (front > 400) this.F.pts.push(stand);
    return p;
  }
  // Does something as high as `top` stand under the ceiling there? Only rooms under the roof have to ask.
  under(c, n, w, d, top) { const l = this.room.lid; if (!l) return true; const s = side(n); return [[1, 1], [1, -1], [-1, 1], [-1, -1], [0, 0]].every(([a, b]) => l.at(c[0] + s[0] * a * w / 2 + n[0] * b * d / 2, c[1] + s[1] * a * w / 2 + n[1] * b * d / 2) > top + 15); }
  free(c, n, w, d) { return this.F.each(c, n, w - 60, d - 60, k => k >= 0 && this.F.u[k] !== 1); }
  // A piece anywhere on the floor.
  loose(kind, w, d, h, { score, dirs = null, use, more, step = 200, limit = 1e9, flat = false } = {}) {
    const c = [], b = this.F.b, D = dirs ?? this.axes(); step = Math.max(step, Math.sqrt((b[2] - b[0]) * (b[3] - b[1]) * D.length / 1600)); for (let x = b[0] + step / 2; x < b[2]; x += step) for (let z = b[1] + step / 2; z < b[3]; z += step) for (const n of D) { const v = score([x, z], n); if (v < limit) c.push([v + this.R() * 0.05, [x, z], n]); } c.sort((p, q) => p[0] - q[0]); let tries = 0; for (const [, at, n] of c) { if (!this.F.fits(at, n, w, d) || !this.under(at, n, w, d, (more?.y ?? 0) + h)) continue; if (++tries > 10) break; if (flat) return this.add(kind, at, n, w, d, h, more); const keep = this.F.mark(); this.F.take(at, n, w, d); if (!this.F.open(this.F.pts)) { this.F.back(keep); continue; } const p = this.add(kind, at, n, w, d, h, more); if (use) use(p); return p; } return null;
  }
  // A rug as large as fits, moved a little if a wall is in the way.
  rug(at, n, w, d, kind = 'rug') { const s = side(n); for (const k of [1, 0.86, 0.72, 0.58, 0.45]) for (const [a, b] of [[0, 0], [150, 0], [-150, 0], [0, 200], [0, -200], [300, 0], [-300, 0]]) { const p = [at[0] + s[0] * a + n[0] * b, at[1] + s[1] * a + n[1] * b]; if (this.no) { const e = Math.max(w, d) * k / 2; if (p[0] + e > this.no[0] && p[0] - e < this.no[2] && p[1] + e > this.no[1] && p[1] - e < this.no[3]) continue; } if (this.F.fits(p, n, w * k + 60, d * k + 60, true) || this.free(p, n, 200, 200) && this.inside(p, n, w * k + 60, d * k + 60)) return this.add(kind, p, n, Math.round(w * k), Math.round(d * k), 10, { flat: true }); } return null; }
  inside(c, n, w, d) { return this.F.each(c, n, w, d, k => k >= 0 && this.F.g.a[k] === 1); }
  // Many of a kind in straight rows, the first one nearest to the wall they look at: pews, desks, shelves, cars. across: from one to the next, block: how many side by side before a passage; along: from row to row, or a list of distances in turn.
  rows(kind, w, d, h, { n, across, along, block = 99, gap = 1000, first = 0, most = 200, edge = 100, flip = false, more, each }) {
    const s = side(n), b = this.F.b, C = [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]], us = C.map(p => dot(p, s)), vs = C.map(p => dot(p, n)), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs), xs = [], made = []; for (let i = 0, u = w / 2 + edge; i < 400; i++) { if (i && i % block === 0) u += gap; if (u + w / 2 > u1 - u0 - edge) break; xs.push(u); u += across; } if (!xs.length) return made; const shift = (u1 - u0 - xs.at(-1) - xs[0]) / 2;
    for (let v = v1 - first - d / 2, j = 0; v - d / 2 > v0 + 60 && made.length < most; v -= Array.isArray(along) ? along[j % along.length] : along, j++) { const keep = this.F.mark(), n0 = this.out.length, row = [], m = flip && j % 2 ? [-n[0], -n[1]] : n; for (const x of xs) { const at = [s[0] * (u0 + x + shift) + n[0] * v, s[1] * (u0 + x + shift) + n[1] * v]; if (!this.F.fits(at, m, w, d) || !this.under(at, m, w, d, (more?.y ?? 0) + h)) continue; this.F.take(at, m, w, d); row.push(this.add(kind, at, m, w, d, h, more)); } if (!row.length) continue; if (!this.F.open(this.F.pts)) { this.F.back(keep); this.out.length = n0; continue; } made.push(...row); } if (each) made.forEach(each); return made;
  }
  // The four directions most of the walls follow, the first one away from the longest of them.
  axes() { if (this.ax) return this.ax; let s = null, best = 0; for (const p of this.room.segs) { let v = p.L * 0.01; for (const q of this.room.segs) { const c = Math.abs(dot(p.t, q.t)); if (c > 0.9986 || c < 0.0523) v += q.L; } if (v > best) { best = v; s = p; } } return this.ax = [s.n, [-s.n[0], -s.n[1]], s.t, [-s.t[0], -s.t[1]]]; }
  // The person at a chair, sofa or desk sits on the piece itself.
  seat(p, places = 1, kind = 'sit', more = null) { const u = { id: this.uses.length, kind, room: this.z.id, unit: this.z.home, at: p.at.slice(), n: p.n, places, piece: p.kind, on: true, ...more }; this.uses.push(u); return u; }
  // Number of a table, the same for all who sit at it.
  table() { return this.P.tables = (this.P.tables ?? 0) + 1; }
  // A free patch of floor, w by w, as near to the middle as possible, for children who play and for people who stretch.
  patch(kind, w, places) { let best = null, bd = 1e12; const b = this.F.b; for (let x = b[0] + w / 2; x <= b[2] - w / 2; x += 200) for (let z = b[1] + w / 2; z <= b[3] - w / 2; z += 200) { const d = (x - this.mid[0]) ** 2 + (z - this.mid[1]) ** 2; if (d < bd && this.free([x, z], [0, 1], w, w)) { bd = d; best = [x, z]; } } if (!best || !this.F.open([...this.F.pts, best])) return null; const u = { id: 0, kind, room: this.z.id, unit: this.z.home, at: best.map(Math.round), n: [0, 1], places, piece: null, size: w }; this.uses.push(u); return u; }
  // Tries something: if it says false or cuts somebody off, nothing has happened.
  attempt(f) { const u = this.F.mark(), o = this.out.length, s = this.uses.length, p = this.F.pts.length; if (f() !== false && this.F.open(this.F.pts)) return true; this.F.back(u); this.out.length = o; this.uses.length = s; this.F.pts.length = p; return false; }
  // Places to sit that belong to a bigger piece: [to its right, to its front, looking right, looking front]
  seats(p, list, more) { const s = side(p.n); for (const [a, b, x, y] of list) this.uses.push({ id: 0, kind: 'sit', room: this.z.id, unit: this.z.home, at: [Math.round(p.at[0] + s[0] * a + p.n[0] * b), Math.round(p.at[1] + s[1] * a + p.n[1] * b)], n: [s[0] * x + p.n[0] * y, s[1] * x + p.n[1] * y], places: 1, piece: p.kind, on: true, ...more }); }
  near(a) { let d = 1e9; for (const l of this.lights) d = Math.min(d, Math.hypot(l[0] - a[0], l[1] - a[1])); return d; }

  // things that nearly every room has: curtains, lamps, pictures, a radiator, plants, heaps of small things
  dress() {
    const { z, R, t } = this; for (const s of this.room.segs) for (const w of s.wins) { const style = w.win.unit !== undefined ? COVERS[w.win.cover] : [null, 'sheers', 'drapes', 'roller', 'blind'][w.win.cover ?? 0], m = (w.s0 + w.s1) / 2; if (!style || w.win.shaft !== undefined) continue; // the same as the pane shows outside
      this.add('curtain', [s.a[0] + s.t[0] * m + s.n[0] * 60, s.a[1] + s.t[1] * m + s.n[1] * 60], s.n, w.s1 - w.s0, 90, w.head - w.sill, { style, no: w.win.i, y: w.sill, seed: w.win.seed, deep: w.win.deep, sill: w.sill, head: w.head, ...(w.win.over && { transom: true }), ...(s.foot?.some(f => f[0] < m && f[1] > m) ? { foot: s.foot.find(f => f[0] < m && f[1] > m)[2] } : {}) }); }
    for (const s of this.room.segs) for (const d of s.doors) { const q = d.door?.glass, style = COVERS[q?.cover], m = (d.s0 + d.s1) / 2, h = d.head ?? 2130; if (style) this.add('curtain', [s.a[0] + s.t[0] * m + s.n[0] * 60, s.a[1] + s.t[1] * m + s.n[1] * 60], s.n, d.s1 - d.s0, 90, h - 60, { style, y: 60, seed: q.seed, deep: (q.deep ?? 70) - 40, sill: 60, head: h }); }
    if (z.home < 0 && !/lobby|corridor|common/.test(z.name)) { this.lamp(); return; }
    this.lamp(); if (!t || z.as === 'vacant' || /closet|store|garage|pantry/.test(z.name)) return; // pictures at eye height on the free stretches
    const pictures = this.out.length;
    const taken = this.mine().filter(p => p.s && (p.y ?? 0) + p.h > 1150), as = z.name === 'shop' ? z.as ?? '' : '', art = as === 'gallery' || z.name === 'museum', eat = /restaurant|cafe|bar|bakery|tea/.test(as) || z.name === 'club', many = art ? 1 : eat ? 0.75 : z.as ? (/health|office|salon|hotel|bank|jewelry|gym|cleaner|laundry/.test(z.as) ? 0.45 : /gift|clothes|shoes|books|tea|electronics|post|bikes/.test(z.as) ? 0.3 : 0.15) : t.hobbies.includes('art') || t.hobbies.includes('photos') || t.style === 'collector' ? 0.85 : 0.5; for (const s of this.room.segs) { if (s.L < 900) continue; const busy = [...s.doors.map(q => [q.s0 - 120, q.s1 + 120]), ...s.wins.map(q => [q.s0 - 260, q.s1 + 260]), ...s.open.map(q => [q[0] - 90, q[1] + 90]), ...taken.filter(p => p.s === s).map(p => [p.s0 - 60, p.s1 + 60])].sort((a, b) => a[0] - b[0]); let u = 120; for (const q of [...busy, [s.L - 120, s.L]]) { const all = q[0] - u, n = art ? Math.max(1, Math.round(all / 1900)) : eat ? Math.max(1, Math.round(all / 2300)) : all > 3600 ? 2 : 1, L = all / n; for (let i = 0; i < n; i++) if (L > 520 && chance(R, many * (/bath|kitchen|wc/.test(z.name) ? 0.45 : 1))) { const w = Math.min(L - 120, art ? 620 + R() * 900 : 320 + R() * R() * 900), h = w * (0.62 + R() * 0.75), hh = Math.min(h, art ? 1500 : 1100), c = u + L * (i + (art ? 0.5 : 0.35 + R() * 0.3)), y = 1520 - hh / 2 + (art ? 0 : R() * 90); const clash = taken.some(p => p.s === s && p.s1 > c - w / 2 && p.s0 < c + w / 2 && p.h > y); this.add('picture', [s.a[0] + s.t[0] * c + s.n[0] * 14, s.a[1] + s.t[1] * c + s.n[1] * 14], s.n, Math.round(w), 24, Math.round(hh), { y: Math.round(clash ? y + 220 : y) }); } u = Math.max(u, q[1]); } }
    // Keep the frame out of integrated mirrors and the glass returns
    // at the side of showers. Retaining the original picture draws keeps
    // the other ornaments, lights and furniture in their original places.
    for (let i = this.from; this.out.length > pictures && i < pictures; i++) {
      const p = this.out[i];
      if (!p.mirror && p.kind !== 'shower') continue;
      const d = p.mirror ? 120 : p.d, back = (d - p.d) / 2;
      const w = p.kind === 'dresser' ? p.w * 0.72 + 100 : p.kind === 'vanity' ? Math.min(1100, p.w * 0.92) + 16 : p.kind === 'basin' ? Math.min(620, p.w) + 16 : p.w;
      const [x, y] = p.n, area = [p.at[0] + x * back, p.at[1] + y * back, x, y, w / 2, d / 2];
      for (let k = this.out.length - 1; k >= pictures; k--) {
        const a = this.out[k];
        if (hits(a.at[0], a.at[1], a.n[0], a.n[1], a.w / 2 + 8, a.d / 2 + 8, area)) this.out.splice(k, 1);
      }
    }
    if (this.old && t.steam !== false && !z.as && !/bath|wc|hall|nook/.test(z.name) && this.A > 7 && chance(R, 0.7)) this.wall('radiator', 700 + Math.round(R() * 3) * 100, 200, 620, { front: 200, score: o => (o.win > 0.3 ? 0 : 1) + o.end / 9000, sill: -40 });
    if ((t.hobbies.includes('plants') || chance(R, 0.3)) && this.A > 8 && this.lights.length && !/bath|wc/.test(z.name)) for (let i = 0, k = t.hobbies.includes('plants') ? 1 + Math.floor(R() * 2.4) : 1; i < k && (t.pots = (t.pots ?? 0) + 1) < 8; i++) this.loose('plant', 420, 420, 700 + Math.round(R() * 900), { score: p => Math.abs(this.near(p) - 650) / 500 + R() * 0.8, dirs: [[0, 1]], step: 250, limit: 4 });
    if (t.clutter > 0.35 && /living|studio|bed|family|study|dining/.test(z.name)) for (let i = 0, k = Math.floor(t.clutter * 3 + R()); i < k; i++) this.wall(pick(R, t.kids && /living|family|bed/.test(z.name) ? ['toys', 'toys', 'boxes', 'bag', 'shoes'] : ['bag', 'boxes', 'shoes', 'books', 'laundry']), 380, 320, 300, { front: 60, gap: 30 + R() * 60, score: o => R() * 3 + Math.min(1, o.end / 1500) });
  }
  // the pieces of this room so far
  mine() { return this.out.slice(this.from); }
  lamp() { const { z, t, R } = this; if (this.A < 1) return; const lid = ceilingOf(this.P, z), low = lid === 'joists' ? 195 : 0, own = this.mine().filter(q => q.kind === 'lamp'), b = this.F.b, long = Math.max(this.W, this.D), as = z.name === 'shop' ? z.as ?? '' : '', hall = /hall|corridor|lobby|garage|store|shop|office|class|club|library|museum|assembly|galley/.test(z.name) || z.use === 'corridor', n = hall ? Math.max(1, Math.min(14, Math.round(long / (z.home < 0 ? 4200 : 3400)))) : 1, kind = /garage|store|workshop/.test(z.name) ? (z.as === 'auto' && z.name === 'workshop' ? 'tube' : 'bulb') : z.name === 'club' || z.name === 'assembly' ? 'chandelier' : z.name === 'library' || /restaurant|cafe|bar|bakery|tea/.test(as) ? 'pendant' : z.name === 'museum' || /gallery|clothes|jewelry|shoes|gift|furniture|books|antiques|florist|salon/.test(as) ? 'spot' : /galley|shop|office|class|treatment/.test(z.name) ? 'tube' : /bath|wc|closet|laundry|pantry|kitchen/.test(z.name) ? 'dome' : z.name === 'dining' ? 'chandelier' : t && /living|studio/.test(z.name) && t.style === 'classic' ? 'chandelier' : t?.style === 'modern' ? 'spot' : hall && this.H < 3000 ? (R(), 'dome') : pick(R, ['dome', 'dome', 'pendant']), X = this.W >= this.D, m = hall && n > 1 ? Math.max(1, Math.min(4, Math.round(Math.min(this.W, this.D) / 4600))) : 1; for (let i = 0; i < n * m; i++) { const f = (Math.floor(i / m) + 0.5) / n, e = (i % m + 0.5) / m; let p = X ? [b[0] + this.W * f, b[1] + this.D * e] : [b[0] + this.W * e, b[1] + this.D * f]; if ([[-200, -200], [200, -200], [-200, 200], [200, 200]].some(q => !holds(this.room.loops, p[0] + q[0], p[1] + q[1]))) { if (m > 1) continue; p = this.inner(p); if (!p) continue; } let style = kind; if (lid === 'grid' && !/pendant|chandelier/.test(kind)) { const g = [b[0] + (Math.floor((p[0] - b[0]) / 610) + 0.5) * 610, b[1] + (Math.floor((p[1] - b[1]) / 1220) + 0.5) * 1220]; if ([[-315, -620], [315, -620], [-315, 620], [315, 620]].every(q => holds(this.room.loops, g[0] + q[0], g[1] + q[1]))) { p = g; style = 'panel'; } } if (own.some(q => Math.hypot(q.at[0] - p[0], q.at[1] - p[1]) < 1500)) continue; own.push(this.add('lamp', p, [0, 1], 280, 280, kind === 'chandelier' ? 700 : 200, { style, y: this.H, low, on: R(), ...(/hall|corridor|lobby/.test(z.name) || z.use === 'corridor' ? { most: (this.H - low - 2260) / 1000 - 0.3 } : {}) })); }
    if (hall && (n > 1 || m > 1)) this.fill(own, z.home < 0 ? 4200 : 3400, m, p => this.add('lamp', p, [0, 1], 280, 280, kind === 'chandelier' ? 700 : 200, { style: kind, y: this.H, low, on: R() }));
    if (!own.length) { const p = this.inner(this.mid) ?? this.roomiest(); if (p) this.add('lamp', p, [0, 1], 280, 280, 200, { style: /chandelier|pendant/.test(kind) ? 'dome' : kind, y: this.H, low, on: R() }); }
  }
  // Lamps for what the rows of lamps in a room of many corners leave dark. Narrow ones get theirs along the middle, counted on foot from one end; in wide ones the farthest dark place is next, until none is far from light.
  fill(own, gap, m, put) {
    const g = this.F.g, { w, h, a } = g, c = g.step, far = p => own.reduce((d, q) => Math.min(d, Math.hypot(q.at[0] - p[0], q.at[1] - p[1])), 1e9), at = k => [g.x0 + (k % w + 0.5) * c, g.z0 + (Math.floor(k / w) + 0.5) * c], wall = this.fromWalls(); let dark = 0, all = 0; for (let k = 0; k < a.length; k += 3) if (a[k]) { all++; if (far(at(k)) > gap * 0.85) dark++; } if (dark < all * 0.06) return;
    if (m === 1) {
      const walk = from => { const D = new Int32Array(a.length).fill(-1), Q = [from]; D[from] = 0; for (let i = 0; i < Q.length; i++) { const k = Q[i], x = k % w; for (const n of [x > 0 ? k - 1 : -1, x < w - 1 ? k + 1 : -1, k - w, k + w]) if (n >= 0 && n < a.length && a[n] && D[n] < 0) { D[n] = D[k] + 1; Q.push(n); } } return [D, Q]; }, first = a.indexOf(1); if (first < 0) return; const [, Q0] = walk(first), [D, Q] = walk(Q0.at(-1)), long = D[Q.at(-1)] + 1, n = Math.max(1, Math.min(14, Math.round(long * c / gap)));
      for (let i = own.length - 1; i >= 0; i--) { this.out.splice(this.out.indexOf(own[i]), 1); own.splice(i, 1); } const by = Array.from({ length: n }, () => []); for (const k of Q) { const t = D[k] / long * n - 0.5, i = Math.round(t); if (i >= 0 && i < n && Math.abs(t - i) * long / n <= 1.01) by[i].push(k); } for (const l of by) { l.sort((p, q) => wall[q] - wall[p]); for (const k of l) { if (wall[k] < Math.max(2, wall[l[0]] * 0.6) && own.length) break; if (far(at(k)) > gap * 0.62) own.push(put(at(k))); } } return;
    }
    for (let n = own.length; n < 14; n++) { let best = -1, bd = gap * 0.9; for (let k = 0; k < a.length; k += 2) if (wall[k] >= 4) { const d = far(at(k)) + Math.min(wall[k], 12) * 20; if (d > bd) { bd = d; best = k; } } if (best < 0) break; const [x, z] = [best % w, Math.floor(best / w)], R = Math.ceil(700 / c); let k = best; for (let j = Math.max(0, z - R); j <= Math.min(h - 1, z + R); j++) for (let i = Math.max(0, x - R); i <= Math.min(w - 1, x + R); i++) if (wall[j * w + i] > wall[k]) k = j * w + i; if (far(at(k)) < 1500) break; own.push(put(at(k))); }
  }
  // For every square of the floor how many squares it is to the nearest wall.
  fromWalls() { if (this.walls) return this.walls; const { w, h, a } = this.F.g, d = new Uint16Array(a.length); for (let k = 0; k < a.length; k++) d[k] = a[k] ? Math.min(k % w ? d[k - 1] : 0, k >= w ? d[k - w] : 0) + 1 : 0; for (let k = a.length - 1; k >= 0; k--) if (d[k]) d[k] = Math.min(d[k], (k % w < w - 1 ? d[k + 1] : 0) + 1, (k + w < a.length ? d[k + w] : 0) + 1); void h; return (this.walls = d); }
  roomiest() { const d = this.fromWalls(), g = this.F.g; let b = -1; for (let k = 0; k < d.length; k++) if (d[k] > (b < 0 ? 0 : d[b])) b = k; return b < 0 ? null : [g.x0 + (b % g.w + 0.5) * g.step, g.z0 + (Math.floor(b / g.w) + 0.5) * g.step]; }
  inner(p) { let best = null, bd = 1e12; const g = this.F.g; for (let j = 0; j < g.h; j += 2) for (let i = 0; i < g.w; i += 2) if (g.a[j * g.w + i] && g.a[Math.min(g.a.length - 1, (j + 3) * g.w + i)] && g.a[Math.max(0, (j - 3) * g.w + i)] && g.a[j * g.w + Math.min(g.w - 1, i + 3)] && g.a[j * g.w + Math.max(0, i - 3)]) { const x = g.x0 + (i + 0.5) * g.step, z = g.z0 + (j + 0.5) * g.step, d = (x - p[0]) ** 2 + (z - p[1]) ** 2; if (d < bd) { bd = d; best = [x, z]; } } return best; }
}
const COVERS = { 4: 'slats', 5: 'shutter', 6: 'paper' }; // what hangs in the windows of shops
export const corner = o => Math.min(1.2, o.end / 900), offDoor = o => (o.door < 900 ? (900 - o.door) / 500 : 0);

// ---- pieces that many kinds of rooms have
// Give a narrow, single-entry study a writing desk and a full
// standing spot behind the chair. A through room needs its aisle.
function writingDesk(c) {
  if (c.z.name !== 'study' || c.A > 4 || c.z.through || c.doors.length !== 1) return null;
  return c.wall('desk', 940, 520, 740, {
    front: 1020, sill: 200, optional: true, more: { screen: false },
    prefer({ at, n }, _width, d, stand) {
      const chair = at.map((v, i) => v + n[i] * (d / 2 + 180));
      const back = at.map((v, i) => v + n[i] * (d / 2 + 740));
      if (!c.F.fits(back, n, 500, 500, true) || !c.under(back, n, 500, 500, 1720)) return false;
      const mark = c.F.mark();
      c.F.take(chair, n, 460, 480);
      const open = c.F.open([...c.F.pts, back]);
      c.F.back(mark);
      if (open) [stand[0], stand[1]] = back;
      return open;
    }
  });
}
export function desk(c) {
  const { R } = c;
  let p, at;
  // A failed chair must give the desk's wall and approach back, too.
  if (!c.attempt(() => {
    p = c.wall('desk', 1050 + Math.round(R() * 4) * 100, 600, 740, {
      front: 780, sill: 200, score: o => -Math.min(1, o.win) * 0.8 + corner(o) * 0.4 + offDoor(o) * 0.5,
      more: { screen: chance(R, 0.75) }
    }) ?? writingDesk(c);
    if (!p) return false;
    at = p.at.map((v, i) => v + p.n[i] * (p.d / 2 + 180));
    c.F.take(at, p.n, 440, 420);
  })) return null;
  const ch = c.add('chair', at, [-p.n[0], -p.n[1]], 460, 480, 850, { style: 'desk' });
  c.seat(ch, 1, 'work', { what: 'desk' });
  return p;
}
export function armchair(c, to = null) { const p = to ? c.loose('armchair', 780, 800, 820, { score: (q, n) => { const d = Math.hypot(q[0] - to[0], q[1] - to[1]), v = [(to[0] - q[0]) / d, (to[1] - q[1]) / d]; return Math.abs(d - 1500) / 500 + (1 - dot(v, n)) * 1.6; }, step: 200 }) : c.wall('armchair', 780, 800, 820, { front: 500, gap: 60, sill: 300, score: o => corner(o) + offDoor(o) - o.win * 0.3 }); if (p) c.seat(p); return p; }
export function bookcase(c, n = 1) { for (let i = 0; i < n; i++) c.wall('bookcase', 800 + Math.round(c.R() * 3) * 200, 300, 1500 + Math.round(c.R() * 6) * 120, { front: 480, score: o => corner(o) * 0.6 + o.win * 3 + offDoor(o) * 0.2 }); }
export function shelves(c, most = 6, kind = 'shelf', w = 900, d = 380, h = 1900, front = 420) { let n = 0; for (let i = 0; i < most; i++) if (c.wall(kind, w, d, h, { front, score: o => corner(o) * 0.5 + o.win * 4 + offDoor(o) * 0.4 }) || c.wall(kind, 600, 300, h, { front: 350, score: o => corner(o) + o.win * 4 })) n++; else break; return n; }
