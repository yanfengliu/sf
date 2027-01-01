// What a cat does that stays where it lies: it breathes, an ear flicks, the tip of the tail stirs; and what somebody asks of it by keys. All of it follows from the clock and the seed. No three.js.
import { hash } from './coats.js';

const { floor, min, max, sin, cos, PI, exp } = Math, sat = x => x < 0 ? 0 : x > 1 ? 1 : x, soft = t => { t = sat(t); return t * t * (3 - 2 * t); }, mix = (a, b, t) => Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : a + (b - a) * t;
// open: how far the lids of the left and the right eye are open (0 .. 1). ear: for each ear how far it is turned outwards, laid back, folded (degrees). head: turned to its left, nodding down, leaning. tail: its tip to the side and up. pupil: half its width (mm). third: how far the third lid is over the eye. look: the whole neck turned to its left and bent down. toes: how far the toes of the left and right fore paw and of the left and right hind paw are spread out of their rest (degrees). gaze: where the eyes look, to the left and up (degrees)
export const REST = { open: [0, 0], ear: [[0, 0, 0], [0, 0, 0]], head: [0, 0, 0], look: [0, 0], jaw: 0, tail: [0, 0], pupil: 1.7, third: [0.3, 0.3], gaze: [0, 0], toes: [0, 0, 0, 0] };
export const DOZE = { ...REST, open: [0.12, 0.07], ear: [[-6, 0, 0], [24, 6, 4]] };
// One breath: in a little faster than out, then a rest. t: in breaths
export const breath = t => { t -= floor(t); return t < 0.38 ? soft(t / 0.38) : t < 0.86 ? 1 - soft((t - 0.38) / 0.48) : 0; };
// Between keys everything goes softly from one to the next; what a key does not name stays as it was.
// grown: how far its head was lifted when its coat grew (grow.js); what comes out is counted from there. deep: how deep it breathes, 1: awake, 2 to 3: fast asleep. inhale: a clock at which it begins to breathe in, null: by its seed
export function hold({ seed = 1, keys = null, base = DOZE, pace = 2.7, lively = 1, grown = null, deep = 1, inhale = null } = {}) {
  const names = Object.keys(REST), start = { ...REST, ...base }, L = (keys ?? []).slice().sort((a, b) => a.t - b.t), tracks = {}; for (const n of names) { const k = L.filter(q => q[n] !== undefined).map(q => [q.t, q[n]]); if (k.length) tracks[n] = k; }
  const at = (n, t) => { const k = tracks[n]; if (!k) return start[n]; if (t <= k[0][0]) return k[0][1]; for (let i = 1; i < k.length; i++) if (t < k[i][0]) return mix(k[i - 1][1], k[i][1], soft((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]))); return k[k.length - 1][1]; }, off = inhale === null ? hash(seed, 21) * pace : -inhale;
  // now and then: once in about `every` seconds, for `long` seconds, 0 .. 1 .. 0
  const now = (t, every, long, salt) => { const i = floor(t / every), a = (i + 0.1 + hash(i, seed, salt) * 0.8) * every, x = (t - a) / long; return x > 0 && x < 1 ? sin(PI * x) ** 2 * (hash(i, seed, salt + 1) < 0.7 ? 1 : 0) : 0; };
  return t => { const s = {}; for (const n of names) s[n] = at(n, t); s.breath = breath((t + off) / pace) * deep; if (lively) { const f = [now(t, 9, 0.22, 3), now(t, 11, 0.26, 7)], w = now(t, 6.5, 2.6, 11); s.ear = s.ear.map((e, i) => [e[0] + f[i] * 26 * lively, e[1] + f[i] * 7 * lively, e[2]]); s.tail = [s.tail[0] + w * 9 * lively * (hash(floor(t / 6.5), seed, 5) < 0.5 ? 1 : -1), s.tail[1] + w * 16 * lively]; s.jaw = s.jaw + 0.25 * s.breath; } if (grown) for (const n of ['look', 'head']) s[n] = s[n].map((v, i) => v - (grown[n]?.[i] ?? 0)); return s; };
}
// Most of the highest its head is lifted by the keys, null if it never is: grown like that it has fur where the chin lies
export const lift = keys => { const up = k => -(k.look?.[1] ?? 0) - (k.head?.[1] ?? 0), k = (keys ?? []).reduce((a, b) => up(b) > up(a) ? b : a, {}), most = v => v.map(x => x * 0.85); return up(k) > 3 ? { look: most(k.look ?? [0, 0]), head: most(k.head ?? [0, 0, 0]) } : null;
}
void min; void max; void cos; void exp;
