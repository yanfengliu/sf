// Measured approaches where a long wall hides the hollow between its
// corners, or the retaining bank leaves too little room for one flight.
// Horizontal distances are measured out from the wall. Heights are
// relative to the existing sill, including the step inside its recess.
import { MAT, bar } from './geo.js';
import { RISER, TREAD, landing, stairs } from './fronts.js';

export function approach(K, F, h, p) {
  const c = (h.s0 + h.s1) / 2;
  if (p.alley) return alley(K, F, c, h.floor);
  if (p.twin) {
    const a = h.s0 - 0.045, b = h.s1 + 0.045, y = h.floor, n = Math.ceil(p.flight / RISER - 0.01);
    // The uphill edge meets the earth part way down. Leave full risers
    // in the ground there, and a rail on the exposed downhill edge.
    stairs(K, F, a, b, 0, p.tread * n, y - p.flight, y, { free: '' });
    guard(K, F, [b - 0.035, 0, y], [b - 0.035, p.tread * n, y - p.flight]);
    return;
  }
  if (p.turn) return winding(K, F, c, h.floor, p);
  if (p.bridge) return bridge(K, F, c, h.floor, p);
  const y1 = h.floor, y0 = y1 - p.drop, d0 = p.landing, d1 = d0 + TREAD * Math.ceil(p.drop / RISER - 0.01);
  const a = c - 0.55, b = c + 0.55;
  const { g, st, sd, lod } = K, concrete = [165, 158, 146];
  const cast = { ...K, st: { ...st, baseMat: MAT.STUCCO, baseCol: st.wallCol, stepCol: concrete } };
  landing(cast, F, { s0: a, s1: b, floor: y1, steps: { y0, y1 } }, d0, y0 - 0.85);
  const low = p.drop < 0.7;
  stairs(cast, F, a - 0.12, b + 0.12, d0, d1, y0, y1, low ? { free: '' } : { solid: true });
  // The slab is wider than the top tread. Continue its bedding a
  // finger's width underneath both so neither seam can show the dirt.
  F.box(a, b, y1 - 0.08, y1 - 0.025, -0.015, d0 + 0.02, 'T');
  if (low) return;
  // Tubular rails on the two cheeks, returned into the landing wall.
  g.pen(MAT.METAL, [87, 91, 90], sd);
  for (const x of [c - 0.75, c + 0.75]) {
    const at = (t, h) => F.p(x, y1 + (y0 - y1) * t + h, d0 + (d1 - d0) * t);
    bar(g, F.p(x, y1 + 1.015, 0), at(0, 1.015), 0.022);
    bar(g, at(0, 1.015), at(1, 1.015), 0.022);
    const n = lod > 1 ? 1 : Math.ceil((d1 - d0) / 1.3);
    for (let i = 0; i <= n; i++) bar(g, at(i / n, 0.82), at(i / n, 1.015), 0.019);
  }
}

// The passage is 1.2 m wide. Come and go at either end of a landing
// along the back wall. The west end is 30 cm lower than the east end.
function alley(K, F, c, y) {
  const { g, sd, st } = K, width = 1.075, edge = width - 0.05, pitch = 0.55;
  g.pen(MAT.STONE, st.stepCol, sd, 9);
  F.box(c - pitch, c + pitch, y - 1.9, y, -0.01, width, 'FLRT');
  guard(K, F, [c - pitch, edge, y], [c + pitch, edge, y]);
  for (const [side, drop, n, tread] of [[-1, 1.34, 8, 0.24], [1, 1.10, 6, 0.27]]) {
    g.pen(MAT.STONE, st.stepCol, sd, 9);
    const at = i => c + side * (pitch + i * tread);
    for (let i = 0; i < n; i++) {
      const a = at(i), b = at(i + 1);
      F.box(Math.min(a, b), Math.max(a, b), y - 1.9, y - drop * i / n, -0.01, width, 'FLRT');
    }
    guard(K, F, [at(0), edge, y], [at(n), edge, y - drop]);
  }
}

// A guard along a horizontal or raking edge, with the same outer posts
// and top bar at all scales. Coordinates are [along wall, out, height].
function guard(K, F, a, b) {
  const { g, sd, lod } = K, [x, d, y] = a, [X, D, Y] = b;
  const at = (t, h) => F.p(x + (X - x) * t, y + (Y - y) * t + h, d + (D - d) * t);
  g.pen(MAT.METAL, [51, 60, 62], sd);
  bar(g, at(0, 0.97), at(1, 0.97), 0.026);
  if (lod < 2) bar(g, at(0, 0.15), at(1, 0.15), 0.013);
  const n = Math.ceil(Math.hypot(x - X, d - D) / (lod ? 0.55 : 0.128));
  for (let i = 0; i <= n; i++) {
    const end = !i || i === n, t = i / n;
    bar(g, at(t, end ? -0.04 : 0.14), at(t, 0.97), end ? 0.022 : 0.011);
  }
}

// The bank climbs right back up opposite the door. Carry the entry
// across the drop on two piers, leaving the adjoining fence untouched.
function bridge(K, F, c, y, p) {
  const { g, st, sd } = K, d = p.bridge, a = c - 0.83, b = c + 0.83;
  g.pen(MAT.CONCRETE, st.baseCol, sd);
  for (const k of [1.05, 3.45]) {
    F.box(a + 0.11, b - 0.11, y - 3.1, y - 0.16, k - 0.11, k + 0.11);
    const pt = (x, h) => F.p(x, y - h, k - 0.11);
    g.quad(pt(a + 0.11, 3.1), pt(b - 0.11, 3.1), pt(b - 0.11, 0.16), pt(a + 0.11, 0.16), [-F.n[0], 0, -F.n[1]]);
  }
  g.pen(MAT.STONE, [152, 149, 142], sd, 9);
  F.box(a, b, y - 0.16, y, 0, d);
  for (const x of [a + 0.055, b - 0.055]) {
    guard(K, F, [x, 0.04, y], [x, d * 0.5, y]);
    guard(K, F, [x, d * 0.5, y], [x, d - 0.04, y]);
  }
}

// Two adjoining garage houses. Turn at the far end and again under
// the entry landing. The last flight goes out beside the return flight
// without reaching either driveway or the public sidewalk.
function winding(K, F, c, y, p) {
  // At the rounded corner the outer landing stops before the
  // returning curb. Keep the same rise count and 26.2 cm treads.
  const { g, st, sd } = K, w = p.corner ? 0.475 : 0.525, edge = 3 * w;
  const d0 = p.corner ? 0.78 : 0.915, d1 = p.corner ? 2.09 : 2.225, end = p.corner ? 2.845 : 3.135;
  const rise = p.drop / p.count, h1 = -6 * rise, h2 = -12 * rise;
  const along = s => c + s * p.turn, at = (s, d, h) => F.p(along(s), y + h, d);
  const box = (a, b, d, e, lo, hi, sides, back) => {
    const x = along(a), X = along(b);
    F.box(Math.min(x, X), Math.max(x, X), y + lo, y + hi, d, e, sides);
    if (back) g.quad(at(a, d, lo), at(b, d, lo), at(b, d, hi), at(a, d, hi), [-F.n[0], 0, -F.n[1]]);
  };
  const step = (a, b, d, e, h, inward = false, start = a) => {
    g.pen(MAT.STUCCO, st.wallCol, sd, st.board || 1);
    box(start, b, d, e, -4.04, h - 0.10, inward ? 'LR' : 'FLR', inward || d === 0);
    g.pen(MAT.STONE, st.stepCol, sd, 9);
    box(a, b, d, e, h - 0.10, h, inward ? 'LRTB' : 'FLRTB', inward || d === 0);
  };
  const rail = (x, d, h, X, D, H) => guard(K, F, [along(x), d, y + h], [along(X), D, y + H]);
  // The centre is open under the upper slab. Leave over 2.05 m clear.
  step(-w, edge, 0, d0, 0, false, w);
  step(-w, edge, d1, end, h1);
  step(-edge, w, 0, d0, h2);
  const flight = (a, b, from, to, high, n) => {
    const depth = (to - from) / (n - 1);
    for (let i = 1; i < n; i++) {
      const d = from + depth * (i - 1), e = from + depth * i;
      step(a, b, Math.min(d, e), Math.max(d, e), high - rise * i, depth < 0);
    }
  };
  flight(w, edge, d0, d1, 0, 6);
  flight(-w, w, d1, d0, h1, 6);
  flight(-edge, -w, d0, 3.06, h2, p.count - 12);
  // A louvred vent below the outside landing. Keep the sill and the
  // vent face behind the property line, including the frame.
  if (K.lod < 2) {
    const low = -p.drop + 0.42;
    g.pen(MAT.METAL, [83, 88, 89], sd);
    box(w - 0.37, w + 0.37, end, end + 0.034, low, low + 0.32, 'FLRTB');
    g.pen(MAT.DARK, [33, 37, 39], sd);
    box(w - 0.33, w + 0.33, end + 0.034, end + 0.039, low + 0.035, low + 0.285, 'F');
    if (!K.lod) {
      g.pen(MAT.METAL, [111, 113, 111], sd);
      for (let j = 0; j < 4; j++) {
        const h = low + 0.065 + j * 0.06;
        box(w - 0.33, w + 0.33, end + 0.039, end + 0.058, h, h + 0.018, 'FLRTB');
      }
    }
  }
  const outer = edge - 0.045, inner = w - 0.025;
  rail(-inner, 0.045, 0, -inner, d0, 0);
  rail(-inner, d0, 0, w, d0, 0);
  rail(outer, 0.045, 0, outer, d0, 0);
  rail(outer, d0, 0, outer, d1, h1);
  rail(w, d0, 0, w, d1, h1);
  rail(outer, d1, h1, outer, end - 0.045, h1);
  rail(outer, end - 0.045, h1, -inner, end - 0.045, h1);
  rail(-inner, end - 0.045, h1, -inner, d1, h1);
  rail(-inner, d1, h1, -inner, d0, h2);
  rail(-outer, 0.045, h2, -outer, d0, h2);
  rail(-outer, d0, h2, -outer, 3.06, -p.drop);
}
