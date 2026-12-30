// Draws everybody who is not close by: the bodies of the crowd (assets/folk) in movements worked out once, thousands of people in a handful of draw calls.
// The helper (near.worker.js) sends pieces of motion a few seconds ahead: from here to there in this time, walking or standing in one of the ways of MOVES (styles.js). Each frame finds everybody's place on their piece.
//   const F = new Distant(engine, crowd, { ground });   ground(x, z): height
//   F.come(slot, body, tall, clock, id, uniform)   who they are decides the colours of their clothes (clothes.js); F.day: another day, other clothes
//     F.piece(slot, move, x0, y0, z0, t0, x1, y1, z1, t1, dir)   F.go(slot, clock)     times on the clock of the page
//   F.fleet = B                           the buses (fleet.js): whoever sits or stands in one is moved with it; places are inside the bus then (the last number of a piece)
//   F.cars = C                            the cars (rolling.js), for those who sit in them (cabs.js)
//   F.cycles = Y                          the bicycles (cycles.js): each is told who rides it, and says how its cranks stand and whether they wait with a foot on the ground
//   F.play = P                            the swings (../play/index.js): P.ride(number, what, clock, dt, t0, t1, o) says where the seat is
//   F.held[slot] = 0 … 1                  how far a body of the crowd itself has taken over
// Whoever writes, calls, takes a picture or drinks has the phone or cup in hand up to REACH metres: the movements are worked out with it (assets/folk/hold.js), and it is drawn as one more piece on the same row of the table.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { DRAW_ID, EXT, Group, aim, dataTexture, sees } from '../../engine/batch.js';
import { KIND } from '../assets/folk/cast.js';
import { POINTS } from '../assets/folk/deform.js';
import { B, COUNT } from '../assets/folk/rig.js';
import { ROW } from '../assets/folk/pose.js';
import { FIRST, FRAMES, HOW, KIT, LAST, LEAN, PER, ROUND, SECOND, SHARE, pose } from './poses.js';
import { STUFF_GLSL } from '../assets/folk/things.js';
import { MOVES, M, SEAT, TREAD, down, seated, playing, boardReach } from './styles.js';
import { Clothes, DYE, MANE } from './clothes.js';
import { CARS } from './cabs.js';
import { Dishes } from './dishes.js';
import { PLAYS, PUSHER } from '../play/swing.js';

const SWUNG = 105 /* metres at which a racket or a bat is seen */, REACH = 48, BAND = 16, FINE = 4.5, HANDS = 512;
const BERTH = 0.8 /* metres somebody keeps from the viewer's eye */, RING = 16, W = 13, WIDE = 4096, LEVELS = [0, 13, 36, 95, 1100], FADE = 0.14, SOFT = 0.35, SLOW = 0.9 /* seconds of a change of posture, and of sitting down or getting up */, FOOT_DOWN = 0.7 /* from the saddle to the ground */, OFF = 0.30, DOWN = 0.72 /* shares of a hop spent on the way up and in the air (act/play.js) */, perched = m => m === M.swing || m === M.slide /* drawn round the seat, not round the feet */, SHADE_FAR = 170, wrap = a => { if (a >= -Math.PI && a <= Math.PI) return a; a %= 6.283185307179586; return a > Math.PI ? a - 6.283185307179586 : a < -Math.PI ? a + 6.283185307179586 : a; }, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function lastFraction(u, C, dt, t0, t1) {
  return u > 0 && u < 1 && dt > 0 ? Math.min(dt, C - t0) / (t1 - t0) : 0;
}

// The camera checks every active slot in every frame. Scale first and
// carry the rounding error of the first sum into the third square.
// This keeps the ordinary three-coordinate case allocation-free.
export function eyeDistance(dx, dy, dz) {
  const scale = Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz));
  return scaledDistance(dx, dy, dz, scale);
}

function scaledDistance(dx, dy, dz, scale) {
  if (!scale || !Number.isFinite(scale)) return Math.hypot(dx, dy, dz);
  const x = dx / scale, y = dy / scale, z = dz / scale;
  const a = x * x, b = y * y, sum = a + b;
  return Math.sqrt(sum + (z * z - ((sum - a) - b))) * scale;
}

// Relative to bind height. All shoe vertices are below .10 and all
// fingertips above .40. Joined hems span both legs below this cutoff.
export const SHOE = .10, THIGH = .40, DRAPE = 1.4;

const VERT = /* glsl */`precision highp int; precision highp usampler2D; in uvec4 aI; in vec2 aUv; uniform highp sampler2D tMen, tAtlas, tWho, tDye;${POINTS}${DRAW_ID}
out vec2 vUv; flat out ivec2 vK; flat out float vFade; out float vThin;
#ifndef SHADOW
out vec3 vC, vT; out vec4 vM; out float vUp; flat out int vDye;
#endif
void posed(int row, int from, uvec4 b, out vec4 r0, out vec4 r1, out vec4 r2) { r0 = r1 = r2 = vec4(0.0); for (int i = 0; i < 4; i++) { float w = float(b.y >> (i * 8) & 255u) / 255.0; if (w == 0.0) break; int k = int(b.x >> (i * 8) & 255u) * 3 + from; r0 += w * texelFetch(tAtlas, ivec2(k, row), 0); r1 += w * texelFetch(tAtlas, ivec2(k + 1, row), 0); r2 += w * texelFetch(tAtlas, ivec2(k + 2, row), 0); } }
void main() {
  uint e = listed(); int k = int(e & 0xFFFFFu), who = int(drawn() >> 20); ivec2 q = ivec2((k & 1023) * 4, k >> 10); vec4 a = texelFetch(tMen, q, 0), o = texelFetch(tMen, q + ivec2(1, 0), 0), c = texelFetch(tMen, q + ivec2(2, 0), 0), d = texelFetch(tMen, q + ivec2(3, 0), 0);
  ivec2 s = spot(int(texelFetch(tWho, ivec2(0, who), 0).x + 0.5) + int(aI.x)); vec4 P = texelFetch(tPt, s, 0); uvec4 b = texelFetch(tBw, s, 0); vec4 r0, r1, r2, u0, u1, u2; int cx = int(c.x), cy1 = int(c.y), from = c.w >= 4.0 ? ${COUNT * 3} : 0; c.w = mod(c.w, 4.0); posed(cx & 16383, from, b, r0, r1, r2); if (c.z > 0.0) { posed(cy1 & 16383, from, b, u0, u1, u2); r0 = mix(r0, u0, c.z); r1 = mix(r1, u1, c.z); r2 = mix(r2, u2, c.z); } if (d.y > 0.01) {
    int was = int(d.x); float blend = d.y;
    if (d.x < 0.0) {
      int j = -was - 1;
      vec3 link = texelFetch(tMen, ivec2(j & 4095, j >> 12), 0).xyz;
      was = int(link.x); d.xy = link.yz;
    }
    posed(was & 16383, (was >> 14) * ${COUNT * 3}, b, u0, u1, u2);
    r0 = mix(r0, u0, blend); r1 = mix(r1, u1, blend); r2 = mix(r2, u2, blend);
  }
  vec4 p = vec4(P.xyz, 1.0); vec3 m = vec3(dot(r0, p), dot(r1, p), dot(r2, p)) * c.w, n = unoct(P.w); n = vec3(dot(r0.xyz, n), dot(r1.xyz, n), dot(r2.xyz, n)); float cy = cos(a.w), sy = sin(a.w), cq = cos(o.w), sq = sin(o.w); mat3 Y = mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy);
  // The two optional foot pins follow the ordinary instances. Keep
  // the sole rigid and distribute the bend along the shin and thigh.
  if (d.x < 0.0 && P.y < -${THIGH} * d.y) {
    int base = -int(d.x) - 1, side = P.x < 0.0 ? 1 : 0, foot = base + side;
    vec4 pin = texelFetch(tMen, ivec2(foot & 4095, foot >> 12), 0);
    // A skirt connects the legs. Widen the shared region above the
    // shoes, so neighbouring vertices cannot follow opposite feet.
    float rise = P.y + ${SHOE} * d.y;
    float width = texelFetch(tDye, ivec2(3, who + 1), 0).x * rise;
    if (width > abs(P.x)) {
      int other = base + 1 - side;
      vec4 next = texelFetch(tMen, ivec2(other & 4095, other >> 12), 0);
      pin = mix(pin, next, 0.5 * (1.0 - abs(P.x) / width));
    }
    mat2 turn = mat2(pin.x, -pin.y, pin.y, pin.x);
    float w = 1.0 - max(0.0, rise / ((${SHOE} - ${THIGH}) * d.y));
    m.xz = mix(m.xz, turn * m.xz + pin.zw, w);
    n.xz = mix(n.xz, turn * n.xz, w);
  }
  vK = ivec2(int(aI.z), who); vUv = aUv; vFade = fadeOf(e); vThin = float(b.w >> 8 & 255u);
#ifndef SHADOW
  vDye = (cx >> 14 & 255) | (cy1 >> 14 & 255) << 8 | (cx >> 22 | cy1 >> 22 << 2) << 20; vUp = P.y - texelFetch(tDye, ivec2(0, who + 1), 0).w + (abs(P.x) > 0.24 ? 1.0 : 0.0); vC = vec3(0.0); vT = vec3(0.0); vM = vec4(0.0); if (vK.x == ${KIND.PROP}) { vC = P.xyz; vM.xy = vec2(floor(d.x), fract(d.x)); } if (vK.x == ${KIND.FACE} || vK.x == ${KIND.CARD}) { vec3 t = octDec(vec2(b.w >> 16 & 255u, b.w >> 24) / 255.0 * 2.0 - 1.0); t = Y * normalize(vec3(dot(r0.xyz, t), dot(r1.xyz, t), dot(r2.xyz, t))); vT = t; vM = vec4(t.xy * t.xy, t.xx * t.yz); vC.z = t.y * t.z; }
#endif
  vec3 m1 = Y * m, m0 = vec3(cq * m.x + sq * m.z, m.y, -sq * m.x + cq * m.z); n = Y * n; if (d.z != 0.0 || d.w != 0.0) { vec3 w = vec3(d.w, 0.0, -d.z); float s1 = 1.0 / (1.0 + sqrt(max(0.0, 1.0 - d.z * d.z - d.w * d.w))); vec3 t1 = cross(w, m1), t0 = cross(w, m0), tn = cross(w, n); m1 += t1 + cross(w, t1) * s1; m0 += t0 + cross(w, t0) * s1; n += tn + cross(w, tn) * s1; } // leaning with the floor of a bus on a hill
  emit(a.xyz + m1, o.xyz + m0, n);
}`;
// The same picture as the crowd's own for people farther than its close-up treatment, so that nobody changes when they are handed over.
const FRAG = /* glsl */`precision highp int; in vec2 vUv; in vec3 vC, vT; in vec4 vM; in float vThin, vUp; flat in int vDye; flat in ivec2 vK; flat in float vFade; uniform highp sampler2DArray tSC, tSN; uniform highp sampler2D tWho, tDye; uniform float uFew;${DYE}${MANE}${STUFF_GLSL}
void hair(vec3 c, vec3 mean, vec3 N, float thin, vec2 r) { // vDye: 16 bits the clothes, from the 20th on the shade of the hair
  float sleek = sat((texelFetch(tWho, ivec2(4, vK.y), 0).w - 0.32) / 0.32), lift = lum(c) / max(lum(mean), 1e-4); if (vDye >> 20 > 0) c = maned(c, vK.y, vDye >> 20, thin); vec3 X = normalize(abs(N.y) < 0.9 ? vec3(N.z, 0.0, -N.x) : vec3(0.0, -N.z, N.y)), Y = cross(N, X); mat3 M = mat3(vM.x, vM.z, vM.w, vM.z, vM.y, vC.z, vM.w, vC.z, 1.0 - vM.x - vM.y); vec3 MX = M * X, MY = M * Y; float an = 0.5 * atan(2.0 * dot(X, MY), dot(X, MX) - dot(Y, MY) + 1e-6); if (dot(X * cos(an) + Y * sin(an), vT) < 0.0) an += PI; an /= 2.0 * PI; float sf = sat(0.5 + (lift - 1.0) * 0.9 * (1.3 - sleek));
  writeX(c, N, mix(0.50, 0.30, sleek), ${FLAG.HAIR}.0, uint(floor(fract(an + 1.0) * 255.0 + r.x)) & 255u | uint(thin * 15.0 + 0.5) << 8 | uint(clamp(sat(lift * 0.5) * 15.0 + r.y, 0.0, 15.0)) << 12 | uint(sf * 255.0) << 16, 1.0); }
void main() {
  if (abs(vFade) < 0.999) { float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy + 5.588238 * uFrameNo, vec2(0.06711056, 0.00583715)))); if (vFade > 0.0 ? n > vFade : n < -vFade) discard; }
  int kind = vK.x; float who = float(vK.y), nz = ign(gl_FragCoord.xy, uFrameNo); vec2 rn = vec2(nz, fract(nz * 7.31 + 0.37)), d1 = dFdx(vUv), d2 = dFdy(vUv), gx = d1 * exp2(uMipBias), gy = d2 * exp2(uMipBias); vec3 p1 = dFdx(vWorld), p2 = dFdy(vWorld), Ng = normalize(vN);
  if (kind == ${KIND.CARD} || kind == ${KIND.GLASS}) { vec4 h = textureGrad(tSC, vec3(vUv, uFew + who), gx, gy); if (h.a < 0.20 + 0.55 * nz) discard; if (kind == ${KIND.GLASS}) { writeG(h.rgb, Ng, 0.08, 0.0, 0.0, 0.0, 1.0); return; } hair(h.rgb, textureLod(tSC, vec3(vUv, uFew + who), 4.5).rgb, Ng, 1.0, rn); return; }
  if (!gl_FrontFacing) Ng = -Ng; if (kind == ${KIND.PROP}) { vec3 q; float r, metal, glow; stuff(int(vUv.x * 32.0), vC, vM.y, vM.x, uTime, q, r, metal, glow); writeG(q, Ng, r, metal, 0.0, glow, 1.0); return; } float side = kind == ${KIND.CLOTH} ? 0.0 : 1.0; vec3 L = vec3(vUv, who * 2.0 + side), c = textureGrad(tSC, L, gx, gy).rgb; vec2 t = textureGrad(tSN, L, gx, gy).rg * 2.0 - 1.0, g = textureGrad(tSN, L + vec3(0.0, 0.0, uFew), gx, gy).rg; t.y = -t.y;
  vec3 q1 = cross(p2, Ng), q2 = cross(Ng, p1), T = q1 * d1.x + q2 * d2.x, Bt = q1 * d1.y + q2 * d2.y; float k = inversesqrt(max(dot(T, T), dot(Bt, Bt)) + 1e-20); vec3 N = normalize(T * k * t.x + Bt * k * t.y + Ng * sqrt(max(0.05, 1.0 - dot(t, t))));
  if (kind == ${KIND.MOUTH}) { writeG(c * 0.8, N, 0.30, 0.0, 0.0, 0.0, 0.45); return; }
  if (g.g > 0.30 + 0.40 * nz) { writeX(c, N, side > 0.5 ? mix(0.60, 0.36, sat(g.r * 2.2)) : mix(0.66, 0.50, sat(g.r * 1.6)), ${FLAG.SKIN}.0, pack8(Ng, rn) | uint(clamp(log2(5.0) / 0.45 + rn.x, 0.0, 15.0)) << 16 | uint(clamp((vThin / 6.0 - 1.6) / 1.7 + rn.y, 0.0, 15.0)) << 20, 1.0); return; }
  if (kind == ${KIND.FACE} && texelFetch(tWho, ivec2(0, vK.y), 0).z < 0.5) { hair(c, textureLod(tSC, L, 4.5).rgb, Ng, 0.0, rn); return; }
  vec3 m0 = textureLod(tSC, L, 5.0).rgb; int cloth = vDye & 65535; if (side < 0.5 && cloth > 0) c = dyed(c, m0, vK.y, cloth, vUp); float y0 = lum(m0); m0 = 0.019 * exp(-y0 / 0.035) * mix(vec3(1.0), m0 / max(y0, 0.003), 0.6); c = c * (1.0 + 0.65 * lum(m0) / max(y0, 0.006)) + 0.35 * m0; writeG(c, N, mix(0.90, 0.40, sat(g.r * 1.6)), 0.0, ${FLAG.CLOTH}.0, 0.0, 1.0);
}`;
const SHADE = /* glsl */`precision highp int; in vec2 vUv; flat in ivec2 vK; flat in float vFade; uniform highp sampler2DArray tSC; uniform float uFew; out vec4 o; void main() { if (vK.x == ${KIND.CARD} && texture(tSC, vec3(vUv, uFew + float(vK.y))).a < 0.5) discard; o = vec4(1.0); }`;

const ORDER = [M.walk, M.idle, M.look, M.phone, M.chat, M.listen, M.photo, M.call, M.drink, M.sit, M.sitphone, M.drive, M.aboard, M.cycle, M.halt, M.hold, M.watch, M.rest, M.sittalk, M.sitlisten, M.read, M.nod, M.grass, M.legs, M.picnic, M.squat, M.kneel, M.eat, M.coffee, M.run, M.swing, M.crawl, M.climb, M.slide, M.hop, M.pushswing, M.racket, M.shuffle, M.forehand, M.backhand, M.service, M.dribble, M.shoot, M.pass, M.kick]; // which movements are worked out first when nobody near the camera is waiting for one
const INSTEAD = { [M.run]: M.walk, [M.rollskate]: M.walk, ...Object.fromEntries([M.racket, M.shuffle, M.forehand, M.backhand, M.service, M.dribble, M.shoot, M.pass, M.kick, M.pushswing, M.hop, M.stretchleg, M.taichi, M.guitar, M.ready, M.fielding, M.batwait, M.bat, M.pitch, M.throw, M.catch, M.field, M.crouch, M.bump, M.set, M.spike, M.serveup, M.bowl, M.toss, M.frisbee, M.cheer, M.clap].map(m => [m, M.idle])) }; // what is shown until such a movement is known
// What somebody has with them for as long as they play: [its number in KIT, the bit of a row in which it has its place]. Bit 1: in the right hand like a racket, 2: over the left hand, 4: under the feet.
const GEAR = [null, [3, 1], [4, 2], [5, 1], [6, 4], [7, 1], [8, 4]], NONE = 255, TAKES = new Uint8Array(MOVES.length).fill(NONE, M.swing); // by the movement: 0 whatever they had, NONE nothing
for (const [g, ...l] of [[0, 'run', 'shuffle', 'cheer', 'clap'], [1, 'racket', 'forehand', 'backhand', 'service'], [2, 'fielding', 'pitch', 'throw', 'catch', 'field', 'crouch'], [3, 'batwait', 'bat'], [4, 'board', 'boardpush', 'ollie'], [5, 'guitar'], [6, 'rollskate']]) for (const n of l) TAKES[M[n]] = g;
const CLUBS = new Set([M.walk, M.idle, M.look, M.run, M.chat, M.listen, M.racket, M.shuffle, M.forehand, M.backhand, M.service]), MITTS = new Set([M.walk, M.idle, M.look, M.run, M.chat, M.listen, M.shuffle, M.fielding, M.crouch, M.cheer, M.clap]); // movements in whose rows a racket or a bat, and a glove, get their place from the hand
const W0 = {}; // where a swing is

// Only preview one continuously timed step, never a route edit,
// a vehicle, or a rise beyond the tilt the feet can follow.
// Leave a little room below the 1.7 radian limit for changes of pace.
const PREVIEW = .09, TWIST = 1.64, PINS = 9;
function smooth(t) { return t * t * (3 - 2 * t); }
function gentle(a, i) {
  const x = a[i + 5] - a[i + 2], y = a[i + 6] - a[i + 3], z = a[i + 7] - a[i + 4];
  return y * y <= .18 * .18 * (x * x + z * z);
}
function joined(a, i, b, j, slopes = true) {
  return !a[i + 12] && !b[j + 12] && a[i + 9] === b[j + 9] && a[i + 1] === b[j]
    && a[i + 5] === b[j + 2] && a[i + 7] === b[j + 4] && a[i + 6] === b[j + 3]
    && (a[i + 3] === a[i + 6] && b[j + 3] === b[j + 6] || slopes && gentle(a, i) && gentle(b, j));
}
function preview(run, speed) {
  // Start walking turns about one shoe placement ahead of the hips.
  return run ? .14 : clamp(.36 / speed, .2, .30);
}
function pace(a, i) {
  return Math.hypot(a[i + 5] - a[i + 2], a[i + 6] - a[i + 3], a[i + 7] - a[i + 4]) / (a[i + 1] - a[i]);
}

// Predict how far the torso will turn between landing and lift, using
// the same exponential response as flush. Aim the swinging foot into
// the excess so the planted leg stays within its existing twist limit.
const landing = { x: 0, z: 0, turn: 0 };
function aimStep(a, i, b, j, now, until, stance, stride, side, scale, running) {
  const v = pace(a, i), lead = preview(running, v);
  const left = (a[i + 1] - now) * v - until * stride, end = stance * stride - left;
  if (left <= 0 || end <= -lead * v) return;
  const next = pace(b, j), start = a[i + 8], finish = b[j + 8], bend = wrap(finish - start);
  const before = Math.exp(-8 * Math.max(0, lead - left / v));
  const after = Math.exp(-8 * (lead + end / (end > 0 ? next : v)));
  const turn = bend * (before - after), bias = turn - clamp(turn, -TWIST, TWIST);
  if (!bias && (running || left >= .5 * stride)) return;
  landing.turn = bias;
  landing.x = landing.z = 0;
  if (running) return landing; // no double support phase
  // The walking ankle lands a quarter stride ahead along the route.
  // Leave room for the opposite heel a half stride after this one.
  const yaw = start + (1 - before) * bend + bias, sn = Math.sin(yaw), cs = Math.cos(yaw);
  const fore = stride * .25, first = Math.min(left, fore);
  const sx = Math.sin(start), sz = Math.cos(start), ex = Math.sin(finish), ez = Math.cos(finish);
  const x = sx * first + ex * (fore - first), z = sz * first + ez * (fore - first);
  const out = .5 * stride - left, half = .5 * stride - Math.max(0, out);
  const facing = start + bend * (1 - Math.exp(-8 * Math.max(0, lead + out / (out > 0 ? next : v))));
  const heel = fore - .065 * scale;
  const dx = sx * half + ex * Math.max(0, out) + Math.sin(facing) * heel - Math.cos(facing) * side - x - cs * side;
  const dz = sz * half + ez * Math.max(0, out) + Math.cos(facing) * heel + Math.sin(facing) * side - z + sn * side;
  const along = clamp(dx * sn + dz * cs, -.085 * scale, .20 * scale);
  const nx = dx - sn * along, nz = dz - cs * along, gap = Math.hypot(nx, nz) || .001;
  const move = Math.max(0, .115 * scale / gap - 1);
  // When the foot is already pointing through the bend, a small
  // adjustment still keeps the leg from reaching behind the body.
  const amount = bias ? 1 : .10 * smooth(clamp((.5 - left / stride) * 4, 0, 1));
  landing.x = (x - sn * fore - nx * move) * amount;
  landing.z = (z - cs * fore - nz * move) * amount;
  return landing;
}

// A tight turn can bring the swinging toe through the supporting
// shoe. Estimate both midfeet in body space using the forward curve
// from walk.js. Ease only the airborne foot outward, never the stance.
function clearStep(pen, offset, phase, stride, scale, running, weight) {
  const left = phase >= .5, step = left ? phase - .5 : phase, t = step + .5;
  if (t <= (running ? .5 : .62)) return;
  const sign = left ? 1 : -1, j = offset + (left ? 0 : 4), q = offset + (left ? 4 : 0);
  const u = running ? step * 2 : (t - .62) / .38;
  const w = .55 * u * u * u * (u * (u * 6 - 15) + 10) + .45 * u * u * (2.5 - 1.5 * u);
  const side = .055 * sign * scale, swing = (.25 - t + w) * stride + .075 * scale, plant = (.25 - step) * stride + .075 * scale;
  const dx = side * (pen[j] + pen[q]) + swing * pen[j + 1] - plant * pen[q + 1] + pen[j + 2] - pen[q + 2];
  const dz = swing * pen[j] - plant * pen[q] - side * (pen[j + 1] + pen[q + 1]) + pen[j + 3] - pen[q + 3];
  const room = .12 * scale * (Math.abs(pen[j + 1]) + Math.abs(pen[q + 1]));
  const push = clamp(.10 * scale + room - sign * dx, 0, (running ? .10 : .20) * scale);
  const fade = clamp((.50 - Math.abs(dz) / scale) * 3.5, 0, 1), air = 4 * u * (1 - u);
  pen[j + 2] += sign * push * smooth(fade) * smooth(air) * weight;
}

// When a reversal arrives with a foot already planted it is too late
// to re-aim it. Limit the torso instead. Count the exact fraction of
// the frame after toe-off so a late turn follows the same path at
// different refresh rates.
function supportedTurn(a, phase, run, support, body, step, turn, target, dt) {
  for (let i = 0; i < 2; i++) {
    const twist = a[3 * i];
    if (Math.abs(twist - turn) <= 1.69) continue;
    const t = (phase + i * .5) % 1, k = 4 * body + 2 * i;
    const plant = run ? support[k] / FRAMES[M.run] : 0, lift = run ? support[k + 1] / FRAMES[M.run] : .62;
    if (t < plant || t >= lift) continue;
    const cap = clamp(turn, twist - 1.69, twist + 1.69), released = step ? Math.max(0, 1 - (lift - t) / step) : 0;
    const next = cap + (target - cap) * (1 - Math.exp(-8 * released * dt));
    if (Math.abs(next) < Math.abs(turn)) turn = next;
  }
  return turn;
}

// At a bend the two path grades give the forward and transverse
// components of one floor normal. Retain that cross slope under the
// planted foot. For nearly parallel paths just rotate the old normal.
function crossSlope(a, now, dir, lie, previous, entering, p, j, left, duration) {
  let across = 0;
  if (a?.length === PINS) {
    const u = clamp((a[7] + 1.4 - now) * 1.25, 0, 1);
    across = a[6] * smooth(u);
    if (entering !== undefined) {
      const angle = entering - dir, cs = Math.cos(angle), sn = Math.sin(angle);
      a[6] = across = Math.abs(sn) > .33 ? (previous - lie * cs) / sn : previous * sn + across * cs;
      a[7] = now;
    }
  }
  if (j >= 0) {
    const angle = p[j + 8] - dir;
    const grade = (p[j + 3] - p[j + 6]) / Math.hypot(p[j + 5] - p[j + 2], p[j + 6] - p[j + 3], p[j + 7] - p[j + 4]);
    const next = (grade - lie * Math.cos(angle)) / Math.sin(angle);
    // Between opposite cross slopes, a heel may still be planted
    // on the previous plane. Move the blend towards mid-path as
    // the difference grows, reaching the new plane by the turn.
    let u = clamp((1.25 - left) / .60, 0, 1);
    if (across * next < 0 && duration < 1.9) {
      const center = .5 + (.5 * duration - left) / Math.min(.60, duration);
      const change = smooth(clamp(Math.abs(next - a[6]) / .12, 0, 1));
      u += (clamp(center, 0, 1) - u) * change;
    }
    across += (next - across) * smooth(u);
  }
  const cap = Math.sqrt(Math.max(0, .18 * .18 - lie * lie));
  return clamp(across, -cap, cap);
}

// Fraction of a large turn still to go. Zero angular acceleration
// at each end, and zero speed by the time the gait takes over.
function unturned(age) {
  const u = Math.max(0, 1 - age / SOFT);
  return u * u * u * (1 + (1 - u) * (u - 1 / 3));
}

function oldShare(age) {
  const g = Math.max(0, 1 - age / SOFT), w = g * g * (3 - 2 * g);
  return w > .01 ? w : 0;
}
// Only the part of this frame spent on the ground counts. Interpolate
// the instant of landing or lift-off instead of rounding to the frame.
// Keep the full drift and cap just the visible pull, until the swing.
function startDrift(a, i, phase, step, plant, lift, age, stride, limit) {
  const t = phase < plant ? phase + 1 : phase, last = t - step;
  const from = Math.max(plant, last), to = Math.min(t, lift);
  if (last < plant) a[11 + i] = 0;
  if (from <= to && a[6] < SOFT) {
    // The waiting pose carries a share of the shoe with the root.
    // Integrate that offset from this actor's mid-step ankle.
    const rate = step ? (age - a[6]) / step : 0, k = 7 + 2 * i;
    const mid = a[k + 1] - a[k];
    const before = oldShare(a[6] + (from - last) * rate);
    const now = oldShare(age - (t - to) * rate);
    a[11 + i] += now * (mid + (.25 - to) * stride) - before * (mid + (.25 - from) * stride);
  }
  const w = clamp(1 - 2 * (t - lift) / (1 + plant - lift), 0, 1);
  return clamp(a[11 + i], -limit, limit) * w * w * (3 - 2 * w);
}

// At a sharp departure the standing shoe travels in an arc. Accumulate
// only the part of that arc between contact and lift-off. Sample near
// midfoot, 7.5 cm ahead of the ankle on the standard-height model.
function turnDrift(a, i, phase, step, plant, lift, age, stride, mx, mz, yaw, spin, scale) {
  const t = phase < plant ? phase + 1 : phase, last = t - step;
  const from = Math.max(last, plant), to = Math.min(t, lift);
  const z = 11 + i, x = 13 + i, d = 15 + i;
  if (last < plant) a[x] = a[z] = a[d] = 0;
  if (from <= to && a[6] < SOFT) {
    const f0 = step ? (from - last) / step : 0, f1 = step ? (to - last) / step : 1;
    const t0 = a[6] + (age - a[6]) * f0, t1 = a[6] + (age - a[6]) * f1;
    const w0 = oldShare(t0), w1 = oldShare(t1), k = 7 + 2 * i;
    const side = (i ? -.055 : .055) * scale;
    const z0 = a[k] * w0 + (a[k + 1] + (.25 - from) * stride) * (1 - w0) + .075 * scale;
    const z1 = a[k] * w1 + (a[k + 1] + (.25 - to) * stride) * (1 - w1) + .075 * scale;
    let h0 = yaw + spin, h1 = yaw;
    if (f0 > 0 || f1 < 1) {
      const end = unturned(age), drop = unturned(a[6]) - end;
      if (drop > 0) {
        if (f0 > 0) h0 = yaw + spin * (unturned(t0) - end) / drop;
        if (f1 < 1) h1 = yaw + spin * (unturned(t1) - end) / drop;
      }
    }
    const c0 = Math.cos(h0), c1 = Math.cos(h1), s0 = Math.sin(h0), s1 = Math.sin(h1);
    a[x] += side * (c0 - c1) + z0 * s0 - z1 * s1 - mx * (f1 - f0);
    a[z] += side * (s1 - s0) + z0 * c0 - z1 * c1 - mz * (f1 - f0);
    a[d] += h0 - h1;
  }
  const w = clamp(1 - 2 * (t - lift) / (1 + plant - lift), 0, 1);
  return w * w * (3 - 2 * w);
}

export class Distant {
  constructor(engine, crowd, { ground = () => 0 } = {}) {
    const A = crowd.A, P = this.people = A.people, n = P.length; Object.assign(this, { engine, crowd, ground, moves: true, top: 0, room: 0, n: 0, clock: 0, dt: 0, frame: 1, count: 0, fleet: null, cars: null, cycles: null, high: A.items.map(q => q.H), bus: [], sits: false, asked: new Map(), day: 0, free: null, eye: new THREE.Vector3(), way: { x: 0, z: 0, turn: 0 } }); this.need(512); const W = this.clothes = new Clothes(A.items.map(q => q.id), A.items.map(q => q.H));
    // Texel three in each body's colour row is free in both passes.
    A.items.forEach((it, k) => { if (it.skirt) W.data[((k + 1) * W.wide + 3) * 4] = DRAPE; });
    this.tDye = dataTexture(W.data, W.wide, W.high, THREE.RGBAFormat, THREE.FloatType);
    this.atlas = new Uint16Array(COUNT * 24 * PER * n); this.tAtlas = dataTexture(this.atlas, COUNT * 6, PER * n, THREE.RGBAFormat, THREE.HalfFloatType);
    // Reserve the texture without sending an empty table. Only complete rows from install() can be drawn.
    this.tAtlas.source.dataReady = false;
    this.support = new Uint8Array(n * 4); // first and last grounded run frames per foot
    this.ready = new Uint8Array(n * MOVES.length); this.gait = new Float32Array(n * 2).fill(1.3); /* metres in one round of two steps, walking and running */ this.play = null; /* swings (../play) */ this.basic = crowd.M.list.length; this.cursor = 0; this.men = new Float32Array(WIDE * 4); this.tMen = dataTexture(this.men, WIDE, 1, THREE.RGBAFormat, THREE.FloatType);
    const S = crowd.draw.shared, u = v => ({ value: v }), mat = this.mat = gMaterial({ name: 'residents', vert: VERT, frag: FRAG, shadowFrag: SHADE, side: THREE.DoubleSide, uniforms: { tList: u(null), tMen: u(this.tMen), tAtlas: u(this.tAtlas), tPt: S.tPt, tBw: S.tBw, tWho: S.tWho, tDye: u(this.tDye), tSC: S.tSC, tSN: S.tSN, uFew: S.uFew } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader;
    const bytes = A.geo.index.elementSize ?? A.geo.index.array.BYTES_PER_ELEMENT, start = [], count = [], table = []; P.forEach(p => { for (let l = 1; l < 5; l++) { start.push(p.lods[l].start / bytes); count.push(p.lods[l].count); table.push(p.k); } }); this.kit = start.length; for (const k of KIT) for (const l of (A.things[k] ?? A.things.racket).lods) { start.push(l.start / bytes); count.push(l.count); table.push((A.things[k] ?? A.things.racket).k); } this.thing = new Uint8Array(2 * SECOND); this.mode = new Uint8Array(2 * SECOND); this.club = new Uint8Array(2 * SECOND); /* rows with a place for what is carried: bits of GEAR */ this.goods = new Array(2 * SECOND); this.dish = null; /* what lies before those who eat and drink, by the row of the atlas */ this.hands = { n: 0, of: new Uint32Array(HANDS), row: new Int32Array(HANDS), part: new Uint8Array(HANDS), keep: new Uint8Array(HANDS), mode: new Uint8Array(HANDS), fade: new Float32Array(HANDS) }; const group = (scene, m, name) => new Group(engine, scene, A.geo, m, { start, count }, { name, table });
    this.view = group(engine.opaque, mat.main, 'residents'); this.casts = engine.shadows.cams.map((_, i) => group(engine.casters, mat.shadow, 'residents-shadow' + i)); for (const g of [this.view, ...this.casts]) g.moves = true; (engine.sets ??= []).push(this);
  }
  // Five numbers per arrival. A jump can bring thousands, in any slot
  // order. Leave space for the next reply and grow only once for this one.
  arrivals(rows, zero, clock, bodies, who) {
    let n = this.room;
    for (let i = 0; i < rows.length; i += 5) n = Math.max(n, rows[i] + 1);
    if (n > this.room) this.need(Math.ceil(n * 1.1 / 512) * 512);
    for (let i = 0; i < rows.length; i += 5) {
      const slot = rows[i], id = rows[i + 1], body = rows[i + 2];
      const b = bodies ? this.crowd.A.by[bodies[body & 127]].k : body & 127;
      this.come(slot, b, rows[i + 3] / 300 + 0.4, rows[i + 4] - zero + clock, id, body > 127);
      who.set(slot, id);
    }
  }
  need(n) { // room for that many slots
    if (n <= this.room) return;
    // Keep the current poses together for flush. Most people need
    // only one piece, and the rest share space for the pieces ahead.
    if (!this.pool) {
      this.pool = new Float64Array(512 * W);
      this.nextRow = W; // offset zero marks the end of the free list
      this.reuse = 0;
    }
    const extra = this.room < 2048 ? this.room : Math.ceil(this.room / 2048) * 512;
    const m = this.room = Math.max(n, this.room + extra);
    const more = (k, T, s = 1, v = 0) => {
      const a = new T(m * s);
      if (v) a.fill(v);
      if (this[k]) a.set(this[k]);
      this[k] = a;
    };
    more('Q', Float64Array, W); more('queue', Uint32Array, RING); more('leap', Float32Array, 3); for (const k of ['on', 'head', 'many', 'body', 'mv', 'gear', 'turning']) more(k, Uint8Array); more('side', Int8Array); for (const k of ['ox', 'oz', 'vx', 'vz', 'ux', 'uz']) more(k, Float32Array); for (const k of ['in', 'riding']) more(k, Int32Array); for (const k of ['since', 'soft', 'tilt', 'tall', 'beat', 'grade', 'y', 'yaw', 'held', 'step', 'ex', 'ez', 'seed']) more(k, Float32Array); for (const k of ['a0', 'oldT', 'end', 'x', 'z']) more(k, Float64Array); for (const k of ['row', 'old', 'last', 'who', 'see', 'dye']) more(k, Int32Array); more('a1', Float64Array, 1, Infinity); more('far', Float32Array); more('dist', Float32Array); more('alpha', Float32Array);
  }
  // body: number in crowd.A.people. tall: factor for its height.
  come(s, body, tall, clock, id = s, uniform = false) { this.need(s + 1); if (this.on[s] && this.many[s] > 1) this.dropQueue(s); this.gear[s] = 0; const dye = this.clothes.pick(body, id, this.day, uniform), hair = this.clothes.hair(body, id); this.dye[s] = dye & 255 | (hair & 3) << 8 | (dye >> 8 | hair >> 2 << 8) << 10; /* two numbers of ten bits, one beside each row of the atlas */ this.seed[s] = id * 0.6180339887 % 1; this.top = Math.max(this.top, s + 1); this.on[s] = 1; this.head[s] = this.many[s] = 0; this.body[s] = body; this.tall[s] = tall; this.a0[s] = clock; this.a1[s] = Infinity; this.held[s] = 0; this.last[s] = 0; this.mv[s] = 255; this.step[s] = (s * 0.618) % 1; this.end[s] = this.ex[s] = NaN; this.in[s] = this.riding[s] = 0; this.bus[s] = null; this.side[s] = this.ox[s] = this.oz[s] = this.vx[s] = this.vz[s] = this.ux[s] = this.uz[s] = 0; }
  go(s, clock) { if (this.on[s]) this.a1[s] = clock; }
  can(s, m) { return this.ready[this.body[s] * MOVES.length + m] === 1; } // is this body known in that movement
  rides(s) { return this.riding[s] > 2 * CARS * 4; } // on a bicycle
  // car: 0 on the ground, else which bus and which of its bodies (styles.js, PIECE); below 0 for those who sit in the open: minus the height of the seat in centimetres, or -1000 - 1000 * how steeply the ground rises ahead of them. A piece that begins before the last one ends is a change of plan: what was to come after that moment does not happen.
  // A queue entry is a direct offset into pool, in doubles. A free
  // entry uses its first number to point to the next free entry.
  enqueue(s, c) {
    let i = this.reuse;
    if (i) this.reuse = this.pool[i];
    else {
      i = this.nextRow;
      if (i === this.pool.length) {
        const rows = Math.min(1 + this.room * (RING - 1), Math.ceil(i * 1.5 / (512 * W)) * 512);
        const more = new Float64Array(rows * W);
        more.set(this.pool);
        this.pool = more;
      }
      this.nextRow += W;
    }
    this.queue[s * RING + (this.head[s] + c) % RING] = i;
    return i;
  }
  recycle(i) {
    this.pool[i] = this.reuse;
    this.reuse = i;
  }
  dropQueue(s) {
    for (let j = 1; j < this.many[s]; j++) this.recycle(this.queue[s * RING + (this.head[s] + j) % RING]);
  }
  advancePiece(s, h) {
    const i = this.queue[s * RING + h], target = s * W;
    for (let j = 0; j < W; j++) this.Q[target + j] = this.pool[i + j];
    this.recycle(i);
  }
  piece(s, move, x0, y0, z0, t0, x1, y1, z1, t1, dir, car = 0) {
    if (!this.on[s]) return; if (car > 0 && car < PLAYS) this.ask(this.body[s], move, 1e6, 1e6); else this.ask(this.body[s], move, x0, z0);
    let c = this.many[s];
    if (move >= M.sit && !this.sits) { this.sits = true; this.crowd.more(); }
    while (c > 0) {
      const A = c === 1 ? this.Q : this.pool;
      const i = c === 1 ? s * W : this.queue[s * RING + (this.head[s] + c - 1) % RING];
      if (A[i + 1] <= t0 + 0.002) break;
      if (c > 1 && A[i] >= t0) { this.recycle(i); c--; continue; }
      const u = clamp((t0 - A[i]) / (A[i + 1] - A[i]), 0, 1);
      for (let j = 2; j < 5; j++) A[i + j + 3] = A[i + j] + (A[i + j + 3] - A[i + j]) * u;
      A[i + 11] = A[i + 10] + (A[i + 11] - A[i + 10]) * u;
      this.step[s] = A[i + 11] % 1;
      A[i + 1] = Math.max(A[i], t0);
      break;
    }
    if (c === RING) {
      this.head[s] = (this.head[s] + 1) % RING;
      this.advancePiece(s, this.head[s]);
      c--;
    }
    const o = c ? this.enqueue(s, c) : s * W, Q = c ? this.pool : this.Q;
    const p0 = move === M.taichi ? t0 * ROUND[move] % 1 /* a group moves together */ : this.step[s], b = this.body[s], how = HOW[move], p1 = how === 1 ? p0 + (ROUND[move] ? Math.hypot(x1 - x0, y1 - y0, z1 - z0) / (ROUND[move] * this.high[b] / 1.75) * (move === M.shuffle && (x1 - x0) * Math.cos(dir) < (z1 - z0) * Math.sin(dir) ? -1 : 1) /* sidesteps to the right run backwards */ : Math.hypot(x1 - x0, z1 - z0) / this.gait[b * 2 + (move === M.run ? 1 : 0)]) / this.tall[s] : how === 4 ? p0 + (t1 - t0) * ROUND[move] : p0; this.step[s] = p1 % 1; this.many[s] = c + 1;
    Q[o] = t0; Q[o + 1] = t1; Q[o + 2] = x0; Q[o + 3] = y0; Q[o + 4] = z0; Q[o + 5] = x1; Q[o + 6] = y1; Q[o + 7] = z1; Q[o + 8] = dir; Q[o + 9] = move; Q[o + 10] = p0; Q[o + 11] = p1;
    if (playing(move)) {
      // Recover the seat height. On these two-frame moves the spare gait
      // columns carry the kind of reach, even across an hour boundary.
      const turn = Math.floor(-car / 100);
      car += turn * 100;
      Q[o + 10] = Q[o + 11] = turn;
    }
    Q[o + 12] = this.in[s] = car; this.end[s] = y1; this.ex[s] = x1; this.ez[s] = z1;
  }
  // The exact ground of a sheet has come: whoever stands on the coarse one gets the new height, in every piece that is still to come.
  relay([x0, z0, x1, z1], old, now) {
    const within = (x, z) => x >= x0 && x < x1 && z >= z0 && z < z1, fix = (A, i) => { const x = A[i], z = A[i + 2]; if (within(x, z) && Math.abs(A[i + 1] - old(x, z)) < 0.03) A[i + 1] = now(x, z); };
    for (let s = 0; s < this.top; s++) {
      if (!this.on[s]) continue;
      for (let j = 0; j < this.many[s]; j++) {
        const A = j ? this.pool : this.Q;
        const i = j ? this.queue[s * RING + (this.head[s] + j) % RING] : s * W;
        if (A[i + 12] <= 0 && A[i + 12] !== TREAD) { fix(A, i + 2); fix(A, i + 5); }
      }
      const x = this.ex[s], z = this.ez[s]; if (this.in[s] !== TREAD && within(x, z) && Math.abs(this.end[s] - old(x, z)) < 0.03) this.end[s] = now(x, z);
    }
  }
  clear() {
    this.nextRow = W; this.reuse = 0;
    this.on.fill(0); this.top = 0; this.pivots?.fill(null);
  }

  // ---- once a frame, after the camera is set: where everybody is
  flush() {
    this.sample(this.asked.size ? 2 : 0.8 /* nobody waits for these */); if (!this.dish && this.sits && this.crowd.acts?.kit) this.dish = new Dishes(this.engine, this.crowd.acts.kit); this.dish?.begin(); const cam = this.engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], C = this.clock, dt = this.dt, { Q, on, head, many, body, mv, tall, X = this.x, Y = this.y, Z = this.z, yaw, a0, a1, held, last, row, old, oldT, soft, leap, gear, since, club, tilt, who, see, far, dist, alpha, ready, riding, bus, fleet, dye, thing } = this, H = this.hands, K = MOVES.length, frame = ++this.frame, turn = 1 - Math.exp(-dt * 8); aim(cam); let n = 0, all = 0; H.n = this.bends = this.outerTurns = 0; if (this.men.length < (this.top + HANDS + 48) * 16) { this.men = new Float32Array(WIDE * 4 * Math.ceil((this.top + HANDS + 48) / 1024 * 1.5)); this.tMen.dispose(); this.tMen = dataTexture(this.men, WIDE, this.men.length / WIDE / 4, THREE.RGBAFormat, THREE.FloatType); for (const m of [this.mat.main, this.mat.shadow]) m.uniforms.tMen.value = this.tMen; } const F = this.men;
    const visitor = this.engine.walker ?? e;
    const step = Math.hypot(visitor.x - this.eye.x, visitor.z - this.eye.z), calm = step < 0.25; this.eye.copy(visitor); // whoever flies past is not somebody to step aside for
    for (let s = 0; s < this.top; s++) {
      if (!on[s]) continue;
      if (C > a1[s] + SOFT) {
        if (many[s] > 1) this.dropQueue(s);
        on[s] = 0;
        if (this.pivots?.[s]) this.pivots[s] = null;
        continue;
      }
      let h = head[s], c = many[s];
      const o = s * W;
      let entering, sloped = false;
      while (c > 1 && Q[o + 1] <= C) {
        h = (h + 1) % RING;
        c--;
        const j = this.queue[s * RING + h];
        entering = c + 1 === many[s] && joined(Q, o, this.pool, j) ? Q[o + 8] : undefined;
        sloped = Q[o + 3] !== Q[o + 6] || this.pool[j + 3] !== this.pool[j + 6];
        this.advancePiece(s, h);
      }
      head[s] = h; many[s] = c;
      if (!c) continue;
      all++;
      const t0 = Q[o], t1 = Q[o + 1], u = t1 > t0 ? clamp((C - t0) / (t1 - t0), 0, 1) : 1, dx = Q[o + 5] - Q[o + 2], dy = Q[o + 6] - Q[o + 3], dz = Q[o + 7] - Q[o + 4], car = Q[o + 12], moving = Q[o + 9];
      let x = Q[o + 2] + dx * u, y = Q[o + 3] + dy * u, z = Q[o + 4] + dz * u, x0, y0, z0, ahead = Q[o + 8], tx = 0, tz = 0, thin = 1, lie = 0, phase = 0;
      // Most people are on foot. Off camera they still need their
      // current point for picking and tracking. The previous point is
      // needed only for drawing or for an adjustment near the visitor.
      // The upright gestures before sit use the same position as walking.
      const plain = car === 0 && (moving < M.sit || moving === M.run)
        && dy * dy <= 2 && this.ox[s] === 0 && this.oz[s] === 0
        && (!calm || Math.abs(visitor.x - x) >= 5 || Math.abs(visitor.z - z) >= 5);
      if (!plain) {
        const go = lastFraction(u, C, dt, t0, t1);
        x0 = x - dx * go; y0 = y - dy * go; z0 = z - dz * go;
        if (car === TREAD) { // stand on one tread, even with the viewer in the way
          this.ox[s] = this.oz[s] = this.vx[s] = this.vz[s] = this.side[s] = 0;
        } else if (car < 0) { // on a bench: down onto it and up from it as smoothly as the pose changes. On a slope the legs lie along it
          let v = 1; const sits = seated(moving); if (dx || dz) { const w0 = Math.max(0, u - go), w = w0 * w0 * (3 - 2 * w0); v = u * u * (3 - 2 * u); x = Q[o + 2] + dx * v; y = Q[o + 3] + dy * v; z = Q[o + 4] + dz * v; x0 = Q[o + 2] + dx * w; y0 = Q[o + 3] + dy * w; z0 = Q[o + 4] + dz * w; } if (car > -400) { const low = (-car / 100 - SEAT * tall[s]) * (sits ? v : 1 - v); y += low; y0 += low; } else if (down(moving)) { const g = -car / 1000 - 1; lie = -0.75 * g / Math.sqrt(1 + g * g); }
        } else if (car >= PLAYS) { // on a swing or behind it: the seat goes round its bar
          const q = this.play?.ride(car - PLAYS >> 2, car & 3, C, dt, t0, t1, W0); if (!q) { last[s] = 0; continue; } phase = q.p; if ((car & 3) !== PUSHER) { const sx = Math.sin(ahead), cx = Math.cos(ahead), a = q.L * Math.sin(q.a), a0 = q.L * Math.sin(q.a0); x += sx * a; z += cx * a; y += q.L * (1 - Math.cos(q.a)); x0 += sx * a0; z0 += cx * a0; y0 += q.L * (1 - Math.cos(q.a0)); tx = -Math.sin(q.a) * sx; tz = -Math.sin(q.a) * cx; }
        } else if (car) { // inside a bus: from its frame to the world, now and in the frame before
          let b = bus[s]; if (!b || riding[s] !== car) { const v = car - 1 >> 2; b = bus[s] = (v < CARS ? fleet?.get(v) : v < 2 * CARS ? this.cars?.get(v - CARS) : this.cycles?.get(v - 2 * CARS)) ?? null; riding[s] = b ? car : 0; if (b && v >= 2 * CARS) b.rider = s; } const M1 = b?.M; if (!M1 || !b.last) { last[s] = 0; continue; } const k = (car - 1 & 3) * 12, M0 = b.before ?? M1, low = seated(moving) ? SEAT * (tall[s] - 1) : 0, a = x, c1 = z, a2 = x0, c2 = z0; y -= low; y0 -= low; if (b.roof) { const more = Math.max(0, y + SEAT * tall[s] + 0.505 * this.high[body[s]] * tall[s] - b.roof); /* tall people sit lower */ y -= more; y0 -= more; } x = M1[k] * a + M1[k + 1] * y + M1[k + 2] * c1 + M1[k + 3]; z = M1[k + 8] * a + M1[k + 9] * y + M1[k + 10] * c1 + M1[k + 11]; y = M1[k + 4] * a + M1[k + 5] * y + M1[k + 6] * c1 + M1[k + 7];
          x0 = M0[k] * a2 + M0[k + 1] * y0 + M0[k + 2] * c2 + M0[k + 3]; z0 = M0[k + 8] * a2 + M0[k + 9] * y0 + M0[k + 10] * c2 + M0[k + 11]; y0 = M0[k + 4] * a2 + M0[k + 5] * y0 + M0[k + 6] * c2 + M0[k + 7]; ahead += Math.atan2(M1[k + 2], M1[k + 10]); tx = M1[k + 1]; tz = M1[k + 9]; thin = b.alpha; if (b.rest) { const c = Math.cos(b.rest), w = Math.sin(b.rest); tx = tx * c + M1[k] * w; tz = tz * c + M1[k + 8] * w; } /* the bicycle leans to the foot on the ground, not the rider */ if (b.roof) { const w = Math.sin(LEAN), f = SEAT * tall[s] * w, sx = Math.sin(ahead), cx = Math.cos(ahead); tx -= sx * w; tz -= cx * w; x += sx * f; z += cx * f; x0 += sx * f; z0 += cx * f; }
        } else if (seated(moving)) { const low = SEAT * (tall[s] - 1); y -= low; y0 -= low; }
        else if (moving === M.hop) { const w = clamp((u - OFF) / (DOWN - OFF), 0, 1), w0 = clamp((u - go - OFF) / (DOWN - OFF), 0, 1); x = Q[o + 2] + dx * w; z = Q[o + 4] + dz * w; y = Q[o + 3] + dy * w * w; x0 = Q[o + 2] + dx * w0; z0 = Q[o + 4] + dz * w0; y0 = Q[o + 3] + dy * w0 * w0; } // off with both feet, and down
        else if (dy * dy > 2 && dy * dy > 1.7 * (dx * dx + dz * dz)) { const k = Math.min(SOFT, (t1 - t0) / 2), first = C - t0 < t1 - C; y = y0 = first ? Q[o + 3] : Q[o + 6]; thin = clamp(1 - (first ? C - t0 : t1 - C) / k, 0, 1); } // steeper than any stairs: a wall (residents.js). They fade at its foot and come back on top
        if (car <= 0 && car !== TREAD && (moving < M.swing || moving === M.run) && (this.ox[s] !== 0 || this.oz[s] !== 0 || calm && Math.abs(visitor.x - x) < 5 && Math.abs(visitor.z - z) < 5 && visitor.y - y > 0.2 && visitor.y - y < 2.4)) { const w = this.pass(s, x, y, z, dx, dz, car, calm && visitor.y - y > 0.2 && visitor.y - y < 2.4 ? visitor : null, last[s] !== frame - 1, dt, t1 - t0); x += this.ox[s]; z += this.oz[s]; x0 += w.x; z0 += w.z; ahead += w.turn; }
      }
      const px = X[s], py = Y[s], pz = Z[s]; X[s] = x; Y[s] = y; Z[s] = z;
      if (held[s] >= 1) continue;
      // The longest component alone can rule out a far person or
      // shadow. Keep the full distance for every surviving row.
      const ex = x - e.x, ey = y + .9 - e.y, ez = z - e.z;
      const scale = Math.max(Math.abs(ex), Math.abs(ey), Math.abs(ez));
      if (scale * zoom > LEVELS[4]) continue;
      const v = sees(x, y + .9, z, 1.4) >= 0;
      if (!v && scale > SHADE_FAR + 5) continue;
      const d = scaledDistance(ex, ey, ez, scale), fd = d * zoom;
      if (fd > LEVELS[4] || !v && d > SHADE_FAR + 5) continue;
      if (plain) {
        const go = lastFraction(u, C, dt, t0, t1);
        x0 = x - dx * go; y0 = y - dy * go; z0 = z - dz * go;
      }
      const b = body[s]; let m = moving; if (m === M.cycle && bus[s]?.halts) m = M.halt; if ((m === M.eat || m === M.coffee) && !ready[b * K + m]) m = ready[b * K + M.sitlisten] ? M.sitlisten : M.sit; if (!ready[b * K + m]) { if (m >= M.sit && !(m in INSTEAD)) { a0[s] = C; last[s] = 0; continue; } m = INSTEAD[m] ?? M.idle; if (!ready[b * K + m]) m = ready[b * K + M.idle] ? M.idle : M.walk; } if (!ready[b * K + m]) continue;
      const previous = mv[s], fresh = last[s] !== frame - 1, w0 = fresh ? ahead : yaw[s];
      // Count only time actually spent turning. Finish with the pose
      // blend so the ordinary foot pivots inherit no unfinished turn.
      const onFoot = (m === M.walk || m === M.run) && car === 0;
      let weight = turn;
      const anticipated = this.turning[s] === 2;
      if (previous !== m || fresh) {
        const start = !fresh && onFoot && previous > M.walk && previous < M.sit
          && C >= t0 && C - t0 <= dt && dt < SOFT && t1 - t0 >= SOFT
          && dx * dx + dz * dz > 0 && dy * dy <= .18 * .18 * (dx * dx + dz * dz)
          && (x - px) ** 2 + (z - pz) ** 2 <= (.15 + dt * 12) ** 2;
        this.turning[s] = start && Math.abs(wrap(ahead - w0)) >= Math.PI / 3;
        if (start && Math.abs(wrap(ahead - w0)) < .22) weight = 1 - Math.exp(-8 * (C - t0));
      } else if (anticipated || this.turning[s] && (t0 > oldT[s] || C < t0 || car)) this.turning[s] = 0;
      const turning = this.turning[s];
      if (turning) {
        const age = C - t0;
        if (age >= SOFT) { weight = 1; this.turning[s] = 0; }
        else weight = 1 - unturned(age) / unturned(Math.max(0, age - dt));
      }
      const steady = onFoot && !fresh && previous === m && !turning && !this.ox[s] && !this.oz[s] && dt > 0 && dt < SOFT;
      const close = fd < 40;
      const corner = steady && entering !== undefined && entering !== ahead && C - t0 >= 0 && C - t0 <= dt
        && (sloped ? close && Math.abs(y - py) < .2 : Math.fround(y) === py) && (x - px) ** 2 + (z - pz) ** 2 <= (.15 + dt * 12) ** 2;
      let basis = w0, age = corner && !anticipated ? C - t0 : dt;
      let look = -1, floor = -1;
      if (steady && c > 1 && t1 - C < (close ? 1.25 : PREVIEW) && t1 - t0 >= .2 && (dx || dz)) {
        const j = this.queue[s * RING + (h + 1) % RING], p = this.pool;
        if (joined(Q, o, p, j, close) && p[j + 1] - t1 >= .2 && (p[j + 5] !== p[j + 2] || p[j + 7] !== p[j + 4])) {
          // Turn the torso early enough to plant the outside shoe in
          // the new direction. A late arrival can earn at most one dt.
          const angle = Math.abs(wrap(p[j + 8] - ahead));
          if (close && angle > TWIST) look = j;
          if (close && angle >= .5 && angle < 2.8 && (dy || p[j + 6] !== p[j + 3])) floor = j;
          if (angle >= .5 && (close || angle <= Math.PI * .6)) {
            // Ease into minor bends later. Turning a full step early
            // can swing a shoulder through someone waiting at the curb.
            const part = smooth(clamp((angle - .5) / .9, 0, 1));
            const lead = close ? preview(m === M.run, Math.sqrt(dx * dx + dy * dy + dz * dz) / (t1 - t0)) * part : PREVIEW;
            if (t1 - C < lead) {
              age = Math.min(dt, C - t1 + lead);
              entering = ahead; ahead = p[j + 8]; this.turning[s] = 2;
            }
          }
        }
      }
      if (age < dt) {
        basis += wrap(entering - w0) * (1 - Math.exp(-8 * (dt - age)));
        weight = 1 - Math.exp(-8 * age);
      }
      let delta = wrap(ahead - basis);
      // A little lag from the previous turn can flip the short way
      // round at an about-face. Use the same side as the landing foot.
      if (Math.abs(delta) > 2.8 && close && (look >= 0 && this.turning[s] === 2 || anticipated && corner)) {
        const bend = wrap(ahead - entering);
        if (Math.abs(bend) > 2.8 && bend * delta < 0) delta += Math.sign(bend) * 2 * Math.PI;
      }
      let w1 = fresh ? w0 : m === M.cycle || m === M.halt ? ahead : basis + delta * weight;
      yaw[s] = w1; if (mv[s] !== m) { const l = mv[s], j = s * 3; if (!fresh && l !== 255 && (perched(l) || perched(m)) && Math.hypot(px - x, py - y, pz - z) < 1.4) { leap[j] = px - x; leap[j + 1] = py - y; leap[j + 2] = pz - z; } else leap[j] = leap[j + 1] = leap[j + 2] = 0; if (!fresh && l !== 255) { old[s] = row[s]; oldT[s] = C; soft[s] = m === M.cycle || m === M.halt ? FOOT_DOWN : seated(l) !== seated(m) || down(l) !== down(m) || perched(l) || perched(m) ? SLOW : SOFT; } else oldT[s] = -9; mv[s] = m; } if (car <= 0) { const l = tilt[s] = fresh ? lie : tilt[s] + (lie - tilt[s]) * turn * 0.5; if (Math.abs(l) > 0.002) { tx = Math.sin(w1) * l; tz = Math.cos(w1) * l; } } last[s] = frame;
      { const g = TAKES[moving]; if (g && (g === NONE ? 0 : g) !== gear[s]) { gear[s] = g === NONE ? 0 : g; since[s] = C; } } // who plays tennis has the racket in hand from then on
      // Routes can arrive before a person's measured gait. Advance the
      // *drawn* walk or run by the real ground distance since its last
      // picture, including sidesteps, trimmed pieces and a change of pace.
      // A returning person starts from the schedule. Never bridge a cut.
      if (onFoot) {
        const stride = this.gait[b * 2 + (m === M.run ? 1 : 0)] * tall[s];
        const mx = x - px, mz = z - pz, distance = Math.sqrt(mx * mx + mz * mz);
        const same = !fresh && previous === m && dt >= 0 && distance <= 0.15 + dt * 12;
        const length = dx * dx + dz * dz;
        let advance = same ? distance : u * Math.sqrt(length);
        if (length === 0 && same) lie = this.grade[s];
        else if (length > 0 && Math.abs(dy) > .001) {
          // A metre up the hill is longer than its projection on the map.
          // Limit the lean on steps and when crossing a sharp terrain seam.
          const g = clamp(dy / Math.sqrt(length), -.18, .18), stretch = Math.sqrt(1 + g * g);
          lie = -g / stretch;
          if (!same) advance *= stretch;
        }
        // On a change of grade (including the final step into a stop),
        // this frame still covered part of the previous piece.
        if (same && y !== py) {
          const rise = Math.min(Math.abs(y - py), .18 * distance);
          advance = Math.sqrt(distance * distance + rise * rise);
        }
        if (corner) {
          // The diagonal between two samples cuts across a sharp turn.
          advance = Math.hypot(Q[o + 2] - px, Q[o + 3] - py, Q[o + 4] - pz) + u * Math.sqrt(length + dy * dy);
        }
        const hold = steady && close ? this.pivots?.[s] : null;
        if (hold?.length === PINS && (Math.abs(hold[0] - (w1 - w0)) > 1.69 || Math.abs(hold[3] - (w1 - w0)) > 1.69)) {
          yaw[s] = w1 = w0 + supportedTurn(hold, this.beat[s], m === M.run, this.support, b, advance / stride, w1 - w0, delta + (basis - w0), dt);
        }
        const oldGrade = this.grade[s];
        this.grade[s] = lie;
        if (lie) {
          // Follow the slope along the path even when the torso turns.
          const along = steady && close ? Q[o + 8] : w1;
          tx = Math.sin(along) * lie; tz = Math.cos(along) * lie;
        }
        const beat = (same ? this.beat[s] : Q[o + 10]) + advance / stride;
        phase = this.beat[s] = beat >= 0 && beat < 1 ? beat : beat % 1;
        if (same) { x0 = px; z0 = pz; }
        // Carry the stance foot through the blend from standing. Keep
        // the old response on short pieces, steep stairs and position cuts.
        const start = !same && !fresh && previous > M.walk && previous < M.sit && dt >= 0 && distance <= .15 + dt * 12
          && t1 - t0 >= SOFT && length > 0 && dy * dy <= .18 * .18 * length
          && (turning || Math.abs(wrap(ahead - w0)) < .22) && !!this.atlas && !!this.people?.[b]?.it?.bind;
        if (close && (start || look >= 0 || this.pivots?.[s] || !turning && C - oldT[s] >= soft[s] && Math.abs(w0 - w1) > .0001)) {
          this.pivot(s, n, m, phase, w1, w0, mx, mz, steady ? advance : distance, stride, tall[s], same, fd, start, start && turning, corner, look);
        } else if (this.pivots?.[s]) this.pivots[s] = null;
        if (steady && close) {
          const a = this.pivots?.[s], dir = Q[o + 8];
          if (floor >= 0 || a?.length === PINS && (a[6] || corner && oldGrade)) {
            const across = crossSlope(a, C, dir, lie, oldGrade, corner ? entering : undefined, this.pool, floor, t1 - C, t1 - t0);
            tx += Math.cos(dir) * across;
            tz -= Math.sin(dir) * across;
          }
        }
      } else if (this.pivots?.[s]) this.pivots[s] = null;
      const base = b * PER + FIRST[m], column = base >> 14, N = FRAMES[m]; let r0, r1, f; const how = HOW[m]; if (playing(m)) { r0 = 0; r1 = 1; f = boardReach(C, s, t0, t1, Q[o + 10]); } else if (how === 2) { const S = SHARE[m]; if (S) { r0 = Math.min(N - 2, Math.floor(u * (N - 1))); while (r0 > 0 && S[r0] > u) r0--; while (r0 < N - 2 && S[r0 + 1] <= u) r0++; f = clamp((u - S[r0]) / (S[r0 + 1] - S[r0]), 0, 1); } else { const p = u * (N - 1); r0 = Math.min(N - 2, Math.floor(p)); f = p - r0; } r1 = r0 + 1; } else if (how) { const w = onFoot ? phase : (how === 3 ? phase : HOW[moving] === how ? Q[o + 10] + (Q[o + 11] - Q[o + 10]) * u : 0) % 1, p = (w < 0 ? w + 1 : w) * N; r0 = Math.floor(p) % N; f = p - Math.floor(p); r1 = (r0 + 1) % N; } else if (m === M.cycle) { const p = (((bus[s]?.crank ?? 0) / 6.283185307179586 % 1) + 1) % 1 * N; r0 = Math.floor(p) % N; f = p - Math.floor(p); r1 = (r0 + 1) % N; } else { const p = C * (N - 1) / LAST[m] + s * 2.618, j = Math.floor(p), q = 2 * (N - 1), i = j % q, i1 = (j + 1) % q; f = p - j; r0 = i < N ? i : q - i; r1 = i1 < N ? i1 : q - i1; }
      row[s] = base + (f < 0.5 ? r0 : r1); const q = n * 16, k = C - oldT[s], g = k < soft[s] ? 1 - k / soft[s] : 0; if (g && (leap[s * 3] || leap[s * 3 + 1])) { const j = s * 3, g0 = Math.min(1, g + dt / soft[s]), w = g * g * (3 - 2 * g), v = g0 * g0 * (3 - 2 * g0); x += leap[j] * w; y += leap[j + 1] * w; z += leap[j + 2] * w; x0 += leap[j] * v; y0 += leap[j + 1] * v; z0 += leap[j + 2] * v; } F[q] = x; F[q + 1] = y; F[q + 2] = z; F[q + 3] = w1; F[q + 4] = x0; F[q + 5] = y0; F[q + 6] = z0; F[q + 7] = w0; F[q + 8] = (base & 16383) + r0 + (dye[s] & 1023) * 16384; F[q + 9] = (base & 16383) + r1 + (dye[s] >> 10) * 16384; F[q + 10] = f; F[q + 11] = tall[s] + 4 * column; F[q + 12] = old[s]; F[q + 13] = g * g * (3 - 2 * g); F[q + 14] = tx; F[q + 15] = tz;
      who[n] = s; see[n] = v ? 1 : 0; far[n] = fd; dist[n] = d; alpha[n] = Math.min(thin, clamp((C - a0[s]) / SOFT, 0, 1), a1[s] < 1e300 ? clamp(1 - (C - a1[s]) / SOFT, 0, 1) : 1); if (v && fd < REACH && this.dish) { const A = this.goods[base + r0], w = F[q + 13], G = this.goods[old[s]], low = car < 0 && car > -400 ? -car / 100 - SEAT * tall[s] : 0; if (A) this.dish.put(s, A, this.goods[base + r1] ?? A, f, x, y, z, w1, tall[s], low, fd, alpha[n] * (1 - w)); if (G && w > 0.01) this.dish.put(s + 1e6, G, G, 0, x, y, z, w1, tall[s], low, fd, alpha[n] * w); } if (v && fd < SWUNG && gear[s]) { const [part, bit] = GEAR[gear[s]], w = F[q + 13], now = club[row[s]] & bit, was = w > 0.01 && club[old[s]] & bit, a = Math.min(1, (SWUNG - fd) / 25, (C - since[s]) / SOFT) * alpha[n]; if (now) this.hand(n, row[s], a * (was || w <= 0.01 ? 1 : 1 - w), false, part, was || w <= 0.01); else if (was) this.hand(n, old[s], a * w, true, part); } if (v && fd < REACH) { const w = F[q + 13], near = Math.min(1, (REACH - fd) / BAND) * alpha[n]; if (thing[row[s]]) this.hand(n, row[s], near * (1 - w), false); if (w > 0.01 && thing[old[s]]) this.hand(n, old[s], near * w, true); } n++;
    } for (let j = 0; j < H.n; j++) { const i = H.of[j], q = i * 16, o = (n + j) * 16; for (let k = 0; k < 16; k++) F[o + k] = F[q + k]; if (H.row[j] >= 0) { const r = H.row[j]; F[o + 8] = F[o + 9] = r & 16383; F[o + 10] = 0; F[o + 11] = F[q + 11] % 4 + 4 * (r >> 14); } if (H.keep[j]) F[o + 12] += this.seed[who[i]] * 0.999; else { F[o + 12] = H.mode[j] + this.seed[who[i]] * 0.999; F[o + 13] = 0; } }
    this.n = n; this.count = all;
    if (n) {
      const start = (n + H.n) * 16;
      let m = start + this.bends * 8;
      // Copy handheld objects first. During a change of action, one
      // optional texel keeps the previous action and the two foot pins.
      for (let j = 0; j < this.bends; j++) {
        const i = this.bent[j], k = i * 16;
        const pin = -1 - start / 4 - j * 2, height = -this.high[body[who[i]]];
        if (F[k + 13] > .01) {
          F[m] = F[k + 12]; F[m + 1] = pin; F[m + 2] = height;
          F[k + 12] = -1 - m / 4;
          m += 4;
        } else {
          F[k + 12] = pin;
          F[k + 13] = height;
        }
      }
      if (this.bends) F.set(this.pen.subarray(0, this.bends * 8), start);
      this.tMen.clearUpdateRanges(); for (let a = 0; a < m; a += WIDE * 4) this.tMen.addUpdateRange(a, Math.min(WIDE * 4, m - a)); this.tMen.needsUpdate = true; }
  }
  // Read the waiting and mid-step ankle locations once for each start.
  startPins(s, m, scale, angular) {
    const a = new Float64Array(angular ? 17 : 13), b = this.body[s], P = this.people[b].it.bind, A = this.atlas;
    const read = THREE.DataUtils.fromHalfFloat;
    // 6: elapsed time, 7–10: ankle offsets, 11–12: drift along z.
    // For a sharp turn also keep x drift and the angle at 13–16.
    for (let i = 0; i < 2; i++) {
      const joint = i ? B.footR : B.footL, v = 3 * joint;
      const mid = b * PER + FIRST[m] + FRAMES[m] * (.25 + i * .5);
      for (let j = 0; j < 2; j++) {
        const k = this.where(j ? mid : this.old[s]) + joint * 12 + 8;
        a[7 + 2 * i + j] = scale * (P[v] * read(A[k]) + P[v + 1] * read(A[k + 1]) + P[v + 2] * read(A[k + 2]) + read(A[k + 3]));
      }
    }
    return a;
  }
  // Turning the torso must not turn both shoes about the hips. While a
  // shoe carries weight, keep its heading and cancel the motion of its
  // supporting leg. Lose the correction in the air, before it lands.
  pivot(s, n, m, phase, yaw, oldYaw, mx, mz, advance, stride, scale, same, fd, start = false, angular = false, corner = false, look = -1) {
    // One extra scratch row lets a nearer walker take a place only
    // after both feet prove that a correction is needed.
    const states = this.pivots ??= [], pen = this.pen ??= new Float32Array(65 * 8);
    let a = states[s];
    const spin = wrap(oldYaw - yaw), weight = fd > 36 ? (40 - fd) / 4 : 1;
    if (!same && !start || this.bends >= 64 && (fd >= 25 || !this.outerTurns)) { states[s] = null; return; }
    if (start) a = states[s] = this.startPins(s, m, scale, angular);
    if (!a && Math.abs(spin) < .0001 && look < 0) return;
    // 0–5 keep each shoe's heading and offset. 6–7 carry cross slope
    // and its time. 8 eases in a new plan that arrived mid-swing.
    if (!a) a = states[s] = new Float32Array(PINS);
    const sn = Math.sin(yaw), cs = Math.cos(yaw), running = m === M.run;
    const leaving = a.length > PINS && a[6] >= 0, age = leaving ? this.clock - this.oldT[s] : 0;
    if (a.length === PINS) a[8] = look >= 0 ? Math.min(1, a[8] + this.dt / .12) : 0;
    const ramp = look >= 0 && a.length === PINS ? smooth(a[8]) : 1;
    const crossed = leaving && a.length === 17, delay = crossed && age - this.dt < SOFT;
    // A heel already bears weight on the first sample after the run
    // wraps for some bodies. Release the correction only in the air.
    const reach = scale * (running ? .31 * this.high[this.body[s]] : .54);
    // The pose is tilted onto the floor after these horizontal pins
    // are applied. Express the root step in the same untilted space.
    if (!corner && !leaving && this.grade?.[s] && advance > 0) {
      const length = Math.sqrt(mx * mx + mz * mz);
      if (length) { mx *= advance / length; mz *= advance / length; }
    }
    let active = false;
    for (let i = 0; i < 2; i++) {
      const q = 3 * i, t = (phase + i * .5) % 1;
      const j = this.body[s] * 4 + 2 * i;
      const plant = running ? this.support[j] / FRAMES[M.run] : 0;
      const lift = running ? this.support[j + 1] / FRAMES[M.run] : .62;
      const swing = running ? t < plant || t > lift : t >= lift;
      // Integrate the part of this stride on which the foot bore
      // weight. The first sample after a landing may be nearly a
      // whole frame late. At lift-off, release by distance in the air.
      const step = advance / stride, end = t < plant ? t + 1 : t, last = end - step;
      const landed = last < plant, after = Math.min(step, Math.max(0, end - lift));
      const fraction = step ? Math.max(0, 1 - (Math.max(0, plant - last) + after) / step) : swing ? 0 : 1;
      // The release should start at zero velocity on toe-off.
      // The ratio of successive u^5(6 - 5u) values gives the
      // same correction at any display cadence.
      const left = 1 + plant - end, u = after ? left / (left + after) : 1;
      const w = after ? u * u * u * u * u * (1 + 5 * after / (1 + plant - lift + 5 * (end - lift - after))) : 1;
      const angle = this.dt > 0 && this.dt < SOFT && fraction > 0 && fraction < 1 ? 8 * this.dt : 0;
      let tail = fraction && after ? after / step : 0, duration = fraction;
      let sx = mx * fraction, sz = mz * fraction;
      if (angle && corner) {
        // The contact can start before the bend and end after it.
        // Interpolate on each straight part of the route separately.
        const k = s * W, dx = this.x[s] - this.Q[k + 2], dz = this.z[s] - this.Q[k + 4];
        const d = Math.hypot(dx, this.y[s] - this.Q[k + 3], dz), air = advance * tail, len = advance * fraction;
        if (d > 0 && advance > d) {
          const out = clamp(d - air, 0, len);
          const u = (len - out) / (advance - d), v = out / d;
          sx = (mx - dx) * u + dx * v;
          sz = (mz - dz) * u + dz * v;
          const late = (this.clock - this.Q[k]) / this.dt;
          duration = (1 - late) * u + late * v;
          tail = late * Math.min(air / d, 1) + (1 - late) * Math.max(0, (air - d) / (advance - d));
        }
      }
      const scaleTurn = angle ? Math.expm1(angle) : 1;
      const first = angle ? Math.expm1((duration + tail) * angle) / scaleTurn : duration + tail;
      const lastTurn = angle && tail ? Math.expm1(tail * angle) / scaleTurn : tail;
      const side = (i ? -.055 : .055) * scale;
      let bias = 0, leadX = 0, leadZ = 0, lead = 0;
      if (look >= 0 && !leaving && (landed || swing)) {
        const target = aimStep(this.Q, s * W, this.pool, look, this.clock, swing ? left : plant - t, lift - plant, stride, side, scale, running);
        if (target) {
          bias = target.turn * ramp;
          leadX = target.x * ramp; leadZ = target.z * ramp;
          const part = swing ? (end - lift) / (1 + plant - lift) : 1;
          lead = smooth(part);
        }
      }
      const turn = delay ? 0 : clamp((landed ? bias : a[q]) + spin * (first - lastTurn), -1.7, 1.7);
      const heading = yaw + turn + spin * lastTurn;
      const sin = Math.sin(heading), cos = Math.cos(heading), fore = (.25 - t) * stride;
      let x = delay ? 0 : (landed ? leadX : a[q + 1]) + sin * advance * fraction - sx;
      let z = delay ? 0 : (landed ? leadZ : a[q + 2]) + cos * advance * fraction - sz;
      // Bound the reach of the leg at the ankle, not at the pelvis.
      // The foot moves backwards under the body as it bears weight.
      const ax = sin * fore + cos * side, az = cos * fore - sin * side;
      const d = (x + ax) ** 2 + (z + az) ** 2, limit = Math.max(reach, Math.abs(fore) + .05);
      if (!swing && d > limit * limit) { const k = limit / Math.sqrt(d); x = (x + ax) * k - ax; z = (z + az) * k - az; }
      a[q] = turn * w; a[q + 1] = x *= w; a[q + 2] = z *= w;
      if (leaving) {
        // Cap the extra reach at the same ankle radius. During swing
        // keep the limit from lift-off while letting the foot go.
        const along = swing ? Math.abs(.25 - lift) * stride : Math.abs(fore);
        const radius = swing ? Math.max(reach, along + .05) : limit;
        const room = Math.sqrt(radius * radius - side * side) - along;
        const cap = Math.min(.05 * scale * this.high[this.body[s]], Math.max(0, room));
        if (crossed) {
          const fade = turnDrift(a, i, t, same ? advance / stride : 0, plant, lift, age, stride, mx, mz, yaw, spin, scale);
          // Let the outside foot widen the stance. The inside foot can
          // only draw back, never across its neighbour.
          const dx = cs * a[13 + i] - sn * a[11 + i], dz = sn * a[13 + i] + cs * a[11 + i];
          const sign = i ? -1 : 1, outside = sign * a[15 + i] >= 0;
          const pull = outside ? dz : Math.min(0, dz);
          const wide = outside ? sign * Math.max(.4 * Math.abs(dz), sign * dx) : 0;
          const part = clamp(Math.abs(a[15 + i]) / .16, 0, 1) * (outside ? 1 : .65 * clamp(age / .1, 0, 1));
          const g = Math.min(1, cap / Math.max(.2 * scale, Math.hypot(wide, pull))) * fade * part;
          x += (cs * wide + sn * pull) * g; z += (cs * pull - sn * wide) * g;
        } else {
          const bias = startDrift(a, i, t, same ? advance / stride : 0, plant, lift, age, stride, cap);
          x += Math.sin(yaw + a[q]) * bias; z += Math.cos(yaw + a[q]) * bias;
        }
      }
      const rot = swing ? clamp(a[q] + bias * lead, -1.7, 1.7) : a[q];
      if (swing) { x += leadX * lead; z += leadZ * lead; }
      if (Math.abs(rot) > .0002 || x * x + z * z > 1e-8) active = true;
      const o = this.bends * 8 + 4 * i;
      pen[o] = Math.cos(rot * weight); pen[o + 1] = Math.sin(rot * weight);
      pen[o + 2] = (cs * x - sn * z) * weight; pen[o + 3] = (sn * x + cs * z) * weight;
    }
    if (active && !leaving) clearStep(pen, this.bends * 8, phase, stride, scale, running, weight * ramp);
    if (leaving) a[6] = age >= SOFT && !a[11] && !a[12] && (!crossed || !a[13] && !a[14] && !a[15] && !a[16]) ? -1 : age;
    if (!active) {
      const slope = a.length === PINS && a[6] && this.clock - a[7] < 1.4;
      if (look < 0 && !slope && (!leaving || age >= SOFT)) states[s] = null;
      return;
    }
    // Keep the original 64 places available to close walkers. More
    // distant feet use only spare slots, even if drawn first.
    if (this.bends === 64) {
      const out = this.outer[--this.outerTurns];
      states[this.who[this.bent[out]]] = null;
      this.bent[out] = n;
      pen.copyWithin(out * 8, 64 * 8);
    } else {
      if (fd >= 25) (this.outer ??= new Uint8Array(64))[this.outerTurns++] = this.bends;
      (this.bent ??= new Int32Array(64))[this.bends++] = n;
    }
  }
  // Somebody stands in the way at the height of an eye: the viewer. Whoever comes towards them steps to the side in good time, as people do, and goes back to their own line behind them. ox, oz: metres from that line; side: where they pass, 1 right, -1 left.
  pass(s, x, y, z, dx, dz, car, e, fresh, dt, long) {
    const { ox, oz, vx, vz, side, way: w } = this, l = Math.hypot(dx, dz), goes = car === 0 && l > 0.05, v = goes ? l / Math.max(0.05, long) : 0; if (l > 0.01) { this.ux[s] = dx / l; this.uz[s] = dz / l; } const ux = this.ux[s], uz = this.uz[s]; w.x = ox[s]; w.z = oz[s]; w.turn = 0; let gx = 0, gz = 0, hurry = 0;
    if (e && !car && (goes || fresh)) { const ex = e.x - x, ez = e.z - z, a = ex * ux + ez * uz, b = ez * ux - ex * uz; if (a > (goes ? -0.9 : -BERTH) && a < (goes ? 4.5 : BERTH) && Math.abs(b) < BERTH) { let k = side[s]; const at = q => this.free(x - uz * (b + q * BERTH), z + ux * (b + q * BERTH), y); if (!k) { k = b > 0 ? -1 : 1; if (this.free && !at(k) && at(-k)) k = -k; /* not into a wall, not off the curb */ } else if (k * b > 0.35) k = -k; side[s] = k; const g = b + k * BERTH; gx = -uz * g; gz = ux * g; hurry = clamp(1.6 - Math.abs(a) * 0.4, 0, 1); } else if (a < -1.5 || a > 6) side[s] = 0; } else if (!e) side[s] = 0;
    if (fresh || !dt) { if (fresh) { ox[s] = w.x = gx; oz[s] = w.z = gz; vx[s] = vz[s] = 0; } return w; } // seen for the first time: they are where they should be
    const fast = goes ? Math.min(0.9, 0.3 + v * 0.5) + hurry * 0.5 : car < 0 || l > 0.01 ? 0.8 : 0, mx = (gx - ox[s]) * 3, mz = (gz - oz[s]) * 3, m = Math.hypot(mx, mz), c = m > fast ? fast / m : 1, q = 1 - Math.exp(-dt * 7); vx[s] += (mx * c - vx[s]) * q; vz[s] += (mz * c - vz[s]) * q; ox[s] += vx[s] * dt; oz[s] += vz[s] * dt; if (!gx && !gz && Math.hypot(ox[s], oz[s]) < 0.004) ox[s] = oz[s] = vx[s] = vz[s] = 0; if (v > 0.3) w.turn = wrap(Math.atan2(ux * v + vx[s], uz * v + vz[s]) - Math.atan2(ux, uz)); return w;
  }
  // Person i of this frame holds what belongs to this row of the atlas, w: how much of it is there. was: the row of the posture they are just leaving.
  // part: another thing than the one of the row; keep: it takes part in the change of posture, as the hand does.
  hand(i, row, w, was, part = this.thing[row] - 1, keep = false) { const H = this.hands; if (w < 0.01 || H.n === HANDS) return; const j = H.n++; H.of[j] = i; H.row[j] = was ? row : -1; H.part[j] = part; H.keep[j] = keep ? 1 : 0; H.mode[j] = this.mode[row]; H.fade[j] = w; }
  main() {
    const { view: G, who, see, far, alpha, body, held } = this; G.begin(); for (let i = 0; i < this.n; i++) { if (!see[i]) continue; const s = who[i], d = far[i], a = alpha[i], b = body[s] * 4; if (a <= 0.001) continue; let l = 1; while (d > LEVELS[l]) l++; if (held[s] > 0) { G.put(b + l - 1, i, -held[s]); continue; } if (a < 1) { G.put(b + l - 1, i, a); continue; } const t = (LEVELS[l] - d) / (LEVELS[l] * FADE); if (t < 1) { G.put(b + l - 1, i, Math.max(0.001, t)); if (l < 4) G.put(b + l, i, -Math.max(0.001, t)); } else G.put(b + l - 1, i, 1); }
    const H = this.hands; for (let j = 0; j < H.n; j++) { const i = H.of[j], w = H.fade[j], p = this.kit + H.part[j] * 2, t = (FINE - far[i]) / (FINE * FADE); if (held[who[i]] > 0) continue; if (w < 0.999 || t <= 0 || t >= 1) G.put(t > 0.5 ? p : p + 1, this.n + j, w); else { G.put(p, this.n + j, Math.max(0.001, t)); G.put(p + 1, this.n + j, -Math.max(0.001, t)); } } G.end();
  }
  shadow(cam, eye) {
    const k = this.engine.shadows.cams.indexOf(cam);
    for (const g of this.casts) g.visible = false;
    const G = this.casts[k], w = cam.right - cam.left;
    if (!G || w >= 700) return;
    const { men: F, who, body, held, alpha } = this;
    aim(cam);
    G.begin();
    for (let i = 0; i < this.n; i++) {
      const s = who[i];
      if (held[s] > 0.5 || alpha[i] < 0.5) continue;
      const q = i * 16, x = F[q], y = F[q + 1] + 0.9, z = F[q + 2];
      const dx = x - eye.x, dy = y - eye.y, dz = z - eye.z;
      // Reject only clear misses here. The exact distance still decides
      // both the 170 m limit and the closest shadow's 14 m detail change.
      if (dx * dx + dy * dy + dz * dz > (SHADE_FAR + 1) ** 2 || sees(x, y, z, 1.4) < 0) continue;
      const d = Math.hypot(dx, dy, dz);
      if (d > SHADE_FAR) continue;
      G.put(body[s] * 4 + (w < 30 && d < 14 ? 0 : w < 100 ? 1 : 2), i, 1);
    }
    G.end();
  }
  movers(f) { const F = this.men; for (let i = 0; i < this.n; i++) if (this.dist[i] < SHADE_FAR) f(F[i * 16], F[i * 16 + 1] + 0.9, F[i * 16 + 2], 1.1); }
  // The person whose body is at a point of the picture. A dog that runs free leads to whoever it belongs to.
  at(p, reach = 0.6) { let best = -1, low = reach; for (let i = 0; i < this.n; i++) { const s = this.who[i]; const wheels = this.rides(s); if (this.riding[s] > CARS * 4 && !wheels) continue; /* then the car is meant */ const d = Math.hypot(p.x - this.x[s], p.z - this.z[s]) * (wheels ? 0.6 : 1); if (d < low && p.y > this.y[s] - 0.5 && p.y < this.y[s] + 2.1 && this.held[s] < 0.5) { low = d; best = s; } } if (best < 0) { const g = this.pack?.at?.(p.x, p.z, 0.6, p.y); if (g && this.on[g.slot]) best = g.slot; } return best; }

  // The page chooses what is needed next. Finish every part of a movement before letting anybody use its rows.
  next(pending) {
    const K = MOVES.length, n = this.people.length, acts = this.sits && this.crowd.acts, e = this.engine.camera.position;
    let best = -1, low = Infinity;
    for (const [k, [x, z]] of this.asked) {
      if (this.ready[k]) { this.asked.delete(k); continue; }
      if (pending?.has(k) || (k % K >= M.sit && !acts)) continue;
      const d = (x - e.x) ** 2 + (z - e.z) ** 2; if (d < low) { low = d; best = k; }
    }
    if (best >= 0) {
      const m = best % K, base = best - m;
      // The racket and glove must first be fitted to the hand of this body.
      const first = m === M.batwait || m === M.bat || (m > M.halt && m !== M.shuffle && CLUBS.has(m)) ? M.racket : m === M.fielding || m === M.crouch ? M.catch : m;
      return this.ready[base + first] || pending?.has(base + first) ? best : base + first;
    }
    for (let i = this.cursor; i < ORDER.length * n; i++) {
      const m = ORDER[Math.floor(i / n)], k = i % n * K + m;
      if (this.ready[k]) { if (i === this.cursor) this.cursor++; continue; }
      if (m >= M.sit && !acts) break; // the second set of clips comes once somebody sits down
      if (!pending?.has(k)) return k;
    }
    return -1;
  }
  // The helper gets the clips as they came from the file. The extra set is joined into the same list on demand.
  batch() {
    if (this.busy || (!this.asked.size && this.cursor >= ORDER.length * this.people.length)) return;
    const pending = new Set(), jobs = [];
    while (jobs.length < 3) {
      const k = this.next(pending); if (k < 0) break;
      pending.add(k); jobs.push([Math.floor(k / MOVES.length), k % MOVES.length]);
    }
    if (!jobs.length) return;
    const C = this.crowd, message = { jobs, eye: this.engine.camera.position.toArray() };
    if (!this.helper) {
      const w = this.helper = new Worker(new URL('./poses.worker.js', import.meta.url), { type: 'module' });
      w.onmessage = ({ data }) => { if (data.error) this.stop(data.error); else this.arrived = data.done; };
      w.onerror = e => { e.preventDefault(); this.stop(e.message); };
      // Some browsers dispatch this event without exposing an onmessageerror property.
      w.addEventListener('messageerror', () => this.stop('unreadable movement'));
      message.open = { people: this.people.map(({ k, it, id }) => ({ k, it, id })), things: C.A.things, clips: clips(C.M, C.M.list.slice(0, this.basic)) };
    }
    if (!this.extra && jobs.some(([, m]) => m >= M.sit)) {
      const list = C.M.list.slice(this.basic);
      message.more = { clips: clips(list.find(c => c.home)?.home, list), sizes: C.acts.sizes, all: C.acts.all }; this.extra = true;
    }
    this.busy = true; this.helper.postMessage(message);
  }
  stop(reason) {
    this.helper?.terminate(); this.helper = null; this.local = true; this.busy = false;
    console.warn('[sf] preparing poses on the page:', reason);
  }
  sample(ms) {
    if (this.arrived) { for (const p of this.arrived) this.install(p); this.arrived = null; this.busy = false; }
    if (!this.local && ms < 1e9 && typeof Worker !== 'undefined') {
      if (globalThis.sf?.ready) { try { this.batch(); return; } catch (err) { this.stop(err.message); } }
      else if (!this.asked.size) return; // let the first picture stand before starting work nobody has asked for
    }
    // Stills and a browser without helpers use exactly the same solver. Only the latter needs to spread the work over frames.
    const t = performance.now();
    while (performance.now() - t < ms) {
      if (!this.work) { const k = this.next(); if (k < 0) break; this.work = pose(this.crowd, this.people[Math.floor(k / MOVES.length)], k % MOVES.length); }
      const q = this.work.next(); if (q.done) { this.install(q.value); this.work = null; }
    }
  }
  // For stills: every movement that is wanted is there.
  async whole() { if (this.sits) await this.crowd.more(); this.sample(1e9); }
  where(r) { return ((r & 16383) * 2 + (r >> 14)) * COUNT * 12; } // where a row of the table begins
  install({ body, m, rows, thing, mode, club, goods, gait, support, fists, racket, mitt }) {
    const K = MOVES.length, k = body * K + m; if (this.ready[k]) return; // a still may have finished it while the helper was busy
    const v = this.people[body], base = body * PER + FIRST[m];
    for (let i = 0; i < FRAMES[m]; i++) {
      const r = base + i, o = this.where(r); this.atlas.set(rows.subarray(i * ROW, (i + 1) * ROW), o); this.tAtlas.addUpdateRange(o, ROW);
      this.thing[r] = thing[i]; this.mode[r] = mode[i]; this.club[r] = club[i]; this.goods[r] = goods[i];
    }
    this.tAtlas.source.dataReady = true; this.tAtlas.needsUpdate = true;
    if (support) this.support.set(support, body * 4);
    if (gait) this.gait[body * 2 + (m === M.run ? 1 : 0)] = gait;
    if (racket) v.club = this.fixed(racket); if (mitt) v.mitt = this.fixed(mitt); v.fists ??= fists; this.ready[k] = 1;
    for (const [set, from, put] of [[CLUBS, M.racket, v.club], [MITTS, M.catch, v.mitt]]) if (put) for (const q of m === from ? set : set.has(m) ? [m] : []) if (this.ready[v.k * K + q]) for (let i = 0; i < FRAMES[q]; i++) put(v.k * PER + FIRST[q] + i);
  }
  // Once fitted to a hand, a prop can be put into every row in which somebody carries it.
  fixed({ H, P, R, bit }) {
    const D = THREE.DataUtils;
    return r => { const q = this.where(r), A = this.atlas, m = i => D.fromHalfFloat(A[q + H + i]); for (let i = 0; i < 3; i++) for (let c = 0; c < 4; c++) { let s = c === 3 ? m(i * 4 + 3) : 0; for (let e = 0; e < 3; e++) s += m(i * 4 + e) * R[e][c]; A[q + P + i * 4 + c] = D.toHalfFloat(s); } this.tAtlas.addUpdateRange(q + P, 12); this.tAtlas.needsUpdate = true; this.club[r] |= bit; };
  }
  // Where the hand of person i of this frame is, for what hangs from it: side 0 left, 1 right.
  fist(i, side, out) {
    const F = this.men, q = i * 16, D = THREE.DataUtils, A = this.atlas;
    const h = (side ? B.handR : B.handL) * 12, p = this.people[this.body[this.who[i]]].fists?.[side];
    if (!p) return null;
    const c = F[q + 11] >= 4 ? SECOND : 0, k = F[q + 11] % 4;
    let x = 0, y = 0, z = 0;
    const add = (r, w) => {
      if (w <= 0) return;
      const o = this.where(r) + h, m = i => D.fromHalfFloat(A[o + i]);
      x += w * (m(0) * p[0] + m(1) * p[1] + m(2) * p[2] + m(3));
      y += w * (m(4) * p[0] + m(5) * p[1] + m(6) * p[2] + m(7));
      z += w * (m(8) * p[0] + m(9) * p[1] + m(10) * p[2] + m(11));
    };
    // Apply both ordinary poses, then any previous action, just as the
    // vertex shader does. A planted foot can reuse the last two fields.
    const w = F[q + 13] > .01 ? F[q + 13] : 0, f = F[q + 10];
    add((F[q + 8] & 16383) + c, (1 - f) * (1 - w));
    add((F[q + 9] & 16383) + c, f * (1 - w));
    const saved = F[q + 12];
    add(Math.floor(w && saved < 0 ? F[(-1 - saved) * 4] : saved), w);
    const s = Math.sin(F[q + 3]), g = Math.cos(F[q + 3]);
    let X = (g * x + s * z) * k, Y = y * k, Z = (g * z - s * x) * k;
    // The leash starts at the tilted hand on slopes and steps.
    const u = F[q + 14], v = F[q + 15];
    if (u || v) {
      const a = Math.sqrt(Math.max(0, 1 - u * u - v * v)), along = u * X + v * Z;
      const rise = Y - along / (1 + a);
      X += u * rise;
      Z += v * rise;
      Y = Y * a - along;
    }
    out[0] = F[q] + X;
    out[1] = F[q + 1] + Y;
    out[2] = F[q + 2] + Z;
    return out;
  }
  // Somebody at this place will soon need this movement: it is worked out before the others, the nearest to the camera first.
  ask(b, m, x, z) { const k = b * MOVES.length + m; if (this.ready[k]) return; const e = this.engine.camera.position, q = this.asked.get(k); if (!q || Math.hypot(x - e.x, z - e.z) < Math.hypot(q[0] - e.x, q[1] - e.z)) this.asked.set(k, [x, z]); }
}

// A clip that has already been sampled no longer points back to its second file. If all of them have been sampled, send those samples.
function clips(source, list) {
  const items = list.map(({ home, rot, pel, ...c }) => source ? c : { ...c, rot, pel });
  return { items, step: source?.step, data: { d: { array: source?.d } } };
}
