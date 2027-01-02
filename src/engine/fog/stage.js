// For whoever works on the bank of fog at the Golden Gate: /stage.html?asset=../../engine/fog/stage&bare&still=1   The bridge, the cliffs of the Marin side and the sea under the real sky with the fog between them; blocks stand where the city and the hills behind it are. Development only.
// &plain: without the cliffs, for a quick look; &live: with the fog of the live city. Views: shot, the last one of the film; end, side, top.
import * as THREE from 'three';
import { goldenGate } from '../../world/assets/landmarks/bridges.js';
import { Context } from '../../world/assets/landmarks/context.js';
import { open } from '../../world/assets/landmarks/bridge/index.js';
import { treeModels } from '../../world/assets/trees.js';
import { Cliff } from '../../world/ground/cliff/index.js';
import { heightIn } from '../../world/heights.js';
import { load } from '../../world/load.js';
import { buildWater } from '../../world/water.js';
import { FogBank } from '../fogbank.js';
import { gMaterial } from '../materials.js';

// Blocks for downtown and a few hills, [x, z, half width, height]: only as large and as far away as the real ones.
function far(e) {
  let seed = 5; const R = () => (seed = seed * 16807 % 2147483647) / 2147483647, B = [[1764, 1310, 26, 326], [1290, 690, 22, 260], [1100, 1010, 28, 237], [1620, 1180, 24, 212], [1450, 1020, 22, 200]]; for (let i = 0; i < 260; i++) { const a = R() * 6.283, r = Math.sqrt(R()); B.push([1350 + Math.cos(a) * r * 900, 950 + Math.sin(a) * r * 800, 12 + R() * 16, 30 + 130 * (1 - r) * R()]); } for (let i = 0; i < 2600; i++) { const x = -3400 + R() * 6600, z = -500 + R() * 5200; if (z < -400 + 0.02 * x) continue; B.push([x, z, 8 + R() * 14, 12 + 60 * Math.exp(-(((x + 900) / 1900) ** 2)) * R() + 8 * R()]); }
  const P = [], N = [], C = [], box = (x, z, w, h, c) => { const q = [[-w, 0, w, w, 0, w, 0, 0, 1], [w, 0, w, w, 0, -w, 1, 0, 0], [w, 0, -w, -w, 0, -w, 0, 0, -1], [-w, 0, -w, -w, 0, w, -1, 0, 0]]; for (const [ax, , az, bx, , bz, nx, ny, nz] of q) { P.push(x + ax, 0, z + az, x + bx, 0, z + bz, x + bx, h, z + bz, x + ax, 0, z + az, x + bx, h, z + bz, x + ax, h, z + az); for (let i = 0; i < 6; i++) { N.push(nx, ny, nz); C.push(c, c, c); } } P.push(x - w, h, z + w, x + w, h, z + w, x + w, h, z - w, x - w, h, z + w, x + w, h, z - w, x - w, h, z - w); for (let i = 0; i < 6; i++) { N.push(0, 1, 0); C.push(c * 0.8, c * 0.8, c * 0.8); } }; for (const [x, z, w, h] of B) box(x, z, w, h, 0.35 + 0.35 * R());
  const hill = (x, z, r, h) => { const n = 28; for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) { const at = (i, k) => { const a = i / n * 6.2832, s = k / 8, y = h * Math.exp(-s * s * 5) * (0.9 + 0.1 * Math.sin(a * 5)); return [x + Math.cos(a) * r * s, y - 4, z + Math.sin(a) * r * s]; }, a = at(i, k), b = at(i + 1, k), c = at(i + 1, k + 1), d = at(i, k + 1); for (const q of [a, b, c, a, c, d]) { P.push(...q); N.push(0, 1, 0); C.push(0.1, 0.11, 0.07); } } }; hill(-2420, 5626, 2600, 285); hill(-3600, 4300, 1700, 190); hill(-3900, 1200, 1500, 95); for (let i = 0; i < 9; i++) hill(16500 + 1500 * Math.sin(i * 7), -9000 + i * 2600, 3600, 330 + 130 * Math.sin(i * 3.1)); hill(1300, -6900, 1500, 238);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 3)); const m = gMaterial({ name: 'stage city', side: THREE.DoubleSide, vert: 'in vec3 position, normal, aC; out vec3 vC; void main() { emit(position, position, normal);\n#ifndef SHADOW\n vC = aC;\n#endif\n }', frag: 'in vec3 vC; void main() { vec3 c = vC; float up = step(0.5, vN.y); if (up < 0.5) { vec2 q = fract(vec2((vWorld.x + vWorld.z) / 3.4, vWorld.y / 3.6)); float far = clamp(length(vWorld - uCam) / 2500.0, 0.0, 1.0); c *= mix(0.45 + 0.75 * step(0.35, q.x) * step(0.4, q.y), 0.8, far); } writeG(c, normalize(vN), 0.8, 0.0, 0.0, 0.0, 1.0); }' });
  const o = new THREE.Mesh(g, m.main); o.frustumCulled = false; e.opaque.add(o);
}
export async function stage(sf, e) {
  const Q = new URLSearchParams(location.search); { const flat = e.opaque.children.find(o => o.geometry?.type === 'PlaneGeometry'); if (flat) flat.visible = false; for (const o of e.casters.children) if (o.geometry?.type === 'PlaneGeometry') o.visible = false; }
  sf.water = buildWater(e); sf.water.setShelter(await load('lee.bin')); const ctx = new Context(e); goldenGate(ctx); sf.dress = { landmarks: { ctx } }; far(e);
  { const [{ Beams }, { floodLights }] = await Promise.all([import('../beams.js'), import('../../world/things/floods.js')]), b = new Beams(e); b.sources.push(floodLights(e, ctx.lights)); e.beams = await b.build(); }
  const land = await load('land.bin', 'land'), hills = (x, z) => x > -9600 && z > -3600 ? heightIn(land.city, x, z) : z < -3600 ? 180 : 0; sf.groundAt = (x, z) => Math.max(0.95, hills(x, z)); if (!Q.has('plain')) { await treeModels(e, ['brush']); const c = sf.cliff = new Cliff(e); await c.settle(); sf.groundAt = (x, z) => Math.max(0.95, c.height(x, z) ?? hills(x, z)); await open(sf).ready(); }
  const [field] = await load('fog.bin'); sf.fog = new FogBank(e, field); sf.day = 268; sf.fog.clock(18.6); await sf.fog.open(true); sf.fog.amount = 1; if (!Q.has('live')) await sf.fog.film(sf.groundAt, 1003.06);
  sf.views = { shot: { at: [-6137.5, -2853], y: 197, look: [-5301.2, 123.8, -2309.9], fov: 32.27 }, end: { at: [-5950, -2742], y: 164.7, look: [-5102, 97, -2212], fov: 47.5 }, side: { at: [-6400, -1500], y: 240, look: [-5300, 80, -2300], fov: 50 }, top: { at: [-5900, -2300], y: 1500, look: [-5200, 0, -2000], fov: 60 } };
}
