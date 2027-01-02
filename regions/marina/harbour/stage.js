// One harbour on the small stage, without the city: water, a quay along the map's shore, the docks and boats.
// /stage.html?asset=../../../regions/marina/harbour/stage&still=1&h=west   (h: west, east, south, creek)
import * as THREE from 'three';
import { gMaterial, frame } from '../../../src/engine/materials.js';
import { buildWater } from '../../../src/world/water.js';
import { layout, SEA, DECK, inRing, HARBOURS } from './layout.js';
import { raise, attend, LIGHT_AT } from './index.js';
const QUAY = 2.9;

function land(engine, L) {
  const P = [], N = [], I = [], quad = (a, b, c, d, n) => { const k = P.length / 3; for (const p of [a, b, c, d]) { P.push(...p); N.push(...n); } I.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const wetRing = L.ring ?? null;
  for (const [a, b] of L.shore) {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; let nx = -(b[1] - a[1]) / l, nz = (b[0] - a[0]) / l; const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (wetRing && inRing([m[0] + nx, m[1] + nz], wetRing)) { nx = -nx; nz = -nz; }
    const A = [a[0] - (b[0] - a[0]) / l * 0.4, a[1] - (b[1] - a[1]) / l * 0.4], B = [b[0] + (b[0] - a[0]) / l * 0.4, b[1] + (b[1] - a[1]) / l * 0.4];
    quad([A[0], -1, A[1]], [B[0], -1, B[1]], [B[0], QUAY, B[1]], [A[0], QUAY, A[1]], [-nx, 0, -nz]);
    quad([A[0], QUAY, A[1]], [B[0], QUAY, B[1]], [B[0] + nx * 9, QUAY, B[1] + nz * 9], [A[0] + nx * 9, QUAY, A[1] + nz * 9], [0, 1, 0]);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I);
  const m = gMaterial({ name: 'stage-quay', side: THREE.DoubleSide, vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { float y = vWorld.y, n = vnoise(vWorld.xz * 2.3 + vWorld.y) * 0.6 + vnoise(vWorld.xz * 11.0) * 0.4; vec3 c = vec3(0.27, 0.255, 0.23) * (0.8 + 0.35 * n); if (abs(vN.y) < 0.5) { c *= mix(1.0, 0.6, smoothstep(2.4, 1.9, y)); c = mix(c, vec3(0.03, 0.04, 0.02), smoothstep(1.75, 1.35, y)); c *= 1.0 - 0.3 * step(0.93, fract(y * 2.2)); } writeG(c, normalize(vN) * (gl_FrontFacing ? 1.0 : -1.0), 0.9, 0.0, 0.0, 0.0, 1.0); }' });
  for (const [s, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; s.add(o); }
}

export async function stage(sf, engine) {
  const key = new URLSearchParams(location.search).get('h') ?? 'west', L = layout(key);
  for (const s of [engine.opaque, engine.casters]) for (const o of [...s.children]) if (o.geometry?.type === 'PlaneGeometry') s.remove(o);
  sf.water = buildWater(engine); sf.groundAt = () => QUAY; land(engine, L);
  const H = await raise(sf, key, false), wide = () => Math.tan(engine.camera.fov * Math.PI / 360);
  sf.tick = () => attend(H, engine.camera.position, wide());
  // Views worked out from the layout: on the longest dock among the boats, two metres from one of them, from the quay, from 300 m up.
  const walk = [...L.segs].sort((a, b) => b.L - a.L)[0], on = (u, side, h) => [walk.a[0] + walk.ux * u - walk.uz * side, walk.a[1] + walk.uz * u + walk.ux * side, h];
  const V = (at, look, fov = 55) => ({ at: [at[0], at[1]], y: at[2], look: [look[0], look[2], look[1]], fov });
  const mid = walk.L * 0.35, sail = L.boats.filter(b => b.finger && (b.type === 'sloop' || b.type === 'yacht' || b.type === 'ketch')).sort((p, q) => Math.hypot(p.x - walk.a[0] - walk.ux * mid, p.z - walk.a[1] - walk.uz * mid) - Math.hypot(q.x - walk.a[0] - walk.ux * mid, q.z - walk.a[1] - walk.uz * mid))[0];
  const stern = [sail.x + Math.sin(sail.yaw) * sail.L / 2, sail.z + Math.cos(sail.yaw) * sail.L / 2];
  const [cx, cz] = [L.boats.reduce((s, b) => s + b.x, 0) / L.boats.length, L.boats.reduce((s, b) => s + b.z, 0) / L.boats.length];
  const g = L.gangways[Math.floor(L.gangways.length / 2)] ?? L.gangways[0];
  sf.views = {
    dock: V(on(mid, 0.3, DECK + 1.65), on(mid + 30, -0.4, DECK + 0.4), 60),
    two: V([stern[0] + Math.sin(sail.yaw) * 2.2 + Math.cos(sail.yaw) * 1.6, stern[1] + Math.cos(sail.yaw) * 2.2 - Math.sin(sail.yaw) * 1.6, DECK + 1.5], [sail.x, sail.z, SEA + 0.9], 55),
    quay: V([cx - 90, cz + (key === 'west' ? 95 : 70), QUAY + 2.2], [cx + 20, cz - 10, SEA + 2], 55),
    over: V([cx + 60, cz + 230, 190], [cx, cz - 10, 0], 45),
    air: V([cx - 120, cz + 250, 300], [cx, cz, 0], 40),
    gang: g ? V([g.foot[0] + (g.foot[1] - g.q[1]) * 1.4 + (g.foot[0] - g.q[0]) * 0.9, g.foot[1] - (g.foot[0] - g.q[0]) * 1.4 + (g.foot[1] - g.q[1]) * 0.9, SEA + 2.6], [(g.q[0] + g.foot[0]) / 2, (g.q[1] + g.foot[1]) / 2, SEA + 1.4], 55) : null,
    water: V(on(mid + 8, 7.5, SEA + 0.7), on(mid + 16, 0, SEA + 0.5), 50),
    light: key === 'west' ? V([LIGHT_AT[0] - 9, LIGHT_AT[1] + 11, SEA + 4], [LIGHT_AT[0], LIGHT_AT[1], SEA + 5], 50) : null,
  };
  for (const k of Object.keys(sf.views)) if (!sf.views[k]) delete sf.views[k];
  sf.harbour = H;
}
