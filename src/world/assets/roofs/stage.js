// Test stage: /stage.html?asset=roofs shows the houses of the first area with their roofs and nothing else, so that a page needs little room on the graphics card. &kinds: every model in rows instead, &lamps: below strings of lamps. &plain: the houses without this part. &town: the rest of the city's houses too. &far: nothing but the houses of the city as they look from far away, at every distance (above.js).
import { Houses } from '../../buildings/index.js';
import { unpack } from '../../pack.js';
import { marker } from '../../regions.js';
import { shopTable } from '../../buildings/shops.js';
import { Town } from '../../town/index.js';
import { KINDS, SORTS } from './kinds.js';
import { THING, bulbsOf } from './block.js';

const Q = new URLSearchParams(location.search);
export async function stage(sf, engine, open) {
  sf.views = { film1: { at: [-60, -64], y: 84, look: [-160, 55, -72], fov: 53 }, film2: { at: [-150, -72], y: 66, look: [-250, 48, -80], fov: 53 }, film3: { at: [-225, -78], y: 54, look: [-300, 46, -84], fov: 53 }, over: { at: [-294, -63], y: 66, look: [-420, 40, -92], fov: 55 }, down: { at: [-160, -60], y: 130, look: [-161, 40, -60.5], fov: 45 }, rows: { at: [0, 7], y: 2.6, look: [0, 0.5, -3], fov: 45 } };
  const city = async () => { const [land] = await fetch('/world/land.bin').then(r => r.arrayBuffer()).then(b => unpack(b, undefined, (it, k) => k === 'city')); sf.town = await new Town().build(engine, { ...land, a: land.data.city.array }); }; if (Q.has('far')) { await city(); sf.town.wide = () => 0; return; }
  if (Q.has('kinds')) { const R = await open(sf, engine), A = new Float32Array(KINDS.length * THING), rank = KINDS.map((_, i) => i).sort((p, q) => KINDS[p].sort - KINDS[q].sort), cuts = Array.from({ length: SORTS + 1 }, (_, k) => KINDS.filter(K => K.sort < k).length), b = { n: KINDS.length, n0: cuts[4], A, cuts, L: new Float32Array(0), nl: 0, straight: 0, ball: [0, 0, 0, 60], bulbs: new Float32Array(Q.has('lamps') ? [-8, -4, 0].flatMap(z => bulbsOf([-9, 2.6, z], [9, 2.6, z], 0.5, 0.1)) : []) }; KINDS.forEach((K, i) => { const x = (i % 12 - 5.5) * 1.9, z = 2 - Math.floor(i / 12) * 2.6; A.set([x, K.hung ? K.h + 0.7 : 0, z, 0, i, 1, 1, 1, (i * 0.618) % 1, parseInt((Array.isArray(K.dyes) ? K.dyes[i % K.dyes.length] : '#8a7a66').slice(1), 16), Q.has('lamps') && !K.glass ? 3.1 : 2.4, 0], rank.indexOf(i) * THING); }); R.place('test', [0, 0, 0, 60], {}, 1); R.look = () => {}; R.put({ p: R.places.get('test'), b }); return; }
  const [mark, { hero }, recs] = await Promise.all([marker(), shopTable(unpack), fetch('/world/buildings.bin').then(r => r.arrayBuffer()).then(unpack).then(b => b[0].list.filter(h => !h.gone))]); recs.forEach((h, i) => { if (hero.has(i)) h.shops = hero.get(i); mark(h); });
  sf.homes = await new Houses({ x: -160, z: -70, y: 70, zoom: 1 }).build(engine, recs); if (Q.has('town')) await city();
  if (!Q.has('plain')) await open(sf, engine);
}
