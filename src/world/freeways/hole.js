// The ground makes room where a freeway lies on it: it would lie at the same height and shine through the pavement.
//   terrain and streets   put FREE_HOLE into their shader and `...freeHoles` into their uniforms, and leave out every spot where freeHole(x and z in the world) is true
//   index.js              fills the two pictures (mask.js) when the freeways are there; until then nothing is left out
import * as THREE from 'three';
import { CELL, COLS, NX, NZ, SIDE, X0, Z0 } from './mask.js';

export const FREE_HOLE = /* glsl */`uniform highp usampler2D tFreeCell; uniform sampler2D tFreeHole;
bool freeHole(vec2 p) { vec2 q = (p - vec2(${X0}.0, ${Z0}.0)) / ${CELL}.0; ivec2 c = ivec2(floor(q)), n = textureSize(tFreeCell, 0); if (c.x < 0 || c.y < 0 || c.x >= n.x || c.y >= n.y) return false; uint t = texelFetch(tFreeCell, c, 0).r; if (t < 2u) return false;
  t -= 2u; return textureLod(tFreeHole, (vec2(t % ${COLS}u, t / ${COLS}u) * ${SIDE}.0 + fract(q) * ${CELL}.0 + 1.0) / vec2(textureSize(tFreeHole, 0)), 0.0).r > 0.5; }
`;
const pic = (data, w, h, format, type, filter) => Object.assign(new THREE.DataTexture(data, w, h, format, type), { minFilter: filter, magFilter: filter, unpackAlignment: 1, needsUpdate: true });
const cells = (a, w, h) => Object.assign(pic(a, w, h, THREE.RedIntegerFormat, THREE.UnsignedShortType, THREE.NearestFilter), { internalFormat: 'R16UI' }), tiles = (a, w, h) => pic(a, w, h, THREE.RedFormat, THREE.UnsignedByteType, THREE.LinearFilter);
export const freeHoles = { tFreeCell: { value: cells(new Uint16Array(1), 1, 1) }, tFreeHole: { value: tiles(new Uint8Array(1), 1, 1) } };
export const openHoles = ({ cell, tile, h }) => { freeHoles.tFreeCell.value = cells(cell, NX, NZ); freeHoles.tFreeHole.value = tiles(tile, COLS * SIDE, h); };
