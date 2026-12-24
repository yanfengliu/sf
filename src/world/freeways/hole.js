// The ground makes room where a freeway lies on it: it would lie at the same height and shine through the pavement.
//   terrain and streets   put FREE_HOLE into their shader and `...freeHoles` into their uniforms, and leave out every spot where freeHole(x and z in the world) is true; what is drawn for the picture has its place in vWorld, whose height decides above tunnels
//   index.js              fills the two pictures (mask.js) when the freeways are there; until then nothing is left out
import * as THREE from 'three';
import { CELL, COLS, NX, NZ, ROOFS, SIDE, X0, Z0 } from './mask.js';

export const FREE_HOLE = /* glsl */`uniform highp usampler2D tFreeCell; uniform sampler2D tFreeHole; uniform highp sampler2D tFreeRoof;
vec2 freeAt(uint t, uint cols, vec2 f, vec2 size) { return (vec2(t % cols, t / cols) * ${SIDE}.0 + f * ${CELL}.0 + 1.0) / size; }
bool freeHole(vec2 p) { vec2 q = (p - vec2(${X0}.0, ${Z0}.0)) / ${CELL}.0; ivec2 c = ivec2(floor(q)), n = textureSize(tFreeCell, 0); if (c.x < 0 || c.y < 0 || c.x >= n.x || c.y >= n.y) return false; uvec2 t = texelFetch(tFreeCell, c, 0).rg; if (t.x > 1u && textureLod(tFreeHole, freeAt(t.x - 2u, ${COLS}u, fract(q), vec2(textureSize(tFreeHole, 0))), 0.0).r > 0.5) return true;
#ifndef SHADOW
  if (t.y > 0u) { vec2 r = textureLod(tFreeRoof, freeAt(t.y - 1u, ${ROOFS}u, fract(q), vec2(textureSize(tFreeRoof, 0))), 0.0).rg; if (r.x > 0.0 && vWorld.y < r.y) return true; } // in a tunnel
#endif
  return false; }
`;
const pic = (data, w, h, format, type, filter) => Object.assign(new THREE.DataTexture(data, w, h, format, type), { minFilter: filter, magFilter: filter, unpackAlignment: 1, needsUpdate: true });
const cells = (a, w, h) => Object.assign(pic(a, w, h, THREE.RGIntegerFormat, THREE.UnsignedShortType, THREE.NearestFilter), { internalFormat: 'RG16UI' }), halves = (a, w, h) => pic(a, w, h, THREE.RGFormat, THREE.HalfFloatType, THREE.LinearFilter), tiles = (a, w, h) => pic(a, w, h, THREE.RedFormat, THREE.UnsignedByteType, THREE.LinearFilter);
export const freeHoles = { tFreeCell: { value: cells(new Uint16Array(2), 1, 1) }, tFreeHole: { value: tiles(new Uint8Array(1), 1, 1) }, tFreeRoof: { value: halves(new Uint16Array(2), 1, 1) } };
export const openHoles = ({ cell, tile, h, above, roof, high }) => { const both = new Uint16Array(cell.length * 2); for (let i = 0; i < cell.length; i++) { both[i * 2] = cell[i]; both[i * 2 + 1] = above[i]; } freeHoles.tFreeCell.value = cells(both, NX, NZ); freeHoles.tFreeHole.value = tiles(tile, COLS * SIDE, h); freeHoles.tFreeRoof.value = halves(roof, ROOFS * SIDE, high); };
