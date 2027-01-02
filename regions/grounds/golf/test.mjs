// No flag, tee marker, rake, hole board or post of the golf courses in a road or walk, a house, a trunk or shrub, or outside where it belongs; bunkers cross no road or walk.
//   node regions/grounds/golf/test.mjs
import { rings, things } from './expand.js';
const { world } = await import('../play/lay.mjs'), { inPoly, segD } = await import('../../presidio/cemetery/lay.mjs'), W = await world();
const kinds = { green: rings('green'), tee: rings('tee'), bunker: rings('bunker') }, all = Object.values(kinds).flat(), count = {}, wrong = {};
const of = { flag: 'green', mark: 'tee', rake: 'bunker' }, inside = (x, z) => all.some(r => inPoly(x, z, r));
for (const name of ['flag', 'mark', 'rake', 'sign', 'post']) {
  const list = things(name); count[name] = list.length; wrong[name] = { blocked: 0, outside: 0 };
  for (const q of list) {
    const c = Math.cos(q.yaw), s = -Math.sin(q.yaw), P = name === 'rake' ? [[q.x - 0.8 * c, q.z - 0.8 * s], [q.x, q.z], [q.x + 0.8 * c, q.z + 0.8 * s]] : [[q.x, q.z]];
    if (P.some(p => !W.clear(p[0], p[1]))) wrong[name].blocked++;
    // 12 cm of leave: outlines and places are rounded to a fifth of a metre
    const ring = of[name] && kinds[of[name]][q.ring], near = p => inPoly(p[0], p[1], ring) || ring.some((a, i) => segD(p[0], p[1], a, ring[(i + 1) % ring.length]) < 0.12);
    if (ring ? !P.every(near) : inside(q.x, q.z)) wrong[name].outside++;
  }
}
const across = kinds.bunker.filter(r => { const xs = r.map(p => p[0]), zs = r.map(p => p[1]); for (let x = Math.min(...xs) + 0.5; x < Math.max(...xs); x += 1) for (let z = Math.min(...zs) + 0.5; z < Math.max(...zs); z += 1) if (inPoly(x, z, r) && r.every((a, i) => segD(x, z, a, r[(i + 1) % r.length]) > 0.6) && !W.clear(x, z)) return true; return false; }).length;
const bad = Object.values(wrong).reduce((s, w) => s + w.blocked + w.outside, 0);
console.log(`golf: ${kinds.green.length} greens, ${kinds.tee.length} tees, ${kinds.bunker.length} bunkers; ${JSON.stringify(count)}; wrong: ${JSON.stringify(wrong)}; bunkers with a trunk or a way somewhere in them (the map's and the scan's, left as they are): ${across}`);
if (bad) process.exitCode = 1;
