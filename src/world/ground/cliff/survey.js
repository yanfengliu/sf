// What the cliffs need to know before they can be drawn, worked out from the file of the survey (tools/bake/yards/cliff.mjs). Only numbers, no three.js: a helper does it while the page draws (survey.worker.js).
import { BOX, SEA } from './place.js';
import { shore } from './shore.js';
import { bushes } from './scrub.js';

export const CELLS = 32, FINE = 4, LEVELS = 6; // cells along one side of a patch, metres of the smallest patch, how many sizes
const { x0: X0, z0: Z0, w: W, h: H } = BOX, { min, max, hypot, floor, round } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

// Numbers whose smooth curve (a cubic spline) runs through the surveyed heights.
function spline(a, w, h) { const P = Math.sqrt(3) - 2, K = 18, line = (o, n, j) => { let s = 0; for (let i = 0, p = 1; i < min(n, K); i++, p *= P) s += a[o + i * j] * p; let v = a[o] = 6 * s; for (let i = 1; i < n; i++) v = a[o + i * j] = 6 * a[o + i * j] + P * v; v = a[o + (n - 1) * j] = P / (P * P - 1) * (v + P * a[o + (n - 2) * j]); for (let i = n - 2; i >= 0; i--) v = a[o + i * j] = P * (v - a[o + i * j]); }; for (let k = 0; k < h; k++) line(k * w, w, 1); for (let i = 0; i < w; i++) line(i, h, w); return a; }
// Metres from the outline, more than nothing inside. -99 outside the box.
export function inside(edge, x, z) { const w = W / 2, h = H / 2, u = (x - X0) / 2 - 0.5, v = (z - Z0) / 2 - 0.5; if (u < -0.5 || v < -0.5 || u > w - 0.5 || v > h - 0.5) return -99; const i = clamp(floor(u), 0, w - 2), k = clamp(floor(v), 0, h - 2), f = clamp(u - i, 0, 1), g = clamp(v - k, 0, 1), o = k * w + i; return ((edge[o] * (1 - f) + edge[o + 1] * f) * (1 - g) + (edge[o + w] * (1 - f) + edge[o + w + 1] * f) * g) / 4; }
// Height of the smooth slope, without the relief that rock.js lays on it.
const wa = [0, 0, 0, 0], wb = [0, 0, 0, 0], weigh = (t, w) => { const s = 1 - t; w[0] = s * s * s / 6; w[1] = (3 * t * t * t - 6 * t * t + 4) / 6; w[2] = (-3 * t * t * t + 3 * t * t + 3 * t + 1) / 6; w[3] = t * t * t / 6; };
export function height(curve, x, z) { const u = x - X0 - 0.5, v = z - Z0 - 0.5, i = floor(u), k = floor(v); weigh(u - i, wa); weigh(v - k, wb); let s = 0; for (let q = 0; q < 4; q++) { const o = clamp(k + q - 1, 0, H - 1) * W; for (let p = 0; p < 4; p++) s += curve[o + clamp(i + p - 1, 0, W - 1)] * wa[p] * wb[q]; } return s; }

// d: { low, unit, h: heights, edge, cover: a picture }. -> columns for index.js, and the buffers they live in
export async function survey(d) {
  const n = W * H, h = new Float32Array(n), edge = d.edge; for (let i = 0; i < n; i++) h[i] = d.low + d.h[i] * d.unit;
  // the slope, as the two level parts of its normal
  const skin = new Uint8Array(n * 4); for (let k = 0; k < H; k++) for (let i = 0; i < W; i++) { const o = k * W + i, gx = (h[k * W + min(i + 1, W - 1)] - h[k * W + max(i - 1, 0)]) / 2, gz = (h[min(k + 1, H - 1) * W + i] - h[max(k - 1, 0) * W + i]) / 2, l = 1 / hypot(gx, 1, gz); skin[o * 4] = round(127.5 - 127.5 * gx * l); skin[o * 4 + 1] = round(127.5 - 127.5 * gz * l); skin[o * 4 + 2] = round(255 * l); skin[o * 4 + 3] = 255; }
  // how much nearer than they are steep places count, a number every eight metres
  const w8 = W / 8, h8 = H / 8, raw = new Float32Array(w8 * h8), near = new Float32Array(w8 * h8); for (let k = 0; k < h8; k++) for (let i = 0; i < w8; i++) { let s = 0; for (let q = 0; q < 8; q++) for (let p = 0; p < 8; p++) s += 255 / skin[((k * 8 + q) * W + i * 8 + p) * 4 + 2]; raw[k * w8 + i] = clamp(s / 64, 0.9, 1.9); } for (let k = 0; k < h8; k++) for (let i = 0; i < w8; i++) { let s = 0, c = 0; for (let q = -2; q < 3; q++) for (let p = -2; p < 3; p++) { const a = clamp(i + p, 0, w8 - 1), b = clamp(k + q, 0, h8 - 1), g = (3 - Math.abs(p)) * (3 - Math.abs(q)); s += raw[b * w8 + a] * g; c += g; } near[k * w8 + i] = s / c; }
  // for every patch: lowest and highest place, how near it may count, and whether any of it is ours
  const at = []; let total = 0; for (let l = 0; l < LEVELS; l++) { at.push(total); total += (W / FINE >> l) * (H / FINE >> l); } const lo = new Float32Array(total), hi = new Float32Array(total), close = new Float32Array(total), ours = new Uint8Array(total);
  for (let k = 0; k < H / FINE; k++) for (let i = 0; i < W / FINE; i++) { let a = 1e9, b = -1e9, s = 0, r = -99; for (let q = -2; q <= FINE + 1; q++) for (let p = -2; p <= FINE + 1; p++) { const v = h[clamp(k * FINE + q, 0, H - 1) * W + clamp(i * FINE + p, 0, W - 1)]; a = min(a, v); b = max(b, v); } for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) s = max(s, near[clamp((k >> 1) + q, 0, h8 - 1) * w8 + clamp((i >> 1) + p, 0, w8 - 1)]); for (let q = 0; q < 2; q++) for (let p = 0; p < 2; p++) r = max(r, edge[(k * 2 + q) * W / 2 + i * 2 + p] / 4); const o = k * (W / FINE) + i; lo[o] = a - 3; hi[o] = b + 3.5; close[o] = s; ours[o] = r > -22 ? 1 : 0; }
  for (let l = 1; l < LEVELS; l++) { const w = W / FINE >> l, v = H / FINE >> l, w1 = w * 2; for (let k = 0; k < v; k++) for (let i = 0; i < w; i++) { const o = at[l] + k * w + i, c = [0, 1, w1, w1 + 1].map(j => at[l - 1] + k * 2 * w1 + i * 2 + j); lo[o] = min(...c.map(j => lo[j])); hi[o] = max(...c.map(j => hi[j])); close[o] = max(...c.map(j => close[j])); ours[o] = c.some(j => ours[j]) ? 1 : 0; } }
  const im = await createImageBitmap(new Blob([d.cover], { type: 'image/avif' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), pen = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true }); pen.drawImage(im, 0, 0); const cover = new Uint8Array(pen.getImageData(0, 0, W, H).data.buffer), beach = shore(h), curve = spline(h, W, H);
  return { curve, edge, skin, cover, near: Uint8Array.from(near, v => round(v * 100)), at, lo, hi, close, ours, shore: beach, brush: bushes({ inside: (x, z) => inside(edge, x, z), height: (x, z) => height(curve, x, z) }, cover) };
}
export const buffers = o => { const all = new Set(), go = v => { if (ArrayBuffer.isView(v)) all.add(v.buffer); else if (v && typeof v === 'object') Object.values(v).forEach(go); }; go(o); return [...all]; };
