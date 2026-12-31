// The birds nobody directs: gulls over the water's edge and on the piers, the parrots of Telegraph Hill, pelicans in a line along the shore, pigeons on the squares. They are there for everybody who walks through the city.
//   const life = await openLife(sf);  life.update(dt, clock)      once per page, after its first picture (world/later.js), then once a picture
//   life.shown                                                     how many birds this picture has
// Who flies where follows from the clock, the hour and a seed; what is decided here is only which of them are near enough to be worked out. Only pigeons know of others: they go up when somebody comes too close. A film brings its own birds: while one plays these stay away.
import { Flock } from './flock.js';
import { Stroll, burst } from './ground.js';
import { LAST, LIFT, chance } from './moves.js';
import { pilot, track } from './pilot.js';
import { STANDS } from './stands.js';

const { sin, cos, hypot, floor, ceil, abs, max, min, tan, atan, atan2, PI } = Math, soft = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const REACH = 640, FAR = 720 /* metres: so near a crowd wakes, so far it sleeps again */, CLOSE = 70 /* nearer than this they are worked out even behind one's back, for their shadows */;

// Where gulls ride the wind: x, metres above the sea, z, how many by day, how many by night over lit water, metres they stray from there
export const GULLS = [
  { name: 'the ferries', at: [2430, 34, 590], n: 6, night: 3, roam: 60 }, { name: 'Pier 7', at: [2090, 27, 170], n: 4, night: 1, roam: 60 }, { name: 'Pier 27', at: [1660, 36, -470], n: 4, night: 0, roam: 60 },
  { name: 'Pier 39', at: [840, 37, -980], n: 8, night: 4, roam: 55 }, { name: 'Pier 45', at: [240, 27, -900], n: 7, night: 3, roam: 55 }, { name: 'Aquatic Park', at: [-340, 26, -700], n: 6, night: 0, roam: 70 }, { name: 'Fort Mason', at: [-930, 38, -720], n: 4, night: 0, roam: 60 },
  { name: 'Marina Green', at: [-1700, 28, -640], n: 5, night: 0, roam: 80 }, { name: 'the yachts', at: [-2160, 25, -640], n: 4, night: 0, roam: 60 }, { name: 'Crissy Field', at: [-3500, 25, -560], n: 5, night: 0, roam: 90 }, { name: 'Fort Point', at: [-5010, 42, -1010], n: 5, night: 0, roam: 50 },
  { name: 'Alcatraz', at: [-300, 74, -2790], n: 7, night: 0, roam: 90 }, { name: 'Ocean Beach', at: [-8240, 26, 3700], n: 6, night: 0, roam: 110 }, { name: 'the ballpark', at: [2900, 38, 2640], n: 6, night: 2, roam: 70 },
  { name: 'Russian Hill', at: [-20, 156, -60], n: 3, night: 0, roam: 60 }, { name: 'North Beach', at: [760, 78, -330], n: 3, night: 0, roam: 70 }, { name: 'the Marina', at: [-1250, 58, -190], n: 3, night: 0, roam: 80 },
];
// Gardens and squares the parrots go round, and how long they stay
export const GARDENS = [['Coit Tower', 1262, -62], ['the Filbert steps', 1335, -20], ['Washington Square', 826, 74], ['Levi\'s Plaza', 1560, -60], ['George Sterling Park', -10, -90], ['Joseph Conrad Square', -180, -420], ['Fort Mason', -900, -330], ['Sue Bierman Park', 1985, 600]];
// Which of them one after the other: never further than they fly in two minutes, and to the park by the ferries along the water instead of between the towers
const TOUR = [0, 2, 4, 5, 6, 5, 2, 1, 3, 7, 3];
const FLOCK = 26, SLOT = 150 /* seconds from one departure to the next; what is left of them they sit in the crowns, unseen */, FAST = 13.5, WAY = 330, START = 3, TOWER = [1210, -105, 33] /* Coit Tower: they fly round it */, HOME = 7, LOW = 0.10 /* so low stands the sun (its sine) half an hour before it goes: then all of them are at the trees where they sleep, and in the morning as long */, ALL = 36;
// The way of the pelicans, off the heads of the piers
export const SHORE = [[-7200, -1500], [-5150, -1720], [-3900, -1180], [-2650, -1130], [-1700, -1110], [-900, -1130], [-300, -1290], [320, -1400], [930, -1330], [1420, -1130], [1880, -850], [2330, -260], [2700, 420], [3020, 1150], [3300, 1900], [3700, 3100]];

// Up and down on the wind, in circles that wander. i: which of the birds of a place; each has a height of its own
export function sail({ at: [x, y, z], n, roam }, i, seed) {
  const c = k => chance(seed, 610 + k), Q = Array.from({ length: 11 }, (_, k) => c(k) * 2 * PI), r = 12 + 16 * c(0), v = 9 + 2.2 * c(1), w = (c(2) < 0.5 ? -1 : 1) * v / r, h = y + (i + 0.5 - n / 2) * 3.4;
  return t => { const s = (f, k) => sin(t * f + Q[k]), R = r * (1 + 0.12 * s(0.11, 6)), a = Q[3] + w * t + 0.3 * s(0.063, 7); return [x + roam * (0.62 * s(0.0213, 4) + 0.38 * s(0.0371, 5)) + cos(a) * R, h + 1.1 * s(0.083, 8), z + roam * (0.62 * s(0.0237, 9) + 0.38 * s(0.0333, 10)) + sin(a) * R]; };
}

class Gulls {
  constructor(L, place, k) { this.L = L; this.place = place; this.at = place.at; this.wide = place.roam * 1.4 + 30; this.birds = Array.from({ length: place.n }, (_, i) => { const seed = 4000 + k * 37 + i, way = sail(place, i, seed); return { way, fly: pilot(way, { seed, kind: 'gull' }), a: L.B.actor({ kind: 'gull', seed }), f: 0, k: i, s: null }; }); }
  set(t, dt) { const { day } = this.L, { n, night } = this.place; this.birds.forEach((b, i) => { b.f = this.L.fade(b.f, i < night || i < n * day ? 1 : 0, dt); this.L.show(b, t); }); }
  hide() { for (const b of this.birds) this.L.hide(b); }
  remove() { for (const b of this.birds) b.a.remove(); }
}

// The parrots' round: they sit somewhere for a while, then all of them are off with a circle over the trees, on to the next garden, once round there and down into the crowns.
export class Parrots {
  constructor(L) { this.L = L; this.legs = new Map(); this.doors = []; this.k = null; this.low = false; }
  // Where their k-th way begins; it ends where the next one begins
  spot(k) { const n = TOUR.length; return this.low ? HOME : TOUR[(k % n + n) % n]; }
  // The points of a way, one after the other: asking how high the houses stand below takes a moment, so it is done a little in every picture before they set off
  *plan(k) {
    const { L } = this, a = L.crown(GARDENS[this.spot(k)]), b = L.crown(GARDENS[this.spot(k + 1)]), dx0 = b[0] - a[0], dz0 = b[2] - a[2], far = hypot(dx0, dz0) || 1, dx = dx0 / far, dz = dz0 / far, to = atan2(dz, dx), turn = chance(k, 8, 631) < 0.5 ? 1 : -1, Q = [];
    // Straight on or in a bend to one side: where the houses below are lowest
    let out = 0, best = 1e9; for (let j = 0; j < 7; j++) { const w = ((j + 1 >> 1) * (j & 1 ? 1 : -1) + 0.6 * (chance(k, 9 + j, 632) - 0.5)) * min(70, far * 0.09), n = ceil(far / 18); let top = -99, sum = 0; for (let i = 1; i < n; i++) { const s = i / n, q = sin(s * PI) * w, h = L.over(a[0] + dx0 * s - dz * q, a[2] + dz0 * s + dx * q); top = max(top, h); sum += h / n; if (i % 3 === 0) yield; } const cost = top + sum + abs(w) * 0.12; if (cost < best) { best = cost; out = w; } }
    // Out of the crown c in a widening circle that leaves in the direction of the way, and into the next one like this backwards. Beside Coit Tower they fly round the tower. s: 0 in the crown … 1; h: metres above the roofs
    const loop = (c, way) => { const by = hypot(c[0] - TOWER[0], c[2] - TOWER[1]) < 45, [x, z] = by ? TOWER : [c[0], c[2]], w1 = to - turn * PI / 2, at = atan2(c[2] - z, c[0] - x), r0 = by ? hypot(c[0] - x, c[2] - z) : 0, r1 = by ? TOWER[2] : 24; let arc = 2 * PI * 0.86; if (by) { arc = ((w1 - at) * turn * way % (2 * PI) + 4 * PI) % (2 * PI); if (arc < 3) arc += 2 * PI; }
      const n = by ? ceil(arc * r1 / 14) : 9, P = []; for (let i = 1; i < n; i++) { const s = i / n, g = min(1, s * 1.7), w = w1 - way * turn * arc * (1 - s), r = r0 + (r1 - r0) * (1 - (1 - g) ** 2); P.push([x + cos(w) * r, z + sin(w) * r, 6 + 11 * g]); } Q.push(...(way > 0 ? P : P.reverse())); };
    loop(a, 1); if (far < 2) { const w1 = to - turn * PI / 2, n = 26, wide = 14 + 12 * chance(k, 7, 633); for (let i = 1; i < n; i++) { const s = i / n, q = sin(s * PI), w = w1 + turn * 4 * PI * s, r = 24 + wide * q; Q.push([a[0] + cos(w) * r, a[2] + sin(w) * r, 17 + 5 * q + 2 * sin(s * 13)]); } } /* at home: twice round the trees over the lawn before they go in */ const n0 = Q.length, m = max(1, floor(far / 36)); for (let i = 1; i < m; i++) { const s = i / m, w = sin(s * PI) * out; if (min(s, 1 - s) * far > 40) Q.push([a[0] + dx0 * s - dz * w, a[2] + dz0 * s + dx * w, 17 + 9 * sin(s * PI)]); } const n1 = Q.length; loop(b, -1);
    const H = []; let last = -99; for (let i = 0; i < Q.length; i++) { const [x, z, h] = Q[i], q = Q[i + 1]; let top = max(L.over(x, z), last), v = -99; if (q) { const n = ceil(hypot(q[0] - x, q[1] - z) / 12); for (let j = 1; j < n; j++) v = max(v, L.over(x + (q[0] - x) * j / n, z + (q[1] - z) * j / n)); } last = v; H.push(max(top, v) + h); yield; } /* what stands between two points counts for both */
    const lift = (i, j) => { H[i] = max(H[i], H[j] - (i < n0 || i >= n1 ? 0.42 : 0.27) * hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1])); }; for (let i = 1; i < H.length; i++) lift(i, i - 1); for (let i = H.length - 2; i >= 0; i--) lift(i, i + 1); // they do not go up a house like a lift
    const P = [], put = (x, y, z) => { const l = P.at(-1); P.push({ t: l ? l.t + max(0.35, hypot(x - l.at[0], y - l.at[1], z - l.at[2]) / FAST) : START, at: [x, y, z] }); };
    put(...a); Q.forEach(([x, z], i) => put(x, H[i], z)); put(...b); return { way: track(P), T: P.at(-1).t, box: [min(a[0], b[0]) - WAY, max(a[0], b[0]) + WAY, min(a[2], b[2]) - WAY, max(a[2], b[2]) + WAY] };
  }
  leg(k) { let g = this.legs.get(k); if (!g) { this.legs.set(k, g = { job: this.plan(k) }); if (this.legs.size > 4) this.legs.delete(this.legs.keys().next().value); } if (g.job) { const r = g.job.next(); if (r.done) { Object.assign(g, r.value); g.job = null; } } return g.job ? null : g; }
  set(t) {
    const { L } = this, k = floor(t / SLOT), u = t - k * SLOT, e = L.eye; if (!this.F || L.fresh) { const low = L.sun() < LOW; if (low !== this.low) { this.low = low; this.legs.clear(); } if (L.day < 0.5) return this.remove(); } /* nobody vanishes from the air because the hour has come */ if (u > 20) this.leg(k + 1); const g = this.leg(k); if (!g || u > g.T + 3 || e.x < g.box[0] || e.x > g.box[1] || e.z < g.box[2] || e.z > g.box[3]) return this.remove();
    if (this.k !== k) { this.remove(); this.k = k; this.F = new Flock(L.B, { kind: 'parrot', n: this.low ? ALL : FLOCK, seed: 60 + k % 97, path: g.way, room: this.low ? [7, 4, 60] : [4.5, 2.5, 26], groups: this.low ? 5 : 4, span: [START, g.T], pace: FAST }); this.from = L.fresh || u < 1 ? -9 : t; }
    this.F.fade = soft(this.from, this.from + 1.5, t); this.F.easy(u, e, L.turn); L.shown += this.F.n ?? FLOCK;
  }
  remove() { if (this.F) { this.F.remove(); this.F = null; } this.k = null; }
}

// Pelicans one behind the other, close over the water, every few minutes and by turns up and down the shore
export class Pelicans {
  constructor(L) { this.L = L; let t = 0; const P = SHORE.map(([x, z], i) => { if (i) t += hypot(x - SHORE[i - 1][0], z - SHORE[i - 1][1]) / 13.2; return { t, at: [x, 5 + 3 * chance(i, 3, 640), z] }; }), w = track(P), T = this.T = t; this.ways = [w, s => w(T - s)]; this.k = null; }
  set(t) {
    const { L } = this, S = this.T * 0.62, e = L.eye; if (L.day < 0.5) return this.remove(); let best = null, d = REACH; for (let j = 0; j < 2; j++) { const k = floor(t / S) - j, u = t - k * S; if (u > this.T) continue; const p = this.ways[k & 1](u), q = hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z); if (q < d) { d = q; best = k; } }
    if (best === null) return this.remove(); if (this.k !== best) { this.remove(); this.k = best; this.F = new Flock(L.B, { kind: 'pelican', n: 5 + floor(5 * chance(best, 4, 641)), seed: 70 + (best & 63), path: this.ways[best & 1], line: { gap: 2.4, side: 0.25, lag: 0.13, beats: 3 } }); this.from = L.fresh ? -9 : t; }
    this.F.fade = soft(this.from, this.from + 1.5, t); this.F.easy(t - best * S, e, L.turn); L.shown += this.F.n;
  }
  remove() { if (this.F) { this.F.remove(); this.F = null; } this.k = null; }
}

// A gull's place on a pile or a lamp. It comes in from the sea, stands there for some minutes with its face to the wind and goes again: all of that follows from the clock. Only who walks up to it drives it off early.
const IN = [[16, 165, 42, 90], [12, 120, 31, 62], [8.5, 80, 21, 34], [5.5, 47, 12, 13], [3.2, 24, 5.6, 3], [1.7, 10.5, 2.1, 0.5], [0.7, 3.4, 0.75, 0], [0, 0, 0.2, 0]] /* seconds before its feet touch, metres back, up, aside */, OUT = [[0, 0, 0.2, 0], [0.5, 2.2, 0.35, 0], [1.2, 7, 0.9, 0], [2.4, 18, 2.6, 1], [4.5, 40, 8, 5], [8, 76, 19, 22], [12, 114, 30, 62], [16, 146, 38, 108]] /* and away again, ahead */, WIND = 3.46 /* radians: where it looks when it looks into the wind, from the west-north-west */, STAY = 280, SCARED = 2.6;
export class Stand {
  constructor(L, at, i, share = 0.5) { const seed = 5200 + i, c = k => chance(seed, k, 660); Object.assign(this, { L, at, seed, share, k: i, T: 170 + 190 * c(1), late: c(2), f: 0, s: null, a: null, v: null, head: null }); }
  on(k) { return chance(this.seed, k, 661) < this.share; }
  start(k) { return (k - this.late) * this.T; }
  // Where the way lies: into the wind if there is room before and behind it, else a little beside it
  way() {
    if (this.head !== null) return this.head; const { L, at } = this; let best = 1e9; for (const d of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.2, -2.2, 3.1]) { const w = WIND + d + 0.5 * (chance(this.seed, 3, 660) - 0.5), x = cos(w), z = sin(w); let bad = abs(d) * 0.4; for (const [p, q] of [[IN, -1], [OUT, 1]]) for (const [t, far, up] of p) if (t > 0.6 && far < 60) bad += max(0, L.over(at[0] + x * far * q, at[2] + z * far * q) + 1.4 - at[1] - up); if (bad < best - 1e-6) { best = bad; this.head = w; } } return this.head;
  }
  path(list, t0, dir, side) { const { L, at } = this, w = this.way(), x = cos(w), z = sin(w); return track(list.map(([t, far, up, off]) => { const p = [at[0] + x * far * dir - z * off * side, 0, at[2] + z * far * dir + x * off * side]; p[1] = at[1] + up; if (far > 30) p[1] = max(p[1], L.over(p[0], p[2]) + 6); return { t: t0 + dir * t, at: p }; })); }
  // Its stay at the moment t, or the one it is coming to or just leaving: { a, ta, tb, state(t) }
  visit(t) {
    const k = floor(t / this.T + this.late); let a = null, b = null; if (this.on(k)) { a = k; b = k + 1; } else if (this.on(k - 1) && t < this.start(k) + 16) { a = k - 1; b = k; } else if (this.on(k + 1) && t > this.start(k + 1) - 16) { a = k + 1; b = k + 2; } if (a === null) return null; for (let i = 0; i < 9 && this.on(a - 1); i++) a--; for (let i = 0; i < 9 && this.on(b); i++) b++;
    if (this.v?.a === a) return this.v; const { seed } = this, w = this.way(), ahead = [cos(w), 0, sin(w)], o = { at: this.at, ahead, along: [sin(w), 0, -cos(w)], perch: 0 }, ta = this.start(a), side = chance(seed, a, 662) < 0.5 ? 1 : -1, v = this.v = { a, ta, tb: this.start(b), in: pilot(this.path(IN, ta, -1, side), { seed, kind: 'gull', land: { ...o, time: ta } }), leave: null }; v.leave = tb => { v.tb = tb; v.out = pilot(this.path(OUT, tb, 1, side), { seed, kind: 'gull', leave: { ...o, time: tb } }); }; v.leave(v.tb); return v;
  }
  set(t, dt) {
    const { L } = this, v = this.visit(t), e = L.eye, there = v && t > v.ta - 16 && t < v.tb + 16; if (!there) { this.hide(); return; }
    const soon = t + LIFT * LAST.launch; if (t > v.ta + 1 && v.tb > soon + 0.05 /* once is enough: planned anew in every picture it would never leave */ && e.y - this.at[1] < 3 && hypot(e.x - this.at[0], e.z - this.at[2]) < SCARED && hypot(e.x - this.at[0], e.y - this.at[1], e.z - this.at[2]) < 4) v.leave(soon);
    const s = t < v.ta + 3 ? v.in(t) : v.out(t); if (!L.seen(s.at, 3)) return this.hide(); L.shown++; this.f = min(1, soft(v.ta - 16, v.ta - 14.5, t), soft(v.tb + 15.5, v.tb + 14, t)); const d = hypot(s.at[0] - e.x, s.at[1] - e.y, s.at[2] - e.z); if (this.s?.move === 'sit' && s.move === 'sit' && d > 60 && (L.turn + this.k) % 4) return; this.a ??= L.B.actor({ kind: 'gull', seed: this.seed }); s.fade = this.f; this.s = s; this.a.set(s);
  }
  hide() { if (this.s) { this.a.set({ at: this.a.at, fade: 0 }); this.s = null; } }
  remove() { this.a?.remove(); this.a = this.s = this.v = null; }
}

// Squares where pigeons pick up what people drop: x, z, how many of them
export const SQUARES = [['Washington Square', 826, 74, 16], ['Union Square', 1061, 1494, 22], ['the Ferry Building', 2200, 705, 18], ['Embarcadero Plaza', 2132, 672, 14], ['Pier 39', 854, -805, 16], ['Ghirardelli Square', -299, -500, 10], ['Portsmouth Square', 1250, 727, 16], ['Civic Center', 176, 2425, 20], ['United Nations Plaza', 493, 2370, 16], ['Levi\'s Plaza', 1558, -94, 10], ['Huntington Park', 651, 1038, 12], ['Yerba Buena Gardens', 1496, 1804, 12], ['Fisherman\'s Wharf', 343, -727, 14], ['Victorian Park', -106, -572, 14], ['Powell Street', 1021, 1848, 18], ['Dolores Park', -651, 4645, 14]];
const ASKS = 170 /* metres: from here on a pigeon is less than three points high */, SHY = 1.05, WARY = 2.3 /* so near somebody may come: people walk past all day long, but a visitor looks at them */, CALM = 40; // seconds they stay down, whoever comes

// A flock on the ground. It has three places on its square; who comes too close drives it from one to the next.
export class Pigeons {
  constructor(L, [name, x, z, n], k) {
    const { sf } = L, y = sf.groundAt(x, z), ground = (a, b) => sf.groundAt(a, b); Object.assign(this, { L, name, at: [x, y, z], n, k, calm: 0, turn: k, birds: [] });
    this.homes = [0, 1, 2].map(j => { const a = (j / 3 + chance(k, 1, 650)) * 2 * PI, c = [x + cos(a) * 11, z + sin(a) * 11], P = []; for (let i = 0; i < n * 5 && P.length < n; i++) { const r = 0.72 * Math.sqrt(i + 0.5), w = i * 2.39996 + k, p = [c[0] + cos(w) * r, c[1] + sin(w) * r]; if (L.free(...p)) P.push([p[0], ground(...p), p[1]]); } return P; }).filter(P => P.length > n * 0.6); if (!this.homes.length) return;
    const m = this.n = min(...this.homes.map(P => P.length)); for (const P of this.homes) P.length = m; this.set_ = floor(chance(k, 2, 650) * this.homes.length); this.birds = this.homes[this.set_].map((p, i) => { const seed = 7000 + k * 53 + i; return { k: i, seed, f: 0, s: null, go: null, walk: new Stroll({ seed, home: [p[0], p[2]], ground }), a: L.B.actor({ kind: 'pigeon', seed }) }; });
    let top = -99; for (let i = 0; i < 12; i++) top = max(top, L.over(x + cos(i * PI / 6) * 17, z + sin(i * PI / 6) * 17)); this.high = max(12, top - y + 5); // their round stays above the roofs
  }
  now(b, t) { const g = b.go; if (g) { if (t < g.start) return b.walk.at(t); if (t < g.end + 1) return g.fly(t); b.walk.land(g.end, g.home, g.ahead, g.fly); b.go = null; } return b.walk.at(t); }
  // Does anybody come too close?
  watch(t) {
    const { L, birds } = this, e = L.eye, F = L.sf.dress?.people?.residents?.F, near = (x, z, r) => birds.some(b => b.s && hypot(b.s.at[0] - x, b.s.at[2] - z) < r); if (hypot(e.x - this.at[0], e.z - this.at[2]) < 30 && e.y - this.at[1] < 3.2 && near(e.x, e.z, WARY)) return [e.x, e.z];
    if (F) for (let s = 0; s < F.top; s++) if (F.on[s]) { const x = F.x[s], z = F.z[s]; if (abs(x - this.at[0]) < 20 && abs(z - this.at[2]) < 20 && near(x, z, SHY)) return [x, z]; } return null;
  }
  up(t, from) { const { homes } = this; let to = this.set_, best = -1; homes.forEach((P, j) => { const d = hypot(P[0][0] - from[0], P[0][2] - from[1]); if ((j !== this.set_ || homes.length < 2) && d > best) { best = d; to = j; } }); this.set_ = to; const go = burst(this.birds.map(b => ({ seed: b.seed, now: u => this.now(b, u) })), t, { from, homes: homes[to], at: this.at, high: this.high, seed: 80 + this.k }); this.birds.forEach((b, i) => { b.go = go[i]; }); this.calm = max(...go.map(g => g.end)) + CALM; }
  set(t, dt) {
    const { L, birds } = this, on = L.day > 0.5 ? 1 : 0; if (t < this.last - 1 || t > this.last + 5) { for (const b of birds) { b.go = null; b.walk.stay = null; } this.calm = t + 3; } this.last = t; // the clock was set to another moment
    if (on && t > this.calm && ++this.turn % 3 === 0) { const from = this.watch(t); if (from) this.up(t, from); }
    for (const b of birds) { b.f = L.fade(b.f, on, dt); if (b.f <= 0) { L.hide(b); continue; } const p = b.s?.at ?? [b.walk.home[0], this.at[1], b.walk.home[1]]; if (!L.seen(p, 3)) { L.hide(b); continue; } L.shown++; const e = L.eye, d = hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z); if (b.s && d > 45 && (L.turn + b.k) % 2) continue; const s = b.s = this.now(b, t); s.fade = b.f; b.a.set(s); }
  }
  hide() { for (const b of this.birds) this.L.hide(b); }
  remove() { for (const b of this.birds) b.a.remove(); }
}

export class Life {
  constructor(sf, B, sun = () => 0.5) { Object.assign(this, { sf, B, sun, live: new Map(), squares: new Map(), stands: Object.values(STANDS).flat().map((p, i) => new Stand(this, p, i)), up: new Set(), eye: sf.engine.camera.position, fresh: true, shown: 0, day: 1, turn: 0, doors: new Map() }); this.parrots = new Parrots(this); this.pelicans = new Pelicans(this); }
  // How high the ground or the roofs stand round a place
  over(x, z) { const { sf } = this, S = sf.solids; let h = sf.groundAt(x, z); for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) h = max(h, S?.inside?.(x + a, z + b)?.top ?? -99); return h; }
  // Room for a pigeon on the ground: no wall, nothing that stands in the way, no steps
  free(x, z) { const { sf } = this, S = sf.solids, g = sf.groundAt(x, z); for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) if (S?.inside?.(x + a, z + b) || abs(sf.groundAt(x + a, z + b) - g) > 0.09) return false; return (sf.dress?.people?.space?.(x, z) ?? 2) > 0.4; }
  // A big crown of a garden with free air round it: there they sit. Without trees a place nine metres above the ground
  crown([name, x, z]) {
    let c = this.doors.get(name); if (c) return c; const C = this.sf.dress?.trees?.forest?.C, n = C ? C.length / 4 : 0, near = []; for (let i = 0; i < n; i++) { const a = C[4 * i] - x, b = C[4 * i + 2] - z; if (a < 45 && a > -45 && b < 45 && b > -45) near.push(i); }
    let best = -1e9; for (const i of near.sort((a, b) => C[4 * b + 3] - C[4 * a + 3]).slice(0, 8)) { const p = [C[4 * i], C[4 * i + 1], C[4 * i + 2]]; let top = -99; for (let k = 0; k < 8; k++) top = max(top, this.over(p[0] + 18 * cos(k * PI / 4), p[2] + 18 * sin(k * PI / 4))); const v = C[4 * i + 3] - 0.5 * max(0, top + 4 - p[1]); if (v > best) { best = v; c = p; } } this.doors.set(name, c ??= [x, this.sf.groundAt(x, z) + 9, z]); return c;
  }
  // Who comes or goes does so softly; whoever has just turned up somewhere finds everybody in place
  fade(f, to, dt) { return this.fresh ? to : to > f ? min(1, f + dt / 1.5) : max(0, f - dt / 1.5); }
  seen([x, y, z], r) { const m = this.cam.matrixWorld.elements, dx = x - m[12], dy = y - m[13], dz = z - m[14], d = hypot(dx, dy, dz); return d < CLOSE + r || -(dx * m[8] + dy * m[9] + dz * m[10]) > d * this.cone - r; }
  hide(b) { if (b.s) { b.a.set({ at: b.a.at, fade: 0 }); b.s = null; } }
  show(b, t) {
    if (b.f <= 0) return this.hide(b); const p = b.way(t), e = this.eye; if (!this.seen(p, 3)) return this.hide(b); this.shown++; const d = hypot(p[0] - e.x, p[1] - e.y, p[2] - e.z);
    if (b.s && d > 60 && (this.turn + b.k) % (d > 200 ? 4 : 2)) { b.s.fade = b.f; b.a.drift(p); } else { const s = b.s = b.fly(t); s.fade = b.f; b.a.set(s); }
  }
  update(dt, clock) {
    const { sf, live } = this, c = this.cam = sf.engine.camera, e = this.eye = c.position; if (sf.film?.on) return this.rest(); /* F would mean that one is loaded, and stays set after it is closed */ this.day = soft(-0.12, 0.02, this.sun()); this.cone = cos(min(1.5, atan(tan(c.fov * PI / 360) * hypot(1, c.aspect)) + 0.03)); this.shown = 0; this.turn++;
    if (this.was && hypot(e.x - this.was[0], e.z - this.was[1]) > 90) this.fresh = true; this.was = [e.x, e.z]; if (abs(this.day - (this.had ?? this.day)) > 0.3) this.fresh = true; this.had = this.day; // … and so does who has set the clock from night to day
    GULLS.forEach((p, k) => { const d = hypot(p.at[0] - e.x, p.at[1] - e.y, p.at[2] - e.z); let g = live.get(k); if (!g && d < REACH) live.set(k, g = new Gulls(this, p, k)); if (g && d > FAR) { g.remove(); live.delete(k); g = null; } if (!g) return; if (this.seen(p.at, g.wide)) g.set(clock, dt); else g.hide(); });
    for (const s of this.stands) { const near = this.day > 0.3 && hypot(s.at[0] - e.x, s.at[2] - e.z) < STAY; if (near) { this.up.add(s); s.set(clock, dt); } else if (this.up.delete(s)) s.remove(); }
    SQUARES.forEach((p, k) => { const d = hypot(p[1] - e.x, p[2] - e.z); let g = this.squares.get(k); if (!g && d < ASKS && this.day > 0.5) this.squares.set(k, g = new Pigeons(this, p, k)); if (g && d > ASKS * 1.15) { g.remove(); this.squares.delete(k); g = null; } if (g) g.set(clock, dt); });
    this.parrots.set(clock); this.pelicans.set(clock); this.fresh = false;
  }
  rest() { if (this.fresh) return; for (const g of this.live.values()) g.remove(); this.live.clear(); for (const g of this.squares.values()) g.remove(); this.squares.clear(); for (const s of this.up) s.remove(); this.up.clear(); this.parrots.remove(); this.pelicans.remove(); this.fresh = true; this.shown = 0; }
}
export async function openLife(sf) { const [{ open }, { frame }] = await Promise.all([import('./index.js'), import('../../engine/materials.js')]); return new Life(sf, await open(sf), () => frame.uSunDir.value.y); }
