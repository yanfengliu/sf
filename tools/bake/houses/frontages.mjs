// How far the front garden runs towards a street beyond the county line.
// The open map has its centre, sometimes the walk too. The aerial photograph
// favours the paved half of a yard over the planted half. These are estimates:
// only the driveway survey in the city tells us there really is a garage.
import { Segments, clamp } from '../lib.mjs';
import { load } from '../../data/index.mjs';
import { southern } from '../things/south.mjs';
import { halfOf, HAND } from '../ground/lines.mjs';
import { SHIFT } from '../../data/kit.mjs';
import { TYPES } from '../../../src/world/buildings/types.js';
import { surveyCorner } from './stable.mjs';

// Ray normal to the wall. Allow a short continuation at the end of a block.
// A drive needs a straighter approach than an entrance at a corner.
function first(lines, x, z, nx, nz, reach, alignment, end = 0) {
  let best = null;
  for (const { a, b, tag } of lines.around(x + nx * reach / 2, z + nz * reach / 2, reach / 2 + end)) {
    const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz), cross = nx * dz - nz * dx;
    if (l < 0.2 || Math.abs(cross) < alignment * l) continue;
    const ax = a[0] - x, az = a[1] - z, d = (ax * dz - az * dx) / cross, s = (ax * nz - az * nx) * l / cross;
    if (d <= 0 || d > reach || s < -end || s > l + end) continue;
    const miss = Math.max(-s, s - l, 0);
    if (!best || d + miss < best.d + best.miss) best = { d, miss, tag, cos: Math.abs(cross) / l };
  }
  return best;
}

export function frontages(ways, ground, who, photo, local) {
  const axes = new Segments(20), walks = new Segments(16), drives = new Segments(8), poles = new Segments(8);
  const tally = { streets: 0, walks: 0, yards: 0, possible: 0, garages: 0 };
  for (const r of ways) {
    if (r.tunnel || r.bridge) continue;
    // Adapt the set's offset to the one used by the street bake. Lamps
    // use the original set, just as in things.mjs.
    const line = r.line.map(([x, z]) => [x + HAND[0] - SHIFT.osm[0], z + HAND[1] - SHIFT.osm[1]]);
    if (r.use === 'sidewalk') walks.line(line, false, r);
    else if (r.use === 'driveway') drives.line(line, false, r);
    else if (/^(residential|secondary|primary|tertiary|unclassified|living_street|trunk)$/.test(r.kind)) {
      const half = r.width ? clamp(r.width / 2, 2.6, 12) : halfOf({ highway: r.kind, lanes: r.lanes, oneway: r.way && r.way !== 'both' ? 'yes' : 'no' });
      axes.line(line, false, { half, wide: /^(secondary|primary|trunk)$/.test(r.kind) });
    }
  }
  const lights = load('lights').filter(l => l.z > 10300);
  for (const l of [...lights, ...southern({ roads: ways, lights }).lamps]) poles.add([l.x, l.z], [l.x, l.z], l);

  // Mapped sidewalks are centrelines. Take the house side of a walk roughly
  // 1.8 metres wide. Discard walks belonging to the other side or to a path.
  function street(x, z, nx, nz, self) {
    const road = first(axes, x, z, nx, nz, 32, 0.65, 3);
    if (!road || road.d < 2.8) return null;
    const { d, cos, tag } = road;
    for (let s = 1; s < d - 2; s += 0.85) {
      const w = who(x + nx * s, z + nz * s);
      if (w && w !== self) return null;
    }
    const walk = first(walks, x, z, nx, nz, d - 2, 0.7, 0.5), width = walk && (d - walk.d) * cos;
    const measured = walk && Math.abs(width - tag.half - 0.9) < 2.8;
    const curb = measured ? walk.d + 0.9 / cos : d - tag.half / cos;
    const yard = Math.max(0, curb - 1.8 / cos);
    return { curb, yard, measured, ...road };
  }

  // One strip of pavement, sampled well inside the yard so the roof and the
  // sidewalk don't count. A tree or deep shadow is weak evidence at best.
  function paving(x, z, nx, nz, length, width) {
    if (length < 1.8) return 0;
    const { x0, z0, size, W, H, data } = photo;
    let sum = 0, n = 0;
    for (let d = 0.9; d < length - 0.3; d += 0.75) for (const t of [-0.3, 0, 0.3]) {
      const i = Math.floor((x + d * nx - t * width * nz - x0) * W / size), j = Math.floor((z + d * nz + t * width * nx - z0) * H / size);
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const p = (j * W + i) * 3, r = data[p], g = data[p + 1], b = data[p + 2];
      sum += g > r + 6 && g > b + 6 ? -1 : clamp((Math.min(r, g, b) - 80) / 90, -0.3, 1);
      n++;
    }
    return sum / (n || 1);
  }

  function plan(b, self, kind, shops) {
    const faces = b.W.filter(w => w.road).sort((a, b) => b.l - a.l);
    if (!faces.length) return { depth: 0 };
    tally.streets++; if (faces[0].road.measured) tally.walks++;
    const depth = w => clamp(Math.floor((w.road.yard + 0.08) / 0.4), 0, 15);
    const result = { depth: depth(faces[0]) };
    if (result.depth) tally.yards++;
    if (shops || TYPES[kind]?.style >= 5 || b.use && !/RES/.test(b.use) || b.tall < 4.8 || b.A < 45 || b.A > 520) return result;
    tally.possible++;
    // The ramp itself can move the fitted corners. Estimate its position
    // from the elevation survey so changing the ramp cannot move the drive.
    const corner = i => surveyCorner(b, i, ground);
    let best = -Infinity;
    for (const w of faces) {
      const { l, road, nx, nz } = w;
      if (l < 5 || road.cos < 0.86 || road.curb < 1.1 || road.curb > 14 || road.miss > 1) continue;
      const e = b.W.indexOf(w), j = (e + 1) % b.P.length, a = corner(e), slope = (corner(j) - a) / l;
      if (Math.abs(slope) > 0.2) continue;
      const widths = l >= 8.8 && b.year >= 1945 && b.A >= 110 ? [2.5, 4.7] : [2.5];
      for (const width of widths) for (const s0 of [width / 2 + 0.55, l - width / 2 - 0.55]) {
        const s = Math.round(s0 * 10) / 10;
        if (s > 25.5) continue;
        const x = b.X + b.P[e][0] - nz * s, z = b.Z + b.P[e][1] + nx * s, y = a + slope * s;
        const approach = first(axes, x, z, nx, nz, 32, 0.86, 0.8);
        if (!approach || Math.abs(approach.d - road.d) > 2.5 || b.lo + b.tall - y < 3.1) continue;
        const run = road.curb + approach.d - road.d;
        if (run < 1.05) continue;
        let blocked = false, grade = 0;
        for (let d = 0.75; d < run + 0.7 && !blocked; d += 0.75) {
          const u = x + nx * d, v = z + nz * d;
          if (poles.near(u, v, width / 2 + 0.35).tag) { blocked = true; break; }
          for (const k of [-0.49, 0, 0.49]) if (who(u - nz * k * width, v + nx * k * width)) { blocked = true; break; }
        }
        if (blocked) continue;
        for (const d of [run / 2, run]) {
          const h = ground(x + nx * d, z + nz * d);
          grade = Math.max(grade, (Math.abs(h - y) - 0.12) / d);
        }
        if (grade > 0.22) continue;
        // The overview can miss a bank across the yard or a drop just
        // outside the door. Check the finer terrain before placing a drive.
        const lip = local(x + nx * 0.5, z + nz * 0.5, ground);
        const curb = local(x + nx * run, z + nz * run, ground);
        if (Math.abs(lip - y) > 0.6 || Math.abs(curb - y) > 0.25 + 0.25 * Math.max(1, run - 1.5)) continue;
        // On a steep cross street the fitted curb can be on either side
        // of the estimate. Look a metre into the street as well, and reject
        // an abrupt bank between the door and the likely curb.
        for (let d = 1; d <= run; d += 0.5) {
          const h = local(x + nx * d, z + nz * d, ground);
          if (Math.abs(h - y) > 0.3 + 0.28 * d) { blocked = true; break; }
        }
        const into = local(x + nx * (run + 1), z + nz * (run + 1), ground);
        if (blocked || Math.abs(into - y) > 0.2 + 0.25 * Math.max(1, run - 1.5)) continue;
        const drive = drives.near(x + nx * run / 2, z + nz * run / 2, 1.6).tag;
        if (road.tag.wide && !drive && road.yard < 1.5) continue;
        const score = (drive ? 5 : 0) + paving(x, z, nx, nz, Math.min(run - 1.7, 8), width) + (width > 3 ? 0.08 : 0)
          + 1.5 * road.cos - grade * 2 - road.d * 0.055 - Math.max(0, l - 11) * 0.1;
        if (score > best) { best = score; result.garage = [e, Math.round(s * 10), width * 10]; result.depth = depth(w); }
      }
    }
    if (result.garage) tally.garages++;
    return result;
  }
  return { plan, street, tally };
}
