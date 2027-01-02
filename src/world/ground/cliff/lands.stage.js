// Lands End without the city: the cliffs, the ruins of the Sutro Baths with their pool, the Cliff House and the breaking sea, to work on them: /stage.html?asset=../ground/cliff/lands.stage&bare&still=1. Development only.
// &rock: only the cliffs and the sea, for a quick look.
import * as THREE from 'three';
import { spend } from '../../../engine/batch.js';
import { buildWater } from '../../water.js';
import { Context } from '../../assets/landmarks/context.js';
import { Works } from '../../assets/landmarks/stream.js';
import { load, picture, work } from '../../load.js';
import { collect } from '../../regions.js';
import { treeModels } from '../../assets/trees.js';
import { PLACES, SEA } from './place.js';
import { Cliff } from './index.js';
import { AllBreakers } from '../breakers/index.js';

// The plain sea has to stay away from the breaking one. The server of a page may still show water.js without the two lines for it: then they are put in here.
function room(e) { const m = e.sea.mat.main, u = e.sea.u; if (u.uField) return; u.uField = m.uniforms.uField = { value: new THREE.Vector4(1e7, 1e7, -1e7, -1e7) }; m.fragmentShader = m.fragmentShader.replace('void main() {\n        if (freeHole(vWorld.xz)) discard;', 'uniform vec4 uField; void main() {\n        if (vWorld.x > uField.x && vWorld.z > uField.y && vWorld.x < uField.z && vWorld.z < uField.w) discard; if (freeHole(vWorld.xz)) discard;'); if (!m.fragmentShader.includes('uField')) console.error('[sf] no room in the plain sea'); }

export async function stage(sf, e) {
  const Q = new URLSearchParams(location.search); e.finish ??= () => {}; sf.water = buildWater(e); room(e); sf.water.setShelter(await load('lee.bin')); await treeModels(e, ['brush']);
  if (Q.has('rock')) { const c = sf.cliff = new Cliff(e, PLACES.lands), b = sf.breakers = new AllBreakers(e), eye = new THREE.Vector3(-8320, 10, 2480); await Promise.all([c.settle(eye), b.settle(eye)]); sf.groundAt = (x, z) => Math.max(SEA, c.height(x, z) ?? SEA); }
  else {
    const [{ roads: curbs, openFar }, { Photos }, { Terrain }, { Sheets }, { Ponds }, { buildStreets }] = await Promise.all([import('../../city.js'), import('../../photos.js'), import('../../terrain.js'), import('../sheets.js'), import('../../ponds/index.js'), import('../../streets.js')]);
    const texture = (b, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { if (!b) return null; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return spend(t); };
    sf.photos = new Photos(e, texture); const [land, streets, [{ lines }], [tone], [all], c, soft, ponds, ...maps] = await Promise.all([load('land.bin', 'land'), load('streets.bin', 'streets'), load('lines.bin'), load('tone.bin'), load('sheets/all.bin'), load('roads.bin', 'roads'), picture('soft.avif'), load('ponds.bin'), ...['ground-road.webp', 'ground-walk.webp', 'ground-kind.webp'].map(n => picture(n))]); await sf.photos.opened;
    { const t = curbs.tSoft.value = texture(soft, { srgb: false, aniso: 1 }); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } { const south = all.data.south?.array; if (south) { c.edge.set(south, c.edge.length - south.length); c.H = c.edge.length / (2 * c.W); delete all.data.south; } const t = curbs.tRoads.value = new THREE.DataTexture(c.edge, c.W, c.H, THREE.RGFormat, THREE.UnsignedByteType); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
    sf.streets = buildStreets(e, streets, lines, tone, maps.map((b, i) => texture(b, { srgb: false, aniso: i < 2 ? 8 : 4 }))); openFar(all); sf.terrain = new Terrain(e, land); sf.ponds = new Ponds(e, sf.water, ponds); sf.sheets = new Sheets(e, sf.terrain, all.names.filter(n => n === 'B5'), sf.ponds); await sf.ponds.open(); await sf.sheets.settle(new THREE.Vector3(-8320, 10, 2480)); sf.cliff = sf.terrain.cliff; sf.breakers = sf.terrain.breakers; sf.groundAt = (x, z) => Math.max(SEA, sf.sheets.at(x, z) ?? SEA);
  }
  const list = (await collect('famous')).filter(r => r.region === 'lands-end' || r.region === 'richmond').flatMap(({ region, value }) => value.filter(q => region === 'lands-end' || /cliff/.test(q.id)).map(q => ({ ...q, region }))), ctx = new Context(e), works = ctx.works = new Works(ctx, list, args => work('landmark', args)); works.open = true; sf.dress = { landmarks: { ctx, works, settle: now => works.settle(now) } }; await works.settle();
  sf.views = { way: { at: [-8331, 2509], y: 11.2, look: [-8338, 7.2, 2409], fov: 47.45 } };
}
