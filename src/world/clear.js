// Room for people. A map of the sidewalks and steps around the crooked block says how far it is from every place to the nearest wall, bush, low branch or post that is in the way between shin and head.
// The page draws that map itself, once, from the finished scene (clear.scan.js, tools/prepare.mjs), so it knows everything that is really there.
export const AREA = { box: [-116, -336, 236, 156], res: 0.2 }; // metres: west, north, east, south
const FAR = 20; // tenths of a metre; farther than this makes no difference

// a: one byte per cell, 1 = something is in the way. Returns the distance to the nearest such cell in tenths of a metre.
export function distances(a, W, H, res = AREA.res) {
  const s = res * 10, d = s * Math.SQRT2, D = new Float32Array(W * H); for (let i = 0; i < D.length; i++) D[i] = a[i] ? 0 : FAR + 1;
  for (let j = 0; j < H; j++) for (let i = 0, o = j * W; i < W; i++, o++) { let v = D[o]; if (!v) continue; if (i) v = Math.min(v, D[o - 1] + s); if (j) { v = Math.min(v, D[o - W] + s); if (i) v = Math.min(v, D[o - W - 1] + d); if (i < W - 1) v = Math.min(v, D[o - W + 1] + d); } D[o] = v; }
  for (let j = H; j--;) for (let i = W, o = j * W + W - 1; i--; o--) { let v = D[o]; if (!v) continue; if (i < W - 1) v = Math.min(v, D[o + 1] + s); if (j < H - 1) { v = Math.min(v, D[o + W] + s); if (i < W - 1) v = Math.min(v, D[o + W + 1] + d); if (i) v = Math.min(v, D[o + W - 1] + d); } D[o] = v; }
  // Round straight into the byte map. Array.from with a callback can first collect millions of floats in a temporary list.
  const out = new Uint8Array(D.length);
  for (let i = 0; i < D.length; i++) out[i] = Math.min(FAR, Math.round(D[i]));
  return out;
}

export class Clear {
  constructor({ box, res, W, H, d }) { Object.assign(this, { box, res, W, H, d }); }
  // Metres from x, z to the edge of the nearest obstacle; 2 if there is none near or the place is not on the map.
  at(x, z) { const { box, res, W, H, d } = this, fx = (x - box[0]) / res - 0.5, fz = (z - box[1]) / res - 0.5, i = Math.floor(fx), k = Math.floor(fz); if (i < 0 || k < 0 || i >= W - 1 || k >= H - 1) return 2; const u = fx - i, v = fz - k, o = k * W + i; return Math.max(0, ((d[o] * (1 - u) + d[o + 1] * u) * (1 - v) + (d[o + W] * (1 - u) + d[o + W + 1] * u) * v) * 0.1 - res / 2); }
  // The best way along a line: p = [[x, z, nx, nz], …] about a metre apart with the direction of the side step. side: how far one may step aside, want: where one would like to walk. Returns stretches of [x, z] that are free from end to end.
  thread(p, { from = -0.5, to = 0.5, want = 0, room = 0.36, ok = () => true } = {}) {
    const n = Math.max(2, Math.round((to - from) / 0.12) + 1), off = i => from + (to - from) * i / (n - 1), out = []; let cost = null, back = [], line = [];
    const finish = () => { if (cost && line.length > 1) { let b = 0; for (let i = 1; i < n; i++) if (cost[i] < cost[b]) b = i; const q = new Array(line.length); for (let k = line.length - 1; k >= 0; k--) { const [x, z, nx, nz] = line[k]; q[k] = [x + nx * off(b), z + nz * off(b)]; b = back[k][b]; } out.push(q); } cost = null; back = []; line = []; };
    for (const q of p) {
      const own = new Float64Array(n), next = new Float64Array(n).fill(1e9), from1 = new Int16Array(n); let any = false; for (let i = 0; i < n; i++) { const x = q[0] + q[2] * off(i), z = q[1] + q[3] * off(i), c = ok(x, z) ? this.at(x, z) : 0; own[i] = c < room ? 1e9 : (off(i) - want) ** 2 * 0.5 + Math.max(0, 0.75 - c) * 4; if (own[i] < 1e9) any = true; }
      if (!any) { finish(); continue; } if (!cost) { cost = own; back.push(from1); line.push(q); continue; }
      const last = line.at(-1), step = Math.max(0.3, Math.hypot(q[0] - last[0], q[1] - last[1])), reach = Math.max(1, Math.ceil(step * 0.5 / ((to - from) / (n - 1)))); let ways = false; for (let i = 0; i < n; i++) { if (own[i] >= 1e9) continue; for (let j = Math.max(0, i - reach); j <= Math.min(n - 1, i + reach); j++) { const c = cost[j] + own[i] + ((off(i) - off(j)) / step) ** 2 * 6; if (c < next[i]) { next[i] = c; from1[i] = j; } } if (next[i] < 1e9) ways = true; }
      if (!ways) { finish(); cost = own; back.push(new Int16Array(n)); line.push(q); continue; } cost = next; back.push(from1); line.push(q);
    }
    finish(); return out;
  }
}
