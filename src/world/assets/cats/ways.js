// Where a cat goes when somebody comes too near: every place it can reach on foot from where it lies, then the one that keeps clear of whoever comes, and a smooth line there. No three.js, no clock.
//   const W = new Ways([x, y, z], look, { dir, mid, turns })     look(x, z, out) -> false where a house, a fence or the roadway is; else out[0]: height of the ground (m), out[1]: how little a cat likes to go there (0: a garden, 1: a sidewalk)
//     dir: the way it faces, mid: [x, z] the middle of its body, turns: how far it can turn while it gets up (radians, to its right and to its left)
//   W.step(ms) -> true once everything in reach is known. A little at a time, so that no picture waits for it
//   W.plan({ x, z, vx, vz }, { rise, fast }) -> { turn, hop, line, place } or null    who comes, and how fast (m/s); rise: seconds until the cat is up, fast: how fast it goes then
//     turn: by how much it turns while it gets up, back: what it turns on the spot after that (only along the top of a wall), hop: { dir, ahead, edge, down, far } the jump from its wall, if it lies on one, line: [[x, y, z], ...] 0.12 m apart from where it stands then
const { floor, ceil, hypot, min, max, abs, sin, cos, atan2, PI } = Math, CELL = 0.25, NEXT = [[1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1], [-1, -1], [1, -1]];
const STEP = 0.1, SHUT = 1e9, BIN = 0.05, DEEP = 0.95, HOPS = 13, HOP = 2, FALL = 1.05, TOP = 1e6; // the highest step a cat walks up or down without a jump; how deep it jumps from its wall, in how many directions that is tried, what the jump counts as (m of way), and how long it takes (s); ways along the top of the wall have numbers from TOP on, those that go back below zero
export const CLEAR = [2.2, 1.6, 1.1]; // metres it keeps from whoever comes; closer only where there is no other way

// How near to a place somebody may be after s seconds, whether they stop, walk on or something in between. Nobody knows what they do after six seconds
const apart = (x, z, p, s) => { const u = min(s, 6), a = p.vx * u, b = p.vz * u, k = max(0, min(1, ((x - p.x) * a + (z - p.z) * b) / (a * a + b * b || 1))); return hypot(x - p.x - a * k, z - p.z - b * k); };

export class Ways {
  constructor(at, look, { dir = 0, mid = [at[0], at[2]], turns = [-PI / 2, PI / 2], long = 9 } = {}) {
    const r = ceil(long / CELL), n = r * 2 + 1, m = n * n; Object.assign(this, { at, look, dir, mid, turns, long, hops: [], bad: [], skip: [], tops: [1, -1].map(side => ({ side, L: [[mid[0], at[1], mid[1]]], dir: dir + (side > 0 ? 0 : PI), done: false })), tried: 0, n, x0: at[0] - r * CELL, z0: at[2] - r * CELL, h: new Float32Array(m).fill(NaN), dear: new Uint8Array(m), len: new Float32Array(m).fill(1e9), run: new Float32Array(m), from: new Int32Array(m).fill(-1), via: new Uint8Array(m) /* the number of the jump it comes after, or 0 */, shut: new Uint8Array(HOPS + 1) /* jumps that have turned out bad */, done: new Uint8Array(m), gate: new Uint8Array(m * 9), edge: new Uint8Array(m).fill(255), order: [], bins: [], k: 0, ready: false, out: [0, 0] });
    const s = r * n + r; this.start = s; this.h[s] = at[1]; this.len[s] = 0; this.bins[0] = [s];
  }
  spot(i) { return [this.x0 + (i % this.n) * CELL, this.h[i], this.z0 + floor(i / this.n) * CELL]; }
  cell(x, z) { const i = floor((x - this.x0) / CELL + 0.5), j = floor((z - this.z0) / CELL + 0.5); return i < 0 || j < 0 || i >= this.n || j >= this.n ? -1 : j * this.n + i; }
  high(i) { const y = this.h[i]; if (y === y) return y; const x = this.x0 + (i % this.n) * CELL, z = this.z0 + floor(i / this.n) * CELL; if (!this.look(x, z, this.out)) return this.h[i] = SHUT; this.dear[i] = this.out[1] * 10; return this.h[i] = this.out[0]; }
  // Can one go from i to its neighbour? No step too high on the way and nothing thin between them that both miss
  pass(i, a, b) { const g = i * 9 + (a + 1) * 3 + b + 1, q = this.gate[g]; if (q) return q === 1 ? i + a + b * this.n : -1; const j = this.test(i, a, b); this.gate[g] = j < 0 ? 2 : 1; if (j >= 0) this.gate[j * 9 + (1 - a) * 3 + 1 - b] = 1; return j; }
  test(i, a, b) {
    const n = this.n, x = i % n + a, z = floor(i / n) + b; if (x < 0 || z < 0 || x >= n || z >= n) return -1; const j = z * n + x, y = this.h[i], w = this.high(j); if (w === SHUT || abs(w - y) > STEP) return -1;
    if (a && b) for (const k of [i + a, i + b * n]) { const q = this.high(k); if (q === SHUT || abs(q - y) > STEP * 1.3) return -1; }
    if (!this.look(this.x0 + (x - a / 2) * CELL, this.z0 + (z - b / 2) * CELL, this.out)) return -1; const m = this.out[0]; return abs(m - y) > STEP || abs(m - w) > STEP ? -1 : j;
  }
  // A jump down from where it lies, straight over an edge that is near to a level place below: { turn, dir, ahead, edge, down, far } in m; ahead: what it goes on while it gets up. One direction after the other
  hop(k) {
    const turn = this.turns[0] + (this.turns[1] - this.turns[0]) * k / (HOPS - 1), dir = this.dir + turn, s = sin(dir), c = cos(dir), [x, z] = this.mid, o = this.out, y0 = this.at[1], y = (f, m = 0) => (this.look(x + s * f + c * m, z + c * f - s * m, o) ? o[0] : NaN); let e = 0;
    for (; e < 0.26; e += 0.02) { const h = y(e); if (h < y0 - 0.09) break; if (!(abs(h - y0) < 0.05)) return; } if (e < 0.07 || e >= 0.26) return; for (const m of [-0.04, 0.04]) if (!(y(e - 0.05, m) > y0 - 0.05) || !(y(e + 0.05, m) < y0 - 0.08)) return; /* not aslant over the edge */ const ahead = min(0.09, max(0, e - 0.16)), edge = e - 0.01 - ahead; let down = y0 - y(e + 0.3), far = edge + 0.31 + down * 0.3; const h = y(ahead + far); down = y0 - h; if (!(down > 0.09 && down < DEEP)) return;
    for (const f of [-0.12, -0.05, 0.03, 0.11, 0.2]) for (const m of [-0.07, 0.07]) if (!(abs(y(ahead + far + f, m) - h) < 0.05)) return; for (let f = e + 0.04; f < ahead + far + 0.26; f += 0.05) if (!(y(f) < h + 0.07)) return; // level where the paws come down, and nothing in the way
    const X = x + s * (ahead + far), Z = z + c * (ahead + far), i = this.cell(X, Z), l = 0.5 + abs(turn) * 0.15 + down * 0.5; if (i < 0 || this.high(i) === SHUT || abs(this.h[i] - h) > 0.09 || l >= this.len[i]) return;
    this.hops.push({ turn, dir, ahead, edge, down, far, x: X, y: h, z: Z }); this.len[i] = l; this.run[i] = HOP; this.via[i] = this.hops.length; this.from[i] = -1 - this.hops.length; (this.bins[floor(l / BIN)] ??= []).push(i);
  }
  // Along the top of its wall, ahead and back, one step after the other as long as that is level and wide enough. For where there is no better way
  ridge(t) {
    const h = (x, z) => (this.look(x, z, this.out) ? this.out[0] : NaN), [x, y, z] = t.L.at(-1), a = t.dir, nx = cos(a), nz = -sin(a); let X = x + sin(a) * 0.12, Z = z + cos(a) * 0.12, l = 0, r = 0; const Y = h(X, Z), n = t.L.length, end = () => { t.done = true; t.L.length = max(0, n - 3); /* room to sit */ }; if (!(abs(Y - y) < 0.05)) return end();
    while (l < 0.3 && abs(h(X + nx * (l + 0.02), Z + nz * (l + 0.02)) - Y) < 0.04) l += 0.02; while (r < 0.3 && abs(h(X - nx * (r + 0.02), Z - nz * (r + 0.02)) - Y) < 0.04) r += 0.02; if (l + r < 0.17) return end(); const m = (l - r) * 0.35; X += nx * m; Z += nz * m; t.L.push([X, Y, Z]); if (n > 3) { const b = t.L[n - 3], to = atan2(X - b[0], Z - b[2]) - a; t.dir = a + atan2(sin(to), cos(to)) * 0.5; } if (n > 66) end();
  }
  // The longest way along the top that stays ahead of whoever comes, or null
  along(p, { rise = 0.9, fast = 1.9 } = {}) {
    let best = null; for (const { side, L } of this.tops) { const [lo, hi] = this.turns, turn = side > 0 ? 0 : hi >= PI / 2 ? PI / 2 : lo <= -PI / 2 ? -PI / 2 : 0, back = side > 0 ? 0 : Math.sign(turn) * PI - turn; if (side < 0 && !turn) continue;
      const out = this.bad.filter(b => b * side >= TOP); if (out.length > 2) continue; // a way that turned out bad is tried again shorter, twice
      for (let n = min(L.length, ...out.map(b => abs(b) / TOP - 8)); n > 14 && !(best && best.line.length >= n); n -= 4) { const line = L.slice(0, n), up = rise + (back ? 0.75 : 0), end = line.at(-1); if (apart(end[0], end[2], p, up + n * 0.12 / fast + 1) > 2.2 && this.keeps({ line }, p, { rise: up, fast, stays: 0 })) { best = { turn, back, hop: null, line, place: n * side * TOP }; break; } } }
    return best;
  }
  // On how many of eight sides one cannot go on: 0 in the open, more beside walls and edges
  rim(i) { let r = this.edge[i]; if (r < 255) return r; r = 0; if (this.high(i) === SHUT) r = 8; else for (const [a, b] of NEXT) if (this.pass(i, a, b) < 0) r++; return this.edge[i] = r; }
  step(ms = 0.15) {
    if (this.ready) return true; const t0 = performance.now(), { n, len, done, from, run, dear, via } = this; while (this.tried < HOPS) { this.hop(this.tried++); if (performance.now() - t0 > ms) return false; }
    for (let c = 1; ; c++) {
      while (this.k < this.bins.length && !this.bins[this.k]?.length) this.k++; if (this.k >= this.bins.length) { while (this.tops.some(t => !t.done)) { this.ridge(this.tops.find(t => !t.done)); if (performance.now() - t0 > ms) return false; } return this.ready = true; }
      const i = this.bins[this.k].pop(); if (done[i]) continue; done[i] = 1; this.order.push(i);
      for (const [a, b] of NEXT) { const d = CELL * (a && b ? Math.SQRT2 : 1), k = i + a + b * n; if (len[i] + d >= len[k] || done[k]) continue; const j = this.pass(i, a, b); if (j < 0 || run[i] < 0.6 && abs(this.h[j] - this.h[i]) > 0.06) continue; /* down from where it lies only with a jump */ const l = len[i] + d * (1 + dear[j] * 0.03 + this.rim(j) * 0.14) + abs(this.h[j] - this.h[i]) * 0.7 + max(0, abs(this.h[j] - this.h[i]) - 0.045 * (a && b ? 1.4 : 1)) * 12; /* over a step only where there is no other way */ if (l < len[j] - 1e-4 && l < this.long) { len[j] = l; run[j] = run[i] + d; from[j] = i; via[j] = via[i]; (this.bins[floor(l / BIN)] ??= []).push(j); } }
      if (!(c & 3) && performance.now() - t0 > ms) return false;
    }
  }
  // How level the ground is round a place: how far it leaves a plane, and how steep that is
  level(i) { const { n } = this, y = this.h[i], h = k => { const v = this.high(k); return v === SHUT ? NaN : v; }, a = h(i + 1) - y, b = y - h(i - 1), c = h(i + n) - y, d = y - h(i - n), ok = abs(a - b) < 0.05 && abs(c - d) < 0.05; return ok ? hypot((a + b) / 2, (c + d) / 2) / CELL : 9; }
  // p: { x, z, vx, vz }. A place at least `least` metres away on foot from which one is left alone, on a way that keeps clear of p
  choose(p, { rise = 0.9, fast = 1.9, least = 1.4, clear = CLEAR, not = [] } = {}) {
    const { n, order, from, run } = this, C = this.free ??= new Float32Array(n * n), best = clear.map(() => [-1, -1e9]);
    for (const i of order) {
      const x = this.x0 + (i % n) * CELL, z = this.z0 + floor(i / n) * CELL, t = rise + run[i] / fast, went = run[i] - (this.via[i] ? HOP - 0.5 : 0), off = s => apart(x, z, p, s), up = from[i]; const now = off(t); C[i] = min(up < 0 ? 1e9 : C[up], run[i] < 0.4 ? 1e9 : now); if (went < least || C[i] < clear[clear.length - 1] || this.shut[this.via[i]]) continue;
      if (i % n < 1 || i % n > n - 2 || i < n || i >= n * n - n) continue; const rest = min(now, off(t + 1.2), off(t + 2.5), off(t + 4)); let s = min(rest, 6) - max(0, 3.4 - rest) * 2.5 - went * 0.2 - this.dear[i] * 0.12; if (s < best[0][1] || not.some(k => abs(k % n - i % n) < 3 && abs(floor(k / n) - floor(i / n)) < 3)) continue;
      const slope = this.level(i); if (slope > 0.24) continue; s -= slope * 3; let back = 0; for (const [a, b] of NEXT) { const k = i + 2 * (a + b * n); if (k > 0 && k < n * n && this.h[k] === SHUT) back = 0.5; } s += back; // something at its back
      for (let k = 0; k < clear.length; k++) if (C[i] >= clear[k] && s > best[k][1]) best[k] = [i, s, rest];
    }
    for (const [i, , rest] of best) if (i >= 0 && rest > 2.6) return i; return -1;
  }
  // The next best place and the way there (null: the ground is not what it seemed, or it goes past whoever comes), or null where there is none. Places that have turned out bad once are not asked for again; skip: those that are bad only as long as somebody stands or walks as now
  offer(p, o = {}) { const place = this.choose(p, { ...o, not: this.skip.length ? [...this.bad, ...this.skip] : this.bad }); if (place < 0) { this.skip.length = 0; const way = this.along(p, o); return way && { place: way.place, way }; } const way = this.way(place); if (!way) this.bad.push(place); else if (!this.keeps(way, p, o)) { this.skip.push(place); return { place, way: null }; } return { place, way }; }
  // The best way out, or null
  plan(p, o) { for (let k = 0; k < 14; k++) { const q = this.offer(p, o); if (!q) return null; if (q.way) return { ...q.way, place: q.place }; } return null; }
  // Does a way that was found some time ago still keep clear of whoever comes, and is one left alone where it ends?
  keeps({ line, hop, back }, p, { rise = 0.9, fast = 1.9, least = 1, stays = back === undefined ? 1 : 0 } = {}) { const [x, , z] = line.at(-1); if (hop) rise += FALL; if (back) rise += 0.75; if (stays && apart(x, z, p, rise + line.length * 0.12 / fast + 3) < 2.2) return false; for (let i = 3; i < line.length; i += 3) { const u = rise + i * 0.12 / fast; if (apart(line[i][0], line[i][2], p, u) < least) return false; } return true; }
  // Does a straight line from a to b ([x, z]) stay on ground a cat can walk on? rim: how near to edges it may come on its way
  open(a, b, rim = 8) { const l = hypot(b[0] - a[0], b[1] - a[1]), m = max(1, ceil(l / 0.09)), n = this.n; let was = -1; for (let k = 0; k <= m; k++) { const i = this.cell(a[0] + (b[0] - a[0]) * k / m, a[1] + (b[1] - a[1]) * k / m); if (i < 0 || !(this.high(i) < SHUT)) return false; if (was >= 0 && i !== was) { const x = i % n - was % n, z = floor(i / n) - floor(was / n); if (k < m && this.rim(i) > rim || abs(x) > 1 || abs(z) > 1 || this.pass(was, x, z) < 0) return false; } was = i; } return true; }
  // null: the ground is not what it seemed
  way(goal) {
    const q = []; let end = -1; for (let i = goal; i >= 0; i = this.from[i]) { const s = this.spot(i); q.push([s[0], s[2]]); end = this.from[i]; } q.reverse(); const hop = end < -1 ? this.hops[-2 - end] : null, [x, z] = hop ? [hop.x, hop.z] : this.mid; q[0] = [x, z]; const p = [q[0]]; for (let i = 0; i < q.length - 1;) { let j = min(q.length - 1, i + 26); while (j > i + 1 && !this.open(q[i], q[j], 1)) j--; p.push(q[j]); i = j; }
    while (p.length > 2 && hypot(p[1][0] - x, p[1][1] - z) < 0.3) p.splice(1, 1); const T = p[1] ?? [x + sin(this.dir), z + cos(this.dir)], round = a => ((a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; let turn = hop ? hop.turn : max(this.turns[0], min(this.turns[1], round(atan2(T[0] - x, T[1] - z) - this.dir))); const dir = this.dir + turn;
    // what is left to turn it goes round in a bend, as wide as the ground allows, on the side that is free and nearer
    const bend = (r, m) => { const cx = x + cos(dir) * r * m, cz = z - sin(dir) * r * m, P = []; for (let a = 0; a < PI * 2; a += 0.05 / r * 0.6) { const d = dir + a * m, X = cx - cos(d) * r * m, Z = cz + sin(d) * r * m, to = atan2(T[0] - X, T[1] - Z), off = ((to - d) * m % (2 * PI) + 2 * PI) % (2 * PI); P.push([X, Z]); if (off < 0.1 || off > 2 * PI - 0.1) return P.every((s, i) => !i || this.open(P[i - 1], s)) ? P : null; } return null; };
    let t = null; for (const r of [0.5, 0.36, 0.26, 0.18]) { const a = bend(r, 1), b = bend(r, -1); t = a && b ? (a.length <= b.length ? a : b) : a ?? b; if (t) break; } if (!t) return null;
    const L = [...t, ...p.slice(1)], D = [L[0]]; for (let i = 1, left = 0.12; i < L.length; i++) { let [a, b] = D[D.length - 1]; const [c, d] = L[i]; for (;;) { const l = hypot(c - a, d - b); if (l < left) break; a += (c - a) * left / l; b += (d - b) * left / l; D.push([a, b]); } } if (hypot(D.at(-1)[0] - L.at(-1)[0], D.at(-1)[1] - L.at(-1)[1]) > 0.03) D.push(L.at(-1));
    // corners are rounded off as far as the ground allows; the first steps go on as they are
    const out = [0, 0];
    for (let k = 0; k < 14; k++) for (let i = 2; i < D.length - 1; i++) { const [a, b, c] = [D[i - 1], D[i], D[i + 1]], m = [b[0] * 0.5 + (a[0] + c[0]) * 0.25, b[1] * 0.5 + (a[1] + c[1]) * 0.25], j = this.cell(...m); if (j < 0 || !this.open(a, m) || !this.open(m, c)) continue; if (this.rim(j) && hypot(m[0] - b[0], m[1] - b[1]) > 0.002) { const h = q => (this.look(q[0], q[1], out) ? out[0] : SHUT), y = h(m); if (abs(y - h(a)) > STEP || abs(y - h(c)) > STEP) continue; } D[i] = m; }
    let y = hop ? hop.y : this.at[1], good = true; const line = D.map(([a, b]) => { if (!this.look(a, b, out) || abs(out[0] - y) > STEP) good = false; y = out[0]; return [a, y, b]; }); for (let i = 1; i < line.length; i++) if (abs(line[i][1] - line[i - 1][1]) > 0.07 || i > 2 && abs(line[i][1] - line[i - 3][1]) > 0.13) return null; /* too steep to run there */
    if (good) for (let i = 1, y = line[0][1]; i < line.length; i++) for (let k = 1; k <= 4; k++) { const [a, b] = [line[i - 1], line[i]]; if (!this.look(a[0] + (b[0] - a[0]) * k / 4, a[2] + (b[2] - a[2]) * k / 4, out) || abs(out[0] - y) > 0.06) return null; y = out[0]; } /* nothing thin stands in between */
    const room = (x, y, z, dx, dz, up, down) => this.look(x + dx, z + dz, out) && out[0] - y < up && y - out[0] < down; if (good) for (let i = 1; i < line.length; i++) { const [a, b] = [line[i - 1], line[i]], l = hypot(b[0] - a[0], b[2] - a[2]) || 1, dx = (b[2] - a[2]) / l * 0.08, dz = -(b[0] - a[0]) / l * 0.08; if (!room(...b, dx, dz, 0.08, 0.12) || !room(...b, -dx, -dz, 0.08, 0.12)) return null; } /* nor beside it */
    if (good) for (let a = 0; a < 8; a++) if (!room(...line.at(-1), sin(a * PI / 4) * 0.2, cos(a * PI / 4) * 0.2, 0.07, 0.07)) return null; /* and there is room to sit */ return good ? { turn, hop, line } : null;
  }
}
