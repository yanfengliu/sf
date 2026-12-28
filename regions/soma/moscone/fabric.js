// Continuous interior light across the curtain wall. Small departures from 3 control
// the luminous intensity of the halls in the glass shader.
import { plain, win, STY } from '../../../src/world/assets/landmarks/styles.js';
import { frame } from '../../../src/world/assets/landmarks/parts.js';
import { X, Z, ROT } from './plan.js';

export const local = frame(X, Z, ROT);
export const ALU = 0xbcc2bf, WHITE = 0xd7d9d6, SILL = 0x727b80, DARK = 0x263035, RAIL = 0x697580;
const hall = (name, cell, glass, frame, lit, depth, panes, bar) => win(name, {
  cell, glass, frame, depth, lit, panes, bar, shine: 0.51, blinds: 0, kind: 'metal',
  tilt: 0.004, rough: 0.09, open: [0.004, 0.002, 0.996, 0.998], weather: [0.03, 0.04, 0.01, 0],
});
hall('mosLobby', [3.05, 4.2], '#354a52', '#a6b4b5', 3.029, 0.05, [2, 2], [0.055, 0.06]);
hall('mosGallery', [3.05, 5.4], '#4b646c', '#9ea7ac', 3.012, 0.12, [2, 2], [0.08, 0.10]);
hall('mosWest', [3.05, 3.43], '#364852', '#a3aaa8', 3.006, 0.11, [2, 3], [0.055, 0.105]);
hall('mosDoor', [2.04, 2.5], '#233236', '#c6c8c4', 3.021, 0.035, [2, 1], [0.06, 0.045]);
hall('mosShade', [3.05, 3.43], '#2a3941', '#969f9e', 3.002, 0.09, [2, 3], [0.055, 0.105]);
plain('mosCeiling', 'metal', { joint: [0.19, 3, 0.022, 0.34], weather: [0.08, 0.04, 0.015, 0.35] });
plain('mosShell', 'metal', { joint: [1.5, 0.76, 0.019, 0.3], weather: [0.04, 0.04, 0.018, 0] });
plain('mosPanel', 'glass', { joint: [1, 1.68, 0.032, 0.3], weather: [0.09, 0.04, 0.02, 0] });

export const metal = (G, color, ex = 0, ao = 1) => G.use(color, { sty: STY.smooth, rough: 0.48, ex, ao });
export const stone = (G, color) => G.use(color, { sty: STY.panel, rough: 0.79 });
export const shell = (G, color = WHITE, ex = 0) => G.use(color, { sty: STY.mosShell, rough: 0.57, ex });
export const geo = ctx => local(ctx.geo());
export const post = (G, x, z, y0, y1, radius, near) => G.cyl(x, z, radius, y0, y1, near ? 16 : 8, false);
export const glass = (G, a, b, low, high, n, m, sty = 'mosLobby', u = 0) =>
  G.use(0x7e898c, { sty: STY[sty], rough: 0.48 }).wall(...a, ...b, low, high, u, 0, u + n, m);

// A dark portal, recessed push bars and paired handles set behind the lip of a lit blade.
// Writers face the street, which is toward +z here. Width is the number of pairs.
export function portal(ctx, G, F, near, x, y, z, turn, pairs, depth = 1.3) {
  const wide = 1.035 * pairs, foot = y - 0.38;
  local(G, x, z, turn);
  metal(G, 0x343d41).box(-wide - 0.45, foot, -0.2, wide + 0.45, y + 3.5, 0.04);
  glass(G, [-wide, 0.065], [wide, 0.065], y, y + 2.52, pairs, 1, 'mosDoor');
  metal(G, 0x303338).box(-wide - 0.6, y + 3.37, -0.2, wide + 0.6, y + 3.62, depth, '');
  metal(G, ALU).box(-wide, foot, 0.045, wide, y + 0.012, 0.22);
  for (const s of [-1, 1]) metal(G, DARK).box(s * (wide + 0.17) - 0.16, foot, 0, s * (wide + 0.17) + 0.16, y + 3.4, 0.36);
  if (near) {
    local(F, x, z, turn);
    metal(F, 0xe9dbc1, 125).box(-wide, y + 3.345, depth - 0.16, wide, y + 3.39, depth - 0.078, 't');
    for (let i = 0; i <= pairs * 2; i++) {
      const u = -wide + i * 1.035;
      metal(F, ALU).box(u - 0.027, y, 0.068, u + 0.027, y + 2.59, 0.135);
      if (i === 2 * pairs) break;
      metal(F, 0x727e82).box(u + 0.03, y + 0.03, 0.074, u + 1.005, y + 0.13, 0.099);
      metal(F, 0x868e8f).box(u + 0.03, y + 1.006, 0.074, u + 1.005, y + 1.05, 0.129);
      if (i % 2 === 0) continue;
      for (const a of [u - 0.115, u + 0.115]) {
        metal(F, 0xa2a8a4).cyl(a, 0.215, 0.023, y + 0.57, y + 1.59, 8);
        for (const h of [0.7, 1.45]) F.tube(a, y + h, 0.09, a, y + h, 0.215, 0.017);
      }
    }
    metal(F, ALU).box(-wide, y + 2.52, 0.048, wide, y + 2.61, 0.18, '');
    metal(F, 0xcfc9af, 68).box(-wide * 0.45, y + 2.96, 0.047, wide * 0.45, y + 3.015, 0.084, '');
    local(F);
  }
  ctx.glow(G.place(0, y + 3.1, depth - 0.15), { cd: pairs * 54, reach: 8, tone: 1 });
  local(G);
}

// Parapets and guardrails sit on the same line in both versions.
export function rail(G, F, near, a, b, base, h = 1.1, spacing = 1.6) {
  const [x, z] = a, [u, v] = b, d = Math.hypot(u - x, v - z), N = Math.ceil(d / (near ? spacing : 4.8));
  metal(G, RAIL).beam(x, base + h, z, u, base + h, v, 0.085, 0.078);
  if (near) for (const y of [0.19, 0.48, 0.77]) metal(F, ALU).beam(x, base + h * y, z, u, base + h * y, v, 0.027, 0.027);
  metal(G, RAIL);
  for (let i = 0; i <= N; i++) G.cbox(x + (u - x) * (i / N), base + h / 2, z + (v - z) * (i / N), 0.057, h, 0.057, 'bt');
}

export function solar(G, F, near, x0, z0, x1, z1, y, count) {
  const step = (z1 - z0) / count;
  for (let i = 0; i < count; i++) {
    const z = z0 + i * step;
    metal(G, SILL).box(x0, y, z, x1, y + 0.10, z + step * 0.82, 'b');
    G.use(0x394955, { sty: STY.mosPanel, rough: 0.4 }).quad(x0, y + 0.14, z + step * 0.82, x1, y + 0.14, z + step * 0.82, x1, y + 0.39, z, x0, y + 0.39, z, 0, 0, x1 - x0, 1.68);
    if (!near) continue;
    metal(F, ALU).box(x0, y + 0.1, z, x1, y + 0.39, z + 0.043);
    for (let x = x0 + 4.5; x < x1; x += 4.5) metal(F, RAIL).beam(x, y + 0.40, z, x, y + 0.15, z + step * 0.82, 0.024);
  }
}
