// The zoo by itself: the real ground of its sheet with the plain ground round it, its waters, trees and buildings, under the real sky, without the houses of the city. A page of two or three gigabytes instead of ten. Development only.
//   /stage.html?asset=../../../regions/lake-merced/zoo/stage&still=1      &far | &near: only that version of the buildings   &only=savanna,lodge   &plain: no buildings   &view=…
import * as THREE from 'three';
import { load, picture, work } from '../../../src/world/load.js';
import { collect, plant } from '../../../src/world/regions.js';
import { heightIn } from '../../../src/world/heights.js';
import { roads as curbs, openFar } from '../../../src/world/city.js';
import { Terrain } from '../../../src/world/terrain.js';
import { Sheets } from '../../../src/world/ground/sheets.js';
import { Ponds } from '../../../src/world/ponds/index.js';
import { buildWater } from '../../../src/world/water.js';
import { Photos } from '../../../src/world/photos.js';
import { buildTrees, closeUp, treeModels } from '../../../src/world/assets/trees.js';
import { Context } from '../../../src/world/assets/landmarks/context.js';
import { Works } from '../../../src/world/assets/landmarks/stream.js';
import { spend, turns } from '../../../src/engine/batch.js';

const lens = (at, look, mm = 24) => ({ at: [at[0], at[2]], h: at[1], look, fov: 2 * Math.atan(18 * 9 / 16 / mm) * 180 / Math.PI });
export async function stage(sf, e) {
  const Q = new URLSearchParams(location.search), texture = (b, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { if (!b) return null; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return spend(t); };
  const models = treeModels(e), [land, [all], c, lakes, lee, [woods], soft] = await Promise.all([load('land.bin', 'land'), load('sheets/all.bin'), load('roads.bin', 'roads'), load('ponds.bin'), load('lee.bin').catch(() => null), load('trees.bin'), picture('soft.avif')]);
  turns(e); sf.photos = new Photos(e, texture); { const t = curbs.tSoft.value = texture(soft, { srgb: false, aniso: 1 }); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } { const south = all.data.south?.array; if (south) { c.edge.set(south, c.edge.length - south.length); c.H = c.edge.length / (2 * c.W); delete all.data.south; } const t = curbs.tRoads.value = spend(new THREE.DataTexture(c.edge, c.W, c.H, THREE.RGFormat, THREE.UnsignedByteType)); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
  openFar(all); sf.terrain = new Terrain(e, land); sf.water = buildWater(e); if (lee) sf.water.setShelter(lee); sf.ponds = new Ponds(e, sf.water, lakes); sf.sheets = new Sheets(e, sf.terrain, all.names.filter(n => n === 'C9'), sf.ponds);
  sf.coarse = (x, z) => heightIn(land.city, x, z); sf.groundAt = (x, z) => { const y = sf.sheets.at(x, z) ?? Math.max(0.95, heightIn(land.city, x, z)), o = sf.ponds.waters.at(x, z); return o && o.level > y ? o.level : y; };
  const eye = new THREE.Vector3(-7462, 12, 7750); e.camera.position.copy(eye); await sf.sheets.settle(eye, 1); await sf.ponds.open();
  const list = Q.has('plain') ? [] : (await collect('famous')).filter(r => r.region === 'lake-merced').flatMap(({ region, value }) => value.filter(q => q.at[1] < 7950 && (!Q.get('only') || Q.get('only').split(',').includes(q.id))).map(q => ({ ...q, region }))), ctx = new Context(e), works = ctx.works = new Works(ctx, list, args => work('landmark', args)); works.open = true; works.only = Q.has('far') ? 'far' : Q.has('near') ? 'near' : null;
  sf.dress = { landmarks: { ctx, works, settle: now => works.settle(now) } }; await models; sf.dress.trees = await buildTrees(e, await plant(woods, sf.coarse, sf.groundAt), { groundAt: sf.groundAt, coarse: sf.coarse, paved: () => false }); await closeUp(sf, false).catch(err => console.warn('[sf] leaves', err)); await works.settle();
  const live = Q.has('bare') ? null : await (await import('./live.js')).open(sf, false); if (sf.zoo?.field) sf.zoo.field.live = 1; sf.tick = (dt, clock) => live?.(dt, clock);
  sf.cinema = async () => sf.film ??= new (await import('../../../src/app/film/index.js')).Film(sf); sf.whole = Promise.resolve();
  const A = [-7466.8, 7745.6], up = (x, z, h) => sf.groundAt(x, z) + h, see = (x, z, h, lx, lz, lh, mm) => lens([x, h, z], [lx, up(lx, lz, lh), lz], mm);
  sf.views = {
    shot0: see(-7457.8, 7755.2, 2.6, -7467.3, 7723, 1.6), shot1: see(-7459.9, 7753.6, 2.6, -7467.4, 7721.5, 1.6), shot2: see(-7462, 7752, 2.6, -7467.6, 7720, 1.6), ground: see(-7459.9, 7753.6, 1.7, -7462.5, 7747.5, 0, 35), pool: see(-7478, 7727, 1.7, -7481, 7711, 0.6, 28), deck: see(-7484, 7703.5, 1.65, -7470, 7740, 1, 24), lodge: see(-7459, 7728, 1.7, -7440, 7718, 3, 24), barn: see(-7512, 7694, 1.7, -7532, 7690, 2.5, 24), viewpoint: see(-7441, 7751, 1.65, -7466, 7741, 1.5, 24), north: see(-7488, 7668, 1.7, -7480, 7694, 0.5, 24),
    above: { at: [-7440, 7790], y: 62, look: [-7480, 6, 7718], fov: 55 }, plan: { at: [-7485, 7720.5], y: 190, look: [-7485, 6, 7720], fov: 42 }, animal: see(A[0] + 9, A[1] + 9, 1.7, A[0], A[1], 2.3, 35),
  };
}
