// The lamps at doors and garages as things and not only as light: an opal globe under a cap of metal, on an arm at the wall, or under a round base at the ceiling of a porch. Only around the camera and only after dark; from farther off a point of light says the same (engine/lamps.small.js).
import * as THREE from 'three';
import { compiled } from '../../../engine/common.js';
import { SOURCE } from '../../../engine/lamps.small.js';
import { UP, SPAN, WALL } from '../../../engine/lamps.small.table.js';
import { GRID } from '../../../engine/lamps.table.js';
import { gMaterial } from '../../../engine/materials.js';

const MOST = 128, FAR = 30, NEAR = 26, R = 0.098, GLASS = 0, ARM = 1, BASE = 2; // so many of them at once, as far as they are drawn, from where on the point of light takes over, the globe

// One model for both: the globe, the metal of a lamp at a wall, the metal of one under a ceiling. x along the wall, y up, z away from the wall; the middle of the globe is 12 cm before the wall or 10 cm below the ceiling.
export function model() {
  const P = [], N = [], part = [], I = [], put = (p, n, k) => (P.push(...p), N.push(...n), part.push(k), part.length - 1);
  // A turned shape. line: radius and height from the middle of its underside outwards, up and back to the middle. round: a ball, smooth all over.
  const turned = (line, k, n, round = false) => { for (let i = 1; i < line.length; i++) { const [r0, y0] = line[i - 1], [r1, y1] = line[i], l = Math.hypot(r1 - r0, y1 - y0), nr = (y1 - y0) / l, ny = (r0 - r1) / l; let last = null; for (let j = 0; j <= n; j++) { const a = j / n * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), at = (r, y) => put([r * c, y, r * s], round ? [r * c / R, y / R, r * s / R] : [nr * c, ny, nr * s], k), now = [at(r0, y0), at(r1, y1)]; if (last) I.push(last[0], last[1], now[1], last[0], now[1], now[0]); last = now; } } };
  const box = (lo, hi, k) => { for (let a = 0; a < 3; a++) for (const s of [0, 1]) { const b = (a + 1) % 3, c = (a + 2) % 3, n = [0, 0, 0], Q = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => { const p = []; p[a] = s ? hi[a] : lo[a]; p[b] = u ? hi[b] : lo[b]; p[c] = v ? hi[c] : lo[c]; return p; }); n[a] = s ? 1 : -1; const q = Q.map(p => put(p, n, k)); I.push(...(s ? [q[0], q[1], q[2], q[0], q[2], q[3]] : [q[0], q[2], q[1], q[0], q[3], q[2]])); } };
  turned(Array.from({ length: 11 }, (_, i) => { const a = (i / 10 - 0.5) * Math.PI; return [R * Math.cos(a), R * Math.sin(a)]; }), GLASS, 20, true);
  turned([[0, 0.045], [0.118, 0.045], [0.118, 0.056], [0.075, 0.108], [0.028, 0.128], [0.02, 0.15], [0, 0.15]], ARM, 20); turned([[0, -0.114], [0.013, -0.114], [0.016, -0.094], [0, -0.094]], ARM, 8);
  box([-0.011, 0.137, -0.10], [0.011, 0.157, 0.01], ARM); box([-0.055, 0.005, -0.145], [0.055, 0.185, -0.097], ARM);
  turned([[0, 0.05], [0.11, 0.05], [0.126, 0.063], [0.126, 0.112], [0, 0.112]], BASE, 20);
  return { P: new Float32Array(P), N: new Float32Array(N), part: new Float32Array(part), I: new Uint16Array(I) };
}

const VERT = /* glsl */`${SOURCE} uniform float uFix; in vec3 position, normal; in float aPart, iId; flat out vec4 vGlow; flat out float vPart;
void main() { // everything about the lamp stands in the table of the small lights; aPart: glass, metal of a lamp at a wall, metal of one at a ceiling
  uvec4 K = sourceOf(int(iId)); vPart = aPart; vGlow = vec4(0.0); if (aPart > 0.5 && (aPart < 1.5) != (int(K.z >> 29) == ${WALL})) { gl_Position = vec4(2, 2, 2, 1); return; }
  vec3 at = placeOf(K); vec2 f = facing(K); vec3 t = vec3(f.y, 0.0, -f.x), z = vec3(f.x, 0.0, f.y), p = at + t * position.x + z * position.z; p.y += position.y;
  vGlow = vec4(candelas(K) * (burns(K.w) * 0.9 / ${(Math.PI * R * R).toFixed(6)}) * (1.0 - smoothstep(uFix - 5.0, uFix, distance(at, uCam))), float((K.w >> 7) & 255u)); emit(p, p, vec3(t * normal.x + z * normal.z + vec3(0.0, normal.y, 0.0)));
}`;
const FRAG = /* glsl */`flat in vec4 vGlow; flat in float vPart;
void main() { vec3 N = normalize(vN);
  if (vPart < 0.5) { float m = max(vGlow.r, max(vGlow.g, vGlow.b)), k = dot(N, normalize(uCam - vWorld)); writeG(m > 1e-5 ? vGlow.rgb / m * 0.8 : vec3(0.76, 0.75, 0.71), N, 0.16, 0.0, 0.0, m / 0.8 * (0.70 + 0.5 * k * k), 1.0); return; } // opal glass: a little brighter in the middle
  int k = int(vGlow.a) % 5; vec3 c = k < 2 ? vec3(0.016) : k == 2 ? vec3(0.055, 0.037, 0.024) : k == 3 ? vec3(0.60, 0.59, 0.56) : vec3(0.56, 0.39, 0.17); writeG(c, N, k == 4 ? 0.34 : 0.5, k == 4 ? 1.0 : 0.0, 0.0, 0.0, 1.0); // black iron, bronze, white enamel, brass
}`;

export class Fixtures {
  // small: the small lights (engine/lamps.small.js), of which the first ones are bare lamps
  constructor(engine, small) {
    const M = model(), g = new THREE.InstancedBufferGeometry(), ids = this.ids = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1); ids.setUsage(THREE.DynamicDrawUsage); g.setIndex(new THREE.BufferAttribute(M.I, 1)); g.setAttribute('position', new THREE.BufferAttribute(M.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(M.N, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(M.part, 1)); g.setAttribute('iId', ids); g.instanceCount = 0; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
    Object.assign(this, { engine, small, n: 0, at: new THREE.Vector3(1e9, 0, 0), material: gMaterial({ name: 'door-lamps', vert: VERT, frag: FRAG, uniforms: small.u }).main }); const o = this.mesh = new THREE.Mesh(g, this.material); Object.assign(o, { name: 'door lamps', frustumCulled: false, matrixAutoUpdate: false, visible: false }); engine.opaque.add(o);
  }
  async build() { await compiled(this.engine.r, this.material); this.ready = true; return this; }
  // The numbers of the bare lamps around a place, nearest first.
  around({ x, y, z }) {
    const { spot: S, cell, list, bulbs } = this.small, k = SPAN / 2 ** 20, G = GRID, q = v => Math.max(0, Math.min(G.n - 1, v)), a0 = q(Math.floor((x - FAR - G.x0) / G.cell)), a1 = q(Math.floor((x + FAR - G.x0) / G.cell)), b0 = q(Math.floor((z - FAR - G.z0) / G.cell)), b1 = q(Math.floor((z + FAR - G.z0) / G.cell)), got = new Map();
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) { const e = cell[b * G.n + a], n = e & 127, first = e >>> 7; for (let j = 0; j < n; j++) { const i = list[first + j] & 262143; if (i >= bulbs || got.has(i)) continue; const A = S[i * 4], B = S[i * 4 + 1]; if (!(S[i * 4 + 3] >>> 18 & 15)) continue; /* the small bulbs on roofs */ const dx = (A >>> 12) * k + G.x0 - x, dz = ((A & 4095) << 8 | B >>> 24) * k + G.z0 - z, dy = (B >>> 8 & 65535) / 100 + UP - y, d = dx * dx + dy * dy + dz * dz; if (d < FAR * FAR) got.set(i, d); } }
    return [...got].sort((p, q) => p[1] - q[1] || p[0] - q[0]);
  }
  // Before the picture is drawn: they are chosen again as soon as the camera has moved by a step.
  prepare() {
    const eye = this.engine.camera.position, on = this.ready && this.small.on; if (on && this.at.distanceToSquared(eye) > 1.5) { this.at.copy(eye); const L = this.around(eye), n = this.n = Math.min(MOST, L.length); for (let i = 0; i < n; i++) this.ids.array[i] = L[i][0]; this.ids.needsUpdate = true; this.mesh.geometry.instanceCount = n; this.fix = L.length > MOST ? Math.min(NEAR, Math.sqrt(L[MOST][1])) : NEAR; }
    this.mesh.visible = on && this.n > 0; this.small.u.uFix.value = this.mesh.visible ? this.fix : 0;
  }
}
