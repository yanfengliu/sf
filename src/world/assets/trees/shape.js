// Which individual of its kind a tree is, how far it is stretched and which way it faces. All of it follows from the tree's number and size, so that the page (draw.js) and the scripts that keep trees clear of
// walls, wires and cars (tools/bake/trees/) see the same tree. No three.js in here.
import { clamp } from './util.js';

// A few even numbers from one seed.
export const dice = (s, k) => { let t = Math.imul((s ^ Math.imul(k + 1, 0x9E3779B9)) | 0, 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); t = Math.imul(t ^ t >>> 13, 0x1B56C4E9); return ((t ^ t >>> 16) >>> 0) / 4294967296; };
// The seed of tree number i of trees.bin, and of a tree that was planted by hand: its place, so that it keeps its looks whatever happens to the others.
export const seedOf = i => Math.imul(i, 0x9E3779B1) >>> 16, seedAt = (x, z) => { let t = Math.imul(Math.round(x * 16) ^ Math.imul(Math.round(z * 16), 0x9E3779B9), 0x2C1B3C6D); t = Math.imul(t ^ t >>> 15, 0x297A2D39); return (t ^ t >>> 13) >>> 16; };
// The individuals of a kind as pick() wants them. list: models with k, H, R and lee, vary (or S, their entry in species.js).
export const cast = list => list.map(m => ({ m, h: Math.log(m.H), r: Math.log(m.R / m.H), o: m.k * 0.618, lee: (m.S ?? m).lee ?? 0, v: (m.S ?? m).vary ?? [0.35, 0.10] }));
// The one whose size and proportions fit best; ties go to the seed.
export function pick(c, H, R, sd) {
  const lh = Math.log(H), lr = Math.log(R) - lh, t = sd * 0.12084;
  let b = null, bc = 1e9;
  for (const q of c) {
    const j = t + q.o, w = Math.abs(lh - q.h) + 0.6 * Math.abs(lr - q.r) + (j - Math.trunc(j)) * 0.35;
    if (w < bc) { bc = w; b = q; }
  }
  return b;
}
// How far it is stretched across; its height is always the one asked for.
export const across = (m, H, R) => { const sy = H / m.H; return clamp(R / m.R, sy * 0.72, sy * 1.35); };
// Which way it faces. Trees that grew in the wind (lee) face the same way, give or take.
export const facing = (q, sd) => q.lee ? (dice(sd + 1, 0) * 2 - 1) * q.lee : dice(sd + 1, 0) * 6.2831853;
// Trees that keep their leaves down to the ground even at a street; the others are bare up to this height there (pruned over the sidewalk).
const UNCUT = /pollard|shrub|cordyline|palm|phoenix/; export const cleared = (id, H) => UNCUT.test(id) ? 0 : Math.min(2.3, H * 0.45) + (/willow|mayten/.test(id) ? 0.45 : 0); /* hanging twigs reach half a metre below the place where they begin */
