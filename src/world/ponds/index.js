// The city's lakes, ponds, reservoirs and pools on the page: one level mesh between their shores (mesh.js, built by a helper) with the ripples of the bay (water.js), quieter in the lee of banks and trees.
// Each water has the colour it shows from the air. Near natural shores the mud shines through, some ponds carry leaves of water plants.
import * as THREE from 'three';
import { gMaterial, FLAG } from '../../engine/materials.js';
import { compiled } from '../../engine/common.js';
import { TURN } from '../../engine/batch.js';
import { WIND } from '../water.js';
import { load } from '../load.js';
import { POND, Waters, laid, ponds } from './list.js';
import { Reeds } from './reeds.js';

const FRAG = /* glsl */`
uniform sampler2D tS1, tS2, tS3; uniform vec2 uGust; uniform float uShow; in vec4 vP; in vec3 vB; const vec2 W = vec2(${WIND[0]}, ${WIND[1]});
float ridge(vec2 p) { return 1.0 - abs(vnoise(p) * 2.0 - 1.0); }
// Round leaves on the water, one to a cell of the grid, some cells empty. x: is there one, y: its shade, z: how far from its middle.
vec3 leafAt(vec2 p, float full) { vec2 c = floor(p), f = p - c; vec3 o = vec3(0.0); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { vec2 g = vec2(i, j), h = hash22(c + g), d = g + 0.5 + (h - 0.5) * 0.7 - f; float r = 0.40 + 0.26 * h.y, l = length(d); if (h.x * 0.92 + 0.04 > full || l > r) continue; float a = atan(d.y, d.x) - h.x * 39.0; a = abs(mod(a + PI, 2.0 * PI) - PI); if (a < 0.16 && l > 0.08) continue; o = vec3(1.0, h.y, l / r); } return o; }
void main() {
  if (uShow < 1.0 && ign(gl_FragCoord.xy, uFrameNo) > uShow) discard;
  vec2 p = vWorld.xz, fp = vec2(length(dFdx(p)), length(dFdy(p))); float dist = length(vWorld - uCam), off = vP.x * vP.x * 60.0, v0 = vP.y, kind = floor(vP.w * 255.0 + 0.5), wide = max(fp.x, fp.y * 0.35); bool wild = kind < 1.5, tiled = kind > 4.5 && kind < 5.5;
  // Wind: patches of ripples run over the lake, calm streaks between them, quiet water under the bank.
  vec2 q = vec2(dot(p, W), dot(p, vec2(-W.y, W.x))) - uGust; float g1 = vnoise(q * vec2(0.013, 0.031) + 5.0), g2 = vnoise(q * vec2(0.047, 0.120) + 31.0), g3 = vnoise(q * vec2(0.19, 0.44) + 77.0), gust = g1 * 0.45 + g2 * 0.35 + g3 * 0.20, lane = smoothstep(0.52, 0.70, vnoise(q * vec2(0.008, 0.052) + 13.0) * 0.72 + g2 * 0.28), lee = (wild ? 0.25 + 0.75 * smoothstep(0.3, 7.0, off) : 0.7);
  vec3 m = vec3(smoothstep(0.34, 0.78, v0), 0.05 + 0.95 * smoothstep(0.14, 0.62, v0), 0.16 + 0.84 * smoothstep(0.08, 0.56, v0)) * vec3(0.30 + 1.1 * gust, 0.20 + 1.5 * gust * gust * 1.6, 0.25 + 1.5 * gust * gust * 1.6) * lee * (1.0 - lane * vec3(0.4, 0.72, 0.74)); if (tiled) m = vec3(0.0, 0.10, 0.34);
  vec4 b = texture(tS1, p / 47.0), c = texture(tS2, p / 9.7), d = texture(tS3, p / 2.3); vec2 s = b.xy * m.x + c.xy * m.y + d.xy * m.z; float v = max(b.z - dot(b.xy, b.xy), 0.0) * m.x * m.x + max(c.z - dot(c.xy, c.xy), 0.0) * m.y * m.y + max(d.z - dot(d.xy, d.xy), 0.0) * m.z * m.z, near = smoothstep(26.0, 5.0, dist);
  if (near > 0.0) s += texture(tS3, mat2(0.809, 0.588, -0.588, 0.809) * p / 0.53).xy * 0.55 * m.z * near; v += 0.00008 + 0.009 * m.z * m.z * (1.0 - 0.5 * near);
  // What comes back up out of the water: green where algae drift, brown over the shallow edge; in a pool the floor under a net of light.
  float cloud = vnoise(p * 0.021 + 3.0) * 0.6 + vnoise(p * 0.071 + 9.0) * 0.4; vec3 body = vB * (0.80 + 0.40 * cloud), mud = body * 0.45 + vec3(0.034, 0.030, 0.016), wall = body * 0.6 + vec3(0.030, 0.034, 0.025);
  if (wild) body = mix(body, mud, 0.85 * exp(-off * 0.75) * (0.7 + 0.6 * vnoise(p * 0.55))); else if (!tiled) body = mix(body, wall, 0.6 * exp(-off * 1.6));
  if (tiled) { vec2 r = p + s * 0.35; float t = uTime * 0.23, n = ridge(r * 1.15 + vec2(t, -t * 0.7)) * ridge(r * 1.9 + vec2(-t * 0.8, t) + 17.0); body *= mix(0.72 + 1.9 * n * n * n, 0.97, smoothstep(0.05, 0.5, wide)) * (1.0 - 0.45 * smoothstep(0.24, 0.10, off)); }
  // Leaves of water plants, thickest at the edge.
  float full = 0.0; if (vP.z > 0.004) { float k = sat(vP.z * mix(1.7, 0.65, smoothstep(0.5, 11.0, off))), n = vnoise(p * 0.085 + 40.0) * 0.52 + vnoise(p * 0.29 + 11.0) * 0.32 + vnoise(p * 1.05) * 0.16, e = 0.03 + wide * 0.10; full = smoothstep(-e, e, k * 0.62 + 0.19 - n); }
  float leaf = full * 0.86, tone = 0.5, rim = 0.4; if (full > 0.01) { float far = smoothstep(0.05, 0.16, wide); if (far < 1.0) { vec3 l = leafAt(p * 3.4, full * 1.05); leaf = mix(l.x, leaf, far); tone = mix(l.y, tone, far); rim = mix(l.z, rim, far); } } bool on = leaf > ign(gl_FragCoord.xy, uFrameNo + 3.0) * 0.98 + 0.01;
  vec3 green = mix(vec3(0.050, 0.098, 0.022), vec3(0.115, 0.150, 0.038), tone * tone) * (0.86 + 0.2 * rim) * (0.8 + 0.4 * vnoise(p * 0.4 + 60.0)); s *= min(1.0, 0.95 / max(length(s), 1e-4)); vec2 h = on ? s * 0.25 : s;
  writeG(on ? green : body, normalize(vec3(-h.x, 1.0, -h.y)), on ? 0.42 : sqrt(v * 0.5) * 2.0, on ? 0.0 : 1.0, on ? ${FLAG.DEFAULT}.0 : ${FLAG.WATER}.0, 0.0, 1.0);
}`;

export class Ponds {
  // items: ponds.bin unpacked. sea: the bay, whose ripples are used here too.
  constructor(engine, sea, items) {
    this.engine = engine; this.list = ponds(items); this.waters = new Waters(this.list); this.laid = laid(this.list); this.show = { value: 0 }; this.reeds = new Reeds(engine); const { tS1, tS2, tS3, uGust } = sea.u;
    this.mat = gMaterial({ name: 'pond', uniforms: { tS1, tS2, tS3, uGust, uShow: this.show }, vert: /* glsl */`
      in vec3 position; in vec4 aP, aB; out vec4 vP; out vec3 vB;
      // From far away the plain ground around it is coarse: the surface comes a little nearer to the eye, so that no corner of that ground stands in the lake.
      void main() { vP = aP; vB = aB.rgb * aB.rgb; emit(position, position, vec3(0.0, 1.0, 0.0)); gl_Position.z *= 1.0 + 0.0016 * smoothstep(500.0, 1600.0, distance(position, uCam)); }`, frag: FRAG });
  }
  // The surface is built and its shader ready: from here on it dissolves into view.
  open() { return this.ready ??= Promise.all([load('ponds.bin', 'ponds'), compiled(this.engine.r, this.mat.main), this.reeds.open()]).then(([s]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(s.position, 3)); g.setAttribute('aP', new THREE.BufferAttribute(s.aP, 4, true)); g.setAttribute('aB', new THREE.BufferAttribute(s.aB, 4, true)); g.setIndex(new THREE.BufferAttribute(s.index, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(-2000, 60, 4000), 14000); this.mesh = new THREE.Mesh(g, this.mat.main); this.mesh.name = 'ponds'; this.mesh.matrixAutoUpdate = false; this.engine.water.add(this.mesh); (this.engine.sets ??= []).push(this); }); }
  main() { if (this.show.value < 1) this.show.value = Math.min(1, this.show.value + (this.engine.dt || 0.017) / TURN); }
  shadow() {}
  // What a click on the water finds.
  find = p => { const o = this.waters.at(p.x, p.z); if (!o || Math.abs(p.y - o.level) > 0.9 + Math.hypot(p.x - this.engine.camera.position.x, p.z - this.engine.camera.position.z) * 0.004) return null; const r = o.rings[0], step = Math.max(1, Math.ceil(r.length / 240)), ring = r.filter((_, i) => i % step === 0); let x = 0, z = 0; for (const q of ring) { x += q[0]; z += q[1]; } x /= ring.length; z /= ring.length; const acres = o.area / 4046.86, feet = Math.round(o.area * 10.7639 / 50) * 50;
    return { title: o.name || (o.kind === POND.RESERVOIR ? 'Reservoir' : 'Pond'), text: acres > 0.5 ? `${acres < 10 ? acres.toFixed(1) : Math.round(acres)} acres of water\n${Math.round(o.level * 3.2808)} ft above the sea` : `${feet.toLocaleString('en-US')} square feet of water`, top: this.waters.at(x, z) === o ? [x, o.level + 2, z] : [p.x, o.level + 2, p.z], y0: o.level - 0.7, y1: o.level + 0.35, near: 0.95, ring: { p: ring, grow: Array(ring.length).fill(0) } }; };
}
