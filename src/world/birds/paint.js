// The colours of the feathers, one function per kind. Each feather gets two colours and `red`: a body feather or covert wears the second colour on every bird whose own amount of red (0 … 1, look.js) is above that number, so no two birds of a flock have the same mask. A quill wears the first colour above and the second below.
//   PAINT.parrot(body) → { coat(…), quill(…), covert(…), leg(…) }, each → { a, b, red, lift, vane }
import { inHead, rot, turnX } from './rig.js';

const { hypot, exp, min, max, sin, cos, floor } = Math, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k) => a.map(v => v * k), clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const h3 = (x, y, z) => { let h = Math.imul(x, 0x9E3779B1) ^ Math.imul(y, 0x85EBCA77) ^ Math.imul(z, 0xC2B2AE3D); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
// Soft patches in space, 0 … 1.
function patches(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j), w = s(z - k); let r = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += h3(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return r; }

export const PAINT = {
  parrot(B) {
    const G = { crown: [0.142, 0.236, 0.017], back: [0.092, 0.156, 0.013], breast: [0.158, 0.224, 0.023], belly: [0.188, 0.245, 0.032], rump: [0.108, 0.184, 0.015], wing: [0.080, 0.142, 0.013] }, RED = [0.560, 0.016, 0.010], ORANGE = [0.600, 0.140, 0.014], MAROON = [0.085, 0.007, 0.010], GOLD = [0.300, 0.250, 0.055], OLIVE = [0.200, 0.215, 0.040], q = turnX([], [0, 0, 0, 1], B.R.bow), eye = B.K.head.eye, seen = p => { const r = rot([], q, p[0] - B.K.head.at[0], p[1] - B.K.head.at[1], p[2] - B.K.head.at[2]); return [r[0], r[1] - eye[1], r[2] - eye[2]]; }; // in the head's own directions, from the height of the eyes
    void inHead; const vary = (c, rnd, k = 0.16) => { const m = 1 + (rnd() - 0.5) * 2 * k, t = (rnd() - 0.5) * k * 0.8; return [c[0] * m * (1 + t), c[1] * m, c[2] * m * (1 - t)]; };
    return {
      coat(B, p, u, a, rnd, f) {
        const s = sin(a), far = B.end - u, up = step(-0.25, 0.55, s); let c = mixc(mixc(G.breast, G.belly, step(70, 120, far)), mixc(G.back, G.rump, step(110, 150, far)), up); c = mixc(mixc(G.crown, G.breast, step(0, -0.8, s) * 0.5), c, step(28, 62, far)); let red = 1.2, b = RED, lift = 1; const spot = patches(p[0] / 5 + 9, p[1] / 5 + 3, p[2] / 5 + 7), n = patches(p[0] / 3.1, p[1] / 3.1, p[2] / 3.1);
        if (far < 80) { // the mask, and flecks of it on neck and nape
          const [, y, z] = seen(p), e = hypot((y + 8) / 21, (z - 8) / 27); red = (e - 0.70) / 0.75 + (n - 0.5) * 0.42 + (rnd() - 0.5) * 0.12; if (red > 0.5 && e < 2.5 && spot > 0.66) red = min(red, 0.30 + 1.3 * (0.86 - spot) + 0.16 * (e - 1) + 0.25 * rnd()); b = mixc(RED, ORANGE, clamp(step(0.92, 1.35, e) * 0.8 * rnd() + (spot > 0.66 && e > 1.1 ? 0.35 * rnd() : 0), 0, 1)); const front = step(12.5, 18, z) * step(-15, -11, y) * step(-4.5, -8.5, y); if (front > rnd()) { b = mixc(RED, MAROON, 0.55 + 0.45 * rnd()); red = 0; } if (y < -21 && z > -14) { b = mixc(b, MAROON, 0.45 * rnd()); red += 0.25; } lift = far < 26 ? 0.7 : 1; }
        const even = 0.07 + 0.07 * step(60, 110, far); return { a: vary(c, rnd, even), b: vary(b, rnd, 0.10), red: clamp(red, 0, 0.985), lift: lift * (s < -0.3 ? 1.15 : 1) };
      },
      quill(q, rnd) { const t = q.what === 'p' ? q.i / 9 : 0, top = q.what === 'r' ? [0.072, 0.158, 0.020] : q.what === 'a' ? [0.045, 0.110, 0.022] : q.what === 'p' ? mixc([0.052, 0.125, 0.020], [0.036, 0.095, 0.026], t) : [0.068, 0.140, 0.016], under = q.what === 'r' ? [0.270, 0.225, 0.060] : q.what === 'p' ? mixc(GOLD, OLIVE, t * 0.5) : GOLD; return { a: vary(top, rnd, 0.08), b: vary(under, rnd, 0.08), red: 0 }; },
      covert(r, t, x, l, rnd) {
        const id = r.id, edge = step(0.55, 1.0, l), wrist = step(0.55, 1.0, x); let c = G.wing, red = 1.2; if (id === 'scapular') c = mixc(G.wing, G.back, 0.6); if (id === 'primary') c = [0.045, 0.115, 0.022]; if (id === 'rump') c = G.rump; if (id === 'vent') c = mixc(G.belly, G.rump, 0.45 + 0.55 * step(0.18, 0.42, Math.abs(t - 0.5))); if (id === 'lesser') { c = mixc(G.wing, G.crown, 0.18); red = 1.15 - 0.55 * edge * wrist + 0.4 * rnd() - 0.2 * edge; } if (id === 'margin') { c = mixc(G.wing, G.crown, 0.3); red = 0.62 - 0.62 * wrist + 0.30 * rnd() - (r.ahead > 1 ? 0.25 : 0) - (x > 1 ? 0.2 : 0); }
        if (id === 'under-greater' || id === 'under-primary') c = mixc(OLIVE, mixc(GOLD, G.crown, 0.7), 0.4); if (id === 'under-median') { c = mixc(OLIVE, G.crown, 0.5); red = 0.45 + 0.6 * rnd(); } if (id === 'under-lesser') { c = mixc(G.crown, GOLD, 0.3); red = 0.10 + 0.35 * rnd() - 0.2 * edge; } if (id === 'under-hand') { c = mixc(G.crown, OLIVE, 0.5); red = 0.15 + 0.5 * rnd(); } if (id === 'under-margin') { c = G.crown; red = 0.1 * rnd(); } if (id === 'axillary') { c = mixc(G.crown, G.belly, 0.5); red = 0.75 + 0.5 * rnd(); }
        return { a: vary(c, rnd, 0.12), b: vary(rnd() < 0.2 ? mixc(RED, ORANGE, 0.6) : RED, rnd, 0.12), red: clamp(red, 0, 0.985) };
      },
      leg(t, a, m, rnd) { return { a: vary(mixc(G.belly, G.crown, 0.4), rnd), b: vary(RED, rnd), red: clamp(0.35 + 1.1 * rnd() + (t < 0.6 ? 0.2 : 0), 0, 0.985) }; },
    };
    void exp; void max; void cos; void dim;
  },
};
