// Whoever a film puts into the city on a way of their own: birds, vehicles, people. The same in every take, because where they are follows from the second of the film alone.
//   cast: { cab: { kind: 'powell', path: [{ t, at: [x, y, z] }, ...] }, parrot: { kind: 'parrot', path: [...] }, dolly: { kind: 'ghost', path: [...] } }
// t counts seconds of the film, as in the camera's points. Between two points they go on in the time of the city, so slow motion slows them down as well.
// A camera point that says on: 'cab' or on: 'parrot.eye' is in metres of their own: x to their right, y up, z behind them.
import { curve } from './plan.js';

const { hypot, atan, max, min } = Math, norm = v => { const l = hypot(...v) || 1; return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// What turns a place in somebody's own metres into a place in the city.
export function frameOf({ at, ahead, up = [0, 1, 0] }) { const z = norm(ahead).map(c => -c), x = norm(cross(up, z)), y = cross(z, x); return ([a, b, c]) => [0, 1, 2].map(i => at[i] + x[i] * a + y[i] * b + z[i] * c); }
const framed = m => ([x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

// A round way through points: w, seconds of the city since the film began -> { at, ahead, up, run: metres they have come, speed, bend: how sharply the way turns, 1/m, to the left if positive }
export function way(K, F, ground = () => 0) {
  const P = [...K].sort((a, b) => a.t - b.t), T = P.map(p => F.world(p.t)), Y = P.map(({ at: [x, y, z] }) => typeof y === 'string' ? ground(x, z) + parseFloat(y.replace('~', '')) : y), C = [P.map(p => p.at[0]), Y, P.map(p => p.at[2])].map(V => curve(T, V, true, false)), at = w => C.map(c => c(w));
  const a = T[0], b = T.at(-1), n = max(1, min(4000, Math.ceil((b - a) * 30))), S = new Float64Array(n + 1), h = (b - a) / n; for (let i = 1, p = at(a); i <= n; i++) { const q = at(a + i * h); S[i] = S[i - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q; }
  const pace = (w, e = 0.02) => { const p = at(w - e), q = at(w + e); return q.map((c, i) => (c - p[i]) / 2 / e); }; let face = null;
  return w => { const v = pace(w), speed = hypot(...v), u = (w - a) / (h || 1), i = max(0, min(n - 1, Math.floor(u))), run = u <= 0 ? (w - a) * speed : u >= n ? S[n] + (w - b) * speed : S[i] + (S[i + 1] - S[i]) * (u - i); if (speed > 1e-3) face = v; else for (let d = 0.1; !face && d < 60; d *= 2) for (const s of [1, -1]) { const g = pace(w + s * d); if (!face && hypot(...g) > 1e-3) face = g; } const p = pace(w - 0.05), q = pace(w + 0.05), f = hypot(v[0], v[2]); return { at: at(w), ahead: norm(face ?? [0, 0, -1]), up: [0, 1, 0], run, speed, bend: f > 0.05 ? ((q[0] - p[0]) * v[2] - (q[2] - p[2]) * v[0]) / 0.1 / f ** 3 : 0 }; };
}

const BIRDS = new Set(['parrot', 'gull', 'pelican', 'pigeon', 'hawk', 'crow', 'cormorant', 'hummingbird', 'duck', 'heron']), WHEELS = new Set(['ev', 'powell', 'sedan', 'suv', 'van', 'taxi']), BASE = 2.8; // metres between the axles, for the angle of the front wheels
const only = files => { const [load] = Object.values(files); if (!load) throw new Error('that part of the cast is not built yet'); return load(); };
// frame(w, part): their own frame at that second; set(w, dt): puts them there; leave(): takes them out of the city
async function make(sf, F, name, o, ground) {
  const own = Array.isArray(o.path) ? way(o.path, F, ground) : null, { kind } = o;
  if (kind === 'ghost') return { frame: w => frameOf(own(w)) }; // nobody at all, only a place that moves
  if (WHEELS.has(kind)) {
    const { staged, ...ways } = await only(import.meta.glob('../../world/assets/cars/staged.js')); let path = own && (w => { const q = own(w); return { ...q, steer: atan(q.bend * BASE) }; }); if (typeof o.path === 'string') { const lane = await ways[o.path](sf), t0 = F.world(o.t ?? 0), from = o.from ?? 0; path = w => lane(from + w - t0); } // a way that is known by its name: `from` seconds along it at second `t` of the film
    const v = await staged(sf, { ...o, path }); return { it: v, frame: w => framed(v.frame(w).matrix.elements), set: (w, dt) => v.set(w, dt), leave: () => v.remove() };
  }
  if (BIRDS.has(kind)) { const { open, pilot } = await only(import.meta.glob('../../world/birds/index.js')), B = await open(sf); if (o.n) { const f = B.flock({ ...o, path: own }); return { it: f, frame: w => frameOf(own(w)), set: w => f.set(w), leave: () => f.remove() }; } const a = B.actor(o), fly = pilot(o.path.map(p => ({ ...p, t: F.world(p.t), at: p.at && [p.at[0], typeof p.at[1] === 'string' ? ground(p.at[0], p.at[2]) + parseFloat(p.at[1].replace('~', '')) : p.at[1], p.at[2]] })), o); return { it: a, frame: (w, part = 'back') => { a.set(fly(w)); return frameOf(a.place(part)); }, set: w => a.set(fly(w)), leave: () => a.remove() }; }
  if (kind === 'person') { const C = sf.dress.people, [x, y, z] = o.at, p = C.addStanding({ ...o, variant: o.who, clip: o.does ?? 'idle', x, y: typeof y === 'string' ? ground(x, z) + parseFloat(y.replace('~', '')) : y, z, heading: (o.faces ?? 0) * -Math.PI / 180, ground: null }), a = (o.faces ?? 0) * Math.PI / 180; return { it: p, frame: () => frameOf({ at: [p.x, p.y, p.z], ahead: [Math.sin(a), 0, -Math.cos(a)] }), leave: () => C.remove(p) }; }
  throw new Error(`the cast of the film: nobody knows what "${name}" is (${kind})`);
}

export class Cast {
  constructor(film) { this.film = film; this.by = new Map(); }
  static async of(sf, F, ground) { const C = new Cast(F.film); try { for (const [name, o] of Object.entries(F.film.cast ?? {})) if (!o.off) C.by.set(name, await make(sf, F, name, o, ground)); } catch (e) { C.leave(); throw e; } return C; }
  // For the points of the camera that are tied to somebody.
  frames(w) { return on => { const [name, part] = on.split('.'), who = this.by.get(name); return who ? who.frame(w, part) : null; }; }
  set(w, dt) { for (const who of this.by.values()) who.set?.(w, dt); }
  leave() { for (const who of this.by.values()) who.leave?.(); this.by.clear(); }
}
