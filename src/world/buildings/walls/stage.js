// Test stage: /stage.html?asset=../buildings/walls&house=t9778 shows single houses where they stand in the city, high over an empty plain, so that a page needs little room on the graphics card. house: numbers, h: of the first area, t: of the rest of the city. &plain: without the near walls. &walls: only these of them get near walls. &lit: a light on in every window.
import { Pages } from '../../../engine/batch.js';
import { houseMaterial } from '../material.js';
import { build } from '../house.js';
import { ballOf } from '../near.js';
import { lettersReady } from '../type/sheet.js';
import { unpack } from '../../pack.js';
import { marker } from '../../regions.js';
import { shopTable } from '../shops.js';
import { heightsFrom } from '../../town/grid.js';
import { NEAR, join, recordOf, unfold } from '../../town/record.js';

const LAYOUT = { position: [Float32Array, 3, false], aN: [Int8Array, 4, true], aCol: [Uint8Array, 4, false], aUv: [Int16Array, 4, false], aSd: [Uint8Array, 4, false] }, Q = new URLSearchParams(location.search);
const get = async (n, want) => unpack(await (await fetch('/world/' + n)).arrayBuffer(), undefined, want);
// &city: all houses of the city and nothing else, no ground, no trees: for windows and colours seen from afar. Views are places of the film.
async function everywhere(sf, engine) {
  const D = Math.PI / 180, see = (x, y, z, h, p, fov = 62) => ({ at: [x, z], y, look: [x + Math.sin(h * D) * Math.cos(p * D) * 50, y + Math.sin(p * D) * 50, z - Math.cos(h * D) * Math.cos(p * D) * 50], fov });
  sf.views = { bay: see(1194, 114.5, -92, -94, -6), bay2: see(1158, 113, -85, -106, -13), bay3: see(1102, 93, -54, -117, -16), bay4: see(1034, 66, -6, -116, -11), towers: see(1102, 93, -54, -103, 1, 16), street: see(612, 48, -150, -94, -5), street2: see(490, 41, -141, -97, -1), street3: see(362, 41, -116.5, -100, 3), row: see(-292.6, 47.2, -62.6, -90, 5, 53), downtown: see(1484, 135, 717.5, 80, -6, 60) };
  const [{ Town }, { Houses }] = await Promise.all([import('../../town/index.js'), import('../index.js')]), [l] = await get('land.bin', (it, k) => k === 'city'), v = sf.views.bay, list = (await get('buildings.bin'))[0].list.filter(h => !h.gone); await lettersReady();
  const town = sf.town = new Town(null), homes = sf.homes = new Houses({ x: v.at[0], z: v.at[1], y: v.y, h: 0, zoom: 1, view: null }); await Promise.all([town.build(engine, { ...l, a: l.data.city.array }), homes.build(engine, list)]);
}
export async function stage(sf, engine, open) {
  if (Q.has('city')) return everywhere(sf, engine);
  const names = (Q.get('house') ?? 't9778').split(','), [mark, { hero, city, strings }] = await Promise.all([marker(), shopTable(unpack)]), list = []; let first = null, T = null, at = null;
  for (const n of names) { const i = +n.slice(1); let r; if (n[0] === 'h') { first ??= (await get('buildings.bin'))[0].list.filter(h => !h.gone); r = first[i]; if (hero.has(i)) r.shops = hero.get(i); } else { at ??= await heightsFrom(null, get); for (let k = T ? T.sections : 0; !T || T.o.length / 2 <= i; k++) { const [it, tow] = await get(`homes/${k}.bin`), more = unfold(it, tow); T = T ? join([T, more]) : more; T.sections = k + 1; } r = recordOf(T, i, at, NEAR); if (city.get(i)) r.shops = city.get(i); if (strings.get(i)) r.strings = strings.get(i); } list.push([n, mark(r)]); }
  await lettersReady(); const pages = new Pages(engine, houseMaterial(engine), LAYOUT, { verts: 1 << 18, slots: 64, name: 'houses-near' }); for (const [, r] of list) { const g = build(r, 0); pages.put({ position: g.pos, aN: g.nor, aCol: g.col, aUv: g.uv, aSd: g.sd, index: g.idx }, g.pos.length / 3, new Float32Array(ballOf(r))); }
  const pane = (z, y, off, along = 0) => { const x = 1173.6 + (z - 850.9) * 0.165; return [x + 0.987 * off + 0.163 * along, y, z - 0.163 * off + 0.987 * along]; }, v = (p, look, fov = 50) => ({ at: [p[0], p[2]], y: p[1], look, fov }), mm = l => 2 * Math.atan(12 / l) * 180 / Math.PI, b = list[0][1];
  sf.views = { front: { at: [b.o[0] + 22, b.o[1] - 4], y: b.y + 9, look: [b.o[0], b.y + b.h / 2, b.o[1]], fov: 50 }, down: v([1175.5, 41.9, 849.6], [1172.2, 38.5, 850.2], 53), top: v(pane(850.9, 38.62, 1.15, 0.12), [1171.35, 37.95, 850.85], mm(23)), wall: v(pane(850.9, 37.0, 0.8), pane(850.9, 37.0, 0), mm(24)), three: v(pane(851.9, 36.55, 1.2), [1171.6, 36.0, 852.2], mm(24)), sill: v(pane(852.6, 34.82, 1.1, -0.3), [1171.95, 34.35, 853.0], mm(24)), under: v(pane(852.6, 32.7, 1.2, -0.1), [1172.3, 32.1, 852.7], mm(24)), slant: v(pane(849.6, 34.6, 0.55), pane(852.8, 34.9, 0), mm(24)), six: v(pane(851.5, 35.5, 6), pane(851.5, 35.5, 0), 50) };
  if (Q.has('plain')) return; await open(sf); const W = sf.walls; W.look = () => { W.short = 0; }; const only = Q.get('walls')?.split(','); for (const [n, r] of list) if (!only || only.includes(n)) W.ask(n, { r }); while (W.jobs.size) await new Promise(ok => { W.woken = ok; setTimeout(ok, 100); }); await W.all(); while (W.ready.length) W.put(W.ready.shift()).fixed = true;
  if (Q.has('lit')) for (const h of W.homes.values()) for (const w of h.panes ?? []) w.lit = true;
}
