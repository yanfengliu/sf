// The range of the flat: the old stove of cooking.js after thirty years of cooking on it every day. Fat has run down its side and was never quite wiped off, the enamel has yellowed towards the wall, rings of what boiled over are burnt in round the burners, the chrome is dull, and where pots and brooms hit the edges the enamel has come off.
// Everything is where it is on the stove itself; stove() only cuts the sheets finer where these traces lie (worn).
import { stove } from '../cooking.js';
import { M } from '../looks.js';
import { IRON, around, bell, chip, clamp, cutsOf, dark, lot, mix, patchy, soiled, stroke, tint } from './wear.js';

const { PI, sin, cos, min, max, exp, hypot, atan2 } = Math;
const [CREAM, FAT, RUN, BURNT, HAND, DUST, BROWN] = tint('#dcc48a', '#bb9150', '#a47c3c', '#4e3220', '#8f7a58', '#857a66', '#7d5c3c');
// What ran down the side: [z, how far down, half as wide, how dark], metres
const RUNS = [[-0.231, 0.118, 0.0038, 0.34], [-0.062, 0.052, 0.0032, 0.22], [0.158, 0.084, 0.0035, 0.27], [0.176, 0.036, 0.0026, 0.18]];

export const RANGE = {
  flatrange(b) {
    const { pen, w, d, h, p } = b; if (pen.lod) return stove(b); const W = w / 2, D = d / 2, F = D - 0.012, X = W - 0.006, yt = h - 0.012, y0 = 0.105, yb = h + 0.205, edge = F - 0.046, yc = h - 0.058, KNOBS = [-0.80, -0.56, 0, 0.56, 0.80].map(k => k * W), FIRES = [[-W * 0.5, -0.128], [W * 0.5, -0.128], [-W * 0.5, 0.142], [W * 0.5, 0.142]];
    const cloth = [0.040, h - 0.285], side = cutsOf(edge + D, 0.030, [...RUNS.flatMap(r => around(r[0] + D, 0.011, 8)), ...around(cloth[0] + D, 0.15, 32)]).slice(1, -1).map(v => v - D).reverse(), front = cutsOf(2 * (X - 0.046), 0.030, KNOBS.flatMap(x => around(x + X - 0.046, 0.046, 8))).slice(1, -1).map(v => v - X + 0.046), rows = cutsOf(yc - y0 - 0.006, 0.030, [...around(cloth[1] - y0 - 0.006, 0.15, 32), ...RUNS.flatMap(r => around(yc - y0 - 0.006 - r[1], 0.012, 4)), ...around(0.02, 0.02, 4), ...around(yc - y0 - 0.050, 0.045, 10)]).map(v => v + y0 + 0.006);
    const soil = (x, y, z, C, S, id, nx, ny, nz) => {
      if (y > h + 0.019 && z > -D + 0.1135) return; // pots and what stands in them
      if (id === M.METAL) { if (C[0] < 150) return; const fire = y < h + 0.004 && z < F - 0.02; dark(C, 0.90); mix(C, BROWN, fire ? 0.20 + 0.45 * patchy(x * 60, z * 60, 3) : 0.03); S[1] += fire ? 52 : 10 + 24 * patchy(x * 22 + z * 9, y * 22, 5); return; } if (id !== M.CHINA) return;
      const back = clamp((F - z) / (F + D)); mix(C, CREAM, 0.05 + 0.10 * patchy(x * 3.1 + 2, z * 3.1 + y * 2.3, 7)); S[1] = 34 + 52 * patchy(x * 6 + z * 7, y * 9, 9);
      if (y <= yt + 1e-4 && ny > 0.9) { // the tray: a ring where each pot boiled over, a brown film near the flames, old fat along the rim
        let ring = 0, film = 0; for (const [bx, bz] of FIRES) { const u = x - bx, v = z - bz, r = hypot(u, v), a = atan2(v, u), c = patchy(cos(a) * 2.6 + bx * 9, sin(a) * 2.6 + bz * 9, 11); ring = max(ring, bell((r - 0.101 - 0.013 * c) / (0.0045 + 0.006 * c)) * clamp(1.9 * patchy(cos(a) * 3.4 + 5, sin(a) * 3.4 + bz * 7 + bx * 3, 13) - 0.35)); film = max(film, exp(-(((r - 0.06) / 0.085) ** 2)) * (0.45 + 0.8 * patchy(u * 24, v * 24, 15))); }
        const rim = min(W - 0.030 - Math.abs(x), z + D - 0.050, F - 0.026 - z); mix(C, FAT, 0.34 * film); mix(C, BURNT, 0.62 * ring); mix(C, BROWN, 0.42 * exp(-max(0, rim) / 0.0055)); S[1] = 92 + 34 * patchy(x * 5, z * 5, 17) + 40 * film; return;
      }
      if (z < -D + 0.1135 && y > h - 0.036) { mix(C, FAT, 0.10 + 0.22 * exp(-max(0, y - h) / 0.07) + 0.12 * patchy(x * 9, y * 11, 19)); S[1] = 96 + 60 * patchy(x * 7, y * 8, 21); return; } // the back wears a film of it
      if (y > h - 0.047) { const top = ny > 0.5 ? 1 : 0; mix(C, HAND, 0.10 + 0.14 * top * patchy(x * 16, z * 16, 23)); S[1] = 104 + 50 * patchy(x * 19, z * 19, 25); return; } // rim and top edge have been scrubbed dull
      if (nx > 0.9 && y < yc + 0.001) { // the side, towards the door
        let k = 0; RUNS.forEach(([c, l, t, s], i) => { const q = (yc - y) / l, u = z - c - 0.0022 * sin(y * 21 + i * 2.3) - 0.0009 * sin(y * 67 + i); if (q > 1.06 || Math.abs(u) > 0.012) return; const wide = t * (1.25 - 0.45 * clamp(q * 3) + 0.25 * q + 0.65 * bell((q - 0.975) / 0.035)); k = max(k, s * bell(u / wide) * clamp((1.06 - q) * 14) * (0.42 + 0.45 * q + 0.35 * bell((q - 0.975) / 0.04))); });
        const wiped = patchy(z * 5 + 3, y * 34 + z * 9, 27); mix(C, CREAM, 0.13 * back + 0.10 * clamp((y - 0.5) / 0.4)); mix(C, FAT, 0.15 * exp(-(yc - y) / 0.035) * (0.4 + patchy(z * 30, 2, 29))); mix(C, RUN, 0.62 * k); mix(C, HAND, 0.05 * wiped + 0.10 * bell((z - edge) / 0.02) * patchy(z * 9, y * 12, 31)); mix(C, DUST, 0.42 * exp(-(y - y0) / 0.022) + 0.12 * exp(-(y - y0) / 0.11));
        S[1] = 40 + 46 * patchy(z * 4.3, y * 3.7, 33) + 46 * wiped * clamp((y - 0.25) * 4) + 60 * k + 50 * exp(-(y - y0) / 0.05); return;
      }
      if (nz > 0.9) { for (const c of KNOBS) { const r = hypot(x - c, y - h + 0.100); if (r < 0.07) { const k = bell(r / 0.036) * (0.6 + 0.6 * patchy(x * 40, y * 40, 35)); mix(C, HAND, 0.34 * k); S[1] += 80 * k; } } mix(C, DUST, 0.25 * exp(-(y - y0) / 0.03)); }
    };
    soiled(pen, soil, () => stove({ ...b, p: { ...p, worn: { side, front, rows, tray: [104, 76] } } }));
    // Spatter on the tray, in drops of its own, and on the side what flew there
    const drop = (x, z, r, c, g, o) => { pen.mat(M.CHINA, c, 5, g); const n = 8, m = pen.v(x, o, z, 0, 1, 0), E = Array.from({ length: n }, (_, i) => { const a = -i / n * 2 * PI, q = r * (0.8 + 0.4 * lot(i, Math.round(x * 1e4), 37)); return pen.v(x + cos(a) * q, o - 0.0002, z + sin(a) * q, cos(a) * 0.5, 0.86, sin(a) * 0.5); }); for (let i = 0; i < n; i++) pen.tri(m, E[i], E[(i + 1) % n]); };
    for (let i = 0; i < 70; i++) { const f = FIRES[i % 4], a = lot(i, 1, 39) * 2 * PI, r = 0.055 + 0.135 * lot(i, 2, 39), x = f[0] + cos(a) * r, z = f[1] + sin(a) * r; if (Math.abs(x) > W - 0.036 || z > F - 0.032 || z < -D + 0.055) continue; drop(x, z, 0.0009 + 0.0019 * lot(i, 3, 39) ** 2, mix(FAT.slice(), BURNT, lot(i, 4, 39)), 60, yt + 0.0003); }
    pen.at({ p: [X, 0, 0], yaw: PI / 2 }, () => { // in this frame x runs from the front to the wall
      for (const [u, y, rx, ry, a] of [[-0.2600, 0.418, 0.0026, 0.0068, 0], [-0.2560, 0.158, 0.0056, 0.0040, 0.5], [0.118, 0.1185, 0.0075, 0.0036, 0]]) chip(b, u, y, 0.0001, rx, ry, IRON, a);
      for (const [u, v, l, t, a] of [[-0.02, 0.300, 0.15, 0.0009, 0.10], [0.06, 0.286, 0.09, 0.0007, 0.14], [0.14, 0.352, 0.11, 0.0008, -0.06], [-0.12, 0.226, 0.07, 0.0010, 0.02], [0.02, 0.196, 0.20, 0.0008, 0.05]]) stroke(pen, u, v, l, t, a, mix(tint('#e6dfcb')[0], DUST, 0.42), 150); // scratches, where chairs and brooms go by
    });
    for (const [z, rx, ry, a] of [[0.236, 0.0052, 0.0030, 0.1], [0.048, 0.0034, 0.0026, 0], [-0.118, 0.0060, 0.0031, -0.1]]) pen.at({ p: [X - 0.0078, h, z], tilt: -PI / 2, yaw: 0 }, () => chip(b, 0, 0, 0.0001, ry, rx, IRON, a)); void yb;
  },
};
