// What the streets put up and the freeways have no room for: a lamp on the city's list that would stand in a lane, a wire that would hang through a deck.
// The recipe of the freeways (tools/bake/freeways) knows where their pavement lies and how high; without it nothing is left out.
const LOW = 6.2, HIGH = 10.4, ABOVE = 5.5, BELOW = 1.6; // metres: lowest and highest line on a wooden pole, room over a roadway, thickness of a deck
import { KINDS } from '../../../src/world/things/kinds.js';
export async function roads() {
  let R = null, N = null; try { const { kept } = await import('../freeways/crew.mjs'), { Net } = await import('../freeways/signs.mjs'); R = kept('recipe'); N = R && new Net(R); } catch { return null; } if (!N) return null;
  const under = (x, z) => N.under(x, z, -0.3).filter(w => w.r.draw[w.i]); // stand: bit 0 = on columns, bit 1 = in a tunnel
  const through = (a, b, lo, hi, sag) => { const n = Math.max(1, Math.ceil(Math.hypot(a[0] - b[0], a[2] - b[2]) / 2)); for (let k = 0; k <= n; k++) { const t = k / n, y = a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t); for (const w of under(a[0] + (b[0] - a[0]) * t, a[2] + (b[2] - a[2]) * t)) if (!(w.r.stand[w.i] & 2) && y + hi > w.y - BELOW && y + lo < w.y + ABOVE) return true; } return false; };
  return {
    // Is there no room for a thing? It goes with the post it hangs on. Below a deck on columns it stays when it ends well under it; what is taller belongs onto the bridge of a street, or nowhere.
    stands(t, land) { const x = t.g?.[0] ?? t.x, z = t.g?.[1] ?? t.z, foot = land(x, z), top = foot + (t.y ?? 0) + (t.h ?? 0) + (KINDS[t.k]?.h ?? 1); for (const w of under(x, z)) { const s = w.r.stand[w.i]; if (s & 2) continue; if (!(s & 1)) return true; if (top < w.y - 2.2) continue; if (!w.r.city || w.y - foot < 1) return true; t.y = w.y - foot; t.onDeck = true; return false; } return false; },
    clear(extra, land) { const foot = t => [t.x, land(t.x, t.z) + (t.y ?? 0), t.z], say = {}, keep = (k, f) => { const l = extra[k].filter(f); say[k] = extra[k].length - l.length; extra[k] = l; }, two = o => o.a.y !== null && o.b.y !== null; keep('spans', o => !two(o) || !through(foot(o.a), foot(o.b), LOW, HIGH, 0.7)); keep('ropes', o => !two(o) || !through(foot(o.a), foot(o.b), LOW, 7.6, 0.3)); keep('drops', o => { if (o.pole.y === null) return true; const p = foot(o.pole); return !through([p[0], p[1] + 8.6, p[2]], [o.x, o.y, o.z], -0.2, 0.2, 0.5); }); return say; }
  };
}
