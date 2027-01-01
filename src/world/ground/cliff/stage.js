// The cliffs alone, to work on them without the city: /stage.html?asset=../ground/cliff/stage&bare&still=1. Development only.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { Cliff } from './index.js';
import { SEA } from './place.js';
export async function stage(sf, e) {
  const c = sf.cliff = new Cliff(e); await c.settle(); sf.groundAt = (x, z) => Math.max(SEA, c.height(x, z) ?? SEA);
  const m = gMaterial({ name: 'bay', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: 'void main() { vec2 p = vWorld.xz; float d = length(vWorld - uCam), a = vnoise(p * 0.31 + uTime * 0.4) + vnoise(p * vec2(0.9, 0.7) - uTime * 0.6), b = vnoise(p * 0.33 + 9.0 - uTime * 0.3) + vnoise(p * vec2(0.8, 1.0) + uTime * 0.5); writeG(vec3(0.030, 0.062, 0.078), normalize(vec3((a - 1.0) * 0.10, 1.0, (b - 1.0) * 0.10)), 0.12, 0.0, 0.0, 0.0, 1.0); }' });
  const g = new THREE.PlaneGeometry(9000, 9000).rotateX(-Math.PI / 2); g.translate(-5400, SEA, -1500); const o = new THREE.Mesh(g, m.main); o.frustumCulled = false; e.opaque.add(o);
  sf.views = { end: { at: [-5953, -2748], y: 165, look: [-5953 + 84.8, 165 - 7, -2748 + 53], fov: 47.4 } };
}
