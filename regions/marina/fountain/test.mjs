// node regions/marina/fountain/test.mjs: what must hold for the jet in the lagoon, without a page
import assert from 'node:assert/strict';
import { FLIGHT, GUSTS, LONG, ROUND, numbers } from './flight.js';
import { FOOT, WAVES } from './foot.js';
import { WET } from './light.js';
const whole = (v, what) => assert.ok(Math.abs(v - Math.round(v)) < 1e-6, `${what}: ${v} is not a whole number`), TAU = 2 * Math.PI;

// The clock starts over after LONG seconds: everything that swings has to fit into them without a seam
whole(LONG / ROUND, 'rounds of a drop'); for (const [, , f] of FLIGHT.matchAll(/sway\((\w+), ([\d.]+), /g)) whole(+f * LONG, `sway ${f}`); for (const [, , n] of GUSTS) whole(n, 'gust'); for (const w of WAVES) whole(w.w * LONG / TAU, 'wave');
// The jet rises as high as its entry in the list says
{ const n = numbers({ up: 5 }), [v, , at] = n.go; assert.ok(Math.abs(v * v / 19.62 + at - 5) < 0.15, 'height of the jet'); }
// Waves run as fast as water lets them, and none is so steep that it would break
for (const w of WAVES) { const k = w.k, c = Math.sqrt(9.81 / k + 7.28e-5 * k); assert.ok(Math.abs(w.w / k / c - 1) < 0.01, 'speed of a wave'); assert.ok(w.steep < 0.3, 'steepness'); }
// On the strong beat of the film's shot (second 2.375 of its plan, 234.375 of the jet's clock) the falling water hangs as far to the side as at any time of the shot, give or take a fifth of a second
{ const n = numbers({ up: 5 }), drift = t => { let x = 0; for (let a = 0; a < 1; a += 0.02) { const s = t - a; let u = n.air[2]; for (const g of n.gusts) u += g[0] * Math.sin(g[2] * s + g[3]); x += u * 0.02 * (1 - Math.exp(-a * 2)); } return x; }; let best = 0, far = -1; for (let t = 232.5; t < 238.1; t += 0.02) { const d = drift(t); if (d > far) { far = d; best = t; } } assert.ok(Math.abs(best - 234.375) < 0.2, `the gust is seen at ${best.toFixed(2)}`); }
// Every uniform of a piece of shader is declared in it or before it, and only once where the pieces stand together
{ const all = FLIGHT + FOOT, names = [...all.matchAll(/uniform \w+ (\w+)/g)].map(m => m[1]); assert.equal(new Set(names).size, names.length, 'a uniform is declared twice'); for (const u of new Set(FLIGHT.match(/\buJet\w+/g))) assert.ok(new RegExp(`uniform[^;]*\\b${u}\\b`).test(FLIGHT), `${u} is used in flight.js before it is declared`); for (const u of new Set(FOOT.match(/\buJet\w+/g))) assert.ok(new RegExp(`uniform[^;]*\\b${u}\\b`).test(all), `${u} of foot.js is not declared`); assert.ok(WET.includes('uniform vec3 uSun')); }
console.log('the jet in the lagoon: all well');
