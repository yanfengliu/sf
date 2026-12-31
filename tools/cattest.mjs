// What must stay true of the cats (src/world/assets/cats), checked without a browser: node tools/cattest.mjs
import { performance } from 'node:perf_hooks';
import { B, BONES, NAMES, PARENT, REST, turn } from '../src/world/assets/cats/bones.js';
import { COATS, coat } from '../src/world/assets/cats/coats.js';
import { BUILDS, grow } from '../src/world/assets/cats/grow.js';
import { pack } from '../src/world/assets/cats/pack.js';
import { POSES, put } from '../src/world/assets/cats/pose.js';
import { hold } from '../src/world/assets/cats/still.js';
import { carry, stir } from '../src/world/assets/cats/stir.js';

let bad = 0, n = 0; const t0 = performance.now(), ok = (name, yes, more = '') => { n++; if (!yes) bad++; console.log(`${yes ? 'ok  ' : 'FAIL'} ${name}${more ? '  ' + more : ''}`); }, { hypot, max, min, abs } = Math, D = Math.PI / 180, rest = b => [REST[b * 3], REST[b * 3 + 1], REST[b * 3 + 2]], dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// ---- skeleton
for (const [name, p] of Object.entries(POSES)) { const S = put(p); let nan = 0, off = 0, where = ''; for (let b = 0; b < BONES; b++) { if (![...S.P[b], ...S.Q[b]].every(Number.isFinite) || abs(hypot(...S.Q[b]) - 1) > 1e-6) nan++; const u = PARENT[b]; if (u >= 0 && !/^scap|^neck1/.test(NAMES[b])) { const d = abs(dist(S.P[b], S.P[u]) - dist(rest(b), rest(u))); if (d > off) { off = d; where = NAMES[b]; } } } ok(`pose ${name}: every bone has numbers and keeps its length`, nan === 0 && off < 0.5, `${off.toFixed(2)} mm ${where}`); }

// ---- the coats
{ let out = 0; for (const name of Object.keys(COATS)) { const f = coat(name, 5); for (let i = 0; i < 400; i++) { const c = f((i % 17 - 8) * 9, 20 + i * 0.6, (i % 31 - 15) * 15, { face: i % 5 === 0 ? 1 : 0, tail: i % 7 === 0 ? 1 : 0 }); for (const v of c) if (!(v >= 0 && v <= 1)) out++; } } ok('coats: every colour lies between black and white', out === 0, `${Object.keys(COATS).length} coats, ${Object.keys(BUILDS).length} builds`); ok('coats: at least six, two builds', Object.keys(COATS).length >= 6 && Object.keys(BUILDS).length >= 2); }

// ---- the cat of the film
{ const AT = [-290.728, 46.713, -64.882], DIR = 0.164, city = p => [AT[0] + (Math.cos(DIR) * p[0] + Math.sin(DIR) * p[2]) / 1000, AT[1] + p[1] / 1000, AT[2] + (-Math.sin(DIR) * p[0] + Math.cos(DIR) * p[2]) / 1000], pose = POSES.drape, g = grow({ pose: 'drape', coat: 'orange', seed: 3, thick: 0.12, fine: 1.3 }), again = grow({ pose: 'drape', coat: 'orange', seed: 3, thick: 0.12, fine: 1.3 }), m = 1000;
  ok('film: grown twice it is the same cat', g.n === again.n && g.hair.n === again.hair.n && g.p.every((v, i) => v === again.p[i]) && g.hair.a.every((v, i) => v === again.hair.a[i]), `${g.n} corners, ${g.i.length / 3} triangles, ${g.hair.n} hairs`);
  ok('film: numbers are numbers', g.p.every(Number.isFinite) && g.i.every(i => i < g.n)); let turned = 0, all = 0; const P = i => [g.p[i * 3], g.p[i * 3 + 1], g.p[i * 3 + 2]]; for (let t = 0; t < g.i.length; t += 3) { const a = P(g.i[t]), b = P(g.i[t + 1]), c = P(g.i[t + 2]), u = b.map((v, k) => v - a[k]), v = c.map((q, k) => q - a[k]), x = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], N = g.i[t] * 3, A = hypot(...x); all += A; if (x[0] * g.nrm[N] + x[1] * g.nrm[N + 1] + x[2] * g.nrm[N + 2] < 0) turned += A; } ok('film: its skin looks outwards', turned / all < 0.004, `${(turned / all * 100).toFixed(2)} % of it does not`);
  let deep = 0; for (let i = 0; i < g.n; i++) if (g.kind[i] !== 4) deep = min(deep, pose.bed.at(...P(i))); let hair = 0; const s16 = v => v << 16 >> 16; for (let i = 0; i < g.hair.n; i++) { const a = g.hair.a, o = i * 12; hair = min(hair, pose.bed.at(s16(a[o + 4] >>> 16) / 64, s16(a[o + 5] & 65535) / 64, s16(a[o + 5] >>> 16) / 64)); } ok('film: it lies on the chair, not in it', deep > -1.5 && hair > -4, `skin ${deep.toFixed(2)} mm, hair ${hair.toFixed(2)} mm`); let on = 0; for (let i = 0; i < g.n; i++) if (pose.bed.at(...P(i)) < 4) on++; ok('film: it touches the chair', on > 1500, `${on} corners`);
  const h = B.head, Q = [0, 1, 2, 3].map(k => g.Q[h * 4 + k]), eyes = g.eyes.map(e => turn(Q, [0, 1, 2].map(k => e.c[k] - REST[h * 3 + k])).map((v, k) => v + g.P[h * 3 + k])), mid = city(eyes[0].map((v, k) => (v + eyes[1][k]) / 2)); ok('film: its face is where the camera was told', dist(mid, [-290.611, 46.76, -64.704]) < 0.014, mid.map(v => v.toFixed(3)).join(' '));
  // small movements
  const f = hold({ seed: 3, keys: [{ t: 10, open: [0.1, 0.05] }, { t: 10.4, open: [0.7, 0.1] }] }), eq = (a, b) => JSON.stringify(a) === JSON.stringify(b); let jump = 0; const o = new Float32Array(BONES * 8), w = new Float32Array(BONES * 8), tip = [0, 0, 0]; for (let i = 0; i < 1500; i++) { const t = i / 60; stir(g.P, g.Q, f(t), o); stir(g.P, g.Q, f(t + 1 / 60), w); for (const [b, p] of [[B.earL, [m * 0.09, 100, 200]], [B.tail9, [150, -90, -180]], [B.upL, [100, 60, 180]]]) jump = max(jump, dist(carry(o, b, p), carry(w, b, p))); } void tip; ok('film: the same clock gives the same cat', eq(f(12.345), f(12.345)) && eq(f(10.4).open, [0.7, 0.1])); ok('film: nothing jumps between two pictures', jump < 10, `most ${jump.toFixed(2)} mm in a 60th of a second`);
  const p = pack(g); ok('film: packed for the graphics card', p.hair.a.length % (512 * 12) === 0 && p.corners.under.length === g.n * 4 && p.eyes.length === 2); void D; }

console.log(`${n - bad} of ${n} good, ${((performance.now() - t0) / 1000).toFixed(1)} s`); process.exit(bad ? 1 : 0);
