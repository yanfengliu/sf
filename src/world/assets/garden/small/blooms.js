// Flower heads for a camera that goes right in. The dozen mopheads nearest to the lens are taken out of the garden's own meshes (../veg.js, away) and drawn here with every petal round, veined and as thick as it is, each on its own stalk.
//   const b = await openBlooms(engine, store)
//   b.seat(at, normal)            the spot of a petal nearest to a place of the city, for the flower at rest: { head, petal, u, v }
//   b.live(seat, clock)           where that spot is at any second: { p, n, x, y }, with the wind in the bush, the trembling of the single flower and whoever sits on it
//   b.sway(head, clock)           how far the wind has carried a whole head from its place
//   b.press(who, seat, how)       somebody sits on that head. how(clock) -> [{ spot, w, down }], the feet that stand there: on which spot, how much of the weight each carries, 0 to 1, and how many metres it presses the flower down; null: nobody. Without a seat: gone
//   b.yields(spot, down)          how far a spot gives way under one foot that presses it so deep
// Heads move as stiff bodies, exactly as the garden's shader moves the coarser ones, so nothing jumps when one takes over from the other.
import * as THREE from 'three';
import { FLAG, gMaterial, frame } from '../../../../engine/materials.js';
import { compiled } from '../../../../engine/common.js';
import { trickle } from '../../../../engine/trickle.js';
import { PETALS, away, lens } from '../veg.js';
import { aged, hydrangeaLods } from '../hydrangea.js';
import { add, cross, dot, len, norm } from '../math.js';
import { REACH, SIZE, SPAN, X0, Y0 } from './veins.js';
import { Head, spot } from './petal.js';
import { gust, windAt } from './air.js';
import { drop, grown, stand } from './part.js';

const { abs, max, min, sin, cos, sqrt, floor, PI } = Math, TAU = 2 * PI, sat = x => max(0, min(1, x));
const FAR = 0.85, NEAR = 0.20, FINE = 3, HEADS_AT_ONCE = 12, GIVES = 8; // FAR, NEAR: metres from the lens to the head at a normal lens where the two levels begin

// ---- What a single flower does by itself. The same lines stand in the shader below.
const RATE = [5.1, 7.7, 4.3, 9.3], WOBBLE = 0.018, FLUTTER = 0.0022;
const turn = (q, W) => { const a = len(W); if (a < 1e-7) return q; const k = W.map(x => x / a), c = cos(a), s = sin(a), x = cross(k, q), d = dot(k, q) * (1 - c); return q.map((v, i) => v * c + x[i] * s + k[i] * d); };

export const GIVING = GIVES, LIVE = /* glsl */`
uniform vec4 uPhase[2]; uniform vec2 uBreeze, uGiveId[${GIVES}]; uniform vec4 uGive[${GIVES * 2}]; // phases of the trembling now and before, strength of the wind now and before; who sits where, and how far flower and petal give way: now, then before
vec3 turned(vec3 q, vec3 W) { float a = length(W); if (a < 1e-6) return q; vec3 k = W / a; return q * cos(a) + cross(k, q) * sin(a) + k * dot(k, q) * (1.0 - cos(a)); }
// i: 0 now, 1 a picture ago. id: number of the flower, petal 0 to 3, share: how far the corner goes with its flower, v: place along the petal. n is turned as well.
vec3 live(vec3 p, inout vec3 n, vec3 pivot, float share, float id, float petal, float v, int i) {
  vec4 h = uPhase[i]; float g = i == 0 ? uBreeze.x : uBreeze.y; vec3 W = ${WOBBLE} * g * vec3(sin(h.x + id * 2.399963), 0.6 * sin(h.y + id * 4.1), sin(h.z + id * 1.77)); float A = petal < 3.5 ? ${FLUTTER} * g * sin(h.w + id * 5.3 + petal * 1.9) : 0.0;
  for (int k = 0; k < ${GIVES}; k++) if (abs(uGiveId[k].x - id) < 0.5) { vec4 G = uGive[k + i * ${GIVES}]; W += G.xyz; if (abs(uGiveId[k].y - petal) < 0.5) A += G.w; }
  if (petal < 3.5) p -= n * A * pow(max(v, 0.0), 1.6); W *= share; n = turned(n, W); return pivot + turned(p - pivot, W); }
`;
const VERT = /* glsl */`
in vec3 position; in vec4 normal, aU, aK, aB; uniform mat4 uClip; uniform mat3 uMat, uTurn; uniform vec3 uAt; ${LIVE}
#ifndef SHADOW
uniform mat4 uNow, uWas; out vec4 vU; out vec3 vRel; out float vAo; flat out vec4 vK; flat out vec2 vSort;
#else
flat out float vSort;
#endif
void main() {
  float code = floor(aK.x * 255.0 + 0.5), petal = floor(code / 8.0), sort = code - petal * 8.0, id = floor(aK.w * 255.0 + 0.5); vec3 n = normal.xyz, p = live(position, n, aB.xyz, aB.w, id, petal, aU.w, 0);
#ifndef SHADOW
  vec3 n1 = normal.xyz, was = live(position, n1, aB.xyz, aB.w, id, petal, aU.w, 1); vU = aU; vAo = normal.w; vK = aK; vSort = vec2(sort, mod(petal + id, 4.0)); vRel = uMat * p; vWorld = uAt + vRel; vN = normalize(uTurn * n); vCur = uNow * vec4(p, 1.0); vPrv = uWas * vec4(was, 1.0);
#else
  vSort = sort + 8.0 * mod(id * 3.0 + petal, 4.0); if (sort < 1.5) p -= n * clamp(6.0 * dot(normalize(uTurn * n), toLight(uAt)), -1.0, 1.0) * 0.0011; // a petal throws its shade from a seventh of a millimetre inside: its flat facets would shade each other where the sun grazes them
#endif
  gl_Position = uClip * vec4(p, 1.0);
}`;
// The look of a petal at any spot of it, also for what lies under a drop of dew (./dew.js). uTint: colour of the bush, age of the head. uHead: chance number, millimetres in one length of a petal, daylight
export const SKIN = /* glsl */`uniform sampler2DArray tVein; uniform vec4 uTint; uniform vec3 uHead;
// The skin of a petal: a mosaic of cells 38 micrometres wide, each a little dome that glitters. x: 1 in the middle of one, 0 where two meet; y: its chance number
vec2 cells(vec2 p) { vec2 i = floor(p), f = p - i; float a = 9.0, b = 9.0, who = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 c = vec2(x, y), r = hash22(i + c + 7.0), d = c + 0.15 + 0.7 * r - f; float q = dot(d, d); if (q < a) { b = a; a = q; who = r.x; } else if (q < b) b = q; } return vec2(sat((sqrt(b) - sqrt(a)) * 1.6), who); }
struct Skin { float h, vein, wide, cell, chance; };
// m: place on the petal in millimetres, q: the same in lengths of the petal, px: millimetres to a pixel. h: how far the upper side stands out, in millimetres: the veins lie in soft furrows, the fields between them bulge a little, and every cell is a dome of its own
Skin skin(vec2 q, float layer, float px) {
  Skin s; vec2 m = q * uHead.y; vec2 t = textureLod(tVein, vec3((q - vec2(${X0}, ${Y0})) / ${SPAN}, layer), 0.0).rg; float d = t.r * ${REACH} * uHead.y, w = t.g * 0.006 * uHead.y, fine = 1.0 - smoothstep(0.014, 0.034, px);
  s.wide = sat((w - 0.022) / 0.075); s.vein = (0.11 + 0.89 * s.wide) * (1.0 - smoothstep(0.0, 0.018 + 0.05 * s.wide + 0.8 * px, d)) * min(1.0, (2.0 * w + 0.05) / max(px, 1e-4)); vec2 c = fine > 0.0 ? cells(m * 26.0) : vec2(0.5); s.cell = fine * (c.x - 0.5); s.chance = fine * (c.y - 0.5);
  s.h = -(0.0015 + 0.026 * s.wide) * exp(-d * d / (0.004 + 0.050 * s.wide)) + 0.0070 * fine * c.x + 0.07 * (vnoise(m * 0.42 + layer * 9.0) - 0.5) + 0.012 * (vnoise(m * 1.5 + layer * 5.0) - 0.5); return s; }
// Its colour. q: place in lengths of the petal, v: share of the way from its foot to its tip, rim: millimetres to its edge, r: chance number of the petal, sun: how squarely the sun meets the side one sees.
// A petal is deepest in colour at its heart and grows paler outwards; right at the foot is a small eye of green.
vec3 lamina(vec2 q, float v, float rim, float layer, float r, Skin s, float sun) {
  vec2 m = q * uHead.y; float age = uTint.w; vec3 tint = ofHead(uTint.rgb, uHead.x, 1.0);
  vec3 c = bloom(tint, age, r, 0.6 * exp(-rim / 0.55)); float l = lum(c), top = max(max(c.r, max(c.g, c.b)), 0.05), rich = smoothstep(0.08, 0.40, 1.0 - min(c.r, min(c.g, c.b)) / top) * (1.0 - smoothstep(0.25, 0.60, age)); c = max(mix(vec3(l), c, 1.0 + 0.45 * rich), 0.02) * (0.80 + 0.22 * r);
  float eye = 1.0 - smoothstep(0.03, 0.13, v), heart = 1.0 - smoothstep(0.06, 0.62, v), far = smoothstep(0.25, 0.95, v), cloudy = vnoise(m * 0.38 + layer * 13.0 + r * 40.0) - 0.5, spotty = vnoise(m * 2.7 + 90.0) - 0.5, grain = vnoise(m * 11.0 + 40.0) - 0.5;
  c = mix(c, c * vec3(0.76, 0.54, 0.98), 0.85 * heart * rich); c = mix(c, mix(vec3(l), c, 0.72) * 1.06, 0.45 * far * (0.7 + 0.8 * cloudy)); c = mix(c, vec3(0.62, 0.66, 0.44) * (0.4 + 0.6 * l / max(l, 0.35)), 0.55 * eye); c *= 1.0 + 0.22 * cloudy + 0.10 * spotty + 0.07 * grain;
  float fleck = smoothstep(0.900, 0.945, vnoise(m * 1.15 + r * 71.0 + layer * 17.0)) * smoothstep(0.25, 0.7, r); c = mix(c, vec3(0.30, 0.165, 0.075) * (0.6 + 0.8 * l), 0.55 * fleck); // small brown spots, on some petals
  top = max(max(c.r, max(c.g, c.b)), 0.05); c = mix(c, c * c / top, min(0.34 * exp(-rim / 0.35) + 0.80 * s.vein, 0.90)); c *= 0.93 - 0.26 * s.vein + 0.10 * s.cell + 0.10 * s.chance; // deeper at the rim and along the veins
  return c * (1.0 - smoothstep(0.10, -0.20, sun) * 0.42 * s.vein); } // against the light the veins are dark
`;
const FRAG = /* glsl */`
in vec4 vU; in vec3 vRel; in float vAo; flat in vec4 vK; flat in vec2 vSort; uniform float uFade, uLens;
#define MARK ${FLAG.SHADED}.0, 1.0 // thin things know their own shade: they throw it from inside, so the light need not leave a gap before it looks for what is in its way, and no lit strip stays behind a rolled rim
float gRough = 0.84; // how rough: a petal's own cells are smooth domes where one can see them singly
#define ROUGH gRough
${PETALS}${SKIN}
float dn(float f) { return fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * f, vec2(0.06711056, 0.00583715)))); }
vec3 slope(vec3 N, vec3 p, float hx, float hy, float k) { vec3 a = dFdx(p) * k, b = dFdy(p) * k, r1 = cross(b, N), r2 = cross(N, a); float d = dot(a, r1); vec3 g = sign(d) * (hx * r1 + hy * r2); return normalize(abs(d) * N - g); }
// A petal is thin. With the sun behind it one sees the light that has come through, in the colour that is left after the way. The light pass is then told of the side the sun shines on, turned away from the eye as with cloth and glass against the light, or the petal would lie in its own shade.
void through(vec3 c, vec3 N, float ao) {
  vec3 dir = normalize(fromCam()), M = -N; float nl = max(dot(M, uSunDir), 0.0), d = dot(M, dir); if (d < 0.33) M = normalize(M - dir * d) * 0.944 + dir * 0.33; float m = dot(M, uSunDir); if (m < 0.2) { M = normalize(M + uSunDir * (0.2 - m)); m = max(dot(M, uSunDir), 0.12); }
  writeG(min(c * sqrt(c) * 1.18 * (0.12 + 0.88 * nl) / m, vec3(0.93)), M, 0.84, 0.0, MARK, min(1.0, ao * 1.3)); }
void main() {
  float n = dn(uFrameNo); if (n > uFade || (uMacro.w < 0.5 && n > smoothstep(0.15, 0.6, distance(vWorld, uCam) * uLens))) discard;
  int sort = int(vSort.x + 0.5); float side = gl_FrontFacing ? 1.0 : -1.0; vec3 N = normalize(vN) * side, at = vRel * 1000.0; float hue = floor(vK.z * 255.0 + 0.5) / 4.0 + 0.03, r = min(fract(hue) * 1.3, 1.0), age = uTint.w; vec3 tint = ofHead(uTint.rgb, uHead.x, 1.0); if (sort == 1) { N = normalize(cross(dFdx(vRel), dFdy(vRel))); if (dot(N, fromCam()) > 0.0) N = -N; } float ao = vAo * uHead.z, sun = dot(N, uSunDir); // which side the sun is on says the shape of the petal, not its fine relief
  if (sort <= 1) {
    vec2 q = vU.xy * 2.0, dx = dFdx(q), dy = dFdy(q); float layer = vSort.y, px = max(length(dx), length(dy)) * uHead.y, k = max(1.0, 0.010 / max(px, 1e-5)); Skin s = skin(q, layer, px); float rim = vU.z * uHead.y;
    if (sort == 0) { float hx = skin(q + dx * k, layer, px).h - s.h, hy = skin(q + dy * k, layer, px).h - s.h; N = slope(N, at, hx * side, hy * side, k); gRough = mix(0.84, 0.46, 1.0 - smoothstep(0.012, 0.030, px)); }
    vec3 c = lamina(q, vU.w, rim, layer, r, s, sun);
    if (sort == 1) c = mix(c, vec3(0.84, 0.80, 0.80), 0.25); c = min(c, vec3(0.93)); if (sun < 0.0) through(c, N, ao); else petals(c, N, ao); return; }
  float g = vnoise(vec2(vU.x * 11.0, vU.y * 37.0) + vK.y * 91.0), f = vnoise(at.xy * 9.0 + at.z * 7.0); vec3 c; float rough = 0.7;
  if (sort == 2) { c = mix(bloom(tint, age, 0.4, 0.0), vec3(0.62, 0.66, 0.44), 0.45) * (0.80 + 0.25 * g + 0.10 * f) * (1.0 - 0.30 * smoothstep(0.55, 1.0, -vU.z) * smoothstep(0.05, 0.4, vU.y)); rough = 0.5; }
  else if (sort == 3) c = mix(vec3(0.235, 0.300, 0.100), tint * 0.8, 0.22 * aoShare(vU.y)) * (0.8 + 0.4 * g);
  else if (sort == 4) c = mix(vec3(0.78, 0.79, 0.70), tint, 0.35) * (0.86 + 0.2 * g);
  else { float dust = vnoise(at.xy * 24.0 + at.z * 19.0); c = mix(vec3(0.66, 0.58, 0.40), vec3(0.86, 0.82, 0.68), dust) * (0.7 + 0.5 * f); rough = 0.95; }
  petals(min(c, vec3(0.93)), N, ao);
}`;
// A petal lets a quarter of the sun through: one in four of the cells of its shadow stays open, in an even pattern that every petal begins elsewhere and every picture shifts, so that it leaves no grain. The number of a moment lies a little beside a whole one (beat() in engine/shutter.js), so it is rounded, not cut.
const SHADE = /* glsl */`flat in float vSort; uniform float uFrameNo; out vec4 o; void main() { int s = int(vSort + 0.5); ivec2 p = ivec2(gl_FragCoord.xy); if ((s & 7) < 2 && ((p.x + 2 * p.y + (s >> 3) + int(floor(uFrameNo + 0.5))) & 3) == 0) discard; o = vec4(1.0); }`;

export const material = uniforms => gMaterial({ name: 'bloom', vert: VERT, frag: FRAG.replace('aoShare(vU.y)', 'smoothstep(0.5, 0.0, vU.y)'), shadowFrag: SHADE, uniforms, side: THREE.DoubleSide });
// The pushes of now and those of one picture ago, side by side for every petal: [who, now, then]
const pairs = (now, was) => { const L = now.map(a => [a, a, was.find(b => b.id === a.id && b.petal === a.petal)]); for (const b of was) if (!now.some(a => a.id === b.id && a.petal === b.petal)) L.push([b, null, b]); return L; };
export class Blooms {
  constructor(engine, store) { this.engine = engine; this.store = store; this.heads = new Map(); this.sitting = new Map(); this.gone = []; /* leaves and stems the garden leaves out, see ./foliage.js, clear */ this.shown = []; this.on = false; this.moves = true; }
  get plants() { return this.store.flowers; }
  shoots(f) { return hydrangeaLods.last[f.variant].S; }
  head(i, j) { const k = i * 128 + j; let h = this.heads.get(k); if (!h) this.heads.set(k, h = new Head(this.plants[i], this.shoots(this.plants[i])[j], k)); return h; }
  // All heads whose middle is less than R away from a place, the nearest first: [[distance, head], …]
  round(p, R) { const out = [], F = this.plants, wide = R + 0.95; for (let i = 0; i < F.length; i++) { const m = F[i].m; if (abs(m[12] - p[0]) > wide || abs(m[14] - p[2]) > wide || abs(m[13] + 0.6 - p[1]) > wide) continue; this.shoots(F[i]).forEach((s, j) => { if (!s.head) return; const h = this.head(i, j), d = Math.hypot(h.mid[0] - p[0], h.mid[1] - p[1], h.mid[2] - p[2]); if (d < R) out.push([d, h]); }); } return out.sort((a, b) => a[0] - b[0]); }
  seat(at, normal = null) {
    let best = null; for (const [, h] of this.round(at, 0.24)) { const o = normal ? at.map((x, i) => x + normal[i] * 0.02) : add(at, norm(at.map((x, i) => x - h.at[i])), 0.03), q = h.ray(o, normal ? normal.map(x => -x) : norm(h.at.map((x, i) => x - o[i])), 0.06); if (!q) continue; const d = Math.hypot(q.p[0] - at[0], q.p[1] - at[1], q.p[2] - at[2]); if (!best || d < best.d) best = { d, head: h, petal: q.petal, u: q.u, v: q.v, p: q.p, n: q.n, side: q.front ? 1 : -1 }; } return best;
  }
  // ---- Where things are at a second of the city's clock
  sway(h, t) { return windAt(h.mid, h.root, h.weight, h.phase, 0, max(0, h.mid[1] - h.root[1]), t, frame.uWind.value); }
  breeze(h, t) { return gust(h.root[0], h.root[2], t, frame.uWind.value) * frame.uWind.value.z; }
  phases(t) { return RATE.map(w => (t * w) % TAU); }
  // What everybody who sits on head h does to it at that second: [{ id, petal, W, A }], a flower that turns about its stalk and a petal of it that bends. Every foot pushes with what it carries; several on one flower share it.
  gives(h, t) {
    const old = this.given; if (old && old.t === t && old.h === h) return old.out; const L = []; for (const { seat, how } of this.sitting.values()) if (seat.head === h) for (const q of how(t) ?? []) if (q.w > 1e-3 && q.spot.head === h) L.push(q);
    const all = new Map(), one = new Map(), g = norm(h.turn([0, -1, 0])); for (const { spot: s, w } of L) { all.set(s.petal.f, (all.get(s.petal.f) ?? 0) + w); one.set(s.petal, (one.get(s.petal) ?? 0) + w); }
    const out = new Map(); for (const { spot: s, w, down } of L) { const p = s.petal, f = p.f, q = spot(p, s.u, s.v), r = add(q.p, f.pivot, -1), push = g.map(x => x * down / h.r), W = cross(r, push), a = w * 0.7 / max(0.01, dot(r, r)) / max(1, all.get(f)), o = out.get(p) ?? { id: f.i, petal: p.k, W: [0, 0, 0], A: 0, w: 0 }; o.W = add(o.W, W, a); o.A -= dot(push, q.n) * 0.75 / max(0.2, s.v) ** 1.6 * w / max(1, one.get(p)); o.w += w; out.set(p, o); }
    const list = [...out.values()]; if (list.length > GIVES) list.sort((a, b) => b.w - a.w).length = GIVES; this.given = { t, h, out: list }; return list;
  }
  // How far a spot gives way when somebody presses it, and nothing else, `down` metres deep: metres, in the axes of the city
  yields(s, down) { const h = s.head, p = s.petal, q = spot(p, s.u, s.v), r = add(q.p, p.f.pivot, -1), push = norm(h.turn([0, -1, 0])).map(x => x * down / h.r), W = cross(r, push).map(x => x * 0.7 / max(0.01, dot(r, r))), A = -dot(push, q.n) * 0.75 / max(0.2, s.v) ** 1.6; return h.way(add(turn(add(r, q.n, -A * max(s.v, 0) ** 1.6), W), r, -1)); }
  live(seat, t) {
    const { head: h, petal: p, u, v } = seat, s = spot(p, u, v), f = p.f, H = this.phases(t), g = this.breeze(h, t), id = f.i; let W = [sin(H[0] + id * 2.399963), 0.6 * sin(H[1] + id * 4.1), sin(H[2] + id * 1.77)].map(x => x * WOBBLE * g), A = FLUTTER * g * sin(H[3] + id * 5.3 + p.k * 1.9);
    for (const q of this.gives(h, t)) if (q.id === id) { W = add(W, q.W); if (q.petal === p.k) A += q.A; } const w = this.sway(h, t), at = turn(add(add(s.p, s.n, -A * max(v, 0) ** 1.6), f.pivot, -1), W), k = seat.side ?? 1, long = turn([p.m[3], p.m[4], p.m[5]], W);
    return { p: add(h.place(add(f.pivot, at)), w), n: h.normal(turn(s.n, W)).map(x => x * k), y: norm(h.way(long)) };
  }
  press(who, seat, how) { this.given = null; if (seat) this.sitting.set(who, { seat, how }); else this.sitting.delete(who); }
  async open(got) {
    const e = this.engine, T = trickle(e), wait = [], NAME = { P: ['position', 3, false], N: ['normal', 4, true], U: ['aU', 4, true], K: ['aK', 4, true], B: ['aB', 4, true] }, ball = new THREE.Sphere(new THREE.Vector3(), 1.5);
    this.geo = got.heads.map(level => level.map(h => { const g = new THREE.BufferGeometry(); for (const k in NAME) { const [name, size, normalized] = NAME[k], [b, p] = T.buffer(h[k], { size, normalized }); g.setAttribute(name, b); wait.push(p); } const [I, p] = T.buffer(h.I, { index: true }); wait.push(p); g.setIndex(I); g.setDrawRange(0, h.I.length); g.boundingSphere = ball; return g; })); this.count = got.heads.map(l => l.map(h => h.I.length / 3));
    const veins = new THREE.DataArrayTexture(got.veins, SIZE, SIZE, 4); veins.format = THREE.RGFormat; veins.type = THREE.UnsignedByteType; veins.minFilter = veins.magFilter = THREE.LinearFilter; veins.unpackAlignment = 1; veins.needsUpdate = true;
    const four = n => ({ value: Array.from({ length: n }, () => new THREE.Vector4()) }), u = this.u = { uClip: { value: new THREE.Matrix4() }, uNow: { value: new THREE.Matrix4() }, uWas: { value: new THREE.Matrix4() }, uMat: { value: new THREE.Matrix3() }, uTurn: { value: new THREE.Matrix3() }, uAt: { value: new THREE.Vector3() }, uPhase: four(2), uBreeze: { value: new THREE.Vector2() }, uGiveId: { value: Array.from({ length: GIVES }, () => new THREE.Vector2(-9, -9)) }, uGive: four(GIVES * 2), tVein: { value: veins }, uTint: { value: new THREE.Vector4() }, uHead: { value: new THREE.Vector3() }, uFade: { value: 1 }, uLens: lens };
    const mat = this.mat = material(u); wait.push(compiled(e.r, mat.main, mat.shadow));
    const mesh = (m, scene) => { const o = new THREE.Mesh(this.geo[0][0], m); o.name = m.name; o.matrixAutoUpdate = false; o.frustumCulled = false; o.visible = false; o.moves = true; o.onBeforeRender = (_, __, cam) => this.set(o, cam); scene.add(o); return o; };
    this.views = Array.from({ length: HEADS_AT_ONCE + FINE }, () => mesh(mat.main, e.opaque)); this.casts = Array.from({ length: HEADS_AT_ONCE }, () => mesh(mat.shadow, e.casters));
    let there = false; const all = Promise.all(wait).then(() => { there = true; }); while (!there) { T.flush(); await Promise.race([all, new Promise(ok => setTimeout(ok, 8))]); } (e.sets ??= []).push(this); this.on = true; return this;
  }
  // The matrix that takes lengths of the head to a camera's picture, worked out in full precision.
  static lift(out, vp, h, w) { const m = h.M; return out.set(m[0], m[3], m[6], h.at[0] + w[0], m[1], m[4], m[7], h.at[1] + w[1], m[2], m[5], m[8], h.at[2] + w[2], 0, 0, 0, 1).premultiply(vp); }
  set(o, cam) {
    const { u } = this, q = o.now; if (!q) return; /* sent to the card before it has a place */ const h = q.h, M = h.M, N = h.N; Blooms.lift(u.uClip.value, _vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), h, q.sway[0]); u.uFade.value = o.fade; q.H.forEach((v, i) => u.uPhase.value[i].set(...v)); u.uBreeze.value.set(q.g[0], q.g[1]);
    const both = q.both ??= pairs(...q.gives); for (let k = 0; k < GIVES; k++) { const g = both[k]; u.uGiveId.value[k].set(g ? g[0].id : -9, g ? g[0].petal : -9); for (const i of [0, 1]) { const x = g?.[i + 1]; u.uGive.value[k + i * GIVES].set(...(x ? [...x.W, x.A] : [0, 0, 0, 0])); } }
    u.uMat.value.set(M[0], M[3], M[6], M[1], M[4], M[7], M[2], M[5], M[8]); u.uTurn.value.set(N[0], N[3], N[6], N[1], N[4], N[7], N[2], N[5], N[8]); u.uAt.value.set(h.at[0] + q.sway[0][0], h.at[1] + q.sway[0][1], h.at[2] + q.sway[0][2]);
    if (o.material !== this.mat.shadow) { Blooms.lift(u.uNow.value, frame.uCurVP.value, h, q.sway[0]); Blooms.lift(u.uWas.value, frame.uPrevVP.value, h, q.sway[1]); u.uTint.value.set(...h.tint, aged(h.age)); u.uHead.value.set(h.phase, h.r * 208, h.ao); }
    o.material.uniformsNeedUpdate = true;
  }
  // At the start of every picture: which heads are near enough, and where they are now and were one picture ago.
  flush() {
    if (!this.on) return; const cam = this.engine.camera, c = [cam.position.x, cam.position.y, cam.position.z], k = min(1.6, Math.tan(cam.fov * PI / 360) / Math.tan(25 * PI / 180)), T = [frame.uTime.value, frame.uPrevTime.value], reach = FAR / k; const L = reach < 6 ? this.round(c, reach + 0.2) : [], S = this.shown = [];
    const D = L.map(([d, h]) => max(0, d - h.r) * k), limit = min(FAR, D[HEADS_AT_ONCE] ?? 1e9); L.slice(0, HEADS_AT_ONCE).forEach(([, h], i) => { const f = sat((limit - D[i]) / (0.22 * limit)) * grown(this, T[0]); if (f <= 0) return; S.push({ h, f, fine: i < FINE ? sat((NEAR - D[i]) / (0.25 * NEAR)) : 0, sway: T.map(t => this.sway(h, t)), g: T.map(t => this.breeze(h, t)), H: T.map(t => this.phases(t)), gives: T.map(t => this.gives(h, t)) }); });
    away.begin(); for (const { h, f } of S) away.put(h.at, h.r * 1.5, h.phase, f, 0); for (const g of this.gone) if (Math.hypot(g.at[0] - c[0], g.at[1] - c[1], g.at[2] - c[2]) < 14) away.put(g.at, g.r, g.phase, 1, 1); away.end();
    let i = 0; for (const o of this.views) o.visible = false; const show = (q, level, fade) => { const o = this.views[i++]; if (!o) return; o.visible = true; o.now = q; o.fade = fade; o.geometry = this.geo[level][q.h.c]; }; for (const q of S) { if (q.fine > 0) show(q, 0, q.fine * q.f); if (q.fine < 1) show(q, 1, q.f); }
  }
  main() {}
  shadow() { if (!this.on) return; const fine = this.engine.shadows.fine; this.casts.forEach((o, i) => { const q = this.shown[i]; o.visible = !!q && q.f > 0.5; if (o.visible) { o.now = q; o.fade = 1; o.geometry = this.geo[fine && q.fine > 0 ? 0 : 1][q.h.c]; } }); }
  movers(f) { for (const { h } of this.shown) f(h.mid[0], h.mid[1], h.mid[2], h.r * 1.5); }
  // Out of the city again; the garden's own flowers and leaves come back
  leave() { away.begin(); away.end(); this.shown = []; drop(this.engine, this, { meshes: [...this.views ?? [], ...this.casts ?? []], geos: this.geo?.flat(), maps: [this.u?.tVein.value] }); }
}
const _vp = new THREE.Matrix4(); void floor; void sqrt;
export const openBlooms = (engine, store) => stand(new Blooms(engine, store), new Worker(new URL('./build.worker.js', import.meta.url), { type: 'module' }), 'heads', 'flowers');
