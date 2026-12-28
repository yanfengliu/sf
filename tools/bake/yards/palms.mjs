// C3.4 was still a dig in the overhead survey. Draw the paved routes
// between all three entrances and the street. Store each shape both
// in the coarse planting map and as a straight edge at street height.
import { inPoly } from '../../build/geo.mjs';
import { FENCE, H, SOFT, STONE, W } from '../../../src/world/ground/yards.js';
import { c, s, world, local, lot, main, garden, lobby, johnsonPoint, johnsonSlot } from '../../../regions/islands/portico.js';

export function palmYard(y) {
  if (y.S !== 'N1' && y.S !== 'N2') return;
  const [x0, z0, x1, z1] = y.box, dx = (x1 - x0) / W, dz = (z1 - z0) / H;
  const axis = Math.atan2(-s, c), street = axis - Math.atan(.404);
  const hard = [...y.hard], soft = [...y.soft];
  function colour(stone, r, g, b, turn = axis, shape = 0) {
    const soil = STONE.soft.includes(stone), list = soil ? soft : hard;
    const k = (soil ? SOFT : 1) + list.length / 6;
    if (k >= (soil ? 254 : SOFT)) throw Error('Full palette at C3.4');
    list.push(STONE.names.indexOf(stone), r, g, b, shape, soil ? 0 : Math.round((1 + turn / Math.PI) * 255) % 255);
    return k;
  }
  const walk = colour('concrete', 182, 177, 169);
  const landing = colour('concrete', 202, 197, 182, axis, 1);
  const band = colour('granite', 107, 111, 109);
  const bed = colour('mulch', 108, 88, 66);
  const back = colour('lawn', 115, 130, 77);
  function draw(k, points, site = world) {
    const ring = points.map(a => site(...a)), xs = ring.map(a => a[0]), zs = ring.map(a => a[1]);
    const i0 = Math.max(0, Math.floor((Math.min(...xs) - x0) / dx));
    const i1 = Math.min(W, Math.ceil((Math.max(...xs) - x0) / dx));
    const j0 = Math.max(0, Math.floor((Math.min(...zs) - z0) / dz));
    const j1 = Math.min(H, Math.ceil((Math.max(...zs) - z0) / dz));
    if (i1 <= i0 || j1 <= j0) return;
    y.coats.push({ k, shape: [[ring]] });
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      if (!inPoly(ring, x0 + (i + .5) * dx, z0 + (j + .5) * dz)) continue;
      y.id[j * W + i] = k;
      y.tone[(j >> 2) * (W / 4) + (i >> 2)] = 128;
    }
  }
  const rect = (k, x, z, u, v, site) => draw(k, [[x, z], [u, z], [u, v], [x, v]], site);
  // Carry the west promenade to the corner and around the south end.
  // The existing public walk on the Avenue ends 3.2 m short of the lot.
  draw(walk, [[-3.65, 7.2], [1.5, .8], [8, -2.4], [12, 5], [12, 82.4], [-3.65, 82.4]]);
  rect(back, -3.65, 82.4, 58.5, lot[2][1]);
  rect(back, 4, 76.8, 56, 82.4);
  rect(walk, -3.65, 81.45, 58.5, 83.85);
  rect(walk, 50.4, 73.8, 58.5, 82.4);
  rect(walk, -3.65, 76.8, 7.8, 82.4);
  rect(band, -.85, 5, -.59, 78);
  rect(band, 2.4, 6.9, 2.7, 77.9);
  const m = main.at[1];
  rect(landing, -3.65, m - 3.3, 5, m + 3.3);
  for (const a of [m - 3.5, m + 3.3]) rect(band, -3.65, a, 4.45, a + .2);
  for (const [start, end] of [[10, 16.1], [22.3, 28.2], [32.6, 36], [46.5, 52.4], [59, 63.1], [68.1, 74.3]]) {
    rect(band, -2.7, start - .15, -.58, end + .15);
    rect(bed, -2.54, start, -.75, end);
  }

  // The garden passage shares a long boundary. Reserve a continuous
  // through path beside the wall, with gaps for the door and the lamps.
  rect(walk, 53.7, -17.8, 58.5, 74.6);
  rect(band, 55.34, -14.2, 55.55, 74.6);
  rect(band, 57.16, -14.2, 57.4, 74.6);
  const g = garden.at[1];
  rect(landing, 54.3, g - 2, 58.5, g + 2);
  for (const [start, end] of [[-11.6, -4.1], [1.35, 15.55], [18.2, 25.65], [40.4, 48], [52.5, 62.7], [69, 72.7]]) {
    rect(bed, 57.36, start, 58.5, end);
  }

  // Follow the change of grid on Johnson. Leave a clear concrete
  // apron through the planting, flaring towards the garage crossing.
  const porch = colour('concrete', 185, 181, 174, street);
  const pale = colour('concrete', 202, 197, 182, street, 1);
  const [l] = johnsonSlot(...world(...lobby.at));
  draw(porch, [[-41, 3.8], [-38, 4.35], [13.9, 4.35], [13.9, -2.5], [-36, -2.5]], johnsonPoint);
  const front = (k, a, b, h, d) => rect(k, a, h, b, d, johnsonPoint);
  front(band, -36, 12.7, 2.85, 3.04);
  front(pale, l - 2.2, l + 2.2, -.87, 4.25);
  for (const p of [l - 2.4, l + 2.2]) front(band, p, p + .2, -.4, 4.35);
  draw(pale, [[-3.28, -2], [3.28, -2], [3.28, 2.35], [3.96, 4.35], [-3.96, 4.35], [-3.28, 2.35]], johnsonPoint);
  for (const [a, b] of [[-30, -24.6], [-15.1, -10.7], [4.7, 6.7]]) {
    front(band, a - .16, b + .16, 1.32, 3.04);
    front(bed, a, b, 1.48, 2.88);
  }

  y.hard = Uint8Array.from(hard);
  y.soft = Uint8Array.from(soft);
  y.nHard = hard.length / 6;
  y.nSoft = soft.length / 6;
  // The old boundary returns as one long wall in a full rebuild,
  // or a pair of short fragments in the earlier yard survey.
  y.fences.runs = y.fences.runs.filter(r => {
    if (r.kind !== FENCE.WALL) return true;
    const [a, b] = local(...r.a), [p, q] = local(...r.b);
    if (Math.abs(a - 58.3) > .3 || Math.abs(p - 58.3) > .3) return true;
    const v = (b + q) / 2;
    return v < lot[1][1] || v > lot[2][1];
  });
}
