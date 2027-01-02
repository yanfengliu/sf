// Floating docks and what stands on them, cut into square pieces: `far` is always drawn, `near` only when somebody is close.
// The deck rides half a metre over the water on black floats; piles are fixed and show the tide (material.js).
import { Geo, K, rand } from '../../../src/world/assets/waterfront/geo.js';
import { SEA, DECK } from './layout.js';
const CELL = 110;
const CONC = '#bab6ab', PLANK = '#8a7b69', RAIL = '#5b452f', FLOAT = '#222527', CORE = '#17191a', WEED = '#1f2a17', ALU = '#a6abad', WHITE = '#e3e1d9', IRON = '#2c3335';

export function buildDocks(L, ground) {
  const chunks = new Map(), r = rand(L.H.seed + 7), wood = L.H.wood, lamps = [];
  const at = (x, z) => { const i = Math.floor(x / CELL), j = Math.floor(z / CELL), k = i + ',' + j; let c = chunks.get(k); if (!c) chunks.set(k, c = { x: (i + 0.5) * CELL, z: (j + 0.5) * CELL, far: new Geo(4096), near: new Geo(8192) }); return c; };
  // A flat quad along a to b between the offsets s0 and s1 to the side (u runs across, v along).
  const strip = (g, a, b, s0, s1, y) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; g.q(a[0] + nx * s0, y, a[1] + nz * s0, a[0] + nx * s1, y, a[1] + nz * s1, b[0] + nx * s1, y, b[1] + nz * s1, b[0] + nx * s0, y, b[1] + nz * s0); };
  // A wall along a to b at side offset s, seen from the side sg; v is the height above the water.
  const wall = (g, a, b, s, y0, y1, sg) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * s, nz = (b[0] - a[0]) / l * s, A = [a[0] + nx, a[1] + nz], B = [b[0] + nx, b[1] + nz], [p, q] = sg > 0 ? [B, A] : [A, B]; g.q(p[0], y0, p[1], q[0], y0, q[1], q[0], y1, q[1], p[0], y1, p[1], 0, y0 - SEA); };
  const cap = (g, p, u, s, y0, y1) => { const nx = -u[1] * s, nz = u[0] * s; g.q(p[0] - nx, y0, p[1] - nz, p[0] + nx, y0, p[1] + nz, p[0] + nx, y1, p[1] + nz, p[0] - nx, y1, p[1] - nz, 0, y0 - SEA); };
  let seg = 0;
  for (const d of L.deck) {
    const { a, b, w, kind } = d, h = w / 2, c = at((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), F = c.far, N = c.near, ext = kind === 'walk' ? 0.16 : 0.02, l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const A = kind === 'walk' ? [a[0] - u[0] * ext, a[1] - u[1] * ext] : a, B = [b[0] + u[0] * ext, b[1] + u[1] * ext], y = DECK - (kind === 'walk' ? (seg++ % 2) * 0.003 : kind === 'finger' ? 0.006 : 0.009);
    F.use(wood ? PLANK : CONC, wood ? K.DECK : K.PAVE, 0.88, { aux: wood ? 0.16 : 0.5 }); /* not K.CONC: that wears a tide line, and a float rides with the tide */ strip(F, A, B, -h, h, y);
    F.use(RAIL, K.PLAIN, 0.8); for (const s of [1, -1]) wall(F, A, B, s * h, DECK - 0.14, y, s); cap(F, B, u, h, DECK - 0.14, y); cap(F, A, [-u[0], -u[1]], h, DECK - 0.14, y);
    F.use(CORE, K.HULL, 0.8, { aux: 0.9 }); for (const s of [1, -1]) wall(F, A, B, s * (h - 0.2), SEA - 0.2, DECK - 0.14, s); cap(F, B, u, h - 0.2, SEA - 0.2, DECK - 0.14); cap(F, A, [-u[0], -u[1]], h - 0.2, SEA - 0.2, DECK - 0.14);
    // close up: separate floats under the deck with a weed line where the water stands, a proud rubbing strake
    const n = Math.max(1, Math.round(l / 2.9)), step = l / n;
    for (let i = 0; i < n; i++) {
      const p = [a[0] + u[0] * (i * step + 0.16), a[1] + u[1] * (i * step + 0.16)], q = [a[0] + u[0] * ((i + 1) * step - 0.16), a[1] + u[1] * ((i + 1) * step - 0.16)];
      N.use(FLOAT, K.HULL, 0.55, { aux: 0.75 }); for (const s of [1, -1]) wall(N, p, q, s * (h - 0.09), SEA - 0.22, DECK - 0.135, s); cap(N, q, u, h - 0.09, SEA - 0.22, DECK - 0.135); cap(N, p, [-u[0], -u[1]], h - 0.09, SEA - 0.22, DECK - 0.135);
      N.use(WEED, K.PLAIN, 0.35); for (const s of [1, -1]) wall(N, p, q, s * (h - 0.084), SEA - 0.05, SEA + 0.035 + r() * 0.04, s);
    }
    N.use(RAIL, K.DECK, 0.75, { aux: 0.04 }); for (const s of [1, -1]) { wall(N, A, B, s * (h + 0.045), DECK - 0.11, DECK - 0.015, s); strip(N, A, B, Math.min(s * h, s * (h + 0.045)), Math.max(s * h, s * (h + 0.045)), DECK - 0.015); }
  }
  // Corner braces where a finger leaves its walk.
  for (const f of L.fingers) {
    const N = at(f.root[0], f.root[1]).near, nx = -f.dz, nz = f.dx;
    for (const s of [1, -1]) { const p = (along, side) => [f.root[0] + f.dx * along + nx * side * s, f.root[1] + f.dz * along + nz * side * s]; const [a, b, c] = [p(1.16, 0.46), p(1.16, 1.15), p(1.95, 0.46)], y = DECK - 0.012; N.use(wood ? PLANK : CONC, wood ? K.DECK : K.CONC, 0.88, { aux: wood ? 0.16 : 0 }); if (s > 0) N.t(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]); else N.t(a[0], y, a[1], c[0], y, c[1], b[0], y, b[1]); N.use(RAIL, K.PLAIN, 0.8); N.beam(b[0], y - 0.06, b[1], c[0], y - 0.06, c[1], 0.09, 0.12); }
  }
  // Guide piles with their white caps.
  for (const [x, z] of L.piles) {
    const c = at(x, z), top = SEA + 1.75 + r() * 0.55, rad = wood ? 0.17 + r() * 0.03 : 0.2;
    c.far.use(wood ? '#5f5140' : '#585a58', K.PILE, 0.85).cyl(x, SEA - 1.2, z, x, top, z, rad, rad * (wood ? 0.86 : 1), 8, 0);
    c.far.use('#dcd9cf', K.PLAIN, 0.6).cyl(x, top, z, x, top + 0.24, z, rad * 1.04, 0.015, 8, 1);
    c.near.use(IRON, K.METAL, 0.6, { aux: 0.5 }).cyl(x, DECK - 0.1, z, x, DECK + 0.04, z, rad + 0.055, rad + 0.055, 8, 2);
  }
  // Dock boxes, power posts, lamps, cleats.
  for (const [x, z, yaw, k] of L.boxes) { const N = at(x, z).near; N.push(x, DECK, z, yaw + (k - 0.5) * 0.08); N.use(k < 0.8 ? WHITE : '#c9c3b2', K.PLAIN, 0.4).box(-0.56, 0, -0.27, 0.56, 0.5, 0.27, 55); N.box(-0.58, 0.5, -0.29, 0.58, 0.6, 0.29, 63, 0.055); N.use(IRON, K.METAL, 0.5).box(-0.06, 0.44, -0.3, 0.06, 0.52, -0.286, 63); N.pop(); }
  for (const [x, z, yaw] of L.posts) { const N = at(x, z).near; N.push(x, DECK, z, yaw); N.use('#d7d5cc', K.PLAIN, 0.45).box(-0.09, 0, -0.09, 0.09, 0.86, 0.09, 55); N.use('#56636c', K.PLAIN, 0.4).box(-0.11, 0.86, -0.11, 0.11, 0.95, 0.11, 63, 0.03); N.use('#ffd79a', K.LIGHT, 0.3, { aux: 0.22 }).box(-0.092, 0.72, -0.094, 0.092, 0.81, 0.094, 51); N.use('#15181a', K.PLAIN, 0.4).box(-0.105, 0.38, -0.05, -0.09, 0.52, 0.05, 63); N.box(0.09, 0.38, -0.05, 0.105, 0.52, 0.05, 63); N.pop(); }
  for (const [x, z] of L.lamps) {
    const N = at(x, z).near; N.use(IRON, K.METAL, 0.5).cyl(x, DECK, z, x, DECK + 2.35, z, 0.05, 0.035, 8, 0); N.cyl(x, DECK, z, x, DECK + 0.08, z, 0.14, 0.14, 8, 2);
    N.use('#ffcf8a', K.LIGHT, 0.3, { aux: 0.5 }).cyl(x, DECK + 2.35, z, x, DECK + 2.6, z, 0.085, 0.11, 8, 1); N.use(IRON, K.METAL, 0.4).cyl(x, DECK + 2.6, z, x, DECK + 2.72, z, 0.17, 0.03, 8, 3); lamps.push([x, DECK + 2.47, z]);
  }
  const seen = new Set();
  for (const [x, z, yaw] of L.cleats) { const k = Math.round(x * 4) + ',' + Math.round(z * 4); if (seen.has(k)) continue; seen.add(k); const N = at(x, z).near; N.push(x, DECK, z, yaw); N.use('#8b9093', K.METAL, 0.35, { thin: 0.12 }).box(-0.035, 0, -0.07, 0.035, 0.06, 0.07, 55); N.cyl(0, 0.075, -0.17, 0, 0.075, 0.17, 0.024, 0.024, 6, 3); N.pop(); }
  // Gangways from the quay, each with a landing block and a locked gate.
  for (const g of L.gangways) {
    const [qx, qz] = g.q, [fx, fz] = g.foot, c = at(fx, fz), F = c.far, N = c.near, gy = Math.max(SEA + 1.2, Math.min(SEA + 4.5, ground(qx, qz) ?? SEA + 2)) + 0.04, fy = DECK + 0.16;
    const dx = fx - qx, dz = fz - qz, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, nx = -uz, nz = ux, yaw = Math.atan2(ux, uz), W = 0.72, P = (t, s, up = 0) => [qx + dx * t + nx * s, gy + (fy - gy) * t + up, qz + dz * t + nz * s];
    F.use(ALU, K.METAL, 0.55); F.q(...P(0, -W), ...P(0, W), ...P(1, W), ...P(1, -W)); F.use('#6d7274', K.METAL, 0.6); for (const s of [W, -W]) F.beam(...P(0, s, -0.05), ...P(1, s, -0.05), 0.08, 0.2);
    N.use('#5c6163', K.PLAIN, 0.6); for (let d = 0.25; d < l - 0.1; d += 0.34) N.beam(...P(d / l, -W + 0.06, 0.02), ...P(d / l, W - 0.06, 0.02), 0.05, 0.03);
    for (const s of [W, -W]) { N.use(ALU, K.METAL, 0.4).beam(...P(0.02, s, 1.05), ...P(0.98, s, 1.05), 0.06, 0.07); const posts = Math.max(2, Math.round(l / 1.35)); for (let i = 0; i <= posts; i++) { const t = 0.02 + 0.96 * i / posts; N.cyl(...P(t, s, 0), ...P(t, s, 1.05), 0.028, 0.028, 6, 0); if (i < posts) N.line(...P(t, s, i % 2 ? 1.02 : 0.05), ...P(t + 0.96 / posts, s, i % 2 ? 0.05 : 1.02), 0.018, 0.018, ALU, 0.5); N.line(...P(t, s, 0.55), ...P(Math.min(0.98, t + 0.96 / posts), s, 0.55), 0.012, 0.012, ALU, 0.5); } }
    for (const s of [0.5, -0.5]) { N.use(IRON, K.PLAIN, 0.7); const e = P(0.97, s); N.cyl(e[0] - nx * 0.09, DECK + 0.1, e[2] - nz * 0.09, e[0] + nx * 0.09, DECK + 0.1, e[2] + nz * 0.09, 0.1, 0.1, 10, 3); }
    F.push(qx, 0, qz, yaw); F.use('#8f8a80', K.CONC, 0.9).box(-1.2, SEA - 0.7, -0.9, 1.2, gy - 0.02, 0.12, 63); F.pop();
    // the gate: two posts, a barred door, wings of bars out to both sides and a hood over the lock
    N.push(qx, gy - 0.02, qz, yaw); N.use(IRON, K.METAL, 0.5); for (const x of [-0.78, 0.78, -2.35, 2.35]) N.box(x - 0.05, 0, -0.16, x + 0.05, Math.abs(x) > 1 ? 1.9 : 2.25, -0.06, 63);
    N.box(-0.8, 2.18, -0.16, 0.8, 2.28, -0.06, 63); N.box(-0.72, 0.12, -0.13, 0.72, 0.18, -0.09, 63); N.box(-0.72, 2.0, -0.13, 0.72, 2.06, -0.09, 63); N.box(-0.72, 1.02, -0.135, 0.72, 1.1, -0.085, 63);
    for (const s of [1, -1]) { N.box(Math.min(s * 0.82, s * 2.33), 1.72, -0.13, Math.max(s * 0.82, s * 2.33), 1.78, -0.09, 63); N.box(Math.min(s * 0.82, s * 2.33), 0.16, -0.13, Math.max(s * 0.82, s * 2.33), 0.22, -0.09, 63); }
    for (let x = -2.25; x < 2.3; x += 0.13) { if (Math.abs(Math.abs(x) - 0.78) < 0.09) continue; const top = Math.abs(x) < 0.76 ? 2.03 : 1.86; N.line(x, 0.14, -0.11, x, top, -0.11, 0.011, 0.011, IRON, 0.4); }
    N.use(WHITE, K.PLAIN, 0.5).box(-0.34, 1.45, -0.18, 0.34, 1.82, -0.15, 63); N.use('#254a6d', K.PLAIN, 0.5).box(-0.3, 1.7, -0.19, 0.3, 1.78, -0.182, 63); N.use(IRON, K.METAL).box(-0.34, 2.34, -0.42, 0.34, 2.38, 0.18, 63); N.pop();
  }
  return { chunks, lamps, at };
}

// The small stone light at the end of the Marina jetty: a tapered tower of old street cobbles, built 1931. Sizes are guesses from descriptions.
export function lighthouse(g, x, z, y) {
  const r = rand(1931), tones = ['#8d877b', '#9c958a', '#757068', '#a39a8a', '#837c70', '#6f6a63'];
  g.use('#6f6a63', K.CONC, 0.95).cyl(x, SEA - 1.6, z, x, y + 0.32, z, 2.05, 1.85, 18, 2);
  // The city's ground at the tip lies about at the water: a ring of broken stone keeps the light standing in the sea.
  for (let i = 0; i < 34; i++) { const a = i / 34 * 6.283 + r() * 0.2, d = 2.05 + r() * 1.5, k = 0.35 + r() * 0.45; g.push(x + Math.cos(a) * d, SEA - 0.1 + r() * 0.3 - (d - 2) * 0.12, z + Math.sin(a) * d, r() * 6.28, r() * 0.6 - 0.3, r() * 0.6 - 0.3, 1, 0.62, 0.8).use(tones[i % 6], K.CONC, 0.95).ball(0, 0, 0, k, 6).pop(); }
  let h = 0.32; for (let k = 0; h < 4.6; k++) {
    const hh = 0.27 + r() * 0.1, rad = 1.34 - 0.42 * (h / 4.6), n = Math.round(rad * 14), a0 = r() * 6.28; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.2832, out = rad + (r() - 0.5) * 0.07, w = rad * 6.2832 / n * 0.9; g.push(x + Math.sin(a) * out, y + h, z + Math.cos(a) * out, a); g.use(tones[Math.floor(r() * tones.length)], K.CONC, 0.92).box(-w / 2, 0.012, -0.2, w / 2, hh - 0.012, 0.03 + r() * 0.04, 61, 0.035); g.pop(); }
    g.use('#514c45', K.CONC, 0.95).cyl(x, y + h, z, x, y + h + hh, z, rad - 0.08, rad - 0.105, 18, 0); h += hh;
  }
  const T = y + h; g.use('#a7a092', K.CONC, 0.9).rev(x, T, z, [0.92, 0, 1.24, 0.1, 1.24, 0.24, 0.0, 0.24], 20);
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, b = (i + 1) / 16 * 6.2832, P = (t, up) => [x + Math.cos(t) * 1.14, T + 0.24 + up, z + Math.sin(t) * 1.14]; g.line(...P(a, 0), ...P(a, 0.72), 0.018, 0.018, IRON, 0.4); for (const up of [0.38, 0.72]) g.line(...P(a, up), ...P(b, up), 0.016, 0.016, IRON, 0.4); }
  g.use(IRON, K.METAL, 0.5).cyl(x, T + 0.24, z, x, T + 0.55, z, 0.66, 0.66, 8, 2); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; g.cyl(x + Math.cos(a) * 0.6, T + 0.55, z + Math.sin(a) * 0.6, x + Math.cos(a) * 0.6, T + 1.45, z + Math.sin(a) * 0.6, 0.032, 0.032, 5, 0); }
  g.use('#20313a', K.GLASS, 0.05, { aux: 0.25 }).cyl(x, T + 0.55, z, x, T + 1.45, z, 0.585, 0.585, 8, 0); g.use('#ffe2a8', K.LIGHT, 0.3, { aux: 0.6 }).cyl(x, T + 0.75, z, x, T + 1.2, z, 0.17, 0.17, 10, 3);
  g.use('#7c3527', K.METAL, 0.55, { aux: 0.35 }).rev(x, T + 1.45, z, [0.78, 0, 0.78, 0.07, 0.64, 0.3, 0.42, 0.5, 0.12, 0.66, 0.09, 0.8, 0.0, 0.86], 16); g.ball(x, T + 2.4, z, 0.07, 8); g.line(x, T + 2.3, z, x, T + 2.85, z, 0.014, 0.008, IRON, 0.4);
  // its door, away from the water
  g.use('#2f241c', K.DOOR, 0.6).box(x - 0.36, y + 0.32, z + 1.28, x + 0.36, y + 2.0, z + 1.38, 63); g.use('#a7a092', K.CONC, 0.9).box(x - 0.5, y + 2.0, z + 1.2, x + 0.5, y + 2.18, z + 1.42, 63);
  return [x, T + 1.0, z];
}

