// Where every spot of the washing is, now and one picture ago: adds up the shapes the bake has kept (bake.mjs) on the graphics card, once a picture, for all pieces that hang near the camera. The surfaces are drawn from that (draw.js).
// Nothing is carried over from the picture before: a second of the clock always gives the same cloth.
import * as THREE from 'three';
import { COMMON, Pass, compiled, rt } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { unpack } from '../../pack.js';
import { RATE, VERSION, mixAt } from './play.js';

const WIDE = 2048; export const MOST = 128; // texels in a row of the shapes; most shapes of one piece, with the mean
export const ACROSS = 256, ROWS = 1536; // spots in a row of the finished table; now on the left, before on the right
const VERT = /* glsl */`precision highp float; precision highp int; in vec2 position; in vec4 aFrom, aTo; flat out ivec4 vFrom; flat out ivec4 vTo; flat out float vStep;
void main() { vFrom = ivec4(aFrom); vTo = ivec4(aTo.xyz, 0); vStep = aTo.w; float rows = ceil(aFrom.y / ${ACROSS}.0); vec2 p = (aTo.xy + position * vec2(${ACROSS}.0, rows)) / vec2(${ACROSS * 2}.0, ${ROWS}.0) * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = /* glsl */`precision highp isampler2D; flat in ivec4 vFrom; flat in ivec4 vTo; flat in float vStep; uniform isampler2D tShape; uniform sampler2D tMuch; out vec4 o;
void main() { ivec2 q = ivec2(gl_FragCoord.xy) - vTo.xy; int n = q.y * ${ACROSS} + q.x; o = vec4(0.0); if (n >= vFrom.y) return; vec3 s = vec3(0.0); for (int k = 0; k < vFrom.z; k++) { int a = vFrom.x + k * vFrom.y + n; s += vec3(texelFetch(tShape, ivec2(a & ${WIDE - 1}, a >> 11), 0).xyz) * texelFetch(tMuch, ivec2(k, vTo.z), 0).r; } o = vec4(s * vStep, 1.0); }`;

export class Pose {
  constructor(engine) { this.e = engine; this.items = new Map(); this.slots = []; this.free = []; this.top = 0; this.on = false; }
  // file: the bytes of yards.bin. False when it was made for another version of the page
  async open(url = '/world/yards.bin') {
    const r = await fetch(url).catch(() => null); if (!r?.ok || /html/.test(r.headers.get('content-type') || '')) return false; const [head, ...list] = await unpack(await r.arrayBuffer()); if (head.version !== VERSION || head.rate !== RATE) return false; this.places = head.places;
    let size = 0; for (const it of list) { it.at = size; size += it.n * (it.shapes + 1); } const high = Math.ceil(size / WIDE), all = new Int16Array(WIDE * high * 4);
    for (const it of list) {
      // back from the order of the file (by width of the nets) to the order of the spots
      let o = 0; const from = it.nets.map(([u, v]) => { const k = o; o += u * v; return k; }), wide = new Map(); it.nets.forEach(([u], g) => wide.set(u, [...(wide.get(u) ?? []), g]));
      for (const [w, nets] of wide) { const a = it.data['g' + w].array; let p = 0; for (let k = 0; k <= it.shapes; k++) for (const g of nets) { const n = it.nets[g][0] * it.nets[g][1]; let q = (it.at + k * it.n + from[g]) * 4; for (let i = 0; i < n; i++, q += 4) { all[q] = a[p++]; all[q + 1] = a[p++]; all[q + 2] = a[p++]; } } }
      it.much = it.data['w' + it.shapes].array; it.pictures = it.much.length / it.shapes; it.from = from;
      // tail[k]: how far off a spot is, at worst, without shape k and all that come after it
      { const t = it.tail = new Float32Array(it.shapes + 1), T = it.pictures; for (let k = it.shapes; k > 0; k--) { let e = 0, w = 0; for (let i = (it.at + k * it.n) * 4, z = i + it.n * 4; i < z; i++) e += all[i] * all[i]; for (let j = 0; j < T; j++) w += it.much[j * it.shapes + k - 1] ** 2; t[k - 1] = Math.sqrt((t[k] / 4) ** 2 + e / it.n * it.step ** 2 * w / T) * 4; } } delete it.data; this.items.set(it.name, it);
    }
    const t = new THREE.DataTexture(all, WIDE, high, THREE.RGBAIntegerFormat, THREE.ShortType); t.internalFormat = 'RGBA16I'; t.needsUpdate = true; this.shape = t;
    this.much = new THREE.DataTexture(new Float32Array(MOST * 64), MOST, 64, THREE.RedFormat, THREE.FloatType); this.much.needsUpdate = true;
    this.to = rt(ACROSS * 2, ROWS, { type: THREE.FloatType, filter: THREE.NearestFilter }); this.texture = this.to.texture;
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2)); for (const k of ['aFrom', 'aTo']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(1024 * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
    const m = this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: COMMON + FRAG, uniforms: { tShape: { value: t }, tMuch: { value: this.much } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); m.name = 'washing-pose'; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; this.scene.add(o);
    await compiled(this.e.r, m); this.on = true; return true;
  }
  // A place in the table for one piece. start: its second of the loop at clock 0, gain: how far it swings (1: as baked). -> { row, … } or null when all are taken
  take(name, start, gain = 1) { const it = this.items.get(name), rows = Math.ceil(it.n / ACROSS), i = this.free.findIndex(f => f.rows >= rows); let row; if (i >= 0) { row = this.free[i].row; const left = this.free[i].rows - rows; if (left) this.free[i] = { row: row + rows, rows: left }; else this.free.splice(i, 1); } else { if (this.top + rows > ROWS || this.slots.length >= 512) return null; row = this.top; this.top += rows; } const s = { it, row, rows, start, gain, seen: true, use: it.shapes, gust: [1, 1] }; this.slots.push(s); return s; }
  give(s) { this.slots.splice(this.slots.indexOf(s), 1); this.free.push({ row: s.row, rows: s.rows }); }
  // How much of each shape there is at a second; before: 0 now, 1 one picture ago
  much1(s, time, out, o, before = 0) { const g = s.gain * s.gust[before]; out[o] = 1; mixAt(s.it.much, s.it.shapes, s.it.pictures, s.it.top, (time + s.start) * RATE, out, o + 1); for (let k = 1; k <= s.it.shapes; k++) out[o + k] *= g; }
  // So many shapes are enough when nothing smaller than `fine` metres can be seen. The first ones hold most of the movement
  enough(it, fine) { const t = it.tail; let k = it.shapes; while (k > 2 && t[k - 1] < fine) k--; return k; }
  // Which way the middle of a piece leans at a time: metres towards the wind's side for every metre of depth
  lean(s, time, before = 0) { const w = this.tmp ??= new Float32Array(MOST); this.much1(s, time, w, 0, before); let y = 0, z = 0; const p = s.it.pull; for (let k = 0; k <= s.it.shapes; k++) { y += w[k] * p[k][0]; z += w[k] * p[k][1]; } return z / Math.max(0.05, -y); }
  flush() {
    if (!this.on || !this.slots.length) return; const now = frame.uTime.value, was = frame.uPrevTime.value, need = this.slots.reduce((n, s) => n + (s.seen ? 2 : 0), 0); if (!need) return; if (need > this.much.image.height) { const t = new THREE.DataTexture(new Float32Array(MOST * 2 ** Math.ceil(Math.log2(need))), MOST, 2 ** Math.ceil(Math.log2(need)), THREE.RedFormat, THREE.FloatType); this.much.dispose(); this.much = this.mat.uniforms.tMuch.value = t; }
    const d = this.much.image.data, a = this.geo.attributes.aFrom, b = this.geo.attributes.aTo; let n = 0;
    for (const s of this.slots) if (s.seen) for (const before of [0, 1]) { this.much1(s, before ? was : now, d, n * MOST, before); a.array.set([s.it.at, s.it.n, s.use + 1, 0], n * 4); b.array.set([before * ACROSS, s.row, n, s.it.step], n * 4); n++; }
    this.much.needsUpdate = true; a.needsUpdate = b.needsUpdate = true; this.geo.instanceCount = n; const r = this.e.r, old = r.getRenderTarget(); r.setRenderTarget(this.to); r.render(this.scene, Pass.camera); r.setRenderTarget(old);
  }
}
