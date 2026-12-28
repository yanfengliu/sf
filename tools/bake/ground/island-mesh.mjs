// The same triangles for the clearance tests and the vegetation bake.
// A vertical ray can encounter several decks at the same XY position.
import { eastAxes, bayEast } from '../../../src/world/assets/landmarks/bridges.js';
import { Geo } from '../../../src/world/assets/landmarks/mesh.js';
import { STY } from '../../../src/world/assets/landmarks/styles.js';
import { approach } from '../../../regions/islands/approach.js';

class Trial extends Geo {
  pavement = new Set();
  piers = [];

  use(colour, surface) {
    this.road = surface?.sty === STY.lanes5 || surface?.sty === STY.asphalt;
    return super.use(colour, surface);
  }
  // Road strips, ramp wedges and tower sections use different face
  // helpers. All finish by recording the indices of one triangle.
  t(a, b, c) {
    if (this.road) this.pavement.add(this.m);
    return super.t(a, b, c);
  }
  cyl(x, z, radius, bottom, top, ...args) {
    if (bottom === 0) this.piers.push([...this.place(x, top, z), radius]);
    return super.cyl(x, z, radius, bottom, top, ...args);
  }
}

const key = (x, z) => x * 10000 + z;
export function bridge() {
  const { sw, se } = eastAxes(), model = new Trial(1 << 15);
  return inspect(model, approach(model, sw, se));
}

// Keep the surface of the long crossing, including the last pieces of
// each ramp. No wires, lights or textures are needed for a height test.
export function eastDeck() {
  let deck;
  bayEast({
    geo: (_, size) => new Trial(size),
    put(name, model) { if (name === 'bay east deck') deck = model; },
    tile: () => 0,
    thin: () => ({ use() {}, seg() {} }),
    wires() {}, lamp() {}, flood() {}, beacon() {},
  });
  return inspect(deck, null);
}

function inspect(model, paths) {
  const faces = new Map();
  const { P, I, piers, pavement } = model, cells = new Map();
  for (let i = 0; i < model.m; i += 3) {
    const a = 3 * I[i], b = 3 * I[i + 1], c = 3 * I[i + 2];
    const x = P[a], y = P[a + 1], z = P[a + 2];
    const bx = P[b] - x, bz = P[b + 2] - z, cx = P[c] - x, cz = P[c + 2] - z;
    const area = bx * cz - bz * cx;
    const face = [a, b, c].map(j => [P[j], P[j + 1], P[j + 2]]);
    const triangle = Math.abs(area) < 1e-5 ? null : {
      x, y, z, bx, bz, cx, cz, by: P[b + 1] - y, cy: P[c + 1] - y, inv: 1 / area, deck: pavement.has(i),
    };
    for (let u = Math.min(x, P[b], P[c]) >> 3; u <= Math.max(x, P[b], P[c]) >> 3; u++) {
      for (let v = Math.min(z, P[b + 2], P[c + 2]) >> 3; v <= Math.max(z, P[b + 2], P[c + 2]) >> 3; v++) {
        const k = key(u, v);
        if (!faces.has(k)) faces.set(k, []);
        faces.get(k).push(face);
        if (!triangle) continue;
        if (!cells.has(k)) cells.set(k, []);
        cells.get(k).push(triangle);
      }
    }
  }
  function cast(x, z) {
    const hits = [];
    for (const t of cells.get(key(x >> 3, z >> 3)) ?? []) {
      const u = x - t.x, v = z - t.z;
      const a = (u * t.cz - v * t.cx) * t.inv, b = (v * t.bx - u * t.bz) * t.inv;
      if (a >= -1e-5 && b >= -1e-5 && a + b <= 1.00001) {
        hits.push({ y: t.y + a * t.by + b * t.cy, deck: t.deck });
      }
    }
    return hits;
  }
  // Clip the triangle in height before measuring its distance in plan.
  // This also catches the vertical faces of the parapets and the portal.
  function touches(x, z, r, base, top) {
    for (let u = (x - r) >> 3; u <= (x + r) >> 3; u++) {
      for (let v = (z - r) >> 3; v <= (z + r) >> 3; v++) {
        for (const p of faces.get(key(u, v)) ?? []) {
          if (p.every(q => q[1] > top) || p.every(q => q[1] < base)) continue;
          const poly = clip(clip(p, top, 1), base, -1);
          let odd = false;
          for (let i = 0; i < poly.length; i++) {
            const [a, , b] = poly[i], [c, , d] = poly[(i + 1) % poly.length];
            const dx = c - a, dz = d - b;
            if ((b > z) !== (d > z) && x < a + dx * (z - b) / dz) odd = !odd;
            const t = Math.max(0, Math.min(1, ((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz || 1)));
            if ((x - a - dx * t) ** 2 + (z - b - dz * t) ** 2 < r * r) return true;
          }
          if (odd) return true;
        }
      }
    }
    return false;
  }
  return { cast, paths, piers, touches };
}
function clip(p, y, sign) {
  const inside = q => sign * (q[1] - y) <= 0;
  if (p.every(inside)) return p;
  const out = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[i], b = p[(i + 1) % p.length];
    if (inside(a)) out.push(a);
    if (inside(a) === inside(b)) continue;
    const t = (y - a[1]) / (b[1] - a[1]);
    out.push([a[0] + t * (b[0] - a[0]), y, a[2] + t * (b[2] - a[2])]);
  }
  return out;
}
