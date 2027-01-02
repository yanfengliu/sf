// The floating homes of Mission Creek: a low barge, a house of one or two storeys on it in its own colour, and what people
// keep on a deck. They are heavy and lie still. Windows are lit at night by the rules of the houses (waterfront/material.js).
import { K, WINS, WIN_ID, rand } from '../../../src/world/assets/waterfront/geo.js';
import { SEA } from './layout.js';
const PAINT = ['#8e3b30', '#2f6a70', '#c1953f', '#5d6f84', '#d9d3c2', '#7a6248', '#9c5a48', '#44624b', '#42526e', '#b9b39f'];
const ROOF = ['#34322f', '#3f4448', '#57453a', '#2d3b35'], TRIM = '#e6e2d6', WOOD = '#8b6d4c';

// A wall from a to b (seen from outside going right to left), with whole windows in the middle of it.
function wall(g, ax, az, bx, bz, y0, y1, color, layout) {
  const W = Math.hypot(bx - ax, bz - az), cell = WINS[layout]?.[0], n = cell ? Math.floor(W / cell) : 0, s = (W - n * (cell || 0)) / 2, P = t => [ax + (bx - ax) * t / W, az + (bz - az) * t / W];
  const piece = (t0, t1, kind, id) => { if (t1 - t0 < 0.02) return; g.use(color, kind, 0.7, { aux: id / 255 }).wall(...P(t0), ...P(t1), y0, y1, 0, 0); };
  if (!n) return piece(0, W, K.SIDING, 0); piece(0, s, K.SIDING, 0); piece(s, W - s, K.WIN, WIN_ID[layout]); piece(W - s, W, K.SIDING, 0);
}
function block(g, x0, z0, x1, z1, y0, y1, color, sides) { wall(g, x0, z0, x1, z0, y0, y1, color, sides[0]); wall(g, x1, z0, x1, z1, y0, y1, color, sides[1]); wall(g, x1, z1, x0, z1, y0, y1, color, sides[2]); wall(g, x0, z1, x0, z0, y0, y1, color, sides[3]); g.use(TRIM, K.PLAIN, 0.6); for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) g.box(x - 0.05, y0, z - 0.05, x + 0.05, y1, z + 0.05, 51); }
// Gable roof with its ridge along z, or a flat roof with a fascia.
function roof(g, x0, z0, x1, z1, y, gable, color, wallColor) {
  const over = 0.22;
  if (!gable) { g.use(TRIM, K.PLAIN, 0.6).box(x0 - over, y, z0 - over, x1 + over, y + 0.16, z1 + over, 51); g.use(color, K.ROOF, 0.9, { aux: 0.5 }).box(x0 - over + 0.06, y + 0.14, z0 - over + 0.06, x1 + over - 0.06, y + 0.19, z1 + over - 0.06, 4); return y + 0.19; }
  const xm = (x0 + x1) / 2, h = (x1 - x0) * 0.27, slope = h / ((x1 - x0) / 2), eave = y - over * slope, top = y + h;
  g.use(color, K.SHINGLE, 0.9); g.q(x0 - over, eave, z1 + over, xm, top, z1 + over, xm, top, z0 - over, x0 - over, eave, z0 - over); g.q(x1 + over, eave, z0 - over, xm, top, z0 - over, xm, top, z1 + over, x1 + over, eave, z1 + over);
  g.use(wallColor, K.SIDING, 0.7); g.t(x1, y, z0, x0, y, z0, xm, top - 0.02, z0); g.t(x0, y, z1, x1, y, z1, xm, top - 0.02, z1);
  g.use(TRIM, K.PLAIN, 0.6); for (const z of [z0 - over, z1 + over]) { g.beam(x0 - over, eave, z, xm, top, z, 0.07, 0.14); g.beam(x1 + over, eave, z, xm, top, z, 0.07, 0.14); }
  return top;
}
function pot(g, x, y, z, r, h, c) { g.use(c, K.PLAIN, 0.8).cyl(x, y, z, x, y + h, z, r * 0.72, r, 8, 2); g.use('#3f5a2a', K.GRASS, 0.9).ball(x, y + h + r * 0.7, z, r * 1.15, 8, r * 1.3); g.use('#54703a', K.GRASS, 0.9).ball(x + r * 0.6, y + h + r * 0.4, z - r * 0.3, r * 0.7, 6); }
function bicycle(g, x, y, z, yaw) { const c = '#1f2326', w = 0.34, P = (u, v) => [x + Math.sin(yaw) * u, y + v, z + Math.cos(yaw) * u]; for (const u of [-0.52, 0.52]) for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832, b = (i + 1) / 10 * 6.2832; g.line(...P(u + Math.cos(a) * w, w + Math.sin(a) * w), ...P(u + Math.cos(b) * w, w + Math.sin(b) * w), 0.018, 0.018, c, 0.3); } for (const [a, b] of [[[-0.52, w], [-0.1, w]], [[-0.1, w], [0.3, 0.78]], [[-0.52, w], [-0.18, 0.76]], [[-0.18, 0.76], [0.3, 0.78]], [[-0.1, w], [-0.2, 0.86]], [[0.3, 0.86], [0.52, w]], [[0.3, 0.86], [0.22, 0.98]]]) g.line(...P(a[0], a[1]), ...P(b[0], b[1]), 0.016, 0.016, '#7c2f28', 0.5); }

export function home(g, near, b, i) {
  const r = rand(271 + i * 13), hl = b.L / 2, hw = b.B / 2, f = b.inward ? -1 : 1, paint = PAINT[(i * 7 + Math.floor(r() * 3)) % PAINT.length], second = r() < 0.62, gable = r() < 0.55, roofC = ROOF[Math.floor(r() * ROOF.length)], D = 0.52;
  for (const G of [g, near]) G.push(b.x, SEA, b.z, b.yaw);
  // the barge
  g.use(r() < 0.5 ? '#2b2f33' : '#4a3a2c', K.HULL, 0.75, { aux: 0.9 }); for (const [x0, z0, x1, z1] of [[-hw, -hl, hw, -hl], [hw, -hl, hw, hl], [hw, hl, -hw, hl], [-hw, hl, -hw, -hl]]) g.q(x1, -0.35, z1, x0, -0.35, z0, x0, D, z0, x1, D, z1, 0, -0.35);
  g.use('#9a8466', K.DECK, 0.85, { aux: 0.12 }).box(-hw, D - 0.03, -hl, hw, D, hl, 4); g.use(WOOD, K.DECK, 0.7, { aux: 0.04 }); for (const s of [1, -1]) { g.box(s * hw - 0.08, D - 0.12, -hl - 0.05, s * hw + 0.08, D + 0.07, hl + 0.05, 63); g.box(-hw, D - 0.12, s * hl - 0.08, hw, D + 0.07, s * hl + 0.08, 63); }
  near.use('#1f2a17', K.PLAIN, 0.35); for (const s of [1, -1]) { near.box(s * (hw + 0.012) - 0.006, -0.05, -hl, s * (hw + 0.012) + 0.006, 0.06, hl, s > 0 ? 1 : 2); near.box(-hw, -0.05, s * (hl + 0.012) - 0.006, hw, 0.06, s * (hl + 0.012) + 0.006, s > 0 ? 16 : 32); }
  // the house, set back from both ends: a porch towards the walk, a terrace to the water
  const porch = 1.25 + r() * 0.5, back = 0.9 + r() * 1.1, wx = hw - 0.36, za = Math.min(f * (hl - porch), -f * (hl - back)), zb = Math.max(f * (hl - porch), -f * (hl - back)), y1 = D + 2.5;
  const lay = ['sash', 'cabin', 'sash', 'plaster'][Math.floor(r() * 4)];
  block(g, -wx, za, wx, zb, D, y1, paint, [f < 0 ? 'sash' : 'cabin', lay, f < 0 ? 'cabin' : 'sash', r() < 0.5 ? lay : 'port']);
  g.use(r() < 0.5 ? '#7a2f28' : '#2e4a63', K.DOOR, 0.5).box(-wx * 0.62 - 0.45, D, f * (hl - porch) - 0.03 + f * 0.02, -wx * 0.62 + 0.45, D + 2.05, f * (hl - porch) + 0.03 + f * 0.02, 63);
  let top;
  if (second) {
    const ua = r() < 0.5 ? za : za + (zb - za) * 0.36, ub = ua === za ? za + (zb - za) * 0.64 : zb; top = roof(g, -wx, za, wx, zb, y1, false, roofC, paint);
    block(g, -wx + 0.15, ua + 0.1, wx - 0.15, ub - 0.1, top, top + 2.25, r() < 0.6 ? paint : PAINT[(i + 4) % PAINT.length], ['sash', 'cabin', 'sash', 'cabin']); top = roof(g, -wx + 0.15, ua + 0.1, wx - 0.15, ub - 0.1, top + 2.25, gable, roofC, paint);
    // the terrace over the rest of the lower roof
    const ta = ua === za ? ub : za, tb = ua === za ? zb : ua, y = y1 + 0.19; for (const s of [1, -1]) { for (let z = ta; z <= tb + 0.01; z += Math.max(0.6, (tb - ta) / 3)) near.line(s * wx, y, z, s * wx, y + 0.95, z, 0.022, 0.022, TRIM, 0.4); near.line(s * wx, y + 0.95, ta, s * wx, y + 0.95, tb, 0.028, 0.028, TRIM, 0.4); near.line(s * wx, y + 0.5, ta, s * wx, y + 0.5, tb, 0.012, 0.012, TRIM, 0.4); }
    const end = ua === za ? tb : ta; near.line(-wx, y + 0.95, end, wx, y + 0.95, end, 0.028, 0.028, TRIM, 0.4); pot(near, wx - 0.35, y, end + (ua === za ? -0.35 : 0.35), 0.2, 0.34, '#a8613f');
  } else top = roof(g, -wx, za, wx, zb, y1, gable, roofC, paint);
  g.use('#8e9396', K.METAL, 0.45).cyl(wx * 0.45, top - 0.6, (za + zb) / 2 + r(), wx * 0.45, top + 0.55, (za + zb) / 2 + r(), 0.09, 0.09, 8, 2); g.cyl(wx * 0.45, top + 0.6, (za + zb) / 2 + 0.5, wx * 0.45, top + 0.66, (za + zb) / 2 + 0.5, 0.16, 0.16, 8, 3);
  // the porch: rail at the water side of it, pots, a chair, a lamp by the door, what else they keep
  const pz = f * (hl - 0.22); near.use(TRIM, K.PLAIN, 0.6); for (const x of [-hw + 0.12, -0.2, hw - 0.12]) near.line(x, D, pz, x, D + 0.98, pz, 0.03, 0.03, WOOD, 0.4); near.line(-0.2, D + 0.98, pz, hw - 0.12, D + 0.98, pz, 0.035, 0.035, WOOD, 0.4); near.line(-0.2, D + 0.55, pz, hw - 0.12, D + 0.55, pz, 0.012, 0.012, WOOD, 0.4);
  const bz = -f * (hl - 0.18); for (let x = -hw + 0.14; x <= hw - 0.1; x += (b.B - 0.28) / 4) near.line(x, D, bz, x, D + 0.98, bz, 0.025, 0.025, TRIM, 0.5); near.line(-hw + 0.14, D + 0.98, bz, hw - 0.14, D + 0.98, bz, 0.032, 0.032, WOOD, 0.4); near.line(-hw + 0.14, D + 0.55, bz, hw - 0.14, D + 0.55, bz, 0.01, 0.01, TRIM, 0.5);
  pot(near, wx * 0.75, D, f * (hl - 0.55), 0.22, 0.4, '#a8613f'); pot(near, wx * 0.35, D, f * (hl - 0.42), 0.15, 0.28, '#46607a'); if (r() < 0.7) pot(near, -wx * 0.9, D, -f * (hl - 0.5), 0.26, 0.45, '#8a6a52');
  near.use('#ffd79a', K.LIGHT, 0.3, { aux: 0.35 }).box(-wx * 0.62 + 0.55, D + 1.72, f * (hl - porch) + f * 0.05, -wx * 0.62 + 0.69, D + 1.94, f * (hl - porch) + f * 0.15, 63, 0.03);
  if (r() < 0.65) { near.use(['#2f5f8e', '#a8562c', '#3c6b4c', '#d8d5ca'][Math.floor(r() * 4)], K.CLOTH, 0.8); const x = wx * 0.5, z = -f * (hl - 0.55); near.box(x - 0.28, D + 0.36, z - 0.26, x + 0.28, D + 0.44, z + 0.26, 63, 0.03); near.box(x - 0.28, D + 0.44, z + f * 0.2 - 0.04, x + 0.28, D + 1.0, z + f * 0.2 + 0.04, 63, 0.03); near.use('#b9bcbc', K.METAL, 0.4); for (const dx of [-0.24, 0.24]) for (const dz of [-0.2, 0.2]) near.line(x + dx, D, z + dz, x + dx, D + 0.38, z + dz, 0.015, 0.015, '#b9bcbc', 0.6); }
  if (r() < 0.45) bicycle(near, -hw + 0.22, D, -f * (hl - 1.4), 0);
  if (r() < 0.4) { near.use(['#c9762c', '#b03a2e', '#c9b23a'][i % 3], K.PLAIN, 0.35).ball(-wx - 0.22, D + 1.25, (za + zb) / 2, 0.2, 10, 0.24); const z = (za + zb) / 2; near.cyl(-wx - 0.22, D + 0.25, z, -wx - 0.22, D + 2.25, z, 0.04, 0.2, 8, 0); }
  // a plank across to the finger
  for (const G of [g, near]) G.pop();
}
