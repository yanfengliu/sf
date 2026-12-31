// The birds nobody directs: gulls over the water's edge and the piers, the parrots of Telegraph Hill, pelicans in a line along the shore. They are there for everybody who walks through the city.
//   const life = await openLife(sf);  life.update(dt, clock)      once per page, after its first picture (world/later.js), then once a picture
//   life.shown                                                     how many birds this picture has
// Who flies where follows from the clock, the hour and a seed; what is decided here is only which of them are near enough to be worked out. A film brings its own birds: while one plays these stay away.
import { Flock } from './flock.js';
import { chance } from './moves.js';
import { pilot, track } from './pilot.js';

const { sin, cos, hypot, floor, max, min, tan, atan, atan2, PI } = Math, soft = (a, b, x) => { x = min(1, max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const REACH = 640, FAR = 720 /* metres: so near a crowd wakes, so far it sleeps again */, CLOSE = 70 /* nearer than this they are worked out even behind one's back, for their shadows */;

// Where gulls ride the wind: x, metres above the sea, z, how many by day, how many by night over lit water, metres they stray from there
export const GULLS = [
  { name: 'the ferries', at: [2430, 30, 590], n: 6, night: 3, roam: 60 }, { name: 'Pier 7', at: [2090, 27, 170], n: 4, night: 1, roam: 60 }, { name: 'Pier 27', at: [1660, 32, -470], n: 4, night: 0, roam: 60 },
  { name: 'Pier 39', at: [840, 27, -960], n: 8, night: 4, roam: 55 }, { name: 'Pier 45', at: [240, 27, -900], n: 7, night: 3, roam: 55 }, { name: 'Aquatic Park', at: [-340, 26, -700], n: 6, night: 0, roam: 70 }, { name: 'Fort Mason', at: [-930, 34, -720], n: 4, night: 0, roam: 60 },
  { name: 'Marina Green', at: [-1700, 28, -640], n: 5, night: 0, roam: 80 }, { name: 'the yachts', at: [-2160, 25, -640], n: 4, night: 0, roam: 60 }, { name: 'Crissy Field', at: [-3500, 25, -560], n: 5, night: 0, roam: 90 }, { name: 'Fort Point', at: [-5010, 42, -1010], n: 5, night: 0, roam: 50 },
  { name: 'Alcatraz', at: [-300, 62, -2790], n: 7, night: 0, roam: 90 }, { name: 'Ocean Beach', at: [-8330, 26, 2700], n: 6, night: 0, roam: 110 }, { name: 'the ballpark', at: [2790, 48, 2560], n: 6, night: 2, roam: 70 },
  { name: 'Russian Hill', at: [-20, 138, -60], n: 3, night: 0, roam: 60 }, { name: 'North Beach', at: [760, 78, -330], n: 3, night: 0, roam: 70 }, { name: 'the Marina', at: [-1250, 58, -190], n: 3, night: 0, roam: 80 },
];
// Gardens and squares the parrots go round, and how long they stay
export const GARDENS = [['Coit Tower', 1262, -62], ['the Filbert steps', 1335, -20], ['Washington Square', 826, 74], ['Levi\'s Plaza', 1560, -60], ['Ina Coolbrith Park', 560, 330], ['Joseph Conrad Square', -180, -420], ['Fort Mason', -900, -330], ['Sue Bierman Park', 1985, 600]];
const FLOCK = 26, SLOT = 150 /* seconds from one departure to the next; what is left of them they sit in the crowns, unseen */, FAST = 13.5, WAY = 330, START = 3, TOWER = [1210, -105, 27] /* Coit Tower: they fly round it */;
// The way of the pelicans, off the heads of the piers
export const SHORE = [[-7200, -2300], [-5150, -1720], [-3900, -1180], [-2650, -1130], [-1700, -1110], [-900, -1130], [-300, -1290], [320, -1400], [930, -1330], [1420, -1130], [1880, -850], [2330, -260], [2700, 420], [3020, 1150], [3300, 1900], [3700, 3100]];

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
  constructor(L) { this.L = L; this.legs = new Map(); this.doors = []; this.k = null; }
  // where they are bound for on their k-th way: never where they are already
  spot(k) { const m = GARDENS.length, p = j => floor(chance(j, 7, 630) * m * 0.9999); let q = p(k); return q === p(k - 1) ? (q + 1 + (k & 1)) % m : q; }
  // The points of a way, one after the other: asking how high the houses stand below takes a moment, so it is done a little in every picture before they set off
  *plan(k) {
    const { L } = this, A = GARDENS[this.spot(k)], B = GARDENS[this.spot(k + 1)], a = L.crown(A), b = L.crown(B), P = [], put = (x, y, z) => { const l = P.at(-1); P.push({ t: l ? l.t + max(0.35, hypot(x - l.at[0], y - l.at[1], z - l.at[2]) / FAST) : START, at: [x, y, z] }); }, dx0 = b[0] - a[0], dz0 = b[2] - a[2], far = hypot(dx0, dz0) || 1, dx = dx0 / far, dz = dz0 / far, R = 24, turn = chance(k, 8, 631) < 0.5 ? 1 : -1, a0 = atan2(dz, dx), Q = [];
    const loop = (c, from, s0, s1, h0, h1) => { for (let i = 1; i <= 8; i++) { const s = s0 + (s1 - s0) * i / 9, w = from + turn * s * 2 * PI * 0.86, r = R * (1 - (1 - min(1, s * 1.7)) ** 2); Q.push([c[0] + cos(w) * r, c[2] + sin(w) * r, h0 + (h1 - h0) * min(1, s * 1.7)]); } }; /* out of the crown in a widening circle, and into the next one the same way round */ loop(a, a0 - turn, 0, 1, 7, 17); const m = max(1, floor(far / 60)), out = 26 * (chance(k, 9, 632) - 0.5) * 2; for (let i = 1; i < m; i++) { const s = i / m, w = sin(s * PI) * out; Q.push([a[0] + dx0 * s - dz * w, a[2] + dz0 * s + dx * w, 17 + 9 * sin(s * PI)]); } loop(b, a0 + PI + turn * (0.5 + 2 * PI * 0.86), 1, 0, 6, 17);
    for (const q of Q) { const x = q[0] - TOWER[0], z = q[1] - TOWER[1], l = hypot(x, z); if (l < TOWER[2]) { q[0] = TOWER[0] + (l ? x / l : 1) * TOWER[2]; q[1] = TOWER[1] + (l ? z / l : 0) * TOWER[2]; } }
    const H = []; for (const [x, z, h] of Q) { H.push(L.over(x, z) + h); yield; } const lift = (i, j) => { H[i] = max(H[i], H[j] - 0.27 * hypot(Q[i][0] - Q[j][0], Q[i][1] - Q[j][1])); }; for (let i = 1; i < H.length; i++) lift(i, i - 1); for (let i = H.length - 2; i >= 0; i--) lift(i, i + 1); // they do not go up a house like a lift
    put(...a); Q.forEach(([x, z], i) => put(x, H[i], z)); put(...b); return { way: track(P), T: P.at(-1).t, box: [min(a[0], b[0]) - WAY, max(a[0], b[0]) + WAY, min(a[2], b[2]) - WAY, max(a[2], b[2]) + WAY] };
  }
  leg(k) { let g = this.legs.get(k); if (!g) { this.legs.set(k, g = { job: this.plan(k) }); if (this.legs.size > 4) this.legs.delete(this.legs.keys().next().value); } if (g.job) { const r = g.job.next(); if (r.done) { Object.assign(g, r.value); g.job = null; } } return g.job ? null : g; }
  set(t) {
    const { L } = this, k = floor(t / SLOT), u = t - k * SLOT, e = L.eye; if (L.day < 0.5) return this.remove(); if (u > 20) this.leg(k + 1); const g = this.leg(k); if (!g || u > g.T + 3 || e.x < g.box[0] || e.x > g.box[1] || e.z < g.box[2] || e.z > g.box[3]) return this.remove();
    if (this.k !== k) { this.remove(); this.k = k; this.F = new Flock(L.B, { kind: 'parrot', n: FLOCK, seed: 60 + k % 97, path: g.way, room: [4.5, 2.5, 26], groups: 4, span: [START, g.T], pace: FAST }); this.from = L.fresh || u < 1 ? -9 : t; }
    this.F.fade = soft(this.from, this.from + 1.5, t); this.F.easy(u, e, L.turn); L.shown += FLOCK;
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

export class Life {
  constructor(sf, B, sun = () => 0.5) { Object.assign(this, { sf, B, sun, live: new Map(), eye: sf.engine.camera.position, fresh: true, shown: 0, day: 1, turn: 0, doors: new Map() }); this.parrots = new Parrots(this); this.pelicans = new Pelicans(this); }
  // How high the ground or the roofs stand round a place
  over(x, z) { const { sf } = this, S = sf.solids; let h = sf.groundAt(x, z); for (const [a, b] of [[0, 0], [9, 0], [-9, 0], [0, 9], [0, -9]]) h = max(h, S?.inside?.(x + a, z + b)?.top ?? -99); return h; }
  // The largest crown of a garden: there they sit. Without trees a place nine metres above the ground
  crown([name, x, z]) { let c = this.doors.get(name); if (c) return c; const C = this.sf.dress?.trees?.forest?.C, n = C ? C.length / 4 : 0; let best = 0; for (let i = 0; i < n; i++) { const a = C[4 * i] - x, b = C[4 * i + 2] - z; if (a < 45 && a > -45 && b < 45 && b > -45 && C[4 * i + 3] > best) { best = C[4 * i + 3]; c = [C[4 * i], C[4 * i + 1], C[4 * i + 2]]; } } this.doors.set(name, c ??= [x, this.sf.groundAt(x, z) + 9, z]); return c; }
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
    if (this.was && hypot(e.x - this.was[0], e.z - this.was[1]) > 90) this.fresh = true; this.was = [e.x, e.z];
    GULLS.forEach((p, k) => { const d = hypot(p.at[0] - e.x, p.at[1] - e.y, p.at[2] - e.z); let g = live.get(k); if (!g && d < REACH) live.set(k, g = new Gulls(this, p, k)); if (g && d > FAR) { g.remove(); live.delete(k); g = null; } if (!g) return; if (this.seen(p.at, g.wide)) g.set(clock, dt); else g.hide(); });
    this.parrots.set(clock); this.pelicans.set(clock); this.fresh = false;
  }
  rest() { if (this.fresh) return; for (const g of this.live.values()) g.remove(); this.live.clear(); this.parrots.remove(); this.pelicans.remove(); this.fresh = true; this.shown = 0; }
}
export async function openLife(sf) { const [{ open }, { frame }] = await Promise.all([import('./index.js'), import('../../engine/materials.js')]); return new Life(sf, await open(sf), () => frame.uSunDir.value.y); }
