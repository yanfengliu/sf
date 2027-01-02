// Spray: where a wave runs against steep rock or a wall it bursts upwards. Along every such shore stands a row of places, three metres apart; each crest that gets there throws torn sheets and strands of water, handfuls of drops and single ones, each on its own way through the air, and how high depends on that crest (swell.js). Nothing is stored.
// The air holds small drops back more than large ones: a sheet flies like a stone and tears on the way, mist stops at once and drifts away with the wind. It shows only when the water is falling back.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../engine/materials.js';
import { STEP } from './place.js';
import { SEA, SWELL } from './swell.js';

const APART = 3, EACH = 400, LIVE = 150, RAGS = 0.52, MIST = 0.59, HANDS = 0.88; // metres between two places, pieces thrown at each (for a recording, and live), shares: torn sheets and strands up to here, mist up to here, handfuls of drops up to here, then single drops
const { min, max, hypot, floor, ceil } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VERT = at => /* glsl */`
in vec2 position; in vec4 aAt, aGo, aLot; uniform float uPixel, uShare; uniform vec2 uMoment; out vec4 vQ, vK; out vec3 vSide, vUp; ${SWELL(at)}
/* aAt: place, seconds a crest needs to get here, how hard it hits; aGo: which way the shore looks, how high the rock stands behind it, metres along the coast; aLot: chance */
vec3 flight(float t, vec3 v, float tau, vec3 wind, out vec3 run) { float e = exp(-t / tau), g = 9.81 * tau; vec3 still = wind - vec3(0.0, g, 0.0); run = still + (v - still) * e; return still * t + (v - still) * tau * (1.0 - e); }
void main() {
  float now = uBeat.x, N = floor((now - aAt.z) / PER), s = aGo.w; vec4 k = crest(N, s); float a = now - N * PER - k.x - aAt.z, n = N; if (a < 0.0) { n = N - 1.0; k = crest(n, s); a = now - n * PER - k.x - aAt.z; }
  vec4 h = vec4(hash22(aLot.xy * 91.7 + mod(n, 64.0) * 1.31), hash22(aLot.zw * 57.3 + mod(n, 64.0) * 2.17)); float kind = aLot.x, force_ = aAt.w * k.y * uBeat.z * (0.75 + 0.5 * vnoise(vec2(s / 7.0, n * 3.7))), high = min(7.4 * force_, 12.5), V = sqrt(19.62 * max(high, 0.01)); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vK = vec4(0.0); vSide = vUp = vec3(0.0); vCur = vPrv = vec4(0.0); vWorld = vN = vec3(0.0);
  bool mist = kind >= ${RAGS.toFixed(2)} && kind < ${MIST.toFixed(2)}, hand = kind >= ${MIST.toFixed(2)} && kind < ${HANDS.toFixed(2)}, drop = kind >= ${HANDS.toFixed(2)}, strand = kind < ${RAGS.toFixed(2)} && fract(aLot.z * 7.0) < 0.30, veil = kind < ${RAGS.toFixed(2)} && fract(aLot.z * 7.0) > 0.58; /* veil: spray too fine to see its drops, which flies along with the strands */ float late = 0.36 * h.x * h.x + (drop || hand ? 0.06 : 0.0), t = a - late, life = mist ? 4.2 : 0.5 + V / 4.6; if (high < 0.5 || t < 0.0 || t > life) return;
  vec2 out_ = aGo.xy, along = vec2(-out_.y, out_.x); /* it goes up in fingers: what belongs to one of them takes the same road, faster or slower */ vec2 g1 = hash22(vec2(floor(aLot.y * 4.0) * 7.3 + mod(n, 64.0) * 1.9, s * 0.731)), g2 = hash22(vec2(s * 1.37 + 5.0, floor(aLot.y * 4.0) * 3.1 + mod(n, 64.0) * 2.3)); float own = mist ? 0.8 : hand ? 0.26 : 0.15, lean = mix(-0.34, 0.16, smoothstep(1.0, 5.0, aGo.z)) + 0.42 * (g1.x - 0.5) + own * 0.45 * (h.y - 0.5), fan = 0.75 * (g1.y - 0.5) + own * 0.6 * (h.z - 0.5), up = mist ? 0.36 + 0.45 * h.w : (0.42 + 0.60 * g2.x) * (0.26 + 0.76 * sqrt(h.w)); vec3 v = V * vec3(out_.x * lean + along.x * fan, up, out_.y * lean + along.y * fan), wind = vec3(uWind.x, 0.0, uWind.y) * uWind.z * (mist ? 3.6 : 2.0), run, r2;
  float tau = mist ? 0.46 : drop || hand ? 0.8 : 1.5, dt = clamp(now - uBeat.y, 0.0, 0.1); vec3 o = vec3(aAt.x, ${SEA} + 0.3 * force_, aAt.y) + vec3(along.x, 0.0, along.y) * (aLot.y - 0.5) * ${(APART * 1.5).toFixed(1)} + vec3(out_.x, 0.0, out_.y) * (aLot.z - 0.35) * 1.3, p = o + flight(t, v, tau, wind, run), w = t > dt ? o + flight(t - dt, v, tau, wind, r2) : p - run * dt; if (p.y < ${SEA} - 1.0) return;
  vec3 e = p - uCam; float d = length(e), big = aLot.w * aLot.w, speed = length(run), one = 0.55 * uPixel * d, size = mist ? (0.55 + 1.05 * aLot.w) * (0.5 + 0.8 * t) : drop ? 0.005 + 0.018 * big * aLot.w : hand ? (0.10 + 0.20 * aLot.w) * (0.6 + 1.5 * t) : veil ? (0.13 + 0.25 * aLot.w) * (0.6 + 1.1 * t) : strand ? (0.009 + 0.022 * aLot.w) * (0.8 + 0.7 * t) : (0.035 + 0.105 * big) * (0.7 + 1.1 * t) * (0.7 + 0.06 * high), wide = max(size, one); e /= max(d, 1e-3); vec3 u = normalize(run + vec3(0.0, 1e-3, 0.0)), side = normalize(cross(u, e) + 1e-5), top = mist ? cross(e, side) : u;
  /* a single drop is drawn long by the time the picture is open. A recording has moments for that, a live picture has one */
  float stretch = mist ? 1.0 : drop ? (uMoment.y > 1.5 ? 1.25 : max(speed * 0.011, wide * 1.3) / wide) : hand ? 1.5 + 0.10 * speed : veil ? 1.4 + 0.13 * speed : strand ? 7.0 + 12.0 * h.y : 1.6 + 1.2 * h.y + 0.14 * speed; vec3 c = side * wide * position.x + top * wide * stretch * position.y; float thin = size / wide, gone = smoothstep(life, life * (mist ? 0.30 : 0.70), t) * smoothstep(0.0, 0.06, t);
  /* mist is what is left in the air when the water is falling back; the fewer pieces there are the thicker each of them is */
  vQ = vec4(position, wide, stretch); vK = vec4(mist ? 1.0 : drop ? 2.0 : hand ? 3.0 : veil ? 0.3 : 0.0, drop ? thin * gone : mist ? (1.0 - exp(-0.050 * uShare)) * gone * mix(0.40, 1.0, smoothstep(0.35, 1.4, t)) * smoothstep(0.0, 0.3, t) : veil ? (1.0 - exp(-0.42 * uShare)) * gone : 0.80 * gone, mix(0.92, 0.15, smoothstep(0.0, 0.62 * life, t)), aLot.z * 31.0 + h.y * 17.0); vSide = side; vUp = normalize(cross(side, e)); if (dot(vUp, top) < 0.0) vUp = -vUp;
  /* every finger is a round body: what flies on its sunny side is bright, what flies behind is in its shade */
  vec3 lump = vec3(out_.x * (h.y - 0.5) + along.x * (h.z - 0.5), 0.0, out_.y * (h.y - 0.5) + along.y * (h.z - 0.5)) * 2.0; emit(p + c, w + c, normalize(lump * (mist ? 0.3 : 0.75) - e * 0.7 + vec3(0.0, 0.45, 0.0)));
}`;
const FRAG = /* glsl */`
in vec4 vQ, vK; in vec3 vSide, vUp; uniform sampler2D tSkin, tNet; uniform vec2 uMoment;
void main() {
  float in_ = 1.0 - dot(vQ.xy, vQ.xy), a, tone = 1.0; vec2 q = vec2(vQ.x, vQ.y * vQ.w) * vQ.z; float px = 0.5 * (length(dFdx(q)) + length(dFdy(q))); vec3 n = vN;
  if (vK.x > 2.5) { /* a handful: in every field of it one drop, each of its own size; smaller than a pixel it covers only its share of it */
    vec2 g = vQ.xy * 3.5 + 7.0, c = floor(g), h = hash22(c + floor(vK.w * 13.0)); float lot = fract(h.x * 37.0 + h.y * 11.0), is = 0.005 + 0.017 * lot * lot * lot, R = max(is, 0.60 * px); vec2 to = (fract(g) - 0.2 - 0.6 * h) * vec2(1.0, vQ.w * 0.7) * vQ.z / 3.5; a = vK.y * is * is / (R * R) * smoothstep(1.25, 0.70, length(to) / R) * smoothstep(0.0, 0.25, in_); n += 0.5 * vSide * to.x / R; tone = 1.08; }
  else if (vK.x > 1.5) { a = vK.y * (1.0 - vQ.x * vQ.x) * smoothstep(1.0, 0.5, abs(vQ.y)); n += 0.5 * vSide * vQ.x; tone = 1.08; }
  else if (vK.x > 0.5) { if (in_ <= 0.0) discard; vec2 w = q * 0.17 + vK.w * vec2(0.37, 0.61); float f = 0.5 + 2.4 * (0.6 * (texture(tSkin, w).r - 0.43) + 0.4 * (texture(tSkin, w * 3.1 + 0.3).r - 0.43)); a = vK.y * in_ * in_ * smoothstep(0.1, 0.9, f); n = normalize(n) + 0.9 * uSunDir; }
  else { /* a sheet of water tears as foam does: holes, then threads, in the end only the knots fly on, as drops */
    if (in_ <= 0.0) discard; vec2 w = vec2(q.x, q.y * 0.36) * 1.70 + vK.w * vec2(0.37, 0.61); vec4 u = texture(tNet, w), v = texture(tNet, w.yx * vec2(1.9, 2.6) + 0.4), s = texture(tSkin, w * 1.3); float need = 0.60 * u.r + 0.40 * v.g, much = vK.z * smoothstep(0.0, 0.95, in_), b = vK.x > 0.1 ? 0.55 : clamp(px * 14.0, 0.12, 0.45); a = vK.y * smoothstep(need - b, need + b, much) * smoothstep(0.0, 0.25, in_);
    n += vSide * (vQ.x * 0.30 + (s.g - 0.5) * 1.0) + vUp * (s.b - 0.5) * 0.8; tone = 0.96 + 1.3 * (s.r - 0.43) + 0.22 * clamp(much - need, -0.5, 0.5); }
  /* as many of the moments of a recorded picture as it covers of the pixel, evenly, each piece beginning with another one; a live picture smooths its dots over the next ones */
  float lot = uMoment.y > 1.5 ? (mod(uMoment.x * 13.0 + floor(fract(vK.w * 5.17) * uMoment.y), uMoment.y) + hash12(gl_FragCoord.xy + 31.0 * fract(vK.w * 3.17))) / uMoment.y : ign(gl_FragCoord.xy + 23.0 * fract(vK.w * 3.17), uFrameNo); if (lot >= a) discard;
  /* light goes through it: no side is dark */ writeG(vec3(0.72, 0.745, 0.76) * tone, normalize(normalize(n) + 0.50 * uSunDir), 0.8, 0.0, ${FLAG.DEFAULT}.0, 0.0, 1.0);
}`;

export class Spray {
  constructor(engine, sea, { tWhen, tCrest, tShore, tSkin, tNet, uBeat }) { this.e = engine; this.sea = sea; this.pixel = { value: 0.001 }; this.share = { value: 1 }; this.mat = gMaterial({ name: 'spray ' + sea.at.name, uniforms: { tWhen, tCrest, tShore, tSkin, tNet, uBeat, uPixel: this.pixel, uShare: this.share }, side: THREE.DoubleSide, vert: VERT(sea.at), frag: FRAG }).main; this.materials = [this.mat]; }
  // The places along the shore: where the ground comes out of the water, steep enough and turned towards the swell
  places() {
    const { W, H, S, at: { box: { x0, z0 } } } = this.sea, sea = this.sea, out = [], seen = new Set(), D = (i, k) => sea.T[(clamp(k, 0, H - 1) * W + clamp(i, 0, W - 1)) * 4 + 1];
    for (let k = 2; k < H - 2; k++) for (let i = 2; i < W - 2; i++) for (const [p, q] of [[1, 0], [0, 1]]) { const a = D(i, k), b = D(i + p, k + q); if (a > 0.1 === b > 0.1) continue; const t = (a - 0.1) / (a - b), x = x0 + (i + 0.5 + t * p) * STEP, z = z0 + (k + 0.5 + t * q) * STEP, cell = floor(x / APART) + ',' + floor(z / APART); if (seen.has(cell)) continue;
      let gx = 0, gz = 0; for (let m = 1; m < 4; m++) { gx += D(i + m, k) - D(i - m, k); gz += D(i, k + m) - D(i, k - m); } const l = hypot(gx, gz) || 1; gx /= l; gz /= l; const [T, , K] = sea.look(x + gx * 5, z + gz * 5), T2 = sea.look(x + gx * 9, z + gz * 9)[0], face = ease(-0.15, 0.75, (T - T2) / 4 * 4.6), steep = S[(k * W + i) * 4] / 255, hard = K * face * ease(0.25, 0.8, steep); if (hard < 0.16) continue;
      seen.add(cell); out.push({ x, z, gx, gz, T: sea.look(x, z)[0], hard, high: max(0, -D(i - Math.round(gx * 3), k - Math.round(gz * 3)) - 0.9) }); }
    return out;
  }
  build() {
    const L = this.list = this.places(), n = L.length * EACH, A = new Float32Array(n * 4), G = new Float32Array(n * 4), R = new Float32Array(n * 4), z0 = this.sea.at.box.z0; let s = 7; const r = () => (s = s * 16807 % 2147483647) / 2147483647; let o = 0; for (let e = 0; e < EACH; e++) for (const p of L) { A.set([p.x, p.z, p.T, p.hard], o); G.set([p.gx, p.gz, p.high, p.z - z0], o); R.set([((e + r()) / EACH * 7.0) % 1, r(), r(), r()], o); o += 4; } // the first few of them hold something of every kind from every place
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 1, -1, 1, 1, -1, 1]), 2)); g.setIndex([0, 1, 2, 0, 2, 3]); for (const [k, a] of [['aAt', A], ['aGo', G], ['aLot', R]]) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4)); g.instanceCount = n; this.mesh = new THREE.Mesh(g, this.mat); this.mesh.name = 'spray ' + this.sea.at.name; this.mesh.frustumCulled = false; this.mesh.visible = false; this.e.opaque.add(this.mesh);
  }
  show(on) { if (!this.mesh) return; this.mesh.visible = on && !!this.list.length; const each = Math.min(EACH, Math.round(LIVE * (this.e.finer ?? 1))), c = this.e.camera, part = c.view?.enabled ? c.view.fullHeight / c.view.height : 1; this.mesh.geometry.instanceCount = this.list.length * each; this.share.value = EACH / each; this.pixel.value = 2 * Math.tan(c.fov * Math.PI / 360) / (part * (this.e.r.getDrawingBufferSize(SIZE).y || 1080)); }
}
const SIZE = new THREE.Vector2();
