// What people do while they stand or sit: motion clips strung together in an order of their own. A pure function of time, so a frame can always be drawn again.
import { rnd } from './walk.js';
import { MOVED } from './rig.js';
import { add, pelvis, settle } from './motion.js';
// Kind of activity -> clips, with how often each group comes up.
const IDLE = [[/^idle_(neutral_0\d|breathe_0\d)$/, 5], [/^idle_(move_leg_01|look_around_0\d)$/, 2], [/^idle_(touch_face_0\d|touch_hair_01|scratch_head_0\d|dust_01|roll_head_01)$/, 1]];
export const DOING = {
  idle: IDLE, look: [[/^idle_look_around_0\d$/, 4], [/^idle_(neutral_0\d|breathe_0\d)$/, 3]], crossed: [[/^idle_waiting_0\d$/, 1]], chat: [[/^gestic_talk_(neutral|relaxed|self.assured|excited)_0\d$/, 6], [/^gestic_(laugh_low|shrug_0\d)$/, 1], [/^gestic_listen_(neutral|accept)_0\d$/, 2]],
  talk: [[/^gestic_talk_(neutral|relaxed|self.assured|excited)_0\d$/, 6], [/^gestic_(laugh_low|shrug_0\d)$/, 1]],
  listen: [[/^gestic_listen_(neutral|accept|relaxed|left|right)_0\d$/, 6], [/^gestic_(laugh_low|talk_neutral_0\d)$/, 2]], phone: [[/^cell_phone_textmessage$/, 1]], call: [[/^cell_phone_(talk|listen)_0\d$/, 1]], photo: [[/^take_picture$/, 1]], photo1: [[/^take_picture$/, 1]], camera: [[/^take_picture$/, 1]],
  pose: [[/^idle_(neutral_0\d|breathe_0\d)$/, 1]], point: [[/^gestic_presentation_(left|right)_0\d$/, 2], [/^idle_look_around_0\d$/, 1]], wave: [[/^wave_0\d$/, 1], [/^idle_(neutral|breathe)_0\d$/, 1]], hold: [[/^idle_(neutral|breathe)_0\d$/, 1]], bag: [[/^hold_bag_idle(_01)?$/, 1]], drink: [[/^drink_(idle|drinking)$/, 1]],
  sit: [[/^sit_chair_(breathe_01|idle_(neutral_0\d|relaxed_01|waiting_0\d))$/, 4], [/^sit_chair_idle_(look_around|touch_face|touch_hair)$/, 1]], sitphone: [[/^sit_chair_(breathe_01|idle_neutral_0\d)$/, 1]], selfie: [[/^idle_(neutral_0\d|breathe_0\d)$/, 1]],
};
export const SITS = new Set(['sit', 'sitphone']);
const FADE = .45, clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, smooth = x => { x = clamp(x); return x * x * (3 - 2 * x); }, P = [0, 0, 0];
// Someone taking a picture keeps the camera up for a while: slow time down while it is at the eye. [from, to] as shares of the clip, times this long.
const LINGER = { take_picture: [.42, .60, 3.2] };
const warp = (c, t) => { const w = LINGER[c.name]; if (!w) return t; const a = w[0] * c.dur, b = w[1] * c.dur, L = (b - a) * w[2]; return t < a ? t : t < a + L ? a + (t - a) / w[2] : t - L + (b - a); }, length = c => { const w = LINGER[c.name]; return c.dur + (w ? (w[1] - w[0]) * c.dur * (w[2] - 1) : 0); };
export class Reel {
  constructor(M, kind, sex, seed, n = 9) {
    const G = (Array.isArray(kind) ? kind : DOING[kind] ?? IDLE).map(([re, w]) => [M.names(re, sex), w]).filter(g => g[0].length), W = G.reduce((s, g) => s + g[1], 0); this.kind = kind; this.L = []; let t = 0, last = null; const single = G.reduce((s, g) => s + g[0].length, 0) < 3; for (let k = 0; k < (single ? 3 : n); k++) { let id = last; for (let q = 0; q < 6 && (id === last || q === 0); q++) { let r = rnd(seed, k * 7 + q) * W, g = 0; while (g < G.length - 1 && (r -= G[g][1]) > 0) g++; id = G[g][0][Math.floor(rnd(seed + 91, k * 5 + q) * G[g][0].length)]; if (single) break; } last = id; const c = M.get(id), d = length(c); this.L.push({ c, t, d }); t += d - FADE; } this.total = t;
  }
  // Fills L with the pose at time t and p with the pelvis. first/w allow mixing into something already there.
  at(t, L, p, w = 1, first = true) {
    t = ((t % this.total) + this.total) % this.total; let k = 0; while (k < this.L.length - 1 && t >= this.L[k + 1].t) k++; const a = this.L[k], u = t - a.t, n = this.L[(k + 1) % this.L.length], left = a.d - FADE - u, prev = this.L[(k + this.L.length - 1) % this.L.length], f = u < FADE ? smooth(u / FADE) : 1; void left; void n; // each clip fades in over the tail of the one before
    if (f < 1) { add(prev.c, warp(prev.c, prev.d - FADE + u), (1 - f) * w, L, first); add(a.c, warp(a.c, u), f * w, L, false); pelvis(prev.c, warp(prev.c, prev.d - FADE + u), P); const x = P[0], y = P[1], z = P[2]; pelvis(a.c, warp(a.c, u), P); p[0] = x * (1 - f) + P[0] * f; p[1] = y * (1 - f) + P[1] * f; p[2] = z * (1 - f) + P[2] * f; } else { add(a.c, warp(a.c, u), w, L, first); pelvis(a.c, warp(a.c, u), p); } this.now = a.c; this.nowT = u / a.d; return this;
  }
}
export { settle, MOVED };
