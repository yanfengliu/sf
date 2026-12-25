// For whoever puts parked cars (or anything else that stands along a kerb) on the ground: where a road of this system lies, the ground is not the place to stand on.
//   const D = new Decks();
//   D.car(x, z, dx, dz, ground) -> { y, along, across }  it stands on a road of ours that runs its way: a bridge, a cut, a tunnel's mouth. y: height of the pavement; along, across: how it rises in the direction (dx, dz) and to the right of it, metres a metre
//                               -> false                 nobody parks there: a freeway or a ramp at the height of the ground, a cut whose lanes run another way, the bed of the streetcars before a tunnel
//                               -> null                  nothing of ours is in the way: the ground, also the one below a viaduct or above a tunnel
//   D.under(x, z, more) -> every road of ours at a place, or up to `more` metres beside it, the highest first: y the height of its pavement, low the underside of the deck with its girders (what hangs below it needs 25 cm of air)
import { kept } from './crew.mjs'; import { lineOf, surface } from './recipe.mjs';
const EVERY = 4, CELL = 16, NEAR = 2.6, WAY = 0.86, SLAB = 0.6; // up to so many metres apart ground and road are the same place; cosine of the angle that still counts as along the road

export class Decks {
  constructor(R = kept('recipe')) { this.R = R; this.deep = kept('bents')?.deep ?? []; this.L = R.map(r => r && lineOf(r)); this.at = new Map(); for (const r of R) if (r) for (let i = 0; i < r.n; i++) { if (r.draw && !r.draw[i]) continue; const k = Math.floor(r.x[i] / CELL) * 4096 + Math.floor(r.z[i] / CELL), l = this.at.get(k); l ? l.push(r.id, i) : this.at.set(k, [r.id, i]); } }
  // The roads whose pavement (more: and so many metres beside it) lies at a place, between their mouths.
  under(x, z, more = 0.4) {
    const u = Math.floor(x / CELL), v = Math.floor(z / CELL), best = new Map(), out = []; for (let i = u - 2; i <= u + 2; i++) for (let k = v - 2; k <= v + 2; k++) { const l = this.at.get(i * 4096 + k); if (l) for (let q = 0; q < l.length; q += 2) { const o = this.R[l[q]], j = l[q + 1], d = Math.hypot(o.x[j] - x, o.z[j] - z), w = best.get(o.id); if (!w || d < w[0]) best.set(o.id, [d, j]); } }
    for (const [id, [, j]] of best) { const r = this.R[id], end = (r.n - 1) * EVERY, [s, l] = this.L[id].of(x, z, j * EVERY), i = Math.max(0, Math.min(r.n - 1, Math.round(s / EVERY))); if (s < Math.max(0, r.mouth?.[0]?.[0] ?? 0) || s > Math.min(end, r.mouth?.[1]?.[0] ?? end) || l < r.e[0][i] - more || l > r.e[1][i] + more) continue; const p = this.L[id].at(s), y = surface(r, s, Math.max(r.e[0][i], Math.min(r.e[1][i], l))); out.push({ r, s, l, i, ux: p.ux, uz: p.uz, y, low: y - Math.max(SLAB, this.deep[id]?.[i] ?? 0) }); }
    return out.sort((a, b) => b.y - a.y);
  }
  car(x, z, dx, dz, ground) {
    const all = this.under(x, z); if (all.some(w => w.r.rail)) return false;
    const way = w => Math.abs(w.ux * dx + w.uz * dz) > WAY, own = all.find(w => w.r.city && !(w.r.stand[w.i] & 2) && way(w)); // the street itself, on its bridge or in its cut
    if (own) { const { r, s, l } = own, end = (r.n - 1) * EVERY, a = Math.max(0, s - 1), b = Math.min(end, s + 1), i = own.i, m = Math.max(r.e[0][i] + 0.6, Math.min(r.e[1][i] - 0.6, l)), rise = (surface(r, b, m) - surface(r, a, m)) / (b - a), fall = (surface(r, s, m + 0.5) - surface(r, s, m - 0.5)), c = own.ux * dx + own.uz * dz, d = own.ux * dz - own.uz * dx; return { y: own.y, along: rise * c + fall * d, across: fall * c - rise * d }; }
    for (const w of all) if (Math.abs(w.y - ground) < NEAR || w.y < ground && !(w.r.stand[w.i] & 2)) return false;
    return null;
  }
}
