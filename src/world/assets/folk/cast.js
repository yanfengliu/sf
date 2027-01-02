// Loads everybody: one shared vertex buffer for all bodies at all levels, and lookup textures with what the shaders need to know about every point.
import * as THREE from 'three';
import { load, work } from '../../load.js';
import { KIND, WHO, WIDE } from './assemble.js';
import { Pictures } from './pictures.js';
import { release, spend } from '../../../engine/batch.js';
export { KIND };
export const data2 = (a, w, h, format, type, internal) => { const t = new THREE.DataTexture(a, w, h, format, type); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.unpackAlignment = 1; if (internal) t.internalFormat = internal; t.needsUpdate = true; return t; };

const gone = (...a) => spend(data2(...a)); // needed on the graphics card only

let lib = null; export const loadCast = engine => lib ??= open(engine);
async function open(engine) {
  const t0 = performance.now(), [D, cloth] = await Promise.all([load('folk/cast.bin', 'cast'), work('folds', {})]), { items, people, sheets, kit, points: np, vertices: nv, rows, sr, pt, bw, rg, mu, sh, I, UV, idx, who } = D, t1 = performance.now(); for (const p of people) p.it = items[p.k];
  const geo = new THREE.BufferGeometry(); { const a = new THREE.BufferAttribute(I, 4); a.gpuType = THREE.IntType; geo.setAttribute('aI', a); } geo.setAttribute('aUv', new THREE.BufferAttribute(UV, 2, true)); geo.setAttribute('position', new THREE.BufferAttribute(new Uint8Array(nv), 1)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6); release(geo);
  const F2 = new THREE.DataArrayTexture(cloth.data, cloth.size, cloth.size, 2); F2.format = THREE.RGBAFormat; F2.type = THREE.UnsignedByteType; F2.wrapS = F2.wrapT = THREE.RepeatWrapping; F2.minFilter = THREE.LinearMipmapLinearFilter; F2.magFilter = THREE.LinearFilter; F2.generateMipmaps = true; F2.anisotropy = 8; F2.needsUpdate = true;
  const L = { engine, items, people, geo, folds: F2, by: Object.fromEntries(people.map(p => [p.id, p])), points: np, wide: WIDE, tPt: gone(pt, WIDE, rows, THREE.RGBAFormat, THREE.FloatType), tBw: gone(bw, WIDE, rows, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI'), tRg: gone(rg, WIDE, rows, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI'), tMu: gone(mu, WIDE, rows, THREE.RGBAIntegerFormat, THREE.UnsignedIntType, 'RGBA32UI'), tSh: gone(sh, WIDE, sr, THREE.RGBAIntegerFormat, THREE.ByteType, 'RGBA8I'), things: Object.fromEntries(kit.map(t => [t.id, t])), tWho: data2(who, WHO, who.length / WHO / 4, THREE.RGBAFormat, THREE.FloatType) };
  // --- pictures: a small set for everybody, large ones for whoever is close
  const sheetSize = 128;
  L.few = { value: items.length * 2 }; /* where the layers of hair and gloss begin (uFew) */ const pic = L.pic = new Pictures(engine), N = items.length, F = N * 2, small = L.small = { C: pic.array(512, F + N, 'rgba', sheetSize), N: pic.array(512, F * 2, 'xy', sheetSize) }; L.big = details(pic, small); L.near = L.big.H.info.layers;
  // Everybody first wears a small version, two sheets for all; the bodies can take their places while those are still coming (L.dressed). sharpen() then fetches the real pictures.
  const t2 = performance.now(), busy = p => { const pump = setInterval(() => pic.flush(true), 6); return p.finally(() => clearInterval(pump)); }; L.dressed = busy(Promise.all([pic.sheet(small.C, sheets.C, F + N, sheetSize, 16), pic.sheet(small.N, sheets.N, F * 2, sheetSize, 16)])); for (const a of [small.C, small.N]) pic.least(a, Math.log2(a.info.size / sheetSize));
  L.sharpen = (now = false) => { L.sharp ??= load('folk/wear.bin', 'wear').then(async pics => { const of = (...k) => pics.flatMap(d => k.map(q => d[q])), jobs = [], t = performance.now(); pic.rush = true; jobs.push(pic.fill(small.C, 0, of('bodyC', 'headC')), pic.fill(small.N, 0, of('bodyN', 'headN')), pic.fill(small.N, F, of('bodyG', 'headG'))); for (let k = 0; k < N;) { if (!pics[k].hair) { k++; continue; } let e = k; while (e < N && pics[e].hair) e++; jobs.push(pic.fill(small.C, F + k, pics.slice(k, e).map(d => d.hair))); k = e; } try { await Promise.all(jobs); } finally { pic.rush = false; } for (const a of [small.C, small.N]) pic.least(a, 0); console.log(`[sf] folk: sharp after ${(performance.now() - t).toFixed(0)} ms`); }); return now ? busy(L.sharp) : L.sharp; }; pic.crew = 2;
  L.guests = []; L.invite = () => L.invited ??= import('./guests.js').then(m => m.invite(L)).catch(e => { L.invited = null; throw e; }); // people who only come when a film asks for them: afterwards L.by knows them by name
  L.slots = Array.from({ length: L.near }, () => ({ k: -1, on: 0, used: 0 })); console.log(`[sf] folk: ${N} people, ${(np / 1000).toFixed(0)}k points, ${(nv / 1000).toFixed(0)}k vertices, fetched and put together in ${(t1 - t0).toFixed(0)} ms, handed over ${(t2 - t1).toFixed(0)} ms`); return L;
}
// Each close slot still holds two large pictures of each kind. Make
// smaller groups so one arrival needn't clear all 28 layers at once.
// What counts for who is near are the dots somebody is drawn with: in the pictures of a film with 2160 lines people are as large at eight metres as on a screen at four, and heads and hands have to stand up to as much. How many times nearer somebody is in this sense. p.keen: made for a film, with painted hair that would not do at any size: so many times nearer still
export const lines = (draw, p) => draw.engine?.shutter || performance.now() - (draw.filmed ?? -1e9) < 60000 ? Math.min(2, Math.max(1, (draw.engine?.h ?? 0) / 1080)) * (p.keen ?? 1) : 1;
export const CLOSE = [2, 4, 4, 4], PLACES = CLOSE.reduce((s, n) => s + n, 0), WITHIN = 9, FILMED = 40; // PLACES: for how many bodies there are large pictures at a time; WITHIN: metres of an ordinary lens from which on they are asked for; FILMED: of how many bodies heads and hands of their own are kept during a film
// From where on large pictures come in. Where more bodies are near than there are places, that is at the first who has none: whoever has the last place has given up all of it by the time somebody else takes it, and nobody's clothes change from one picture to the next.
export function reaches(list) { const D = new Map(); for (const p of list) if (p.far < WITHIN && !(D.get(p.v.k) <= p.far)) D.set(p.v.k, p.far); return D.size > PLACES ? [...D.values()].sort((a, b) => a - b)[PLACES] : WITHIN; }
export function details(pic, small) {
  let first = 0;
  const groups = CLOSE.map(n => {
    const group = { first, end: first + n, C: pic.array(2048, n * 2, 'rgb', 0, small.C), N: pic.array(2048, n * 2, 'xy', 0, small.N) };
    first += n;
    return group;
  });
  return { groups, H: pic.array(1024, first, 'rgba', 0, small.C) };
}

// Large pictures for person k. Returns their layer and how far they have faded in, or null while they are on their way. What did not come is asked for again after ten seconds (L.torn: when it failed).
export const torn = (L, k, now) => now - (L.torn?.get(k) ?? -1e9) < 10;
export function closeUp(L, k, now, want) {
  const { groups, H } = L.big;
  if (!groups[0].started) L.pic.approach(groups[0], H);
  let s = L.slots.find(q => q.k === k); if (s) { if (want) s.used = now; return s.t0 === undefined ? null : s; } if (!want || torn(L, k, now) || (!L.rush && L.slots.some(q => q.busy))) return null; s = L.slots.reduce((a, b) => b.k < 0 && a.k >= 0 ? b : a.k < 0 ? a : b.used < a.used ? b : a); if (s.k >= 0 && now - s.used < .5) return null; if (s.busy) return null; const z = L.slots.indexOf(s), it = L.items[k] ?? L.guests[k - L.items.length].it; Object.assign(s, { k, z, used: now, t0: undefined, busy: true });
  const group = groups.find(g => z < g.end), layer = (z - group.first) * 2;
  L.pic.approach(group, H);
  // Reserve priority once, before network responses can change the order.
  const first = !L.outfitRequested; L.outfitRequested = true;
  const put = (a, layer, image) => L.pic.put(a, layer, image.array, first);
  load(`folk/${it.id}.big`).then(([{ data: d }]) => Promise.all([put(group.C, layer, d.bodyC), put(group.C, layer + 1, d.headC), put(group.N, layer, d.bodyN), put(group.N, layer + 1, d.headN), ...(d.hair ? [put(H, z, d.hair)] : [])])).then(() => { s.t0 = performance.now(); s.busy = false; }, e => { console.error('[sf] pictures of', it.id, e); (L.torn ??= new Map()).set(k, performance.now() / 1000); s.k = -1; s.busy = false; }); return null;
}
