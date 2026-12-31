// Builds what the small things are made of away from the page. 'heads': flower heads at two levels and the veins of their petals. 'bees': two kinds of bee at three levels, their wings and the veins in them.
import { head } from './flower.js';
import { SIZE, picture } from './veins.js';
import { body, hair, wingPicture, wings } from './bee/shape.js';

export function heads() {
  const t = performance.now(), out = [1, 0].map(fine => [0, 1, 2].map(c => head(c, fine))), veins = new Uint8Array(SIZE * SIZE * 2 * 4); for (let c = 0; c < 4; c++) veins.set(picture(c), c * SIZE * SIZE * 2);
  return [{ heads: out, veins, ms: performance.now() - t }, [veins.buffer, ...out.flat().flatMap(h => [h.P, h.N, h.U, h.K, h.B, h.I].map(a => a.buffer))]];
}
export function bees(levels = [1, 0.35, 0.12]) {
  const t = performance.now(), kinds = {}, wing = {}, share = []; for (const kind of ['honey', 'bumble']) { kinds[kind] = levels.map(q => ({ body: body(kind, q), hair: hair(kind, q) })); wing[kind] = wings(kind); for (const { body: b, hair: h } of kinds[kind]) share.push(...[b.P, b.N, b.U, b.S, b.I, h.R, h.D, h.S, h.C, h.I].map(a => a.buffer)); share.push(wing[kind].V.buffer, wing[kind].I.buffer); }
  const pic = wingPicture(); share.push(pic.buffer); return [{ kinds, wings: wing, pic, ms: performance.now() - t }, share];
}
if (typeof WorkerGlobalScope !== 'undefined') self.onmessage = ({ data }) => { const [out, share] = data === 'bees' ? bees() : heads(); self.postMessage(out, share); };
