// The arithmetic of films (src/app/film/plan.js), without a browser: node tools/filmtest.mjs [film ...]
// One unbroken camera has to stay unbroken where one chapter hands over to the next, a point tied to something that drives and turns has to stand still in there, and a lens that follows from `fill` has to keep its target the same size.
// With names of films: their plans are read as well, and what the page can only find out on the spot (heights, walls) is left out.
import fs from 'node:fs'; import path from 'node:path'; import { DIALS, SENSOR, faults, filmOf, view } from '../src/app/film/plan.js';
const ROOT = path.resolve(import.meta.dirname, '..'), { hypot, cos, sin, abs, max, PI } = Math; let bad = 0, asked = 0;
const ok = (what, yes, more = '') => { asked++; if (!yes) { bad++; console.log(`WRONG  ${what} ${more}`); } }, near = (a, b, e = 1e-9) => abs(a - b) <= e, gap = (a, b) => hypot(...a.map((v, i) => v - b[i]));

// ---- a film of three chapters with one camera
const camera = [
  { t: 0, at: [0, 10, 0], look: [100, 0, 0], lens: 24, speed: 1, hour: 6 }, { t: 3, at: [40, 30, -10], look: [120, 0, 5], lens: 50, speed: 8 }, { t: 5.5, at: [90, 12, -30], look: [150, 2, 0], speed: 0.05 },
  { t: 7, at: [110, 3, -20], look: [160, 3, 0], lens: 35 }, { t: 9, at: [150, 2, 4], look: [190, 3, 9], speed: 1 }, { t: 12, at: [220, 60, 40], look: [160, 0, 0], lens: 20, hour: 21 },
], one = { name: 'one', size: [1920, 1080], camera, shots: [{ name: 'a', length: 4, hour: 6 }, { name: 'b', length: 4.25, hour: 12 }, { name: 'c', length: 3.75, hour: 20 }] }, F = filmOf(one);
ok('three chapters, twelve seconds', F.shots.length === 3 && near(F.length, 12)); ok('chapters begin where the last one ended', near(F.shots[1].start, 4) && near(F.shots[2].start, 8.25));
for (const p of camera) { const q = F.at(p.t), v = view(F, q, p.t - q.start); ok(`goes through its point at ${p.t} s`, gap(v.at, p.at) < 1e-9 && gap(v.look, p.look) < 1e-9); if (p.lens) ok(`has its lens at ${p.t} s`, near(v.lens, p.lens, 1e-9)); }
for (const i of [0, 1]) { // both sides of a border: the same place, the same pace, the same lens and light
  const a = F.shots[i], b = F.shots[i + 1], e = 1e-4, end = a.length, pace = (q, t) => { const u = q.at(t - e), v = q.at(t + e); return u.map((c, k) => (v[k] - c) / 2 / e); }; ok(`${a.shot.name} hands over to ${b.shot.name} in the same place`, gap(a.at(end), b.at(0)) < 1e-9 && gap(a.look(end), b.look(0)) < 1e-9);
  ok(`${a.shot.name} hands over to ${b.shot.name} at the same pace`, gap(pace(a, end), pace(b, 0)) < 1e-6); for (const k of ['lens', 'speed', 'hour', 'ev']) ok(`${k} runs on from ${a.shot.name} to ${b.shot.name}`, near(a.dial[k](end), b.dial[k](0)));
}
{ let turn = 0, was = null; for (let t = 0; t < 12; t += 1 / 240) { const q = F.at(t), p = q.at(t - q.start); if (was) { const d = hypot(...p.map((c, k) => c - was.p[k])) * 240, a = was.d === null ? 0 : abs(d - was.d) * 240; turn = max(turn, a); was = { p, d }; } else was = { p, d: null }; } ok('no jerk anywhere along the way', turn < 200, `(${turn.toFixed(0)} m/s²)`); }
for (const q of F.shots) { let last = -1, grows = true; for (let t = 0; t <= q.length; t += 0.01) { const w = q.world(t); grows &&= w > last; last = w; } ok(`time never runs backwards in ${q.shot.name}`, grows); }
{ const [q] = F.shots, e = 1e-3; ok('the city runs as fast as `speed` says', [0.5, 1.7, 3.1].every(t => near((q.world(t + e) - q.world(t - e)) / 2 / e, q.dial.speed(t), 0.02 * q.dial.speed(t)))); }

// ---- points tied to something that drives round a bend
const car = t => { const a = 0.4 * t, X = 20 * sin(a), Z = -20 * cos(a) + 3 * t, c = cos(-a), s = sin(-a); return ([x, y, z]) => [X + x * c + z * s, 5 + 0.3 * sin(t) + y, Z - x * s + z * c]; }, inside = (t, p) => { const o = car(t)([0, 0, 0]), ex = car(t)([1, 0, 0]).map((v, i) => v - o[i]), ez = car(t)([0, 0, 1]).map((v, i) => v - o[i]), d = p.map((v, i) => v - o[i]), dot = u => u[0] * d[0] + u[1] * d[1] + u[2] * d[2]; return [dot(ex), d[1], dot(ez)]; };
const ride = filmOf({ camera: [{ t: 0, at: [-60, 20, 5], look: [0, 1, 0], on: { look: 'cab' } }, { t: 2, at: [-1.4, 1.2, -0.2], look: [0.3, 1.1, -0.2], on: 'cab' }, { t: 3, at: [-0.2, 1.15, -0.2], look: [1.2, 1.1, -0.1], on: 'cab' }, { t: 4, at: [-0.2, 1.15, -0.2], look: [1.2, 1.1, -0.1], on: 'cab' }, { t: 5, at: [-0.2, 1.15, -0.2], look: [1.2, 1.1, -0.1], on: 'cab' }, { t: 7, at: [30, 14, 10], look: [60, 0, 0] }], shots: [{ length: 3.5 }, { length: 3.5 }] }), at = t => { const q = ride.at(t); return q.at(t - q.start, n => n === 'cab' ? car(t) : null); };
for (const t of [2, 3, 4, 5]) ok(`is where the plan says within the car at ${t} s`, gap(inside(t, at(t)), t === 2 ? [-1.4, 1.2, -0.2] : [-0.2, 1.15, -0.2]) < 1e-9); { let drift = 0; for (let t = 4; t <= 4.999; t += 0.01) drift = max(drift, gap(inside(t, at(t)), [-0.2, 1.15, -0.2])); ok('stands still in there between two points that say the same', drift < 1e-9, `(${(drift * 100).toFixed(1)} cm)`); }
{ const e = 1e-4; ok('gets on and off without a jolt', [2, 3, 3.5, 4, 5].every(t => { const d = s => at(t + s * e).map((c, k) => (c - at(t + (s - 1) * e)[k]) / e); return gap(d(0), d(1)) < 0.05; })); } let said = ''; try { ride.shots[0].at(2.5, () => null); } catch (err) { said = err.message; } ok('says who is missing', /cab/.test(said));

// ---- a lens that follows from what it shows
// Down from the sky in equal steps of the scale, four times closer every second: that is how a dive has to be planned, or it shoots past its target.
const zoom = filmOf({ size: [1920, 1080], camera: [...[4096, 1024, 256, 64, 16].map((d, i) => ({ t: i, at: [0, 2 + d * 0.3, d], look: [0, 2, 0], fill: 12 })), { t: 6, at: [0, 2, 6], look: [0, 2, -4], lens: 28 }], shots: [{ length: 6 }] }), [Z] = zoom.shots, cut = DIALS.lens[3];
for (const t of [0.5, 1.5, 2.5, 3.5, 4]) { const v = view(zoom, Z, t), far = gap(v.at, v.look); if (SENSOR * far / 12 < cut) ok(`its target fills twelve metres of picture at ${t} s`, near(SENSOR * far / v.lens, 12, 1e-6)); } ok('then hands over to the lens of the plan', near(view(zoom, Z, 6).lens, 28, 1e-9)); { let step = 0, was = null; for (let t = 0; t <= 6; t += 1 / 120) { const l = Math.log(view(zoom, Z, t).lens); if (was !== null) step = max(step, abs(l - was)); was = l; } ok('the lens never jumps', step < 0.2, step.toFixed(3)); }

// ---- films of before keep working
for (const f of fs.readdirSync(path.join(ROOT, 'films')).filter(f => f.endsWith('.json'))) { const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'films', f), 'utf8')), wrong = faults(plan, () => 0).filter(w => !/ground|inside/.test(w)); ok(`films/${f} can be read`, !wrong.length, wrong.join('; ')); }
console.log(bad ? `${bad} of ${asked} wrong` : `all ${asked} right`); process.exit(bad ? 1 : 0);
