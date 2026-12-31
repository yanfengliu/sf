// The level of a car for a lens inside it: body with its windows open or shut, cabin, steering wheel. A helper builds it the first time it is asked for, and then it is kept.
//   const c = await closeCar('ev', { fl: 1, fr: 1 })   which panes are down and how far, 0 to 1 (fl, fr, rl, rr)  ->  { body, glass, inside, seat (of whoever drives), wheel, belts, strap, mat, soft, rim: { at, tilt }, tris, ms }
import * as THREE from 'three';
import { rects } from '../../decals.js';
import { whole } from '../../flat.js';
import { lettering } from './parts.js';
import { closeMaterial } from './close.js';

let helper = null, last = 0; const sheets = new Map(), open = new Map(), kept = new Map();
const ask = (job, args) => new Promise((ok, no) => { if (!helper) { helper = new Worker(new URL('./close.worker.js', import.meta.url), { type: 'module' }); helper.onmessage = ({ data: { id, r, error } }) => { const q = open.get(id); open.delete(id); if (error) q.no(new Error(error)); else q.ok(r); }; helper.onerror = e => { for (const q of open.values()) q.no(new Error('close.worker.js: ' + e.message)); open.clear(); }; } open.set(++last, { ok, no }); helper.postMessage({ id: last, job, args }); });
export const closeSheet = (number = 0) => sheets.get(number) ?? sheets.set(number, ask('sheet', { number }).then(bitmap => { const t = new THREE.Texture(bitmap); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t; })).get(number);
// Bodies of the crowd for the straps they wear (belts.js), by their names.
const bodies = new Map(); export async function skins(ids) { const miss = [...new Set(ids)].filter(k => !bodies.has(k)); if (miss.length) { const p = ask('skins', { ids: miss }); for (const k of miss) bodies.set(k, p.then(r => r[k])); } return Object.fromEntries(await Promise.all(ids.map(async k => [k, await bodies.get(k)]))); }
// The same of a cable car (cablecar/cab.js): { body, inside, shaft, latch, pawl, mat, tris, ms }. Its lettering has to be there already: cableCarModel() draws it.
export function closeCab(number) { const key = 'cab' + number; if (!kept.has(key)) kept.set(key, Promise.all([ask('cab', { number, rects: rects(/^cc-/) }), closeSheet(number)]).then(([c, t]) => ({ ...c, ...Object.fromEntries(['body', 'inside', 'shaft', 'latch', 'pawl', 'gripman', 'conductor'].map(k => [k, whole(c[k])])), mat: closeMaterial(t) }))); return kept.get(key); }
export function closeCar(name, down = {}) {
  const D = Object.fromEntries(['fl', 'fr', 'rl', 'rr'].map(k => [k, Math.round(Math.min(1, Math.max(0, down[k] ?? 0)) * 20) / 20])), key = name + Object.values(D).join(); if (!kept.has(key)) { lettering(); kept.set(key, Promise.all([ask('car', { name, rects: rects(/^car-plates/), down: D }), closeSheet()]).then(([c, t]) => ({ ...c, body: whole(c.body), glass: whole(c.glass), inside: whole(c.inside), seat: whole(c.seat), wheel: whole(c.wheel), tyre: whole(c.tyre), belts: Object.fromEntries(Object.entries(c.belts).map(([k, h]) => [k, { ...h, worn: whole(h.worn), idle: whole(h.idle) }])), mat: closeMaterial(t), soft: closeMaterial(t, true) }))); } return kept.get(key);
}
