// The two decks and five ramps use the same stations for driving and
// construction. In each section (x, z) is the axis, (nx, nz) the outward
// direction, and h and k the two edge heights at offsets a and b.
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

export function sections(sw, se) {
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
  return [W, E, entry, off, south, east, hill];
}
