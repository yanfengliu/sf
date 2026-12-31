// The level of a car for a lens inside it: body with its windows open or shut, cabin, steering wheel. A helper builds it the first time it is asked for, and then it is kept until forget().
//   const c = await closeCar('ev', { fl: 1, fr: 1 })   which panes are down and how far, 0 to 1 (fl, fr, rl, rr); a third argument: the places of small children, ['backR']  ->  { body, glass, inside, seat (of whoever drives), wheel, belts, kids (seats for children behind), bag (for an empty seat beside whoever drives), strap, mat, soft, rim: { at, tilt }, tris, ms }
//   forget()    gives models, sheets and the materials that wear them back when a film has closed; the shaders stay (staged.js keeps a material without pictures for each). Whoever asks again waits until they are built anew, two to three seconds for a vehicle
import * as THREE from 'three';
import { rects } from '../../decals.js';
import { whole } from '../../flat.js';
import { lettering } from './parts.js';
import { closeMaterial } from './close.js';

const REST = 60000; // after a minute without work the helper ends
// One helper for all. If it breaks down, or its script does not load, it is forgotten, and the next who asks starts another.
let helper = null, last = 0, end = 0; const open = new Map(), sheets = new Map(), bodies = new Map(), kept = new Map();
const gone = e => { clearTimeout(end); helper?.terminate(); helper = null; const L = [...open.values()]; open.clear(); for (const q of L) q.no(e); };
const ask = (job, args) => new Promise((ok, no) => {
  if (!helper) { const w = helper = new Worker(new URL('./close.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data: { id, r, error } }) => { const q = open.get(id); open.delete(id); if (!open.size) { clearTimeout(end); end = setTimeout(gone, REST); } if (error) q?.no(new Error(error)); else q?.ok(r); }; w.onerror = e => { if (helper === w) gone(new Error('close.worker.js: ' + (e.message || 'it did not load'))); }; }
  clearTimeout(end); open.set(++last, { ok, no }); helper.postMessage({ id: last, job, args });
});
// What is asked for is made once and kept. What has failed is forgotten: the next who asks tries afresh.
const keep = (M, k, make) => { if (!M.has(k)) { const p = make(); M.set(k, p); p.catch(() => { if (M.get(k) === p) M.delete(k); }); } return M.get(k); };
export const closeSheet = (number = 0) => keep(sheets, number, () => ask('sheet', { number }).then(bitmap => { const t = new THREE.Texture(bitmap); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; }));
// A bag from the market that stands on a bench of the cable car (tote.js).
export const closeBag = () => keep(kept, 'bag', () => ask('bag', {}).then(whole));
// Bodies of the crowd for the straps they wear (belts.js), by their names.
export async function skins(ids) { const miss = [...new Set(ids)].filter(k => !bodies.has(k)); if (miss.length) { const p = ask('skins', { ids: miss }); for (const k of miss) keep(bodies, k, () => p.then(r => r[k])); } return Object.fromEntries(await Promise.all(ids.map(async k => [k, await bodies.get(k)]))); }
// The same of a cable car (cablecar/cab.js): { body, inside, shaft, latch, pawl, mat, tris, ms }. Its lettering has to be there already: cableCarModel() draws it.
export const closeCab = number => keep(kept, 'cab' + number, () => Promise.all([ask('cab', { number, rects: rects(/^cc-/) }), closeSheet(number)]).then(([c, t]) => ({ ...c, ...Object.fromEntries(['body', 'inside', 'shaft', 'latch', 'pawl', 'gripman', 'conductor'].map(k => [k, whole(c[k])])), mat: closeMaterial(t) })));
export function closeCar(name, down = {}, small = []) {
  const D = Object.fromEntries(['fl', 'fr', 'rl', 'rr'].map(k => [k, Math.round(Math.min(1, Math.max(0, down[k] ?? 0)) * 20) / 20])), key = [name, ...Object.values(D), ...small].join(); return keep(kept, key, () => { lettering(); return Promise.all([ask('car', { name, rects: rects(/^car-plates/), down: D, small }), closeSheet()]).then(([c, t]) => ({ ...c, body: whole(c.body), glass: whole(c.glass), inside: whole(c.inside), seat: whole(c.seat), bag: whole(c.bag), wheel: whole(c.wheel), tyre: whole(c.tyre), belts: Object.fromEntries(Object.entries(c.belts).map(([k, h]) => [k, { ...h, worn: whole(h.worn), idle: whole(h.idle) }])), kids: Object.fromEntries(Object.entries(c.kids).map(([k, h]) => [k, { ...h, geo: whole(h.geo) }])), mat: closeMaterial(t), soft: closeMaterial(t, true) })); });
}
// What the graphics card holds of a model: its geometry, its sheets and what three keeps for a material as long as nobody gives it back, the sheet with it. Something that still stands there is not harmed, it is sent to the card again.
const release = v => { if (v?.isBufferGeometry || v?.isTexture || v?.isMaterial) v.dispose(); else if (v && typeof v === 'object' && !ArrayBuffer.isView(v)) for (const q of Object.values(v)) release(q); };
export function forget() { for (const p of [...kept.values(), ...sheets.values()]) p.then(release, () => {}); for (const M of [kept, sheets, bodies]) M.clear(); if (!open.size) gone(); }
