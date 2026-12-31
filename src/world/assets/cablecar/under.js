// Running gear: two four-wheel trucks with coil springs and pine track-brake shoes, the underframe, and the grip shank in the slot.
import { D, F, PI, plate, ring, slab, rrect, mould, sub } from './util.js';

// One wheelset centred on its axle, rolling about x.
export function wheelset(m) {
  const R = D.wheelR, X = D.rail;
  m.use(F.grime).rod([-X - 0.13, 0, 0], [X + 0.13, 0, 0], 0.045, 14);
  m.mirrorX(() => m.at({ p: [X, 0, 0], r: [0, 0, -PI / 2] }, () => { // profile axis now points outwards along x
    m.use({ color: '#6f6a63', kind: 'METAL', metal: 1, rough: 0.4 }).revolve([[R + 0.004, -0.026], [R, -0.018], [R - 0.004, 0.045]], 40); m.use(F.grime).revolve([[R + 0.026, -0.052], [R + 0.026, -0.052], [R + 0.024, -0.034], [R + 0.004, -0.026]], 40);
    m.revolve([[R - 0.004, 0.045], [R - 0.012, 0.05], [R - 0.012, 0.05], [R - 0.012, 0.05], [R - 0.045, 0.05], [R - 0.05, 0.046], [R - 0.055, 0.006], [R - 0.055, 0.006]], 40); m.revolve([[R - 0.055, -0.03], [R - 0.055, -0.03], [R - 0.05, -0.05], [R - 0.05, -0.05], [R + 0.026, -0.052]], 32);
    m.revolve([[0.075, 0.012], [0.075, 0.012], [0.07, 0.07], [0.062, 0.078], [0.062, 0.078], [0.0, 0.078]], 20); m.revolve([[0, -0.085], [0.075, -0.085], [0.075, -0.085], [0.08, -0.01]], 20);
    m.at({ p: [0, -0.014, 0], r: [-PI / 2, 0, 0] }, () => m.extrude(ring(R - 0.053, 32), 0.026, { bevel: 0, holes: Array.from({ length: 6 }, (_, i) => { const a = i / 6 * PI * 2; return ring(0.04, 10, Math.cos(a) * 0.156, Math.sin(a) * 0.156); }) })); }));
}

function spring(m, x, z, y0, y1, r = 0.052) { const n = 6, p = []; for (let i = 0; i <= n * 10; i++) { const a = i / 10 * PI * 2; p.push([x + Math.cos(a) * r, y0 + (y1 - y0) * i / (n * 10), z + Math.sin(a) * r]); } m.tube(p, 0.0105, 5); }

function truck(m) {
  const A = D.axle, X = 0.735;
  m.mirrorX(() => {
    m.use(F.grime);
    for (const s of [-1, 1]) { const z = s * A; // pedestal casting with the journal box riding in it
      slab(m, [X - 0.045, 0.14, z - 0.115], [X + 0.03, 0.52, z - 0.065], 0.008); slab(m, [X - 0.045, 0.14, z + 0.065], [X + 0.03, 0.52, z + 0.115], 0.008); slab(m, [X - 0.05, 0.44, z - 0.13], [X + 0.035, 0.53, z + 0.13], 0.01); slab(m, [X - 0.03, 0.13, z - 0.12], [X + 0.02, 0.155, z + 0.12], 0.004);
      slab(m, [X - 0.07, 0.215, z - 0.062], [X + 0.05, 0.37, z + 0.062], 0.014); slab(m, [X + 0.05, 0.235, z - 0.045], [X + 0.066, 0.345, z + 0.045], 0.007); m.use(F.iron); for (const [dy, dz] of [[-0.035, -0.03], [0.035, 0.03]]) m.at({ p: [X + 0.066, 0.29 + dy, z + dz], r: [0, 0, -PI / 2] }, () => m.cyl(0.008, 0.008, 0.008, 6)); m.use(F.grime);
      const bar = (a, b, w = 0.05, t = 0.016) => { const dz = b[1] - a[1], dy = b[0] - a[0], l = Math.hypot(dz, dy); m.at({ p: [X, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2], r: [-Math.atan2(dy, dz), 0, 0] }, () => m.box(t, w, l, { bevel: 0.004 })); };
      bar([0.47, z - s * 0.10], [0.175, s * 0.115]); bar([0.255, z - s * 0.10], [0.265, s * 0.27], 0.03, 0.014); // arch-bar diagonal and tie
      m.rod([X - 0.01, 0.17, s * 0.095], [X - 0.01, 0.50, s * 0.095], 0.009, 6);
      // Wheel shoe on a hanger at the outer side of each wheel
      m.use(F.pine); m.at({ p: [D.rail, 0.235, z + s * 0.335], r: [-s * 0.18, 0, 0] }, () => m.box(0.075, 0.2, 0.045, { bevel: 0.006 })); m.use(F.grime); m.at({ p: [D.rail, 0.255, z + s * 0.372] }, () => m.box(0.05, 0.13, 0.035, { bevel: 0.006 })); m.rod([D.rail, 0.25, z + s * 0.38], [D.rail, 0.53, z + s * 0.36], 0.013, 6); m.rod([D.rail - 0.05, 0.255, z + s * 0.385], [X + 0.02, 0.255, z + s * 0.385], 0.02, 8);
    }
    slab(m, [X - 0.07, 0.135, -0.135], [X + 0.05, 0.185, 0.135], 0.01); slab(m, [X - 0.06, 0.475, -0.12], [X + 0.05, 0.52, 0.12], 0.01); m.use(F.iron); spring(m, X - 0.005, 0, 0.19, 0.475); spring(m, X - 0.005, 0, 0.19, 0.475, 0.03);
    m.use(F.grime); slab(m, [X - 0.03, 0.505, -A - 0.12], [X + 0.012, 0.535, A + 0.12], 0.004);
    // Track brake: a block of Douglas fir that is pressed on the rail between the wheels
    m.use(F.pine); m.at({ p: [D.rail - 0.045, 0, 0], r: [0, PI / 2, 0] }, () => m.extrude([[-0.318, 0.05], [-0.285, 0.008], [0.285, 0.008], [0.318, 0.05], [0.318, 0.098], [0.283, 0.098], [0.262, 0.05], [-0.262, 0.05], [-0.283, 0.098], [-0.318, 0.098]], 0.09, { bevel: 0.003, smooth: 0.1 }));
    m.use(F.grime); slab(m, [D.rail - 0.035, 0.052, -0.25], [D.rail + 0.035, 0.115, 0.25], 0.008); slab(m, [D.rail - 0.02, 0.1, -0.05], [D.rail + 0.02, 0.3, 0.05], 0.006); m.use(F.iron); for (const z of [-0.18, 0.18]) m.rod([D.rail, 0.1, z], [D.rail, 0.42, z * 0.4], 0.012, 6);
  });
  m.use(F.grime); slab(m, [-X, 0.40, -0.13], [X, 0.50, 0.13], 0.012); slab(m, [-X, 0.14, -0.05], [X, 0.18, 0.05], 0.006); for (const s of [-1, 1]) slab(m, [-X - 0.02, 0.45, s * (A + 0.14) - 0.02], [X + 0.02, 0.52, s * (A + 0.14) + 0.02], 0.005);
}

// hatch: [half its width, from, to], the pit under the gripman (section.js)
export function under(m, L, hatch = null) {
  for (const z of [D.truckF, D.truckR]) m.at({ p: [0, 0, z] }, () => truck(m));
  // Underframe: sills, needle beams and floor boards seen from below.
  m.use(F.dark); if (hatch) { const [w, a, b] = hatch; slab(m, [-1.0, 0.645, -4.08], [1.0, 0.70, a - 0.012], 0); slab(m, [-1.0, 0.645, b + 0.012], [1.0, 0.70, 3.0], 0); slab(m, [-1.0, 0.645, a - 0.012], [-w - 0.012, 0.70, b + 0.012], 0); slab(m, [w + 0.012, 0.645, a - 0.012], [1.0, 0.70, b + 0.012], 0); } else slab(m, [-1.0, 0.645, -4.08], [1.0, 0.70, 3.0], 0); slab(m, [-0.98, 0.56, 3.0], [0.98, 0.615, 3.98], 0);
  m.mirrorX(() => { slab(m, [0.28, 0.53, -4.1], [0.38, 0.65, 4.05], 0.006); slab(m, [0.86, 0.53, -4.1], [0.955, 0.65, 3.02], 0.006); });
  for (const z of [-4.0, -3.45, -1.75, -0.92, 0.2, 2.0, 2.95]) slab(m, [-0.97, 0.52, z - 0.05], [0.97, 0.63, z + 0.05], 0.005);
  m.use(F.iron); m.mirrorX(() => { m.tube([[0.62, 0.55, -0.9], [0.62, 0.36, -0.35], [0.62, 0.36, 0.0], [0.62, 0.55, 0.3]], 0.012, 6); m.rod([0.18, 0.44, -1.7], [0.18, 0.44, 0.35], 0.014, 6); });
  m.use(F.dark); slab(m, [-0.24, 0.36, -0.85], [0.24, 0.56, -0.15], 0.01); slab(m, [0.42, 0.40, 2.15], [0.72, 0.55, 2.7], 0.01); slab(m, [-0.7, 0.42, 2.2], [-0.4, 0.55, 2.6], 0.01);
  // Grip: shank plates running down through the slot to the cable
  m.use(F.worn); slab(m, [-0.012, 0.004, D.truckF - 0.16], [0.012, 0.66, D.truckF + 0.16], 0.002); m.use(F.grime); slab(m, [-0.05, 0.30, D.truckF - 0.24], [-0.02, 0.64, D.truckF + 0.24], 0.005); slab(m, [0.02, 0.30, D.truckF - 0.24], [0.05, 0.64, D.truckF + 0.24], 0.005);
  // Front fender carried by the leading truck, with rounded lower ears
  m.at({ r: [0, PI, 0] }, () => { const z = 3.936, half = [[0.05, 0.082], [0.655, 0.082], [0.70, 0.088], [0.738, 0.108], [0.758, 0.138], [0.756, 0.172], [0.735, 0.205], [0.70, 0.235], [0.672, 0.27], [0.66, 0.31], [0.66, 0.372]], out = [...half, ...half.slice().reverse().map(([x, y]) => [-x, y])]; const hole = rrect(-0.041, 0.14, 0.041, 0.252, 0.038, 5);
    m.use(F.plate); plate(m, out, z - 0.012, z, [hole], 0.003, { smooth: 0.5 }); const X = 0.754, y0 = 0.085, y1 = 0.37, Z = z + 0.0009, wide = y => { let i = 1; while (i < half.length - 1 && half[i][1] < y) i++; const [a, b] = [half[i - 1], half[i]]; return a[0] + (b[0] - a[0]) * Math.min(1, Math.max(0, (y - a[1]) / (b[1] - a[1] || 1))) - 0.004; }; // grime is painted on in four fields round the hole
    m.use({ ...F.plate, decal: L.fender }); const P = (x, v) => m.vert([x, y0 + (y1 - y0) * v, Z], [0, 0, 1], 0.5 + x / X / 2, v); for (let j = 0; j < 14; j++) for (const s of [1, -1]) { const a = j / 14, b = (j + 1) / 14, p = wide(y0 + (y1 - y0) * a), q = wide(y0 + (y1 - y0) * b), k = s > 0 ? [P(0.043, a), P(p, a), P(q, b), P(0.043, b)] : [P(-p, a), P(-0.043, a), P(-0.043, b), P(-q, b)]; m.face(k[0], k[1], k[2]); m.face(k[0], k[2], k[3]); }
    for (const [a, b] of [[y0, 0.138], [0.254, y1]]) { m.use({ ...F.plate, decal: sub(L.fender, 0.5 - 0.043 / X / 2, 0.5 + 0.043 / X / 2, (a - y0) / (y1 - y0), (b - y0) / (y1 - y0)) }); m.quad([-0.043, a, Z], [0.043, a, Z], [0.043, b, Z], [-0.043, b, Z], [0, 0, 1]); }
    m.use(F.grime); for (const [x, y] of [[0.655, 0.15], [-0.655, 0.15], [0.6, 0.335], [-0.6, 0.335]]) m.at({ p: [x, y, z - 0.002], r: [PI / 2, 0, 0] }, () => m.cyl(0.013, 0.011, 0.01, 8)); });
  m.use(F.grime); m.mirrorX(() => { slab(m, [0.42, 0.30, -3.93], [0.50, 0.40, D.truckF - D.axle - 0.1], 0.006); m.rod([0.46, 0.39, -3.9], [0.46, 0.56, -3.6], 0.014, 6); });
}
