// The cars parked along the curbs of the whole city (public/world/parked.bin, from tools/bake/seat.mjs): every space the city's survey knows, with the exact seat of a car in it.
// Beyond about 150 m a car is 68 triangles whose windows, wheels and lamps are painted by the shader, drawn a block at a time from one table.
// Closer than that the real models of the detailed streets stand in, taken from a small pool that follows the camera.
// Lots where people come to work or to shop empty in the evening and fill in the morning; along the curbs a car stands day and night. The clock of the sun only jumps (keys, films), so nobody sees a car vanish.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees } from '../../engine/batch.js';
import { LodSet } from '../assets.js';
import { carModels, carSizes, paints } from '../assets/cars.js';
import { KIND } from '../kit.js';
import { CAR, corners, lean, pose } from '../objects.js';

const NEAR = 150, FAR = 4500, CELL = 160, ACROSS = 96, ROOM = 110, BAND = 0.12, WIDE = Math.tan(50 * Math.PI / 360), WHITE = 0;
// How many of the cars that stand in a lot of offices or shops at ten on a weekday are there at an hour. Day 179 is a Tuesday.
const WEEK = [[0, 0.07], [5, 0.08], [7, 0.4], [8.5, 0.9], [9.5, 1], [15, 1], [17, 0.72], [18.5, 0.42], [20.5, 0.24], [22.5, 0.1], [24, 0.07]], REST = [[0, 0.06], [7, 0.08], [9.5, 0.35], [11.5, 0.62], [16, 0.62], [18.5, 0.38], [21, 0.2], [23, 0.1], [24, 0.06]];
export const inLots = (hour, day = 179) => { const L = ((day - 178) % 7 + 7) % 7 > 4 ? REST : WEEK, h = (hour % 24 + 24) % 24; let i = 1; while (L[i][0] < h) i++; const [a, p] = L[i - 1], [b, q] = L[i]; return p + (q - p) * (h - a) / (b - a); };
// Who stands beside whom. The survey gives the spaces, each measured out for one kind of car; who takes it is a matter of this rule: any kind that fits, by how common it is, in any paint; never a kind or a colour that already stands within seven metres (in close rows: beside it), nor, as far as can be, the same kind in the same colour within five places.
// Nobody parks with a ruler either: a short car stands somewhere in a long space, every car a little askew and not quite as far from the curb as the next.
const COMMON = { hatch: 9, sedan: 22, boxy: 5, liftback: 9, crossover: 46, suv: 64, pickup: 15, ev: 8 }, SPARE = 0.3, LONG = { pickup: 0.4 }, BESIDE = 7, TIGHT = 3.4, SUB = 11.5, KEEPS = { van: 1, pickup: 1 };
export function takers(models, sizes = carSizes, colours = paints, salt = 109) { // salt: another number, another city; with this one an old car stands in the row that the film of one minute follows
  const size = models.map(m => sizes.find(s => s.name === m)), fits = size.map(own => KEEPS[own.name] ? [] : size.flatMap((s, i) => COMMON[s.name] && s.length <= own.length + (LONG[s.name] ?? SPARE) && s.width <= own.width + 0.16 ? [[i, COMMON[s.name]]] : [])), which = fits.map(L => Uint8Array.from(L, q => q[0])), often = fits.map(L => Float64Array.from(L, q => q[1])), M = models.length;
  const F = 1 + Math.max(...colours.map(p => p.family)), share = new Float64Array(F), tones = Array.from({ length: F }, () => []); colours.forEach((p, i) => { share[p.family] += p.weight; tones[p.family].push(i); }); const wanted = tones.map(T => Float64Array.from(T, i => colours[i].weight)), isVan = models.map(m => m === 'van'), spares = size.map(own => size.map(s => Math.max(0, own.length - s.length + 0.15)));
  const W = Math.ceil(CELL / SUB), head = new Int16Array(W * W), pairs = new Int32Array(W * W * M), next = new Int16Array(4096), px = new Float32Array(4096), pz = new Float32Array(4096), pk = new Uint8Array(4096), pf = new Uint8Array(4096), w = new Float64Array(16), out = { kind: 0, paint: 0, along: 0, across: 0, turn: 0 }; let n = 0;
  const hash = (a, b) => { let h = Math.imul(a + salt | 0, 0x9E3779B1) ^ Math.imul(b | 0, 0x85EBCA6B); h = Math.imul(h ^ h >>> 15, 0x2C1B3C6D); h = Math.imul(h ^ h >>> 12, 0x297A2D39); return ((h ^ h >>> 15) >>> 0) / 4294967296; };
  const pick = (m, u) => { let sum = 0; for (let i = 0; i < m; i++) sum += w[i]; if (sum <= 0) return -1; u *= sum; for (let i = 0; i < m; i++) if (w[i] > 0 && (u -= w[i]) < 0) return i; return -1; };
  return { fresh() { head.fill(-1); pairs.fill(0); n = 0; }, take(x, z, kind) {
    const gx = Math.min(W - 1, Math.floor((x + 9600) % CELL / SUB)), gz = Math.min(W - 1, Math.floor((z + 3600) % CELL / SUB)), a = Math.round(x * 10), b = Math.round(z * 10); let kinds = 0, close = 0, seen = 0, beside = 0;
    for (let j = Math.max(0, gz - 1); j <= Math.min(W - 1, gz + 1); j++) for (let i = Math.max(0, gx - 1); i <= Math.min(W - 1, gx + 1); i++) for (let q = head[j * W + i]; q >= 0; q = next[q]) { const d = (px[q] - x) ** 2 + (pz[q] - z) ** 2; if (d < BESIDE * BESIDE) { kinds |= 1 << pk[q]; seen |= 1 << pf[q]; if (d < TIGHT * TIGHT) { close |= 1 << pk[q]; beside |= 1 << pf[q]; } } }
    const L = which[kind], m = L.length; let k = -1; for (let round = 0; m && k < 0 && round < 2; round++) { const mask = round ? close : kinds; for (let e = 0; e < m; e++) w[e] = mask >> L[e] & 1 ? 0 : often[kind][e]; k = pick(m, hash(b, a + 7)); } k = k < 0 ? kind : L[k];
    let f = -1, same = 0; for (let q = Math.max(0, gz - 2), q1 = Math.min(W - 1, gz + 2), p0 = Math.max(0, gx - 2), p1 = Math.min(W - 1, gx + 2); q <= q1; q++) for (let p = p0; p <= p1; p++) same |= pairs[(q * W + p) * M + k]; // families in which this kind stands about already
    for (let round = 0; f < 0 && round < 3; round++) { const mask = (round ? beside : seen) | (round < 2 ? same : 0); for (let i = 0; i < F; i++) w[i] = mask >> i & 1 ? 0 : share[i]; const by = round ? beside : seen; if (by & 1) w[3] *= 0.3; if (by & 8) w[0] *= 0.4; /* white and silver are hard to tell apart in the sun */ f = pick(F, hash(a, b)); } if (f < 0) f = Math.floor(hash(a, b) * F); if (isVan[k]) f = 0;
    const T = tones[f], g = wanted[f]; for (let e = 0; e < g.length; e++) w[e] = g[e]; out.kind = k; out.paint = isVan[k] ? WHITE : T[Math.max(0, pick(g.length, hash(a + 11, b + 5)))]; out.along = (hash(a + 3, b - 5) - 0.5) * 0.9 * spares[kind][k]; out.across = (hash(a - 9, b + 1) - 0.35) * 0.17; out.turn = (hash(a + 5, b + 13) - 0.5) * 0.046;
    if (n < 4096) { px[n] = x; pz[n] = z; pk[n] = k; pf[n] = f; next[n] = head[gz * W + gx]; head[gz * W + gx] = n++; pairs[(gz * W + gx) * M + k] |= 1 << f; } return out; } };
}

// ---- a car reduced to seven cuts across its length, measured on the real model
const STATIONS = 7, FACES = []; // face: corners as [station, point], kind. Points: 0 sill, 1 shoulder, 2 roof edge on the left; 3, 4, 5 the same on the right.
for (let s = 0; s < STATIONS - 1; s++) { FACES.push([[s, 0], [s + 1, 0], [s + 1, 1], [s, 1], 0, s], [[s, 1], [s + 1, 1], [s + 1, 2], [s, 2], 1, s], [[s, 2], [s + 1, 2], [s + 1, 5], [s, 5], 2, s], [[s + 1, 3], [s, 3], [s, 4], [s + 1, 4], 0, s], [[s + 1, 4], [s, 4], [s, 5], [s + 1, 5], 1, s]); }
FACES.push([[0, 3], [0, 0], [0, 1], [0, 4], 3, 0], [[0, 4], [0, 1], [0, 2], [0, 5], 3, 1], [[STATIONS - 1, 0], [STATIONS - 1, 3], [STATIONS - 1, 4], [STATIONS - 1, 1], 4, 0], [[STATIONS - 1, 1], [STATIONS - 1, 4], [STATIONS - 1, 5], [STATIONS - 1, 2], 4, 1]);
const VERTS = FACES.length * 4;
function shape(geo, size) {
  const P = geo.attributes.position.array, M = geo.attributes.aMat.array, I = geo.index.array, L = size.length, W = size.width, tri = []; for (let i = 0; i < I.length; i += 3) { const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; tri.push([[P[a], P[a + 1], P[a + 2]], [P[b], P[b + 1], P[b + 2]], [P[c], P[c + 1], P[c + 2]], M[I[i] * 4 + 2] === KIND.GLASS]); }
  // Outline in the plane z: pieces of line, each with the material it lies in.
  const cut = z => { const o = []; for (const t of tri) { const q = []; for (let k = 0; k < 3; k++) { const a = t[k], b = t[(k + 1) % 3]; if ((a[2] <= z) !== (b[2] <= z)) { const f = (z - a[2]) / (b[2] - a[2]); q.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); } } if (q.length === 2) o.push([q[0], q[1], t[3]]); } return o; };
  const topOf = c => { let y = 0, g = false; for (const [a, b, glass] of c) for (let k = 0; k <= 4; k++) { const x = a[0] + (b[0] - a[0]) * k / 4, v = a[1] + (b[1] - a[1]) * k / 4; if (Math.abs(x) < W * 0.24 && v > y) { y = v; g = glass; } } return [y, g]; }, widthAt = (c, y) => { let w = 0; for (const [a, b] of c) if ((a[1] - y) * (b[1] - y) <= 0 || Math.abs(a[1] - y) < 0.03) { const f = Math.abs(b[1] - a[1]) < 1e-5 ? 0 : (y - a[1]) / (b[1] - a[1]); w = Math.max(w, Math.abs(a[0] + (b[0] - a[0]) * Math.max(0, Math.min(1, f)))); } return w; };
  const n = 60, S = Array.from({ length: n }, (_, i) => { const z = (-0.5 + (i + 0.5) / n) * L, c = cut(z), [y, g] = topOf(c); return { z, c, y, g }; }), H = Math.max(...S.map(s => s.y)), roof = S.filter(s => s.y > H - 0.10), r0 = roof[0].z, r1 = roof.at(-1).z, front = S.filter(s => s.z < r0 && s.g), back = S.filter(s => s.z > r1 && s.g), a0 = front.length ? front[0].z : r0 - 0.5, b1 = back.length ? back.at(-1).z : Math.min(r1 + 0.35, L * 0.47);
  const Z = [-L * 0.497, -L * 0.40, Math.min(a0, r0 - 0.12), r0, r1, Math.max(b1, r1 + 0.06), L * 0.497], near = z => S.reduce((m, s) => Math.abs(s.z - z) < Math.abs(m.z - z) ? s : m), belt = Math.min(H - 0.28, Math.max(0.8, near(a0).y - 0.02)), rows = [];
  Z.forEach((z, s) => { const q = near(z), cabin = s === 3 || s === 4, end = s === 0 || s === 6, y2 = end ? Math.min(q.y, near(s ? L * 0.46 : -L * 0.46).y) - 0.04 : q.y, y1 = cabin ? belt : Math.min(belt, y2 - 0.05), w1 = Math.max(widthAt(q.c, Math.min(y1, 0.75)), W * 0.40) * (end ? 0.93 : 1), w2 = Math.min(w1, cabin ? Math.max(widthAt(q.c, H - 0.10), W * 0.30) : w1 * 0.93); rows.push([[w1, 0.0], [w1, y1], [w2, y2]].map(p => [p[0], p[1], z])); });
  const out = new Float32Array(VERTS * 4); FACES.forEach(([a, b, c, d, kind, seg], f) => [a, b, c, d].forEach(([s, p], k) => { const q = rows[s][p % 3]; out.set([p < 3 ? -q[0] : q[0], q[1], q[2], kind * 16 + seg], (f * 4 + k) * 4); })); return out;
}

const VERT = /* glsl */`
${DRAW_ID}
uniform highp sampler2D tCar, tShape; uniform vec3 uSpan; uniform float uLots;
#ifndef SHADOW
out vec3 vP; flat out vec4 vI; flat out float vK; flat out float vFade;
#endif
void main() {
  int k = int(drawn() & 0xFFFFFu) + gl_InstanceID; ivec2 q = ivec2((k & 2047) * 2, k >> 11); vec4 A = texelFetch(tCar, q, 0), B = texelFetch(tCar, q + ivec2(1, 0), 0); float d = distance(A.xyz + vec3(0, 0.8, 0), uCam), t = (uSpan.x - d) / (uSpan.x * ${BAND.toFixed(2)}); // 1 = the real model has taken over
#ifdef SHADOW
  if (t > 0.5) { gl_Position = vec4(2, 2, 2, 1); return; }
#else
  if (t >= 1.0 || d > uSpan.y) { gl_Position = vec4(2, 2, 2, 1); return; } vFade = -max(t, 0.0);
#endif
  if (B.w > 1.0 - float(int(B.z) >> 9) / 15.0 * (1.0 - uLots)) { gl_Position = vec4(2, 2, 2, 1); return; } // gone home, see inLots
  int model = int(B.z) & 15; vec4 S = texelFetch(tShape, ivec2(gl_VertexID, model), 0); vec2 y = vec2(cos(A.w), sin(A.w)), x = vec2(cos(B.x), sin(B.x)), z = vec2(cos(B.y), sin(B.y));
  vec3 p = S.xyz; p = vec3(p.x * z.x - p.y * z.y, p.x * z.y + p.y * z.x, p.z); p = vec3(p.x, p.y * x.x - p.z * x.y, p.y * x.y + p.z * x.x); p = vec3(p.x * y.x + p.z * y.y, p.y, -p.x * y.y + p.z * y.x); vec3 w = A.xyz + p;
#ifndef SHADOW
  vP = S.xyz; vI = vec4(float(int(B.z) >> 4 & 31), B.w, float(model), d); vK = S.w;
#endif
  emit(w, w, vec3(0, 1, 0));
}`;
const FRAG = /* glsl */`
in vec3 vP; flat in vec4 vI; flat in float vK; flat in float vFade; uniform vec3 uPaint[${paints.length}]; uniform vec4 uSize[${carSizes.length}];
vec3 lin(vec3 c) { return c * (c * (c * 0.305306011 + 0.682171111) + 0.012522878); }
void main() {
  vec3 wx = dFdx(vWorld), wy = dFdy(vWorld), N = normalize(cross(wx, wy)); if (vFade < 0.0) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (n < -vFade) discard; }
  int k = int(vK + 0.5), kind = k >> 4, seg = k & 15; vec4 z = uSize[int(vI.z + 0.5)]; vec3 c = lin(uPaint[int(vI.x + 0.5)]); float flag = ${FLAG.PAINT}.0, rough = 0.38, px = length(wx) + length(wy); bool glass = false;
  if (kind == 2) glass = seg == 2 || seg == 4; else if (kind == 1) glass = seg >= 2 && seg <= 4;
  else if (kind == 0) { // sides: wheels, their arches and the dark gap under the sill
    float a = abs(abs(vP.z) - z.w * 0.5), r = length(vec2(a, vP.y - 0.335)); c = mix(c, vec3(0.018), smoothstep(0.41, 0.36, r)); c = mix(c, vec3(0.30, 0.30, 0.31), smoothstep(0.235, 0.20, r)); if (r > 0.34) c = mix(c, vec3(0.012), smoothstep(0.24, 0.19, vP.y)); if (r < 0.41 || vP.y < 0.21) { flag = 0.0; rough = 0.85; } else N = normalize(N + vec3(0, (vP.y - 0.55) * 1.3, 0)); }
  else { // ends: lamps, plate, dark lower grille
    float x = abs(vP.x) / (0.5 * z.y), y = vP.y; c = mix(c, vec3(0.02), smoothstep(0.27, 0.20, y)); if (seg == 0) { float lamp = step(0.58, x) * step(x, 0.93) * step(0.60, y) * step(y, 0.76); c = mix(c, kind == 3 ? vec3(0.62) : vec3(0.30, 0.012, 0.012), lamp); if (kind == 3) c = mix(c, vec3(0.03), step(x, 0.52) * step(0.32, y) * step(y, 0.62)); else c = mix(c, vec3(0.6), step(x, 0.17) * step(0.42, y) * step(y, 0.56)); } }
  if (glass) { c = vec3(0.030, 0.034, 0.038); rough = 0.06; flag = ${FLAG.GLASS}.0; if (px > 0.35) { flag = 0.0; rough = 0.3; } if (kind == 1 && abs(vP.z - z.x * 0.02) < 0.05 + px * 0.2) { c = lin(uPaint[int(vI.x + 0.5)]) * 0.8; flag = 0.0; } }
  c *= 0.88 + 0.12 * vI.y; if (dot(N, vWorld - uCam) > 0.0) N = -N; writeG(c, N, rough, 0.0, flag, 0.0, kind == 0 ? mix(0.45, 1.0, sat(vP.y * 1.6)) : 1.0);
}`;

// Keep contiguous street cells together, in the same order they are drawn.
// Each row's ball contains the full bounds of every cell, including gaps.
export function parkingRows(list) {
  const out = [];
  for (let a = 0, b; a < list.length; a = b) {
    const first = list[a]; b = a + 1;
    while (b < list.length && b < a + 8 && Math.abs(list[b].x - first.x) < 1400 && Math.abs(list[b].z - first.z) < CELL) b++;
    const last = list[b - 1], x = (first.x + last.x) / 2, y = (first.y + last.y) / 2, z = (first.z + last.z) / 2;
    let d = 0;
    for (let i = a; i < b; i++) { const r = list[i]; d = Math.max(d, Math.hypot(r.x - x, r.y - y, r.z - z) + r.r); }
    out.push({ a, b, x, y, z, r: d + 0.01 });
  }
  return out;
}

export class Parked {
  // groundAt(x, z): height of the ground as drawn. coarse(x, z): the coarse ground of the whole city, above which the file gives the seat of each car. busy: how full the streets are, 1 = a weekday morning.
  // now(): hour of the day and day of the year, for the lots that empty in the evening.
  constructor(engine, item, groundAt, coarse, busy = 1, now = () => [10.4, 179]) {
    Object.assign(this, { engine, ground: groundAt, busy, now, lots: 1, hour: '', n: item.n, models: item.models, at: new THREE.Vector3(1e9, 0, 0), zoom: 0 }); const n = item.n, { at, yaw, kind, up, lean: tip, turn, lot } = Object.fromEntries(Object.entries(item.data).map(([k, d]) => [k, d.array])), D = this.D = new Float32Array(4096 * Math.max(1, Math.ceil(n / 2048)) * 4), runs = this.runs = new Map(); let last = -1, run = null; const list = this.list = [], taker = takers(item.models);
    for (let i = 0; i < n; i++) {
      let x = at[i * 2], z = at[i * 2 + 1], y = coarse(x, z) + up[i] / 100; const a = yaw[i] / 720 * Math.PI, o = i * 8, c = Math.floor((z + 3600) / CELL) * ACROSS + Math.floor((x + 9600) / CELL); if (c !== last) taker.fresh(); const { kind: m, paint, along, across, turn: askew } = taker.take(x, z, kind[i]), p = tip[i * 2] / 200; x += along * Math.cos(p) * Math.sin(a) - across * Math.cos(a); z += along * Math.cos(p) * Math.cos(a) + across * Math.sin(a); y -= along * Math.sin(p) + across * Math.sin(tip[i * 2 + 1] / 200);
      D[o] = x; D[o + 1] = y; D[o + 2] = z; D[o + 3] = a + askew; D[o + 4] = tip[i * 2] / 200; D[o + 5] = tip[i * 2 + 1] / 200; D[o + 6] = m | paint << 4 | (lot?.[i] ?? 0) << 9; D[o + 7] = (Math.imul(i + 1, 0x9E3779B1) >>> 0) / 4294967296 * 37.7 % 1;
      if (c !== last) { runs.set(c, run = { a: i, b: i, x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9, z0: 1e9, z1: -1e9 }); list.push(run); last = c; } if (turn[i] < 100 * busy) run.b = i + 1; /* within a cell they come in the order in which the spaces fill */ run.x0 = Math.min(run.x0, x); run.x1 = Math.max(run.x1, x); run.y0 = Math.min(run.y0, y); run.y1 = Math.max(run.y1, y); run.z0 = Math.min(run.z0, z); run.z1 = Math.max(run.z1, z); }
    for (const r of list) { r.x = (r.x0 + r.x1) / 2; r.y = (r.y0 + r.y1) / 2 + 0.8; r.z = (r.z0 + r.z1) / 2; r.r = Math.hypot(r.x1 - r.x0, r.y1 - r.y0 + 2, r.z1 - r.z0) / 2 + 3; }
    this.rows = parkingRows(list);
    const pool = carModels({ far: [22, 70, NEAR] }), least = carModels({ far: [1, 2, 3, 4] }), S = new Float32Array(VERTS * 4 * least.length); least.forEach((m, i) => S.set(shape(m.lods[3].geo, carSizes[i]), i * VERTS * 4));
    // Cell and row spheres already have 3 m around each anchor. A car
    // may pitch and roll, so use the longest rotated vertex from its seat.
    let extent = 0;
    for (let i = 0; i < S.length; i += 4) extent = Math.max(extent, S[i] ** 2 + S[i + 1] ** 2 + S[i + 2] ** 2);
    this.wallPad = Math.max(0, Math.sqrt(extent) - 3);
    const none = new THREE.Matrix4().makeScale(0, 0, 0); this.pools = pool.map(m => new LodSet(engine, m.lods, Array.from({ length: ROOM }, () => ({ m: none, tint: [1, 1, 1] })), { ...m.opts, loose: true })); this.used = pool.map(() => 0); this.none = none;
    const mat = this.mat = gMaterial({ name: 'parked', side: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: { tList: { value: null }, tCar: { value: dataTexture(D, 4096, D.length / 16384, THREE.RGBAFormat, THREE.FloatType) }, tShape: { value: dataTexture(S, VERTS, least.length, THREE.RGBAFormat, THREE.FloatType) }, uSpan: { value: new THREE.Vector3(NEAR, FAR, 0) }, uLots: { value: 1 }, uPaint: { value: paints.map(p => new THREE.Vector3(...p.tint)) }, uSize: { value: carSizes.map(s => new THREE.Vector4(s.length, s.width, s.height, s.wheelbase)) } } }); for (const x of [mat.main, mat.shadow]) x.vertexShader = EXT + x.vertexShader;
    const I = new Uint16Array(FACES.length * 6); FACES.forEach((_, f) => I.set([0, 1, 2, 0, 2, 3].map(v => v + f * 4), f * 6)); const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(I, 1)); const part = { start: [0], count: [I.length] }, group = (scene, m, name) => new Group(engine, scene, geo, m, part, { name, room: 4096 });
    this.view = group(engine.opaque, mat.main, 'parked'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'parked-shadow' + i)); (engine.sets ??= []).push(this);
  }
  matrix(i) { const D = this.D, o = i * 8; return pose(D[o], D[o + 1], D[o + 2], D[o + 3], D[o + 4], D[o + 5]); }
  gone(i) { const o = i * 8, D = this.D; return D[o + 7] > 1 - (D[o + 6] >> 9) / 15 * (1 - this.lots); }
  // Cars around a point, nearest first.
  around(x, z, R) { const D = this.D, out = [], c = v => Math.floor(v / CELL); for (let k = c(z - R + 3600); k <= c(z + R + 3600); k++) for (let i = c(x - R + 9600); i <= c(x + R + 9600); i++) { const r = this.runs.get(k * ACROSS + i); if (!r) continue; for (let j = r.a; j < r.b; j++) { if (this.gone(j)) continue; const d = Math.hypot(D[j * 8] - x, D[j * 8 + 2] - z); if (d < R) out.push([d, j]); } } return out.sort((a, b) => a[0] - b[0]); }
  // Before anything is drawn: hand the real models to the cars around the camera.
  flush() {
    const [h, day] = this.now(), key = h + ' ' + day; if (key !== this.hour) { this.hour = key; const v = inLots(h, day); if (v !== this.lots) { this.lots = this.mat.main.uniforms.uLots.value = v; this.at.set(1e9, 0, 0); } }
    const cam = this.engine.camera, eye = cam.position, zoom = Math.max(1, Math.tan(cam.fov * Math.PI / 360) / WIDE); if (this.at.distanceTo(eye) < 7 && Math.abs(zoom - this.zoom) < 0.02) return; this.at.copy(eye); this.zoom = zoom; let R = NEAR / zoom; const ground = this.ground(eye.x, eye.z), up = Math.max(0, eye.y - ground), flat = up < R ? Math.sqrt(R * R - up * up) : 0, near = flat ? this.around(eye.x, eye.z, flat + 16) : [], D = this.D, n = this.pools.map(() => 0);
    for (const [d, i] of near) { const m = D[i * 8 + 6] & 15; if (n[m] >= ROOM) { R = Math.min(R, Math.hypot(d, up)); break; } this.pools[m].set(n[m]++, this.matrix(i), paints[D[i * 8 + 6] >> 4 & 31].tint); } this.pools.forEach((p, m) => { for (let k = n[m]; k < this.used[m]; k++) p.set(k, this.none); this.used[m] = n[m]; }); this.mat.main.uniforms.uSpan.value.x = R; this.mat.main.uniforms.uSpan.value.y = FAR * 1;
  }
  draw(G, reach, eye, mask) {
    G.spans(true);
    for (const row of this.rows) {
      const inside = sees(row.x, row.y, row.z, row.r);
      if (inside < 0 || Math.hypot(row.x - eye.x, row.y - eye.y, row.z - eye.z) - row.r > reach) continue;
      if (mask && mask.hides(row.x, row.y, row.z, row.r + this.wallPad)) continue;
      for (let i = row.a; i < row.b; i++) {
        const r = this.list[i];
        if ((!inside && sees(r.x, r.y, r.z, r.r) < 0) || Math.hypot(r.x - eye.x, r.y - eye.y, r.z - eye.z) - r.r > reach) continue;
        if (mask && mask.hides(r.x, r.y, r.z, r.r + this.wallPad)) continue;
        G.span(0, r.a, r.b - r.a);
      }
    }
    G.spans(false);
  }
  main(cam) { aim(cam); this.mat.main.uniforms.uSpan.value.y = FAR * WIDE / Math.tan(cam.fov * Math.PI / 360); this.draw(this.view, this.mat.main.uniforms.uSpan.value.y, cam.position, this.engine.opaque.roomMask); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam); this.casts.forEach(g => { g.visible = false; }); const G = this.casts[n]; if (!G || cam.right < 100 && !cam.isPerspectiveCamera) return; aim(cam); this.draw(G, 1e9, eye); }
  find = p => { for (const [, i] of this.around(p.x, p.z, 4)) { const D = this.D, o = i * 8, m = D[o + 6] & 15, s = carSizes[m], a = D[o + 3], c = Math.cos(a), q = Math.sin(a), dx = p.x - D[o], dz = p.z - D[o + 2]; if (Math.abs(dx * c - dz * q) > s.width / 2 + 0.15 || Math.abs(dx * q + dz * c) > s.length / 2 + 0.15 || p.y > D[o + 1] + s.height + 0.5 || p.y < D[o + 1] - 1) continue;
    const g = lean(a, D[o + 4], D[o + 5]), col = paints[D[o + 6] >> 4 & 31].name; return { title: `Parked ${CAR[s.name]}`, text: col[0].toUpperCase() + col.slice(1), parked: [D[o], D[o + 2]], top: [D[o], D[o + 1] + s.height + 0.5, D[o + 2]], y0: D[o + 1] + 0.05, y1: D[o + 1] + s.height + 0.25, slope: [g[0], g[1], D[o], D[o + 2]], near: 0.2, ring: { p: corners(D[o], D[o + 2], a, s.width, s.length), grow: [0, 0, 0, 0] } }; } return null; };
}
