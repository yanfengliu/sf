// Things one can see through are drawn after the light pass, each with a mirror image of its own: real window panes, the windows of cars. While a film with rays runs they send a ray instead of looking into the picture before. The change is made in the text of whatever shader asks mirror(wp, N, R, ...), and taken back afterwards.
import { TRACE } from './trace.js';
import { PHOTOS } from './photos.js';

export const CALL = /vec4 rf = mirror\(wp, N, R, [^;]*\);/; export const NAMES = ['tNode', 'tTri', 'uMoves', 'uAt', 'uReach', 'tPhoto', 'uPhoto', 'uPhotos'];
const own = new WeakMap(), other = new WeakSet();
// The same as restored() in rooms.js, for these
export function plain(m, good = false) { if (!own.has(m)) return false; m.fragmentShader = own.get(m); own.delete(m); for (const k of NAMES) delete m.uniforms[k]; if (good) other.add(m); return m.needsUpdate = true; }
// The light that comes along R towards place wp of the city, where a surface is turned to N; w 0: nobody knows. gStruck: how far away it comes from. gKnown: 0, no photo sees the place it comes from, and a guess stands for it. gBlur: how far the surface spreads what it mirrors, metres sideways for each metre of the way: the photos are looked at as blurred as that
export const STRUCK = TRACE + PHOTOS + /* glsl */`uniform float uReach; float gStruck = 1e9, gBlur = 0.0, gKnown = 1.0;
vec4 struck(vec3 wp, vec3 R, vec3 N, float luck) { gStruck = 1e9; gKnown = 1.0; vec3 p = wp - uAt; p += (dot(N, R) > 0.0 ? N : -N) * 0.004; Hit h = run(p, R, uReach, false, luck); if (h.tri >= 0) { gStruck = h.t; vec4 s = seenAt(p + R * h.t, h.n, -2.0 * gBlur * h.t); gKnown = s.a; return vec4(s.rgb * mix(0.5, 1.0, s.a), 1.0); } vec4 b = beyond(p, R, uReach * 0.8, 0.0); return vec4(b.rgb, b.a); }
`;
// on: every such material that is in the scene now. -> their names
export function glazed(engine, rays, on) {
  const list = new Set(); engine.forward.traverse(o => { const m = o.material; if (m?.fragmentShader && !other.has(m) && (own.has(m) || CALL.test(m.fragmentShader))) list.add(m); });
  for (const m of list) { if (on && !own.has(m)) { const s = m.fragmentShader; own.set(m, s); rays.fresh?.add(m); for (const k of NAMES) m.uniforms[k] = rays.u[k]; m.fragmentShader = s.replace('void main() {', () => STRUCK + 'void main() {').replace(CALL, call => 'vec4 rf = struck(wp, R, vN, ns); if (rf.a < 0.5) ' + call.slice(5)) /* what no ray finds is looked up as before */; m.needsUpdate = true; } else if (!on) plain(m); }
  return [...list].map(m => m.name);
}
