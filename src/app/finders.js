// What a click can land on besides buildings and small things: trees, planting beds, landmarks, ships and boats.
// Each finder gets the point that was hit and returns the same record as buildingFinder in select.js, or null.
import { corners } from '../world/objects.js';

const inside = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const flat = n => Array(n).fill(0), ring = p => ({ p, grow: flat(p.length) }), feet = m => { const f = m * 3.2808; return `${Math.round(f / 5) * 5} ft`; };

// ---- trees
const SPECIES = {
  pollard: 'London plane, pollarded', plane: 'London plane', ficus: 'Indian laurel fig', olive: 'Olive tree', pittosporum: 'Victorian box', privet: 'Glossy privet', lophostemon: 'Brisbane box', metrosideros: 'New Zealand Christmas tree',
  arbutus: 'Strawberry tree', plum: 'Purple-leaf plum', magnolia: 'Southern magnolia', bay: 'Sweet bay', shrub: 'Shrub', afrocarpus: 'Fern pine', juniper: 'Juniper', yew: 'Yew', cypress: 'Monterey cypress', pine: 'Monterey pine', redwood: 'Coast redwood',
  eucalyptus: 'Blue gum eucalyptus', cordyline: 'Cabbage tree', fanpalm: 'Mexican fan palm', poplar: 'Lombardy poplar', stonepine: 'Italian stone pine', willow: 'Weeping willow', mayten: 'Mayten', phoenix: 'Canary Island date palm',
};
// The volume of tree i: a crown shaped like an egg, and a trunk below it.
export function crown(F, i) {
  const { C, D, columns: { step, foot, sx, sy } } = F, d = i * step, m = F.lib.models[F.M[i]];
  const H = m.H * D[d + sy], R = m.R * D[d + sx], low = m.id === 'shrub' || m.id === 'juniper' || m.id === 'yew';
  return { x: C[i * 4], y: D[d + foot], z: C[i * 4 + 2], id: m.id, H, R: R * 1.08 + 0.15, cy: low ? H * 0.5 : H * 0.62, ry: low ? H * 0.56 : H * 0.45, trunk: Math.min(R * 0.5, 0.3 + H * 0.035) };
}
// Which crowns the straight way from a to b ([x, y, z]) goes through: for each the part of the way inside it, as shares [from, to].
export function through(F, a, b) {
  const out = [], C = 48; if (!F?.n) return out; const v = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(v[0], v[2]) || 1, lo = q => Math.min(a[q], b[q]) - 9, hi = q => Math.max(a[q], b[q]) + 9;
  for (let i = Math.max(0, Math.floor(lo(0) / C) - F.cx0); i <= Math.floor(hi(0) / C) - F.cx0; i++) for (let k = Math.max(0, Math.floor(lo(2) / C) - F.cz0); k <= Math.floor(hi(2) / C) - F.cz0; k++) { const key = F.key(i, k); for (let t = F.start[key], e = F.start[key + 1]; t < e; t++) {
    const dx = F.C[t * 4] - a[0], dz = F.C[t * 4 + 2] - a[2], along = (dx * v[0] + dz * v[2]) / L; if (along < -9 || along > L + 9 || Math.abs(dx * v[2] - dz * v[0]) / L > 9) continue; const c = crown(F, t), m = c.R / c.ry, q = [a[0] - c.x, (a[1] - c.y - c.cy) * m, a[2] - c.z], w = [v[0], v[1] * m, v[2]], A = w[0] ** 2 + w[1] ** 2 + w[2] ** 2 || 1e-9, B = q[0] * w[0] + q[1] * w[1] + q[2] * w[2], D = B * B - A * (q[0] ** 2 + q[1] ** 2 + q[2] ** 2 - c.R * c.R * 0.88); if (D <= 0) continue; const u0 = (-B - Math.sqrt(D)) / A, u1 = (-B + Math.sqrt(D)) / A; if (u1 > 0 && u0 < 1) out.push([u0, u1]); } } return out;
}
export const treeFinder = F => p => {
  const cell = 48, a = Math.floor(p.x / cell) - F.cx0, b = Math.floor(p.z / cell) - F.cz0; let best = null, bs = 1.35; const wide = F.bw * 8, high = F.bh * 8; void wide; void high;
  for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { if (a + i < 0 || b + k < 0) continue; const key = F.key(a + i, b + k); for (let t = F.start[key], e = F.start[key + 1]; t < e; t++) { const dx = p.x - F.C[t * 4], dz = p.z - F.C[t * 4 + 2]; if (dx * dx + dz * dz > 400) continue; const c = crown(F, t), r = Math.hypot(dx, dz), y = p.y - c.y; if (y < 0.12 || y > c.H * 1.1) continue; const s = r < c.trunk && y < c.cy ? 0.2 * r / c.trunk : Math.hypot(r / c.R, (y - c.cy) / c.ry); if (s < bs) { bs = s; best = c; } } }
  if (!best) return null; const c = best; return { title: SPECIES[c.id] || 'Street tree', text: `About ${feet(c.H)} tall`, top: [c.x, c.y + c.H + 0.4, c.z], y0: c.y + 0.1, y1: c.y + c.H * 1.08, near: 0.7, round: [c.x, c.z, c.R], tree: [c.y + c.cy, c.ry, c.trunk] };
};

// ---- planting beds of the crooked block
export function bedFinder(sf) {
  // Each bed gets the plane that fits the ground in it best, so the outline follows the slope.
  const beds = sf.info.beds.map(b => { let n = 0, x = 0, z = 0, y = 0; const q = b.ring.map(([a, c]) => [a, c, sf.groundAt(a, c)]); for (const [a, c, h] of q) { x += a; z += c; y += h; n++; } x /= n; z /= n; y /= n; let xx = 0, xz = 0, zz = 0, xy = 0, zy = 0; for (const [a, c, h] of q) { const p = a - x, r = c - z, t = h - y; xx += p * p; xz += p * r; zz += r * r; xy += p * t; zy += r * t; } const D = xx * zz - xz * xz || 1, gx = (xy * zz - zy * xz) / D, gz = (zy * xx - xy * xz) / D; return { b, x, y, z, gx, gz }; });
  const over = (R, x, z) => { for (let i = 0, k = R.length - 1; i < R.length; k = i++) { const [a, c] = R[k], u = R[i][0] - a, w = R[i][1] - c, t = Math.min(1, Math.max(0, ((x - a) * u + (z - c) * w) / (u * u + w * w || 1))); if (Math.hypot(x - a - u * t, z - c - w * t) < 0.35) return true; } return false; }; // plants hang over the edge
  return p => { for (const q of beds) { const g = q.y + q.gx * (p.x - q.x) + q.gz * (p.z - q.z); if (p.y > g - 0.8 && p.y < g + 1.9 && (inside(q.b.ring, p.x, p.z) || p.y > sf.groundAt(p.x, p.z) + 0.12 && over(q.b.ring, p.x, p.z))) return { title: 'Hydrangeas', text: 'Planting bed on the crooked block', top: [q.x, q.y + 2, q.z], y0: q.y - 0.8, y1: q.y + 1.9, near: 0.8, ring: ring(q.b.ring), slope: [q.gx, q.gz, q.x, q.z], tilt: true }; } return null; };
}

// ---- landmarks. The key is how the names of its meshes begin.
const MARKS = {
  coit: ['Coit Tower', '210 ft tall\nOpened 1933'], transamerica: ['Transamerica Pyramid', '853 ft tall\nOpened 1972'], salesforce: ['Salesforce Tower', '1,070 ft tall\nOpened 2018'], '555 california': ['555 California Street', '779 ft tall\nOpened 1969'],
  millennium: ['Millennium Tower', '645 ft tall\nOpened 2009'], rincon: ['One Rincon Hill', 'Residential towers'], embarcadero: ['Embarcadero Center', 'Office towers, 1971 to 1982'], russ: ['Russ Building', '435 ft tall\nOpened 1927'], ghirardelli: ['Ghirardelli Square', 'Former chocolate factory'],
  'saints peter and paul': ['Saints Peter and Paul Church', 'North Beach'], 'grace cathedral': ['Grace Cathedral', 'Nob Hill'], alcatraz: ['Alcatraz', 'Federal prison from 1934 to 1963'], 'golden gate': ['Golden Gate Bridge', 'Opened 1937\nMain span 4,200 ft'], 'bay west': ['Bay Bridge, west span', 'Opened 1936'], 'bay east': ['Bay Bridge, east span', 'Opened 2013'],
};
const strip = (x0, z0, x1, z1, w) => { const l = Math.hypot(x1 - x0, z1 - z0), a = -(z1 - z0) / l * w, b = (x1 - x0) / l * w; return [[x0 + a, z0 + b], [x1 + a, z1 + b], [x1 - a, z1 - b], [x0 - a, z0 - b]]; };
const LINE = { 'golden gate': strip(-5099.9, -904.4, -5313.1, -3075, 24), 'bay west': strip(2564.7, 1664, 4778.9, -976.8, 24) }; // bridges run slantwise, so a box would take in half the bay
export function landmarkFinder(engine) {
  let L = null; const collect = () => { L = []; for (const [k, [title, text]] of Object.entries(MARKS)) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const o of engine.opaque.children) { if (!o.name?.startsWith(k) || !o.geometry || o.geometry.isInstancedBufferGeometry) continue; if (!o.geometry.boundingBox) { if (!o.geometry.attributes.position?.array) continue; o.geometry.computeBoundingBox(); } const { min, max } = o.geometry.boundingBox; [min.x, min.y, min.z].forEach((v, i) => { b[i] = Math.min(b[i], v); }); [max.x, max.y, max.z].forEach((v, i) => { b[i + 3] = Math.max(b[i + 3], v); }); } if (b[0] < b[3]) L.push({ title, text, b, line: LINE[k] }); } };
  return p => {
    if (!L) collect();
    for (const { title, text, b, line } of L) { const m = 1.5; if (p.x < b[0] - m || p.x > b[3] + m || p.z < b[2] - m || p.z > b[5] + m || p.y < b[1] - 1 || p.y > b[4] + 25) continue; const R = line ?? [[b[0] - m, b[2] - m], [b[3] + m, b[2] - m], [b[3] + m, b[5] + m], [b[0] - m, b[5] + m]]; if (line && !inside(line, p.x, p.z)) continue; return { title, text, top: line ? [p.x, Math.max(p.y, 90) + 8, p.z] : [(b[0] + b[3]) / 2, b[4] + 4, (b[2] + b[5]) / 2], y0: Math.max(1.2, b[1] - 1), y1: b[4] + 25, near: 0.9, ring: ring(R) }; }
    return null;
  };
}

// The famous buildings that come and go (world/assets/landmarks/stream.js): what a click finds, and walls instead of those of the houses they stand for.
export function famous(sf, works) {
  // The pagoda can already be on screen while the far districts load.
  // Use independent outlines straight away. For a landmark that borrows
  // a house's footprint, don't cache a miss or select its entire radius
  // while the corresponding town records are still in transit.
  let complete = false;
  const plans = new Map(), plan = w => {
    if (plans.has(w)) return plans.get(w);
    let best = null, most = 0;
    for (const [x, z] of w.over ?? []) for (const o of sf.town.outlines(x - 1, z - 1, 2)) {
      if (!inside(o.p, x, z)) continue;
      let a = 0;
      o.p.forEach((q, i) => { const s = o.p[(i + 1) % o.p.length]; a += q[0] * s[1] - s[0] * q[1]; });
      if (Math.abs(a) > most) { most = Math.abs(a); best = o.p; }
    }
    if (complete) plans.set(w, best);
    else if (!best && w.over?.length) return [];
    return best;
  };
  sf.pick(works.find(plan, ring));
  // A walkable setback can replace the walls at street level while the
  // building behind it keeps its own outline, door and click target.
  const owners = new Map(), townAt = at => {
    if (!owners.has(at)) {
      const [x, z] = at, outlines = sf.town?.outlines(x - 1, z - 1, 2) ?? [];
      owners.set(at, outlines.find(o => !o.gone && inside(o.p, x, z))?.town);
    }
    return owners.get(at);
  };
  const install = list => {
    if (list.length) sf.solids.change(list.flatMap(w => w.openGround ?? w.over ?? []), works.walls(plan, townAt, list));
  };
  const now = [], later = [];
  for (const w of works.list) {
    if (!w.wallHouses && (w.ring || w.walls)) now.push(w);
    else later.push(w);
  }
  install(now);
  sf.town.whole.catch(() => {}).then(() => {
    complete = true;
    install(later);
  });
}

// ---- along the water: historic ships as moored (stern x, z, bow x, z, beam, height), piers, and boats under way
const SHIPS = [['Balclutha', 'Square-rigged ship, 1886', -293.5, -944, -237, -890.5, 11.7, 46], ['Eureka', 'Paddle ferry, 1890', -219, -930.5, -165, -857, 24, 22], ['C.A. Thayer', 'Lumber schooner, 1895', -205, -857, -169, -823, 11.5, 36], ['Hercules', 'Steam tug, 1907', -254, -955, -229, -922, 8, 24], ['Eppleton Hall', 'Paddle tug, 1914', -240, -857, -217, -876, 11, 18], ['SS Jeremiah O’Brien', 'Liberty ship, 1943', 182, -1021, 77, -1103, 18, 34], ['USS Pampanito', 'Submarine, 1943', 306, -910, 238, -966, 9, 18]].map(([title, text, a, b, c, d, w, h]) => ({ title, text, r: strip(a, b, c, d, w / 2 + 0.8), h, c: [(a + c) / 2, (b + d) / 2] }));
const BOAT = { sloopA: ['Sailboat', 17], sloopB: ['Sailboat', 21], sloopC: ['Sailboat', 15], ferry: ['Ferry', 14], excursion: ['Sightseeing boat', 13], runabout: ['Motorboat', 4.5], tug: ['Tugboat', 17], container: ['Container ship', 62] };
export const shipFinder = p => { for (const s of SHIPS) if (p.y > 1.1 && p.y < s.h && inside(s.r, p.x, p.z)) return { title: s.title, text: s.text, top: [s.c[0], s.h + 1, s.c[1]], y0: 1.1, y1: s.h, near: 0.6, ring: ring(s.r) }; return null; };
export const boatFinder = D => p => {
  for (const b of D.boats) { const { length: l, beam: w } = b.wake, dx = p.x - b.x, dz = p.z - b.z, along = dx * b.ux + dz * b.uz, side = dx * -b.uz + dz * b.ux, [title, h] = BOAT[b.type]; if (Math.abs(along) > l / 2 + 1 || Math.abs(side) > w / 2 + (h > 14 ? 3 : 1) || p.y > h + 1 || p.y < 1) continue;
    const it = { title, near: 0.4, text: b.speed > 0.6 ? `${Math.round(b.speed * 1.944)} knots` : 'Alongside', follow: o => { o.ring = ring(corners(b.x, b.z, Math.atan2(-b.ux, -b.uz), w + (b.type.startsWith('sloop') ? 5 : 1), l + 1)); o.y0 = 1.05; o.y1 = h + 1; o.top = [b.x, h + 1.5, b.z]; } }; it.follow(it); return it; }
  return null;
};

// ---- front doors one can go in by, as soon as the rooms behind them are there (world/interiors)
export function doorFinder(sf) {
  // The same doors seen from inside, as the way out, whether they stand open or not: whatever is seen through the doorway is outside.
  const back = (p, ray, far, h) => {
    const W = h.ways; if (!W) return null; const [x0, z0] = W.toPlan(p.x - ray.x * far, p.z - ray.z * far), [x1, z1] = W.toPlan(p.x + ray.x * 0.4, p.z + ray.z * 0.4), y0 = p.y - ray.y * far - h.y, y1 = p.y + ray.y * 0.4 - h.y; for (const g of W.gates) { const [a, b] = g.at, [n, m] = g.n, w = g.w / 2, d0 = (x0 - a) * n + (z0 - b) * m, d1 = (x1 - a) * n + (z1 - b) * m; if (d0 <= 0 || d1 > 0) continue; const t = d0 / (d0 - d1), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t, y = y0 + (y1 - y0) * t; if (Math.abs((z - b) * n - (x - a) * m) > w + 0.08 || y < g.y - 0.05 || y > g.y + 2.3) continue;
      const P = [[-w, 0.1], [w, 0.1], [w, -0.1], [-w, -0.1]].map(([s, d]) => W.toWorld(a - m * s + n * d, b + n * s + m * d)), [X, Z] = W.toWorld(a, b); return { title: g.shop ? 'Entrance' : 'Front door', text: '', top: [X, h.y + g.y + 2.2, Z], y0: h.y + g.y - 0.05, y1: h.y + g.y + 2.15, near: 0.06, through: true, ring: { p: P, grow: [0.04, 0.04, 0.04, 0.04] }, enter: sf.select.leave }; } return null;
  };
  return (p, ray, far) => {
    if (sf.exit?.h) { const it = back(p, ray, far, sf.exit.h); if (it) return it; }
    const D = sf.homes?.doors, w = sf.inside?.walker; if (!D || !w) return null; const o = { x: p.x - ray.x * far, y: p.y - ray.y * far, z: p.z - ray.z * far }, d = D.hit(o, ray, far + 0.4); if (!d || d.t < far - 1 || !w.can(d)) return null;
    const r = sf.homes.recs[d.home], it = r ? sf.select.house({ id: r.id }) : d.town !== undefined ? sf.select.house({ town: d.town }) : null, n = d.n, t = 0.12, P = [[d.a[0] + n[0] * t, d.a[1] + n[1] * t], [d.b[0] + n[0] * t, d.b[1] + n[1] * t], [d.b[0] - n[0] * t, d.b[1] - n[1] * t], [d.a[0] - n[0] * t, d.a[1] - n[1] * t]];
    return { title: d.kind === 'shop' ? 'Entrance' : 'Front door', text: it?.title ?? '', top: [d.x, d.y1 + 0.25, d.z], y0: d.y0 - 0.05, y1: d.y1 + 0.05, near: 0.2, ring: { p: P, grow: [0.04, 0.04, 0.04, 0.04] }, enter: () => w.goIn(d) };
  };
}
