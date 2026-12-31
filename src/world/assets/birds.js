// Test page for the birds (src/world/birds): /stage.html?asset=birds
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { open } from '../birds/index.js';
import { LAST } from '../birds/moves.js';
import { pilot, ring, track } from '../birds/pilot.js';

// A twig to sit on: along x, 9 mm half thick.
function twig(engine, { at, along = [1, 0, 0], long = 1.6, r = 0.009 }) {
  const g = new THREE.CylinderGeometry(r * 0.92, r * 1.08, long, 40, 120, true), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.05 * Math.sin(a * 3 + y * 40) * Math.sin(y * 23); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...along).normalize()); g.applyQuaternion(q); const m = gMaterial({ name: 'twig', uniforms: { uAt: { value: new THREE.Vector3(...at) } }, vert: 'in vec3 position, normal; uniform vec3 uAt; out vec3 vL; void main() { vL = position; emit(uAt + position, uAt + position, normal); }', frag: 'in vec3 vL; void main() { float a = fbm(vL.xy * vec2(160.0, 900.0)), b = vnoise(vL.xz * 700.0 + vL.y * 300.0); vec3 c = mix(vec3(0.10, 0.075, 0.055), vec3(0.27, 0.23, 0.19), a) * (0.7 + 0.5 * b); writeG(c, normalize(vN + (vec3(a, b, a * b) - 0.4) * 0.35), 0.85, 0.0, 0.0, 0.0, 1.0); }', shadowFrag: null });
  for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); }
}
export async function stage(sf, engine) {
  const Y = 1.5; engine.camera.near = 0.01; engine.camera.updateProjectionMatrix(); twig(engine, { at: [0, Y - 0.009, 0] });
  const B = await open(sf), a = B.actor({ kind: 'parrot', seed: 3, size: 1 }), S = sf.show = { pilot, ring, track, bird: a, B, run: 1, s: { at: [0, Y, 0], ahead: [0, 0, 1], up: [0, 1, 0], move: 'sit', beat: 0.2 }, more: [], set(o) { Object.assign(S.s, o); a.set({ ...S.s }); }, near(k = 1) { const p = a.place('eye').at; engine.macro = k ? { x: p[0], y: p[1], z: p[2], r: k } : null; } };
  // n birds in a row, `gap` apart along x, each a little further in the same move: a film strip
  S.strip = (n = 12, move = 'fly', o = {}, { gap = 0.62, y = 2.4, wide = 4, high = 0.5, ahead = [0, 0, 1], from = 0, to = 1 } = {}) => { S.clear(); for (let i = 0; i < n; i++) { const b = B.actor({ kind: o.kind ?? 'parrot', seed: 3, size: 1 }); S.more.push({ bird: b, s: { at: [((i % wide) - (wide - 1) / 2) * gap, y - Math.floor(i / wide) * high, 0], ahead, up: [0, 1, 0], move, beat: from + (to - from) * i / n, ...o } }); } };
  S.clear = () => { for (const m of S.more.splice(0)) m.bird.remove(); };
  S.fly = (o = {}) => S.set({ at: [0, 2.2, 0], ahead: [0, 0, 1], move: 'fly', beat: 0, ...o }); S.set({});
  sf.tick = dt => { if (S.run && !sf.stopped) S.s.beat += dt / (LAST[S.s.move] ?? 1); a.set({ ...S.s }); for (const m of S.more) m.bird.set(m.s); B.update(dt, sf.clock); };
  // Seen from round the bird on its twig: angle (0 before it, 90 from its left), distance, height above the twig
  const round = (a, d, h, y, fov, z = 0) => ({ at: [Math.sin(a * Math.PI / 180) * d, Math.cos(a * Math.PI / 180) * d], y: Y + h, look: [0, Y + y, z], fov });
  sf.views = { whole: round(80, 0.9, 0.06, 0.01, 17, -0.03), front: round(12, 0.8, 0.08, 0.04, 17), back: round(190, 0.9, 0.12, 0.01, 18, -0.03), top: round(150, 0.7, 0.5, 0.03, 20, -0.04), right: round(-100, 0.9, 0.08, 0.01, 17, -0.03), behind: round(200, 0.7, 0.10, 0.0, 20, -0.05), neck: round(75, 0.5, 0.12, 0.055, 17, -0.01), wing: round(88, 0.45, 0.06, 0.04, 17, -0.02), feet: round(50, 0.3, 0.02, 0.005, 17), face: round(62, 0.24, 0.115, 0.105, 17, 0.05), eye: { at: [0.065, 0.10], y: Y + 0.125, look: [0.014, Y + 0.12, 0.066], fov: 20 } };
}
