// Test stage for windows as one sees them from the street: a few houses of the city side by side with their real rooms, each on level ground, in the light of any hour. It needs a tenth of the memory of the city.
// /stage.html?asset=../interiors/street.stage&house=37677,37658,37656&bare&still=1&t=16.8&day=268   house: numbers of the town (tools/bake/interiors/pool.mjs, CITY=c<number>). &painted: rooms stay shut, every pane is a painted one. &lod=1: the houses as from 62 m on. &all: every room with a window at once, whatever its distance.
// await sf.picture(n, [x, y, z]): one picture of the film, added up from n moments while the camera goes that far, as jpg in base64; the camera stands where the last still has put it.
// await sf.rayed(): from now on with rays, as src/engine/rays/film.js turns them on for a film, seen from where the camera stands.
// Views: f0, f1 … straight before each house, at nine metres; s0, s1 … along the front from one side; t0 … the whole of a tall house from across the street, h0 … sixteen metres before its upper floors. Or node tools/shot.mjs --pos x,y,z --look x,y,z --fov f, with the places that sf.row lists. Houses the sun does not reach have it in their backs, as in the city: nothing stands opposite, panes mirror only the sky.
import { unpack } from '../pack.js';
import { build } from '../buildings/house.js';
import { houseMaterial } from '../buildings/material.js';
import { ballOf } from '../buildings/near.js';
import { shopTable } from '../buildings/shops.js';
import { lettersReady } from '../buildings/type/sheet.js';
import { Pages, turns } from '../../engine/batch.js';
import { marker } from '../regions.js';
import { sheetAt } from '../sheets.js';
import { heightsFrom } from '../town/grid.js';
import { NEAR, join, recordOf, unfold } from '../town/record.js';
import { Interiors } from './index.js';
import { eyes } from './page.js';
import { paneOf } from './sides.js';
import { place } from './stock.js';

const HOUSE = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] };

export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search), get = async (n, want) => unpack(await (await fetch('/world/' + n)).arrayBuffer(), undefined, want), ids = (Q.get('house') ?? '37677').split(',').map(Number), lod = +(Q.get('lod') ?? 0), [mark, { city, strings }, at] = await Promise.all([marker(), shopTable(unpack), heightsFrom(null, get)]); await lettersReady();
  let T = null; for (let k = 0; !T || T.o.length / 2 <= Math.max(...ids); k++) { const [it, tow] = await get(`homes/${k}.bin`), more = unfold(it, tow); T = T ? join([T, more]) : more; }
  const facts = new Map(), known = [], recs = []; for (const i of ids) { const r = recordOf(T, i, at, NEAR), s = sheetAt(...r.o); if (city.get(i)) r.shops = city.get(i); if (strings.get(i)) r.strings = strings.get(i); if (!facts.has(s)) facts.set(s, await get(`interiors/${s}.bin`).then(l => new Map(l[0].list.map(([x, z, e]) => [place(x, z), e]))).catch(() => new Map())); known.push(facts.get(s).get(place(...r.o)) ?? null); recs.push(mark(r)); }
  const O = [0, 1].map(k => Math.round(recs.reduce((a, r) => a + r.o[k], 0) / recs.length)), pages = new Pages(engine, houseMaterial(engine), HOUSE, { verts: 1 << 19, slots: 64, name: 'houses-near' }), held = []; sf.views = {}; sf.row = [];
  recs.forEach((r, i) => {
    r.lot ??= r.o.map(Math.round).join(','); r.o = [r.o[0] - O[0], r.o[1] - O[1]]; r.y = 0.15; const g = build(r, lod), c = Math.cos(r.a), s = Math.sin(r.a), group = [[], [], [], [], []]; for (let k = 0; k < g.idx.length; k += 3) group[1 + paneOf(g, g.idx[k], c, s)].push(g.idx[k], g.idx[k + 1], g.idx[k + 2]);
    const start = [], index = []; for (const l of group) { start.push(index.length); for (const v of l) index.push(v); } held.push(pages.put({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: new Uint32Array(index) }, g.pos.length / 3, group.flatMap(() => [...ballOf(r)]), { start, count: group.map(l => l.length) }));
    const P = r.ring, W = (u, v) => [r.o[0] + u * c + v * s, r.o[1] - u * s + v * c], area = P.reduce((q, p, k) => { const n = P[(k + 1) % P.length]; return q + p[0] * n[1] - n[0] * p[1]; }, 0), faces = P.map((p, k) => { const n = P[(k + 1) % P.length], L = Math.hypot(n[0] - p[0], n[1] - p[1]), m = W((p[0] + n[0]) / 2, (p[1] + n[1]) / 2), e = W(p[0] + (n[1] - p[1]) / L * Math.sign(area), p[1] - (n[0] - p[0]) / L * Math.sign(area)), z = W(...p); return { m, L, n: [e[0] - z[0], e[1] - z[1]], street: r.e[k]?.k === 'f' }; }).filter(q => q.L > 2).sort((p, q) => q.street - p.street || q.L - p.L), F = faces[0], go = (q, w, h) => [q.m[0] + q.n[0] * w - q.n[1] * h, q.m[1] + q.n[1] * w + q.n[0] * h], y = Math.min(7, r.h * 0.6);
    sf.views['f' + i] = { at: go(F, 9, 0), y, look: [go(F, 0, 0)[0], y, go(F, 0, 0)[1]], fov: 46 }; sf.views['s' + i] = { at: go(F, 7, -9), y, look: [go(F, 0, 0)[0], y, go(F, 0, 0)[1]], fov: 46 }; const Y = r.h * 0.55, up = Math.max(y, r.h * 0.72); sf.views['t' + i] = { at: go(F, 38, -14), y: Math.min(12, Y), look: [go(F, 0, 0)[0], Y, go(F, 0, 0)[1]], fov: 38 }; sf.views['h' + i] = { at: go(F, 16, -5), y: up, look: [go(F, 0, 3)[0], up - 0.6, go(F, 0, 3)[1]], fov: 53 }; sf.row.push({ house: ids[i], h: r.h, faces: faces.filter(q => q.street).map(q => ({ m: q.m.map(v => +v.toFixed(1)), n: q.n.map(v => +v.toFixed(2)), L: +q.L.toFixed(1) })) });
  });
  sf.rayed = async (half = [60, 40, 60]) => { const [{ Rays }, { opened }, { glazed }] = await Promise.all([import('../../engine/rays.js'), import('../../engine/rays/rooms.js'), import('../../engine/rays/glass.js')]), R = sf.rays ??= new Rays(engine), c = engine.camera.position.toArray(), got = await R.gather({ eye: c, middle: c, half, fov: engine.camera.fov, let: [0, 0.45], sort: what => ({ kind: /hung|^net/.test(what) ? 1 : 0, tell: { LETTER: -1, NUMBER: -1, SCREEN: 1, BARS: 1, VEIL: 1 } }), draw: cam => { engine.opaque.roomMask = null; for (const x of engine.sets) x.main(cam); engine.r.render(engine.opaque, cam); } }); const rooms = await opened(engine, true), glass = glazed(engine, R, true); await R.ready(); R.start(o => o.moves); await R.photos.take([c], R.middle, { rounds: [[512, 1], [512, 2], [2048, 4]], time: sf.clock }); return { ...got, rooms, glass }; };
  sf.picture = async (n = 12, way = [0, 0, 0]) => { const [{ Shutter }, { spread }] = await Promise.all([import('../../engine/shutter.js'), import('../../app/film/plan.js')]), c = engine.camera, p = c.position.clone(), o = engine.r.domElement, film = engine.shutter = new Shutter(n); film.open(n, 1 / 60, 0.5); for (const m of spread(n)) { c.position.set(...p.toArray().map((v, k) => v + way[k] * (m.t - 0.5))); c.updateMatrixWorld(); engine.render(1 / 60 / n, sf.clock); } const url = o.toDataURL('image/jpeg', 0.95); engine.shutter = null; film.dispose(); c.position.copy(p); return url.slice(url.indexOf(',') + 1); };
  if (Q.has('painted')) { await turns(engine).open(); return; }
  const it = sf.inside = new Interiors(engine, recs, { known, panes: (i, k, away) => { pages.show(held[i], 1 + k, !away); return true; }, force: Q.has('all') ? r => (r.wins.length ? 0 : -1) : null }); eyes(it, engine);
  await it.settle({ x: recs[0].o[0], y: 6, z: recs[0].o[1] }, 4); sf.tick = () => it.update(engine.camera.position); sf.settle = async () => { engine.sky.update(); await it.settle(engine.camera.position, 24); };
}
