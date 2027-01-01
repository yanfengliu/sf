// Hot water from a kettle into a large teapot, in numbers: where the stream is, how thick it is, how far it has come apart, how high the water stands in the pot. All of it is a pure function of the city's clock and of the seconds a film names, so one may ask for any moment in any order. No three.js: tools/bake/interiors/check-tea.mjs runs on the same sums that are drawn (water.js).
// The kettle and the hand come from ../../assets/folk/act/tea.js. All places are in the frame of whoever pours: origin between the feet, +x to their right, -z ahead, floor at y = 0, metres.
//   Water leaves the spout at V0 along its last bit and falls. What left `age` seconds ago left from where the spout was then. It gets faster, so it gets thinner. A full stream, as thick as a finger, stays one smooth rope down to the water in the pot; when it runs dry, waves grow on it and cut it into beads, about BEAT of them a second (Rayleigh: nine times the radius from one to the next).
import { KETTLE, LID, PERIOD, POT, REST, TABLE, TIMES, moved as turn, teaAt } from '../../assets/folk/act/tea.js';

const { sin, cos, sqrt, exp, hypot, floor, PI, min, max, cbrt } = Math, G = 9.81, TAU = 2 * PI;
export const V0 = 0.50, R0 = 0.0071, BEAT = 46, WANDER = 0.137, SWAY = 0.3, TIRED = 0.55; // 80 millilitres a second. TIRED: how much sooner the rope comes apart when it runs dry
export const S = (t, a, b) => { const u = t <= a ? 0 : t >= b ? 1 : (t - a) / (b - a); return u * u * (3 - 2 * u); };
const chance = (n, k) => { const v = sin(n * 12.9898 + k * 37.719) * 43758.5453; return v - floor(v); }, part = v => v - floor(v);
const RISE = 38 * PI / 180; export const LIP = [0, sin(RISE), -cos(RISE)]; // which way the last bit of the spout points, in the frame of the kettle

// ---- how high it stands in the pot. INSIDE: the pot's hollow, [half its width, height over the table]; the same line is drawn (set.js)
export const INSIDE = [[0.050, 0.0092], [0.072, 0.0165], [0.0850, 0.0400], [0.0878, 0.0660], [0.0832, 0.0920], [0.0700, 0.1145], [0.0540, 0.1275], [0.0466, 0.1350], [0.0460, 0.1385]], HELD = [0.15, 1.5]; // litres in it when the water begins to run and when it ends
const wideAt = h => { let i = 1; while (i < INSIDE.length - 1 && INSIDE[i][1] < h) i++; const [a, b] = [INSIDE[i - 1], INSIDE[i]], f = max(0, min(1, (h - a[1]) / (b[1] - a[1]))); return a[0] + (b[0] - a[0]) * f; };
let heights = null; const STEPS = 400; function table() { const H = new Float64Array(STEPS + 1), d = 2e-5; let v = 0, h = INSIDE[0][1], k = 0; const want = i => (HELD[0] + (HELD[1] - HELD[0]) * i / STEPS) / 1000; while (k <= STEPS) { const r = wideAt(h + d / 2), q = PI * r * r * d; while (k <= STEPS && v + q >= want(k)) { H[k] = h + d * (want(k) - v) / q; k++; } v += q; h += d; } return H; }
// level 0..1 (teaAt) -> { y: the water's face, wide: how far it is to the wall there }
export function levelAt(level) { heights ??= table(); const u = max(0, min(STEPS - 1e-9, level * STEPS)), i = floor(u), h = heights[i] + (heights[i + 1] - heights[i]) * (u - i); return { y: TABLE + h, wide: wideAt(h) }; }

// ---- the stream. Place, direction and strength at the spout over the time the water is in the air, each as a + b age + c age^2: the shader reckons with the same three numbers.
const bent = (f, h) => { const [a, b, c] = [f(0), f(h), f(2 * h)]; return [a, (4 * b - 3 * a - c) / (2 * h), (a - 2 * b + c) / (2 * h * h)]; }, at = (q, a) => q[0] + a * (q[1] + a * q[2]);
// How the flat mouth of the spout goes on in the stream: it swings between upright and flat, faster the thinner the water is. Rounds of that swing (in radians) after `age` seconds: age (p0 + p1 age + p2 age^2).
const TENSION = 0.06 / 1000, swing = (r0, v0, down, long) => { const n = 24, P = [], w = a => { const v = sqrt(v0 * v0 + 2 * v0 * down * G * a + G * G * a * a), r = r0 * sqrt(v0 / v); return sqrt(6 * TENSION / (r * r * r)); }; let s = 0; for (let i = 0; i < n; i++) { const h = long / n; s += h / 6 * (w(i * h) + 4 * w((i + 0.5) * h) + w((i + 1) * h)); P.push([(i + 1) * h, s]); } const [a, b, c] = [P[n / 3 - 1], P[2 * n / 3 - 1], P[n - 1]].map(([x, y]) => [x, y / x]), k1 = (b[1] - a[1]) / (b[0] - a[0]), k2 = ((c[1] - a[1]) / (c[0] - a[0]) - k1) / (c[0] - b[0]); return [a[1] - k1 * a[0] + k2 * a[0] * b[0], k1 - k2 * (a[0] + b[0]), k2]; };
function thread(tipAt, dirAt, flowAt, { end, f, v0, r0, beat, cut }) { // cut: which share of the way to coming apart lies behind it at the bottom
  const tip0 = tipAt(0), d0 = dirAt(0), vy = v0 * -d0[1], fall = (-vy + sqrt(vy * vy + 2 * G * max(tip0[1] - end, 0.01))) / G, long = fall * 1.03, h = long / 2, each = g => { const v = [g(0), g(h), g(2 * h)]; return [0, 1, 2].map(c => bent(a => v[Math.round(a / h)][c], h)); }, w = beat * WANDER;
  return { end, fall, long, v0, r0, beat, cut, tip: each(tipAt), dir: each(dirAt), flow: bent(flowAt, h), swing: swing(r0, v0, -d0[1], long), count: beat * f, pa: part(w * 0.9 * f), pb: part(w * 1.45 * f), pc: part(w * f), clock: f };
}
export function streamAt(clock, when = null) {
  const now = teaAt(clock, when), seen = new Map([[0, now]]), was = a => { let p = seen.get(a); if (!p) seen.set(a, p = teaAt(clock - a, when)); return p; }, end = levelAt(now.level).y, s = thread(a => was(a).tip, a => turn(was(a).handle.turn, LIP), a => was(a).flow, { end, f: clock, v0: V0, r0: R0, beat: BEAT, cut: 0.34 });
  return Object.assign(s, { t: now.t, now, runs: [...seen.values()].some(p => p.flow > 0.02) });
}
// Where the middle of the stream is that left the spout `age` seconds ago, how fast it moves there, how thick it is (radius), and how far it has come apart into beads (0 to 1).
export function streamPoint(s, age) {
  const d = s.dir.map(q => at(q, age)), v = [s.v0 * d[0], s.v0 * d[1] - G * age, s.v0 * d[2]], speed = hypot(...v), k = age / s.fall, w = k > 0 ? 0.0011 * k * k : 0, a = TAU * (s.pa - s.beat * WANDER * 0.9 * age), b = TAU * (s.pb - s.beat * WANDER * 1.45 * age) + 1.7, flow = max(0, min(1, at(s.flow, age)));
  return { at: [at(s.tip[0], age) + s.v0 * d[0] * age + w * sin(a), at(s.tip[1], age) + s.v0 * d[1] * age - G * age * age / 2, at(s.tip[2], age) + s.v0 * d[2] * age + w * cos(b)], v, speed, r: s.r0 * sqrt(flow * s.v0 / speed), apart: apart(k, flow, s.cut), flow };
}
export const apart = (k, flow, cut) => S(k * cut + TIRED * (1 - flow), 0.60, 0.92);
// Which bead a piece of water belongs to: a whole number at the middle of each, counted on as the clock runs.
export const beatOf = (s, age) => s.count - s.beat * age + SWAY * sin(TAU * (s.pc - s.beat * WANDER * age));
// What is left of the rope between two beads, as a share of its radius; the rest of the water is in the beads.
export const left = u => 1 - S(u, 0, 0.85);
export const beadSize = (r, speed, beat = BEAT) => cbrt(0.75 * r * r * speed / beat);
const RING = 90, ASUNDER = 0.62; // how fast a free bead swings between long and flat (radians a second), and where in the coming apart it is free
// Beads in the air, the last to leave first: [{ k: its number, age, at, r, long: how much longer than wide }]. One is there from the spout on, at first deep inside the rope.
export function beads(s) {
  const out = []; if (!s.runs) return out;
  for (let k = floor(beatOf(s, -0.012)); k > beatOf(s, s.long); k--) {
    let a = (s.count - k) / s.beat; for (let i = 0; i < 4; i++) a += (beatOf(s, a) - k) / s.beat; const p = streamPoint(s, max(a, 0)), g = left(p.apart), n = ((k % 1024) + 1024) % 1024, free = a - s.fall * (0.60 + 0.32 * 0.56 - TIRED * (1 - p.flow)) / s.cut;
    out.push({ k, age: a, at: p.at, r: p.flow > 0 ? beadSize(p.r, p.speed, s.beat) * cbrt(max(1 - g * g, 0)) * (0.94 + 0.12 * chance(n, 3)) * S(p.flow, 0, 0.12) : 0, long: 1 + (free < 0 ? 0.30 * S(p.apart, 0.1, ASUNDER) : 0.30 * cos(RING * free) * exp(-free * 9)), apart: p.apart });
  } return out;
}
// How far the rings on the water have come that go out from where it falls in: rounds of three waves, and a slow clock of its own for what drifts.
export const wavesAt = s => [part(s.clock * 23), part(s.clock * 15.5), part(s.clock * 9.3), s.clock % 4096];
// The seconds a film asks for: [from, to] as it is, a single second of the older films (coffee ran there for four seconds from it) as a span around it, null as null.
export const span = U => U === null || U === undefined ? null : Array.isArray(U) ? [+U[0], +U[1]] : [U - 3, U + 14];
export const same = (a, b) => a === b || !!a && !!b && a[0] === b[0] && a[1] === b[1];
export { G, KETTLE, LID, PERIOD, POT, REST, TABLE, TIMES, teaAt, turn };
