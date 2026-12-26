// Where a street's bridge begins, the ground falls away below it, and the survey's step there becomes a wall right across the roadway. That wall is the bridge's abutment: nothing of it may come out of the pavement.
import { Decks } from '../freeways/stand.mjs';
let D;
// p: points of the wall, y: three heights to each of them (foot, ground above, top of the wall); the tops are lowered in place. Says how many.
export function abut(p, y) {
  D ??= new Decks(); let n = 0; for (let k = 0; k + 1 < p.length; k++) { const [a, b] = [p[k], p[k + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.3) continue; const w = D.under((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 1.5).find(o => o.r.city && Math.abs((b[0] - a[0]) * o.ux + (b[1] - a[1]) * o.uz) / l < 0.5); if (!w) continue;
    for (const q of [y[k], y[k + 1]]) if (q[2] > w.y - 0.06 && q[2] < w.y + 1.2) { q[2] = w.y - 0.06; n++; } }
  return n;
}
