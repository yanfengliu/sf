// The water of the lagoon itself, from close by. It takes the lagoon's share of the ponds' mesh (src/world/ponds) and draws that with more than an ordinary pond has: waves from the jet, foam, what hangs below the surface, dust and pollen in the lee.
import * as THREE from 'three';
import { FLAG, gMaterial } from '../../../src/engine/materials.js';
import { compiled, tNoise } from '../../../src/engine/common.js';
import { WIND } from '../../../src/world/water.js';
import { FLIGHT } from './flight.js';
import { FOOT } from './foot.js';

const FRAG = /* glsl */`
uniform sampler2D tS1, tS2, tS3, tLace; uniform vec2 uGust; uniform float uShow; uniform vec3 uJetAt; in vec4 vP; in vec3 vB; const vec2 W = vec2(${WIND[0]}, ${WIND[1]}); ${FLIGHT} ${FOOT}
#ifdef BOIL
in vec3 vUp;
#endif
void main() {
  if (uShow < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uShow) discard;
  vec2 p = vWorld.xz, j = p - uJetAt.xz - uJetFoot.xy, dx = dFdx(p), dy = dFdy(p), fp = vec2(length(dx), length(dy)); float r = length(j), t = uJetNow.x, dist = length(vWorld - uCam), off = vP.x * vP.x * 60.0, v0 = vP.y, wide = max(fp.x, fp.y * 0.35);
#ifndef BOIL
  if (r < 1.5 * uJetFoot.z && dist < 120.0) discard; // there the boil has its own mesh
#endif
  // Wind: small patches of ripples between calm lanes, quiet water under the bank. The lagoon lies deep between trees and colonnades: less of everything than on the open lakes
  vec2 q = vec2(dot(p, W), dot(p, vec2(-W.y, W.x))) - uGust; float g1 = vnoise(q * vec2(0.021, 0.047) + 5.0), g2 = vnoise(q * vec2(0.083, 0.190) + 31.0), g3 = vnoise(q * vec2(0.31, 0.72) + 77.0), gust = g1 * 0.42 + g2 * 0.36 + g3 * 0.22, lane = smoothstep(0.50, 0.66, vnoise(q * vec2(0.014, 0.085) + 13.0) * 0.70 + g2 * 0.30), lee = 0.22 + 0.78 * smoothstep(0.3, 8.0, off);
  vec3 m = vec3(0.10 + 0.5 * gust, 0.20 + 1.1 * gust * gust, 0.16 + 2.0 * gust * gust) * vec3(0.36, 0.50, 0.66) * lee * (1.0 - lane * vec3(0.3, 0.70, 0.80));
  vec4 b = texture(tS1, p / 47.0), c = texture(tS2, p / 9.7), d = texture(tS3, p / 2.3); vec2 s = b.xy * m.x + c.xy * m.y + d.xy * m.z; float v = max(b.z - dot(b.xy, b.xy), 0.0) * m.x * m.x + max(c.z - dot(c.xy, c.xy), 0.0) * m.y * m.y + max(d.z - dot(d.xy, d.xy), 0.0) * m.z * m.z, near = smoothstep(26.0, 5.0, dist);
  if (near > 0.0) { vec4 e = texture(tS3, mat2(0.809, 0.588, -0.588, 0.809) * p / 0.53 + vec2(0.0, uTime * 0.013)); s += e.xy * 0.50 * m.z * near; v += max(e.z - dot(e.xy, e.xy), 0.0) * 0.25 * m.z * m.z * near; } v += 0.00006 + 0.006 * m.z * m.z * (1.0 - 0.6 * near);
  vec4 w = rings(j, dx, dy, t); s += w.xy; v += w.z; if (r < 5.0 && dist < 30.0) { vec3 e = pits(j, dx, dy, t); s += e.xy; v += e.z; }
  // What comes back up out of the water. It is green and brown with what floats in it, clouds of it deeper down that shift as one goes by; the edge is mud; bubbles make it pale and blue round the jet
  vec3 eye = (vWorld - uCam) / dist, in_ = refract(eye, normalize(vec3(-s.x, 1.0, -s.y)), 0.75); vec2 deep1 = p + in_.xz / max(-in_.y, 0.2) * 0.22, deep2 = p + in_.xz / max(-in_.y, 0.2) * 0.60; float cloud = vnoise(p * 0.021 + 3.0) * 0.5 + vnoise(p * 0.071 + 9.0) * 0.5, murk = vnoise(deep1 * 1.9 + 7.0) * 0.5 + vnoise(deep1 * 5.3 + 20.0) * 0.3 + vnoise(deep1 * 13.0) * 0.2, weed = smoothstep(0.50, 0.78, vnoise(deep2 * 0.75 + 60.0) * 0.6 + vnoise(deep2 * 2.3 + 11.0) * 0.4);
  vec3 own = mix(vB, vec3(0.062, 0.063, 0.021), 0.8), body = own * (0.72 + 0.36 * cloud) * (0.70 + 0.60 * murk) * (1.0 - 0.32 * weed), mud = body * 0.45 + vec3(0.034, 0.030, 0.016); body = mix(body, mud, 0.85 * exp(-off * 0.75) * (0.7 + 0.6 * vnoise(p * 0.55)));
  float air = exp(-r * r / (3.4 * uJetFoot.z * uJetFoot.z)) * (0.55 + 0.9 * murk) + 0.10 * exp(-r / 6.0); body = mix(body, vec3(0.120, 0.172, 0.150), sat(air)); body *= 1.0 - jetShade(p - uJetAt.xz, uSunDir, uJetGo.x * uJetGo.x / 19.62);
  vec2 foam = r < 5.5 * uJetFoot.z ? foamOf(j, dx, dy, t, wide) : vec2(0.0);
  foam.x = 1.0 - pow(1.0 - min(foam.x, 0.995), 1.0 + 1.1 * foam.y + 0.6 * smoothstep(0.35, 0.08, abs(eye.y))); // rafts stand up: seen at a low angle they hide the water between them
  s *= min(1.0, 0.95 / max(length(s), 1e-4)); vec3 N = normalize(vec3(-s.x, 1.0, -s.y));
#ifdef BOIL
  N = normalize(vec3(vUp.xz / max(vUp.y, 0.2) + N.xz, 1.0)).xzy; float peak = vP.w; foam.x = max(foam.x, smoothstep(0.012, 0.070, peak) * (0.66 + 0.32 * foam.y)); foam.x *= 1.0 - 0.34 * smoothstep(0.070, 0.016, peak) * (1.0 - 0.5 * foam.y); // white on the lumps, water between them: in the shade nothing else would tell them apart
#endif
  if (foam.x > 0.01) { vec4 e = texture(tS3, p / 0.31 + 0.2); vec2 f = vec2(vnoise(p * 70.0), vnoise(p * 70.0 + 50.0)) - 0.5; N = normalize(N + vec3(-e.x, 0.0, -e.y) * 1.3 * foam.x + vec3(f.x, 0.0, f.y) * 0.9 * foam.y * smoothstep(0.03, 0.006, wide)); foam.x *= 0.78 + 0.22 * foam.y; }
  // Dust, pollen and crumbs of leaves that the breeze has pushed together in the calm lanes
  if (dist < 22.0 && foam.x < 0.3) { vec2 g = p / 0.045, k = floor(g); vec2 h = hash22(k), h2 = hash22(k + 91.7); float there = lane * 0.30 * vnoise(p * 1.3 + 5.0) * (0.3 + 1.4 * vnoise(p * 6.0)) + 0.012, size = 0.0012 + 0.0042 * h2.x * h2.x, l = length((g - k - 0.2 - 0.6 * h2) * 0.045); if (h.x < there && smoothstep(size + wide * 0.6, size - wide * 0.6, l) * min(1.0, size * 2.2 / wide) > ign(gl_FragCoord.xy, uFrameNo + 3.0)) { writeG(mix(vec3(0.16, 0.13, 0.07), vec3(0.30, 0.29, 0.16), h.y), vec3(0.0, 1.0, 0.0), 0.7, 0.0, ${FLAG.DEFAULT}.0, 0.0, 1.0); return; } }
  writeG(body, N, sqrt(v * 0.5) * 2.0, 1.0, ${FLAG.WATER}.0, foam.x, 1.0);
}`;
const FLAT = 'in vec3 position; in vec4 aP, aB; out vec4 vP; out vec3 vB; void main() { vP = aP; vB = aB.rgb * aB.rgb; emit(position, position, vec3(0.0, 1.0, 0.0)); gl_Position.z *= 1.0 + 0.0016 * smoothstep(500.0, 1600.0, distance(position, uCam)); }'; // as in src/world/ponds
// The boil: a round net, fine in the middle, that rises and falls
const ROUGH = /* glsl */`in vec3 position; out vec4 vP; out vec3 vB, vUp; uniform vec3 uJetAt, uJetBody; ${FLIGHT} ${'uniform sampler2D tLace;'} ${FOOT}
void main() { vec2 p = position.xz * uJetFoot.z * 1.5; float t = uJetNow.x, h = boil(p, t), e = 0.012, hx = boil(p + vec2(e, 0.0), t), hz = boil(p + vec2(0.0, e), t); vUp = normalize(vec3(h - hx, e, h - hz)); vP = vec4(0.45, 0.4, 0.0, h); vB = uJetBody; vec3 w = vec3(uJetAt.x + uJetFoot.x + p.x, uJetAt.y + h, uJetAt.z + uJetFoot.y + p.y); emit(w, w, vUp); }`;
const disc = (rows = 72, round = 180) => { const P = [0, 0, 0], I = []; for (let j = 1; j <= rows; j++) { const r = (j / rows) ** 1.15, at = P.length / 3; for (let i = 0; i < round; i++) { const a = (i + (j & 1) * 0.5) / round * 2 * Math.PI; P.push(Math.cos(a) * r, 0, Math.sin(a) * r); const b = (i + 1) % round; if (j === 1) I.push(0, at + b, at + i); else I.push(at - round + i, at - round + b, at + i, at - round + b, at + b, at + i); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setIndex(I); return g; };

export class Lagoon {
  constructor(engine, fountain) { this.e = engine; this.f = fountain; }
  // The mesh of all ponds, once it is there (it comes late, and not at all where the ponds are left out)
  ponds() { return this.e.sea && this.e.water.children.find(o => o.name === 'ponds') || null; }
  async open() {
    const { e, f } = this, sea = e.sea, mesh = this.ponds(), g = mesh.geometry, plain = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material, P = g.attributes.position, B = g.attributes.aB, I = g.index, at = f.at; let from = 1e9, to = 0;
    // Its triangles lie together in the mesh: those at the height of the lagoon within two hundred metres of the jet
    for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); if (Math.abs(P.getY(a) - at.y) < 0.02 && Math.hypot(P.getX(a) - at.x, P.getZ(a) - at.z) < 220) { from = Math.min(from, i); to = Math.max(to, i + 3); } } if (to <= from) throw new Error('no lagoon among the ponds');
    const a = I.getX(from), body = new THREE.Vector3(B.getX(a) ** 2, B.getY(a) ** 2, B.getZ(a) ** 2), { tS1, tS2, tS3, tLace, uGust } = sea.u, u = this.u = { tNoise, tS1, tS2, tS3, tLace, uGust, uShow: plain.uniforms.uShow, uJetBody: { value: body } }; for (const k of ['uJetNow', 'uJetGo', 'uJetAir', 'uJetGust', 'uJetAt', 'uJetFoot']) u[k] = f.u[k];
    const flat = gMaterial({ name: 'lagoon', uniforms: u, vert: FLAT, frag: FRAG, defines: { NOISE: 1 } }).main, rough = gMaterial({ name: 'lagoon-boil', uniforms: u, vert: ROUGH, frag: FRAG, defines: { NOISE: 1, BOIL: 1 }, side: THREE.DoubleSide }).main; await compiled(e.r, flat, rough);
    g.clearGroups(); if (from) g.addGroup(0, from, 0); g.addGroup(from, to - from, 1); if (to < I.count) g.addGroup(to, I.count - to, 0); mesh.material = [plain, flat];
    const o = this.boil = new THREE.Mesh(disc(), rough); o.name = 'lagoon-boil'; o.frustumCulled = false; o.matrixAutoUpdate = false; o.visible = false; e.water.add(o); f.parts.push(o); this.on = true;
  }
}
