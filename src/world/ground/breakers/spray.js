// Spray: where a wave runs against steep rock or a wall it bursts upwards. Along every such shore stands a row of places, three metres apart; each crest that gets there throws clots of foam, mist and single drops, each on its own way through the air, and how high depends on that crest (swell.js). Nothing is stored.
// The air holds small drops back more than large ones: a clot flies like a stone, mist stops at once and drifts away with the wind.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../engine/materials.js';
import { STEP } from './place.js';
import { SEA, SWELL } from './swell.js';

const APART = 3, EACH = 400, LIVE = 150, CLOTS = 0.46, MIST = 0.64; // metres between two places, pieces thrown at each (for a recording, and live), shares: clots up to here, mist up to here, then drops
const { min, max, hypot, floor, ceil } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const VERT = at => /* glsl */`
in vec2 position; in vec4 aAt, aGo, aLot; uniform float uPixel; out vec4 vQ, vK; out vec3 vSide, vUp; ${SWELL(at)}
/* aAt: place, seconds a crest needs to get here, how hard it hits; aGo: which way the shore looks, how high the rock stands behind it, metres along the coast; aLot: chance */
vec3 flight(float t, vec3 v, float tau, vec3 wind, out vec3 run) { float e = exp(-t / tau), g = 9.81 * tau; vec3 still = wind - vec3(0.0, g, 0.0); run = still + (v - still) * e; return still * t + (v - still) * tau * (1.0 - e); }
void main() {
  float now = uBeat.x, N = floor((now - aAt.z) / PER), s = aGo.w; vec4 k = crest(N, s); float a = now - N * PER - k.x - aAt.z, n = N; if (a < 0.0) { n = N - 1.0; k = crest(n, s); a = now - n * PER - k.x - aAt.z; }
  vec4 h = vec4(hash22(aLot.xy * 91.7 + mod(n, 64.0) * 1.31), hash22(aLot.zw * 57.3 + mod(n, 64.0) * 2.17)); float kind = aLot.x, force_ = aAt.w * k.y * uBeat.z * (0.75 + 0.5 * vnoise(vec2(s / 7.0, n * 3.7))), high = min(7.4 * force_, 12.5), V = sqrt(19.62 * max(high, 0.01)); gl_Position = vec4(2.0, 2.0, 2.0, 1.0); vQ = vK = vec4(0.0); vSide = vUp = vec3(0.0); vCur = vPrv = vec4(0.0); vWorld = vN = vec3(0.0);
  bool mist = kind >= ${CLOTS.toFixed(2)} && kind < ${MIST.toFixed(2)}, drop = kind >= ${MIST.toFixed(2)}; float late = (mist ? 0.5 : 0.36) * h.x * h.x + (drop ? 0.1 : 0.0), t = a - late, life = mist ? 3.6 : 0.5 + V / 4.6; if (high < 0.5 || t < 0.0 || t > life) return;
  vec2 out_ = aGo.xy, along = vec2(-out_.y, out_.x); /* it goes up in fingers: what belongs to one of them takes the same road, faster or slower */ vec2 g1 = hash22(vec2(floor(aLot.y * 4.0) * 7.3 + mod(n, 64.0) * 1.9, s * 0.731)), g2 = hash22(vec2(s * 1.37 + 5.0, floor(aLot.y * 4.0) * 3.1 + mod(n, 64.0) * 2.3)); float own = mist ? 0.8 : 0.16, lean = mix(-0.34, 0.16, smoothstep(1.0, 5.0, aGo.z)) + 0.42 * (g1.x - 0.5) + own * 0.45 * (h.y - 0.5), fan = 0.75 * (g1.y - 0.5) + own * 0.6 * (h.z - 0.5), up = mist ? 0.40 + 0.45 * h.w : (0.42 + 0.60 * g2.x) * (0.30 + 0.72 * sqrt(h.w)); vec3 v = V * vec3(out_.x * lean + along.x * fan, up, out_.y * lean + along.y * fan), wind = vec3(uWind.x, 0.0, uWind.y) * uWind.z * (mist ? 3.6 : 2.0), run, r2;
  float tau = mist ? 0.34 : drop ? 0.8 : 1.5, dt = clamp(now - uBeat.y, 0.0, 0.1); vec3 o = vec3(aAt.x, ${SEA} + 0.3 * force_, aAt.y) + vec3(along.x, 0.0, along.y) * (aLot.y - 0.5) * ${(APART * 1.5).toFixed(1)} + vec3(out_.x, 0.0, out_.y) * (aLot.z - 0.35) * 1.3, p = o + flight(t, v, tau, wind, run), w = t > dt ? o + flight(t - dt, v, tau, wind, r2) : p - run * dt; if (p.y < ${SEA} - 1.0) return;
  vec3 e = p - uCam; float d = length(e), one = 0.55 * uPixel * d, size = mist ? (0.55 + 1.15 * aLot.w) * (0.5 + 0.9 * t) : drop ? 0.008 + 0.026 * aLot.w * aLot.w * aLot.w : (0.035 + 0.21 * aLot.w * aLot.w * aLot.w) * (0.7 + 0.9 * t) * (0.7 + 0.06 * high), wide = max(size, one); e /= max(d, 1e-3); float speed = length(run); vec3 u = normalize(run + vec3(0.0, 1e-3, 0.0)), side = normalize(cross(u, e) + 1e-5), top = mist ? cross(e, side) : u; side = mist ? side : side;
  float stretch = mist ? 1.0 : drop ? max(speed * 0.011, wide * 1.3) / wide : 1.4 + 1.1 * h.y + 0.20 * speed; vec3 c = side * wide * position.x + top * wide * stretch * position.y; float thin = size / wide, gone = smoothstep(life, life * (mist ? 0.25 : 0.55), t) * smoothstep(0.0, 0.08, t); vQ = vec4(position, wide, stretch); vK = vec4(mist ? 1.0 : drop ? 2.0 : 0.0, drop ? thin * gone : mist ? 0.19 * gone : gone, t, aLot.z * 31.0 + h.y * 17.0); vSide = side; vUp = normalize(cross(side, e)); if (dot(vUp, top) < 0.0) vUp = -vUp; emit(p + c, w + c, -e);
}`;
const FRAG = /* glsl */`
in vec4 vQ, vK; in vec3 vSide, vUp; uniform sampler2D tSkin;
void main() {
  float r = length(vQ.xy), a, v_ = 0.5; vec3 n; if (vK.x > 1.5) { a = vK.y * (1.0 - vQ.x * vQ.x) * smoothstep(1.0, 0.5, abs(vQ.y)); n = normalize(vN + 0.5 * vSide * vQ.x + vec3(0.0, 0.5, 0.0)); }
  else { if (r > 1.0) discard; vec2 q = vec2(vQ.x, vQ.y * (1.0 + 0.30 * (vQ.w - 1.0))) * vQ.z; vec4 u = texture(tSkin, q * 0.34 + vK.w * vec2(0.37, 0.61)), v = texture(tSkin, q * 1.15 + vK.w * vec2(0.71, 0.23)); float f = 0.45 * u.a + 0.25 * v.a + 0.30 * v.r, round_ = 1.0 - r * r; v_ = mix(0.5, v.r, 0.8);
    if (vK.x > 0.5) a = vK.y * round_ * round_ * smoothstep(0.2, 0.7, f + 0.12); else a = vK.y * 0.70 * smoothstep(0.0, 0.80, round_ * 0.95 + (f - 0.5) * 2.7 - 0.20 - 0.36 * min(vK.z, 1.6)); n = normalize(vN * 0.9 + vec3(0.0, 0.45, 0.0) + vSide * (vQ.x * 0.35 + (v.g - 0.5) * 1.1) + vUp * (vQ.y * 0.25 + (v.b - 0.5) * 1.1)); }
  if (ign(gl_FragCoord.xy + 23.0 * fract(vK.w * 3.17), uFrameNo) >= a) discard; n = normalize(n + (vK.x > 0.5 && vK.x < 1.5 ? 1.2 : 0.25) * uSunDir); /* light goes through it: no side is dark */ writeG(vec3(0.72, 0.745, 0.76) * (0.52 + 0.70 * v_ * v_ + 0.18 * fract(vK.w * 0.37)), n, 0.8, 0.0, ${FLAG.DEFAULT}.0, 0.0, 1.0);
}`;

export class Spray {
  constructor(engine, sea, { tWhen, tCrest, tShore, tSkin, uBeat }) { this.e = engine; this.sea = sea; this.pixel = { value: 0.001 }; this.mat = gMaterial({ name: 'spray ' + sea.at.name, uniforms: { tWhen, tCrest, tShore, tSkin, uBeat, uPixel: this.pixel }, side: THREE.DoubleSide, vert: VERT(sea.at), frag: FRAG }).main; this.materials = [this.mat]; }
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
  show(on) { if (!this.mesh) return; this.mesh.visible = on && !!this.list.length; this.mesh.geometry.instanceCount = this.list.length * Math.min(EACH, Math.round(LIVE * (this.e.finer ?? 1))); const c = this.e.camera; this.pixel.value = 2 * Math.tan(c.fov * Math.PI / 360) / (this.e.r.getDrawingBufferSize(SIZE).y || 1080); }
}
const SIZE = new THREE.Vector2();
