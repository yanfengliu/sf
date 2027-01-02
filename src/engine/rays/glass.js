// Things one can see through are drawn after the light pass, each with a mirror image of its own: real window panes, the windows of cars. While a film with rays runs they send a ray instead of looking into the picture before. The change is made in the text of whatever shader asks mirror(wp, N, R, ...), and taken back afterwards.
import { TRACE } from './trace.js';
import { PHOTOS } from './photos.js';

export const CALL = /vec4 rf = mirror\(wp, N, R, [^;]*\);/; const own = new WeakMap(), NAMES = ['tNode', 'tTri', 'uMove', 'uAt', 'uReach', 'tPhoto', 'uPhoto', 'uPhotos'];
const STRUCK = TRACE + PHOTOS + /* glsl */`uniform float uReach;
vec4 struck(vec3 wp, vec3 R, vec3 N, float luck) { vec3 p = wp - uAt; p += (dot(N, R) > 0.0 ? N : -N) * 0.004; Hit h = run(p, R, uReach, false, luck); if (h.tri >= 0) return vec4(seenAt(p + R * h.t, 0.0).rgb, 1.0); vec4 b = beyond(p, R, uReach * 0.8, 0.0); return vec4(b.rgb, b.a); }
`;
// on: every such material that is in the scene now. -> their names
export function glazed(engine, rays, on) {
  const list = new Set(); engine.forward.traverse(o => { const m = o.material; if (m?.fragmentShader && (own.has(m) || CALL.test(m.fragmentShader))) list.add(m); });
  for (const m of list) { if (on && !own.has(m)) { const s = m.fragmentShader; own.set(m, s); for (const k of NAMES) m.uniforms[k] = rays.u[k]; m.fragmentShader = s.replace('void main() {', () => STRUCK + 'void main() {').replace(CALL, 'vec4 rf = struck(wp, R, vN, ns);'); m.needsUpdate = true; } else if (!on && own.has(m)) { m.fragmentShader = own.get(m); own.delete(m); for (const k of NAMES) delete m.uniforms[k]; m.needsUpdate = true; } }
  return [...list].map(m => m.name);
}
