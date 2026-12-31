// Low planting: hydrangeas, clipped box, bed fillers, climbers, pots and lawn. How each plant is made is in ./garden/; this file is the public face and the review stage.
//   gardenModels(engine)            single plants: .names, .place(name, x, y, z, options), .model(name) for your own LodSet
//   hedge(engine, points, options)  clipped box along any line of [x, y, z] points
//   fillBed(engine, options)        a planted bed over a polygon on uneven ground
//   climber(engine, where, options) bougainvillea, ivy, creeping fig or jasmine on a wall panel or hanging from an edge
//   bank(engine, options)           ivy over every piece of ground that is too steep to mow, down over its kerb and up the foot of the houses
//   lawn(engine, options), potted(engine, x, y, z, options)
// Everything placed in one go is built together as soon as the calling code is done (or at once with flushGarden), so call engine.compile() after placing and the shaders are ready before the first frame.
// The leaf pictures are taken a little later, when their shaders have compiled in the background, at the latest when the first frame is drawn. Place many things in one go: every go makes its own draw calls.
import * as THREE from 'three';
import { NAMES, sizeOf, store } from './garden/store.js';
import { BRACTS, MIXES, bank, climber, fillBed, hedge, lawn, overgrow, potted } from './garden/bed.js';
import { GLAZES, POTS } from './garden/pots.js';
import { FLOWERS } from './garden/hydrangea.js';

export { BRACTS, FLOWERS, GLAZES, MIXES, bank, climber, fillBed, hedge, lawn, overgrow, potted };
export const flushGarden = engine => store(engine).flush();
export function gardenModels(engine) {
  const S = store(engine); return {
    names: NAMES, pots: Object.keys(POTS), flowers: FLOWERS, size: sizeOf, model: name => S.model(name), flush: () => S.flush(),
    // Stands one plant at (x, y, z). tint: linear flower colour for hydrangea, rose and bougainvillea, a multiplier near 1 for the rest.
    place(name, x, y, z, { yaw = 0, scale = 1, tint = null, color = null, variant = 0 } = {}) { const s = Array.isArray(scale) ? scale : [scale, scale]; S.put(name, new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw), new THREE.Vector3(s[0], s[1], s[0])), tint ?? (color ? FLOWERS[color] ?? BRACTS[color] : name === 'hydrangea' || name === 'rose' ? FLOWERS.pink : name === 'bougainvillea' ? BRACTS.magenta : [1, 1, 1]), variant); },
  };
}
export async function stage(sf, engine) { const m = await import('./garden/stage.js'); return m.stage(sf, engine); }
