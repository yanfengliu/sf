// node tools/walltest.mjs [houses] — the walls near the lens (src/world/buildings/walls/): every piece lies on the wall of the house, is measured in true metres and knows where its stretch of masonry ends; no brick is a sliver, none overlaps the next. No browser. Needs public/world/.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './data/lib.mjs';
import { unpack } from '../src/world/pack.js'; import { NEAR, join, recordOf, sampler, unfold } from '../src/world/town/record.js'; import { build } from '../src/world/buildings/house.js'; import { MAT } from '../src/world/buildings/geo.js';
import { wallsOf } from '../src/world/buildings/walls/house.js'; import { OFF } from '../src/world/buildings/walls/cut.js'; import { BX, BY, LAID, bondOf } from '../src/world/buildings/walls/laid.js';

// ---- the rule by which bricks are laid, taken from the shader itself and run here
const cut = (from, to) => LAID.slice(LAID.indexOf(from), to === '\0' ? LAID.length : LAID.indexOf(to)), plain = t => t.replace(/\/\/.*$/gm, '').replace(/\b(float|bool) /g, 'let ').replace(/\bint\(/g, 'Math.trunc(').replace(/\b(floor|min)\(/g, 'Math.$1(').replace(/(\d)\.0\b/g, '$1');
const js = plain(cut('float joint(', 'Cell lay(').replace(/float joint\(.*\)/, 'const joint = (j, before, after, run) =>')) + plain(cut('Cell lay(', '\0').replace(/Cell lay\(.*\)/, 'return (p, bond, run) =>').replace('Cell c;', 'const c = { lo: {}, hi: {}, id: {} };'));
const lay = new Function('BX', 'BY', 'mod', js)(BX, BY, (a, b) => a - b * Math.floor(a / b));
let cells = 0; for (let k = 0; k < 4000; k++) {
  const from = Math.random() * 3 - 1, long = k % 3 ? 0.22 + Math.random() * 1.5 : 1 + Math.random() * 14, run = { x: from, y: from + long }, bond = k % 3, y = (Math.floor(Math.random() * 60) - 20 + 0.5) * BY; let x = run.x + 1e-5, id = null;
  for (let n = 0; x < run.y - 1e-5; n++) { assert.ok(n < 400, 'the bricks of a row never end'); const c = lay({ x, y }, bond, run), w = c.hi.x - c.lo.x, m = lay({ x: (c.lo.x + c.hi.x) / 2, y }, bond, run); cells++;
    assert.ok(Math.abs(c.lo.x - (x - 1e-5)) < 2e-5, `a gap or an overlap in bond ${bond}: ${c.lo.x} after ${x} in ${run.x}..${run.y}`); assert.ok(w > 0.0499 || long < 0.12, `a sliver of ${(w * 100).toFixed(1)} cm in bond ${bond}, run ${long.toFixed(3)}`); assert.ok(w < BX + 0.0601, `a brick of ${(w * 100).toFixed(1)} cm`); assert.ok(m.id.x === c.id.x && Math.abs(m.lo.x - c.lo.x) < 1e-6 && Math.abs(m.hi.x - c.hi.x) < 1e-6, 'one brick with two numbers'); assert.notEqual(c.id.x, id, 'two bricks with one number'); id = c.id.x; x = c.hi.x + 1e-5; }
}
console.log(`ok   bricks as the shader lays them: ${cells} of them without a gap, an overlap or a sliver`);

// ---- walls of real houses
const read = (f, want) => { const b = fs.readFileSync(path.join(ROOT, 'public/world', f)); return unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length), undefined, want); };
const [land] = await read('land.bin', (it, k) => k === 'city'), at = sampler({ ...land, a: land.data.city.array }), T = join(await Promise.all([0, 1, 2].map(async k => unfold(...await read(`homes/${k}.bin`))))), heroes = (await read('buildings.bin'))[0].list.filter(h => !h.gone), N = +(process.argv[2] ?? 60);
const has = (r, m) => { const g = build(r, 0); for (let i = 3; i < g.col.length; i += 4) if ((g.col[i] & 63) === m) return g; return null; }, list = [[9778, recordOf(T, 9778, at, NEAR)]]; for (let i = 5; list.length < N && i < T.o.length / 2; i += 137) { const r = recordOf(T, i, at, NEAR); if (has(r, MAT.BRICK)) list.push([i, r]); } for (let i = 3; i < heroes.length && list.length < N + 12; i += 61) list.push(['h' + i, heroes[i]]);
let ms = 0, worst = 0, tris = 0, area = 0, whole = 0, stains = 0; for (const [n, r] of list) {
  const g = has(r, MAT.BRICK); let t = performance.now(); const { parts: { brick: b }, panes } = wallsOf(r); t = performance.now() - t; ms += t; worst = Math.max(worst, t); for (const w of panes) assert.ok(w.p.every(Number.isFinite) && w.h > 0.2 && Math.hypot(...w.u) > 0.05 && Math.abs(w.n[0] * w.u[0] + w.n[2] * w.u[2]) < 1e-3 * Math.hypot(...w.u), `house ${n}: a pane without a place`); if (!g) { assert.equal(b, null); continue; } if (!b) continue;
  for (const k of ['pos', 'uv', 'run']) for (const v of b[k]) assert.ok(Number.isFinite(v), `house ${n}: ${k} is no number`);
  const P = i => [b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2]], sub = (p, q) => p.map((v, k) => v - q[k]), dot = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cross = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  for (let k = 0; k < b.idx.length; k += 3) { const [i, j, l] = b.idx.subarray(k, k + 3), e = sub(P(j), P(i)), f = sub(P(l), P(i)), c = cross(e, f), A = Math.hypot(...c) / 2, n3 = [0, 1, 2].map(q => b.nor[i * 4 + q] / 127), stain = b.run[i * 4 + 2] > OFF.wall + 1e-5; tris++; if (A < 1e-4) continue;
    assert.ok(dot(c, n3) > 0, `house ${n}: a piece shows its back`); if (stain) stains++; else area += A;
    for (const [p, q] of [[i, j], [j, l]]) { const d = Math.hypot(...sub(P(p), P(q))), u = Math.hypot(b.uv[p * 4] - b.uv[q * 4], b.uv[p * 4 + 1] - b.uv[q * 4 + 1]); assert.ok(Math.abs(d - u) < 0.0015 + d * 0.0008 + (Math.abs(n3[1]) > 0.5 ? BY / 2 : 0), `house ${n}: ${d.toFixed(4)} m on the wall measure ${u.toFixed(4)}`); }
    for (const p of [i, j, l]) assert.ok(b.uv[p * 4] > b.run[i * 4] - 0.004 && b.uv[p * 4] < b.run[i * 4 + 1] + 0.004, `house ${n}: a piece reaches beyond its masonry: ${b.uv[p * 4]} in ${b.run[i * 4]}..${b.run[i * 4 + 1]}`); }
  // as much brick as the house itself shows, but for its tops and the streaks on it
  const Q = i => [g.pos[i * 3], g.pos[i * 3 + 1], g.pos[i * 3 + 2]]; for (let k = 0; k < g.idx.length; k += 3) { const [i, j, l] = g.idx.subarray(k, k + 3); if ((g.col[i * 4 + 3] & 63) !== MAT.BRICK || g.nor[i * 4 + 1] >= 89) continue; whole += Math.hypot(...cross(sub(Q(j), Q(i)), sub(Q(l), Q(i)))) / 2; }
}
assert.ok(area > whole * 0.93 && area < whole * 1.0005, `${area.toFixed(0)} m2 of brick near the lens, ${whole.toFixed(0)} in the houses`); assert.ok(stains > 50, 'streaks of rain are missing'); assert.ok(worst < 900, `a house takes ${worst.toFixed(0)} ms`);
for (let s = 0; s < 256; s++) for (const f of [true, false]) { const b = bondOf({ seed: s, year: 1880 + s % 140 }, f); assert.ok(b.joint > 0.003 && b.joint < 0.0065 && b.deep > 0.0015 && b.deep < 0.0095 && b.worn > 0 && b.worn <= 1 && b.even >= 0 && b.even <= 1, 'a wall laid out of measure'); }
console.log(`ok   ${list.length} houses, ${tris} pieces, ${area.toFixed(0)} m2 of brick, ${(ms / list.length).toFixed(0)} ms a house, the slowest ${worst.toFixed(0)}`);
