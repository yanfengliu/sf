// What the streets put up and the freeways have no room for: a lamp on the city's list that would stand in a lane, a wire that would hang through a deck.
// The recipe of the freeways (tools/bake/freeways) knows where their pavement lies and how high; without it nothing is left out.
const LOW = 6.2, HIGH = 10.4, ABOVE = 5.5, BELOW = 1.6; // metres: lowest and highest line on a wooden pole, room over a roadway, thickness of a deck
import { bridge } from '../ground/island-mesh.mjs';
import * as tube from '../../../regions/islands/tunnel.js';
import { bayRoad } from '../../../src/world/assets/landmarks/bridges.js';
import { KINDS } from '../../../src/world/things/kinds.js';
// The double-deck Bay Bridge and its island ramps are separate from
// the freeway recipe. Check the height of the object, since there are
// usable sidewalks and local streets below several of these spans.
export function islandWorks() {
  const { touches, cast } = bridge();
  return (x, z, base, top, radius) => {
    if (x < 4530 || x > 5190 || z < -1470 || z > -682) return false;
    const u = tube.along(x, z), t = Math.abs(tube.across(x, z));
    if (u < 0 && u >= -192 && t < 10.7 + radius && top > bayRoad(1561 + u) - 11.4) return true;
    if (u >= 0 && u <= tube.span && t < 12.5 + radius && base < tube.height(u, true) + 10.5) return true;
    if (touches(x, z, radius, base - .16, top + .2)) return true;
    // A span of wire can cross a lane without touching the slab.
    return cast(x, z).some(hit => hit.deck && base < hit.y + ABOVE && top > hit.y - .12);
  };
}

export async function roads() {
  const island = islandWorks();
  let R = null, N = null; try { const { kept } = await import('../freeways/crew.mjs'), { Net } = await import('../freeways/signs.mjs'); R = kept('recipe'); N = R && new Net(R); } catch { return null; } if (!N) return null;
  const under = (x, z) => N.under(x, z, -0.3).filter(w => w.r.draw[w.i]); // stand: bit 0 = on columns, bit 1 = in a tunnel
  const through = (a, b, lo, hi, sag) => { const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 2)); for (let k = 0; k <= n; k++) { const t = k / n, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t); const x = a[0] + (b[0] - a[0]) * t, z = a[2] + (b[2] - a[2]) * t;
    if (island(x, z, y + lo, y + hi, .28)) return true;
    for (const w of under(x, z)) if (!(w.r.stand[w.i] & 2) && y + hi > w.y - BELOW && y + lo < w.y + ABOVE) return true; } return false; };
  return {
    // Is there no room for a thing? It goes with the post it hangs on. Below a deck on columns it stays when it ends well under it; what is taller belongs onto the bridge of a street, or nowhere.
    stands(t, land) { const x = t.g?.[0] ?? t.x, z = t.g?.[1] ?? t.z, foot = land(x, z), top = foot + (t.y ?? 0) + (t.h ?? 0) + (KINDS[t.k]?.h ?? 1);
      if (island(t.x, t.z, foot + (t.y ?? 0) + (t.h ?? 0), top, (KINDS[t.k]?.r ?? .1) + .12)) return true;
      for (const w of under(x, z)) { const s = w.r.stand[w.i]; if (s & 2) continue; if (!(s & 1)) return true; if (top < w.y - 2.2) continue; if (!w.r.city || w.y - foot < 1) return true; t.y = w.y - foot; t.onDeck = true; return false; } return false; },
    clear(extra, land) { const foot = t => [t.x, land(t.x, t.z) + (t.y ?? 0), t.z], say = {}, keep = (k, f) => { const l = extra[k].filter(f); say[k] = extra[k].length - l.length; extra[k] = l; }, two = o => o.a.y !== null && o.b.y !== null; keep('spans', o => !two(o) || !through(foot(o.a), foot(o.b), LOW, HIGH, 0.7)); keep('ropes', o => !two(o) || !through(foot(o.a), foot(o.b), LOW, 7.6, 0.3)); keep('drops', o => { if (o.pole.y === null) return true; const p = foot(o.pole); return !through([p[0], p[1] + 8.6, p[2]], [o.x, o.y, o.z], -0.2, 0.2, 0.5); }); return say; }
  };
}
