// The jet and the lagoon on the small stage, without the city: /stage.html?asset=../../../regions/marina/fountain/stage&region=marina&only=fine-arts,fine-arts-terraces,fine-arts-south,fine-arts-north,fine-arts-garden,fine-arts-lakeside,fine-arts-hall&near&day=204&t=18.1
// sf.still({ film: seconds of the shot, n: moments }) draws a picture of the film as it will be recorded; sf.still({ view | pos, look, fov }) any other. Development only.
import * as THREE from 'three';
import { stage as landmarks } from '../../../src/world/assets/landmarks.js';
import { Shutter } from '../../../src/engine/shutter.js';
import { gMaterial } from '../../../src/engine/materials.js';
import { buildWater } from '../../../src/world/water.js';
import { Ponds } from '../../../src/world/ponds/index.js';
import { load } from '../../../src/world/load.js';
import { CLOCK, filmOf, view } from '../../../src/app/film/plan.js';
import { SHORE, TREES, W } from '../palace-plan.js';
import { open } from './place.js';

// Trees as dark bodies of about the right shape: only what stands behind the water counts here
function wood(engine) {
  const P = [], N = [], I = [], m = gMaterial({ name: 'stage-wood', vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { float n = vnoise(vWorld.xy * 5.0 + vWorld.z) * 0.6 + vnoise(vWorld.zy * 13.0) * 0.4; if (n < 0.30) discard; writeG(vec3(0.030, 0.042, 0.018) * (0.5 + n), normalize(vN + vec3(n - 0.5, 0.3, 0.5 - n)), 0.8, 0.5, 1.0, 0.12, 0.5 + 0.5 * n); }', side: THREE.DoubleSide });
  for (const [k, x, z, h, r] of TREES) { const tall = /redwood|cypress/.test(k), y0 = 2.8 + h * (tall ? 0.06 : 0.28), y1 = 2.8 + h, at = P.length / 3, A = 22, B = 16; for (let j = 0; j <= B; j++) { const v = j / B, R = r * (tall ? 0.95 * (1 - v) ** 0.8 + 0.03 : Math.sin(Math.PI * (0.08 + 0.9 * v)) ** 0.6) * (0.82 + 0.3 * Math.sin(j * 2.4 + x)); for (let i = 0; i < A; i++) { const a = i / A * 6.2832, q = R * (0.85 + 0.25 * Math.sin(i * 2.7 + j * 1.9 + z)), [X, Z] = W(x + Math.cos(a) * q, z + Math.sin(a) * q); P.push(X, y0 + (y1 - y0) * v, Z); const [NX, NZ] = W(Math.cos(a), Math.sin(a)), [OX, OZ] = W(0, 0); N.push(NX - OX, tall ? 0.3 : 1.2 * (v - 0.4), NZ - OZ); if (j) { const p = at + (j - 1) * A + i, q2 = at + (j - 1) * A + (i + 1) % A; I.push(p, q2, q2 + A, p, q2 + A, p + A); } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setIndex(I); for (const [s, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; s.add(o); } }
// The land around the lagoon: a bank and a level field as far as the picture needs
function land(engine) {
  const P = [], I = [], up = (x, z, y) => { const [X, Z] = W(x, z); P.push(X, y, Z); return P.length / 3 - 1; }, n = SHORE.length; let area = 0; SHORE.forEach(([x, z], i) => { const [a, b] = SHORE[(i + 1) % n]; area += x * b - a * z; }); const s = Math.sign(area), rows = SHORE.map(([x, z], i) => { const a = SHORE[(i + n - 1) % n], b = SHORE[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = dz / l * s, nz = -dx / l * s; return [up(x, z, 1.0), up(x + nx * 0.3, z + nz * 0.3, 2.3), up(x + nx * 3, z + nz * 3, 2.7), up(x * 1.06 + nx * 9, 47 + (z - 47) * 1.06 + nz * 9, 2.8), up(x * 4 + nx * 60, 47 + (z - 47) * 5 + nz * 60, 2.8)]; });
  rows.forEach((a, i) => { const b = rows[(i + 1) % n]; for (let k = 0; k < 4; k++) I.push(a[k], b[k], b[k + 1], a[k], b[k + 1], a[k + 1]); }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const m = gMaterial({ name: 'stage-land', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: 'void main() { float n = fbm(vWorld.xz * 0.9), q = vnoise(vWorld.xz * 23.0); writeG(mix(vec3(0.060, 0.050, 0.034), vec3(0.052, 0.080, 0.026), smoothstep(0.35, 0.6, n)) * (0.6 + 0.8 * q), vec3(0, 1, 0), 0.95, 0.0, 0.0, 0.0, 1.0); }', side: THREE.DoubleSide }); const o = new THREE.Mesh(g, m.main); o.frustumCulled = false; engine.opaque.add(o); }

export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), flat = engine.opaque.children.find(o => o.geometry?.type === 'PlaneGeometry'); if (!Q.has('bare')) await landmarks(sf, engine); if (flat) { engine.opaque.remove(flat); for (const o of [...engine.casters.children]) if (o.geometry === flat.geometry) engine.casters.remove(o); } sf.day = +(Q.get('day') || 204);
  sf.water = buildWater(engine); sf.ponds = new Ponds(engine, sf.water, await load('ponds.bin')); await sf.ponds.open(); sf.ponds.show.value = 1; land(engine); if (!Q.has('bare')) wood(engine);
  const f = sf.fountain = await open(engine, { id: 'lagoon', at: [-2458.6, -59.7], water: 1.64, jet: { up: 5.0 } }); f.show(true); await Promise.all(engine.baking ?? []);
  const plan = await (await fetch('/.cache/film/shots/08-palace.json')).json(), F = filmOf(plan, () => 0), was = sf.still; sf.views = { ...sf.views, film: { at: [-2452.3, -46], y: 2.84, look: [-2541, 20, -142], fov: 42.6 } };
  // A picture of the film at second j.film of the plan, out of j.n moments
  sf.still = async j => {
    if (j.film == null) { engine.shutter = null; if (j.set) Object.assign(sf, j.set); return was(j); } const q = F.at(j.film), n = j.n ?? 32, T = 1 / 60, c = engine.camera; sf.setTime(j.time ?? plan.shots[0].hour, j.day ?? plan.shots[0].day); engine.debug = j.debug || 0; await sf.settle?.();
    const at = s => { const v = view(F, q, s, () => null); c.position.set(...v.at); c.up.set(0, 1, 0); c.lookAt(...v.look); c.fov = v.fov ?? 2 * Math.atan(12 * (9 / 16) * (36 / 24) / v.lens) * 180 / Math.PI; c.updateProjectionMatrix(); return v; }, film = engine.shutter ??= new Shutter(); engine.exposure.uEV.value = plan.grade.ev; engine.reset(); film.open(1, T); for (let i = 30; i > 0; i--) { at(j.film); sf.clock = CLOCK + j.film - i * T; engine.render(T, sf.clock); }
    film.open(n, T, 0.5); let v; for (let i = 0; i < n; i++) { const s = j.film + (i + 0.5) / n * T * 0.5; v = at(s); sf.clock = CLOCK + s; engine.render(T / n, sf.clock); } return { lens: v.lens, fov: +c.fov.toFixed(1), y: +c.position.y.toFixed(2) };
  };
}
