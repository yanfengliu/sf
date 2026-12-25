// Motion-captured clips: loading, and sampling them into local bone rotations.
import { load } from '../../load.js';
import { MOVED, B } from './rig.js';
import { relax } from './act/hang.js';
// Every clip as { id, sex, name, n, fps, dur, rot: Float32Array(n * MOVED * 4), pel: Float32Array(n * 3), gait? }. Clips are unpacked when first used.
export class Clips {
  constructor(head) { this.d = head.data.d.array; this.step = head.step; this.by = new Map(head.items.map(c => [c.id, c])); this.list = head.items; }
  get(id) { const c = this.by.get(id); if (!c) return null; if (c.rot) return c; if (c.home) return c.home.get(id); const { n, live, still } = c, R = c.rot = new Float32Array(n * MOVED * 4), k = 1 / 32767, D = this.d; let o = c.i0; for (let f = 0; f < n; f++) for (let b = 0; b < MOVED; b++) R[(f * MOVED + b) * 4 + 3] = 1;
    for (const b of live) { const s = 1 / this.step[b]; for (let i = 0; i < 3; i++) for (let f = 0; f < n; f++) R[(f * MOVED + b) * 4 + i] = D[o++] * s; for (let f = 0; f < n; f++) { const q = (f * MOVED + b) * 4, x = R[q], y = R[q + 1], z = R[q + 2]; R[q + 3] = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z)); } }
    for (const [b, x, y, z] of still) for (let f = 0; f < n; f++) { const q = (f * MOVED + b) * 4; R[q] = x * k; R[q + 1] = y * k; R[q + 2] = z * k; R[q + 3] = Math.sqrt(Math.max(0, 1 - (x * x + y * y + z * z) * k * k)); }
    const P = c.pel = new Float32Array(n * 3); for (let i = 0; i < 3; i++) for (let f = 0; f < n; f++) P[f * 3 + i] = D[o++] / 4000; c.dur = (n - 1) / c.fps; return relax(c); }
  join(more) { for (const c of more.list) { c.home = more; this.by.set(c.id, c); this.list.push(c); } more.get = id => { const c = more.by.get(id); c.home = null; return Clips.prototype.get.call(more, id); }; } // clips of a second file
  names(re, sex) { return this.list.filter(c => (!sex || c.sex === sex) && re.test(c.name)).map(c => c.id); }
}
export const loadClips = async () => new Clips((await load('folk/moves.bin'))[0]);

// Adds clip c at time t (seconds, clamped) to L with weight w; `first` starts a new sum. Bones from..to only. Finish with `settle`.
export function add(c, t, w, L, first, from = 0, to = MOVED) { const x = Math.max(0, Math.min(c.n - 1.0001, t * c.fps)), f = x | 0, u = x - f, R = c.rot, a = (f * MOVED) * 4, b = a + MOVED * 4; for (let i = from * 4; i < to * 4; i += 4) { let x0 = R[a + i], x1 = R[a + i + 1], x2 = R[a + i + 2], x3 = R[a + i + 3]; const y0 = R[b + i], y1 = R[b + i + 1], y2 = R[b + i + 2], y3 = R[b + i + 3], s = x0 * y0 + x1 * y1 + x2 * y2 + x3 * y3 < 0 ? -u : u, v = 1 - u; x0 = x0 * v + y0 * s; x1 = x1 * v + y1 * s; x2 = x2 * v + y2 * s; x3 = x3 * v + y3 * s; if (first) { L[i] = x0 * w; L[i + 1] = x1 * w; L[i + 2] = x2 * w; L[i + 3] = x3 * w; } else { const g = L[i] * x0 + L[i + 1] * x1 + L[i + 2] * x2 + L[i + 3] * x3 < 0 ? -w : w; L[i] += x0 * g; L[i + 1] += x1 * g; L[i + 2] += x2 * g; L[i + 3] += x3 * g; } } }
export function settle(L, from = 0, to = MOVED) { for (let i = from * 4; i < to * 4; i += 4) { const l = 1 / (Math.hypot(L[i], L[i + 1], L[i + 2], L[i + 3]) || 1); L[i] *= l; L[i + 1] *= l; L[i + 2] *= l; L[i + 3] *= l; } }
// Pelvis position in the clip's own standard skeleton.
export function pelvis(c, t, o) { const x = Math.max(0, Math.min(c.n - 1.0001, t * c.fps)), f = x | 0, u = x - f, P = c.pel; for (let i = 0; i < 3; i++) o[i] = P[f * 3 + i] * (1 - u) + P[f * 3 + 3 + i] * u; return o; }
export const HEADISH = [B.neck, B.head];
