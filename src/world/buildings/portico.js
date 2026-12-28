// C3.4. Proportions from the public exterior illustrations, window
// arrangement and private spaces invented. The tall dark span looks
// towards the waterfront, between the pale end wings.
import { bar, rng } from './geo.js';
import { Kit, MAT } from './kit.js';
import { balcony } from './parts.js';
import { centre, court, front, local, garden, garage, levels, lobby, main, outline, top, world } from '../../../regions/islands/portico.js';

const caps = [[10, 38, 6, 6.8], [42, 17, 4, 5]];
const chalk = 'E7E5DF', slate = '475665', ink = '303B43', pewter = '9CA7AA';
const rail = { slabCol: [218, 217, 208], railCol: [85, 94, 98] };
const pane = { trim: 0.042, trimCol: ink, sashCol: ink, depth: 0.116, nx: 2, stile: 0.046, bar: 0.019 };
const path = p => [...p, p[0]];
const length = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);

// A continuous plinth, deep mullions and a folded metal edge on
// the glazed corners. Keep projections clear of the moving leaves.
function finish(k, F, holes, e, inside, entry, center) {
  const box = (a, b, h, H, d, D, mat, c, sides) => {
    k.pen(mat, c, k.sd, 1);
    F.box(a, b, k.y(h), k.y(H), d, D, sides);
  };
  const L = F.L, corner = !inside && [0, 3, 5, 6, 8, 9].includes(e);
  const span = e === 10 && !inside;
  if (!inside) {
    const sides = entry ? [[0, center - entry.width / 2 - 0.04], [center + entry.width / 2 + 0.04, L]] : [[0, L]];
    for (const [a, b] of sides) {
      box(a, b, 3.32, 4.95, 0, 0.079, MAT.CONCRETE, 'A4A09A');
      if (!k.lod) box(a, b, 4.91, 4.975, 0.05, 0.135, MAT.METAL, ink);
    }
  }
  const mid = holes.filter(h => h.t === 'win' && h.y0 >= levels[1] && h.y0 < levels[2]);
  const dark = mid.filter(w => span && w.s0 > 24 && w.s1 < 46);
  if (dark.length) {
    const a = dark[0].s0 - 0.16, b = dark.at(-1).s1 + 0.16;
    for (let i = 1; i <= 6; i++) {
      const y = levels[i];
      const lo = i === 1 ? y - 0.61 : y - 0.59, high = i === 6 ? top : y + 0.307;
      box(a, b, lo, high, 0, 0.194, MAT.BRICK, '394D61');
      if (k.lod < 2) box(a, b, y - 0.18, y - 0.127, 0.145, 0.235, MAT.METAL, ink);
    }
    for (let i = 0; i <= dark.length; i++) {
      const x = i ? dark[i - 1].s1 : a, z = i < dark.length ? dark[i].s0 : b;
      box(x, z, levels[1] - 0.62, top, 0, 0.204, MAT.BRICK, i % 2 ? '344655' : '445C70');
    }
    // Shadow and timber beneath the span.
    box(a - 0.05, b + 0.05, 7.68, 7.94, 0, 1.82, MAT.METAL, ink);
    box(a + 0.07, b - 0.07, 7.643, 7.686, 0, 1.76, MAT.WOOD, 'AE7A4E');
  }
  for (let i = inside ? 2 : 1; i <= 6; i++) {
    const y = levels[i], out = corner ? 0.52 : inside ? 0.15 : 0.24;
    if (k.lod < 2 || corner || i === 1 || i === 6) {
      const segments = dark.length ? [[0, dark[0].s0 - 0.16], [dark.at(-1).s1 + 0.16, L]] : [[0, L]];
      for (const [a, b] of segments) {
        if (i === 1 || i === 6 || corner) k.ledge(F, a, b, y - 0.012, out, i === 1 ? 0.34 : 0.212, chalk, 'EFEEE9');
        else box(a, b, y - 0.318, y - 0.2, 0, out, MAT.TRIM, inside ? pewter : 'CBCDC9', 'FLRTB');
      }
    }
  }
  if (!inside && k.lod < 2) {
    for (let i = 1; i < mid.length; i++) {
      const a = mid[i - 1].s1, b = mid[i].s0, center = (a + b) / 2;
      if (dark.includes(mid[i]) || dark.includes(mid[i - 1]) || b - a < 0.41) continue;
      const tone = (i + e) % 6 < 2 ? slate : (i + e) % 3 ? 'D7D9D9' : 'B2BCBF';
      box(a + 0.076, b - 0.076, levels[1], levels[6] - 0.16, 0, 0.096, MAT.STUCCO, tone);
      if (!k.lod) box(center - 0.038, center + 0.038, levels[1] + 0.03, levels[6] - 0.18, 0.098, 0.238, MAT.METAL, '899698');
    }
    const low = holes.filter(h => h.t === 'win' && h.y0 < levels[1] && h.y0 < 6);
    for (const h of low) {
      box(h.s0 - 0.17, h.s0 - 0.04, 4.94, levels[1] - 0.24, 0, 0.136, MAT.METAL, slate);
      if (!k.lod) box(h.s0 - 0.145, h.s0 - 0.066, 4.97, levels[1] - 0.27, 0.14, 0.182, MAT.WOOD, 'AB805D');
    }
  }
  if (!entry) return;
  const a = center - entry.width / 2, b = center + entry.width / 2, car = entry === garage;
  for (const x of [a - 0.167, b + 0.167]) {
    box(x - 0.145, x + 0.145, 3.6, entry.y + 3.06, 0, 0.264, MAT.METAL, ink);
    if (!k.lod && !car) {
      box(x - 0.061, x + 0.061, entry.y + 0.16, entry.y + 2.98, 0.24, 0.294, MAT.WOOD, 'B8875F');
      box(x - 0.095, x + 0.095, entry.y + 1.12, entry.y + 1.56, 0.286, 0.323, MAT.METAL, pewter);
      box(x - 0.068, x + 0.068, entry.y + 1.37, entry.y + 1.49, 0.317, 0.331, MAT.TRIM, '202F35');
    }
  }
  const reach = car ? 0.41 : span ? 2.48 : 1.67, y = entry.y + 2.73, width = car ? 0.42 : 1.31;
  box(a - width, b + width, y - 0.072, y + 0.058, 0, reach, MAT.METAL, ink);
  if (car && k.lod < 2) {
    const lip = (s, t, h, H, d, c) => box(s, t, entry.y + h, entry.y + H, -0.162, d, MAT.METAL, c);
    for (let i = 1; i < 5; i++) lip(a, b, i * 0.514 - 0.025, i * 0.514, -0.128, ink);
    for (let i = 0; i < 6; i++) {
      const x = a + (i + 0.5) * (b - a) / 6;
      lip(x - 0.431, x + 0.431, 1.62, 1.944, -0.124, '778489');
      lip(x - 0.397, x + 0.397, 1.657, 1.91, -0.116, '233642');
      if (!k.lod) lip(x - 0.39, x + 0.39, 1.84, 1.87, -0.112, '697F86');
    }
    if (!k.lod) {
      for (const h of [0.11, 0.62, 1.14, 2.16])
        for (let i = 0; i < 4; i++) lip(a, b, h + i * 0.09, h + i * 0.09 + 0.019, -0.144, '65747E');
      box(b + 0.047, b + 0.289, entry.y + 1.04, entry.y + 1.39, 0.25, 0.32, MAT.METAL, pewter);
      box(b + 0.074, b + 0.26, entry.y + 1.14, entry.y + 1.36, 0.315, 0.33, MAT.METAL, ink);
    }
  }
  if (!car) {
    box(a - width + 0.08, b + width - 0.08, y - 0.123, y - 0.071, 0.08, reach - 0.1, MAT.WOOD, 'BD8D67');
    if (!k.lod) {
      for (let q = 0.2; q < reach - 0.12; q += 0.18)
        box(a - width + 0.11, b + width - 0.11, y - 0.151, y - 0.116, q, q + 0.064, MAT.WOOD, 'A87954');
      for (const p of [a - 0.53, b + 0.53])
        box(p - 0.087, p + 0.087, y - 0.173, y - 0.125, 0.89, 1.12, MAT.LAMP, 'FFE3B1');
    }
  }
}

// Small trees, mounded herbs and strap leaves planted on the deck.
// Work in the same axes as the seat walls. A separate seed keeps the
// leaf silhouettes independent of the fenestration and the visitor plan.
function planting(k) {
  const q = rng(551), leaf = rng(916), g = k.g;
  const herbs = [[63, 86, 54], [83, 98, 66], [73, 99, 83], [94, 108, 65]];
  const color = (c, d) => k.pen(MAT.LEAF, c.map(x => x * d), 4);
  function crown(x, z, y, r, h, c) {
    const n = k.lod ? 5 : 7, lo = [], hi = [], a = q() * 6.28;
    const t = i => a + 2 * Math.PI * i / n;
    for (let i = 0; i < n; i++) {
      const u = r * Math.sin(t(i)), v = r * Math.cos(t(i)), d = 0.72 + 0.28 * q();
      lo.push([x + u * d, k.y(y + q() * 0.14 * h), z + v * d]);
      hi.push([x + u * d * 0.73, k.y(y + (0.45 + q() * 0.3) * h), z + v * d * 0.73]);
    }
    color(c, 0.63);
    g.poly(lo, [0, -1, 0]);
    const peak = [x + 0.05 * r, k.y(y + h * 0.81), z - 0.1 * r];
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, u = Math.sin(t(i + 0.5)), v = Math.cos(t(i + 0.5));
      color(c, 0.71 + q() * 0.2);
      g.quad(lo[i], lo[j], hi[j], hi[i], [0.94 * u, 0.34, 0.94 * v]);
      color(c, 0.89 + q() * 0.09);
      g.poly([hi[i], hi[j], peak], [0.41 * u, 0.91, 0.41 * v]);
    }
    if (k.lod) return;
    // Vary the silhouette without building more branches at a distance.
    for (let i = 0; i < 56; i++) {
      const f = leaf(), angle = a + i * 2.4, u = Math.sin(angle), v = Math.cos(angle);
      const w = r * (0.079 + 0.069 * leaf()), d = r * Math.sqrt(f) * (0.86 + 0.24 * leaf());
      const high = h * (0.81 * Math.sqrt(1 - f) + 0.12 + 0.16 * leaf());
      const at = (p, s, t) => [x + p * d * u - v * s, k.y(y + high - t), z + p * d * v + u * s];
      color(c, 0.79 + 0.61 * leaf());
      g.poly([at(0.56, -w, 0.32 * h), at(0.81, w, 0.22 * h), at(1.05, 0, 0)], [0.61 * u, 0.79, 0.61 * v]);
    }
  }
  function tree(x, z, y, h) {
    const base = [x, k.y(y), z], fork = [x + 0.13, k.y(y + h * 0.48), z - 0.1];
    k.pen(MAT.WOOD, '765E49');
    bar(g, base, fork, 0.085, 6);
    for (let i = 0; i < 4; i++) {
      const t = i * 2.4 + 0.43, dx = Math.sin(t), dz = Math.cos(t);
      const u = x + dx * (i ? 0.62 : 0.21), v = z + dz * (i ? 0.62 : 0.21), a = y + h * (0.81 - i * 0.08);
      k.pen(MAT.WOOD, '765E49');
      bar(g, fork, [u, k.y(a + 0.29), v], 0.045, 5);
      const c = i % 2 ? [83, 115, 74] : [104, 127, 73];
      crown(u, v, a, 0.87, 1.1, c);
      if (!k.lod) crown(u + dx * 0.61, v + dz * 0.61, a + 0.26, 0.45, 0.67, c);
    }
  }
  function fan(x, z, y, r) {
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4, u = Math.cos(a), v = Math.sin(a), h = r * (1.75 - 0.062 * i), d = r * (0.23 + 0.046 * i);
      color([76, 117, 93], 0.85 + q() * 0.41);
      const p = (f, w) => [x + d * u * f + v * w, k.y(y + h * f * (1.5 - f * 0.63)), z + d * v * f - u * w];
      const m = p(0.55, 0.047), n = p(0.55, -0.047);
      g.quad(p(0, -0.024), p(0, 0.024), m, n, [-u, 0.27, -v]);
      g.poly([n, m, p(1, 0)], [-0.71 * u, 0.7, -0.71 * v]);
    }
  }
  const herb = (x, z, y, r) => crown(x, z, y - 0.07, r, r * (0.79 + q() * 0.39), herbs[Math.floor(q() * herbs.length)]);
  return { tree, herb, fan };
}

// In the court, two sheltered seating bays flank the long walk.
// Their posts, the beds and the roof runners all share the site axes.
function above(k, at) {
  const patio = levels[1], roof = levels[6];
  const bounds = (x, z, a, b) => [...at([a, b]), ...at([x, z])];
  const put = (x, z, a, b, y, h, material, color) => k.box(...bounds(x, z, a, b), y, y + h, material, color);
  for (const [u, v, w, l] of caps) {
    put(u, v, u + w, v + l, roof, 2.23, MAT.METAL, pewter);
    put(u - 0.13, v - 0.13, u + w + 0.13, v + l + 0.13, roof + 2.23, 0.17, MAT.TRIM, 'D9DFE1');
    if (k.lod < 2) {
      put(u - 0.035, v + 0.3, u, v + 2.23, roof + 0.3, 1.03, MAT.METAL, ink);
      for (let j = 0; j < 5; j++)
        put(u - 0.12, v + 0.3, u - 0.018, v + 2.23, roof + 0.44 + j * 0.19, 0.04, MAT.METAL, slate);
    }
  }
  if (k.lod < 2) {
    for (const [u, v] of [[11, 14], [11, 53], [45, 39], [45, 53]]) {
      for (let j = 0; j < 3; j++) {
        const z = v + 1.94 * j;
        put(u, z, u + 2.41, z + 1.64, roof, 0.76, MAT.METAL, 'BFC2BD');
        put(u + 0.14, z + 0.16, u + 2.26, z + 1.48, roof + 0.76, 0.045, MAT.METAL, '657275');
        if (!k.lod) for (let i = 0; i < 7; i++)
          put(u + 0.16, z + 0.2 + i * 0.2, u + 2.24, z + 0.24 + i * 0.2, roof + 0.805, 0.058, MAT.METAL, pewter);
      }
      const [x, z] = at([u + 2.95, v + 4]);
      k.vent(x, z, roof, 1.08, 0.146);
      k.vent(x, z + 1, roof, 0.78, 0.092);
    }
  }
  for (const [u, v] of [[25, 20], [33.4, 56]]) {
    put(u - 3.4, v - 3.15, u + 3.4, v + 3.15, patio, 0.045, MAT.CONCRETE, 'CECBB9');
    for (const dx of [-3, 3]) for (const dz of [-2.6, 2.6])
      put(u + dx - 0.09, v + dz - 0.09, u + dx + 0.09, v + dz + 0.09, patio, 2.94, MAT.METAL, ink);
    k.lattice(...bounds(u - 3.28, v - 2.91, u + 3.28, v + 2.91), patio + 3.04, 4, 18, 0.12, 0.17, 'AA774E');
    if (k.lod < 2) {
      for (const dz of [-1.56, 1.56])
        k.sofa(...bounds(u - 1.55, v + dz - 0.53, u + 1.55, v + dz + 0.53), patio + 0.05, dz < 0 ? 's' : 'n', 'B7CDCD');
      const [x, z] = at([u, v]);
      k.table(x, z, patio + 0.045, 1.91, 0.92, 0.48);
      k.pot(x - 2.2, z - 1.83, patio + 0.045, 0.41, 0.62, '7D7D73');
    }
  }
  const { tree, herb, fan } = planting(k);
  for (const v of [32.2, 44.8]) {
    put(3.02, v, 4, v + 5.8, 3.92, 0.78, MAT.CONCRETE, 'A9A69F');
    put(3.02, v, 4, v + 5.8, 4.7, 0.08, MAT.METAL, ink);
    put(3.12, v + 0.1, 3.9, v + 5.7, 4.78, 0.017, MAT.DARK, '574D36');
    if (k.lod === 2) continue;
    for (let i = 0; i < 9; i++) {
      const [x, z] = at([3.51, v + 0.5 + i * 0.6]);
      if (!k.lod && i % 3 === 1) fan(x, z, 4.78, 0.49);
      else herb(x, z, 4.78, 0.34 + 0.037 * (i % 3));
    }
  }
  for (const [u, v] of [[23, 28], [32, 24.5], [32, 39], [23, 43]]) {
    put(u, v, u + 3.1, v + 10, patio, 0.51, MAT.CONCRETE, 'CAC6B7');
    put(u + 0.12, v + 0.12, u + 2.98, v + 9.88, patio + 0.51, 0.035, MAT.DARK, '655F41');
    const y = patio + 0.545, north = v < 30;
    tree(...at([u + 1.52, v + (north ? 6.74 : 3.2)]), y, north ? 3.86 : 3.42);
    if (k.lod === 2) continue;
    const x = u < 28 ? u + 3.1 : u;
    put(x - 0.28, v + 1.5, x + 0.28, v + 8.5, patio + 0.51, 0.066, MAT.WOOD, '835E39');
    if (!k.lod) for (let i = 0; i < 5; i++)
      put(x - 0.28 + i * 0.115, v + 1.5, x - 0.18 + i * 0.115, v + 8.5, patio + 0.576, 0.028, MAT.WOOD, 'BE8F5F');
    for (let i = 0; i < 8; i++) {
      const z = v + 0.83 + i * 1.17 + 0.11 * Math.cos(i * 3.41);
      herb(...at([u + 0.9 + 0.11 * Math.sin(i * 5), z]), y, 0.61 + 0.08 * (i % 3));
      herb(...at([u + 2.1 - 0.11 * Math.sin(i * 4), z + 0.16]), y, 0.74 - 0.076 * (i % 4));
      if (!k.lod && i % 2 === 0) fan(...at([u + 1.53, z + 0.44]), y - 0.018, 0.71);
    }
  }
}

function draw(r, lod) {
  const k = new Kit(r, lod, chalk, ink), c = Math.cos(r.a), s = Math.sin(r.a);
  // The packed axes are taken from a rounded edge. Use the actual
  // basis again to keep every threshold on the surveyed pavement.
  const at = p => {
    const [x, z] = world(...p), a = x - r.o[0], b = z - r.o[1];
    return [a * c - b * s, a * s + b * c];
  };
  const wall = outline.map(at), inside = court.map(at).reverse();
  const door = [lobby, garage, main, garden];
  function face(a, b, e, light) {
    const L = length(a, b), holes = [], decks = [], ground = light ? 1 : 0;
    const entry = !light && door.find(q => q.e === e);
    const center = entry && length(a, at(entry.at));
    for (let h = ground; h < 6; h++) {
      const y = levels[h], f = h ? 0.32 : 0.74, hi = y + (h ? 2.7 : 3.35);
      const bays = (A, B) => {
        const n = Math.round((B - A) / (light ? 3.9 : 3.55));
        for (let i = 0; i < n; i++) {
          const pitch = (B - A) / n, x = A + pitch * i, z = x + pitch;
          if (pitch < 1.9) continue;
          const wide = !light && [0, 3, 5, 6, 8, 9].includes(e);
          const bay = e === 10 && x > 24 && z < 46;
          const step = h && !bay && !wide && (i + e) % (light ? 5 : 4) === 1;
          const w = step ? 0.23 : bay || wide || !h ? 0.19 : 0.46;
          holes.push(k.win(x + w, z - w, y + (step ? 0.052 : f), hi, { ...pane, trim: !lod && h < 2 ? 0.042 : 0, nx: pitch > 3.9 ? 3 : 2 }));
          if (step) decks.push([x + 0.05, z - 0.05, y]);
        }
      };
      if (!h && entry) {
        const x = center - entry.width / 2, z = center + entry.width / 2;
        bays(0, x - 0.16);
        if (entry === garage) holes.push(k.garage(x, z, entry.y, entry.y + 2.57, { col: slate, kind: 3 }));
        else {
          holes.push(k.door(x, z, entry.y, entry.y + 2.54, { col: ink, depth: 0.16, n: 2, glass: true, nx: 1, ny: 1 }));
          holes.push(k.win(x, z, entry.y + 2.81, hi, pane));
        }
        bays(z + 0.16, L);
      } else bays(0, L);
    }
    const blue = !light && [5, 6, 8, 9].includes(e);
    const F = k.wall(a, b, light ? levels[1] : 3.25, top, holes, { col: blue ? slate : chalk, mat: blue ? MAT.BRICK : MAT.STUCCO });
    finish(k, F, holes, e, light, entry, center);
    for (const [x, z, y] of decks) balcony(F, x, z, k.y(y), light ? 1.03 : 1.39, 'glass', rail, lod ? 2 : 0, k.sd);
  }
  for (const line of [wall, inside]) {
    line.forEach((p, e) => face(p, line[(e + 1) % line.length], e, line === inside));
    k.parapet(path(line), levels[6], top - levels[6], { col: pewter, cope: 'D0D2CF' });
  }
  k.flat(wall, levels[6], 2, 'C9CBC9', [inside]);
  k.flat(inside, levels[1], 3, 'A6977E');
  above(k, at);
  return k.done();
}

// e7 runs along −u. The court is both a low roof in the far town
// and the boundary of every occupied storey above the lobby.
const [u, v] = local(...centre), height = levels[1] - front;
export const portico = {
  at: centre, name: 'Avenue of the Palms',
  record: {
    up: caps.map(([x, z, w, d]) => [u - x - w / 2, v - z - d / 2, w, d, 2.4, levels[6] - front]),
    us: [u - court[2][0], u - court[0][0]], vs: [v - court[2][1], v - court[0][1]],
    cell: [0, 0, 0, 0, 1, 0, 0, 0, 0],
    roof: [{ h: levels[6] - front }, { h: height }],
  },
  set: { wall: chalk, side: chalk, trim: slate, sash: ink, gh: height, fh: levels[2] - levels[1], keepLevels: true, podium: { entry: main.e, height } },
  build: draw,
};
