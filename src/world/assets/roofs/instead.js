// The houses build a plain box for everything that the laser scan has seen on their roofs. What is lower than a shed and stands on a level roof stands here as a real thing (plan.js), and the box goes in the same measure as that comes: house.js marks such boxes, and the shader of the houses reads in a small map how far the things in each square of 160 m have dissolved into view (left() in ../../buildings/material.js). As long as this part is not ready to draw (open()), or where a block has found no room in it, the boxes stay.
import * as THREE from 'three';
import { dataTexture } from '../../../engine/batch.js';
import * as M from '../../buildings/material.js';

const STOOD = M.STOOD ?? { x: -10240, z: -6800, cell: 160 }, stood = M.stood ?? { value: null }, W = 128, H = 192; // squares: the city and its neighbours in the south
export const cellAt = (x, z) => { const i = Math.floor((x - STOOD.x) / STOOD.cell), j = Math.floor((z - STOOD.z) / STOOD.cell); return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
export class Squares {
  // Squares without houses count as full: a box that reaches over the line into one must not be cut in two.
  constructor() { this.share = new Uint8Array(W * H).fill(255); this.lots = new Map(); this.home = new Map(); this.moving = new Set(); this.tex = dataTexture(this.share, W, H, THREE.RedFormat, THREE.UnsignedByteType, 'R8'); }
  open() { stood.value = this.tex; }
  // A block of houses in the square of this place; two may share one, houses of the first area and others.
  add(key, x, z) { const c = cellAt(x, z), l = this.lots.get(c); if (l) l.push(key); else this.lots.set(c, [key]); this.home.set(key, c); if (c >= 0 && this.share[c]) { this.share[c] = 0; this.tex.needsUpdate = true; } }
  // The things of a block come or go: from now on its square is told anew until it rests.
  turn(key) { const c = this.home.get(key); if (c >= 0) this.moving.add(c); }
  // of(key): how far the things of a block have come, 0 to 1. Where two blocks share a square, the later one counts.
  tell(of) { if (!this.moving.size) return; for (const c of this.moving) { let v = 1; for (const k of this.lots.get(c)) v = Math.min(v, of(k)); this.share[c] = Math.round(v * 255); if (v === 0 || v === 1) this.moving.delete(c); } this.tex.needsUpdate = true; }
}
