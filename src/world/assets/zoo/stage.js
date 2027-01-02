// Test page: /stage.html?asset=zoo shows one animal by itself on trampled earth in the city's light. who: giraffe; does: browse, walk; grade: 1, 2, 5. Not part of the built site.
import * as THREE from 'three';
import { gMaterial } from '../../../engine/materials.js';
import { Beast } from './beast.js';
import { life, outof } from './moves.js';

export async function stage(sf, e, grown) {
  const Q = new URLSearchParams(location.search), does = Q.get('does') ?? 'browse', grade = +(Q.get('grade') ?? 1), size = 1.0185, flat = () => 0, t0 = performance.now();
  const m = gMaterial({ name: 'zoo-earth', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: `void main() { vec2 p = vWorld.xz; float a = fbm(p * 0.5), b = fbm(p * 5.0 + 9.0), c = vnoise(p * 60.0), d = vnoise(p * 190.0); vec3 k = mix(vec3(0.235, 0.172, 0.112), vec3(0.34, 0.265, 0.185), a) * (0.62 + 0.5 * b) * (0.82 + 0.22 * c + 0.16 * d); writeG(k, normalize(vec3((b - 0.5) * 0.5 + (c - 0.5) * 0.4, 1.0, (a - 0.5) * 0.3 + (d - 0.5) * 0.4)), 0.95, 0.0, 0.0, 0.0, 1.0); }`, defines: { NOISE: 1 } }), g = new THREE.PlaneGeometry(400, 400).rotateX(-Math.PI / 2).translate(0, 0.002, 0); for (const [s, q] of [[e.opaque, m.main], [e.casters, m.shadow]]) { const o = new THREE.Mesh(g, q); o.frustumCulled = false; s.add(o); }
  const d = await grown({ kind: 'giraffe', seed: 7, grades: [grade] }), dir = Math.PI / 2, o = { size, seed: 7, start: 100, lift: 1.875, flick: [[103.75, -1]], speed: 1.0, ...does === 'walk' ? { stays: [{ at: [-20, 0], dir, does: 'rest', for: 20 }, { at: [20, 0], dir, does: 'rest', for: 20 }], when: { clock: 100, trip: 0, by: 20 } } : { stays: [{ at: [0, 0], dir, does, food: [2.33, 4.0, 0] }] } };
  const beast = new Beast(e, d, [1e9], (r, d) => life(r, d, o, flat)); await beast.open(); sf.zoo = { beast, d, o }; console.log('[sf] zoo:', Math.round(performance.now() - t0), 'ms', d.levels[0].n, 'corners', d.hair?.n, 'hairs', d.log.map(l => l.join(' ')).join(', '));
  const views = sf.views = {}, see = (n, p, a, h, far, fov) => { const A = a * Math.PI / 180, H = h * Math.PI / 180; views[n] = { at: [p[0] + Math.sin(A) * Math.cos(H) * far, p[2] - Math.cos(A) * Math.cos(H) * far], y: p[1] + Math.sin(H) * far, look: p, fov, inside: true }; };
  // angles clockwise from north; she looks east
  see('whole', [0.35, 2.1, 0], 190, 2, 8.2, 38); see('left', [0.35, 2.1, 0], 0, 2, 8.2, 38); see('front', [0, 2.2, 0], 75, 2, 9, 34); see('rear', [0, 2.0, 0], 250, 3, 9, 34); see('film', [0.4, 2.35, 0], 178, -3, 8.5, 42);
  const H = k => outof(d.head.brow, [0, 0, 0], dir, size); views.head = () => 0; sf.look = (bone, off, a, h, far, fov) => { const b = beast, s = b.state ?? b.at(sf.clock, b.now), p = outof(b.rig.carry(bone, b.rig.rest[b.rig.at[bone]].map((v, i) => v + off[i])), s.at, s.dir, s.size); const A = a * Math.PI / 180, V = h * Math.PI / 180; return { pos: [p[0] + Math.sin(A) * Math.cos(V) * far, p[1] + Math.sin(V) * far, p[2] - Math.cos(A) * Math.cos(V) * far], look: p, fov }; }; delete views.head; void H;
}
