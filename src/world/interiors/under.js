// The ground makes room for the houses one can look into: it runs on beneath them and would stand in shops on steep streets, in garages and cellars.
//   streets and terrain   put UNDER_ROOMS into their shader and `...underRooms` into their uniforms, and leave out every spot where underRoom(x and z in the world) is true
//   index.js              keeps the picture up to date (foot.js) before the panes of a house go away; until then, and where no real rooms are, nothing is left out
import * as THREE from 'three';
import { SPOT } from './foot.js';

const N = 512; // spots along a side: 256 m around the camera
export const UNDER_ROOMS = /* glsl */`uniform sampler2D tUnder; uniform vec3 uUnder;
bool underRoom(vec2 p) { vec2 q = (p - uUnder.xy) * uUnder.z; return q.x > 0.0 && q.y > 0.0 && q.x < 1.0 && q.y < 1.0 && textureLod(tUnder, q, 0.0).r > 0.5; }
`;
const picture = (a, n) => Object.assign(new THREE.DataTexture(a, n, n, THREE.RedFormat, THREE.UnsignedByteType), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, unpackAlignment: 1, needsUpdate: true });
export const underRooms = { tUnder: { value: picture(new Uint8Array(1), 1) }, uUnder: { value: new THREE.Vector3(0, 0, 0) } }; // corner of the picture in the world, one over its size; 0: nothing to leave out

// feet: the pictures of foot.js that count now. eye: the middle of what matters.
export function dig(feet, eye) {
  const t = underRooms.tUnder, u = underRooms.uUnder.value; if (!feet.length) { u.z = 0; return; } if (t.value.image.width !== N) t.value = picture(new Uint8Array(N * N), N);
  const a = t.value.image.data, X = Math.round(eye.x / SPOT) - N / 2, Z = Math.round(eye.z / SPOT) - N / 2; a.fill(0); for (const f of feet) for (let j = Math.max(0, Z + 1 - f.z), j1 = Math.min(f.h, Z + N - 1 - f.z); j < j1; j++) { let o = (f.z + j - Z) * N + f.x - X, i = 0, i1 = f.w; if (f.x < X + 1) i = X + 1 - f.x; if (f.x + i1 > X + N - 1) i1 = X + N - 1 - f.x; for (o += i; i < i1; i++, o++) { const v = f.a[j * f.w + i]; if (v > a[o]) a[o] = v; } }
  t.value.needsUpdate = true; u.set((X - 0.5) * SPOT, (Z - 0.5) * SPOT, 1 / (N * SPOT));
}
