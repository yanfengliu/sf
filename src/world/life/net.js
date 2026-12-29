// The stage of one sheet as the page loads it (public/world/life/<sheet>/net.bin): footways with the room on both sides, doors, and the free ground where people stand. No three.js: the bake writes
// people's ways as turns on this very net, and the helper of the page reads them back.
//   const n = new Net(items)            n.m edges, n.doors doors, n.areas places in the open. All places are metres from the middle of the sheet (n.mid)
//   n.write([[edge, u0, u1], …])        → { from: first edge * 2 + (1 when it is walked from b to a), turns: [0 = straight on, 1 = the next straightest, …] }
//   n.read(from, u0, turns, u1)         → the same list again; u0 and u1 (shares of the first and last edge) are left out where a way crosses the border
//   n.path(e, u, e2, u2)                → the quickest way on this sheet, or null     n.quick(kinds, a, b) the same between two doors, places or edges at the border     n.time(e, u0, u1) seconds     n.near(x, z, reach) → [edge, share, distance]
import { WAY } from '../../life/way.js';
const hyp = Math.hypot, CELL = 16, FAST = 0.7;
const FLOOR = new Set([0, 5, 6]); // way.js: sidewalks, paths and squares, where people may stand
export const END = { door: 0, area: 1, border: 2 }, VIEW = { none: 0, in: 1, out: 2, road: 3, point: 4 }, NONE = -32768, NOWHERE = 65535;
// Seconds that the times of the net allow for waiting at each kind of crossing (tools/bake/life/walk.mjs).
export const WAIT = { [WAY.SIGNAL]: 12, [WAY.MARKED]: 2, [WAY.PLAIN]: 3 };

export class Net {
  constructor(items) {
    const of = n => items.find(i => i.name === n), A = i => Object.fromEntries(Object.entries(i.data).map(([k, v]) => [k, v.array ?? v])), net = of('net'), D = of('doors'), P = of('areas'), C = of('curbs'), Q = of('seats'), K = of('decks'), U = of('cafe'), V = of('ramps'), L = of('lakes'), F = of('flights'); this.name = net.sheet; this.mid = net.mid; Object.assign(this, A(net), A(D), A(P)); if (C) Object.assign(this, A(C)); if (Q) Object.assign(this, A(Q)); if (U) Object.assign(this, A(U)); this.tarea = U ? U.area : Infinity; /* places from this number on are tables outside cafés */ this.m = this.kind.length; this.doors = this.ddir.length; this.areas = this.aview.length;
    const { m, first, xz } = this, len = this.len = new Float32Array(m); for (let e = 0; e < m; e++) { let l = 0; for (let i = first[e] + 1; i < first[e + 1]; i++) l += hyp(xz[i * 2] - xz[i * 2 - 2], xz[i * 2 + 1] - xz[i * 2 - 1]); len[e] = l; }
    this.lakes = null; if (L) { const { lfirst, lxz, llake } = A(L), l = this.lakes = []; for (let i = 0; i < llake.length; i++) { const r = lxz.subarray(lfirst[i] * 2, lfirst[i + 1] * 2), q = l[llake[i]] ??= { rings: [], b: [1e9, 1e9, -1e9, -1e9] }; q.rings.push(r); for (let k = 0; k < r.length; k += 2) { q.b[0] = Math.min(q.b[0], r[k]); q.b[1] = Math.min(q.b[1], r[k + 1]); q.b[2] = Math.max(q.b[2], r[k]); q.b[3] = Math.max(q.b[3], r[k + 1]); } } } // ponds and lakes
    this.tall = this.lift = null; if (K) { const { pi, py, ci, cy } = A(K); this.tall = new Map(Array.from(pi, (p, i) => [p, py[i] / 50])); if (ci?.length) { this.lift = new Map(Array.from(ci, (c, i) => [c, cy[i] / 50])); const f = this.afirst; this.raised = new Map(); for (const c of ci) { let a = 0, b = f.length - 1; while (b - a > 1) { const m = a + b >> 1; if (f[m] <= c) a = m; else b = m; } this.raised.set(a, (this.raised.get(a) ?? 0) + 1); } } } // points on the walk of a bridge or in a tunnel: their height; all others are on the ground
    if (D.links) this.doorLinks = new Map(D.links);
    if (net.stairLanes) {
      this.stairLanes = new Map(net.stairLanes);
      this.stairLimits = net.stairLimits ?? [];
    }
    const rails = K?.data.barriers;
    if (rails) this.barriers = rails.array ?? rails;
    if (K?.data.landings) {
      const { landings } = A(K);
      this.landings = new Map();
      for (let i = 0; i < landings.length; i += 4) this.landings.set(landings[i], landings.subarray(i + 1, i + 4));
    }
    // A company can stand astride the edge of a planted bank even when
    // its centre is on level ground. Check each member at quarter metres.
    if (K?.data.noStand) {
      const { noStand, blocks } = A(K);
      this.unsuitable = (x, z) => {
        for (let i = 0; i < blocks.length; i += 5) {
          const u = Math.floor(x * 4) - blocks[i], v = Math.floor(z * 4) - blocks[i + 1];
          if (u < 0 || u >= blocks[i + 2] || v < 0 || v >= blocks[i + 3]) continue;
          const cell = blocks[i + 4] + v * blocks[i + 2] + u;
          if (noStand[cell >> 3] & (1 << (cell & 7))) return true;
        }
        return false;
      };
    }
    // The ramps at the ends of high platforms: number of the place → [{ foot: [x, z, height], top }, …].
    this.ramps = null; if (V) { const { ra, rxz, ry } = A(V), r = this.ramps = new Map(); ra.forEach((a, i) => { const l = r.get(a) ?? r.set(a, []).get(a), q = [0, 2].map(k => [rxz[i * 4 + k], rxz[i * 4 + k + 1], ry[i * 2 + k / 2] / 50]); l.push({ foot: q[0], top: q[1] }); }); }
    // Stairs down into a station: door at the lower end → corners [x, z, height].
    // On a plaza, turn to face down the steps before reaching the parapets.
    this.flights = null;
    if (F) {
      const { fd, fxz, fy, approach, md, steps } = A(F);
      this.flights = new Map();
      if (md) {
        this.movers = new Map();
        md.forEach((d, i) => this.movers.set(d, Array.from({ length: 7 }, (_, j) => {
          const k = 3 * (7 * i + j); return [steps[k], steps[k + 1], steps[k + 2] === NONE ? NaN : steps[k + 2]];
        })));
      }
      fd.forEach((d, i) => {
        const points = [0, 1, 2, 3].map(k => [fxz[i * 8 + k * 2], fxz[i * 8 + k * 2 + 1], fy[i * 4 + k] === NONE ? NaN : fy[i * 4 + k] / 50]);
        if (approach?.[i]) {
          const [a, b] = points, x = a[0] - b[0], z = a[1] - b[1], scale = approach[i] / (100 * Math.hypot(x, z));
          points.unshift([a[0] + x * scale, a[1] + z * scale, NaN]);
        }
        // A home flight can meet its sidewalk away from the old address.
        // The original share still sets the duration of every recorded trip.
        if (F.rejoin?.includes(d) && this.dclear?.[d] && approach?.[i] && this.de[d] < m) {
          const [u, gap] = this.onto(this.de[d], ...points[0]);
          if (gap < .6) points.street = u;
        }
        this.flights.set(d, points);
      });
    }
    let n = 0; for (let e = 0; e < m; e++) n = Math.max(n, this.a[e] + 1, this.b[e] + 1); this.n = n; const nf = this.nf = new Uint32Array(n + 1); for (let e = 0; e < m; e++) { nf[this.a[e] + 1]++; nf[this.b[e] + 1]++; } for (let v = 0; v < n; v++) nf[v + 1] += nf[v]; const at = nf.slice(0, n), ne = this.ne = new Uint16Array(m * 2); for (let e = 0; e < m; e++) { ne[at[this.a[e]]++] = e; ne[at[this.b[e]]++] = e; } this.order = new Map(); this.grid = null;
    // Day files choose the next edge by rank. A realigned stair can change
    // the angle at a landing while all its neighbours stay the same.
    const choices = K?.data.turns;
    if (choices) {
      const turns = choices.array ?? choices;
      for (let i = 0; i < turns.length;) {
        const half = turns[i++], count = turns[i++];
        this.order.set(half, Array.from(turns.subarray(i, i + count)));
        i += count;
      }
    }
  }
  // Splice a sidewalk approach into the private copy of a recorded walk.
  // Work back from the old junction. If the trip already followed this
  // crossing the other way, cancel it instead of crossing twice.
  joinDoor(way, door, arriving) {
    const path = this.doorLinks.get(door), at = arriving ? 2 : 1;
    if (!path) return;
    for (let i = path.length - 1; i >= 0; i--) {
      const [e, near, far] = path[i], end = arriving ? way.at(-1) : way[0];
      if (end?.[0] === e && end[at] === far) {
        end[at] = near;
        if (end[1] === end[2] && (i || way.length > 1)) {
          if (arriving) way.pop(); else way.shift();
        }
      } else if (arriving) way.push([e, far, near, true]);
      else way.unshift([e, near, far, true]);
    }
  }
  // Seconds from share u0 to share u1 of an edge, waits at crossings included.
  time(e, u0, u1) { return u1 >= u0 ? (u1 - u0) * this.out[e] / 4 : (u0 - u1) * this.back[e] / 4; }
  // Where one waits before crossing along edge e from one of its ends: [x, z, dx, dz (direction across the street), room to the left and right in the first row, the same 1.5 m farther back, depth], or null.
  rim(e, atB) { if (!this.re) return null; if (!this.rims) { this.rims = new Map(); this.re.forEach((v, i) => this.rims.set(v, i)); } const i = this.rims.get(e); if (i === undefined) return null; const k = i * 2 + (atB ? 1 : 0), w = this.rw; if (!w[k * 5 + 4]) return null; const o = this.at(e, atB ? 1 : 0), d = this.into(e, atB ? 1 : 0); return [o[0] + this.rq[k * 2] / 100, o[1] + this.rq[k * 2 + 1] / 100, d[0], d[1], w[k * 5] / 20, w[k * 5 + 1] / 20, w[k * 5 + 2] / 20, w[k * 5 + 3] / 20, w[k * 5 + 4] / 20]; }
  // Direction into edge e from one of its ends, taken over the first metres.
  into(e, atB) { const { first, xz } = this, a = first[e], b = first[e + 1] - 1, s = atB ? b : a, d = atB ? -1 : 1; let i = s + d; while (i !== (atB ? a : b) && hyp(xz[i * 2] - xz[s * 2], xz[i * 2 + 1] - xz[s * 2 + 1]) < 4) i += d; const x = xz[i * 2] - xz[s * 2], z = xz[i * 2 + 1] - xz[s * 2 + 1], l = hyp(x, z) || 1; return [x / l, z / l]; }
  // Edges to go on with after edge e, the straightest first. half = e * 2 + (1 when walked from b to a).
  onward(half) { let o = this.order.get(half); if (o) return o; const e = half >> 1, back = half & 1, v = back ? this.a[e] : this.b[e], [x, z] = this.into(e, !back), L = []; for (let i = this.nf[v]; i < this.nf[v + 1]; i++) { const q = this.ne[i]; if (q === e) continue; for (const b of this.a[q] === this.b[q] ? [0, 1] : [this.a[q] === v ? 0 : 1]) { const [u, w] = this.into(q, b); L.push([Math.round((x * u + z * w) * 1e4), q * 2 + b]); } } o = L.sort((p, q) => p[0] - q[0] || p[1] - q[1]).map(p => p[1]); this.order.set(half, o); return o; }
  write(way) { const h = way.map(([e, u0, u1]) => e * 2 + (u1 < u0 ? 1 : 0)), turns = []; for (let i = 1; i < h.length; i++) { const k = this.onward(h[i - 1]).indexOf(h[i]); if (k < 0) return null; turns.push(k); } return { from: h[0], turns }; }
  read(from, u0, turns, a, b, u1) { const out = []; let h = from; for (let i = a; ; i++) { const back = h & 1, one = out.length === 0, last = i >= b; out.push([h >> 1, one && u0 >= 0 ? u0 : back, last && u1 >= 0 ? u1 : 1 - back]); if (last) return out; h = this.onward(h)[turns[i]]; if (h === undefined) return null; } }
  // The point at share u of edge e: x, z, room on both sides, direction from a to b.
  at(e, u, o = []) { const { first, xz, half } = this, a = first[e], b = first[e + 1] - 1; let d = u * this.len[e], i = a + 1; for (; i < b; i++) { const l = hyp(xz[i * 2] - xz[i * 2 - 2], xz[i * 2 + 1] - xz[i * 2 - 1]); if (d <= l) break; d -= l; } const dx = xz[i * 2] - xz[i * 2 - 2], dz = xz[i * 2 + 1] - xz[i * 2 - 1], l = hyp(dx, dz) || 1, t = Math.max(0, Math.min(1, d / l)); o[0] = xz[i * 2 - 2] + dx * t; o[1] = xz[i * 2 - 1] + dz * t; o[2] = (half[i - 1] + (half[i] - half[i - 1]) * t) / 100; o[3] = dx / l; o[4] = dz / l; o[5] = this.tall ? this.high(i, t) : NaN; return o; }
  // The point s metres on from share u of edge e, around corners onto the footways that go on there; null where only a crossing, stairs or nothing follows. As from at(); o[6]: 1 when that is the way from a to b, -1 the other way; o[7] the edge.
  along(e, u, s, o = []) { let h = e * 2 + (s < 0 ? 1 : 0), d = Math.abs(s), v = s < 0 ? u : 1 - u; for (let k = 0; k < 9; k++) { const l = this.len[h >> 1]; if (d <= v * l) { if (k && !FLOOR.has(this.kind[h >> 1])) return null; const t = 1 - v + d / (l || 1); this.at(h >> 1, h & 1 ? 1 - t : t, o); o[6] = h & 1 ? -1 : 1; o[7] = h >> 1; return o; } d -= v * l; h = this.onward(h).find(q => FLOOR.has(this.kind[q >> 1]) || this.kind[q >> 1] === 9) ?? -1; if (h < 0) return null; v = 1; } return null; }
  // Height at share t between the points i - 1 and i of a line; NaN: on the ground.
  high(i, t) { const a = this.tall.get(i - 1), b = this.tall.get(i); return a !== undefined && b !== undefined ? a + (b - a) * t : (t < 0.02 ? a : t > 0.98 ? b : undefined) ?? NaN; }
  // Corner points of edge e between two shares, in walking order: f(x, z, half, metres walked on this edge, height or NaN: the ground).
  // The way of a walk from u0 of edge e to u1 of edge g (g below zero: to the border of the sheet). A door or a place right at a corner has no first piece of its own, as that would be nothing long: the turns then begin with another edge of that corner, the one from which they lead to the goal.
  follow(e, u0, back, turns, a, b, g, u1) {
    const goal = g < 0 ? -1 : u1 <= 0 ? this.a[g] : u1 >= 1 ? this.b[g] : -1, q = this.read(e * 2 + back, u0, turns, a, b, -1), rate = q => { if (!q) return Infinity; const [l, , t] = q[q.length - 1]; if (g < 0) { const o = this.at(l, t); return 1 + Math.max(0, Math.min(520 - Math.abs(o[0]), 660 - Math.abs(o[1]))); } return l === g || (t < 0.5 ? this.a[l] : this.b[l]) === goal ? 0 : Infinity; };
    let best = q, low = rate(q); if ((u0 <= 0 || u0 >= 1) && low > 0) { const v = u0 <= 0 ? this.a[e] : this.b[e]; for (let i = this.nf[v]; i < this.nf[v + 1]; i++) { const o = this.ne[i]; if (o === e || this.a[o] !== this.b[o] && (this.a[o] === v ? 0 : 1) !== back) continue; const p = this.read(o * 2 + back, -1, turns, a, b, -1), r = rate(p); if (r < low) { low = r; best = p; } } }
    if (best && u1 >= 0 && best[best.length - 1][0] === g) best[best.length - 1][2] = u1; return best;
  }
  each(e, u0, u1, f) { const { first, xz, half } = this, L = this.len[e], back = u1 < u0, lo = Math.min(u0, u1) * L, hi = Math.max(u0, u1) * L, o = this.at(e, u0), y = i => this.tall?.get(i) ?? NaN; f(o[0], o[1], o[2], 0, o[5]); const a = first[e], b = first[e + 1] - 1; let d = 0; if (back) { d = L; for (let i = b - 1; i > a; i--) { d -= hyp(xz[i * 2 + 2] - xz[i * 2], xz[i * 2 + 3] - xz[i * 2 + 1]); if (d < hi - 0.05 && d > lo + 0.05) f(xz[i * 2], xz[i * 2 + 1], half[i] / 100, hi - d, y(i)); } } else for (let i = a + 1; i < b; i++) { d += hyp(xz[i * 2] - xz[i * 2 - 2], xz[i * 2 + 1] - xz[i * 2 - 1]); if (d > lo + 0.05 && d < hi - 0.05) f(xz[i * 2], xz[i * 2 + 1], half[i] / 100, d - lo, y(i)); } this.at(e, u1, o); f(o[0], o[1], o[2], hi - lo, o[5]); }
  // Only the ends of a raised flight are entrances. Check for a side
  // shortcut along both axes of each band and the normal of the new
  // connector. Planned routes still use the whole flight.
  blocked(x0, z0, x1, z1) {
    const rows = this.barriers;
    if (!rows) return false;
    const dx = (x1 - x0) / 2, dz = (z1 - z0) / 2;
    const mx = x0 + dx, mz = z0 + dz;
    for (let k = 0; k < rows.length; k += 6) {
      const x = mx - rows[k], z = mz - rows[k + 1];
      const u = rows[k + 2], v = rows[k + 3], a = rows[k + 4], b = rows[k + 5];
      const along = Math.abs(dx * u + dz * v);
      if (Math.abs(x * u + z * v) > a + along) continue;
      const across = Math.abs(dz * u - dx * v);
      if (Math.abs(z * u - x * v) > b + across) continue;
      if (Math.abs(x * dz - z * dx) <= a * across + b * along) return true;
    }
    return false;
  }
  near(x, z, reach = 30, only = null) {
    if (!this.grid) { const g = this.grid = new Map(); for (let e = 0; e < this.m; e++) { const seen = new Set(); for (let i = this.first[e] + 1; i < this.first[e + 1]; i++) { const ax = this.xz[i * 2 - 2], az = this.xz[i * 2 - 1], bx = this.xz[i * 2], bz = this.xz[i * 2 + 1], n = Math.max(1, Math.ceil(hyp(bx - ax, bz - az) / 8)); for (let k = 0; k <= n; k++) seen.add(Math.floor((ax + (bx - ax) * k / n) / CELL) * 4096 + Math.floor((az + (bz - az) * k / n) / CELL)); } for (const c of seen) { const l = g.get(c); if (l) l.push(e); else g.set(c, [e]); } } }
    let best = null, low = reach;
    const i = Math.floor(x / CELL), j = Math.floor(z / CELL), R = Math.ceil(reach / CELL), done = new Set();
    for (let r = 0; r <= R && low > (r - 1) * CELL; r++) for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) {
      if (Math.max(Math.abs(a), Math.abs(b)) !== r) continue;
      for (const e of this.grid.get((i + a) * 4096 + j + b) ?? []) {
        if (done.has(e)) continue;
        done.add(e);
        if (only && !only(e)) continue;
        const q = this.onto(e, x, z);
        if (!(q[1] < low)) continue;
        if (this.barriers) {
          const p = this.at(e, q[0]);
          if (this.blocked(x, z, p[0], p[1])) {
            // A retaining wall beside a flight can block the nearest tread
            // while a landing on the same terrace is in clear view.
            const levels = this.landings?.get(e);
            if (levels) for (const u of levels) {
              const [a, b] = this.at(e, u, p);
              const distance = hyp(a - x, b - z);
              if (distance >= low || this.blocked(x, z, a, b)) continue;
              best = [e, u, distance];
              low = distance;
            }
            continue;
          }
        }
        low = q[1];
        best = [e, q[0], q[1]];
      }
    }
    return best;
  }
  // The point of edge e nearest to x, z: [share, distance].
  onto(e, x, z) { const { first, xz } = this, L = this.len[e] || 1; let d = 0, low = Infinity, u = 0; for (let i = first[e] + 1; i < first[e + 1]; i++) { const ax = xz[i * 2 - 2], az = xz[i * 2 - 1], dx = xz[i * 2] - ax, dz = xz[i * 2 + 1] - az, l = hyp(dx, dz), t = l ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))) : 0, q = hyp(x - ax - dx * t, z - az - dz * t); if (q < low) { low = q; u = (d + l * t) / L; } d += l; } return [Math.min(1, u), low]; }
  // Height of the spot x, z of a place on a bridge, NaN on the ground.
  // How many metres within a pond a place lies (x, z from the middle of the sheet); 0 on land.
  deep(x, z) {
    let best = 0; for (const { b, rings } of this.lakes ?? []) { if (x < b[0] || x > b[2] || z < b[1] || z > b[3]) continue; let odd = false, low = Infinity; for (const r of rings) for (let k = 0, j = r.length - 2; k < r.length; j = k, k += 2) { const ax = r[j], az = r[j + 1], dx = r[k] - ax, dz = r[k + 1] - az; if (az > z !== r[k + 1] > z && x < dx * (z - az) / dz + ax) odd = !odd; const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); low = Math.min(low, (x - ax - dx * t) ** 2 + (z - az - dz * t) ** 2); } if (odd) best = Math.max(best, Math.sqrt(low)); } return best;
  }
  // Does the straight way between two places lead through a pond, more than a step from its shore?
  wet(x0, z0, x1, z1) {
    if (!this.lakes?.some(({ b }) => Math.max(x0, x1) > b[0] && Math.min(x0, x1) < b[2] && Math.max(z0, z1) > b[1] && Math.min(z0, z1) < b[3])) return false; const n = Math.max(1, Math.ceil(hyp(x1 - x0, z1 - z0) / 1.5)); for (let i = 0; i <= n; i++) if (this.deep(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * i / n) > 1) return true; return false;
  }
  stands(area, x, z) { const { lift, cxz } = this, a = this.afirst[area], b = this.afirst[area + 1]; if (!lift || !this.raised.has(area)) return NaN; let low = Infinity, y = NaN; for (let c = a; c < b; c++) { const d = (cxz[c * 2] - x) ** 2 + (cxz[c * 2 + 1] - z) ** 2; if (d < low) { low = d; y = lift.get(c) ?? NaN; } } return low > 4 && this.raised.get(area) < b - a ? NaN /* only some of its ground is raised, and that is farther off */ : y; }
  // Edges that hang together have the same number: yards and passages may be islands of their own on a sheet.
  get part() { if (this.parts) return this.parts; const up = Int32Array.from({ length: this.n }, (_, i) => i), top = v => { while (up[v] !== v) v = up[v] = up[up[v]]; return v; }; for (let e = 0; e < this.m; e++) up[top(this.a[e])] = top(this.b[e]); return this.parts = Int32Array.from({ length: this.m }, (_, e) => top(this.a[e])); }
  // The quickest way of a walk: k its kinds (END: bits 1 and 2 where it begins, 3 and 4 where it ends), a and b numbers of doors or places, at the border edge * 2 + (1 when it is walked from b to a).
  quick(k, a, b) { const [e, u] = this.tip(k >> 1 & 3, a, 0), [g, w] = this.tip(k >> 3 & 3, b, 1); if (e === NOWHERE || g === NOWHERE) return null; const way = this.path(e, u, g, w, 6000), l = way?.filter(q => Math.abs(q[1] - q[2]) > 1e-9); return l?.length ? l : way; }
  // Where the junctions lie.
  corners() { const o = new Float64Array(this.n * 2), { first, xz, a, b } = this; for (let e = 0; e < this.m; e++) { const i = first[e], j = first[e + 1] - 1; o[a[e] * 2] = xz[i * 2]; o[a[e] * 2 + 1] = xz[i * 2 + 1]; o[b[e] * 2] = xz[j * 2]; o[b[e] * 2 + 1] = xz[j * 2 + 1]; } return o; }
  tip(kind, no, last) { return kind === END.door ? [this.de[no], this.dt[no] / 255] : kind === END.area ? [this.ae[no], this.as[no] / 255] : [no >> 1, (no & 1) === last ? 0 : 1]; }
  // only(e): edges that may be used on the way. It looks towards the goal first: nobody is quicker than FAST seconds for a metre as the crow flies.
  path(e0, u0, e1, u1, limit = 900, only = null) {
    if (e0 === e1) return [[e0, u0, u1]]; const V = this.spots ??= this.corners(), end = this.at(e1, u1), gx = end[0], gz = end[1], far = v => { const x = V[v * 2] - gx, z = V[v * 2 + 1] - gz; return Math.sqrt(x * x + z * z) * FAST; }; const n = this.n, best = this.best ??= new Float64Array(n) /* in single precision a junction looks later than it was and is passed over */, mark = this.mark ??= new Uint32Array(n), from = this.from ??= new Int32Array(n), H = [], T = []; this.turnNo = (this.turnNo ?? 0) + 1; const no = this.turnNo;
    const push = (t, v) => { let i = H.length; H.push(v); T.push(t); while (i > 0) { const p = (i - 1) >> 1; if (T[p] <= t) break; H[i] = H[p]; T[i] = T[p]; i = p; } H[i] = v; T[i] = t; }, pop = () => { const v = H[0], t = T[0], w = H.pop(), s = T.pop(), k = H.length; if (k) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= k) break; if (c + 1 < k && T[c + 1] < T[c]) c++; if (T[c] >= s) break; H[i] = H[c]; T[i] = T[c]; i = c; } H[i] = w; T[i] = s; } return [t, v]; };
    const reach = (v, t, h) => { if (mark[v] === no && best[v] <= t) return; mark[v] = no; best[v] = t; from[v] = h; push(t + far(v), v); }; reach(this.b[e0], this.time(e0, u0, 1), e0 * 2); reach(this.a[e0], this.time(e0, u0, 0), e0 * 2 + 1); const A = this.a[e1], B = this.b[e1]; let goal = Infinity, last = -1;
    while (H.length) { const [f, v] = pop(), t = best[v]; if (f > t + far(v) + 1e-9) continue; if (f >= goal || t > limit) break; if (v === A && t + this.time(e1, 0, u1) < goal) { goal = t + this.time(e1, 0, u1); last = 0; } if (v === B && t + this.time(e1, 1, u1) < goal) { goal = t + this.time(e1, 1, u1); last = 1; } for (let i = this.nf[v]; i < this.nf[v + 1]; i++) { const e = this.ne[i]; if (e === e0 || only && !only(e)) continue; if (this.a[e] === v) reach(this.b[e], t + this.out[e] / 4, e * 2); if (this.b[e] === v) reach(this.a[e], t + this.back[e] / 4, e * 2 + 1); } }
    if (last < 0) return null; const way = [[e1, last, u1]]; for (let v = last ? B : A; ;) { const h = from[v], e = h >> 1, back = h & 1; if (e === e0) { way.push([e0, u0, 1 - back]); break; } way.push([e, back, 1 - back]); v = back ? this.b[e] : this.a[e]; } return way.reverse();
  }
}
