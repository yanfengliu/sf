// Straight cable-car track in the street: two girder rails, the slot, hatch covers and the concrete between. Rail tops are at y = 0.
import { Mesher } from '../../kit.js';
import { D, F, PI, slab, plate, rect, rnd, vary } from './util.js';
export function buildTrack(len = 40) {
  const m = new Mesher(), a = -len / 2, b = len / 2, conc = { color: '#7f7a70', kind: 'CONCRETE' }, rust = { color: '#4d3a31', kind: 'PLAIN', rough: 0.7 };
  const strip = (x0, x1, y, f) => { m.use(f); for (let z = a; z < b - 0.01; z += 2.5) m.quad([x0, y, z + 2.5], [x1, y, z + 2.5], [x1, y, z], [x0, y, z], [0, 1, 0]); };
  m.mirrorX(() => {
    for (const [x0, x1] of [[0.13, 0.465], [0.665, 0.98]]) for (let z = a, i = 0; z < b - 0.01; z += 3.05, i++) { m.use(vary(conc, i + x0 * 50, 0.05)); m.quad([x0, -0.006, Math.min(b, z + 3.04)], [x1, -0.006, Math.min(b, z + 3.04)], [x1, -0.006, z], [x0, -0.006, z], [0, 1, 0]); }
    strip(0.465, 0.505, -0.007, rust); strip(0.505, 0.533, -0.012, { color: '#1a1817', kind: 'PLAIN', rough: 0.95 }); strip(0.604, 0.665, -0.007, rust); strip(0.46, 0.99, -0.014, { color: '#26231f', kind: 'PLAIN', rough: 0.95 });
    m.use({ color: '#a19c94', kind: 'METAL', metal: 1, rough: 0.3 }); m.at({ p: [0, 0, a] }, () => m.extrude([[0.533, -0.013], [0.604, -0.013], [0.604, -0.004], [0.598, 0], [0.539, 0], [0.533, -0.004]], len, { smooth: 0.3, caps: false }));
    strip(0.0105, 0.13, -0.002, { color: '#544a42', kind: 'METAL', metal: 0.55, rough: 0.5 }); strip(0.108, 0.132, -0.0045, rust);
  });
  m.use({ color: '#141414', kind: 'PLAIN', rough: 1 }); strip(-0.0105, 0.0105, -0.0135, { color: '#141414', kind: 'PLAIN', rough: 1 });
  for (let z = a + 2.2, i = 0; z < b - 1; z += 5.2, i++) { const s = i % 2 ? 1 : -1; m.use({ color: '#5d5a55', kind: 'METAL', metal: 0.8, rough: 0.5 }); slab(m, [s * 0.15, -0.02, z], [s * 0.42, -0.002, z + 0.62], 0.002); m.use({ color: '#6d6a65', kind: 'METAL', metal: 0.8, rough: 0.42 }); for (let r = 0; r < 12; r++) for (let k = 0; k < 5; k++) m.at({ p: [s * (0.176 + k * 0.054), -0.002, z + 0.04 + r * 0.05], r: [0, (r + k) % 2 ? 0.78 : -0.78, 0] }, () => m.box(0.03, 0.003, 0.008)); }
  return m.build();
}
