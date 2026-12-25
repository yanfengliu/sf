import build from './war-memorial.js';
import { STY, shade } from '../../src/world/assets/landmarks/kit.js';

// War Memorial Opera House, 301 Van Ness Avenue: the southern twin, with the stage tower, the canopy over the drive on Grove Street and the extension of 1979 towards Franklin Street.
const box = (x0, z0, x1, z1) => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
export default build({
  name: 'opera house', sign: 'WAR MEMORIAL OPERA HOUSE', at: [-54.543, 2536.633, Math.PI / 2 + 0.16511],
  tail: {
    base: [[27.5, -81.5], [26.95, -81.5], [26.95, -85.25], [23.3, -85.25], [23.3, -102.1], [21.7, -102.1], [21.7, -102.86]], upper: [[27.28, -81.5], [26.85, -81.5], [26.85, -85.04], [23.1, -85.04], [23.1, -101.89], [21.65, -101.89], [21.65, -102.64]],
    beam: [[27.35, -81.5], [26.85, -81.5], [26.85, -85.04], [23.1, -85.04], [23.1, -101.89], [21.65, -101.89], [21.65, -102.64], [0, -102.64]], attic: [[25.9, -80], [25.25, -80], [25.25, -83.75], [22.2, -83.75], [22.2, -101.4], [0, -101.4]],
  },
  rear: { z: 102.64, half: 21.65, pitch: 5.75 }, stairs: { x0: -21.3, x1: 21.3, y1: 19.0, n: 11, blocks: [[-23.4, -21.3, 6.1, 21.2], [21.3, 23.4, 6.1, 21.2]] },
  more: ({ G, near, rest, mansard, tower, whole, attic, DECK, Y }) => {
    // Roof of the house in front of the stage tower, of the extension behind it, and the flat strips on either side of the tower.
    rest(G); mansard(G, whole([...attic.slice(1), [25.9, -62]]), near); mansard(G, whole([[17.6, -80.7], [17.6, -90.5], [22.2, -90.5], [22.2, -101.4]]), near); G.use(shade(DECK, 0.95), { sty: STY.roof });
    for (const s of [-1, 1]) { const P = [[20, -61], [25.4, -61], [25.4, -80], [24.8, -80], [24.8, -83.3], [21.8, -83.3], [21.8, -92], [17, -92], [17, -80], [20, -80]].map(([x, z]) => [s * x, z]); G.cap2(s > 0 ? P : P.reverse(), 43.4); }
    G.loft(box(-20.5, -57.9, 20.5, -11.7), Y.deck - 0.02, box(-16.4, -57.9, 16.4, -15.9), 49.85); G.cap2(box(-16.4, -57.9, 16.4, -15.9), 49.85); G.use(0x9d9b94, { sty: STY.metal }); for (const [x0, z0, x1, z1, y] of [[-3, -46, 6, -36.5, 52.1], [-2, -56, 4, -52.5, 52.4], [2, -87.5, 8, -82, 50.6]]) G.box(x0, 48.7, z0, x1, y, z1, 'b');
    tower(G, null, near);
    // The canopy on the side of Grove Street (left as one stands before the front) over a drive.
    const x0 = -33.05, x1 = -27.6, z0 = -81.4, z1 = -25.4; rest(G).use(0x7a5a3e, { sty: STY.metal, rough: 0.6 }); G.box(x0, 25.02, z0, x1, 25.2, z1, 'rt'); G.box(x0 - 0.06, 25.2, z0 - 0.06, x1, 25.36, z1 + 0.06, 'r'); G.use(0x3a3630, { sty: STY.metal }); G.quad(x0 + 0.3, 25.012, z0 + 0.3, x1, 25.012, z0 + 0.3, x1, 25.012, z1 - 0.3, x0 + 0.3, 25.012, z1 - 0.3);
    G.use(0xd9cfb4, { sty: STY.smooth, ex: 150 }); for (let k = 0; k < 10; k++) for (const x of [-31.6, -29.4]) { const z = -28.27 - 5.483 * k; G.quad(x - 0.2, 25.0, z - 0.2, x + 0.2, 25.0, z - 0.2, x + 0.2, 25.0, z + 0.2, x - 0.2, 25.0, z + 0.2); }
    if (near) { G.use(0x2b3231, { sty: STY.metal, rough: 0.5 }); for (let k = 0; k < 10; k++) for (const e of [-1.8, 1.8]) { const z = -28.27 - 5.483 * k + e; G.beam(-27.4, 27.3, z, -31.4, 25.32, z, 0.025, 0.025); } }
    // Below it doors fill the arches down to the drive; each is two metres and a half of bronze and glass between channelled piers.
    G.at(0, 0, 0, -Math.PI / 2); for (let k = 0; k < 10; k++) { const x = -28.27 - 5.483 * k, z = near ? 27.42 : 27.58; if (near) { G.use(0x3b352c, { sty: STY.metal, rough: 0.5 }); G.box(x - 1.45, 19, z - 0.2, x + 1.45, 24.96, z, 'kbt'); } G.use(0x6d675c, { sty: STY.wmDoor, seed: 17 }); for (const s of near ? [-1, 1] : [0]) { const w = near ? 0.62 : 1.35, c = x + s * 0.7; G.quad(c - w, 20.75, z + 0.012, c + w, 20.75, z + 0.012, c + w, 23.0, z + 0.012, c - w, 23.0, z + 0.012, 0, 0, near ? 1 : 2, 1); G.quad(c - w, 23.2, z + 0.012, c + w, 23.2, z + 0.012, c + w, 24.8, z + 0.012, c - w, 24.8, z + 0.012, 0, 0, near ? 1 : 2, 1); } } rest(G);
    // Five striped awnings before the doors towards the court.
    { const n = near ? 8 : 4, m = near ? 13 : 4; for (let k = 0; k < 5; k++) { const c = -28.27 - 5.483 * k, at = (j, i) => { const d = 2.62 * j / m, q = Math.max(0, (d - 1.7) / 0.92), a = Math.PI * i / n; return [27.88 + d, 23.26 + 1.06 * Math.sqrt(1 - q * q * 0.9) * Math.sin(a), c + 1.66 * Math.sqrt(1 - q * q * 0.82) * Math.cos(a)]; };
      for (let j = 0; j < m; j++) { G.use(near ? (j % 2 ? 0xd9d8d2 : 0x3b5b8c) : 0x8f9fb2, { sty: STY.paint, rough: 0.85 }); for (let i = 0; i < n; i++) { const [p, q, r, t] = [at(j, i), at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)]; G.quad(...p, ...t, ...r, ...q); if (near) G.quad(...q, ...r, ...t, ...p); } for (const i of [0, n]) { const p = at(j, i), r = at(j + 1, i), e = i ? [r, p] : [p, r]; G.quad(...[e[0][0], e[0][1] - 0.2, e[0][2]], ...[e[1][0], e[1][1] - 0.2, e[1][2]], ...e[1], ...e[0]); if (near) G.quad(...[e[1][0], e[1][1] - 0.2, e[1][2]], ...[e[0][0], e[0][1] - 0.2, e[0][2]], ...e[0], ...e[1]); } }
      const L = Array.from({ length: n + 1 }, (_, i) => at(m, i)), f = L[0][2], b = L[n][2], x = L[0][0]; G.use(0x3b5b8c, { sty: STY.paint, rough: 0.85 }); G.quad(x, 23.06, f, x, 23.06, b, x, L[n >> 1][1], b, x, L[n >> 1][1], f); if (near) { G.use(0x2c3133, { sty: STY.metal, rough: 0.5 }); for (const z of [-0.95, 0.95]) G.box(30.1, 19.4, c + z - 0.02, 30.14, 23.4, c + z + 0.02, 'bt'); } } }
    // Show cases before the piers: gilded frames on wheels, with plain fields of colour for pictures.
    if (near) for (const [x, a, b] of [[-10.4, 0x40546e, 0x9a6a58], [-4.0, 0x5a3a56, 0xb08a4a], [4.0, 0x2f5a5a, 0x8a4a40], [10.4, 0x6a4a34, 0x4a6a86]]) {
      G.at(x, 0, 1.3, 0); const q = (y, z) => z - (y - 20.9) * 0.16, face = (c, x0, y0, x1, y1, z, o) => { G.use(c, o); G.quad(x0, y0, q(y0, z), x1, y0, q(y0, z), x1, y1, q(y1, z), x0, y1, q(y1, z)); };
      face(0xa8843c, -0.62, 20.95, 0.62, 23.0, 0.35, { sty: STY.smooth, rough: 0.4 }); face(a, -0.52, 21.05, 0.52, 22.9, 0.36, { sty: STY.smooth, rough: 0.25 }); face(b, -0.4, 21.5, 0.32, 22.35, 0.368, { sty: STY.smooth, rough: 0.25 }); G.use(0x6d7276, { sty: STY.metal }); G.box(-0.6, 20.8, -0.5, 0.6, 20.88, 0.45, 'b'); G.quad(0.62, 20.95, q(20.95, 0.34), -0.62, 20.95, q(20.95, 0.34), -0.62, 23.0, q(23, 0.34), 0.62, 23.0, q(23, 0.34));
      for (const s of [-0.5, 0.5]) G.beam(s, 20.88, -0.42, s, 22.6, 0.04, 0.025, 0.025); rest(G);
    }
  },
});
