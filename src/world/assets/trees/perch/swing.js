// Weight on a stick that is held at one end: it gives way under it, swings back when it is gone, and comes to rest after a few seconds. One table for a bird that lands and one for a bird that leaps, worked out once from their seconds; whoever asks for a moment only looks it up.
const TAU = Math.PI * 2, DT = 1 / 2000;
// force(t): weights that press on the stick, t since the event. -> t => how far it is bent, 1: as under the resting weight
export function swingOf(force, from, to, hz, damp = 0.085) {
  const n = Math.ceil((to - from) / DT) + 1, Y = new Float32Array(n), w = TAU * hz; let y = force(from), v = 0; for (let i = 0; i < n; i++) { Y[i] = y; const a = w * w * (force(from + i * DT) - y) - 2 * damp * w * v; v += a * DT; y += v * DT; }
  return t => { const x = (t - from) / DT; if (x <= 0) return Y[0]; const i = Math.floor(x); return i >= n - 1 ? Y[n - 1] : Y[i] + (Y[i + 1] - Y[i]) * (x - i); };
}
const hump = x => x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x);
// Leaping off, a bird first lets itself sink, then presses for a tenth of a second with more than twice its weight. Landing, it brakes on the branch.
export const bird = (hz, damp) => ({ leap: swingOf(t => t > 0 ? 0 : 1 - 0.55 * hump((t + 0.24) / 0.14) + 1.7 * hump((t + 0.11) / 0.125), -0.3, 5, hz, damp), land: swingOf(t => t < 0 ? 0 : 1 + 1.4 * hump(t / 0.12), -0.01, 5, hz, damp) });
// Share of its weight with which a guest { come, leave } bends the stick at second t
export const weigh = (b, q, t) => t < q.come ? 0 : t > q.leave - 0.3 ? b.leap(t - q.leave) : b.land(t - q.come);
