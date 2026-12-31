// Coffee by hand, in numbers: where the water is that runs from the kettle into the filter, how high it stands there, what splashes. All of it is a pure function of the city's clock and a seed, so a film may ask for any second in any order. No three.js: tools/bake/interiors/check-coffee.mjs runs on the same sums that are drawn (water.js).
// The kettle and the hand come from ../../assets/folk/pour.js. All places are in the frame of whoever pours: origin between the feet, +x to their right, -z ahead, floor at y = 0, metres.
//   Water leaves the spout at V0 along its last bit and falls. What left `age` seconds ago left from where the spout was then. It gets faster, so it gets thinner. Over nine centimetres a full stream stays one smooth thread; when it runs dry, or falls further, waves grow on it and cut it into beads, about BEAT of them a second (Rayleigh: nine times the radius from one to the next).
import { KETTLE, PERIOD, POUR, TIMES, pourAt } from '../../assets/folk/pour.js';

const { sin, cos, sqrt, exp, hypot, floor, PI, min, max, cbrt } = Math, G = 9.81, TAU = 2 * PI;
export const V0 = 0.36, R0 = 0.00272, BEAT = 150, WANDER = 0.137, SWAY = 0.3, TIRED = 0.55; // eight millilitres a second. TIRED: how much sooner the thread comes apart when it runs dry
// The set on the counter: axis of filter and jug, the filter's rim and how wide it is there, the point of its cone.
export const SET = { x: POUR.filter[0], z: POUR.filter[2], counter: POUR.counter, rim: POUR.filter[1], wide: 0.0548, point: POUR.filter[1] - 0.0548 / Math.tan(PI / 6), jug: { foot: POUR.counter + 0.0015, coffee: POUR.counter + 0.047, mouth: POUR.counter + 0.1135, wide: 0.0545 }, drip: POUR.filter[1] - 0.0905 };
export const S = (t, a, b) => { const u = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return u * u * (3 - 2 * u); };
const chance = (n, k) => { const v = sin(n * 12.9898 + k * 37.719) * 43758.5453; return v - floor(v); }, part = v => v - floor(v);
export const turn = ([x, y, z, w], [a, b, c]) => { const p = 2 * (y * c - z * b), q = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * p + y * r - z * q, b + w * q + z * p - x * r, c + w * r + x * q - y * p]; };
export const LIP = [0, -0.25, -0.97].map(v => v / hypot(0.25, 0.97)); // which way the last bit of the spout points, in the frame of the kettle

// ---- how high it stands in the filter, over one pour. Water comes in and drains; what it does in the end it does at the beginning, so the pours join without a step.
const STEP = 0.05, N = Math.round(PERIOD / STEP), wet = t => S(t, TIMES.first[0], TIMES.first[0] + 0.5) - S(t, TIMES.first[1] - 0.2, TIMES.first[1] + 0.3) + S(t, TIMES.long[0], TIMES.long[0] + 0.5) - S(t, TIMES.long[1] - 0.2, TIMES.long[1] + 0.3); let heights = null;
function table() { const h = new Float64Array(N); let v = 0; for (let k = 0; k < 4 * N; k++) { h[k % N] = v; v += STEP * (0.0021 * wet((k % N) * STEP) - v / 3.4); } return h; }
// FULL: how far below the rim it stands when it has drained. The lens looks over the near edge at 17 degrees and must still see where the water goes in.
export const FULL = 0.0146;
// Seconds t into a pour -> { y: level of the liquid, dome: how far the grounds have swollen above it in the middle, wide: radius of the filter there }
export function levelAt(t) {
  heights ??= table(); const u = ((t / STEP) % N + N) % N, i = floor(u), f = u - i, h = k => heights[(i + k + N) % N], a = h(-1), b = h(0), c = h(1), d = h(2), v = b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
  const y = SET.rim - FULL + v; return { y, dome: 0.0060 * (S(t, 3.1, 4.7) - S(t, 6.0, 7.6)), wide: (y - SET.point) * SET.wide / (SET.rim - SET.point) };
}

// ---- the stream. Place, direction and strength at the spout over the time the water is in the air, each as a + b age + c age^2: the shader reckons with the same three numbers.
const bent = (f, h) => { const [a, b, c] = [f(0), f(h), f(2 * h)]; return [a, (4 * b - 3 * a - c) / (2 * h), (a - 2 * b + c) / (2 * h * h)]; }, at = (q, a) => q[0] + a * (q[1] + a * q[2]);
// How the oval mouth of the spout goes on in the stream: it swings between upright and flat, faster the thinner the water is. Rounds of that swing (in radians) after `age` seconds: age (p0 + p1 age + p2 age^2).
const TENSION = 0.06 / 1000, swing = (r0, v0, down, long) => { const n = 24, P = [], w = a => { const v = sqrt(v0 * v0 + 2 * v0 * down * G * a + G * G * a * a), r = r0 * sqrt(v0 / v); return sqrt(6 * TENSION / (r * r * r)); }; let s = 0; for (let i = 0; i < n; i++) { const h = long / n; s += h / 6 * (w(i * h) + 4 * w((i + 0.5) * h) + w((i + 1) * h)); P.push([(i + 1) * h, s]); } const [a, b, c] = [P[n / 3 - 1], P[2 * n / 3 - 1], P[n - 1]].map(([x, y]) => [x, y / x]), k1 = (b[1] - a[1]) / (b[0] - a[0]), k2 = ((c[1] - a[1]) / (c[0] - a[0]) - k1) / (c[0] - b[0]); return [a[1] - k1 * a[0] + k2 * a[0] * b[0], k1 - k2 * (a[0] + b[0]), k2]; };
function thread(tipAt, dirAt, flowAt, { end, f, v0, r0, beat, cut }) { // cut: which share of the way to coming apart lies behind it at the bottom
  const tip0 = tipAt(0), d0 = dirAt(0), vy = v0 * -d0[1], fall = (-vy + sqrt(vy * vy + 2 * G * max(tip0[1] - end, 0.01))) / G /* between two pours the kettle stands lower than the coffee */, long = fall * 1.03, h = long / 2, each = g => { const v = [g(0), g(h), g(2 * h)]; return [0, 1, 2].map(c => bent(a => v[Math.round(a / h)][c], h)); }, w = beat * WANDER;
  return { end, fall, long, v0, r0, beat, cut, tip: each(tipAt), dir: each(dirAt), flow: bent(flowAt, h), swing: swing(r0, v0, -d0[1], long), count: beat * f, pa: part(w * 0.9 * f), pb: part(w * 1.45 * f), pc: part(w * f), clock: f };
}
export function streamAt(clock, seed = 0) {
  const now = pourAt(clock, seed), seen = new Map([[0, now]]), was = a => { let p = seen.get(a); if (!p) seen.set(a, p = pourAt(clock - a, seed)); return p; }, end = levelAt(now.t).y, s = thread(a => was(a).tip, a => turn(was(a).handle.turn, LIP), a => was(a).flow, { end, f: clock + seed * EVERY, v0: V0, r0: R0, beat: BEAT, cut: 0.50 });
  const runs = [...seen.values()].some(p => p.flow > 0.02), back = ago => { const p = was(s.fall + ago), d = turn(p.handle.turn, LIP); return [...[0, 1, 2].map(c => p.tip[c] + V0 * d[c] * s.fall), p.flow]; }; // back: where the water went in some time ago, and how strongly it ran
  return Object.assign(s, { t: now.t, round: now.round, now, runs, back });
}
// Where the middle of the stream is that left the spout `age` seconds ago, how fast it moves there, how thick it is (radius), and how far it has come apart into beads (0 to 1).
export function streamPoint(s, age) {
  const d = s.dir.map(q => at(q, age)), v = [s.v0 * d[0], s.v0 * d[1] - G * age, s.v0 * d[2]], speed = hypot(...v), k = age / s.fall, w = 0.0008 * k * k * sign1(k), a = TAU * (s.pa - s.beat * WANDER * 0.9 * age), b = TAU * (s.pb - s.beat * WANDER * 1.45 * age) + 1.7, flow = max(0, min(1, at(s.flow, age)));
  return { at: [at(s.tip[0], age) + s.v0 * d[0] * age + w * sin(a), at(s.tip[1], age) + s.v0 * d[1] * age - G * age * age / 2, at(s.tip[2], age) + s.v0 * d[2] * age + w * cos(b)], v, speed, r: s.r0 * sqrt(flow * s.v0 / speed), apart: apart(k, flow, s.cut), flow };
}
const sign1 = k => (k > 0 ? 1 : 0);
export const apart = (k, flow, cut) => S(k * cut + TIRED * (1 - flow), 0.60, 0.92);
// Which bead a piece of water belongs to: a whole number at the middle of each, counted on as the clock runs.
export const beatOf = (s, age) => s.count - s.beat * age + SWAY * sin(TAU * (s.pc - s.beat * WANDER * age));
// What is left of the thread between two beads, as a share of its radius; the rest of the water is in the beads.
export const left = u => 1 - S(u, 0, 0.85);
export const beadSize = (r, speed, beat = BEAT) => cbrt(0.75 * r * r * speed / beat);
const RING = 264, ASUNDER = 0.62; // how fast a free bead swings between long and flat (radians a second), and where in the coming apart it is free
// Beads in the air, the last to leave first: [{ k: its number, age, at, r, long: how much longer than wide }]. One is there from the spout on, at first deep inside the thread.
export function beads(s) {
  const out = []; if (!s.runs) return out;
  for (let k = floor(beatOf(s, -0.004)); k > beatOf(s, s.long); k--) {
    let a = (s.count - k) / s.beat; for (let i = 0; i < 4; i++) a += (beatOf(s, a) - k) / s.beat; const p = streamPoint(s, max(a, 0)), g = left(p.apart), n = ((k % 1024) + 1024) % 1024, free = a - freeAt(s, p.flow) ;
    out.push({ k, age: a, at: p.at, r: p.flow > 0 ? beadSize(p.r, p.speed, s.beat) * cbrt(max(1 - g * g, 0)) * (0.94 + 0.12 * chance(n, 3)) * S(p.flow, 0, 0.12) : 0, long: 1 + (free < 0 ? 0.30 * S(p.apart, 0.1, ASUNDER) : 0.30 * cos(RING * free) * exp(-free * 14)), apart: p.apart });
  } return out;
}
const freeAt = (s, flow) => s.fall * (0.60 + 0.32 * 0.56 - TIRED * (1 - flow)) / s.cut; // S(x) = ASUNDER at x = 0.56 or so

// ---- what splashes. A smooth thread goes in quietly and throws a tiny drop now and then; beads throw bigger ones, and round ones that skate over the surface for a moment before it takes them. Each begins with the beat that throws it. MOST: at one time
export const MOST = 28;
export function splashes(s) {
  const out = [], W = s.beat * WANDER;
  for (let k = floor(beatOf(s, s.fall)), n = 0; n < s.beat * 0.42 && out.length < MOST; k--, n++) {
    const q = ((k % 4096) + 4096) % 4096, c = chance(q, 1); if (c > 0.42) continue; let ago = (beatOf(s, s.fall) - k) / s.beat; for (let i = 0; i < 3; i++) ago += (s.count - s.beat * (s.fall + ago) + SWAY * sin(TAU * (s.pc - W * (s.fall + ago))) - k) / s.beat; if (ago < 0) continue;
    const at0 = s.back(ago), broken = apart(1, at0[3], s.cut), strong = S(at0[3], 0.10, 0.5) * (c > 0.33 ? max(0.42, broken) : broken); if (strong <= 0.02) continue; const c2 = chance(q, 2), c3 = chance(q, 5), angle = TAU * chance(q, 4);
    if (c > 0.12) { const up = 0.22 + 0.34 * c2, far = 0.05 + 0.17 * c3, r = (0.00035 + 0.00055 * chance(q, 7)) * strong, y = up * ago - G * ago * ago / 2, o = 0.0016 + far * ago; if (y < -r * 0.5) continue; out.push({ k, at: [at0[0] + cos(angle) * o, s.end + y + r * 0.4, at0[2] + sin(angle) * o], r: r * S(ago, 0, 0.006) }); }
    else { const life = 0.16 + 0.24 * c2, r = (0.0009 + 0.0008 * c3) * strong, o = 0.006 + 0.019 * (1 - exp(-ago * 7)) * (0.6 + 0.6 * chance(q, 8)); if (ago > life) continue; out.push({ k, at: [at0[0] + cos(angle + ago) * o, s.end + r * 0.72, at0[2] + sin(angle + ago) * o], r: r * S(ago, 0, 0.03) * (1 - S(ago, life - 0.02, life)) }); }
  } return out.filter(p => p.r > 0.00005);
}

// ---- coffee that falls from the cone into the jug: a thin thread, thicker while the filter is full
export function dripAt(clock, seed = 0) {
  const { t } = pourAt(clock, seed), full = max(0, min(1, (levelAt(t).y - (SET.rim - FULL)) / 0.006)), f = clock + seed * EVERY;
  return Object.assign(thread(() => [SET.x, SET.drip + 0.001, SET.z], () => [0, -1, 0], () => 1, { end: SET.jug.coffee, f, v0: 0.12, r0: 0.0011 * sqrt(0.35 + 0.65 * full), beat: 110, cut: 1.25 }), { runs: true });
}
// How far the rings on the coffee have come that go out from where the beads fall in: rounds of three waves, 150, 41 and 20.5 a second, and a slow clock of its own for what drifts.
export const wavesAt = s => [part(beatOf(s, s.fall)), part(s.clock * 41), part(s.clock * 20.5), s.clock % 4096];
// The seed with which the water of the long pour leaves the spout at second U of the city's clock.
export const EVERY = 3.7, seedFor = U => (((TIMES.long[0] - U) / EVERY) % (PERIOD / EVERY) + PERIOD / EVERY) % (PERIOD / EVERY); // EVERY: by how many seconds a seed of 1 shifts the pour (pour.js)
export { KETTLE, PERIOD, POUR, TIMES, pourAt, G };
