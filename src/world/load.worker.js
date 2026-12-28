// A helper off the main thread. { id, name, job }: fetches a file of public/world, unpacks it and gets it ready for the graphics card. { id, job, args }: builds a model (models.js). Out: { id, out } or { id, error }.
import { unpack } from './pack.js';
import { GROUND, raster, relief } from './heights.js';
import { ground, houses } from './shores.js';
import { HERO, EXT, STREETS } from './places.js';
import { distances } from './clear.js';
import { assemble, wear } from './assets/folk/assemble.js';
import { grow } from './ground/grow.js'; import { apart } from './ground/apart.js';
import { Lay } from './ground/lay.js';
import { lotsOf } from './ground/home.js';
import { panels } from './ground/fences.js';
import { banks, growing } from './ground/yards.js';
import { coats, slabs, within } from './ground/outlines.js';
import { boxOf } from './sheets.js';
import { ponds } from './ponds/list.js';
import { sink, surfaces } from './ponds/mesh.js';
import { growReeds, marsh } from './ponds/belts.js';

// Leave room for the southern streets so the page can fill those rows
// without copying the whole map. Older packs are interleaved below.
const curb = {
  first: 'd', grid: 'w', key: Symbol('edge'),
  allocate: it => new Uint8Array(it.W * Math.max(it.H, STREETS.farH / it.res) * 2)
};
const plain = o => Object.fromEntries(Object.entries(o.data).map(([k, v]) => [k, v.array]));
// What lies between the houses of a sheet (yard.bin), and its ground in buckets for asking heights.
function yards(y, G, box, softs = [], bare = []) { const { P, I, K, N, x0, z0, cell, W, H, first, list } = G; return { yard: y ? { id: y.id, tone: y.tone, hard: y.hard, soft: y.soft } : null, turf: sown(y ? banks(growing(y, box), y, G, box) : null, softs, box), coats: y ? coats(y, box).concat(bare) : null, fences: y ? panels(y, G, box) : null, lay: { P, I, K, N, x0, z0, cell, W, H, first, list } }; }
// The same for lawns and beds laid by hand, whatever the map says about the place.
function sown(turf, softs, [x0, z0, x1, z1]) { const w = x1 - x0, h = z1 - z0; for (const c of softs) for (let z = Math.max(0, Math.floor(c.z0 - z0)); z < Math.min(h, c.z1 - z0); z++) for (let x = Math.max(0, Math.floor(c.x0 - x0)); x < Math.min(w, c.x1 - x0); x++) if ([[0.5, 0.5], [0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9]].some(([u, v]) => within(c, x0 + x + u, z0 + z + v))) { turf ??= new Uint8Array(Math.ceil(w * h / 8)); const k = z * w + x; turf[k >> 3] |= 1 << (k & 7); } return turf; }
let lakes = null; // every lake and pond, once asked for
const JOBS = {
  plain: items => items,
  // Heights of the whole city, with slopes and the limits of every patch; `near` is the finer survey around Lombard and Hyde. The ground that is drawn dips under the lakes; the heights by which trees and houses stand do not.
  async land([l, n]) { const grid = ({ x0, z0, res, W, H, k, b }, a) => ({ x0, z0, res, W, H, k, b, a }), city = grid(l, l.data.city.array); const R = relief(city); await fetched('ponds.bin').then(p => sink(R.F, city, ponds(p)), () => {}); return { city, near: grid(n, n.data.near.array), hole: { ...l.hole, a: l.data.hole.array.map(v => v * 255) }, relief: R }; },
  // The surface of every lake and pond.
  ponds: surfaces,
  reeds: items => growReeds(ponds(items)),
  // Distance to the curb and width of the sidewalk, side by side as the shader wants them.
  roads([it]) {
    const { W, H } = it, edge = it.data[curb.key]?.array;
    if (edge) return { W, H, edge };
    const d = it.data.d.array, w = it.data.w.array, e = curb.allocate(it);
    for (let i = 0; i < d.length; i++) { e[i * 2] = d[i]; e[i * 2 + 1] = w[i]; }
    return { W, H, edge: e };
  },
  // Everything in one buffer, one piece per tile. Tiles whose ground partly belongs to the wharf models end with the triangles that are not drawn (it.keep), which still count for heights.
  streets(items) {
    const n = items.length, start = new Uint32Array(n), count = new Uint32Array(n), ball = new Float32Array(n * 4), box = [], INF = Infinity; let nv = 0, ni = 0;
    items.forEach((it, k) => { const P = it.data.position.array; let x0 = INF, y0 = INF, z0 = INF, x1 = -INF, y1 = -INF, z1 = -INF; for (let j = 0; j < P.length; j += 3) { const x = P[j], y = P[j + 1], z = P[j + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; } box.push([x0, z0, x1, z1]); ball.set([(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, Math.hypot(x1 - x0, y1 - y0, z1 - z0) / 2], k * 4); });
    const hero = raster(items, HERO, 0.2, box), outer = raster(items, EXT, 0.5, box), steps = raster(items, [-6, -112, 150, -30], 0.08, box); for (const it of items) { nv += it.data.position.array.length / 3; ni += it.data.index.array.length; }
    const out = { position: new Float32Array(nv * 3), normal: new Int8Array(nv * 4), aG: new Float32Array(nv * 4), aT: new Uint8Array(nv * 4), index: new Uint32Array(ni) }; let v = 0, f = 0;
    items.forEach((it, k) => { const { position: p, normal, aG, aT, index } = it.data, P = p.array, I = index.array; out.position.set(P, v * 3); out.normal.set(normal.array, v * 4); out.aG.set(aG.array, v * 4); out.aT.set(aT.array, v * 4); for (let j = 0; j < I.length; j++) out.index[f + j] = I[j] + v; start[k] = f; count[k] = it.keep ?? I.length; f += I.length; v += P.length / 3; });
    return { ...apart({ ...out, start, count, ball }), hero, outer, steps };
  },
  // The streets of one sheet of the map, grown from the facts about them, with what lies between the houses (yard.bin), and the ground's triangles in buckets for asking heights.
  async sheet([it], path, hand) { const box = boxOf(path.split('/')[1]), y = marsh(await fetched(path.replace('ground.bin', 'yard.bin')).then(l => plain(l[0]), () => null), box, await (lakes ??= fetched('ponds.bin').then(ponds, () => []))), D = plain(it), bare = slabs(D), { lay, say, ...out } = grow(D, box, hand, y); return { ...apart(out), say, ...yards(y, Object.assign(new Lay(lay.P, lay.I, lay.K, box), { N: lay.N }), box, out.softs, bare) }; },
  // The same for the detailed sheet, whose ground is there already: only its lots are drawn anew.
  async lots([it], path, args) {
    const items = args?.streets ? await unpack(args.streets) : await fetched('streets.bin');
    const box = boxOf(path.split('/')[1]), y = { ...plain(it), W: it.W, H: it.H }, { lay, ...out } = lotsOf(items, y, box);
    return { ...apart(out), ...yards(y, lay, box) };
  },
  // Trees grown beforehand: the numbers and shoots of each, and all their wood in one buffer, three pieces to a tree (near, middle, far).
  grown(items) {
    const trees = [], wood = []; for (const it of items) { if (!it.id) { wood.push(it.data); continue; } const { data, ...t } = it; trees.push({ ...t, data: data.shoots.array.slice() }); } const start = new Uint32Array(wood.length), count = new Uint32Array(wood.length); let nv = 0, ni = 0; wood.forEach((d, i) => { start[i] = ni; ni += count[i] = d.index.array.length; nv += d.position.array.length / 3; });
    const o = { position: new Float32Array(nv * 3), normal: new Int8Array(nv * 4), aUv: new Float32Array(nv * 2), aData: new Uint8Array(nv * 4), index: new Uint32Array(ni) }; let v = 0; wood.forEach((d, i) => { o.position.set(d.position.array, v * 3); o.normal.set(d.normal.array, v * 4); o.aUv.set(d.aUv.array, v * 2); o.aData.set(d.aData.array, v * 4); const I = d.index.array, f = start[i]; for (let j = 0; j < I.length; j++) o.index[f + j] = I[j] + v; v += d.position.array.length / 3; }); return { trees, wood: { ...o, start, count } };
  },
  cast: items => assemble(items),
  wear,
  // The small pictures from above, upside down like all the others (picture() in load.js).
  photos: async items => Object.fromEntries(await Promise.all(items.map(async ({ name, data }) => [name, await createImageBitmap(new Blob([data.avif.array], { type: 'image/avif' }), { colorSpaceConversion: 'none', imageOrientation: 'flipY' })]))),
  // Free space on the sidewalks: from one bit a cell to distances.
  clear([{ data, W, H, box, res }]) { const b = data.bits.array, a = new Uint8Array(W * H); for (let i = 0; i < a.length; i++) a[i] = b[i >> 3] >> (i & 7) & 1; return { W, H, box, res, d: distances(a, W, H, res) }; },
  bay: items => {
    const land = items.find(i => i.name === 'ground');
    return { ground: ground(land), houses: houses(items.find(i => i.name === 'houses')), peninsula: land.peninsula };
  },
  async peninsula([item, image]) {
    const h = houses(item);
    if (image) h.cover = await createImageBitmap(new Blob([image.data.avif.array], { type: 'image/avif' }), { colorSpaceConversion: 'none', imageOrientation: 'flipY' });
    return h;
  },
};
void GROUND;
const buffers = (o, out = new Set()) => { if (ArrayBuffer.isView(o)) out.add(o.buffer); else if (o instanceof ImageBitmap) out.add(o); else if (o && typeof o === 'object') for (const k in o) buffers(o[k], out); return out; };
const download = async name => { const r = await fetch('/world/' + name); if (!r.ok || /html/.test(r.headers.get('content-type') || '')) throw new Error(`${name} is missing: run its script in tools/bake`); return r.arrayBuffer(); };
const fetched = async name => unpack(await download(name));
onmessage = async ({ data: { id, name, job, args, packed } }) => {
  try {
    if (!name) {
      const out = await (await import('./models.js')).MODELS[job](args);
      postMessage({ id, out }, [...buffers(out)]);
    } else if (job !== 'picture') {
      // Keep only the compressed file for the later yard job. The street
      // meshes and walking grids go straight to the page as before.
      const bytes = packed ?? await download(name), streets = job === 'streets' && name === 'streets.bin' ? bytes : null;
      const items = await unpack(bytes, undefined, null, job === 'roads' ? curb : null);
      const out = await JOBS[job](items, name, args), send = buffers(out);
      if (streets) send.add(streets);
      postMessage({ id, out, streets }, [...send]);
    } else {
      const r = await fetch('/world/' + name);
      const out = !r.ok || !/image/.test(r.headers.get('content-type') || '') ? null : await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none', imageOrientation: 'flipY' });
      postMessage({ id, out }, out ? [out] : []);
    }
  } catch (e) { postMessage({ id, error: String(e?.stack || e) }); }
};
