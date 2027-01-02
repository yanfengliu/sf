// What hangs in the windows of one flat. Chance draws a cover for every window by itself (coverFor() in parts.js), but whoever moves in buys one kind for the rooms on the street and something plainer for those behind. So most windows of a flat get its own kind; which of them keep what chance gave them follows from that cover itself, so windows of one room, which share it, stay alike, and every level of detail decides the same.
//   const home = households(seed, { t, from, to, first, fh })    t: along the street front, in the axes of the house; from, to: how far the house reaches that way; first: height of the first floor; fh: from floor to floor
//   home(F, h)    sets h.cover of a window h on the wall F and returns h. Offices, coated glass and obscured glass keep theirs
import { rng } from './geo.js';
import { coverFor } from './parts.js';

const FLAT = 9.5, KEEP = [0.22, 0.5]; // metres of front a flat takes; share of windows that stay as chance drew them, on the street and behind
export function households(seed, { t, from, to, first, fh }) {
  const n = Math.max(1, Math.round((to - from) / FLAT)), known = new Map();
  return (F, h) => {
    if (h.cover === undefined || h.coat || h.ribbed) return h; const p = F.p((h.s0 + h.s1) / 2, 0), part = Math.max(0, Math.min(n - 1, Math.floor((p[0] * t[0] + p[2] * t[1] - from) / Math.max(to - from, 0.1) * n))), floor = Math.round((h.y0 - first) / fh), key = floor * 64 + part; let q = known.get(key);
    if (!q) { const R = rng(seed * 7 + floor * 389 + part * 5101 + 11); known.set(key, q = { own: [coverFor(R), coverFor(R)], lot: Array.from({ length: 5 }, () => R()) }); }
    const behind = F.side ? 1 : 0; if (q.lot[h.cover] >= KEEP[behind]) h.cover = q.own[behind]; return h;
  };
}
