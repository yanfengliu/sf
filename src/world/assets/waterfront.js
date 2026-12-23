// The northern waterfront below Russian Hill: Municipal Pier and Aquatic Park, Hyde Street Pier with its ships, the fishing harbour,
// Fisherman's Wharf, Piers 39 to 47, and the boats on the bay. Everything stands at its surveyed place in world coordinates.
//   buildWaterfront(engine)  adds all fixed things and the moored boats; returns { height(x, z), stats }
//   placeBoats(engine)       adds the boats under way; returns { boats, wakes, update(dt, clock) }
//   REPLACED                 DataSF footprint ids to leave out of the generic city
//   height(x, z)             level of the pier, quay or paved block at a point, null elsewhere
//   covers(x, z)             true where the city's ground should be left out: under these decks and in open harbour water
import * as THREE from 'three';
import { gMaterial } from '../../engine/materials.js';
import { Geo, Lines, SEA } from './waterfront/geo.js';
import { fixed } from './waterfront/material.js';
import { LineSet } from './waterfront/lines.js';
import * as F from './waterfront/fixed.js';
import * as G from './waterfront/ground.js';
import * as A from './waterfront/cove.js';
import * as B from './waterfront/buildings.js';
import { ships, pier45Ships } from './waterfront/ships.js';
import { fleet } from './waterfront/fleet.js';
import { FOOTPRINT_IDS } from './waterfront/data.js';
import { placeBoats } from './waterfront/boats.js';
import { rand } from './waterfront/geo.js';
export { placeBoats };
export const REPLACED = FOOTPRINT_IDS;
export const height = G.height, covers = G.covers;

export function buildWaterfront(engine) {
  const t0 = performance.now(), stats = {}; let tris = 0, lines = 0;
  const part = (name, cap, fns, opt) => { const g = new Geo(cap); for (const f of fns) f(g); const m = fixed(engine, g.build(), opt); if (g.L.n) new LineSet(engine, g.L); stats[name] = { tris: g.tris, lines: g.L.n }; tris += g.tris; lines += g.L.n; return m; };
  part('west', 32768, [F.breakwaters, F.municipal, A.cove, A.seating, A.bathhouse, A.pavilions, F.clubPiers, B.scouts]);
  part('harbour', 32768, [F.hydePier, F.hydeHarbor, G.wharfGround, F.pier47, F.lagoon, B.wharf, B.brick]);
  part('ships', 49152, [ships]);
  part('pier45', 49152, [F.pier45, B.sheds, g => F.yard45(g, rand(9)), pier45Ships]);
  part('east', 32768, [F.pier43, F.pier39, B.east]);
  const rig = new Lines(), f = fleet(engine, rig); new LineSet(engine, rig); stats.fleet = { boats: f.n, tris: f.tris, lines: rig.n }; tris += f.tris; lines += rig.n;
  stats.total = { tris, lines, ms: +(performance.now() - t0).toFixed(1) }; return { stats, height: G.height };
}

export async function stage(sf, engine) {
  const water = gMaterial({ name: 'stage-water', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: 'void main() { vec2 p = vWorld.xz; float d = length(vWorld - uCam), k = exp(-d * 0.002) * 0.05 + 0.02; vec2 s = vec2(vnoise(p * 0.7 + uTime * 0.5), vnoise(p * 0.7 + 31.0 - uTime * 0.5)) - 0.5; float w = vnoise(p * vec2(0.012, 0.03)); writeG(mix(vec3(0.030, 0.085, 0.105), vec3(0.045, 0.115, 0.135), w), normalize(vec3(s.x * k, 1.0, s.y * k)), 0.32, 0.0, 0.0, 0.0, 1.0); }' });
  const land = gMaterial({ name: 'stage-land', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: 'void main() { vec2 p = vWorld.xz; writeG(mix(vec3(0.16, 0.15, 0.13), vec3(0.10, 0.13, 0.06), smoothstep(0.45, 0.6, fbm(p * 0.03))) * (0.8 + 0.4 * vnoise(p * 1.7)), vec3(0, 1, 0), 0.95, 0.0, 0.0, 0.0, 1.0); }' });
  const add = (g, m) => { for (const [s, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; s.add(o); } };
  add(new THREE.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2).translate(0, SEA, -9000), water);
  const g = new Geo(); g.flat(F.STAGE_LAND, 3.2); A.stagePark(g); add(g.build(), land);
  const w = buildWaterfront(engine); sf.waterfront = w; console.log('[sf] waterfront', JSON.stringify(w.stats));
  const fleet2 = placeBoats(engine); sf.boats = fleet2; sf.tick = (dt, clock) => fleet2.update(dt, clock);
  // Close-ups follow the boats as they lie at clock 100, where stills are taken: along the bow, to starboard, height of the eye.
  const near = (name, ahead, stbd, y, fov, up = 0) => { const s = fleet2.boats.find(b => b.name === name).state(100, {}); return { at: [s.x + s.ux * ahead - s.uz * stbd, s.z + s.uz * ahead + s.ux * stbd], y, look: [s.x, up, s.z], fov }; };
  const hero = { at: [-10, -40], y: 92, look: [-190, 0, -1200] };
  sf.views = { hero40: { ...hero, fov: 40 }, hero20: { ...hero, fov: 20 }, hero10: { ...hero, fov: 10 }, sloopA: near('sloop A', 9, -20, 3.5, 50, 6), sloopB: near('sloop B', 14, -25, 4.5, 50, 8), sloopC: near('sloop C', -9, 18, 3.5, 50, 5), ferry: near('ferry 1', 38, -40, 9, 45, 4), ferryaft: near('ferry 1', -42, -34, 16, 45, 4), alcatraz: near('Alcatraz boat', 26, -34, 9, 45, 4), cruise: near('cruise boat', -28, -34, 14, 45, 4), runabout: near('motor boat', 7, -9, 3.2, 45, 1.4), tug: near('tug', 22, -26, 9, 45, 5), container: near('container ship', 260, -330, 60, 45, 16), bay: { at: [-150, -1120], y: 45, look: [-420, 0, -2300], fov: 45 }, cove: { at: [-330, -430], y: 60, look: [-400, 0, -800], fov: 55 }, wharf: { at: [230, -738], y: 5.5, look: [236, 4, -800], fov: 60 }, lagoon: { at: [170, -800], y: 9, look: [250, 1, -790], fov: 55 }, row47: { at: [20, -780], y: 7, look: [10, 2, -830], fov: 60 }, harbor: { at: [-60, -700], y: 30, look: [-130, 0, -960], fov: 50 }, pier45: { at: [-60, -900], y: 14, look: [-60, 5, -1060], fov: 50 }, hydepier: { at: [-150, -780], y: 9, look: [-230, 6, -920], fov: 55 }, bath: { at: [-390, -650], y: 9, look: [-388, 10, -545], fov: 50 }, p39: { at: [560, -640], y: 90, look: [760, 0, -960], fov: 55 }, muni: { at: [-560, -900], y: 9, look: [-600, 4, -980], fov: 55 }, balclutha: { at: [-322, -846], y: 9, look: [-262, 17, -917], fov: 60 }, eureka: { at: [-120, -960], y: 24, look: [-190, 5, -893], fov: 50 }, thayer: { at: [-229, -803], y: 8, look: [-187, 11, -843], fov: 60 }, hercules: { at: [-205, -985], y: 14, look: [-242, 5, -938], fov: 50 }, eppleton: { at: [-248, -835], y: 10, look: [-228, 4, -867], fov: 55 }, alma: { at: [-262, -1000], y: 8, look: [-292, 6, -982], fov: 55 }, liberty: { at: [250, -1130], y: 40, look: [130, 5, -1062], fov: 50 }, sub: { at: [330, -960], y: 14, look: [272, 3, -938], fov: 55 }, over: { at: [100, -420], y: 330, look: [0, 0, -900], fov: 60 } };
}
