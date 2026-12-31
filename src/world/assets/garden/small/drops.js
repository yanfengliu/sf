// Dew on a mophead: where every drop sits, how large it is, and what a drop makes of the sun's light. Pure numbers, no three.js.
// Water draws itself up into the shape with the smallest skin, so a drop is a ball, flattened by its own weight and cut off where it stands on the petal. Large ones have swallowed what lay round them and stand in a bare ring; small ones line up along the veins and the rim.
// Lengths of a drop are its own radius a; z stands on the petal, z = 0 is the petal.
import { FOOT, HALF, LONG, flowers, outline, spot } from './petal.js';
import { SPAN, X0, Y0, picture } from './veins.js';
import { dot, norm, rng } from '../math.js';

const { sin, cos, sqrt, min, max, abs, floor, round, hypot, exp, PI } = Math, sat = x => max(0, min(1, x)), smooth = (a, b, x) => { const t = sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const WATER = 1.333, MIDDLE = 0.22, TALL = 0.90; // how much slower light is in water; height of the middle of a drop over the petal, and half its height, both in radii
export const fresnel = (c, from, to) => { let s = from / to; s = s * s * (1 - c * c); if (s >= 1) return 1; const q = sqrt(1 - s), a = (from * c - to * q) / (from * c + to * q), b = (from * q - to * c) / (from * q + to * c); return 0.5 * (a * a + b * b); };
export const refract = (d, n, k) => { const c = -dot(d, n), s = k * k * (1 - c * c); if (s >= 1) return null; const w = k * c - sqrt(1 - s); return [k * d[0] + w * n[0], k * d[1] + w * n[1], k * d[2] + w * n[2]]; };

// ---- The light that comes through a drop. For sixteen heights of the sun a picture of the petal under it and behind it: how much sunlight arrives at each spot, 1 being what a face turned to the sun gets. x runs away from the sun.
export const GLOW = { w: 192, h: 96, n: 16, x0: -1.5, x1: 4.5, y: 1.5, most: 16, low: 88 * PI / 180 }; // most: the brightest that can be kept; low: the sun of the last picture stands so far from straight above
// One ray of the sun through the drop. sun: way to it, p: a place outside on its line. hit(x, y, share) is told where it comes down.
export function through(sun, p, hit, z0 = MIDDLE, c = TALL) {
  let d = sun.map(x => -x), w = 1, x = p; const into = q => [q[0], q[1], (q[2] - z0) / c], away = v => [v[0], v[1], v[2] / c], normal = q => norm([q[0], q[1], (q[2] - z0) / c / c]);
  { const s = into(x), e = away(d), a = dot(e, e), b = dot(s, e), h = b * b - a * (dot(s, s) - 1); if (h <= 0) return false; const t = (-b - sqrt(h)) / a; x = [x[0] + d[0] * t, x[1] + d[1] * t, x[2] + d[2] * t]; if (x[2] <= 0) return false; const n = normal(x), f = fresnel(-dot(d, n), 1, WATER); w *= 1 - f; d = refract(d, n, 1 / WATER); }
  for (let k = 0; k < 4 && w > 0.03; k++) {
    const s = into(x), e = away(d), far = -2 * dot(s, e) / dot(e, e), low = d[2] < 0 ? -x[2] / d[2] : 1e9; if (low < far) { hit(x[0] + d[0] * low, x[1] + d[1] * low, w); return true; }
    x = [x[0] + d[0] * far, x[1] + d[1] * far, x[2] + d[2] * far]; const n = normal(x), f = fresnel(dot(d, n), WATER, 1), o = f < 1 ? refract(d, n.map(q => -q), WATER) : null; if (o && o[2] < -1e-3) { const t = -x[2] / o[2]; hit(x[0] + o[0] * t, x[1] + o[1] * t, w * (1 - f)); } w *= f; const q = 2 * dot(d, n); d = d.map((v, i) => v - q * n[i]);
  } return true;
}
// The way to the sun in picture k
export const sunOf = k => { const a = k / (GLOW.n - 1) * GLOW.low; return [-sin(a), 0, cos(a)]; };
export function glow(rays = 300) {
  const { w: W, h: H, n: N, x0, x1, y: Y, most } = GLOW, kx = W / (x1 - x0), ky = H / 2 / Y, out = new Uint8Array(W * H * N), E = new Float32Array(W * H), r = rng(5), step = 2.1 / rays, share = step * step * kx * ky; for (let k = 0; k < N; k++) {
    E.fill(0); const L = sunOf(k), e = [L[2], 0, -L[0]], put = (x, y, s) => { const fx = (x - x0) * kx - 0.5, fy = (y + Y) * ky - 0.5, i = floor(fx), j = floor(fy), u = fx - i, v = fy - j; for (const [a, b, f] of [[i, j, (1 - u) * (1 - v)], [i + 1, j, u * (1 - v)], [i, j + 1, (1 - u) * v], [i + 1, j + 1, u * v]]) if (a >= 0 && b >= 0 && a < W && b < H) E[b * W + a] += s * f; };
    for (let j = 0; j < rays / 2; j++) for (let i = 0; i < rays; i++) { const u = (i + r()) * step - 1.05, v = (j + r()) * step, p = [e[0] * u + L[0] * 6, v, MIDDLE + e[2] * u + L[2] * 6]; through(L, p, (x, y, s) => { put(x, y, s * share); put(x, -y, s * share); }); }
    for (let i = 0; i < E.length; i++) out[k * W * H + i] = round(255 * sqrt(min(1, E[i] / most)));
  } return out;
}

// ---- Where the drops of head c sit. Largest first, so that a head further away draws only the first ones. NUMBERS a drop:
//   place on the head (its radius is 1), radius in metres; normal there, daylight; the petal's long axis, 0 lying or 1 hanging; x and y on the petal in its own lengths, millimetres to its rim, chance number; petal 0 to 3, flower, hue, which picture of veins; the spot where its flower's stalk gives way, length of the petal
export const NUMBERS = 24, HEAD = 0.1; // HEAD: metres to one length of a head
const open = p => { const c = p[1] / (hypot(...p) || 1), out = hypot(p[0], p[1] / (c > 0 ? 0.80 : 0.52), p[2]); return smooth(0.62, 1.06, out) * (0.62 + 0.38 * smooth(-0.35, 0.35, c)); }; // as in ./flower.js
export function beads(c, share = 1) {
  const r = rng(c * 71 + 29), out = [], size = 192, veins = [0, 1, 2, 3].map(l => picture(l, size)), dry = (l, x, y) => { const i = min(size - 1, max(0, floor((x - X0) / SPAN * size))), j = min(size - 1, max(0, floor((y - Y0) / SPAN * size))); return veins[l][(j * size + i) * 2] / 255; }, some = m => { let n = 0, q = exp(-m), s = r(); while (s > q && n < 400) { n++; s *= r(); } return n; };
  for (const f of flowers(c).flowers) for (const p of f.petals) {
    const mm = f.s * HEAD * 1000, mid = spot(p, 0, 0.6), sky = smooth(0.30, 0.85, open(mid.p)) * sat(0.45 + 0.75 * mid.n[1]), wet = sky * (0.55 + 0.9 * r()), layer = (p.k + f.i) % 4, own = [], long = norm([p.m[3], p.m[4], p.m[5]]);
    const rim = (x, y) => { const v = (y - FOOT) / LONG; if (v < 0.02 || v > 0.985) return -1; let d = min((1 - v) * LONG, HALF * outline(v, p.c) - abs(x)); for (const e of [-0.06, 0.06]) { const w = v + e; if (w < 1) d = min(d, hypot(HALF * outline(min(1, max(0, w)), p.c) - abs(x), e * LONG)); } return d * mm; };
    const put = (x, y, a, gap, hang = 0) => { const k = rim(x, y); if (!hang && k < a * 0.8) return false; for (const o of own) if (hypot(o.x - x, o.y - y) * mm < (o.a + a) * 1.04 + (o.a > 0.35 ? gap * o.a : 0)) return false; own.push({ x, y, a, k, hang }); return true; };
    const place = (a, gap, tries, like) => { let best = null; for (let i = 0; i < tries; i++) { const v = 0.06 + 0.92 * r(), y = FOOT + LONG * v, x = (r() * 2 - 1) * HALF * outline(v, p.c), s = like(x, y, v) + 0.35 * r(); if (!best || s > best.s) best = { x, y, s }; } return best && put(best.x, best.y, a, gap); };
    // one that hangs from the tip of a petal that points down
    if (long[1] < -0.30 && r() < 0.55 * wet + 0.12 && open(spot(p, 0, 0.98).p) > 0.5) put(0, FOOT + LONG * 0.985, 0.75 + 0.55 * r(), 0.3, 1);
    for (let i = some(1.7 * wet); i > 0; i--) place(0.42 + 1.0 * r() ** 1.7, 0.35, 5, (x, y, v) => 0.5 * exp(-x * x / 0.02) + 0.4 * smooth(0.6, 0.95, v));
    for (let i = some(7 * wet * share); i > 0; i--) place(0.13 + 0.26 * r() ** 2, 0.45, 5, (x, y) => 0.8 * (1 - dry(layer, x, y)));
    for (let i = some(46 * wet * share); i > 0; i--) place(0.035 + 0.085 * r() ** 2, 0.55, 4, (x, y) => 0.7 * (1 - dry(layer, x, y)) + 0.6 * exp(-max(0, rim(x, y)) / 0.8));
    for (const o of own) { const v = (o.y - FOOT) / LONG, u = o.x / max(0.02, HALF * outline(v, p.c)), q = spot(p, max(-1, min(1, u)), v), light = max(f.low * (0.66 + 0.34 * smooth(0, 0.4, v)), 0.25) * (0.55 + 0.45 * open(q.p)); out.push([...q.p, o.a / 1000, ...q.n, light, ...long, o.hang, o.x, o.y, max(0, o.k), r(), p.k, f.i, f.h, layer, ...f.pivot, f.s]); }
  }
  out.sort((a, b) => b[3] - a[3]); const D = new Float32Array(out.length * NUMBERS); out.forEach((o, i) => D.set(o, i * NUMBERS)); return D;
}
