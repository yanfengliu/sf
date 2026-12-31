// Builds what the small things are made of away from the page. 'heads': flower heads at two levels and the veins of their petals. 'bees': two kinds of bee at three levels, their wings and the veins in them. 'leaves': four leaves of the hydrangea at three levels, their veins and where dew sits on them. 'dew': where the drops sit on the three heads, and the light that comes through a drop. 'town': for the bees of the city, where they can sit on the three heads, and what the two kinds look like from a few metres away. 'butterfly': its mesh and its wings.
import { head } from './flower.js';
import { SIZE, picture } from './veins.js';
import { body, hair, wingPicture, wings } from './bee/shape.js';
import * as Leaf from './leaf.js';
import { beads, glow, leafBeads } from './drops.js';
import { seats } from './seats.js';
import { speck } from './bee/speck.js';
import { mesh, pictures } from './butterfly/shape.js';

export function heads() {
  const t = performance.now(), out = [1, 0].map(fine => [0, 1, 2].map(c => head(c, fine))), veins = new Uint8Array(SIZE * SIZE * 2 * 4); for (let c = 0; c < 4; c++) veins.set(picture(c), c * SIZE * SIZE * 2);
  return [{ heads: out, veins, ms: performance.now() - t }, [veins.buffer, ...out.flat().flatMap(h => [h.P, h.N, h.U, h.K, h.B, h.I].map(a => a.buffer))]];
}
export function bees(levels = [1, 0.35, 0.12]) {
  const t = performance.now(), kinds = {}, wing = {}, share = []; for (const kind of ['honey', 'bumble']) { kinds[kind] = levels.map(q => ({ body: body(kind, q), hair: hair(kind, q) })); wing[kind] = wings(kind); for (const { body: b, hair: h } of kinds[kind]) share.push(...[b.P, b.N, b.U, b.S, b.I, h.R, h.D, h.S, h.C, h.I].map(a => a.buffer)); share.push(wing[kind].V.buffer, wing[kind].I.buffer); }
  const pic = wingPicture(); share.push(pic.buffer); return [{ kinds, wings: wing, pic, ms: performance.now() - t }, share];
}
export function foliage() {
  const t = performance.now(), { SORTS, LEVELS, PIC } = Leaf, n = PIC.w * PIC.h * 4, pics = new Uint8Array(n * SORTS), leaves = Array.from({ length: SORTS }, (_, c) => { pics.set(Leaf.picture(c), c * n); return Array.from({ length: LEVELS }, (_, l) => Leaf.mesh(c, l)); });
  const drops = leaves.map((_, c) => leafBeads(c, pics.subarray(c * n, (c + 1) * n)));
  return [{ leaves, pics, beads: drops, ms: performance.now() - t }, [pics.buffer, ...drops.map(d => d.buffer), ...leaves.flat().flatMap(m => [m.A.buffer, m.B.buffer, m.I.buffer])]];
}
export function dew() { const t = performance.now(), light = glow(), drops = [0, 1, 2].map(c => beads(c)); return [{ glow: light, beads: drops, ms: performance.now() - t }, [light.buffer, ...drops.map(d => d.buffer)]]; }
export function town() { const t = performance.now(), S = [0, 1, 2].map(seats), honey = speck('honey'), bumble = speck('bumble'); return [{ seats: S, honey, bumble, ms: performance.now() - t }, [...S.map(a => a.buffer), ...[honey, bumble].flatMap(g => [g.P, g.Q, g.N, g.M, g.C, g.I].map(a => a.buffer))]]; }
export function butterfly() { const t = performance.now(), m = mesh(1), p = pictures(); return [{ mesh: m, pictures: p, ms: performance.now() - t }, [p.buffer, ...[m.P, m.Q, m.N, m.M, m.C, m.I].map(a => a.buffer)]]; }
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = ({ data }) => { const [out, share] = { heads, bees, leaves: foliage, dew, town, butterfly }[data](); self.postMessage(out, share); };
