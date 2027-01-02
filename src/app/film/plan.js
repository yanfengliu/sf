// A film as a plan: shots, camera points, lens, the speed of time and events. Pure functions, the same in Node and in the page. How to write one: docs/work/film.md.
//   { name, size: [1920, 1080], fps: 60, samples: 16, shutter: 180, shots: [{ name, length, day, hour, camera: [point, ...], events: [event, ...], follow, cue, flow }] }
// A camera point is a moment `t` (seconds into the shot) with whatever changes there; what it leaves out comes from its neighbours. at: where the camera is, look: the point in the middle of the picture, both [x, y, z], y as "~1.7" for metres above the ground.
// A film with a `camera` of its own is one take: its points count from the beginning of the film, one curve runs through all of them, and the shots are only chapters: which hour it is in the city meanwhile, who is on the stage and what happens.
// on: "cab" (or { at: "cab", look: "gripman" }) ties a point to somebody or something of the cast. It is then metres in their own frame (x to their right, y up, z behind them) and travels with them.
const { max, exp, log, hypot, atan, atan2, tan, PI, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// name: [value when nobody says anything, in steps of factors instead of sums, smallest, largest]
// Does shot i, recorded from its picture number a on, carry on with what stands on the canvas? Only in a film of one take, straight after the whole of the shot before it. ended: number of the shot that has just been recorded to its end, null: none. The first shot of a recording never does: size, light and shadows have to be set up for it.
export const goesOn = (take, ended, i, a) => !!take && ended !== null && ended === i - 1 && a === 0;
// The pictures a recording takes, shot by shot: from number a up to before b of those between first and end, and at(k): the second of the shot at which picture k is taken. The pictures of one take lie on one grid from its first second to its last, so the camera goes on evenly from chapter to chapter, wherever between two pictures a chapter begins; in other films every shot begins with a picture of its own.
export function pictures(F, { fps = F.fps, from = 0, to = Infinity, shots = null } = {}) {
  const near = 1e-6, up = v => Math.ceil(v * fps - near); return F.shots.map((q, i) => {
    const zero = F.take ? 0 : q.start, first = F.take ? up(q.start) : 0, end = F.take ? i + 1 < F.shots.length ? up(q.start + q.length) : Math.round(F.length * fps) : Math.round(q.length * fps), a = max(first, up(from - zero)), b = Math.min(end, up(to - zero));
    const off = zero - q.start; return { i, first, end, a, b: max(a, b), at: k => max(0, k / fps + off) };
  }).filter(({ i }) => !shots || shots.includes(i));
}
export const DIALS = {
  lens: [35, true, 8, 2400], // focal length in millimetres, as on a full-frame camera: 24 wide, 50 like the eye, 200 far away
  fill: [null, true, 0.01, 1e5], // metres across the picture at the point it looks at. The lens follows from it, so what stands there keeps its size however far the camera is. Between a point with `fill` and one with `lens` the one turns into the other
  f: [0, false, 0, 64], // aperture: 1.4 blurs what is not in focus, 16 hardly does. 0: everything is sharp
  focus: ['look', true, 0.01, 1e5], // metres, or "look": on the point the camera looks at
  roll: [0, false, -180, 180], // degrees, positive leans the camera to the right
  lean: [0, false, -2, 2], // how much the camera leans into the bends of its way by itself, like a bird: 1 is about 20 degrees where the way turns by 60 degrees in a second
  ev: [0, false, -8, 8], // brighter or darker, in stops
  meter: [0, false, 0, 1], // how the picture finds its brightness. 0: as a camera does by itself, from what is in the picture. 1: as a photographer does who holds a grey card into the sun: whatever fills the picture, a wall in the sun keeps its colour, and shade is shade. Streets and buildings in the sun want 1, rooms 0
  hold: [0, false, 0, 1], // brings down what is much brighter than the middle of the picture, like the street behind the window of a room: 0.6 by day, 0.45 for lit windows at dusk
  lift: [0, false, 0, 1], // brings up what is much darker: 0.25 in a room, 0.15 at dusk
  crisp: [0, false, 0, 1], // how much of the finest maps of the sun's shade a wide picture gets for what passes within a few metres of the lens: washing, leaves, a hand. Two more maps are drawn with every picture meanwhile
  shade: [1, false, 0.5, 4], // how far the widest map of the sun's shade reaches, in times of its usual 520 metres to every side. Beyond it only what is a solid body throws shade: a bridge over water needs more
  mist: [0, false, 0, 1], // 1: the fog in the Golden Gate is worked out anew for a recording, at full size, with its own stream round cliffs and towers and light that goes deep into it (engine/fog/film.js); it takes about 300 MB on the card and some seconds for every picture. Stands for a whole shot
  air: [0, false, -1e4, 1e4], // seconds of wind on top of the clock: how far the high clouds and the fog have moved on, for when hours pass in seconds
  speed: [1, true, 1e-3, 600], // of time: 0.05 is slow motion, 60 lets a minute pass in a second
  hour: [null, false, -24, 48], // where the sun stands. Left out, it goes along with the city's own time
  sun: [null, false, 1, 366], // the day of the year whose sun stands in the sky, where it is not the film's own day: on day 112 it goes down behind the southern tower of the Golden Gate Bridge. People, timetables and the moon keep their day
  rays: [null, false, 0, 1], // 1: light that bounces, the true shade of the sun and mirror images of what really stands around, worked out by rays (engine/rays/film.js, docs/work/rays.md). Only finished pictures have it, and a shot takes some ten seconds longer to get ready. Left out, what the whole film says (rays beside samples), 0 without a word
  shutter: [null, false, 0, 360], // degrees: 180 is what films use, 0 freezes every movement
};
export const SENSOR = 36; // millimetres across
export const fovOf = (lens, aspect) => 2 * atan(SENSOR / 2 / aspect / lens) * 180 / PI, lensOf = (fov, aspect) => SENSOR / 2 / aspect / tan(fov * PI / 360);

// ---- curves through points in time
// Slopes at the points. Numbers never overshoot (Fritsch and Carlson), places may swing a little so that a path stays round. flow: whether the ends keep moving instead of coming to rest.
function slopes(T, V, flow, tame) {
  const n = T.length, m = new Array(n).fill(0); if (n < 2) return m; const d = V.slice(1).map((v, i) => (v - V[i]) / (T[i + 1] - T[i]));
  for (let i = 1; i < n - 1; i++) { const a = T[i] - T[i - 1], b = T[i + 1] - T[i]; m[i] = tame ? (d[i - 1] * d[i] <= 0 ? 0 : 3 * (a + b) / ((2 * b + a) / d[i - 1] + (b + 2 * a) / d[i])) : (d[i - 1] * b + d[i] * a) / (a + b); }
  if (flow) { m[0] = n > 2 ? (3 * d[0] - m[1]) / 2 : d[0]; m[n - 1] = n > 2 ? (3 * d[n - 2] - m[n - 2]) / 2 : d[n - 2]; if (tame) for (const [i, k] of [[0, 0], [n - 1, n - 2]]) m[i] = m[i] * d[k] <= 0 ? 0 : clamp(m[i], -3 * abs(d[k]), 3 * abs(d[k])); } return m;
}
export function curve(T, V, flow, tame) {
  const m = slopes(T, V, flow, tame), n = T.length; if (n === 1) return () => V[0];
  return t => { if (t <= T[0]) return flow && !tame ? V[0] + m[0] * (t - T[0]) : V[0]; if (t >= T[n - 1]) return flow && !tame ? V[n - 1] + m[n - 1] * (t - T[n - 1]) : V[n - 1]; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = (t - T[i]) / h, q = 1 - s; return V[i] * (1 + 2 * s) * q * q + h * m[i] * s * q * q + V[i + 1] * s * s * (3 - 2 * s) - h * m[i + 1] * s * s * q; };
}
// Directions, as points on a ball around the camera. toward: from a to b on the shortest way, as long as the angle between them. swing: from a along such an arrow. A turn worked out on the ball keeps its rate over many points; one worked out for x, y and z apart would hesitate wherever it crosses a point of the compass.
const toward = (a, b) => { const c = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], g = b.map((v, i) => v - a[i] * c), l = hypot(...g), k = l < 1e-9 ? 0 : Math.atan2(l, c) / l; return g.map(v => v * k); };
const swing = (a, m, k = 1) => { const l = hypot(...m), x = l * k; return l < 1e-9 ? a : a.map((v, i) => v * Math.cos(x) + m[i] / l * Math.sin(x)); };
// How the view turns at a point it comes to with p and leaves with q (radians a second): at an even rate where the turn goes on, less where it bends, and it comes to rest where it goes back. l, r: seconds before and after the point
const onward = (p, q, l, r) => { const a = hypot(...p), b = hypot(...q); if (a < 1e-9 || b < 1e-9) return [0, 0, 0]; const u = p.map((v, i) => (v / a * b * r + q[i] / b * a * l) / (a * l + b * r)), n = hypot(...u), even = max(0, p.reduce((o, v, i) => o + v * q[i], 0) / a / b); return n < 1e-9 ? [0, 0, 0] : u.map(v => v / n * even * 3 * (l + r) / ((2 * r + l) / a + (r + 2 * l) / b)); };
// From direction a to b, leaving with m0 and coming in with m1 (radians), at share s of the way
const glance = (a, b, m0, m1, s) => { const B = [a, swing(a, m0, 1 / 3), swing(b, m1, -1 / 3), b]; for (let r = 3; r > 0; r--) for (let j = 0; j < r; j++) B[j] = swing(B[j], toward(B[j], B[j + 1]), s); return B[0]; };
// The same round curve through points that may travel while the camera is on its way: frames(name) gives, for this very moment, what turns a place in the frame of a thing into a place in the city. A curve is a sum of its points, so it passes from one frame into the next without a seam. Between two points that say the same it stands still, also within a thing that drives and turns.
// tame: for what the camera looks at. The path is then asked with the place of the camera (eye), and turns from one point to the next as they are seen from there at this moment: direction and distance each go smoothly, so a point at arm's length can be followed by a bridge five kilometres away without a jerk, what is looked at twice stays exactly in the middle however the camera moves, and the aim never swings beyond a point.
function moving(T, P, flow, tame = false) {
  const n = T.length, rest = P.map((p, i) => { const q = P[i + 1]; return !!q && (p.on ?? null) === (q.on ?? null) && p.v.every((c, a) => c === q.v[a]); }), still = k => rest[k] || rest[k - 1]; if (!tame && !P.some(p => p.on) && !rest.includes(true)) { const C = [0, 1, 2].map(a => curve(T, P.map(p => p.v[a]), flow, tame)); return t => C.map(c => c(t)); }
  const spot = (i, frames) => { const { v, on } = P[i]; if (!on) return v; const f = frames?.(on); if (!f) throw new Error(`a camera point is tied to "${on}", and nobody of that name is there`); return f(v); };
  const path = (t, frames, eye = null) => { if (n === 1) return [...spot(0, frames)]; let i = 0; while (i < n - 2 && t > T[i + 1]) i++; const near = [max(0, i - 1), i, i + 1, Math.min(n - 1, i + 2)], seen = v => { const d = v.map((c, a) => c - eye[a]), l = max(1e-6, hypot(...d)); return [...d.map(c => c / l), log(l)]; }, V = new Map(near.map(k => [k, eye ? seen(spot(k, frames)) : spot(k, frames)])), slope = a => { const d = k => (V.get(k + 1)[a] - V.get(k)[a]) / (T[k + 1] - T[k]), mid = k => { const l = T[k] - T[k - 1], r = T[k + 1] - T[k], p = d(k - 1), q = d(k); return tame ? p * q <= 0 ? 0 : 3 * (l + r) / ((2 * r + l) / p + (r + 2 * l) / q) : (p * r + q * l) / (l + r); }, end = (k, j) => { const e = n > 2 ? (3 * d(k) - mid(j)) / 2 : d(k); return !tame ? e : e * d(k) <= 0 ? 0 : clamp(e, -3 * abs(d(k)), 3 * abs(d(k))); }; return [still(i) ? 0 : i > 0 ? mid(i) : flow ? end(0, 1) : 0, still(i + 1) ? 0 : i + 1 < n - 1 ? mid(i + 1) : flow ? end(n - 2, n - 2) : 0]; };
    const h = T[i + 1] - T[i], s = (t - T[i]) / h; if (eye) { // direction on the ball, distance as a number of its own
      const u = k => V.get(k).slice(0, 3), dir = k => { if (still(k)) return [0, 0, 0]; const l = k > 0 ? T[k] - T[k - 1] : 0, r = k < n - 1 ? T[k + 1] - T[k] : 0, p = l && toward(u(k), u(k - 1)).map(v => -v / l), q = r && toward(u(k), u(k + 1)).map(v => v / r); return p && q ? onward(p, q, l, r) : flow ? p || q : [0, 0, 0]; };
      const g = clamp(s, 0, 1), d = glance(u(i), u(i + 1), dir(i).map(v => v * h), dir(i + 1).map(v => v * h), g), [m0, m1] = slope(3), y = 1 - g, l = exp(V.get(i)[3] * (1 + 2 * g) * y * y + h * m0 * g * y * y + V.get(i + 1)[3] * g * g * (3 - 2 * g) - h * m1 * g * g * y), k = l / max(1e-6, hypot(...d)); return eye.map((c, a) => c + d[a] * k);
    }
    return [0, 1, 2].map(a => { const p = V.get(i)[a], q = V.get(i + 1)[a], [m0, m1] = slope(a); if (s <= 0) return p + (flow && !tame ? m0 * (t - T[i]) : 0); if (s >= 1) return q + (flow && !tame ? m1 * (t - T[i + 1]) : 0); const r = 1 - s; return p * (1 + 2 * s) * r * r + h * m0 * s * r * r + q * s * s * (3 - 2 * s) - h * m1 * s * s * r; }); };
  path.tied = t => { let i = 0; while (i < n - 2 && t > T[i + 1]) i++; return P.slice(max(0, i - 1), i + 3).some(p => p.on); }; return path; // whether somebody of the cast has a say in where the camera is at that moment
}
// The way of the camera in a film of one take. Its shape and its pace are worked out apart: a round line through the points, measured in metres, and along it a distance that grows with time and never runs beyond a point. So the camera can come down from 500 m/s to walking pace within a second and stop at a hand's breadth from a wall, where one curve for both would shoot through it.
export function rail(T, P, flow) {
  const n = T.length, spot = (i, frames) => { const { v, on } = P[i]; if (!on) return v; const f = frames?.(on); if (!f) throw new Error(`a camera point is tied to "${on}", and nobody of that name is there`); return f(v); };
  const path = (t, frames) => {
    if (n === 1) return [...spot(0, frames)]; let i = 0; while (i < n - 2 && t > T[i + 1]) i++; const V = [i - 1, i, i + 1, i + 2].map(k => k < 0 || k >= n ? null : spot(k, frames)), leg = k => { if (!V[k] || !V[k + 1]) return null; const d = V[k + 1].map((c, a) => c - V[k][a]), l = hypot(...d), h = T[i + k] - T[i + k - 1]; return { l, h, v: l / h, u: l > 1e-9 ? d.map(c => c / l) : null }; }, [A, B, C] = [leg(0), leg(1), leg(2)]; if (!B.u) return [...V[1]];
    // Direction and speed at a point between two legs; at either end of the film the way goes on as it bends there.
    const turn = (p, q) => p.u && q.u ? p.u.map((c, a) => (c * q.l + q.u[a] * p.l) / (p.l + q.l)) : (p.u ?? q.u), pace = (p, q) => p.v < 1e-9 || q.v < 1e-9 ? 0 : 3 * (p.h + q.h) / ((2 * q.h + p.h) / p.v + (q.h + 2 * p.h) / q.v), out = u => B.u.map((c, a) => (3 * c - u[a]) / 2), free = v => flow ? clamp((3 * B.v - v) / 2, 0, 3 * B.v) : 0;
    let u1 = C ? turn(B, C) : null, v1 = C ? pace(B, C) : null, u0 = A ? turn(A, B) : null, v0 = A ? pace(A, B) : null; u0 ??= u1 ? out(u1) : B.u; v0 ??= free(v1 ?? B.v); u1 ??= A ? out(u0) : B.u; v1 ??= free(v0);
    if (t <= T[0]) return V[1].map((c, a) => c + u0[a] * v0 * (t - T[0])); if (t >= T[n - 1]) return V[2].map((c, a) => c + u1[a] * v1 * (t - T[n - 1]));
    const x = (t - T[i]) / B.h, y = 1 - x, s = (B.h * v0 * x * y * y + B.l * x * x * (3 - 2 * x) - B.h * v1 * x * x * y) / B.l, r = 1 - s; return V[1].map((c, a) => c * (1 + 2 * s) * r * r + B.l * u0[a] * s * r * r + V[2][a] * s * s * (3 - 2 * s) - B.l * u1[a] * s * s * r);
  };
  path.tied = t => { let i = 0; while (i < n - 2 && t > T[i + 1]) i++; return P.slice(max(0, i - 1), i + 3).some(p => p.on); }; return path; // whether somebody of the cast has a say in where the camera is at that moment
}
const points = (K, k) => K.filter(p => p[k] !== undefined && p[k] !== null), tied = (p, k) => typeof p.on === 'object' ? p.on?.[k] ?? null : p.on ?? null;
// ground(x, z): height of the ground, asked for where a height is written as "~h".
const height = (v, x, z, ground) => typeof v === 'string' ? ground(x, z) + parseFloat(v.replace('~', '')) : v;

// Camera points as curves: at, look and the dials, each a function of seconds. own: everything is in the frame of whoever is followed, whole: what holds where no point says anything, name: for complaints
function lead(camera, ground, flow, own, whole, name, tame = false) {
  const K = (camera ?? []).map((p, i) => ({ ...p, t: p.t ?? i })).sort((a, b) => a.t - b.t); if (!K.some(p => p.at)) throw new Error(`${name} has no camera point with a place (at)`);
  const place = k => { const P = points(K, k); if (!P.length) return null; const T = P.map(p => p.t), Q = P.map(p => { const [x, y, z] = p[k], on = tied(p, k); return { on, v: [x, own || on ? +String(y).replace('~', '') : height(y, x, z, ground), z] }; }); return tame && k === 'at' ? rail(T, Q, flow) : moving(T, Q, flow, tame); }, at = place('at'), look = place('look'); if (!look) throw new Error(`${name} never says where the camera looks (look)`);
  const dial = {}; for (const [k, [usual, steps, lo, hi]] of Object.entries(DIALS)) { const P = points(K, k), all = whole(k) ?? usual; if (!P.length) { dial[k] = () => all; continue; } if (k === 'focus') { dial[k] = t => { let i = 0; while (i < P.length - 1 && P[i + 1].t <= t + 1e-9) i++; const a = P[i], b = P[i + 1] ?? a, w = a === b ? 0 : clamp((t - a.t) / (b.t - a.t), 0, 1); return [a[k], b[k], w * w * (3 - 2 * w)]; }; continue; } /* from 'look', what the camera looks at, to a number of metres and back: view() knows how far that is at the moment */ if (k === 'f') { const c = curve(P.map(p => p.t), P.map(p => p.f > 0 ? 1 / clamp(p.f, 0.7, hi) : 0), false, true); dial[k] = t => { const v = c(t); return v > 1e-4 ? 1 / v : 0; }; continue; } /* the opening itself goes from one to the other: between 0 (sharp everywhere) and 8 lies 16 and not 0.1, which would be a lens as wide as a door */ const c = curve(P.map(p => p.t), P.map(p => steps ? log(clamp(p[k], lo, hi)) : clamp(p[k], lo, hi)), false, true); dial[k] = steps ? t => exp(c(t)) : c; }
  // How far the lens follows from `fill` at a moment: 1 wholly, 0 not at all
  const Z = K.filter(p => p.fill != null || p.lens != null).map(p => [p.t, p.fill != null ? 1 : 0]), soft = u => u * u * (3 - 2 * u); dial.filled = t => { if (!Z.length) return whole('fill') != null ? 1 : 0; let i = 0; while (i < Z.length - 1 && t > Z[i + 1][0]) i++; const a = Z[i], b = Z[i + 1]; return !b || t <= a[0] ? a[1] : a[1] + (b[1] - a[1]) * soft(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)); };
  return { K, at, look, dial };
}
// One shot, ready to be asked. film: for what holds everywhere. take: the one camera of a film without cuts, start: second of the film at which the shot begins
export function shotOf(shot, film = {}, ground = () => 0, take = null, start = 0) {
  const own = !!shot.follow && !take, L = shot.length ?? max(1, ...(shot.camera ?? []).map((p, i) => p.t ?? i)), C = take ?? lead(shot.camera, ground, !!shot.flow, own, k => shot[k] ?? film[k], `shot "${shot.name ?? ''}"`), from = take ? start : 0, later = f => { if (!take) return f; const g = (t, ...more) => f(t + from, ...more); if (f.tied) g.tied = t => f.tied(t + from); return g; };
  const at = later(C.at), look = later(C.look), dial = Object.fromEntries(Object.entries(C.dial).map(([k, f]) => [k, later(f)])); if (take) for (const k of ['mist', 'rays']) if (shot[k] !== undefined) dial[k] = () => shot[k]; // these stand for a whole shot, also where one camera goes through all of them
  // Seconds that have passed in the city t seconds into the shot.
  const N = max(1, Math.ceil(L * 120)), W = new Float64Array(N + 1); for (let i = 0; i < N; i++) W[i + 1] = W[i] + (dial.speed(i * L / N) + 4 * dial.speed((i + 0.5) * L / N) + dial.speed((i + 1) * L / N)) / 6 * L / N;
  const world = t => { const u = t / L * N; if (u <= 0) return t * dial.speed(0); if (u >= N) return W[N] + (t - L) * dial.speed(L); const i = Math.floor(u); return W[i] + (W[i + 1] - W[i]) * (u - i); };
  return { shot, length: L, own, at, look, dial, world, take: !!take, camera: take ? C.K.map(p => ({ ...p, t: p.t - from })) : shot.camera ?? [], events: (shot.events ?? []).map(e => ({ t: 0, ...e })).sort((a, b) => a.t - b.t), hour: shot.hour ?? film.hour ?? 10.4, day: shot.day ?? film.day ?? 179 };
}
// The whole film: its shots with their beginnings.
export function filmOf(film, ground) {
  const take = film.camera ? lead(film.camera, ground, film.flow !== false, false, k => film[k], 'the film', true) : null, shots = []; let t = 0, since = 0; for (const s of film.shots ?? []) { const q = shotOf(s, film, ground, take, t); q.start = t; q.since = since; t += q.length; since += q.world(q.length); shots.push(q); } if (!shots.length) throw new Error('the film has no shots'); const [w, h] = film.size ?? [1920, 1080];
  return { film, take, shots, length: t, size: [w, h], aspect: w / h, fps: film.fps ?? 60, samples: film.samples ?? 16, shutter: film.shutter ?? 180, rays: film.rays ?? 0, at(t) { let q = this.shots[0]; for (const s of this.shots) if (t >= s.start - 1e-9) q = s; return q; }, world(t) { const q = this.at(t); return q.since + q.world(t - q.start); } }; // world: seconds that have passed in the city since the film began, whatever hour its chapters are
}
export const CLOCK = 1000; // where the city's clock stands when a film of one take begins, so that waves, leaves and flags are the same in every take
// The second of the film at which w seconds have passed in the city: world() the other way round.
export function when(F, w) { let a = 0, b = F.length; if (w <= 0) return w / Math.max(1e-3, F.shots[0].dial.speed(0)); if (w >= F.world(b)) return b + (w - F.world(b)) / Math.max(1e-3, F.at(b).dial.speed(b - F.at(b).start)); for (let i = 0; i < 48; i++) { const m = (a + b) / 2; if (F.world(m) < w) a = m; else b = m; } return (a + b) / 2; }
// A clock of its own for somebody of the cast: it goes with the city in slow motion, but never faster than `most` seconds in a second of the film. So a bird that leads the camera through a morning of ten seconds still beats its wings as a bird does.
export function pacer(F, most, free) {
  const N = Math.max(1, Math.ceil(F.length * 120)), h = F.length / N, W = new Float64Array(N + 1), loose = free ? curve(free.map(p => p[0]), free.map(p => p[1]), false, true) : () => 0, v = t => { const q = F.at(Math.min(t, F.length)), k = loose(t); return Math.min(most, q.dial.speed(t - q.start)) * (1 - k) + k; }; for (let i = 0; i < N; i++) W[i + 1] = W[i] + (v(i * h) + 4 * v((i + 0.5) * h) + v((i + 1) * h)) / 6 * h;
  const own = t => { const u = t / h; if (u <= 0) return t * v(0); if (u >= N) return W[N] + (t - F.length) * v(F.length); const i = Math.floor(u); return W[i] + (W[i + 1] - W[i]) * (u - i); };
  own.back = w => { if (w <= 0) return w / Math.max(1e-3, v(0)); if (w >= W[N]) return F.length + (w - W[N]) / Math.max(1e-3, v(F.length)); let a = 0, b = N; while (b - a > 1) { const m = a + b >> 1; if (W[m] <= w) a = m; else b = m; } return (a + (w - W[a]) / (W[b] - W[a] || 1)) * h; }; return own; // back: the second of the film at which that clock shows w
}
// Where a picture needs a finer shade of the sun, and of corners, than the maps of the city hold (engine/macro.js): when it is less than two metres wide, when a long lens looks at something far away, or where the plan asks for it (crisp). → { x, y, z, r, k }: round what is sharp, r metres far; k: it comes in gradually on the way there. Or null
export function fine(v) {
  const W = 36 / v.lens * v.focus, near = 2.2 - W, far = Math.min((v.focus - 400) / 200, (330 - W) / 60), k = clamp(max(near, far), 0, 1), crisp = v.crisp ?? 0, wide = crisp > k; if (!k && !crisp) return null; const d = v.look.map((c, i) => c - v.at[i]), l = hypot(...d) || 1, ahead = wide ? Math.min(2.5, 0.6 * v.focus) : v.focus, [x, y, z] = v.at.map((c, i) => c + d[i] / l * ahead); if (wide) return { x, y, z, r: Math.min(4, 1.25 * v.focus), k: crisp }; /* in a cabin or a small room the box is as small as they are, and its cells are finer */
  return { x, y, z, r: clamp(0.75 * W, 0.02, near > 0 ? 2 : 250), k };
}
// How far away what is sharp lies. focus: metres, 'look' (what the camera looks at, far metres away), or [one, another, how far from the one to the other]: a pull of the focus takes even steps of distance times distance
const sharp = (focus, far) => { const m = v => max(0.01, typeof v === 'number' ? v : far); return Array.isArray(focus) ? exp(log(m(focus[0])) * (1 - focus[2]) + log(m(focus[1])) * focus[2]) : m(focus); };
// Everything the camera needs to know at second t of a shot. frames: where the cast stands at this moment, see moving()
export function view(F, q, t, frames = null) {
  const D = q.dial, at = q.at(t, frames), look = q.look(t, frames, q.take ? at : null), far = hypot(look[0] - at[0], look[1] - at[1], look[2] - at[2]), focus = D.focus(t), f = D.f(t), part = D.filled(t), [, , short, long] = DIALS.lens, lens = part > 0 ? exp(log(clamp(SENSOR * max(far, 1e-3) / D.fill(t), short, long)) * part + log(D.lens(t)) * (1 - part)) : D.lens(t);
  let roll = D.roll(t); const lean = D.lean(t); if (lean) { const e = 0.2, p = q.at(t - e, frames), r = q.at(t + e, frames), a = [at[0] - p[0], at[2] - p[2]], b = [r[0] - at[0], r[2] - at[2]], m = hypot(...a) * hypot(...b); if (m > 1e-9) roll += lean * 35 * Math.tanh(atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]) / e / 1.6) * clamp(Math.sqrt(m) / e - 1, 0, 1); } // seen from above with south down, a bend to the right has a positive cross product
  return { at, look, lens, fov: fovOf(lens, F.aspect), roll, ev: D.ev(t), meter: D.meter(t), hold: D.hold(t), lift: D.lift(t), crisp: D.crisp(t), shade: D.shade(t), air: D.air(t), speed: D.speed(t), hour: D.hour(t), shutter: D.shutter(t) ?? F.shutter, focus: sharp(focus, far), wide: q.shot.lensWide ?? (f > 0 ? lens / f / 1000 : 0) }; // wide: how wide the lens is open, in metres
}
// The moments and places within the lens that make up one picture: evenly spread over both, and in an order that never pairs early moments with one side of the lens.
export function spread(n) { const g = PI * (3 - Math.sqrt(5)); return Array.from({ length: n }, (_, i) => { const j = (i * 7 + 3) % n, k = gcd(7, n) === 1 ? j : (i * 5 + 2) % n, r = Math.sqrt((k + 0.5) / n); return { t: (i + 0.5) / n, x: r * Math.cos(k * g), y: r * Math.sin(k * g) }; }); }
const gcd = (a, b) => b ? gcd(b, a % b) : a;

// ---- light that was measured beforehand
// light: { of: mark of the plan it was measured for, V: [[second of the film, exposure in stops, contrast, strength of colours, gains for red, green, blue], ...] }. Film.meter() makes it. Without it the camera gets used to every change of light a second late, like an eye.
// grade: { ev, contrast, colour, cool, steady, gold, blaze }, how the whole film is printed on top of that: stops brighter, times as much contrast and strength of colours, how far the camera goes along with the colour of the light (1: as it usually does, 0: not at all, evening sun stays as warm as it is), and how far contrast and colours stay those of full daylight where there is less light (0: a room looks flatter and paler, as an eye sees it, 1: as in the street). Of ev, contrast, colour, cool and steady each may also be rows [[second, value], ...]: it glides from one to the next, so a room can be printed differently from the street.
// mark: changes with whatever the light may depend on, not with the size and number of the pictures, how long the shutter is open or how the film is printed.
// finer: in a finished recording houses, roofs and walls count as so many times as near, so their closer versions stand from so much farther away. One picture costs more then, which a film that is only played could not afford
export const mark = ({ light, grade, name, size, fps, samples, finer, rays, ...film }) => { let h = 2166136261; const s = JSON.stringify(film, (k, v) => k === 'shutter' || k === 'rays' ? undefined : v); for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36); };
const DAY = [2, 1.03]; // contrast and strength of colours of the picture in full daylight (src/engine/renderer.js)
export const graded = (g, t) => { if (!Array.isArray(g)) return g; const i = g.findIndex(r => r[0] > t); if (i <= 0) return g[i && g.length - 1][1]; const [a, u] = g[i - 1], [b, v] = g[i], k = (t - a) / (b - a); return u + (v - u) * k * k * (3 - 2 * k); };
export function irisOf(film) {
  const V = film.light?.V, print = ([e, c, s, ...gains], t) => { const { ev = 0, contrast = 1, colour = 1, cool = 1, steady = 0 } = Object.fromEntries(Object.entries(film.grade).map(([k, g]) => [k, graded(g, t)])); return [e + ev, (c + (DAY[0] - c) * steady) * contrast, (s + (DAY[1] - s) * steady) * colour, ...gains.map(g => g ** cool)]; }; if (!V?.length) return null; return film.grade ? t => print(at(t), t) : at; function at(t) { let a = 0, b = V.length - 1; if (t <= V[a][0]) return V[a].slice(1); if (t >= V[b][0]) return V[b].slice(1); while (b - a > 1) { const m = a + b >> 1; if (V[m][0] <= t) a = m; else b = m; } const k = (t - V[a][0]) / (V[b][0] - V[a][0]); return V[a].slice(1).map((v, i) => v + (V[b][i + 1] - v) * k); }
}
// Evens measurements out over `soft` seconds to both sides, so that the iris opens and closes before the light changes and nothing pumps. cuts: seconds at which a new picture begins; nothing is carried across those.
export function even(rows, soft = 0.3, cuts = []) {
  const R = [...rows].sort((a, b) => a[0] - b[0]), part = t => cuts.reduce((n, c) => n + (t >= c - 1e-9 ? 1 : 0), 0), wide = R.map((r, i) => ((R[i + 1]?.[0] ?? r[0]) - (R[i - 1]?.[0] ?? r[0])) / 2 || 1e-3);
  return R.map(r => { const sum = r.slice(1).fill(0); let all = 0; R.forEach((q, j) => { const d = (q[0] - r[0]) / soft; if (abs(d) > 3 || part(q[0]) !== part(r[0])) return; const w = exp(-d * d / 2) * wide[j]; all += w; q.slice(1).forEach((v, i) => { sum[i] += v * w; }); }); return [r[0], ...sum.map(v => v / all)].map(v => +v.toFixed(4)); });
}

// What is wrong with a plan, in words for whoever wrote it. solid(x, y, z): whether a wall is there. ground as above.
export function faults(film, ground, solid = () => null) {
  const out = [], strange = (p, name) => { for (const k in p) if (!(k in DIALS) && !['t', 'at', 'look', 'on', 'name', 'why', 'through'].includes(k)) out.push(`${name}: nobody knows "${k}"`); }; let F; for (const p of film.camera ?? []) strange(p, 'the camera'); try { F = filmOf(film, ground); } catch (e) { return [e.message]; } if (F.take && F.take.K.at(-1).t > F.length + 1e-6) out.push(`the camera has a point at ${F.take.K.at(-1).t} s, but the film ends after ${F.length} s`); if (F.size.some(v => v % 2)) out.push('width and height of the picture have to be even numbers');
  for (const [i, q] of F.shots.entries()) { const name = q.shot.name ?? `shot ${i + 1}`; if (!(q.length > 0)) out.push(`${name}: no length`); for (const p of q.take ? [] : q.shot.camera) { if (p.t > q.length + 1e-6) out.push(`${name}: a camera point at ${p.t} s, but the shot ends after ${q.length} s`); strange(p, name); }
    if (q.own) continue; let under = null, wall = null; for (let t = 0; t <= q.length; t += 0.1) { if (q.at.tied?.(t)) continue; const [x, y, z] = q.at(t); if (under === null && y < ground(x, z, y + 0.5) + 0.1) under = t; if (wall === null && !q.shot.through) { const w = solid(x, y, z); if (w) wall = [t, w]; } } if (under !== null) out.push(`${name}: the camera goes into the ground after ${under.toFixed(1)} s`); if (wall) out.push(`${name}: the camera is inside ${wall[1]} after ${wall[0].toFixed(1)} s`); }
  if (film.light && film.light.of !== mark(film)) out.push('the light was measured for an earlier version of this film'); return out; // it is measured again before a recording, or with tools/film.mjs --meter
}
export const stamp = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 9.95 ? '0' : ''}${s.toFixed(1)}`; };
