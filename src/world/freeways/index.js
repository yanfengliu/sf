import * as THREE from 'three';
import { Tiles, release } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { open } from './recipe.js';
import { deckMaterial } from './deck.js';
import { partMaterial } from './parts.js';
import { signMaterial } from './signs.js';
import { wireMaterial } from './wire.js';
import { FREE_HOLE, freeHoles, openHoles } from './hole.js';
import { eyes } from './inside.js';
import { within } from './tube.js';
import { addLines, updateLines } from '../assets/landmarks/lines.js';

// Freeways, ramps, viaducts, overpasses and elevated tracks of the whole city: about 140 km of road from a recipe of a third of a megabyte (tools/bake/freeways.mjs).
// All of it is grown once by a helper and stays on the graphics card in full detail, so nothing ever changes with distance.
const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v, TYPE = { position: 3, normal: 4, aRoad: 3, aUv: 2, aTag: 4 };
function geometry(o) { const g = new THREE.BufferGeometry(); for (const [k, size] of Object.entries(TYPE)) if (o[k]) g.setAttribute(k, new THREE.BufferAttribute(o[k], size, k === 'normal')); g.setIndex(new THREE.BufferAttribute(o.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e4); return { geo: release(g), start: o.start, count: o.count }; }
// The helper needs nothing but the recipe, so the page may start it (grow) long before the ground stands.
let growing = null; export const grow = () => growing ??= new Promise((ok, no) => { const t0 = performance.now(), w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.onerror = e => no(new Error('freeways: ' + e.message)); w.onmessage = ({ data }) => { w.terminate(); if (data.error) no(new Error(data.error)); else ok({ ...data, took: Math.round(performance.now() - t0) }); }; w.postMessage({ url: new URL('world/freeways.bin', document.baseURI).href }); });
export function buildFreeways(engine) {
  const F = { recipe: null, stats: {}, meshes: {}, hole: { FREE_HOLE, freeHoles } };
  F.ready = grow().then(async ({ G, items, took }) => {
    growing = null; F.stats.grown = took;
    F.recipe = open(items); const sign = signMaterial(G.signs), deck = deckMaterial(engine, G.table, sign.words), part = partMaterial(engine), wire = wireMaterial(); await compiled(engine.r, deck.main, deck.shadow, part.main, part.shadow, sign.main, sign.shadow, wire.main);
    for (const [k, mat] of [['deck', deck], ['edge', part], ['under', part], ['girder', part], ['column', part], ['end', part], ['tube', part], ['foot', part], ['gear', sign], ['wire', wire]]) { const o = G[k]; if (!o?.index.length) continue; F.stats[k] = { points: o.position.length / 3, triangles: o.index.length / 3, pieces: o.start.length }; F.meshes[k] = new Tiles(engine, mat, geometry(o), o.ball, { name: `freeway-${k}`, order: k === 'wire' ? 2 : 1, shadow: k !== 'wire' }); }
    // Pipes, posts and tubes: ribbons with their exact share of a pixel while they are thin, tubes from near.
    const lines = [addLines(engine, G.rods, { chunk: 300, order: 0 }), addLines(engine, G.bars, { chunk: 300, order: 0, round: false })]; F.stats.rods = G.rods.n + G.bars.n; const deep = within(F.recipe); let then = 0; (engine.sets ??= []).push({ main: cam => { { const now = performance.now(), k = clamp01((deep(cam.position.x, cam.position.y, cam.position.z) + 5) / 38), to = k * k * (3 - 2 * k); eyes.uInside.value += (to - eyes.uInside.value) * (1 - Math.exp(-Math.min(400, now - then) / 420)); then = now; } /* eyes that get used to the dark */ sign.uPxM.value = cam.projectionMatrix.elements[5] * 0.5 * engine.h; sign.uHour.value = globalThis.sf?.time ?? 10.4; for (const l of lines) updateLines(l, cam, engine.h, engine); }, shadow() {}, flush() {} });
    // The lamps for the city's list of lights (things/lamps.js): kind, place of the light over the deck below it, where its arm points.
    { const P = G.lights.posts, posts = []; for (let i = 0; i < P.length; i += 5) posts.push([`freeway_${Math.max(9, Math.min(13, P[i + 4]))}`, P[i], P[i + 1], P[i + 2], P[i + 3]]); for (let i = 0; i < G.lights.masts.length; i += 3) posts.push(['freeway_mast', ...G.lights.masts.subarray(i, i + 3), 0]); F.lights = { posts }; F.stats.lamps = posts.length; }
    openHoles(G.hole); F.stats.holes = G.hole.n; F.stats.ready = Math.round(performance.now()); return F;
  });
  return F;
}
