// The beaches with surf: Ocean Beach from the rocks of the Cliff House to the city's south end, and Baker Beach under the bluffs of the Presidio. A row across the shore every 8 m, from which the page draws breaking waves and the wash on the sand -> public/world/surf.bin
//   node tools/bake/surf.mjs
// The waterline comes from the laser scan (where the ground falls below the middle of the sea), smoothed over some fifty metres so that the wide bulges of the beach stay and the teeth of single waves go.
// ground/shore.mjs reads the same rows: there the sand below the wash follows them exactly.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import { pack } from './pack.mjs'; import { height } from './far.mjs'; import { FILE } from './ground/shore.mjs';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../public/world'), SEA = 0.95, STEP = 8, BACK = [0, 7, 14, 22, 32]; // metres up the beach at which the height of the sand is kept
const { hypot, exp, max, min, round } = Math;
const smooth = (v, s) => { const n = Math.ceil(s * 3), w = Array.from({ length: n * 2 + 1 }, (_, i) => exp(-(((i - n) / s) ** 2) / 2)); return v.map((_, i) => { let a = 0, b = 0; for (let k = -n; k <= n; k++) { const j = i + k; if (j < 0 || j >= v.length) continue; a += v[j] * w[k + n]; b += w[k + n]; } return a / b; }); };

// z: where a beach begins and ends, from north to south; x: from the land out to sea, where its waterline is looked for; high: height of its waves against those of the open ocean
const BEACHES = [{ name: 'ocean', z: [2700, 10760], x: [-7100, -8500], high: 1 }, { name: 'baker', z: [400, 1336], x: [-5000, -6300], high: 0.5 }], items = [], shores = [];
for (const { name, z: [Z0, Z1], x: [X0, X1], high } of BEACHES) {
// ---- the line ----
const zs = [], xs = []; for (let z = Z0; z <= Z1; z += STEP) { let last = null, hit = null, top = -9; for (let x = X0; x > X1; x -= 2) { const y = await height(x, z); if (!Number.isFinite(y)) continue; if (last !== null && last > SEA && y <= SEA) hit = x + 2 * (SEA - y) / (last - y); last = y; top = max(top, y); } zs.push(z); xs.push(hit ?? xs.at(-1) ?? (X0 + X1) / 2); }
// A rock or a creek may stand out: the middle of eleven neighbours first, then a soft average
const mid = xs.map((_, i) => { const l = xs.slice(max(0, i - 5), i + 6).sort((a, b) => a - b); return l[l.length >> 1]; }), line = smooth(mid, 4.5).map((x, i) => [x, zs[i]]);
// Same distances along the line
const row = []; let d = 0, i = 0; const seg = (a, b) => hypot(b[0] - a[0], b[1] - a[1]); for (let s = 0; ; s += STEP) { while (i + 1 < line.length && d + seg(line[i], line[i + 1]) < s) d += seg(line[i], line[++i]); if (i + 1 >= line.length) break; const t = (s - d) / seg(line[i], line[i + 1]); row.push([line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]); }
// Out to sea: right angles to the line as it runs over a hundred metres
const n = row.length, dir = [0, 1].map(k => smooth(row.map((_, i) => (row[min(n - 1, i + 1)][k] - row[max(0, i - 1)][k])), 7)), out = row.map((_, i) => { const l = hypot(dir[0][i], dir[1][i]); return [-dir[1][i] / l, dir[0][i] / l]; });
// The sand above the line, always falling towards the water
const sand = []; for (let i = 0; i < n; i++) { const l = []; for (const b of BACK) { let sum = 0, c = 0; for (const e of [-2, 0, 2]) { const y = await height(row[i][0] - out[i][0] * (b + e), row[i][1] - out[i][1] * (b + e)); if (Number.isFinite(y)) { sum += y; c++; } } l.push(c ? sum / c : SEA + b * 0.028); } sand.push(l); }
const up = BACK.map((b, k) => smooth(sand.map(l => l[k]), 3)); for (let i = 0; i < n; i++) { up[0][i] = SEA; for (let k = 1; k < BACK.length; k++) { const w = BACK[k] - BACK[k - 1]; up[k][i] = min(max(up[k][i], up[k - 1][i] + w * 0.012), up[k - 1][i] + w * 0.075); } }

const at = new Float32Array(n * 4), bed = new Float32Array(n * 4); for (let i = 0; i < n; i++) { at.set([...row[i], ...out[i]], i * 4); bed.set(up.slice(1).map(l => l[i] - SEA), i * 4); }
items.push({ name, n, step: STEP, sea: SEA, high, back: BACK.slice(1), data: { at: { array: at, size: 4, step: [0.02, 0.02, 0.0002, 0.0002] }, bed: { array: bed, size: 4, step: 0.005 } } }); shores.push({ name, sea: SEA, back: BACK.slice(1), at: row.map((p, i) => [...p, ...out[i]].map(v => +v.toFixed(4))), up: row.map((_, i) => up.slice(1).map(l => +(l[i] - SEA).toFixed(3))) });
const mean = k => (up[k].reduce((a, b) => a + b) / n - SEA).toFixed(2); console.log(`${name}: rows ${n}, ${(n * STEP / 1000).toFixed(1)} km, sand above the sea after ${BACK.slice(1).join(' / ')} m: ${BACK.slice(1).map((_, k) => mean(k + 1)).join(' / ')} m, `, 'from', row[0].map(round).join(), 'to', row.at(-1).map(round).join());
}
const buf = pack(items); fs.writeFileSync(path.join(OUT, 'surf.bin'), buf); fs.writeFileSync(FILE, JSON.stringify(shores)); console.log(`surf.bin ${(buf.length / 1024).toFixed(1)} KB`);
