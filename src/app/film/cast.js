// Whoever a film puts into the city on a way of their own: birds, vehicles, people. The same in every take, because where they are follows from the second of the film alone.
//   cast: { cab: { kind: 'powell', path: [{ t, at: [x, y, z] }, ...] }, parrot: { kind: 'parrot', path: [...] }, dolly: { kind: 'ghost', path: [...] } }
// t counts seconds of the film, as in the camera's points. Between two points they go on in the time of the city, so slow motion slows them down as well.
// A camera point that says on: 'cab' or on: 'parrot.eye' is in metres of their own: x to their right, y up, z behind them. So is a point of a way, tied to somebody who stands before them in the cast: a bee that flies through a car.
// The camera itself is there as well: on: 'camera' in a way means metres from the lens, so a bird can lead it round every corner. Its roll does not count.
// Somebody who sits, a bird or a bee: leave: { t, at, ahead, … } until when, land: { t, … } from when. from, to: between which seconds of the film they are in the city at all.
// A house the camera flies through or looks into: { kind: 'home', house: 77, from: 30, to: 36, open: [{ no: 18, t: 30 }], homes: [...] }, see home() below.
import { CLOCK, curve, pacer, rail, view, when } from './plan.js';
import { keptFree, standing } from './free.js'; import { onStairs } from './stairs.js';
import { onRoad, SHOWN, shownOf, sizeOf } from './road.js';
import { hillside } from './ways.js';

const { hypot, atan, max, min } = Math, norm = v => { const l = hypot(...v) || 1; return v.map(c => c / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// What turns a place in somebody's own metres into a place in the city.
export function frameOf({ at, ahead, up = [0, 1, 0] }) { const z = norm(ahead).map(c => -c), x = norm(cross(up, z)), y = cross(z, x); return ([a, b, c]) => [0, 1, 2].map(i => at[i] + x[i] * a + y[i] * b + z[i] * c); }
const framed = m => ([x, y, z]) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

// A round way through points: w, seconds of the city since the film began -> { at, ahead, up, run: metres they have come, speed, bend: how sharply the way turns, 1/m, to the left if positive }
export function way(K, F, ground = () => 0, frames = null) {
  const P = [...K].sort((a, b) => a.t - b.t), T = P.map(p => F.world(p.t)); if (P.some(p => p.on)) { const R = rail(T, P.map(p => ({ on: p.on ?? null, v: [p.at[0], !p.on && typeof p.at[1] === 'string' ? ground(p.at[0], p.at[2]) + parseFloat(p.at[1].replace('~', '')) : +p.at[1], p.at[2]] })), true); return walk(w => R(w, frames?.(w)), T[0], T.at(-1)); } const Y = P.map(({ at: [x, y, z] }) => typeof y === 'string' ? ground(x, z) + parseFloat(y.replace('~', '')) : y), C = [P.map(p => p.at[0]), Y, P.map(p => p.at[2])].map(V => curve(T, V, true, false)), at = w => C.map(c => c(w)); return walk(at, T[0], T.at(-1));
}
function walk(at, a, b) {
  const n = max(1, min(4000, Math.ceil((b - a) * 30))), S = new Float64Array(n + 1), h = (b - a) / n; for (let i = 1, p = at(a); i <= n; i++) { const q = at(a + i * h); S[i] = S[i - 1] + hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); p = q; }
  const pace = (w, e = 0.02) => { const p = at(w - e), q = at(w + e); return q.map((c, i) => (c - p[i]) / 2 / e); }; let face = null;
  return w => { const v = pace(w), speed = hypot(...v), u = (w - a) / (h || 1), i = max(0, min(n - 1, Math.floor(u))), run = u <= 0 ? (w - a) * speed : u >= n ? S[n] + (w - b) * speed : S[i] + (S[i + 1] - S[i]) * (u - i); if (speed > 1e-3) face = v; else for (let d = 0.1; !face && d < 60; d *= 2) for (const s of [1, -1]) { const g = pace(w + s * d); if (!face && hypot(...g) > 1e-3) face = g; } const p = pace(w - 0.05), q = pace(w + 0.05), f = hypot(v[0], v[2]); return { at: at(w), ahead: norm(face ?? [0, 0, -1]), up: [0, 1, 0], run, speed, bend: f > 0.05 ? ((q[0] - p[0]) * v[2] - (q[2] - p[2]) * v[0]) / 0.1 / f ** 3 : 0 }; };
}

// How far a vehicle has come on a way that is known by its name, when it does not keep to the usual speed there. pace: [[t, k], …]: at second t of the film it goes k times as fast as usual, smoothly from one to the next, before the first and after the last as at those. -> w, seconds of the city since the film began -> [seconds of its way since w = t0, k]
export function rolls(F, pace, t0 = 0) {
  if (!pace?.length) return w => [w - t0, 1]; if (pace.some(([, k]) => !(k >= 0))) throw new Error('pace: nobody drives backwards there'); const T = pace.map(p => F.world(p[0])), a = T[0], b = T.at(-1), k = T.length > 1 ? curve(T, pace.map(p => p[1]), false, true) : () => pace[0][1], n = max(1, Math.ceil((b - a) * 30)), h = (b - a) / n, K = Float64Array.from({ length: n + 1 }, (_, i) => k(a + i * h)), S = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) S[i + 1] = S[i] + (K[i] + 4 * k(a + (i + .5) * h) + K[i + 1]) * h / 6;
  const far = w => { if (w <= a) return (w - a) * K[0]; if (w >= b) return S[n] + (w - b) * K[n]; const i = min(n - 1, Math.floor((w - a) / h)), u = (w - a) / h - i, v = 1 - u; return S[i] * (1 + 2 * u) * v * v + S[i + 1] * u * u * (3 - 2 * u) + h * u * v * (K[i] * v - K[i + 1] * u); }, o = far(t0);
  return w => [far(w) - o, w <= a ? K[0] : w >= b ? K[n] : k(w)];
}

export const BEES = { bee: 'honey', bumblebee: 'bumble' }; // what the film calls them, and what world/assets/garden/small/bee does
const BIRDS = new Set(['parrot', 'gull', 'pelican', 'pigeon', 'hawk', 'crow', 'cormorant', 'hummingbird', 'duck', 'heron']), WHEELS = new Set(['ev', 'powell', 'sedan', 'suv', 'van', 'taxi']), BASE = 2.8; // metres between the axles, for the angle of the front wheels
const only = files => { const [load] = Object.values(files); if (!load) throw new Error('that part of the cast is not built yet'); return load(); };
const spot = (at, ground) => typeof at[1] === 'string' ? [at[0], ground(at[0], at[2]) + parseFloat(at[1].replace('~', '')), at[2]] : at;
// What only films ask for, and what goes back to the graphics card once none runs any more: flowers, bees, dew and the two trees of the parrots ('garden', 'perch', 'roost': only what is asked for), and the vehicles seen from inside
const LENT = { life: async () => only(import.meta.glob('../../world/assets/garden/small.js')), cars: async () => only(import.meta.glob('../../world/assets/cars/staged.js')) }, lent = new Set(), borrow = async k => { lent.add(k); return LENT[k](); }, small = async (sf, part) => (await borrow('life')).open(sf, part);
export const tidy = async (part = k => LENT[k]()) => { const list = [...lent]; let n = 0, wrong = null; lent.clear(); for (const k of list) try { const it = await part(k); if (lent.has(k)) continue; /* the next film has asked for it meanwhile */ await (it.close ?? it.forget)(); n++; } catch (e) { wrong ??= e; lent.add(k); } /* the others go back all the same, and this one is tried again after the next film */ if (wrong) throw wrong; return n > 0; };
// [[second, value], …], in straight lines from one to the next; or one value for good
export const steps = (L, other = 0) => !Array.isArray(L) ? () => L ?? other : t => { if (t <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (t < L[i][0]) { const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (t - a) / (b - a); } return L.at(-1)[1]; };
// { word: value } or { word: [[second, value], …] }: what somebody does at which second of the film, smoothly from one to the next, never beyond either. → t => { word: value }
export const poses = (o = {}) => { const L = Object.entries(o).map(([k, v]) => [k, Array.isArray(v) ? curve(v.map(p => p[0]), v.map(p => p[1]), false, true) : () => v]); return t => Object.fromEntries(L.map(([k, f]) => [k, f(t)])); };
// The points of a way as a function of a clock: clock(t) says what that clock shows at second t of the film, back turns what it shows into seconds of the city
const course = (K, clock, back, ground, frames) => { const P = [...K].sort((a, b) => a.t - b.t), Q = rail(P.map(p => clock(p.t)), P.map(p => ({ on: p.on ?? null, v: p.on ? p.at : spot(p.at, ground) })), true), tied = P.some(p => p.on); return u => Q(u, tied ? frames(back(u)) : null); };

// Two casts can be on their way at once, when a film is changed or sent elsewhere before the first has arrived. What there is only once, a branch with its guests, a house with its windows, its people and its coffee, belongs to the cast that was asked for last, whichever is ready first: an older one (no: its number) neither takes it nor clears it away.
let casts = 0; const held = new WeakMap(), hold = (of, what, no) => { const M = held.get(of) ?? new Map(); held.set(of, M); if (M.get(what) > no) return false; M.set(what, no); return true; }, letGo = (of, what, no) => { const M = held.get(of); if (M?.get(what) !== no) return false; M.delete(what); return true; };

// A house of the film. from, to: between which seconds the camera is in it or before its panes; the rooms on its way are made ready before it comes and are waited for (gather in clock.js). way: [[x, y, z], …]: other places whose rooms have to be ready, for a camera that only looks in
// open: [{ no, t, k, lift }]: windows that stand open. no: their number, or at: a place near them; t: the second of the film when the camera passes, the net behind it is up by then. homes: who is at home instead of those who live there (cast() in ../../world/life/athome.js). pour: [from, to], the seconds between which hot water runs into the teapot in the kitchen, in one piece (interiors/close); a single number, as older films give it: a second at which it runs. bricks: the second at which a tower of toy bricks that somebody has knocked over hangs in the air
const NEAR = 95, NET = 2.5, POUR = 2, FALL = 0.31; // metres from which on rooms can be made ready; seconds of the city a net needs to go up, with some to spare; seconds after which water that is poured looks best, and after which most bricks of a tower that falls are in the air
function home(sf, F, o, frames, no) {
  const { house, from = 0, to = F.length } = o, at = t => { const q = F.at(t); return view(F, q, t - q.start, frames(F.world(t))).at; }; let R = null, H = null, asked = null, way = o.way ?? null;
  // When the tower of bricks is hit, by the clock of the city: the same number for the bricks and for whoever has hit it (on.falls)
  const falls = o.bricks === undefined ? null : Math.round((CLOCK + F.world(o.bricks) - FALL) * 1e4) / 1e4, homes = falls === null ? o.homes : o.homes?.map(h => ({ ...h, people: h.people.map(p => p.on?.falls === undefined ? p : { ...p, on: { ...p.on, falls } }) }));
  // The rooms may come later than the film (furnished in clock.js waits only so long): they are taken up as soon as they are there.
  const key = `house ${house}`, enter = () => { if (!hold(sf, key, no)) return; if (!R && sf.inside) { R = sf.inside; for (const q of o.open ?? []) R.openings?.set(house, q.no ?? q.at, q.k ?? 1, { lift: q.lift ?? 1, up: CLOCK + F.world(q.t ?? from) - NET }); if (o.pour !== undefined) R.pour?.(house, Array.isArray(o.pour) ? o.pour.map(t => CLOCK + F.world(t)) : CLOCK + F.world(o.pour) - POUR); if (falls !== null) R.bricks?.(house, falls); } if (!H && sf.athome) { H = sf.athome; if (homes) H.cast(house, homes); } }; enter();
  // There is one way through houses at a time. Whoever asked last has it, and nobody ends that of another house.
  const quit = () => { if (asked && R.path === asked) R.along(null); asked = null; }, acts = !!o.homes?.length; // sees, turns, laughs, dips, cue: what they do besides, by the film's own seconds (act() in ../../world/life/athome.js); they can turn to anybody who stands before them in the cast, to a bird for instance, a tenth of a second late
  return { get it() { return R; }, frame: () => null, set: w => { enter(); const now = when(F, w); if (acts && H?.act) { const seen = frames(F.world(max(0, now - .1))); H.act(house, now, at(max(0, min(F.length, now))), who => seen(who)?.([0, 0, 0]) ?? null); }
    if (!R?.along) return; const t = now; if (t < from - 6 || t > to + 0.5) return quit(); if (asked) return; way ??= Array.from({ length: Math.ceil((to - from) / 0.25) + 1 }, (_, i) => at(min(to, from + i * 0.25)));
    const p = at(max(0, min(F.length, t))); if (way.some(q => hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) < NEAR)) { R.along(way, { most: 60000 }); asked = R.path; }
  }, leave: () => { quit(); if (!letGo(sf, key, no)) return; for (const q of o.open ?? []) R?.openings?.clear(house, q.no ?? q.at); if (homes) H?.cast(house, null); if (o.pour !== undefined) R?.pour?.(house, null); if (falls !== null) R?.bricks?.(house, null); } };
}
// Somebody who is there for the film only, between the seconds from and to. Either at a place, at: [x, 0, z], busy with something (does: a word of DOING in ../../world/assets/folk/reel.js or a pose of poses.js, faces: degrees from north to the east), or on foot along walk: [[x, z], …], started metres along it at the beginning of the film's second t (t: the one they are seen at), at their own pace times `pace`.
// gaze: somebody of the cast, or a place [x, y, z]: eyes and head follow it, a seventh of a second late.
// sees, turns, laughs, dips, cue, leans: what they do besides, by the film's own seconds, in the same words as those at home (gaze() in ../../world/life/athome.js).
// stairs: front steps on their way or under their feet (stairs.js).
// slope: for who sits or lies on a hillside: the share of its steepness (0 to 1) with which they are tipped along with it.
// Where a walker is follows from the second of the film alone, so that a film recorded in pieces fits together (exact: no run-up as for those who live in the city, which would bring them twelve metres too far).
const ACTS = ['sees', 'turns', 'laughs', 'dips', 'cue', 'leans'];
function extra(sf, F, o, ground, frames) {
  const C = sf.dress.people, { from = 0, to = F.length } = o, { kind, at, walk, who, does, faces = 0, t = from, started = 0, pace = 1, gaze, slope, stairs, from: _f, to: _t, ...more } = o, a = faces * Math.PI / 180; if (stairs) ground = onStairs(stairs, ground); let p = null, last = null; const quit = () => { if (p) C.remove(p); p = null; last = null; }, far = w => max(0, started + p.w.st.speed * (w - F.world(t)));
  return { get it() { return p; }, frame: () => { const [x, y, z] = p ? [p.x, p.y, p.z] : walk ? spot([walk[0][0], '~0', walk[0][1]], ground) : spot(at, ground); return frameOf({ at: [x, y, z], ahead: [Math.sin(a), 0, -Math.cos(a)] }); }, leave: quit, set: w => {
    const s = when(F, w); if (s < from - 1.5 || s > to + .5) return quit(); if (!p) { if (walk) p = C.addWalker({ ...more, variant: who, path: walk.map(([x, z]) => [x, ground(x, z), z]), speedScale: pace, pause: 1e6, exact: true, ...(stairs && { ground }) }); else { const [x, y, z] = spot(at, ground), how = { ...more, variant: who, clip: does ?? 'idle', heading: -a }; p = slope ? C.addPassenger({ ...how, matrix: hillside([x, y, z], ground, slope) }) : C.addStanding({ ...how, x, y, z, ground: null }); } }
    if (walk) { p.startAt = far(w); if (last === null || w < last - .01 || w > last + 1) p.w.start(p.startAt); } last = w;
  }, gaze: ACTS.some(k => o[k]) ? w => { if (p) sf.athome?.gaze?.(p, o, when(F, w), frames(w)('camera')([0, 0, 0]), who => frames(F.world(max(0, when(F, w) - .1)))(who)?.([0, 0, 0]) ?? null); } : gaze && (w => { if (!p) return; const at = Array.isArray(gaze) ? gaze : frames(F.world(max(0, when(F, w) - .14)))(gaze)?.([0, 0, 0]); p.look = at ? { v: 1, head: at } : null; }) };
}
// A flock of the cast, as src/world/birds wants to hear of it. pace: how fast its clock runs. There the same word means metres a second, so it stays here
export const flockOf = (F, o, ground, frames) => { const clock = pacer(F, o.pace ?? 0.6, o.free), way = course(o.path, clock, u => F.world(clock.back(u)), ground, frames); return { clock, way, how: { ...o, pace: undefined, path: way, land: o.land?.map(q => ({ ...q, time: clock(q.t) })) } }; };
// A bird keeps its own clock (pace), so everything it does is worked out in that. branch: 'perch': it sits s metres along the branch of the parrots and sways with it. calm: how still it holds its head, 0 to 1, or [[t, calm], …]. pose: { lid: [[t, 0 … 1], …], pupil: …, beak: …, ruffle: …, turn: … }: what it does at which second of the film (src/world/birds knows the words), smoothly from one to the next
async function bird(sf, F, o, ground, frames) {
  const { open, pilot } = await only(import.meta.glob('../../world/birds/index.js')), B = await open(sf), clock = pacer(F, o.pace ?? 0.6, o.free), city = u => F.world(clock.back(u)), calm = steps(o.calm), pose = poses(o.pose), from = o.from ?? -1e9, to = o.to ?? 1e9;
  const seat = async s => { if (!s) return undefined; const time = s.t === undefined ? 1e7 : clock(s.t), { branch, s: along, ...rest } = s; if (!branch) return { ...rest, time, at: spot(s.at, ground) }; const p = (await small(sf, branch))[branch], q = p.seat(along, CLOCK + (s.t === undefined ? 0 : F.world(s.t))); return { along: q.along, perch: q.radius, ...rest, time, at: u => p.seat(along, CLOCK + (u > 9e6 ? 0 : city(u))).at }; };
  const leave = await seat(o.leave ?? o.sit), land = await seat(o.land), here = leave ?? land, stay = typeof here?.at === 'function' ? here.at(0) : here?.at, way = o.path?.length > 1 ? course(o.path, clock, city, ground, frames) : () => stay, fly = pilot(way, { seed: o.seed, kind: o.kind, leave, land });
  if (o.mirror !== undefined) await B.fine?.(); /* the lens comes within a hand of its eye: the shaders for that are built now and not in the middle of the film, and before the bird is there: if they fail, nobody is left behind */ const a = B.actor(o); let now = null;
  const state = w => { const t = when(F, w), q = fly(clock(t)); return t < from || t > to ? { ...q, fade: 0 } : { ...q, calm: calm(t), ...o.as, ...pose(t) }; } /* before and after it is where it would be, but nobody sees it: a camera or somebody else may be tied to it */, put = w => a.set(state(w));
  return { it: a, frame: (w, part = 'back') => { put(w); const f = frameOf(a.place(part)); if (now !== null && now !== w) put(now); return f; }, set: w => put(now = w), leave: () => a.remove(), mirror: when => B.mirror?.({ bird: a, part: `eye-${o.as?.eye ?? 'left'}`, ...when }) };
}
// frame(w, part): their own frame at that second; set(w, dt): puts them there; gaze(w): where they look, once all are in their places; leave(): takes them out of the city
// frames(w): the frames of everybody who stands before them in the cast
async function make(sf, F, name, o, ground, frames, no) {
  const own = Array.isArray(o.path) && !BIRDS.has(o.kind) && !BEES[o.kind] ? way(o.path, F, ground, frames) : null, { kind } = o;
  if (kind === 'ghost') return { frame: w => { const q = own(w); if (o.faces === undefined) return frameOf(q); const a = o.faces * Math.PI / 180; return frameOf({ at: q.at, ahead: [Math.sin(a), 0, -Math.cos(a)] }); } }; // nobody at all, only a place that moves; faces: degrees from north, if it does not look where it goes
  if (WHEELS.has(kind)) {
    const { staged, ...ways } = await borrow('cars'); let path = own && (w => { const q = own(w); return { ...q, steer: atan(q.bend * BASE) }; }); if (typeof o.path === 'string') { const lane = await ways[o.path](sf), ride = rolls(F, o.pace, F.world(o.t ?? 0)), from = o.from ?? 0; path = w => { const [s, k] = ride(w), q = lane(from + s); return k === 1 ? q : { ...q, speed: q.speed * k }; }; } // a way that is known by its name: `from` seconds along it at second `t` of the film; pace: how fast, if not as usual there
    const { blink, rise, mirror: glass } = o.crew || {}, city = L => Object.fromEntries(Object.entries(L).map(([who, t]) => [who, Array.isArray(t) ? t.map(t => F.world(t)) : F.world(t)])), crew = blink || rise || glass ? { ...o.crew, ...(blink && { blink: city(blink) }), ...(rise && { rise: city(rise) }), ...(glass && { mirror: city(glass) }) } : o.crew; // whose lids shut, whose hand rises and who looks into the mirror at which second of the film
    const v = await staged(sf, { ...o, crew, path }), gaze = o.gaze && Object.entries(o.gaze); // gaze: { driver: 'bee' }: eyes and head follow somebody of the cast, a seventh of a second late
    return { it: v, road: path && { ...sizeOf(kind), path }, frame: w => framed(v.frame(w).matrix.elements), set: (w, dt) => v.set(w, dt), mirror: when => v.mirror?.(when) /* what paint and glass show of the street */, gaze: gaze && (w => { const see = frames(F.world(max(0, when(F, w) - 0.14))); for (const [who, what] of gaze) v.look(who, see(what)?.([0, 0, 0]) ?? null); }), leave: () => v.remove() };
  }
  if (BIRDS.has(kind)) { if (!o.n) return bird(sf, F, o, ground, frames); const { open } = await only(import.meta.glob('../../world/birds/index.js')), B = await open(sf), { clock, way, how } = flockOf(F, o, ground, frames), { from = -1e9, to = 1e9 } = o, f = B.flock(how); return { it: f, frame: w => frameOf({ at: way(clock(when(F, w))), ahead: [0, 0, -1] }), set: w => { const t = when(F, w); f.fade = t < from || t > to ? 0 : 1; f.set(clock(t)); }, leave: () => f.remove() }; }
  if (SHOWN.has(kind)) { if (!own) throw new Error(`the cast of the film: "${name}" needs a path`); return { road: { ...sizeOf(kind), path: own }, show: shownOf(o), frame: w => frameOf(own(w)) }; } // a bicycle with its rider, a truck at a door (road.js)
  if (kind === 'door') return { door: [...o.at, CLOCK + F.world(o.t), CLOCK + F.world(o.t) + (o.stays ?? 0)], frame: () => null }; // a front door near at: [x, y, z] through which somebody goes at second t; it opens in the second before and shuts behind them, `stays` seconds later
  if (kind === 'free') return { frame: () => null }; // nobody: a place where the people of the city neither stand nor walk (free.js)
  if (kind === 'ironworkers') return (await only(import.meta.glob('../../world/assets/landmarks/bridge/men.js'))).crew(sf, o, { world: t => F.world(t), when: w => when(F, w) }); // on the near cable of the Golden Gate Bridge: at second t the first of them is `down` metres from the tower's middle
  if (kind === 'home') return home(sf, F, o, frames, no);
  if (kind === 'sea') { let told = null; return { frame: () => null, set() { const S = sf.breakers; if (S?.strike && told !== S) { told = S; S.strike(CLOCK + F.world(o.breaks)); } } }; } // a wave that breaks at the second `breaks` of the film (src/world/surf of the shore it looks at)
  if (kind === 'gap') { const T = sf.dress?.trees?.lib; if (!T) throw new Error('no trees are there to cut a way through'); T.gap(o.way, o.r); return { frame: () => null, leave: () => T.gap(null) }; } // a way through the crowns for the camera: way: [[x, y, z], …], at most twelve places; r: no leaf nearer to it than so many metres, from the first picture to the last
  if (kind === 'flower') { const f = (await small(sf, 'garden')).flower(o); return { it: f, frame: w => frameOf(f.frame(CLOCK + w)), leave: () => f.remove?.() }; } // a flower that nods in the wind; its axes stay those of the city
  if (BEES[kind]) { const S = await small(sf, 'garden'), fly = course(o.path, t => CLOCK + F.world(t), c => c - CLOCK, ground, frames), { sit, ...how } = beeOf(F, o), b = S.bee({ ...how, sit, path: fly }); return { it: b, frame: w => frameOf({ at: sit && CLOCK + w < sit.until && CLOCK + w >= (sit.from ?? -Infinity) ? sit.at : fly(CLOCK + w), ahead: [0, 0, -1] }), set: w => b.set(CLOCK + w), leave: () => b.remove() }; }
  if (kind === 'person') return extra(sf, F, o, ground, frames);
  if (kind === 'picnic' || kind === 'dogs') { const M = await only(import.meta.glob('./outing.js')); return kind === 'dogs' ? M.dogs(sf, o, w => when(F, w), ground) : M.blankets(sf, o, w => when(F, w), ground); } // what lies on a lawn around people who sit there, and dogs
  if (kind === 'cat') { const { open } = await only(import.meta.glob('../../world/assets/cats.js')), q = cat(F, o, w => frames(w)('camera')([0, 0, 0])), c = await (await open(sf)).cat(q), ahead = [Math.sin(q.dir), 0, Math.cos(q.dir)]; return { it: c, frame: (w, part = 'face') => frameOf({ at: c.place(part, CLOCK + w), ahead }), set: w => c.set(CLOCK + w), leave: () => c.remove() }; }
  throw new Error(`the cast of the film: nobody knows what "${name}" is (${kind})`);
}

// A bee, as garden/small wants to hear of it: from, to and the moments at which it comes to its flower (sit.from) and leaves it (sit.t) are seconds of the film in the plan and seconds of the city there. Without sit.from it has sat there from the beginning
export const beeOf = (F, o) => { const city = t => CLOCK + F.world(t); return { ...o, kind: BEES[o.kind], ...(o.from !== undefined && { from: city(o.from) }), ...(o.to !== undefined && { to: city(o.to) }), sit: o.sit && { ...o.sit, until: city(o.sit.t), ...(o.sit.from !== undefined && { from: city(o.sit.from) }) } }; };

// A cat that stays where it lies (world/assets/cats.js): { kind: 'cat', at, dir, pose, coat, hair: 'short' or 'long', from, to, keys: [{ t: second of the film, open: [left, right], ear, tail, gaze, … }] }. Fur grows only where the lens can see it between from and to. lens: second of the city -> where the lens is
export function cat(F, { kind, name, hair = 'short', from = 0, to = F.length, keys = null, dir = 0, off, ...o }, lens) { const seen = []; for (let k = 0, n = max(1, Math.ceil((to - from) / 0.05)); k <= n; k++) seen.push(lens(F.world(min(F.length, from + (to - from) * k / n)))); return { ...o, dir, kind: hair, seen, keys: keys && keys.map(k => ({ ...k, t: CLOCK + F.world(k.t) })) }; }

// Who sits on which branch of the parrots from when to when, in seconds of the city: it gives way under them and swings when somebody lands or leaps off
export const guests = (cast, clock) => { const on = {}; for (const o of Object.values(cast ?? {})) if (!o.off) for (const how of ['sit', 'leave', 'land']) { const s = o[how]; if (s?.branch) (on[s.branch] ??= []).push({ s: s.s, kg: 0.18, come: how === 'land' ? clock(s.t) : -Infinity, leave: how === 'leave' ? clock(s.t) : Infinity }); } return on; };
// Seats them there. -> what sends them away again, unless others have been seated meanwhile: a cast that a newer one has overtaken on its way must not clear the newer one's branch
export const host = (branch, list, no = ++casts) => { if (!hold(branch, 'guests', no)) return () => {}; branch.birds(list); return () => { if (letGo(branch, 'guests', no)) branch.birds([]); }; };
export class Cast {
  constructor(film) { this.film = film; this.by = new Map(); this.rest = []; }
  static async of(sf, F, ground) {
    const C = new Cast(F.film), no = ++casts, lens = w => { const t = max(0, min(when(F, w), F.length)), q = F.at(t), v = view(F, q, t - q.start, C.frames(w)); return frameOf({ at: v.at, ahead: v.look.map((c, i) => c - v.at[i]) }); }; C.by.set('camera', { frame: lens });
    try { for (const [branch, list] of Object.entries(guests(F.film.cast, t => CLOCK + F.world(t)))) { C.rest.push(host((await small(sf, branch))[branch], list, no)); }
      await C.gather(Object.entries(F.film.cast ?? {}).filter(([, o]) => !o.off), (name, o) => make(sf, F, name, o, ground, w => C.frames(w), no), F.film.camera); const road = [...C.by.values()].filter(q => q.road).map(q => q.road), R = sf.dress?.people?.residents; if (road.length && R?.invite) { const end = F.world(F.length); R.invite(onRoad(road, end), [...C.by.values()].filter(q => q.show).map(q => ({ ...q.show, ...onRoad([q.road], end, { step: 0.1, before: 12 })[0] }))); C.rest.push(() => R.invite([])); }
      const doors = [...C.by.values()].filter(q => q.door).map(q => q.door); if (doors.length && R?.doors) { R.doors(doors); C.rest.push(() => R.doors([])); }
      const until = t => CLOCK + F.world(t), free = keptFree(F.film.cast, { lens: t => lens(F.world(t))([0, 0, 0]), ground, length: F.length, until }), here = standing(F.film.cast, { length: F.length, until }); if ((free.length || here.length) && R?.keepFree) { R.keepFree(free, here); C.rest.push(() => R.keepFree([])); } } catch (e) { C.leave(); throw e; } return C;
  }
  // All are made side by side, because each of them mostly waits for its models and helpers: one after the other, a cast of two hundred takes minutes on a busy computer. Only who is tied to somebody named before waits for that one. They stand in the order of the plan. When somebody cannot be made, whoever comes later still is taken in, so that leave() sends everybody away.
  async gather(list, make, camera = null) {
    const made = new Map(), names = o => { const out = new Set(), look = v => { if (typeof v === 'string') out.add(v.split('.')[0]); else if (v && typeof v === 'object') for (const x of Object.values(v)) look(x); }; look(o); return out; }, lens = names(camera);
    for (const [name, o] of list) { const n = names(o), need = [...n, ...n.has('camera') ? lens : []].filter(k => made.has(k)).map(k => made.get(k)); made.set(name, Promise.all(need).then(() => make(name, o)).then(who => { this.by.set(name, who); })); }
    const all = await Promise.allSettled(made.values()), by = this.by; this.by = new Map([...by].filter(([k]) => !made.has(k))); for (const k of made.keys()) if (by.has(k)) this.by.set(k, by.get(k)); const bad = all.find(q => q.status === 'rejected'); if (bad) throw bad.reason;
  }
  // For the points of the camera and of ways that are tied to somebody.
  frames(w) { const seen = new Map(); return on => { if (seen.has(on)) return seen.get(on); const [name, part] = on.split('.'), who = this.by.get(name), f = who ? who.frame(w, part) : null; seen.set(on, f); return f; }; }
  set(w, dt) { for (const who of this.by.values()) who.set?.(w, dt); for (const who of this.by.values()) who.gaze?.(w); }
  leave() { for (const who of this.by.values()) who.leave?.(); this.by.clear(); for (const f of this.rest.splice(0)) f(); }
}
