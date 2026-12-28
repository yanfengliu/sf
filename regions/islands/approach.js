// The Yerba Buena transition. From the tunnel, the two levels first
// separate vertically, then fan out to the two boxes of the east span.
import { STY } from '../../src/world/assets/landmarks/styles.js';
import { bore } from './bore.js';
import * as tube from './tunnel.js';
import * as axes from './spans.js';

const mix = (a, b, f) => a + (b - a) * f;
const part = (u, a, b) => Math.max(0, Math.min(1, (u - a) / (b - a)));
const link = (a, b) => [...a, ...b.slice(1)];
const half = 12.6;

// Stations go from the island towards Oakland on both levels. Give the
// ends the exact normal of the first section on the long span.
function rail(p, width, depth, end) {
  const row = [];
  for (let i = 1; i < p.length; i++) {
    const a = p[i - 1], b = p[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5.4);
    for (let j = 0; j < n; j++) row.push(a.map((q, k) => mix(q, b[k], j / n)));
  }
  row.push(p.at(-1));
  let u = 0;
  const st = row.map(([x, z, y], i) => {
    const a = row[i ? i - 1 : i], b = row[i + 1] ?? row[i];
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    u += Math.hypot(x - a[0], z - a[1]);
    return { x, z, y, nx: (a[1] - b[1]) / d, nz: (b[0] - a[0]) / d, u,
      a: -width, b: width, h: y, k: y, depth: typeof depth === 'number' ? depth : depth(x) };
  });
  if (end) {
    Object.assign(st.at(-1), { nx: end.nx, nz: end.nz });
    for (const e of st) e.u += end.u - u;
  }
  return st;
}

// Where a ramp shares the deck, stop the concrete barrier at the fork.
// Use the same cross sections for the wedge between the two roads. Its
// inner edge touches the main road exactly up to the tip of the island.
function fork(main, ramp, side, tail) {
  const out = [], st = tail ? ramp.slice().reverse() : ramp;
  let start = 0, previous;
  for (const e of tail ? main.slice().reverse() : main) {
    const ahead = q => ((q.x - e.x) * e.nz - (q.z - e.z) * e.nx) * (tail ? -1 : 1);
    if (ahead(st[0]) > 0) { previous = e; continue; }
    let j = start;
    while (j + 1 < st.length && ahead(st[j + 1]) < 0) j++;
    if (j + 1 === st.length) break;
    const p = st[j], q = st[j + 1], f = -ahead(p) / (ahead(q) - ahead(p));
    const distance = side * ((mix(p.x, q.x, f) - e.x) * e.nx + (mix(p.z, q.z, f) - e.z) * e.nz);
    const wide = mix(p.b, q.b, f), outer = distance + wide;
    if (outer < half + 0.12) { previous = e; continue; }
    if (!out.length) {
      const b = previous ?? e;
      out.push({ ...b, a: side * half, b: side * half, depth: p.depth });
    }
    const open = distance - wide < half;
    if (open) e.gap = side;
    const inner = Math.max(half, distance - wide);
    const raw = mix(e.y, mix(p.y, q.y, f), part(outer, half, half + 6));
    // At a fork the two lidar profiles describe the axes, not both
    // edges of the gore. Limit the bank shared with the main road and
    // ease the remaining difference into the separated ramp.
    const bank = (outer - inner) * 0.05;
    const h = e.y + Math.max(-bank, Math.min(bank, raw - e.y));
    const k = mix(e.y, h, part(inner, half, half + 1.2));
    out.push({ ...e, gap: 0, a: side > 0 ? inner : -outer, b: side > 0 ? outer : -inner,
      h: side > 0 ? k : h, k: side > 0 ? h : k, depth: p.depth, join: open ? -side : 0 });
    start = j;
    if (!open) {
      // Leave the shared normal once there is room for a full section.
      // Keeping it through the sharp eastbound turn folds the outer edge
      // back across the lane as the two directions become perpendicular.
      const last = out.at(-1), x = e.x + side * e.nx * distance, z = e.z + side * e.nz * distance;
      const nx = mix(p.nx, q.nx, f), nz = mix(p.nz, q.nz, f), len = Math.hypot(nx, nz);
      Object.assign(last, { x, z, nx: nx / len, nz: nz / len, a: -wide, b: wide, y: h, k: h, h });
      for (let i = j + 1; i < st.length; i++) {
        const r = st[i], d = Math.hypot(r.x - x, r.z - z);
        if (i === j + 1 && d <= 1.4) continue;
        const t = Math.min(1, d / 33), dh = (h - raw) * (1 - t * t * (3 - 2 * t));
        out.push({ ...r, h: r.h + dh, k: r.k + dh, y: r.y + dh });
      }
      return tail ? out.reverse() : out;
    }
  }
  throw new Error('No transition from ramp to east span');
}

const pad = 0xc7c3b9, sidewall = 0xb0aba1, deck = 0x898781, median = 0xd9d8d2;
const pt = (e, t, dy = 0) => [e.x + e.nx * t, (e.a === e.b ? e.h : mix(e.h, e.k, (t - e.a) / (e.b - e.a))) + dy, e.z + e.nz * t];

// Close the exposed ends of the barriers at openings and bridge seats.
// Carry the slope of the toe right through the end face.
function stop(G, e, edge, side, forward) {
  const lip = (a, h) => pt(e, edge - a * side, h);
  const plate = (a, h, b, k) => {
    const p = [lip(0, h), lip(0, k), lip(b, k), lip(a, h)];
    if (forward === (side > 0)) p.reverse();
    G.quad(...p.flat(), 0, h, a, k);
  };
  G.use(sidewall, { sty: STY.formwork });
  plate(.48, 0, .25, .42);
  const width = mix(.25, .225, (.81 - .42) / (1.04 - .42));
  plate(.25, .42, width, .81);
  G.use(0xf4c351, { sty: STY.smooth, ex: 42 });
  plate(width, .81, .225, 1.04);
}

function box(G, st, large, split = false) {
  let u = large ? st[0].u : 0;
  for (let j = 1; j < st.length; j++) {
    const e = st[j - 1], f = st[j];
    const v = large ? f.u : u + Math.hypot(...[0, 2].map(i => pt(e, (e.a + e.b) / 2)[i] - pt(f, (f.a + f.b) / 2)[i]));
    const band = (col, sty, a, b, c, d, h = 0, k = 0, l = h, m = k) => {
      G.use(col, { sty });
      if (a === b && h === k) return G.tri(...pt(f, c, l), ...pt(e, a, h), ...pt(f, d, m));
      if (c === d && l === m) return G.tri(...pt(f, c, l), ...pt(e, a, h), ...pt(e, b, k));
      G.quad8(...pt(f, c, l), ...pt(e, a, h), ...pt(e, b, k), ...pt(f, d, m),
        v, c, u, a, u, b, v, d);
    };
    band(deck, large ? STY.lanes5 : STY.asphalt, e.a, e.b, f.a, f.b);
    const web = large ? STY.steel : STY.formwork, J = large ? 5.1 : 1.12;
    const E = Math.min(J, (e.b - e.a) * 0.29), F = Math.min(J, (f.b - f.a) * 0.29);
    const edge = large ? Math.min(1.6, e.depth * 0.61) : 0.43;
    const rim = large ? Math.min(1.6, f.depth * 0.61) : 0.43;
    band(sidewall, web, e.a, e.a, f.a, f.a, -edge, 0, -rim, 0);
    band(sidewall, web, e.b, e.b, f.b, f.b, 0, -edge, 0, -rim);
    band(pad, web, e.a + E, e.a, f.a + F, f.a, -e.depth, -edge, -f.depth, -rim);
    band(pad, web, e.b, e.b - E, f.b, f.b - F, -edge, -e.depth, -rim, -f.depth);
    band(sidewall, web, e.b - E, e.a + E, f.b - F, f.a + F, -e.depth, -e.depth, -f.depth, -f.depth);

    // Cast safety barriers with sloping toes, a bright lip and a dark seam.
    for (const s of [-1, 1]) {
      const open = p => p.gap === s || p.join === s;
      if (open(e) || open(f) || Math.min(e.b - e.a, f.b - f.a) < 0.8) continue;
      const x = s < 0 ? e.a : e.b, z = s < 0 ? f.a : f.b;
      const thin = p => !p || open(p) || p.b - p.a < .8;
      if (thin(st[j - 2])) stop(G, e, x, s, false);
      if (thin(st[j + 1])) stop(G, f, z, s, true);
      const points = [[0.48, 0], [0.25, 0.42], [0.225, 1.04], [0, 1.04], [0, 0]];
      if (s < 0) points.reverse();
      for (let k = 1; k < points.length; k++) {
        const [a, h] = points[k - 1], [b, l] = points[k];
        band(h === l ? median : pad, STY.concrete, x - s * a, x - s * b, z - s * a, z - s * b, h, l);
      }
      const a = x - s * 0.84, b = z - s * 0.84;
      band(s < 0 && !large ? 0xe1b859 : 0xeceae1, STY.concrete, a - 0.077, a + 0.077, b - 0.077, b + 0.077, 0.018, 0.018);
    }
    if (split && (e.b - e.a) > 8.2 && f.b - f.a > 8.2 && !e.join && !f.join && Math.floor((j + 1) / 2) % 2) {
      band(0xeceae1, STY.concrete, -0.075, 0.075, -0.075, 0.075, 0.02, 0.02);
    }
    u = v;
  }
}

// Stepped concrete towers and narrow recessed panels of the east portal.
// The upper deck crosses the full width of the arch, above the other road.
function portal(G) {
  const [x, z] = tube.locate(tube.span, .54);
  G.at(x, 0, z, Math.atan2(tube.c, -tube.s));
  const face = 0xe2ddcf, lintel = 0xf1eddf;
  G.use(face, { sty: STY.formwork, seed: 21 });
  G.arcade(-19.5, 0, 19.5, 0, 41.5, 69.8, {
    w: 26.6, sill: 47.4, spring: 56.7, rise: 10.3, depth: .9, seg: 26,
  });
  G.box(-18.9, 68.95, -7.7, 18.9, 70, 0.21);
  G.box(-15.7, 66.86, -0.1, 15.7, 67.36, 0.3);
  // Settle the crown against the mountain behind it.
  G.box(-14.1, 67.4, -9, 14.1, 69.36, 0.1);
  for (let i = -6; i <= 6; i++) {
    G.use(0x9c9486, { sty: STY.concrete });
    G.box(i * 2.1 - 0.94, 67.52, 0.1, i * 2.1 + 0.94, 68.68, 0.15);
    G.use(lintel, { sty: STY.concrete });
    for (let j = -2; j <= 2; j++) G.box(i * 2.1 + j * 0.34 - 0.076, 67.48, 0.13, i * 2.1 + j * 0.34 + 0.076, 68.75, 0.25);
  }
  for (const s of [-1, 1]) {
    const a = s * 17.4;
    G.use(face, { sty: STY.formwork, seed: 22 });
    G.box(a - 3.6, 42, -7.4, a + 3.6, 71.2, 1);
    G.box(a - 2.83, 71.2, -6.6, a + 2.83, 72.05, 0.42);
    G.box(a - 2.18, 72.05, -6.18, a + 2.18, 72.51, -0.05);
    G.use(0x625e56, { sty: STY.dark });
    G.box(a - 1.52, 55.56, 1, a + 1.52, 68.81, 1.04);
    G.use(lintel, { sty: STY.concrete });
    for (let j = -2; j <= 2; j++) G.box(a + 0.64 * j - 0.13, 55.3, 0.99, a + 0.64 * j + 0.13, 68.93, 1.26);
    G.box(a - 3.71, 69.4, -7.55, a + 3.71, 70.2, 1.23);
    G.box(a - 3.6, 52.4, 1, a + 3.6, 55.5, 2);
  }
}

// Single columns under the ramps and pairs under the wider spans.
function supports(G, st, places, radius = 1.1) {
  for (const [x, z, ...offsets] of places) {
    const d2 = e => (e.x - x) ** 2 + (e.z - z) ** 2;
    const e = st.reduce((a, b) => d2(a) < d2(b) ? a : b), h = e.y - e.depth;
    G.at(e.x, 0, e.z, Math.atan2(e.nx, e.nz));
    G.use(pad, { sty: STY.formwork, seed: 73 });
    for (const t of offsets) {
      G.cyl(0, t, radius, 0, h, 14, false);
      G.cyl(0, t, radius + 0.17, h - 1.2, h + 0.1, 14, true);
    }
    if (offsets.length > 1) G.box(-1.56, h - 1.5, offsets[0] - 1.28, 1.56, h + 0.16, offsets.at(-1) + 1.28);
  }
}

// The two boxes overlap in plan for the first 300 metres. Carry the
// high box over the lower lanes, then shorten the crossheads as the
// roads separate. Avoid the paths skirting the piers below Macalla.
function stacked(G, W) {
  for (const [x, a, b] of [
    [4813, -10.9, 18.6], [4841, -10.6, 19.1], [4858, -10.6, 19.4],
    [4898, -11.7, 19.95], [4941, -10.1, 22.8],
    [4970, -9.2, -2.9], [4991, -8.3, 1.25], [5012, -7.6, 5.5],
  ]) {
    const e = W.reduce((a, b) => Math.abs(a.x - x) < Math.abs(b.x - x) ? a : b);
    G.at(e.x, 0, e.z, Math.atan2(e.nx, e.nz));
    G.use(0xc4c1b9, { sty: STY.formwork, seed: 71 });
    const h = e.y - e.depth, head = b > 12 ? 0.8 : 1.4;
    for (const t of [a, b]) {
      G.cyl(0, t, 1.18, 0, h - head, 16, false);
      G.cyl(0, t, 1.34, h - head - 0.85, h - head + 0.03, 16, true);
    }
    // Past the fork the lower traffic passes the short end of the cap.
    // Seat the cap under the web with a 70 cm setback. Extend it across
    // both decks only where its outer column stands beyond the roadway.
    const end = b > 12 ? b + 1.4 : 6.8;
    G.box(-1.45, h - head, Math.min(-10, a - 1.4), 1.45, h + 0.12, end);
  }
}

function bearing(G, e) {
  G.use(0xb7b1a5, { sty: STY.formwork, seed: 73 });
  G.at(e.x, 0, e.z, Math.atan2(e.nx, e.nz));
  G.box(-0.64, e.y - 4.35, e.a + 0.22, 0.64, e.y - 0.41, e.b - 0.22);
  G.box(-0.12, e.y - 1.16, e.a + 0.025, 0.12, e.y - 0.018, e.b - 0.025);
}

export function approach(G, sw, se) {
  const road = (p, st) => {
    const n = st.findIndex(e => e.x >= 5122);
    const shape = link(p, st.slice(0, n + 1).map(({ x, z, y }) => [x, z, y]));
    // The underside is shallow over the old road climbing to Macalla.
    const row = rail(shape, half, u => {
      const slab = 2.15 + 1.05 * part(u, 4890, 4980) + 2.2 * part(u, 5000, st[n].x);
      const crossing = st === se ? part(u, 4886, 4908) * (1 - part(u, 4940, 4988)) : 0;
      return mix(slab, 0.98, crossing);
    }, st[n]);
    Object.assign(row[0], { nx: tube.s, nz: tube.c });
    return row;
  };
  const W = road(axes.upper, sw), E = road(link(axes.lower, axes.under), se);
  const up = rail(link(axes.westEntry, axes.westLoop).reverse(), 5.85, 1.72);
  const down = rail(link(axes.westOff, axes.westEnd).reverse(), 4.05, 1.87);
  const hill = rail(link(axes.treasure, axes.end), 3.98, 1.26);
  const loop = rail(link(link(axes.branch, axes.over), axes.exit), 4.04, 1.52);
  const sky = rail(link(axes.eastEntry, axes.eastOn), 3.78, 1.73);
  const entry = fork(W, up, -1, false), off = fork(W, down, -1, true);
  const south = fork(E, loop, 1, false), east = fork(E, sky, 1, true);
  G.at();
  box(G, W, true);
  box(G, E, true);
  box(G, entry, false, true);
  for (const st of [off, south, east, hill]) box(G, st, false);
  portal(G);
  bore(G);
  for (const e of [entry.at(-1), off[0], south.at(-1), east[0], hill[0], hill.at(-1)]) bearing(G, e);
  stacked(G, W);
  supports(G, entry, [[4858, -1210, 0], [4898, -1225, 0], [4921, -1202, 0]]);
  supports(G, off, [[4861, -1231, 0], [4889, -1241, 0], [4930, -1238, 0], [4968, -1260, 0], [4997, -1293, 0]]);
  supports(G, east, [[4930, -1106, 0], [4969, -1162, 0], [4996, -1199, 0]]);
  supports(G, W, [[5031, -1304, -6, 6], [5063, -1344, -6, 6], [5100, -1383, -6, 6]], 1.5);
  supports(G, E, [[4852, -1060, -5, 5], [4887, -1101, -5, 5], [4910, -1131, -5, 5], [4959, -1190, -6, 6], [5004, -1241, -6, 6], [5054, -1292, -6, 6], [5107, -1342, -6, 6]], 1.5);
  G.at();
  return [W, E, entry, off, south, east, hill];
}
