import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { SAN_FRANCISCO_FOUNTAIN as water, top } from './stockton-plan.js';

const bronze = { sty: STY.patina, rough: 0.56 }, lip = { sty: STY.metal, rough: 0.34 };
const stone = { sty: STY.concrete, rough: 0.73 }, tau = 2 * Math.PI;
const arc = { a0: Math.PI / 2, a1: 3 * Math.PI / 2 }, radius = 1.875;
const front = (a, y, r = radius) => [top + Math.cos(a) * r, y, Math.sin(a) * r];

// An original shallow relief for the bronze drum. The shapes evoke the
// city and the bay. The individual scenes on the real casting are omitted.
function skyline(F) {
  const strip = (a, b, y, h, r, d, colour) => {
    const pt = (t, z, q) => front(t, z, radius + q), u = y + h;
    F.use(colour, bronze);
    const p = pt(a, y, r + d), q = pt(a, u, r + d), s = pt(b, u, r + d), t = pt(b, y, r + d);
    F.quad(...p, ...q, ...s, ...t);
    F.quad(...q, ...pt(a, u, r), ...pt(b, u, r), ...s);
    F.quad(...pt(a, y, r), ...pt(a, u, r), ...q, ...p);
    F.quad(...t, ...s, ...pt(b, u, r), ...pt(b, y, r));
  };
  const line = (a, b, curve, d, size, colour, n = 44) => {
    F.use(colour, bronze);
    const point = i => { const t = a + (b - a) * i / n; return front(t, curve(t), radius + d); };
    for (let i = 0; i < n; i++) F.beam(...point(i), ...point(i + 1), size, size * 1.15);
  };
  const colours = [0x69513c, 0x614d3c, 0x795e43, 0x625544, 0x675640, 0x836749];
  // Hills, rooflines and lights. Their lower edges disappear into the stair.
  for (let i = 0; i < 58; i++) {
    const a = -1.42 + 0.049 * i, hill = 0.11 * Math.sin(7 * a) + 0.06 * Math.sin(13 * a);
    const y = 26.15 + hill, h = 0.21 + 0.27 * Math.abs(Math.sin(i * 3.47)) + (i === 28 ? 0.20 : 0);
    const col = colours[i * 11 % colours.length];
    strip(a, a + 0.044, y - 0.136, h + 0.136, -0.012, 0.04, col);
    strip(a - 0.001, a + 0.045, y + h - 0.016, 0.025, 0.01, 0.031, shade(col, 1.3));
    for (let j = 0; j < Math.floor(h / 0.083); j++) {
      for (const x of [a + 0.008, a + 0.025]) strip(x, x + 0.009, y + 0.009 + j * 0.083, 0.034, 0.022, 0.011, 0x443e30);
    }
  }
  for (let k = 0; k < 8; k++) {
    line(-1.36, 1.36, a => 25.706 + 0.057 * k + 0.069 * Math.sin(7 * a + k * 0.17), 0.009, 0.039, colours[k % 5]);
  }
  // Suspended roadway, two towers and the vertical lines of the hangers.
  const cable = a => 26.33 + 0.41 * Math.pow(Math.min(Math.abs(a), 1.13 - Math.abs(a)) / 0.565, 2);
  line(-1.12, 1.12, () => 26.17, 0.068, 0.055, 0x9b805a);
  line(-1.12, 1.12, cable, 0.074, 0.028, 0xae9266, 80);
  for (let i = -21; i <= 21; i++) {
    const a = i * 0.05;
    strip(a - 0.003, a + 0.003, 26.19, cable(a) - 26.19, 0.053, 0.019, 0x957758);
  }
  for (const a of [-0.565, 0.565]) {
    for (const x of [a - 0.04, a + 0.019]) strip(x, x + 0.021, 25.91, 0.94, 0.045, 0.051, 0xb29262);
    for (let j = 0; j < 5; j++) strip(a - 0.035, a + 0.035, 26.22 + j * 0.132, 0.029, 0.054, 0.032, 0x846649);
    strip(a - 0.06, a + 0.06, 25.875, 0.073, 0.047, 0.055, 0x8a765a);
  }
}

export function fountain(G, F) {
  const n = F ? 90 : 32;
  // The water and jets are the city's existing pond, at their mapped centre.
  // The inner return overlaps the water edge without closing over its surface.
  G.use(0x6b5743, bronze);
  G.lathe(0, 0, [[2.49, water - 0.35], [2.56, water - 0.11], [2.57, water + 0.075]], n);
  G.use(0x957957, lip);
  G.lathe(0, 0, [[2.57, water + 0.075], [2.58, water + 0.117], [2.54, water + 0.136],
    [2.39, water + 0.136], [2.36, water + 0.096], [2.36, water - 0.081]], n);
  // Keep the low facade beneath the basin clear of both landings.
  G.use(0x888881, stone);
  G.box(1.81, 26.92, -1.851, top, water - 0.049, 1.851, 'br');
  G.lathe(top, 0, [[2.94, 24.57], [2.94, 25.102], [2.68, 25.102], [2.68, 25.278],
    [2.42, 25.278], [2.42, 25.453], [2.16, 25.453], [2.16, 25.612], [radius, 25.612]], n / 2, arc);
  G.use(0x5f503d, bronze);
  G.lathe(top, 0, [[radius, 25.612], [radius, 26.925]], n / 2, arc);
  G.use(0x94734d, lip);
  G.lathe(top, 0, [[radius, 26.925], [1.93, 26.957], [1.93, 26.998], [1.875, water - 0.049]], n / 2, arc);
  G.use(0x99968b, stone);
  G.lathe(top, 0, [[1.875, water - 0.049], [0, water - 0.049]], n / 2, arc);
  if (!F) return;
  F.use(0xad925d, lip);
  F.lathe(0, 0, [[2.558, water + 0.011], [2.58, water + 0.026], [2.566, water + 0.044]], n);
  for (let j = 0; j < 48; j++) {
    const a = tau * j / 48;
    F.use((j & 1) ? 0x78674b : 0x887658, bronze);
    F.lathe(0, 0, [[2.567, water - 0.109], [2.58, water - 0.03]], 4, { a0: a, a1: a + tau / 49 });
  }
  skyline(F);
}
