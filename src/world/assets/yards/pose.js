// Where every spot of the washing is, now and one picture ago: adds up the shapes the bake has kept (bake.mjs) on the graphics card, once a picture, for all pieces that hang near the camera. The surfaces are drawn from that (draw.js).
// A second of the clock always gives the same cloth. The table has two halves; what this picture asks for as "now" is what the next one asks for as "before", so the halves change places (half) and only one of them is worked out anew.
import * as THREE from 'three';
import { COMMON, Pass, compiled, rt } from '../../../engine/common.js';
import { frame } from '../../../engine/materials.js';
import { trickle } from '../../../engine/trickle.js';
import { load } from '../../load.js';
import { unpack } from '../../pack.js';
import { RATE, VERSION, foldedAt, mixAt, tails } from './play.js';
import { Rows } from './rows.js';

const WIDE = 2048; export const MOST = 128; // texels in a row of the shapes; most shapes of one piece, with the mean
export const ACROSS = 256, ROWS = 1536; // spots in a row of the finished table
const FOUR = Math.ceil(MOST / 4), LEAVE = 2; // four shares to a texel. LEAVE: so many of the smallest shapes more or less are not worth doing a piece again
const VERT = /* glsl */`precision highp float; precision highp int; in vec2 position; in vec4 aFrom, aTo; flat out ivec4 vFrom; flat out ivec4 vTo; flat out float vStep;
void main() { vFrom = ivec4(aFrom); vTo = ivec4(aTo.xyz, 0); vStep = aTo.w; float rows = ceil(aFrom.y / ${ACROSS}.0); vec2 p = (aTo.xy + position * vec2(${ACROSS}.0, rows)) / vec2(${ACROSS * 2}.0, ${ROWS}.0) * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }`;
const FRAG = /* glsl */`precision highp isampler2D; flat in ivec4 vFrom; flat in ivec4 vTo; flat in float vStep; uniform isampler2D tShape; uniform sampler2D tMuch; out vec4 o;
void main() { ivec2 q = ivec2(gl_FragCoord.xy) - vTo.xy; int n = q.y * ${ACROSS} + q.x; o = vec4(0.0); if (n >= vFrom.y) return; vec3 s = vec3(0.0); int a = vFrom.x + n; for (int k = 0; k < vFrom.z; k++) { vec4 w = texelFetch(tMuch, ivec2(k, vTo.z), 0); for (int j = 0; j < 4; j++, a += vFrom.y) s += vec3(texelFetch(tShape, ivec2(a & ${WIDE - 1}, a >> 11), 0).xyz) * w[j]; } o = vec4(s * vStep, 1.0); }`;

export class Pose {
  constructor(engine) { this.e = engine; this.items = new Map(); this.clear(); this.packs = 0; this.on = false; this.half = { value: 0 }; this.did = 0; }
  // Nothing hangs any more
  clear() { this.slots = []; this.rows = new Rows(ROWS); }
  // False when there is no file or it was made for another version of the page (why says which). soft: somebody is looking around already, so it is done in small steps, and the shapes go to the graphics card a little with every picture; without it all at once. url: another file than the city's
  async open(url, soft = false) {
    const rest = () => soft && new Promise(ok => setTimeout(ok)), items = await (url ? fetch(url).then(async r => unpack(await r.arrayBuffer())) : load('yards.bin')).catch(err => { this.why = `cannot be read (${err.message})`; return null; }); if (!items) { this.why ??= 'is not there'; return false; } const [head, ...list] = items; if (head.version !== VERSION || head.rate !== RATE) { this.why = `is of version ${head.version} with ${head.rate} pictures a second, this page wants ${VERSION} and ${RATE}`; return false; } this.places = head.places; this.steam = head.steam; this.stuff = head.stuff;
    let size = 0; for (const it of list) { it.at = size; size += it.n * (it.shapes + 1); } const high = Math.ceil(size / WIDE), all = new Int16Array(WIDE * high * 4);
    for (const it of list) {
      // back from the order of the file (by width of the nets) to the order of the spots
      let o = 0; const from = it.nets.map(([u, v]) => { const k = o; o += u * v; return k; }), wide = new Map(); it.nets.forEach(([u], g) => wide.set(u, [...(wide.get(u) ?? []), g]));
      for (const [w, nets] of wide) { const a = it.data['g' + w].array; let p = 0; for (let k = 0; k <= it.shapes; k++) for (const g of nets) { const n = it.nets[g][0] * it.nets[g][1]; let q = (it.at + k * it.n + from[g]) * 4; for (let i = 0; i < n; i++, q += 4) { all[q] = a[p++]; all[q + 1] = a[p++]; all[q + 2] = a[p++]; } } }
      await rest(); it.much = it.data['w' + it.shapes].array; it.pictures = it.much.length / it.shapes; it.from = from;
      it.tail = tails(it, all, it.at); delete it.data; this.items.set(it.name, it); await rest();
    }
    const t = new THREE.DataTexture(all, WIDE, high, THREE.RGBAIntegerFormat, THREE.ShortType); t.internalFormat = 'RGBA16I'; this.shape = t; if (soft) await trickle(this.e).texture(t); else t.needsUpdate = true;
    this.much = new THREE.DataTexture(new Float32Array(FOUR * 4 * 128), FOUR, 128, THREE.RGBAFormat, THREE.FloatType); this.much.needsUpdate = true;
    this.to = rt(ACROSS * 2, ROWS, { type: THREE.FloatType, filter: THREE.NearestFilter }); this.texture = this.to.texture;
    const g = this.geo = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1]), 2)); for (const k of ['aFrom', 'aTo']) { const a = new THREE.InstancedBufferAttribute(new Float32Array(1024 * 4), 4); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); } g.instanceCount = 0;
    const m = this.mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: COMMON + FRAG, uniforms: { tShape: { value: t }, tMuch: { value: this.much } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending }); m.name = 'washing-pose'; this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.matrixAutoUpdate = false; this.scene.add(o);
    await compiled(this.e.r, m); this.on = true; return true;
  }
  // A place in the table for one piece. start: its second of the loop at clock 0, gain: how far it swings (1: as baked). -> { row, … }, or null when there is not so much room left in all. Everybody may move to make room: then packs has grown, and whoever keeps the numbers of rows has to read them again
  take(name, start, gain = 1) { const it = this.items.get(name), rows = this.rowsOf(name); if (!rows || this.slots.length >= 512) return null; let row = this.rows.take(rows); if (row < 0 && this.rows.left >= rows) { this.pack(); row = this.rows.take(rows); } if (row < 0) return null; const s = { it, row, rows, start, gain, seen: true, use: it.shapes, gust: [1, 1], t: [NaN, NaN], k: [0, 0], w: [0, 1].map(() => new Float32Array(FOUR * 4)), wt: [NaN, NaN], lean: [0, 0] }; this.slots.push(s); return s; }
  give(s) { const i = this.slots.indexOf(s); if (i < 0) return; this.slots.splice(i, 1); this.rows.give(s.row, s.rows); }
  rowsOf(name) { const it = this.items.get(name); return it ? Math.ceil(it.n / ACROSS) : 0; }
  // All pieces move to the top of the table, so that what is free lies in one stretch. Who has moved is worked out anew
  pack() { this.packs++; this.rows = new Rows(ROWS); for (const s of [...this.slots].sort((a, b) => a.row - b.row)) { const row = this.rows.take(s.rows); if (row !== s.row) { s.row = row; s.t = [NaN, NaN]; } } }
  // So many shapes are enough when nothing smaller than `fine` metres can be seen. The first ones hold most of the movement
  enough(it, fine) { const t = it.tail; let k = it.shapes; while (k > 2 && t[k - 1] < fine) k--; return k; }
  // Before the pieces of a picture are asked for: which half holds which second
  turn(now, was) { if (was === this.now && (now !== this.now || was !== this.was)) this.half.value ^= 1; this.now = now; this.was = was; }
  // How much of each shape there is at a second, and how far the middle of the piece leans then: metres towards the wind's side for every metre of depth. late: 0 now, 1 one picture ago; gust: strength of the wind there
  share(s, late, time, gust) {
    const h = late ^ this.half.value; if (s.wt[h] === time) return s.lean[h]; s.wt[h] = time; const it = s.it, w = s.w[h], u = (time + s.start) * RATE; let g = s.gain * gust; g += (1 - g) * foldedAt(it.folds, it.pictures, u); w[0] = 1; mixAt(it.much, it.shapes, it.pictures, it.top, u, w, 1); const p = it.pull; let y = p[0][0], z = p[0][1]; for (let k = 1; k <= it.shapes; k++) { const v = w[k] *= g; y += v * p[k][0]; z += v * p[k][1]; } return s.lean[h] = z / Math.max(0.05, -y);
  }
  // Works out every piece that is seen (after share() for both seconds), as far as the table does not hold it yet
  flush() {
    this.did = 0; if (!this.on) return; const todo = this.todo ??= []; todo.length = 0; for (const s of this.slots) if (s.seen) for (const late of [0, 1]) { const h = late ^ this.half.value, t = s.wt[h]; if (s.t[h] === t && s.k[h] >= s.use - LEAVE) continue; s.t[h] = t; s.k[h] = s.use; todo.push(s, h); } const need = todo.length / 2; if (!need) return;
    if (need > this.much.image.height) { const n = 2 ** Math.ceil(Math.log2(need)), t = new THREE.DataTexture(new Float32Array(FOUR * 4 * n), FOUR, n, THREE.RGBAFormat, THREE.FloatType); this.much.dispose(); this.much = this.mat.uniforms.tMuch.value = t; } const d = this.much.image.data, a = this.geo.attributes.aFrom, b = this.geo.attributes.aTo, A = a.array, B = b.array;
    for (let n = 0; n < need; n++) { const s = todo[n * 2], h = todo[n * 2 + 1], o = n * FOUR * 4, q = n * 4, fours = Math.ceil((s.use + 1) / 4); d.set(s.w[h], o); d.fill(0, o + s.use + 1, o + fours * 4); A[q] = s.it.at; A[q + 1] = s.it.n; A[q + 2] = fours; A[q + 3] = 0; B[q] = h * ACROSS; B[q + 1] = s.row; B[q + 2] = n; B[q + 3] = s.it.step; }
    this.much.clearUpdateRanges(); this.much.addUpdateRange(0, 0); this.much.updateRanges.length = 0; this.much.needsUpdate = true; for (const x of [a, b]) { x.clearUpdateRanges(); x.addUpdateRange(0, need * 4); x.needsUpdate = true; } this.geo.instanceCount = need; this.did = need; const r = this.e.r, old = r.getRenderTarget(); r.setRenderTarget(this.to); r.render(this.scene, Pass.camera); r.setRenderTarget(old);
  }
}
