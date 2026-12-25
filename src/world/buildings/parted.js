// The painted panes of a near house as pieces of their own, one for each of its four sides (../interiors/sides.js), so that the rooms behind them can take their place and give it back.
import { paneOf } from '../interiors/sides.js';
const GROUPS = 4;
export const PARTS = 1 + GROUPS; // the house itself, then its groups
// Sorts the triangles of a finished house: first the house, then the groups one after the other. -> { start, count }: where each piece lies in the index. The towers on it (from index g.own on) have no rooms, so their panes stay with the house.
export function parted(g, angle) {
  const c = Math.cos(angle), s = Math.sin(angle), I = g.idx, n = I.length / 3, own = (g.own ?? I.length) / 3, side = new Uint8Array(n), count = new Uint32Array(PARTS), start = new Uint32Array(PARTS);
  for (let t = 0; t < n; t++) count[side[t] = t < own ? 1 + paneOf(g, I[t * 3], c, s) : 0] += 3; for (let k = 1; k < PARTS; k++) start[k] = start[k - 1] + count[k - 1];
  const at = start.slice(), out = new Uint32Array(I.length); for (let t = 0; t < n; t++) { const k = side[t], o = at[k]; out[o] = I[t * 3]; out[o + 1] = I[t * 3 + 1]; out[o + 2] = I[t * 3 + 2]; at[k] += 3; } g.idx = out; return { start, count };
}
// One ball for all pieces of a house.
export const balls = b => { const o = new Float32Array(PARTS * 4); for (let k = 0; k < PARTS; k++) for (let c = 0; c < 4; c++) o[k * 4 + c] = b[c]; return o; };
// Which groups are away: one bit each for every house. A new version of the house (more or less detail) begins with the same panes away, so nothing flashes.
export class Away {
  constructor() { this.bits = new Map(); }
  // Group k of house i away or back. h: the near version of the house in these pages, or undefined. Answers false if it cannot be done now.
  turn(pages, h, i, k, away) { const was = this.bits.get(i) ?? 0, now = away ? was | 1 << k : was & ~(1 << k); if (!h && away) return false; if (now) this.bits.set(i, now); else this.bits.delete(i); if (h && now !== was) pages.show(h, 1 + k, !away); return true; }
  // After a new version of house i was put into the pages as h.
  keep(pages, h, i) { const b = this.bits.get(i); if (b) for (let k = 0; k < GROUPS; k++) if (b >> k & 1) pages.show(h, 1 + k, false); }
}
