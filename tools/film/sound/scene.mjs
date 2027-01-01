// The film as ears need it: where the lens is and how it is turned at any moment, how fast it goes, where the car and the cable car stand, and the moments at which something is heard. Everything is read from the film file; only places that stand still in the city are written down here.
import { CLOCK, filmOf, view } from '../../../src/app/film/plan.js'; import { RATE, clamp, mix, ramp, soft } from './dsp.mjs';
const { max, min, hypot, floor, abs, exp, log, round, sin, cos } = Math, HZ = 240, WIDE = 16, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export { CLOCK, sub, dot };
export const far = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), away = (a, b, k) => a.map((v, i) => mix(v, b[i], k));

// Places of the city that make a sound, in metres as in the models of the city
const turned = (X, Z, R) => (x, y, z) => [X + x * cos(R) + z * sin(R), y, Z - x * sin(R) + z * cos(R)], church = turned(824.27, 8.105, 0.1668); // src/world/assets/landmarks/churches.js
export const PLACES = {
  spires: [church(-11, 54, -5.35), church(11, 54, -5.35)], bell: church(11, 54.5, -5.35), // the towers of Saints Peter and Paul and their bell openings
  tower: [-5144.5, 150, -1358.2], tower2: [-5269.8, 150, -2632.2], midspan: [-5207, 62, -1995], pier: [-5144.5, 10, -1358.2], deck: [[-5065, 67, -550], [-5395, 67, -3905]], // the Golden Gate Bridge (bridges.js), and its roadway from one end to the other
  harbour: [[-1760, 2, -470], [-2230, 2, -560]], // the yacht harbour of the Marina, from one end of its jetties to the other
  rotunda: [-2522, 12, -145.6], square: [1000, 30, 1560], lawn: [-1196, 72, 2830], // the middle under the dome of the Palace of Fine Arts, Union Square, the lawn of Alamo Square before the Painted Ladies
  lane: [1100, 590, 1235, 945], // Grant Avenue in Chinatown, from Broadway to Old St. Mary's: x and z of two corners; shops and kitchens on both sides
  windows: [[-281.41, 47.20, -70.45], [-293.13, 47.29, -62.91]], tree: [-273.75, 49.3, -69.31], crown: 7.6, // the two windows of the flat, and the tree behind the house: the middle of its crown and how far its twigs reach
  teapot: [-281.93, 47.02, -69.92], stove: [-281.65, 47.0, -66.2], clock: [-279.7, 47.6, -66.7], // the kitchen of the flat (src/world/interiors/lombard/kitchen.js): where hot water is poured, the soup on the range, the clock on the long wall
};

// Where car and cable car stand at a second of the city is known by the tool that wrote the film
async function toolOf(film) { try { const q = await import('../flight.mjs'); if (['car', 'cab'].every(k => q.film.cast[k]?.t === film.cast?.[k]?.t) || !film.cast) return q; console.warn('sound: this film was not written by the flight.mjs of today; car and cable car are heard where that has them'); return q; } catch (e) { console.warn('sound: nobody can be asked where car and cable car stand:', e.message); return null; } }

export async function sceneOf(film, given = null) {
  const F = filmOf(film, () => 0), T = F.length, N = round(T * RATE), tool = await toolOf(film), stands = tool?.stands ?? null, cast = film.cast ?? {};
  // ---- the lens, HZ times a second: place, right, up, ahead, focal length, seconds of the city, speed, how fast it turns to the right
  const n = Math.ceil(T * HZ) + 2, stage = w => on => stands?.[on.split('.')[0]]?.(w, F) ?? null; let C = given; if (!C) {
    C = new Float64Array(new SharedArrayBuffer(n * WIDE * 8)); let last = null; for (let i = 0; i < n; i++) { const t = min(T - 1e-6, i / HZ), q = F.at(t), w = F.world(t); let v; try { v = view(F, q, t - q.start, stage(w)); } catch { v = last ?? { at: [0, 0, 0], look: [0, 0, -1], lens: 23 }; } last = v; const d = sub(v.look, v.at), l = hypot(...d) || 1, a = d.map(c => c / l); let r = [-a[2], 0, a[0]]; const k = hypot(...r) || 1; r = r.map(c => c / k); const u = [r[1] * a[2] - r[2] * a[1], r[2] * a[0] - r[0] * a[2], r[0] * a[1] - r[1] * a[0]]; C.set([...v.at, ...r, ...u, ...a, v.lens, w], i * WIDE); }
    for (let i = 0; i < n; i++) { const a = max(0, i - 1), b = min(n - 2, i + 1), h = (b - a) / HZ || 1, A = a * WIDE, B = b * WIDE; C[i * WIDE + 14] = hypot(...[0, 1, 2].map(k => (C[B + k] - C[A + k]) / h)); C[i * WIDE + 15] = Math.asin(clamp(C[A + 9] * C[B + 11] - C[A + 11] * C[B + 9], -1, 1)) / h; }
  }
  const get = k => t => { const u = clamp(t * HZ, 0, n - 2), i = floor(u), f = u - i; return C[i * WIDE + k] * (1 - f) + C[i * WIDE + WIDE + k] * f; }, cubic = (i, f, k) => { const at = j => C[clamp(j, 0, n - 1) * WIDE + k], a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2); return b + f * 0.5 * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a))); };
  // The lens at second t, written into o: place, right, up, ahead
  const lensAt = (t, o = new Float64Array(12)) => { const u = clamp(t * HZ, 0, n - 2), i = floor(u), f = u - i; for (let k = 0; k < 3; k++) o[k] = cubic(i, f, k); for (let k = 3; k < 12; k++) o[k] = C[i * WIDE + k] * (1 - f) + C[i * WIDE + WIDE + k] * f; return o; };
  const at = t => [...lensAt(t).subarray(0, 3)], ahead = t => [...lensAt(t).subarray(9, 12)], lens = get(12), city = get(13), pace = get(14), turn = get(15);
  const back = w => { let a = 0, b = n - 1; const c = i => C[i * WIDE + 13]; if (w <= c(0)) return w - c(0); if (w >= c(b)) return T + w - c(b); while (b - a > 1) { const m = a + b >> 1; if (c(m) <= w) a = m; else b = m; } return (a + (w - c(a)) / (c(b) - c(a) || 1)) / HZ; }; // the second of the film at which w seconds have passed in the city; what happened before it began, or happens after its end, lies outside it
  const seen = (p, t) => { const m = lensAt(t), d = sub(p, m), on = k => d[0] * m[k] + d[1] * m[k + 1] + d[2] * m[k + 2], z = on(9), f = lens(t) / max(z, 0.01); return [on(3) * f / 18, on(6) * f / 10.125, z]; }; // where a point lies in the picture: -1 left … 1 right, -1 below … 1 above, and how many metres in front of the lens
  const frame = name => t => stands?.[name]?.(city(t), F) ?? null; // of a vehicle: metres in its own frame → the city
  const own = (f, p) => { const o = f([0, 0, 0]), d = sub(p, o); return [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(a => dot(sub(f(a), o), d)); }; // the other way round
  const who = does => cast.flat?.homes?.flatMap(h => h.people ?? []).find(p => p.does === does) ?? null; // whoever does that in the flat

  // The stretch of time round second t during which the lens stays within r metres of p: a place, or where something is at a second. A sound begins and ends with it, however slowly the lens comes and goes
  const around = (p, r, t, most = 30) => { const d = u => far(typeof p === 'function' ? p(u) : p, lensAt(u)); let a = t, b = t; while (a > max(0, t - most) && d(a) < r) a -= 1 / 60; while (b < min(T, t + most) && d(b) < r) b += 1 / 60; return [max(0, a), min(T, b)]; };
  // ---- moments. All are looked for in the film; what is not in it stays null, and its sounds stay away
  const find = (f, a = 0, b = T, h = 1 / 60) => { let best = Infinity, when = null; for (let t = max(0, a); t <= min(T, b); t += h) { const v = f(t); if (v < best) { best = v; when = t; } } return { t: when, d: best }; }, pass = (p, a = 0, b = T) => find(t => far(p, lensAt(t)), a, b), M = {};
  // the places on the way and the seconds at which the film comes by: only their names and where they lie are asked of the flight, the seconds are found in the film
  const stops = (tool?.track?.stops ?? []).map(([t, name]) => { const q = find(u => far(tool.track.at(t), lensAt(u)), 0, T, 0.1); return [q.t, name, q.d]; }).filter(q => q[2] < 60).map(([t, name]) => [Math.round(t * 10) / 10, name]).sort((a, b) => a[0] - b[0]);
  // through a vehicle: while the lens is between its sides
  const through = (name, half) => { const o = cast[name], f = frame(name), a = o?.t - 12, b = o?.t + 15; if (!o || !f(a)) return null; const side = t => { const g = f(t); return g ? own(g, at(t)) : [99, 0, 0]; }, near = find(t => { const [x, y, z] = side(t); return abs(x) + (abs(z) > 5 || abs(y) > 4 ? 99 : 0); }, a, b, 1 / HZ); if (near.d > half) return null; const edge = s => { let t = near.t; while (t > a && t < b && abs(side(t)[0]) < half) t += s / HZ; return t; }; return { from: edge(-1), to: edge(1), mid: near.t, side, frame: f }; };
  M.car = through('car', 0.92); M.cab = through('cab', 1.15);
  { const open = (cast.flat?.open ?? []).map(q => q.t).sort((a, b) => a - b); M.flat = null; if (open.length > 1) { const L = PLACES.windows.map(p => pass(p, open[0] - 1, open.at(-1) + 5)).sort((a, b) => a.t - b.t); if (L[0].d < 1.5 && L.at(-1).d < 1.5) M.flat = { from: L[0].t, to: L.at(-1).t, ins: at(L[0].t), out: at(L.at(-1).t) }; } } // when the lens goes through the front window, and when through the one in the kitchen
  { const q = M.flat ? pass(PLACES.tree, M.flat.to, M.flat.to + 8) : { d: 1e3 }; M.tree = q.d < PLACES.crown + 2 ? q.t : null; } // out of the kitchen close along the tree
  M.ring = M.cab ? around(t => M.cab.frame(t)([0, 1.5, 0]), 75, M.cab.from)[0] : null; // the cable car rings once, while it is still far ahead of us
  { const q = pass(PLACES.bell); M.church = q.d < 260 ? q.t : null; } { const q = pass(PLACES.midspan); M.bridge = q.d < 900 ? q.t : null; }
  { const [x0, z0, x1, z1] = PLACES.lane; let a = null, b = null; for (let t = 0; t < T; t += 1 / 30) { const [x, , z] = lensAt(t); if (x > x0 && x < x1 && z > z0 && z < z1 && pace(t) < 60) { a ??= t; b = t; } } M.lane = a !== null && b - a > 2 ? [a, b] : null; } // low between the houses of Chinatown
  { const round = t => { const [x, y, z] = lensAt(t); return y < 34 ? hypot(x - PLACES.rotunda[0], z - PLACES.rotunda[2]) : 1e3; }, q = find(round); M.dome = q.d < 10 ? { from: find(t => abs(round(t) - 20), q.t - 6, q.t).t, to: find(t => abs(round(t) - 20), q.t, q.t + 6).t, mid: q.t, round } : null; } // in under one arch of the rotunda and out under the opposite one
  for (const [k, p, r] of [['square', PLACES.square, 130], ['lawn', PLACES.lawn, 60]]) { const q = pass(p); M[k] = q.d < r ? q.t : null; }
  // ---- how far the lens is inside something: 0 outside, 1 in the middle of it
  const inCar = t => !M.car || t < M.car.from - 1 || t > M.car.to + 1 ? 0 : ramp(abs(M.car.side(t)[0]), 1.9, 0.3), inCab = t => !M.cab || t < M.cab.from - 1.5 || t > M.cab.to + 1.5 ? 0 : ramp(abs(M.cab.side(t)[0]), 1.9, 0.7), inDome = t => !M.dome || t < M.dome.from - 3 || t > M.dome.to + 3 ? 0 : ramp(M.dome.round(t), 25, 11), inFlat = t => !M.flat || t <= M.flat.from || t >= M.flat.to ? 0 : soft(min(far(at(t), M.flat.ins), far(at(t), M.flat.out)) / 2.2);
  // what comes from outside is quieter and duller in there: [strength, cut-off in hertz]
  const veil = t => { const c = inCar(t), f = inFlat(t), k = inCab(t), d = inDome(t); return [exp(-0.6 * c - 1.2 * f - 0.12 * k - 0.5 * d), exp(mix(log(20000), log(1500), max(c * 0.75, f, d * 0.62)) - 0.45 * k)]; }; // the windows of the car stand open
  return { film, F, T, N, HZ, table: C, cast, stands, stops, at, ahead, lensAt, city, back, lens, pace, turn, seen, frame, own, who, find, pass, around, M, inCar, inCab, inFlat, inDome, veil, PLACES };
}
