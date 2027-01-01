// The surf along the cliffs. A band of water on both sides of the waterline, a few centimetres over the sea of water.js: it rises where a swell runs up the rock, sinks back, and carries the foam. Further out than thirty metres it dissolves into the sea.
// The ocean's swell comes in through the Golden Gate and passes along the coast from west to east, so that every place has its own moment. Points and stacks get more of it than coves, and what faces away from the ocean gets little.
// Everything is a function of place and time, nothing is stored: a film can ask for any moment.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../../engine/materials.js';
import { CHOP, RUFFLE, SEA } from '../../water.js';
import { BOX } from './place.js';
import { GO, WIDE } from './shore.js';

const { x0: X0, z0: Z0, w: W, h: H } = BOX;
const BEAT = /* glsl */`
const float PERIOD = 10.5; const vec2 GO = vec2(${GO.join(', ')});
/* seconds since the last swell reached this place, and its number */
vec2 beat(vec2 p) { p += vec2(5600.0, 2700.0); float t = uTime / PERIOD - dot(p, GO) / (PERIOD * 8.5) - 0.55 * vnoise(p * 0.013 + 3.0), n = floor(t); return vec2((t - n) * PERIOD, n); }
/* how strong swell number n is here; sets of higher ones come every minute or two */
float strong(float n, vec2 p) { float s = dot(p, GO); return (0.30 + 1.05 * vnoise(vec2(n * 0.31, 5.5))) * (0.45 + 0.95 * vnoise(vec2(s / 37.0 + n * 3.7, n * 5.1))); }
/* how far the water stands over the calm sea, d metres from the rock */
float surge(vec2 b, vec2 p, float d) { float y = 0.0; for (int k = -1; k < 2; k++) { float age = b.x + float(k) * PERIOD, A = strong(b.y - float(k), p); y += A * 0.85 * (age < 0.7 ? exp(-(age - 0.7) * (age - 0.7) / 0.5) : exp((0.7 - age) / 2.1)) * exp(-max(d, 0.0) / 4.5); if (age < 0.0) { float x = d + age * 5.0; y += 0.30 * A * exp(-x * x / 14.0) * smoothstep(${WIDE}.0, 16.0, d); } } return y - 0.10; }
`;
const VERT = /* glsl */`
in vec3 position; in vec4 aShore; uniform sampler2D tLee; uniform vec4 uLee; out vec4 vShore, vForce; out vec2 vBeat; ${CHOP}${BEAT}
/* as in water.js: how far the wind has come over open water, and what that makes of the four tiles of waves */
vec4 force(vec2 p) { float v = textureLod(tLee, (p - uLee.xy) / uLee.zw, 0.0).r; return vec4(smoothstep(0.60, 0.95, v), smoothstep(0.30, 0.72, v), 0.10 + 0.90 * smoothstep(0.12, 0.55, v), 0.20 + 0.80 * smoothstep(0.08, 0.50, v)); }
void main() {
  vec2 p = position.xy; float r = distance(vec3(p.x, ${SEA}, p.y), uCam), d = aShore.x; vShore = aShore; vForce = force(p); vBeat = beat(p);
  float y = aShore.y * surge(vBeat, p, d), e = aShore.y * surge(vBeat, p, d + 0.5) - y; vec3 w = vec3(p.x, ${SEA} + chop(p, distance(p, uCam.xz), vForce.xy) + y + 0.04 + 0.0004 * r, p.y); emit(w, w, normalize(vec3(-aShore.z * e * 2.0, 1.0, -aShore.w * e * 2.0)));
}`;
const FRAG = /* glsl */`
in vec4 vShore, vForce; in vec2 vBeat; ${RUFFLE}${BEAT}
void main() {
  vec2 p = vWorld.xz; float d = vShore.x, a = vShore.y, dist = length(vWorld - uCam); if (ign(gl_FragCoord.xy, uFrameNo) < smoothstep(${WIDE - 8}.0, ${WIDE}.0, d)) discard;
  float far = smoothstep(0.10, 0.75, max(length(dFdx(p)), length(dFdy(p)) * 0.35)), rag = 5.0 * (vnoise(p * 0.19 + 7.0) - 0.5) + 2.2 * (vnoise(p * 0.71) - 0.5), foam = 0.0, white = 0.0; vec2 b = beat(p);
  for (int k = 0; k < 3; k++) { float age = b.x + float(k) * PERIOD, A = a * strong(b.y - float(k), p), out_ = 1.5 + 13.0 * A * (1.0 - exp(-age * 0.30)), in_ = smoothstep(out_ + 1.5, out_ - 3.0, d + rag), up = smoothstep(0.0, 0.5, age); foam += in_ * up * A * (1.5 * exp(-age / 1.8) + 0.85 * exp(-age / 7.0)); white += up * A * exp(-age / 1.3) * smoothstep(out_ * 0.8 + 1.0, 0.0, d + rag * 0.5); }
  /* along the rock itself it never stops, and further out old foam lies in streaks */
  foam += smoothstep(3.2, 0.4, d + 0.35 * rag) * (0.45 + 0.35 * a) + a * smoothstep(${WIDE - 2}.0, 5.0, d) * 1.1 * vnoise(vec2(dot(p, GO) / 19.0, dot(p, vec2(-GO.y, GO.x)) / 5.0 + 0.02 * uTime)) * vnoise(p * 0.11 + 31.0);
  float f = max(foamy(p + 0.25 * vec2(vnoise(p * 0.5 + uTime * 0.23), vnoise(p * 0.5 + 40.0 - uTime * 0.19)), min(foam, 1.1), far), smoothstep(0.25, 0.9, white * (0.55 + 0.9 * vnoise(p * 1.7 + vec2(0.0, uTime * 0.9)))) * 0.95);
  vec4 m = vForce; gusty(p, m); vec3 r = ruffle(p, lay(p), dist, m); vec2 s = r.xy - vN.xz / max(vN.y, 0.3); s *= min(1.0, 0.95 / max(length(s), 1e-4));
  vec3 body = mix(deep(p), vec3(0.046, 0.084, 0.070), smoothstep(14.0, 1.0, d) * 0.7 + 0.3 * sat(foam)); writeG(body, normalize(vec3(-s.x, 1.0, -s.y)), sqrt(r.z * 0.5) * 2.0, 0.0, ${FLAG.WATER}.0, sat(f) * 0.96, 1.0);
}`;

export function surfMaterial(engine) { const u = engine.sea.u; return gMaterial({ name: 'cliff-surf', uniforms: { tS0: u.tS0, tS1: u.tS1, tS2: u.tS2, tS3: u.tS3, tFoam: u.tFoam, tLace: u.tLace, uGust: u.uGust, tLee: u.tLee, uLee: u.uLee }, side: THREE.DoubleSide, vert: VERT, frag: FRAG }).main; }
export function surfMesh({ at, say, index }, mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(at, 3)); g.setAttribute('aShore', new THREE.BufferAttribute(say, 4)); g.setIndex(new THREE.BufferAttribute(index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(X0 + W / 2, SEA, Z0 + H / 2), Math.hypot(W, H) / 2 + 10); const m = new THREE.Mesh(g, mat); m.name = 'cliff surf'; return m; }
