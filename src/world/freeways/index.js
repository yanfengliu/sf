import * as THREE from 'three';
import { TURN, Tiles, release, softened, turns } from '../../engine/batch.js';
import { trickle } from '../../engine/trickle.js';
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
// T: sends the arrays bit by bit; the promises that they have arrived go to `sent`.
function geometry(o, T, sent) { const g = new THREE.BufferGeometry(), put = (a, size, normalized, index) => { if (!T) return new THREE.BufferAttribute(a, size, normalized); const [q, there] = T.buffer(a, { size, normalized, index }); sent.push(there); return q; }; for (const [k, size] of Object.entries(TYPE)) if (o[k]) g.setAttribute(k, put(o[k], size, k === 'normal', false)); g.setIndex(put(o.index, 1, false, true)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 2e4); return { geo: T ? g : release(g), start: o.start, count: o.count }; }
// The helper needs nothing but the recipe, so the page may start it (grow) long before the ground stands.
let growing = null;
export function grow() {
  if (growing) return growing;
  const task = growing = new Promise((ok, no) => {
    const t0 = performance.now();
    let w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
    const finish = (error, data) => {
      if (!w) return;
      w.terminate(); w = null;
      if (error) no(error); else ok({ ...data, took: Math.round(performance.now() - t0) });
    };
    w.onerror = e => { e.preventDefault(); finish(new Error('freeways: ' + (e.message || 'worker failed'))); };
    w.onmessageerror = () => finish(new Error('freeways: unreadable reply'));
    w.onmessage = ({ data }) => finish(data?.G && data.items ? null : new Error(data?.error || 'freeways: incomplete reply'), data);
    try { w.postMessage({ url: new URL('world/freeways.bin', document.baseURI).href }); }
    catch (e) { finish(e); }
  });
  // The page may ask ahead. Share a successful reply with buildFreeways
  // but let it try again if the earlier request has already failed.
  task.catch(() => { if (growing === task) growing = null; });
  return task;
}
// stands: a promise, given if the first picture does without the freeways. Until it resolves nothing goes to the graphics card, and then everything dissolves into view at the same time.
export function buildFreeways(engine, { stands = null } = {}) {
  const F = { recipe: null, stats: {}, meshes: {}, hole: { FREE_HOLE, freeHoles } }; engine.decks = 0; // how much of them is to be seen: whoever drives up there waits for it (life/fleet.js)
  F.ready = grow().then(async ({ G, items, took }) => {
    growing = null; F.stats.grown = took;
    F.recipe = open(items); await stands; const T = stands && trickle(engine), sent = [], sign = signMaterial(G.signs), deck = deckMaterial(engine, G.table, sign.words), part = partMaterial(engine), wire = wireMaterial(), parts = [['deck', deck], ['edge', part], ['under', part], ['girder', part], ['column', part], ['end', part], ['tube', part], ['foot', part], ['gear', sign], ['wire', wire]].filter(([k]) => G[k]?.index.length).map(([k, mat]) => [k, mat, G[k], geometry(G[k], T, sent)]);
    // The shaders for dissolving into view are asked for together with the others, not after them: the driver would do them last of all. The page that records the list of shaders needs them too.
    const soften = T || globalThis.sf?.shaders ? [deck, part, sign, wire].map(softened) : []; await Promise.all([compiled(engine.r, deck.main, deck.shadow, part.main, part.shadow, sign.main, sign.shadow, wire.main, ...soften.flatMap((m, i) => i < 3 ? [m.main, m.shadow] : [m.main])), ...sent]);
    for (const [k, mat, o, geo] of parts) { F.stats[k] = { points: o.position.length / 3, triangles: o.index.length / 3, pieces: o.start.length }; F.meshes[k] = new Tiles(engine, mat, geo, o.ball, { name: `freeway-${k}`, order: k === 'wire' ? 2 : 1, shadow: k !== 'wire', fixedBounds: true, blend: !!T, show: T ? new Uint8Array(o.start.length) : null }); }
    const soft = T ? Object.values(F.meshes) : [], show = T ? { value: 0 } : null; await Promise.all(soft.map(t => turns(engine).hurry(t.soft)));
    // Pipes, posts and tubes: ribbons with their exact share of a pixel while they are thin, tubes from near.
    const lines = [addLines(engine, G.rods, { chunk: 300, order: 0, show }), addLines(engine, G.bars, { chunk: 300, order: 0, round: false, show })]; F.stats.rods = G.rods.n + G.bars.n; watch(engine, lines, sign, show, within(F.recipe));
    // The lamps for the city's list of lights (things/lamps.js): kind, place of the light over the deck below it, where its arm points.
    { const P = G.lights.posts, posts = []; for (let i = 0; i < P.length; i += 5) posts.push([`freeway_${Math.max(9, Math.min(13, P[i + 4]))}`, P[i], P[i + 1], P[i + 2], P[i + 3]]); for (let i = 0; i < G.lights.masts.length; i += 3) posts.push(['freeway_mast', ...G.lights.masts.subarray(i, i + 3), 0]); F.lights = { posts }; F.stats.lamps = posts.length; }
    reveal(soft, G.hole);
    F.stats.holes = G.hole.n; F.stats.ready = Math.round(performance.now()); return F;
  });
  return F;
}

// Keep the permanent camera callback separate from the worker's geometry.
// Its arrays can be collected as soon as their upload has finished.
function watch(engine, lines, sign, show, deep) {
  let then = 0;
  (engine.sets ??= []).push({ main: cam => { { const now = performance.now(), k = clamp01((deep(cam.position.x, cam.position.y, cam.position.z) + 5) / 38), to = k * k * (3 - 2 * k); eyes.uInside.value += (to - eyes.uInside.value) * (1 - Math.exp(-Math.min(400, now - then) / 420)); then = now; } /* eyes that get used to the dark */ sign.uPxM.value = cam.projectionMatrix.elements[5] * 0.5 * engine.h; sign.uHour.value = globalThis.sf?.time ?? 10.4; for (const l of lines) updateLines(l, cam, engine.h, engine); }, shadow() {}, flush() { if (show && show.value < 1) show.value = engine.first ? 1 : Math.min(1, show.value + (engine.dt || 0) / TURN); engine.decks = show ? show.value : 1; } });
}
// The ground makes room once the decks are there in full.
function reveal(soft, hole) {
  let left = soft.reduce((n, t) => n + t.n, 0);
  if (!left) return openHoles(hole);
  const done = () => { if (!--left) openHoles(hole); };
  for (const t of soft) for (let i = 0; i < t.n; i++) t.turn(i, true, done);
}
