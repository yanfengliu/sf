// A net lets through as much sun in a film picture as its threads leave open, however many moments the picture has; and where it lies double, as much as both layers leave open (close/turns.js, close/hung.js). node tools/bake/interiors/check-sieve.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { lets, turns } from '../../../src/world/interiors/close/turns.js';

const gcd = (a, b) => (b ? gcd(b, a % b) : a), count = (n, f) => { let s = 0; for (let i = 0; i < n; i++) s += f(i); return s / n; }; let worst = 0;
for (let n = 8; n <= 128; n++) {
  const [front, back] = turns(n); assert.ok(front !== back && gcd(front, n) === 1 && gcd(back, n) === 1, `${n} moments: steps ${front} and ${back}`);
  // One layer: as many moments as its share says, give or take one that is shared out among the cells
  for (const open of [0.05, 0.14, 0.37, 0.61, 0.9]) for (let place = 0; place < 3; place += 0.171) for (const step of [front, back]) { const s = count(n, i => lets(i, n, step, open, place)); assert.ok(Math.abs(s - open) <= 1 / n + 1e-9, `${n} moments, ${open} open: ${s}`); const fine = [0, 1, 2, 3, 4, 5, 6, 7].reduce((a, d) => a + count(n, i => lets(i, n, step, open, place, (d + 0.5) / 8)), 0) / 8; assert.ok(Math.abs(fine - open) <= 0.13 / n + 1e-9, `${n} moments, ${open} open, over all cells: ${fine}`); }
  // Two layers, front and back: the product of both, on the average over the cloth, and nowhere far from it
  if (n % 8 && n !== 60 && n !== 100) continue;
  for (const [a, b] of [[0.37, 0.37], [0.37, 0.2], [0.6, 0.37]]) { let sum = 0, far = 0, m = 0; for (let x = 0; x < 1; x += 0.049) for (let y = 0; y < 1; y += 0.053) { const s = count(n, i => lets(i, n, front, a, x) && lets(i, n, back, b, y)); sum += s; m++; far = Math.max(far, Math.abs(s - a * b)); } assert.ok(Math.abs(sum / m - a * b) < 0.01, `${n} moments, two layers of ${a} and ${b}: ${sum / m}`); assert.ok(far < 0.2 && (n < 24 || far < 0.12) && (n < 64 || far < (n === 64 ? 0.03 : 0.055)), `${n} moments, two layers of ${a} and ${b}: off by ${far}`); if (n === 64) worst = Math.max(worst, far); }
}
// The shader says the same as the sum above
const t = fs.readFileSync(new URL('../../../src/world/interiors/close/hung.js', import.meta.url), 'utf8'); assert.ok(t.includes('h = (mod(uMoment.x * (gl_FrontFacing ? uTurns.x : uTurns.y), uMoment.y) + h) / uMoment.y +') && t.includes('if (fract(h) < open) discard;'), 'hung.js shares out the moments in another way than turns.js');
console.log(`Light through a net, 8 to 128 moments: one layer exact, two layers off by at most ${worst.toFixed(3)} in a picture of 64: passed.`);
