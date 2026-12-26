// A film as a plan: shots, camera points, lens, the speed of time and events. Pure functions, the same in Node and in the page. How to write one: docs/work/film.md.
//   { name, size: [1920, 1080], fps: 60, samples: 16, shutter: 180, shots: [{ name, length, day, hour, camera: [point, ...], events: [event, ...], follow, cue, flow }] }
// A camera point is a moment `t` (seconds into the shot) with whatever changes there; what it leaves out comes from its neighbours. at: where the camera is, look: the point in the middle of the picture, both [x, y, z], y as "~1.7" for metres above the ground.
const { max, exp, log, hypot, atan, tan, PI, abs } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
// name: [value when nobody says anything, in steps of factors instead of sums, smallest, largest]
export const DIALS = {
  lens: [35, true, 8, 1200], // focal length in millimetres, as on a full-frame camera: 24 wide, 50 like the eye, 200 far away
  f: [0, false, 0, 64], // aperture: 1.4 blurs what is not in focus, 16 hardly does. 0: everything is sharp
  focus: ['look', true, 0.05, 1e5], // metres, or "look": on the point the camera looks at
  roll: [0, false, -180, 180], // degrees, positive leans the camera to the right
  ev: [0, false, -8, 8], // brighter or darker, in stops
  speed: [1, true, 1e-3, 600], // of time: 0.05 is slow motion, 60 lets a minute pass in a second
  hour: [null, false, -24, 48], // where the sun stands. Left out, it goes along with the city's own time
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
function curve(T, V, flow, tame) {
  const m = slopes(T, V, flow, tame), n = T.length; if (n === 1) return () => V[0];
  return t => { if (t <= T[0]) return flow && !tame ? V[0] + m[0] * (t - T[0]) : V[0]; if (t >= T[n - 1]) return flow && !tame ? V[n - 1] + m[n - 1] * (t - T[n - 1]) : V[n - 1]; let i = 0; while (t > T[i + 1]) i++; const h = T[i + 1] - T[i], s = (t - T[i]) / h, q = 1 - s; return V[i] * (1 + 2 * s) * q * q + h * m[i] * s * q * q + V[i + 1] * s * s * (3 - 2 * s) - h * m[i + 1] * s * s * q; };
}
const points = (K, k) => K.filter(p => p[k] !== undefined && p[k] !== null);
// ground(x, z): height of the ground, asked for where a height is written as "~h".
const height = (v, x, z, ground) => typeof v === 'string' ? ground(x, z) + parseFloat(v.replace('~', '')) : v;

// One shot, ready to be asked. film: for what holds everywhere.
export function shotOf(shot, film = {}, ground = () => 0) {
  const own = !!shot.follow, K = (shot.camera ?? []).map((p, i) => ({ ...p, t: p.t ?? i })).sort((a, b) => a.t - b.t), L = shot.length ?? max(1, ...K.map(p => p.t)), flow = !!shot.flow; if (!K.some(p => p.at)) throw new Error(`shot "${shot.name ?? ''}" has no camera point with a place (at)`);
  const place = k => { const P = points(K, k); if (!P.length) return null; const T = P.map(p => p.t), V = P.map(p => { const [x, y, z] = p[k]; return [x, own ? +String(y).replace('~', '') : height(y, x, z, ground), z]; }), C = [0, 1, 2].map(a => curve(T, V.map(v => v[a]), flow, false)); return t => C.map(c => c(t)); }, at = place('at'), look = place('look'); if (!look) throw new Error(`shot "${shot.name ?? ''}" never says where the camera looks (look)`);
  const dial = {}; for (const [k, [usual, steps, lo, hi]] of Object.entries(DIALS)) { const P = points(K, k), all = shot[k] ?? film[k] ?? usual; if (!P.length) { dial[k] = () => all; continue; } if (k === 'focus' && P.some(p => typeof p[k] !== 'number')) { dial[k] = t => { let v = P[0][k]; for (const p of P) if (p.t <= t + 1e-9) v = p[k]; return v; }; continue; } const c = curve(P.map(p => p.t), P.map(p => steps ? log(clamp(p[k], lo, hi)) : clamp(p[k], lo, hi)), false, true); dial[k] = steps ? t => exp(c(t)) : c; }
  // Seconds that have passed in the city t seconds into the shot.
  const N = max(1, Math.ceil(L * 120)), W = new Float64Array(N + 1); for (let i = 0; i < N; i++) W[i + 1] = W[i] + (dial.speed(i * L / N) + 4 * dial.speed((i + 0.5) * L / N) + dial.speed((i + 1) * L / N)) / 6 * L / N;
  const world = t => { const u = t / L * N; if (u <= 0) return t * dial.speed(0); if (u >= N) return W[N] + (t - L) * dial.speed(L); const i = Math.floor(u); return W[i] + (W[i + 1] - W[i]) * (u - i); };
  return { shot, length: L, own, at, look, dial, world, events: (shot.events ?? []).map(e => ({ t: 0, ...e })).sort((a, b) => a.t - b.t), hour: shot.hour ?? film.hour ?? 10.4, day: shot.day ?? film.day ?? 179 };
}
// The whole film: its shots with their beginnings.
export function filmOf(film, ground) {
  const shots = []; let t = 0; for (const s of film.shots ?? []) { const q = shotOf(s, film, ground); q.start = t; t += q.length; shots.push(q); } if (!shots.length) throw new Error('the film has no shots'); const [w, h] = film.size ?? [1920, 1080];
  return { film, shots, length: t, size: [w, h], aspect: w / h, fps: film.fps ?? 60, samples: film.samples ?? 16, shutter: film.shutter ?? 180, at(t) { let q = shots[0]; for (const s of shots) if (t >= s.start - 1e-9) q = s; return q; } };
}
// Everything the camera needs to know at second t of a shot.
export function view(F, q, t) {
  const D = q.dial, lens = D.lens(t), at = q.at(t), look = q.look(t), far = hypot(look[0] - at[0], look[1] - at[1], look[2] - at[2]), focus = D.focus(t), f = D.f(t);
  return { at, look, lens, fov: fovOf(lens, F.aspect), roll: D.roll(t), ev: D.ev(t), speed: D.speed(t), hour: D.hour(t), shutter: D.shutter(t) ?? F.shutter, focus: typeof focus === 'number' ? focus : max(0.05, far), wide: q.shot.lensWide ?? (f > 0 ? lens / f / 1000 : 0) }; // wide: how wide the lens is open, in metres
}
// The moments and places within the lens that make up one picture: evenly spread over both, and in an order that never pairs early moments with one side of the lens.
export function spread(n) { const g = PI * (3 - Math.sqrt(5)); return Array.from({ length: n }, (_, i) => { const j = (i * 7 + 3) % n, k = gcd(7, n) === 1 ? j : (i * 5 + 2) % n, r = Math.sqrt((k + 0.5) / n); return { t: (i + 0.5) / n, x: r * Math.cos(k * g), y: r * Math.sin(k * g) }; }); }
const gcd = (a, b) => b ? gcd(b, a % b) : a;

// What is wrong with a plan, in words for whoever wrote it. solid(x, y, z): whether a wall is there. ground as above.
export function faults(film, ground, solid = () => null) {
  const out = []; let F; try { F = filmOf(film, ground); } catch (e) { return [e.message]; } if (F.size.some(v => v % 2)) out.push('width and height of the picture have to be even numbers');
  for (const [i, q] of F.shots.entries()) { const name = q.shot.name ?? `shot ${i + 1}`; if (!(q.length > 0)) out.push(`${name}: no length`); for (const p of q.shot.camera) { if (p.t > q.length + 1e-6) out.push(`${name}: a camera point at ${p.t} s, but the shot ends after ${q.length} s`); for (const k in p) if (!(k in DIALS) && !['t', 'at', 'look', 'name'].includes(k)) out.push(`${name}: nobody knows "${k}"`); }
    if (q.own) continue; let under = null, wall = null; for (let t = 0; t <= q.length; t += 0.1) { const [x, y, z] = q.at(t); if (under === null && y < ground(x, z, y + 0.5) + 0.1) under = t; if (wall === null) { const w = solid(x, y, z); if (w) wall = [t, w]; } } if (under !== null) out.push(`${name}: the camera goes into the ground after ${under.toFixed(1)} s`); if (wall) out.push(`${name}: the camera is inside ${wall[1]} after ${wall[0].toFixed(1)} s`); }
  return out;
}
export const stamp = t => { const m = Math.floor(t / 60), s = t - m * 60; return `${m}:${s < 9.95 ? '0' : ''}${s.toFixed(1)}`; };
