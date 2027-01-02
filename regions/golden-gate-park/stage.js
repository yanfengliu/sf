// The Music Concourse by itself: the real ground of its sheet with the plain ground round it, its trees and buildings, under the real sky, without the houses, people and things of the city. A page of two or three gigabytes instead of ten. Development only. After regions/lake-merced/zoo/stage.js.
//   /stage.html?asset=../../../regions/golden-gate-park/stage&still=1      &far | &near: only that version of the buildings   &only=de-young,academy   &plain: no buildings   &bare: no trees   &view=…
import * as THREE from 'three';
import { load, picture, work } from '../../src/world/load.js';
import { collect, plant } from '../../src/world/regions.js';
import { heightIn } from '../../src/world/heights.js';
import { roads as curbs, openFar } from '../../src/world/city.js';
import { Terrain } from '../../src/world/terrain.js';
import { Sheets } from '../../src/world/ground/sheets.js';
import { Ponds } from '../../src/world/ponds/index.js';
import { buildWater } from '../../src/world/water.js';
import { Photos } from '../../src/world/photos.js';
import { buildTrees, closeUp, treeModels } from '../../src/world/assets/trees.js';
import { Context } from '../../src/world/assets/landmarks/context.js';
import { Works } from '../../src/world/assets/landmarks/stream.js';
import { spend, turns } from '../../src/engine/batch.js';
import { MID, spot } from './concourse.plan.js';

const SHEET = 'F6', NEAR = 330; // the sheet that holds all of it; how far from its middle buildings are shown, metres
export async function stage(sf, e) {
  const Q = new URLSearchParams(location.search), texture = (b, { srgb = true, aniso = 16, wrap = THREE.ClampToEdgeWrapping } = {}) => { if (!b) return null; const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = aniso; t.wrapS = t.wrapT = wrap; t.needsUpdate = true; return spend(t); };
  const models = Q.has('bare') ? null : treeModels(e), [land, [all], c, lakes, lee, woods, soft] = await Promise.all([load('land.bin', 'land'), load('sheets/all.bin'), load('roads.bin', 'roads'), load('ponds.bin'), load('lee.bin').catch(() => null), load('trees.bin'), picture('soft.avif')]);
  turns(e); sf.photos = new Photos(e, texture); { const t = curbs.tSoft.value = texture(soft, { srgb: false, aniso: 1 }); t.format = THREE.RedFormat; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } { const south = all.data.south?.array; if (south) { c.edge.set(south, c.edge.length - south.length); c.H = c.edge.length / (2 * c.W); delete all.data.south; } const t = curbs.tRoads.value = spend(new THREE.DataTexture(c.edge, c.W, c.H, THREE.RGFormat, THREE.UnsignedByteType)); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; }
  openFar(all); sf.terrain = new Terrain(e, land); sf.water = buildWater(e); if (lee) sf.water.setShelter(lee); sf.ponds = new Ponds(e, sf.water, lakes); sf.sheets = new Sheets(e, sf.terrain, all.names.filter(n => n === SHEET), sf.ponds);
  sf.coarse = (x, z) => heightIn(land.city, x, z); sf.groundAt = (x, z) => { const y = sf.sheets.at(x, z) ?? Math.max(0.95, heightIn(land.city, x, z)), o = sf.ponds.waters.at(x, z); return o && o.level > y ? o.level : y; };
  const eye = new THREE.Vector3(MID[0] - 74, 74, MID[1] + 20); e.camera.position.copy(eye); await sf.sheets.settle(eye, 1); await sf.ponds.open();
  const only = Q.get('only')?.split(','), list = Q.has('plain') ? [] : (await collect('famous')).filter(r => r.region === 'golden-gate-park').flatMap(({ region, value }) => value.filter(q => only ? only.includes(q.id) : Math.hypot(q.at[0] - MID[0], q.at[1] - MID[1]) < NEAR).map(q => ({ ...q, region }))), ctx = new Context(e), works = ctx.works = new Works(ctx, list, args => work('landmark', args)); works.open = true; works.only = Q.has('far') ? 'far' : Q.has('near') ? 'near' : null;
  sf.dress = { landmarks: { ctx, works, settle: now => works.settle(now) } };
  if (models) { await models; sf.dress.trees = await buildTrees(e, await plant(Array.isArray(woods) ? woods.find(d => d.name === 'trees') : woods, sf.coarse, sf.groundAt), { groundAt: sf.groundAt, coarse: sf.coarse, paved: () => false }); await closeUp(sf, false).catch(err => console.warn('[sf] leaves', err)); } await works.settle();
  sf.cinema = async () => sf.film ??= new (await import('../../src/app/film/index.js')).Film(sf); sf.whole = Promise.resolve();
  const see = (a, h, b, lh, mm) => { const [x, z] = spot(...a), [u, w] = spot(...b); return { at: [x, z], h: sf.groundAt(x, z) + h, look: [u, sf.groundAt(u, w) + lh, w], fov: 2 * Math.atan(18 * 9 / 16 / mm) * 180 / Math.PI }; };
  sf.views = {
    walk: see([-72, -45], 1.6, [-20, -45], 1.2, 28), rows: see([-80, -20], 1.6, [0, -24], 2, 28), steps: see([-50, -44], 1.6, [-50, -56], 0.6, 28), axis: see([-62, 0], 1.6, [0, 0], 2, 28), promenade: see([-74, -60.5], 1.6, [-20, -60.5], 1.2, 28), sand: see([-60, -24], 1.5, [-57, -20], 0, 35),
    above: { at: spot(-70, 90), y: 190, look: [MID[0], 72, MID[1] - 20], fov: 55 }, plan: { at: [MID[0], MID[1] + 0.5], y: 420, look: [MID[0], 72, MID[1]], fov: 42 },
  };
}
