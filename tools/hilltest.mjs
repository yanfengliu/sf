// The top of Telegraph Hill: what must hold there. node tools/hilltest.mjs     The processor alone, some seconds. Without public/world only the plan is tested.
import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
import * as P from '../src/world/assets/hill/plan.js'; import * as G from '../src/world/assets/hill/ground.js'; import { made } from '../src/world/ground/made.js';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), { hypot, abs } = Math, said = [], ab = l => l.map(([x, z]) => P.plan(x, z));

// ---- the plan: there and back, no mistakes, no line that crosses itself
for (const p of [[0, 0], [13.4, -8], [-21, 54]]) { const q = P.plan(...P.world(...p)); assert(hypot(q[0] - p[0], q[1] - p[1]) < 0.003); }
made([{ region: 'hill', value: G }], (at, what) => assert.fail(`${at}: ${what}`));
const cross = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < -1e-9 && s(c, d, a) * s(c, d, b) < -1e-9; };
for (const a of G.areas) { const r = a.ring, n = r.length; for (let i = 0; i < n; i++) { assert(r[i].every(Number.isFinite), a.name + ': no number'); for (let j = i + 2; j < n; j++) if ((j + 1) % n !== i) assert(!cross(r[i], r[i + 1], r[j], r[(j + 1) % n]), `${a.name}: its ring crosses itself near ${P.plan(...r[i]).map(v => v.toFixed(1))}`); } }
const looks = (v, at) => { if (v && typeof v === 'object') { if (Array.isArray(v.size)) assert(v.size.length > 1 && v.size[0] > 0 && v.size[1] > 0, `${at}: slabs need a length and a width, or none at all: with one of them 0 the face is drawn black`); for (const [k, q] of Object.entries(v)) if (k !== 'size') looks(q, at); } };
for (const a of [...G.areas, ...G.walls, ...G.steps]) looks(a, a.name ?? 'a wall');
said.push(`${G.areas.length} areas, ${G.walls.length} walls, ${G.steps.length} flights`);

// ---- the ways people take: wide enough between the walls
const WAYS = {
  'from the car park up to the door': [[-4.6, 33.5], [-7.8, 32.2], [-7.6, 28.1], [0, 28.1], [0, 11.6]], 'the other flight': [[7.6, 28.1], [1, 28.1]], 'round the terrace': [[0, 13.6], [9.6, 12], [9.8, 8.6], [12.1, 3], [12.3, 0], [12, -4], [9.9, -9], [9.6, -12.2], [6, -12.2], [5.8, -14.4], [0, -14.8], [-6, -14.2], [-6.2, -12.3], [-9.8, -12], [-9.9, -8.6], [-12.3, -2], [-12.3, 2], [-10, 8.6], [-9.8, 12], [0, 13.6]],
  'up the deck': [[7.4, -11.6], [6, -10.35], [4.5, -10.9], [0, -11.8], [-3.6, -11.2], [-6.4, -10.2], [-7.6, -12]], 'to the lawn': [[0, -14.8], [0, -19]], 'down to the west path': [[-6.4, -14.2], [-12.6, -14.5], [-14.1, -13], [-14.6, -10], [-15.5, 0], [-14.7, 10], [-12.4, 20], [-12.5, 31], [-15, 40]], 'round the lawn': [[-13, -15], [-12.6, -19.4], [-9.6, -23.6], [-6.6, -26.6], [-2.6, -29.5], [3, -32.2], [7.5, -32.6], [11.6, -31], [12.5, -27], [12.2, -23.6], [11.4, -20], [10.2, -17.4], [9.1, -15.6], [6.6, -13.9]],
  'from the round place to the lawn': [[10, -31], [8.4, -27.6], [6.6, -25]], 'round the car park': [[-13, 40.5], [-17.4, 46], [-19.9, 54.7], [-16.2, 66.4], [-8, 73], [0, 74.7], [8.6, 72.8], [15.8, 67], [19.6, 59], [19.6, 52], [19.1, 48], [19.3, 43]],
};
const near = (p, [a, b]) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y))); return hypot(p[0] - a[0] - x * t, p[1] - a[1] - y * t); }, along = (l, step) => l.slice(1).flatMap((q, i) => { const n = Math.ceil(hypot(q[0] - l[i][0], q[1] - l[i][1]) / step); return Array.from({ length: n }, (_, k) => [l[i][0] + (q[0] - l[i][0]) * k / n, l[i][1] + (q[1] - l[i][1]) * k / n]); });
const walls = G.walls.map(w => ({ l: ab(w.line), half: w.thick / 2 })); let tight = 9;
for (const [name, way] of Object.entries(WAYS)) for (const p of along(way, 0.2)) for (const w of walls) for (let i = 1; i < w.l.length; i++) { const d = near(p, [w.l[i - 1], w.l[i]]) - w.half; tight = Math.min(tight, d); assert(d > 0.4, `${name}: a wall stands in the way at ${p.map(v => v.toFixed(1))}, ${d.toFixed(2)} m`); }
said.push(`${Object.keys(WAYS).length} ways, nowhere narrower than ${(tight * 2).toFixed(1)} m`);

// ---- the ground as the page grows it: every way can be walked, no hole, the walls stand above the ground they hold
if (!fs.existsSync(path.join(ROOT, 'public/world/sheets/K3/ground.bin'))) { console.log('ok:', said.join('; '), '(no city here: the ground is not grown)'); process.exit(0); }
const { groundOf } = await import('./bake/ground/read.mjs'), region = (await import('../regions/north-beach/ground.js')).default, all = region.areas.some(a => a.name === 'Coit Tower, terrace') ? region : { areas: [...region.areas, ...G.areas], walls: [...(region.walls ?? []), ...G.walls], steps: [...(region.steps ?? []), ...G.steps], drop: [...(region.drop ?? []), ...G.drop] };
const g = await groundOf('K3', made([{ region: 'north-beach', value: all }]).of('K3')), high = (a, b) => g.at(...P.world(a, b)); let worst = 0;
for (const [name, way] of Object.entries(WAYS)) { let was = null; for (const p of along(way, 0.12)) { const y = high(...p); assert(y !== null, `${name}: no ground at ${p.map(v => v.toFixed(1))}`); if (was !== null) { const d = abs(y - was); worst = Math.max(worst, d); assert(d < 0.36, `${name}: a step of ${d.toFixed(2)} m at ${p.map(v => v.toFixed(1))}`); } was = y; } }
for (const [name, a, b, y] of [['terrace', 0, 13, 91.07], ['plaza', 0, -15, 91.16], ['lawn', 2, -22, 90.83], ['round place', 10, -31, 90.38], ['west path', -15.6, 0, 88.46], ['landing', 0, 20, 89.87], ['lower landing', 0, 28, 88.66], ['car park', 10, 50, 86.75], ['walk', 0, 74.6, 86.92]]) assert(abs(high(a, b) - y) < 0.05, `${name} lies at ${high(a, b)?.toFixed(2)} and not at ${y}`);
said.push(`every way can be walked, highest step ${worst.toFixed(2)} m between two spots 12 cm apart`); console.log('ok:', said.join('; '));
