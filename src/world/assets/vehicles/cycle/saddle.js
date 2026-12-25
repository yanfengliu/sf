// Saddle on its post; origin in the middle of its top, where the sit bones rest. The post runs down along the seat tube, so the whole piece slides.
import { Buf, box, clamp, face, mixd, rod, sheet, tube, turnedAt } from './tools.js';
import { C } from './look.js';
const { cos, sin, abs, sign, PI } = Math;
const DOWN = [0, -0.9563, -0.2924], along = s => [0, DOWN[1] * s, DOWN[2] * s];
// Along the saddle: [z, half width, height of the middle line, how far the sides hang down]
const SLIM = [[-0.1400, 0.0060, -0.0150, 0.010], [-0.1375, 0.0130, -0.0100, 0.017], [-0.1290, 0.0185, -0.0058, 0.024], [-0.1000, 0.0225, -0.0030, 0.030], [-0.0600, 0.0275, -0.0022, 0.034], [-0.0200, 0.0375, -0.0012, 0.036], [0.0200, 0.0530, 0.0002, 0.036], [0.0560, 0.0690, 0.0030, 0.041], [0.0880, 0.0765, 0.0060, 0.045], [0.1120, 0.0730, 0.0064, 0.045], [0.1260, 0.0590, 0.0030, 0.038], [0.1320, 0.0420, -0.0050, 0.027], [0.1352, 0.0240, -0.0130, 0.015]];
const WIDE = [[-0.1380, 0.0080, -0.0220, 0.012], [-0.1350, 0.0170, -0.0160, 0.022], [-0.1250, 0.0240, -0.0110, 0.031], [-0.0950, 0.0290, -0.0070, 0.039], [-0.0550, 0.0350, -0.0060, 0.044], [-0.0150, 0.0480, -0.0040, 0.050], [0.0220, 0.0690, 0.0000, 0.058], [0.0560, 0.0890, 0.0060, 0.067], [0.0860, 0.0970, 0.0120, 0.073], [0.1080, 0.0920, 0.0140, 0.074], [0.1220, 0.0760, 0.0100, 0.066], [0.1300, 0.0560, 0.0010, 0.052], [0.1345, 0.0360, -0.0100, 0.036], [0.1362, 0.0180, -0.0220, 0.018]];

export function saddle(lod, { wide = false, post = C.black, size = 0.0136 } = {}) {
  const b = new Buf(lod ? 256 : 2048, lod ? 1024 : 8192), T = wide ? WIDE : SLIM, S = lod ? T.filter((_, i) => i % 3 === 1) : T, n = lod ? 5 : 15, m = S.length;
  // two hollows over the length: the cut in the middle and the seam along the edge are darker
  const top = (i, j) => { const [z, w, h, d] = S[j], a = mixd(-1.95, 1.95, i / (n - 1)), s = sin(a), dip = lod ? 0 : 0.0040 * Math.max(0, 1 - abs(a) / 0.32) * clamp((z + 0.10) / 0.05) * clamp((0.10 - z) / 0.03); return [sign(s) * abs(s) ** 0.82 * w * (abs(a) > PI / 2 ? 1 - (abs(a) - PI / 2) * 0.16 : 1), h - d * (1 - cos(a)) * 0.86 - dip, z]; };
  b.use(C.hide); sheet(b, n, m, top, { flip: true }); for (const j of [0, m - 1]) { const id = [], g = j ? 1 : -1; for (let i = 0; i < n; i++) { const p = top(i, j); id.push(b.v(p[0], p[1], p[2], 0, -0.2, g)); } for (let i = 1; i < n - 1; i++) face(b, id[0], id[i], id[i + 1]); }
  b.use(C.hideD); { const under = (i, j) => { const p = top(i ? n - 1 : 0, j); return [p[0], p[1] + (lod ? 0 : 0.002), p[2]]; }; sheet(b, 2, m, under, {}); }
  if (lod) { b.use(post); tube(b, [along(0.045), along(0.36)], size, 5); return b; }
  const y = wide ? -0.066 : -0.052, x = wide ? 0.026 : 0.022; for (const g of [-1, 1]) rod(b, C.steel, [[g * 0.010, y + 0.022, -0.112], [g * 0.013, y + 0.006, -0.090], [g * x, y, -0.058], [g * x, y, 0.040], [g * (x + 0.006), y + 0.005, 0.066], [g * (x + 0.020), y + 0.020, 0.098]], 0.0035, 5); if (wide) for (const g of [-1, 1]) for (let i = 0; i < 4; i++) turnedAt(b, [g * 0.052, y - 0.004 + i * 0.0085, 0.074], [0, 1, 0], [[-0.0016, 0.0125], [0, 0.0150], [0.0016, 0.0125]], 10, C.steel);
  b.use(post); tube(b, [[-0.026, y - 0.001, 0], [0.026, y - 0.001, 0]], 0.0120, 12); box(b, 0, y + 0.0070, 0, 0.056, 0.0060, 0.034, 0.0025, 1); box(b, 0, y - 0.0070, 0, 0.056, 0.0070, 0.030, 0.0025, 1); turnedAt(b, [0, y - 0.012, 0.0105], [0, -1, 0.15], [[0, 0.0052], [0.0048, 0.0050], [0.0048, 0.0050], [0.0048, 0]], 6, C.steel);
  b.use(post); const s = -y; tube(b, [along(s + 0.004), along(s + 0.030), along(s + 0.055), along(0.45)], size, 16, null, { scale: [0.92, 0.95, 1, 1] }); return b;
}
