// Which cat is where at which hour, and what it does there. All of it follows from the place, the day and the hour; nothing is remembered. No three.js.
import { hash } from './coats.js';
import { REST, hold } from './still.js';
import { ROWS, washing } from './moves.js';

const { floor, min, max, sin, PI } = Math, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, step = (a, b, x) => { x = sat((x - a) / (b - a)); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t;
// How common each coat is, out of a hundred
const COMMON = [['tabby', 20], ['black', 19], ['tuxedo', 16], ['orange', 13], ['tabbywhite', 12], ['tortie', 7], ['grey', 5], ['calico', 4], ['seal', 4]];
const pick = (list, r) => { let sum = 0; for (const [, n] of list) sum += n; r *= sum; for (const [k, n] of list) if ((r -= n) < 0) return k; return list[0][0]; };
// key: three whole numbers that stand for the place the cat belongs to. The same place always has the same cat.
export function who(key) { const coat = pick(COMMON, hash(...key, 31)), h = hash(...key, 32); return { coat, build: coat === 'seal' ? (h < 0.5 ? 'long' : 'slim') : h < 0.2 ? 'long' : h < 0.45 ? 'slim' : 'short', seed: 1 + floor(hash(...key, 33) * 3) }; }
// A cat stays for about two and a half hours, then another part of its day begins. Every place changes at a time of its own.
export const part = (key, day, hour) => floor((day * 24 + hour) / 2.6 + hash(...key, 34));
// How likely somebody is there. On walls and steps by day, in quiet streets more often than elsewhere, never in busy ones; at the window until late.
const light = h => 0.3 + 0.7 * step(6, 8, h) * (1 - step(19, 21, h)), awake = h => 0.25 + 0.75 * step(6, 8, h) * (1 - step(21.5, 23.5, h));
export const CHANCE = { wall: [0.36, 0.2, 0], landing: 0.034, car: 0.007, cattree: 0.34, seat: 0.16 };
export const there = (kind, key, day, hour, busy = 1) => hash(...key, part(key, day, hour) & 0xffff) < (kind === 'wall' ? CHANCE.wall[busy] * light(hour) : kind === 'landing' || kind === 'car' ? (busy > 1 ? 0 : CHANCE[kind] * light(hour)) : CHANCE[kind] * awake(hour));
// Lying or sitting, as the place allows. A garden wall is as wide as a cat, a cat tree a little narrower than one is long.
const POSE = { wall: [['loaf', 62], ['sit', 38]], landing: [['loaf', 30], ['curl', 24], ['sit', 22], ['wash', 24]], cattree: [['loaf', 58], ['sit', 42]], narrow: [['sit', 1]], car: [['loaf', 60], ['curl', 40]], seat: [['loaf', 36], ['sit', 34], ['curl', 30]] };
export const poseAt = (kind, key, day, hour) => pick(POSE[kind], hash(...key, (part(key, day, hour) & 0xffff) + 70000));
// Every third cat on a wall does not stay in one place: it goes to and fro on it, if the wall is long and wide enough (roam.js)
export const roams = (key, day, hour) => hash(...key, (part(key, day, hour) & 0xffff) + 210000) < 0.34;
export const turnAt = (key, day, hour) => hash(...key, (part(key, day, hour) & 0xffff) + 140000) * 2 - 1; // -1 .. 1: which way it lies

// ---- what it does while it stays: it breathes, dozes, looks round, blinks, washes. see: null or { left, down, near }: where somebody is, seen from its head (degrees), and how much that matters to it (0 .. 1)
const BASE = { sit: { open: [0.92, 0.92], ear: [[0, 0, 0], [0, 0, 0]], third: [0, 0], pupil: 1 }, wash: { open: [0.3, 0.3], ear: [[4, 4, 0], [4, 4, 0]], third: [0.1, 0.1], pupil: 1 }, loaf: { open: [0.5, 0.5], ear: [[4, 0, 0], [6, 0, 0]], third: [0.1, 0.1], pupil: 1 }, curl: { open: [0, 0], ear: [[10, 6, 0], [10, 6, 0]], third: [0.4, 0.4], pupil: 1.6 }, side: { open: [0, 0], ear: [[8, 4, 0], [8, 4, 0]], third: [0.4, 0.4], pupil: 1.6 } };
const WIDE = { sit: [44, 78], wash: [0, 60], loaf: [26, 70], curl: [0, 14], side: [0, 16] }; // degrees the head turns by itself, and at most after somebody
// Between two looks round the head rests; the turn itself is quick
function glance(t, seed, wide) { const every = 6.4 + 3 * hash(seed, 5), i = floor(t / every), x = t - i * every, at = k => [(hash(k, seed, 61) * 2 - 1) * wide, hash(k, seed, 62) * 16 - 6], a = at(i - 1), b = at(i), u = step(0, 0.42 + 0.3 * hash(i, seed, 63), x); return [mix(a[0], b[0], u), mix(a[1], b[1], u)]; }
const blink = (t, seed) => { const every = 5.3 + 4 * hash(seed, 8), i = floor(t / every), x = (t - (i + 0.15 + 0.7 * hash(i, seed, 64)) * every) / (hash(i, seed, 65) < 0.25 ? 1.1 : 0.24); return x > 0 && x < 1 ? 1 - sin(PI * x) : 1; };
export function living({ pose, seed, dim = 0 }) {
  const quiet = hold({ seed, base: { ...REST, ...BASE[pose], pupil: BASE[pose].pupil + dim * 1.6 }, pace: 2.4 + hash(seed, 9) * 0.8 }), [by, most] = WIDE[pose], row = pose === 'wash' ? new Float64Array(ROWS.wash.length) : null;
  return (t, see = null) => {
    const s = quiet(t), k = see?.near ?? 0; let open = s.open[0]; if (pose === 'loaf') open = mix(0.06, 0.8, step(0.3, 0.75, 0.5 + 0.5 * sin(t / 23 + hash(seed, 12) * 6.3) * sin(t / 9.1 + 2))); if (pose !== 'curl' && pose !== 'side' || k > 0) open *= blink(t, seed); open = mix(open, max(open, pose === 'curl' || pose === 'side' ? 0.5 : 0.95 * blink(t, seed)), k); s.open = [open, open]; s.third = s.third.map(v => v * (1 - k));
    const g = by ? glance(t, seed, by * (pose === 'loaf' ? step(0.1, 0.4, open) : 1)) : [0, 0], l = see ? [max(-most, min(most, see.left)), max(-32, min(26, see.down))] : g; s.look = [mix(g[0], l[0], k), mix(g[1], l[1], k)]; if (k) s.ear = s.ear.map(e => e.map(v => v * (1 - 0.8 * k)));
    if (row) { row.set(ROWS.wash); s.row = washing(t + hash(seed, 13) * 20, row, seed, k); s.floor = 0; s.look = k > 0 ? [s.look[0] * 0.5, 0] : null; } return s; };
}
