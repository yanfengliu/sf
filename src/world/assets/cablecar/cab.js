// The open part of a Powell car for a lens inside it. A helper builds it (../cars/close.worker.js), ../cars/staged.js puts it on its way.
//   cab(number) -> { body: the rest of the car, inside: all that is made anew for close by, shaft, latch, pawl: the grip lever in its own frame (stand.js), tris }
import { near } from './build.js';
import { Fine } from '../cars/fine.js';
import { ambient } from '../cars/ambient.js';
import { stand, lever, finishes } from './stand.js';
import { PIVOT, HELD } from './lever.js';

const LEAST = 0.09, BOX = [-1.42, 0.24, -4.50, 1.42, 2.96, -0.50], CELL = 0.055;
export function cab(number) {
  const car = near(number, { bare: true }), C = finishes(), f = new Fine(), rod = lever(C); stand(f, C);
  // How much of the sky and of the street reaches a spot: with all of it in place, the lever as it is held back
  const g = car.solid, L = ambient(BOX, CELL, [{ P: g.attributes.position.array, I: g.index.array }, { P: f.P, I: f.I.subarray(0, f.i) }]), c = Math.cos(HELD), s = Math.sin(HELD), day = (m, i) => { const [x, y, z, nx, ny, nz] = [0, 1, 2].map(k => m.P[i * 3 + k]).concat([0, 1, 2].map(k => m.N[i * 3 + k])); return LEAST + (1 - LEAST) * L.at(x + PIVOT[0], c * y - s * z + PIVOT[1], s * y + c * z + PIVOT[2], nx, c * ny - s * nz, s * ny + c * nz); };
  const light = L.list(f, { least: LEAST }); f.bright(light); const out = { body: g, inside: f.out(light), tris: { inside: f.tris, body: car.tris } }; for (const [k, m] of Object.entries(rod)) { out[k] = m.out(Float32Array.from({ length: m.n }, (_, i) => day(m, i))); out.tris[k] = m.tris; } return out;
}
