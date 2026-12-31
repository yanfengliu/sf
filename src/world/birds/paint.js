// The colours of the feathers, one function per kind. Each feather gets two colours and `red`: a body feather or covert wears the second colour on every bird whose own amount of red (0 … 1, look.js) is above that number, so no two birds of a flock have the same mask. A quill wears the first colour above and the second below.
//   PAINT.parrot(body) → { coat(…), quill(…), covert(…), leg(…) }, each → { a, b, red, lift, vane }
import { inHead, rot, turnX } from './rig.js';

const { hypot, exp, min, max, sin, cos, floor } = Math, mixc = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), dim = (a, k) => a.map(v => v * k), clamp = (v, a, b) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const h3 = (x, y, z) => { let h = Math.imul(x, 0x9E3779B1) ^ Math.imul(y, 0x85EBCA77) ^ Math.imul(z, 0xC2B2AE3D); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
// Soft patches in space, 0 … 1.
function patches(x, y, z) { const i = floor(x), j = floor(y), k = floor(z), s = v => v * v * (3 - 2 * v), u = s(x - i), v = s(y - j), w = s(z - k); let r = 0; for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let c = 0; c < 2; c++) r += h3(i + a, j + b, k + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); return r; }

// What is drawn on a quill of other birds than the parrot (look.js, marks), kept in the place where body feathers have their `red`. tip: how many millimetres of its tip are white; black: where its black end begins, as a share of its length; spot: a white window in the black
const TIPS = [0, 4, 7, 10, 13, 17, 22, 28], marks = ({ tip = 0, black = 0, spot = false }) => (TIPS.reduce((b, v, i) => Math.abs(v - tip) < Math.abs(TIPS[b] - tip) ? i : b, 0) + 8 * clamp(Math.round(black * 16), 0, 15) + (spot ? 128 : 0)) / 1024;

export const PAINT = {
  parrot(B) {
    const G = { crown: [0.142, 0.236, 0.017], back: [0.092, 0.156, 0.013], breast: [0.158, 0.224, 0.023], belly: [0.188, 0.245, 0.032], rump: [0.108, 0.184, 0.015], wing: [0.080, 0.142, 0.013] }, RED = [0.560, 0.016, 0.010], CRIMSON = [0.420, 0.009, 0.012], FLAME = [0.640, 0.062, 0.010], SALMON = [0.640, 0.105, 0.062], ORANGE = [0.600, 0.140, 0.014], MAROON = [0.085, 0.007, 0.010], GOLD = [0.300, 0.250, 0.055], OLIVE = [0.200, 0.215, 0.040], q = turnX([], [0, 0, 0, 1], B.R.bow), eye = B.K.head.eye, seen = p => { const r = rot([], q, p[0] - B.K.head.at[0], p[1] - B.K.head.at[1], p[2] - B.K.head.at[2]); return [r[0], r[1] - eye[1], r[2] - eye[2]]; }; // in the head's own directions, from the height of the eyes
    void inHead; const vary = (c, rnd, k = 0.16) => { const m = 1 + (rnd() - 0.5) * 2 * k, t = (rnd() - 0.5) * k * 0.8; return [c[0] * m * (1 + t), c[1] * m, c[2] * m * (1 - t)]; };
    return {
      coat(B, p, u, a, rnd, f) {
        const s = sin(a), far = B.end - u, up = step(-0.25, 0.55, s); let c = mixc(mixc(G.breast, G.belly, step(70, 120, far)), mixc(G.back, G.rump, step(110, 150, far)), up); c = mixc(mixc(G.crown, G.breast, step(0, -0.8, s) * 0.5), c, step(28, 62, far)); let red = 1.2, b = RED, lift = 1; const spot = patches(p[0] / 5 + 9, p[1] / 5 + 3, p[2] / 5 + 7), n = patches(p[0] / 3.1, p[1] / 3.1, p[2] / 3.1);
        if (far < 80) { // the mask, and flecks of it on neck and nape
          const [, y, z] = seen(p), e = hypot((y + 8) / 21, (z - 8) / 27); red = (e - 0.70) / 0.75 + (n - 0.5) * 0.42 + (rnd() - 0.5) * 0.12; if (red > 0.5 && e < 2.5 && spot > 0.66) red = min(red, 0.30 + 1.3 * (0.86 - spot) + 0.16 * (e - 1) + 0.25 * rnd()); const kind_ = rnd(), much = rnd(); b = kind_ < 0.46 ? mixc(RED, CRIMSON, much) : kind_ < 0.90 ? mixc(RED, FLAME, much) : mixc(RED, SALMON, 0.25 + 0.6 * much); /* no two of them alike: from crimson through scarlet to flame, and worn ones paler */ b = mixc(b, ORANGE, clamp(step(0.92, 1.35, e) * 0.8 * rnd() + (spot > 0.66 && e > 1.1 ? 0.35 * rnd() : 0), 0, 1)); const front = step(12.5, 18, z) * step(-15, -11, y) * step(-4.5, -8.5, y); if (front > rnd()) { b = mixc(b, MAROON, 0.35 + 0.55 * rnd()); red = 0; } if (y < -21 && z > -14) { b = mixc(b, MAROON, 0.45 * rnd()); red += 0.25; } lift = far < 26 ? 0.7 : 1; }
        const even = 0.07 + 0.07 * step(60, 110, far); return { a: vary(c, rnd, even), b: vary(b, rnd, far < 40 ? 0.22 : 0.12), red: clamp(red, 0, 0.985), lift: lift * (s < -0.3 ? 1.15 : 1) };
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
  // Silver-grey above, every feather with a pale middle and dark edges, brownish black below; white face, straw-coloured crown, the neck dark chestnut or, on birds that have done with breeding, white: here that is what `red` decides.
  pelican(B) {
    const SILVER = [0.300, 0.298, 0.292], GREY = [0.205, 0.198, 0.190], DARK = [0.070, 0.057, 0.048], BLACK = [0.024, 0.021, 0.019], WHITE = [0.640, 0.610, 0.540], STRAW = [0.600, 0.470, 0.200], NUT = [0.060, 0.026, 0.016], vary = (c, rnd, k = 0.14) => { const m = 1 + (rnd() - 0.5) * 2 * k; return c.map(v => v * m); };
    return {
      coat(B, p, u, a, rnd) {
        const s = sin(a), far = B.end - u, up = step(-0.35, 0.45, s), n = patches(p[0] / 23, p[1] / 23, p[2] / 23); let c = mixc(mixc(DARK, GREY, 0.25 * n), mixc(GREY, SILVER, 0.6 * n), up), b = c, red = 1.2;
        if (far < 470) { const face = step(100, 60, far), nape = step(-0.75, 0.15, s + 0.25 * (n - 0.5)), low = step(330, 460, far + 40 * (n - 0.5)); c = mixc(mixc(WHITE, NUT, nape), mixc(WHITE, STRAW, 0.75 * step(0.1, 0.8, s)), face); b = mixc(WHITE, STRAW, face * 0.75 * step(0.1, 0.8, s)); const body = mixc(DARK, GREY, up); c = mixc(c, body, low); b = mixc(b, body, low); red = 0.50 + 0.36 * (patches(p[0] / 40 + 3, p[1] / 30 + 5, p[2] / 40 + 1) - 0.5) + 0.07 * (rnd() - 0.5); }
        return { a: vary(c, rnd, 0.10), b: vary(b, rnd, 0.08), red: clamp(red, 0, 0.985), lift: 1, core: mixc(c, b, 0.4) };
      },
      quill(q, rnd) { const t = q.what === 'p' ? q.i / 9 : 0, top = q.what === 'r' ? [0.115, 0.110, 0.104] : q.what === 'p' ? mixc([0.032, 0.029, 0.027], BLACK, t) : q.what === 'a' ? BLACK : q.what === 't' ? mixc([0.115, 0.108, 0.101], [0.240, 0.235, 0.228], q.i / 8) : mixc([0.056, 0.050, 0.046], [0.108, 0.101, 0.094], step(0.45, 1, q.i / 21)), under = q.what === 'r' ? [0.150, 0.142, 0.134] : q.what === 'p' ? mixc([0.095, 0.088, 0.082], [0.060, 0.055, 0.052], t) : [0.125, 0.117, 0.109]; return { a: vary(top, rnd, 0.10), b: vary(under, rnd, 0.08), red: 0 }; },
      covert(r, t, x, l, rnd) {
        const id = r.id; let c = SILVER; if (id === 'scapular') c = mixc(GREY, SILVER, 0.55); if (id === 'primary' || id === 'hand' || id === 'lesser' && x > 1) c = mixc([0.090, 0.084, 0.079], [0.038, 0.034, 0.031], step(1.0, 1.35, x)); if (id === 'greater') c = [0.270, 0.268, 0.262]; if (id === 'margin') c = x > 1 ? [0.055, 0.049, 0.045] : [0.215, 0.206, 0.196]; if (id === 'rump') c = GREY; if (id === 'vent') c = mixc(DARK, GREY, 0.5);
        if (id === 'under-greater') c = [0.190, 0.182, 0.172]; if (id === 'under-primary') c = [0.120, 0.113, 0.106]; if (id === 'under-median') c = [0.150, 0.138, 0.126]; if (id === 'under-lesser' || id === 'under-hand') c = [0.085, 0.074, 0.065]; if (id === 'under-margin') c = [0.075, 0.064, 0.056]; if (id === 'axillary') c = [0.110, 0.099, 0.089];
        return { a: vary(c, rnd, 0.13), b: vary(c, rnd, 0.13), red: 0.985 };
      },
      leg(t, a, m, rnd) { return { a: vary(DARK, rnd), b: vary(DARK, rnd), red: 0.985 }; },
    };
  },
  // White; back and wings slate above, white below; black wing tips with white ends. Young birds are brown all over: `red` above 0.75 or so, those a little below it have brown tips to their feathers.
  gull(B) {
    const WHITE = [0.735, 0.725, 0.705], SLATE = [0.098, 0.102, 0.113], BROWN = [0.150, 0.113, 0.084], SOOT = [0.080, 0.060, 0.046], vary = (c, rnd, k = 0.05) => { const m = 1 + (rnd() - 0.5) * 2 * k; return c.map(v => v * m); }, young = (rnd, k = 0) => ({ b: vary(mixc(BROWN, SOOT, clamp(k + 0.5 * rnd(), 0, 1)), rnd, 0.14), red: clamp(0.75 + 0.05 * (rnd() - 0.5), 0, 0.97) });
    return {
      coat(B, p, u, a, rnd) { const s = sin(a), far = B.end - u, back = step(0.42, 0.62, s + 0.04 * (rnd() - 0.5)) * step(128, 142, far + 6 * (rnd() - 0.5)) * step(-92, -78, p[2]); return { a: vary(back > 0.5 ? SLATE.map(v => v * 1.35) /* as light as the wing beside it, whose feathers lie flatter */ : WHITE, rnd, 0.03), ...young(rnd, 0.5 * back), lift: 1 }; },
      quill(q, rnd) {
        const p = q.what === 'p', t = q.i, top = q.what === 'r' ? WHITE : q.what === 'a' ? [0.050, 0.050, 0.054] : SLATE, under = q.what === 'r' ? WHITE : p ? mixc([0.46, 0.46, 0.465], [0.36, 0.36, 0.37], t / 9) : [0.360, 0.363, 0.375];
        return { a: vary(top, rnd, 0.03), b: vary(under, rnd, 0.03), red: q.what === 'r' ? 0 : q.what === 'a' ? 0 : q.what === 't' ? marks({ tip: 28 }) : p ? marks({ tip: t > 8 ? 7 : t > 6 ? 10 : t > 4 ? 13 : 22, black: t > 3 ? 0.88 - 0.10 * (t - 4) : 0, spot: t === 9 }) : marks({ tip: 22 }) };
      },
      covert(r, t, x, l, rnd) { const id = r.id, c = r.under || id === 'axillary' || id === 'rump' || id === 'vent' || id === 'edge' ? WHITE : id === 'primary' && x > 1.6 ? [0.060, 0.061, 0.067] : SLATE; return { a: vary(c, rnd, 0.03), ...young(rnd, r.under ? 0 : 0.4) }; },
      leg(t, a, m, rnd) { return { a: vary(WHITE, rnd), ...young(rnd) }; },
    };
  },
  // Blue-grey, darker on head and breast, two black bars on the wing, a black band before the end of the tail; the neck shines. `red` is here how dark a bird is: below 0.3 the plain wild kind, above that more and more small wing feathers are black (chequered), above 0.9 all of it.
  pigeon(B) {
    const BLUE = [0.250, 0.266, 0.300], SLATE = [0.074, 0.080, 0.095], GREEN = [0.030, 0.132, 0.080], PURPLE = [0.142, 0.040, 0.118], WINE = [0.118, 0.098, 0.118], BELLY = [0.190, 0.202, 0.226], BLACK = [0.020, 0.020, 0.024], SOOT = [0.036, 0.037, 0.044], PALE = [0.450, 0.455, 0.470], vary = (c, rnd, k = 0.05) => { const m = 1 + (rnd() - 0.5) * 2 * k; return c.map(v => v * m); };
    return {
      coat(B, p, u, a, rnd) {
        const s = sin(a), far = B.end - u, up = step(-0.35, 0.45, s), n = patches(p[0] / 9 + 2, p[1] / 9 + 5, p[2] / 9 + 1); let c = mixc(mixc(WINE, BELLY, step(100, 165, far)), BLUE, up * step(92, 128, far + 12 * (n - 0.5))); c = mixc(SLATE, c, step(66, 112, far + 14 * (n - 0.5) - 10 * s)); const throat = step(30, 40, far + 8 * (n - 0.5)) * step(104, 84, far + 12 * (n - 0.5) + 8 * s), gloss = throat > 0.5; if (gloss) c = mixc(GREEN, PURPLE, step(62, 78, far + 16 * (n - 0.5) + 6 * (rnd() - 0.5)));
        if (p[2] < -48 && s > 0.1) c = mixc(c, PALE, step(-48, -60, p[2]) * 0.8); /* a pale rump */ return { a: vary(c, rnd, 0.06), b: vary(gloss ? c.map(v => v * 0.8) : SOOT, rnd, 0.10), red: clamp(0.88 + 0.05 * (rnd() - 0.5), 0, 0.97), lift: 1, gloss };
      },
      quill(q, rnd) {
        const p = q.what === 'p', t = q.i, top = q.what === 'r' ? [0.150, 0.160, 0.184] : q.what === 'a' ? [0.090, 0.090, 0.100] : p ? mixc([0.150, 0.150, 0.160], [0.082, 0.080, 0.086], t / 9) : [0.235, 0.248, 0.278], under = q.what === 'r' ? [0.200, 0.205, 0.220] : [0.330, 0.336, 0.355];
        return { a: vary(top, rnd, 0.04), b: vary(under, rnd, 0.04), red: q.what === 'r' ? marks({ tip: 4, black: 0.76 }) : q.what === 'a' ? 0 : q.what === 't' ? marks({ tip: 4, black: 0.76 }) : p ? marks({ black: t < 3 ? 0.88 : 0.94 }) : marks({ tip: 4, black: t > 7 ? 0.70 : 0.76 }) };
      },
      covert(r, t, x, l, rnd) {
        const id = r.id, dark = { b: vary(BLACK, rnd, 0.2), red: clamp(0.30 + 0.62 * rnd(), 0, 0.97) }; let c = BLUE; if (id === 'greater') { dark.red = 0.9; dark.band = t < 0.84; /* every one of them has a black end: the front bar */ } if (id === 'primary') { c = [0.105, 0.105, 0.115]; dark.red = 0.90; } if (id === 'hand' || id === 'lesser' && x > 1) { c = [0.180, 0.186, 0.206]; dark.red = 0.90; } if (id === 'margin' || id === 'edge') { c = mixc(BLUE, SLATE, 0.18); dark.red = max(dark.red, 0.7); } if (id === 'scapular') { c = mixc(BLUE, SLATE, 0.10); }
        if (id === 'rump') { c = mixc([0.170, 0.180, 0.206], PALE, step(-82, -64, r.z)); dark.red = 0.88; } if (id === 'vent') { c = [0.170, 0.180, 0.205]; dark.red = 0.90; } if (r.under || id === 'axillary') { c = id === 'under-primary' ? [0.36, 0.365, 0.385] : PALE; dark.b = vary([0.12, 0.12, 0.13], rnd, 0.1); dark.red = 0.93; }
        return { a: vary(c, rnd, 0.05), ...dark };
      },
      leg(t, a, m, rnd) { return { a: vary(BELLY, rnd), b: vary(SOOT, rnd), red: 0.90 }; },
    };
  },
};
