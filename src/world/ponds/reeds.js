// What grows along the lakes: belts of bulrush, taller than a person, and tufts of sedge at the very edge. The bake measured from the infrared picture how wide the belts are; every tuft follows from that by rule (belts.js, in a helper).
// A tuft is forty stalks, some broken, some lying at its foot; close by a third of them carry a small drooping head. Nothing is ever swapped for a picture: with distance a stalk is drawn no thinner than a pixel, and in the same measure there are fewer of them, each shrinking away before it is one too many. So the belt keeps its density and colour from an arm's length to the far shore.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees, spend } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { load } from '../load.js';
import { WIDE } from './belts.js';

const N = 40, BLADES = 24, SEG = 5, T = [0, 0.28, 0.55, 0.80, 0.93, 1], THICK = 0.0056, BLADE = 0.0094, BEND = [11, 14.5], ONE = 0.42; // half a stalk and half a blade of sedge in metres; up to BEND a stalk has five pieces, then two; ONE: half the least width in pixels
const PER = (SEG + 1) * 2, HEADS = N * PER, STRANDS = 3; // corners of a stalk; the first corner of the heads, each of three hanging strands of four corners
const PARTS = [[N, [0, 1, 2, 3, 4, 5]], [N, [0, 2, 5]], [20, [0, 2, 5]], [8, [0, 2, 5]], [4, [0, 5]]]; // stalks and their points
const shown = (d, px) => N * THICK / Math.max(THICK, ONE * px * d); // stalks of a tuft at this distance

const VERT = /* glsl */`${DRAW_ID}
uniform highp sampler2D tTuft; uniform vec4 uReed; // tufts: x, ground, z, rank in its patch | height, width, kind (0 bulrush, 1 sedge) + share of dead stalks, depth of the water over its foot; uReed: size of a pixel at one metre, seconds, last seconds
out vec4 vC; const float TT[${SEG + 1}] = float[${SEG + 1}](${T.map(t => t.toFixed(2)).join(', ')});
float gust(vec2 p, float t) { vec2 q = p * 0.021 - uWind.xy * t * 0.16; return 0.35 + 0.9 * vnoise(q) + 0.35 * vnoise(q * 2.7 + 9.1); }
// Point t of stalk j, and which way the stalk runs there. H, W: height and width of the tuft, sort: 0 upright, 1 broken, 2 lying, 3 sedge.
vec3 point(float t, vec2 at, vec4 a, float H, float deep, int sort, out vec3 run) {
  float an = a.x * 6.2832; vec2 d = vec2(cos(an), sin(an)); float h = H * a.z;
  if (sort == 2) { run = vec3(d.x, 0.12 * a.y - 0.03, d.y); return vec3(at.x, deep + 0.02 + 0.05 * a.w, at.y) + run * (t - 0.3) * h * 0.75; }
  if (sort == 3) { vec2 o = normalize(at + d * 0.03); float l = (0.30 + 0.45 * a.y) * h; run = normalize(vec3(o.x * l * 2.0 * t, h * (1.0 - 0.75 * t * t), o.y * l * 2.0 * t)); return vec3(at.x + o.x * l * t * t, h * (t - 0.25 * t * t * t), at.y + o.y * l * t * t); }
  float l = (0.03 + 0.24 * a.y * a.y) * h, k = 0.55; vec2 q = at + d * l * (0.25 * t + 0.75 * t * t); run = normalize(vec3(d.x * l * (0.25 + 1.5 * t), h, d.y * l * (0.25 + 1.5 * t)));
  if (sort == 1 && t > k) { vec2 e = vec2(cos(an + 1.9), sin(an + 1.9)); vec2 q0 = at + d * l * (0.25 * k + 0.75 * k * k); run = normalize(vec3(e.x, 0.45 - 1.3 * a.w, e.y)); return vec3(q0.x, h * k, q0.y) + run * (t - k) * h * 0.95; }
  return vec3(q.x, h * t, q.y); }
void main() {
  int s = int(drawn() & 0xFFFFFu) + gl_InstanceID, id = gl_VertexID, h0 = id - ${HEADS}; bool head = h0 >= 0; int j = head ? h0 / ${STRANDS * 4} : id / ${PER}, c = head ? ${SEG} : (id % ${PER}) >> 1; float u = float(id & 1) * 2.0 - 1.0; vec4 A = texelFetch(tTuft, ivec2((s * 2) % ${WIDE * 2}, s / ${WIDE}), 0), B = texelFetch(tTuft, ivec2((s * 2) % ${WIDE * 2} + 1, s / ${WIDE}), 0); gl_Position = vec4(2, 2, 2, 1); vC = vec4(0);
  vec3 root = A.xyz, e = root - uCam; float d = length(e), H = B.x, W = B.y, g = float(s % 4093), fj = float(j), px = uReed.x * d; bool sedge = B.z >= 1.0; float dead = fract(B.z), one = ${ONE} * px, thick = sedge ? ${BLADE} : ${THICK}, wide = max(thick, one), n = (sedge ? ${(BLADES * BLADE).toFixed(4)} : ${(N * THICK).toFixed(4)}) / wide, f = min(n / 3.0, 1.0);
  float keep = sat(max(n, 3.0) - fj) * sat((f - A.w) / (0.08 * f) + step(1.0, f)) * smoothstep(0.35, 0.7, H / px); if (keep <= 0.0 || sedge && j >= ${BLADES}) return;
  vec4 a = vec4(hash22(vec2(g * 0.713 + 1.3, fj * 1.71 + 4.1)), hash22(vec2(fj * 2.13 + 0.7, g * 0.379 + 7.7))), b = vec4(hash22(vec2(g * 0.291 + 5.9, fj * 0.93 + 8.3)), hash22(vec2(fj * 1.37 + 2.2, g * 0.577 + 3.1))); a.z = 0.62 + 0.38 * sqrt(a.z);
  vec2 at = fract(vec2(fj * 0.7548777 + g * 0.3719, fj * 0.5698403 + g * 0.6113)) - 0.5; at *= W * (sedge ? 0.42 : 1.0); int sort = sedge ? 3 : b.y < 0.10 ? 1 : b.y < 0.18 ? 2 : 0;
  float t = TT[c], m = smoothstep(${BEND[0].toFixed(1)}, ${(BEND[1] - 0.6).toFixed(1)}, d); vec3 run, r2, p = point(t, at, a, H, B.w, sort, run); if (m > 0.0 && c != 0 && c != 2 && c != 5) { vec3 p2 = point(TT[2], at, a, H, B.w, sort, r2); if (c == 1) p = mix(p, mix(vec3(at.x, sort == 2 ? p.y : 0.0, at.y), p2, t / TT[2]), m); else p = mix(p, mix(p2, point(1.0, at, a, H, B.w, sort, r2), (t - TT[2]) / (1.0 - TT[2])), m); }
  float tip = sedge ? 1.08 - 0.93 * t * t : 1.0 - 0.55 * t, half_ = max(thick * tip, one * (0.55 + 0.45 * tip)) * keep; bool bears = !sedge && sort == 0 && b.z < 0.36;
  if (head) { /* a strand leaves the tip, bends over and hangs: corner 0 at the tip, 1 and 2 at its widest, 3 at its end */
    if (!bears || m >= 1.0) return; int k = (h0 / 4) % ${STRANDS}, q = h0 % 4; float w = fract(b.w * 7.31 + float(k) * 0.381), l = (0.030 + 0.036 * a.w) * (0.65 + 0.7 * w) * (1.0 - m), an = 6.2832 * (a.x + float(k) * 0.37 + 0.2 * w); vec3 o = vec3(cos(an), 0.0, sin(an));
    if (q == 3) p += o * l * 0.75 - vec3(0.0, l * 0.62, 0.0); else if (q > 0) p += o * l * 0.42 + run * l * 0.14; run = normalize(o * 0.8 - vec3(0.0, 0.6, 0.0)); half_ = q == 0 ? 0.0 : q == 3 ? 0.0012 : (0.0036 + 0.0034 * w) * keep; }
  vec3 eye = normalize(e + p), sd = cross(run, eye); sd = normalize(sd + vec3(1e-5, 0.0, 0.0)); vec3 nm = normalize(sd * u * 0.8 - eye + vec3(0.0, 0.25, 0.0)); float far = smoothstep(16.0, 90.0, d); nm = normalize(mix(nm, vec3(b.x - 0.5, 0.75, b.w - 0.5) * 1.6 - eye * 0.5, 0.6 * far));
  float g0 = gust(root.xz, uTime) + 0.25 * sin(uTime * (2.0 + a.y) + g + fj), g1 = gust(root.xz, uPrevTime) + 0.25 * sin(uPrevTime * (2.0 + a.y) + g + fj); vec3 sway = sort == 2 ? vec3(0.0) : vec3(uWind.x, 0.0, uWind.y) * uWind.z * H * 0.055 * t * t, w = root + p + sd * half_ * u;
  bool old = b.x < dead || sort == 1 && b.w < 0.8 || sort == 2; vec3 live = mix(vec3(0.036, 0.060, 0.030), vec3(0.082, 0.112, 0.048), b.w), dry = mix(vec3(0.118, 0.104, 0.076), vec3(0.281, 0.250, 0.165), b.w * b.w), col = old ? dry : mix(mix(live, dry * 0.75, 0.55), live, smoothstep(0.0, 0.34, t)); if (sedge) col = old ? dry : live * mix(vec3(1.0), vec3(1.15, 1.30, 0.9), t); if (head || bears && c == ${SEG} && m > 0.0) col = mix(col, vec3(0.132, 0.104, 0.074) * (0.8 + 0.5 * b.x), head ? 1.0 : 0.6 * m);
  if (!sedge) col = mix(col, mix(vec3(0.055, 0.082, 0.038), vec3(0.165, 0.146, 0.102), dead), 0.6 * far); /* far away the eye takes in the whole belt, not its stalks */
  float open = sort == 2 ? 0.35 : 0.22 + 0.78 * smoothstep(0.0, 0.75, t); vC = vec4(col * (0.80 + 0.40 * a.w), open); emit(w + sway * g0, w + sway * g1, nm);
}`;
const FRAG = /* glsl */`in vec4 vC; void main() { writeG(vC.rgb * (0.60 + 0.40 * vC.a), normalize(vN), 0.62, 4.0, ${FLAG.FOLIAGE}.0, 0.28, vC.a); }`;

export class Reeds {
  constructor(engine) { this.engine = engine; }
  // Resolves when everything is on the graphics card and may be drawn.
  open() {
    return this.ready ??= load('ponds.bin', 'reeds').then(async ({ tufts, cells, n }) => {
      const e = this.engine; Object.assign(this, { cells, n }); this.u = { tList: { value: null }, tTuft: { value: spend(dataTexture(tufts, WIDE * 2, Math.ceil(n / WIDE), THREE.RGBAFormat, THREE.FloatType)) }, uReed: { value: new THREE.Vector4(0.001, 0, 0, 0) } };
      const m = this.mat = gMaterial({ name: 'reeds', side: THREE.DoubleSide, shadowSide: THREE.DoubleSide, vert: VERT, frag: FRAG, uniforms: this.u }); for (const x of [m.main, m.shadow]) x.vertexShader = EXT + x.vertexShader;
      const I = [], start = [], count = []; for (const [stalks, at] of PARTS) { start.push(I.length); for (let j = 0; j < stalks; j++) for (let i = 1; i < at.length; i++) { const a = (j * (SEG + 1) + at[i - 1]) * 2, b = (j * (SEG + 1) + at[i]) * 2; I.push(a, a + 1, b + 1, a, b + 1, b); } if (at.length > 3) for (let j = 0; j < stalks * STRANDS; j++) { const a = HEADS + j * 4; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } count.push(I.length - start.at(-1)); }
      const geo = new THREE.BufferGeometry(); geo.setIndex(new THREE.BufferAttribute(new Uint16Array(I), 1)); const parts = { start, count }, room = { room: cells.length / 7 };
      await compiled(e.r, m.main, m.shadow); this.view = new Group(e, e.opaque, geo, m.main, parts, { name: 'reeds', ...room }); this.casts = e.shadows.cams.map((_, i) => new Group(e, e.casters, geo, m.shadow, parts, { name: 'reeds-shadow' + i, ...room })); (e.sets ??= []).push(this);
    });
  }
  // cells: seven numbers each: first tuft, how many, middle x y z, radius, tallest. In a patch the tufts are shuffled, so that the first of them always stand all over it.
  fill(G, eye, far) {
    G.spans(true); const c = this.cells, px = this.px; for (let i = 0; i < c.length; i += 7) { const x = c[i + 2], y = c[i + 3], z = c[i + 4], r = c[i + 5], d = Math.max(Math.hypot(x - eye.x, y - eye.y, z - eye.z) - r, 0.1); if (d > far || c[i + 6] < 0.35 * px * d || sees(x, y, z, r) < 0) continue; const n = shown(d, px); G.span(d < BEND[1] ? 0 : n > 20 ? 1 : n > 8 ? 2 : n > 4 ? 3 : 4, c[i], Math.min(c[i + 1], Math.ceil(c[i + 1] * n / 3) + 1)); } G.spans(false);
  }
  main(cam) { aim(cam); this.px = 2 * Math.tan(cam.fov * Math.PI / 360) / this.engine.h; this.u.uReed.value.x = this.px; this.fill(this.view, cam.position, 1e9); }
  shadow(cam, eye) { const n = this.engine.shadows.cams.indexOf(cam); this.casts.forEach(g => { g.visible = false; }); if (n < 0 || n > 2 || !this.px) return; aim(cam); this.fill(this.casts[n], eye, [30, 80, 220][n]); }
}
