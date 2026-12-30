import * as THREE from 'three';
import { frame, gMaterial, FLAG } from '../../../engine/materials.js';
import { tNoise } from '../../../engine/common.js';
import { ACROSS, DOWN, COLS, POINTS, Cloth } from './cloth.js';

// Sample the same noise, coordinates and clock as the street trees.
function noise(x, y) {
  const i = Math.floor(x), j = Math.floor(y), p = ((i & 255) + (j & 255) * 256) * 4;
  const n = tNoise.value.image.data, a = x - i, b = y - j;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  return ((n[p] + u * (n[p + 1] - n[p])) * (1 - v) + (n[p + 2] + u * (n[p + 3] - n[p + 2])) * v) / 255;
}
export function gust(x, z, t, wx, wz) {
  const u = x * .021 - wx * t * .16, v = z * .021 - wz * t * .16;
  return .35 + .9 * noise(u, v) + .35 * noise(u * 2.7 + 9.1, v * 2.7 + 9.1);
}

// The art goes down once per design. Mipmaps keep narrow stripes from
// flashing and the two faces share one sheet, including the emblems.
const W = 192, H = 112;
function paint({ bars, marks = [] }) {
  const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  const ink = v => '#' + v.toString(16).padStart(6, '0');
  for (const [u, s, v, t, col] of bars) {
    c.fillStyle = ink(col);
    const x = Math.round(W * u), y = Math.round(H * v);
    c.fillRect(x, y, Math.round(s * W) - x, Math.round(t * H) - y);
  }
  for (const { col, P } of marks) {
    c.fillStyle = ink(col); c.beginPath();
    for (const [u, v] of P) c.lineTo(u * W, v * H);
    c.closePath(); c.fill();
  }
  return c.getImageData(0, 0, W, H).data;
}

const vert = /* glsl */`
in vec3 position, previous, normal;
in vec4 pattern;
#ifndef SHADOW
out vec4 vPaint;
#endif
void main() {
#ifndef SHADOW
  vPaint = pattern;
#endif
  emit(position, previous, normal);
}`;
const frag = /* glsl */`
uniform highp sampler2DArray tFlags;
in vec4 vPaint;
void main() {
  if (vPaint.w < 1. && ign(gl_FragCoord.xy, uFrameNo) > vPaint.w) discard;
  vec3 dye = texture(tFlags, vPaint.xyz).rgb;
  vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
  // The canvas heading and doubled seams move with the dye. Resolve
  // them only where there are enough pixels to see the stitching.
  vec2 uv = vPaint.xy, px = fwidth(uv);
  float fine = 1. - smoothstep(.003, .011, max(px.x, px.y * .62));
  if (fine > 0.) {
    vec2 d = min(uv, 1. - uv) * vec2(1., .62);
    float edge = min(d.x, d.y);
    float hem = 1. - smoothstep(.008, .012, edge);
    float stitch = 1. - smoothstep(.00045, .0021, abs(edge - .007));
    float bias = 1. - smoothstep(.014, .018, uv.x);
    dye = mix(dye, vec3(.78, .76, .68), fine * bias * .91);
    dye *= 1. - fine * (.13 * hem + .19 * stitch);
    dye += fine * stitch * .042;
  }
  writeG(dye, n, .9, 0., ${FLAG.CLOTH}.0, 0., 1.);
}`;

// One draw for the visible flags, one moving shadow draw. Reuse the
// vertex storage. Only the occupied part goes to the graphics card.
const size = 13;
function geometry(count) {
  const g = new THREE.BufferGeometry();
  const vertices = new THREE.InterleavedBuffer(new Float32Array(count * POINTS * size), size);
  vertices.setUsage(THREE.DynamicDrawUsage);
  const attribute = (name, n, offset) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(vertices, n, offset));
  attribute('position', 3, 0); attribute('previous', 3, 3); attribute('normal', 3, 6); attribute('pattern', 4, 9);
  const I = new (count * POINTS < 65535 ? Uint16Array : Uint32Array)(count * ACROSS * DOWN * 6);
  let n = 0;
  for (let k = 0; k < count; k++) for (let j = 0; j < DOWN; j++) for (let i = 0; i < ACROSS; i++) {
    const a = k * POINTS + j * COLS + i, b = a + COLS;
    I[n++] = a; I[n++] = b; I[n++] = a + 1;
    I[n++] = a + 1; I[n++] = b; I[n++] = b + 1;
  }
  g.setIndex(new THREE.BufferAttribute(I, 1));
  return g;
}

// At arm's length the hem would show the ten straight edges of the
// solver. Split each patch into four with cubic midpoints. The extra
// curvature comes in gradually and never changes the simulation.
const fineCols = 2 * ACROSS + 1, fineRows = 2 * DOWN + 1;
const current = new Float32Array(3 * fineCols * fineRows), prior = new Float32Array(current.length);
function refine(src, out, amount) {
  const step = 3 * fineCols;
  for (let j = 0; j <= DOWN; j++) {
    for (let k = j * COLS * 3, u = 2 * j * step, i = 0; i <= ACROSS; i++, k += 3, u += 6) {
      for (let c = 0; c < 3; c++) {
        const a = src[k + c];
        out[u + c] = a;
        if (i === ACROSS) continue;
        const b = src[k + 3 + c], l = i ? src[k - 3 + c] : 2 * a - b;
        const r = i + 1 < ACROSS ? src[k + 6 + c] : 2 * b - a;
        out[u + 3 + c] = .5 * (a + b) + amount * (a + b - l - r) / 16;
      }
    }
  }
  for (let j = 0; j < DOWN; j++) for (let k = 2 * j * step; k < (2 * j + 1) * step; k++) {
    const a = out[k], b = out[k + 2 * step], l = j ? out[k - 2 * step] : 2 * a - b;
    const r = j + 1 < DOWN ? out[k + 4 * step] : 2 * b - a;
    out[k + step] = .5 * (a + b) + amount * (a + b - l - r) / 16;
  }
  return out;
}

function write(v, start, top, cloth, row, show, detail) {
  const p = detail ? refine(cloth.shown, current, detail) : cloth.shown;
  const old = detail ? refine(cloth.last, prior, cloth.detail ?? detail) : cloth.last;
  const span = detail ? 2 : 1, cols = detail ? fineCols : COLS;
  for (let tile = 0; tile < span * span; tile++) {
    const left = tile % span * ACROSS, above = tile >= span ? DOWN : 0;
    for (let j = above; j <= above + DOWN; j++) for (let i = left; i <= left + ACROSS; i++) {
      const k = (j * cols + i) * 3, out = start;
      start += size;
      const a = i ? k - 3 : k, b = i < ACROSS * span ? k + 3 : k;
      const c = j ? k - cols * 3 : k, d = j < DOWN * span ? k + cols * 3 : k;
      const x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2];
      const u = p[d] - p[c], h = p[d + 1] - p[c + 1], w = p[d + 2] - p[c + 2];
      const nx = h * z - w * y, ny = w * x - u * z, nz = u * y - h * x;
      const r = 1 / Math.sqrt(Math.max(1e-12, nx * nx + ny * ny + nz * nz));
      for (let q = 0; q < 3; q++) {
        v[out + q] = top[q] + p[k + q];
        v[out + q + 3] = top[q] + old[k + q];
      }
      v[out + 6] = nx * r; v[out + 7] = ny * r; v[out + 8] = nz * r;
      v[out + 9] = i / (ACROSS * span); v[out + 10] = j / (DOWN * span);
      v[out + 11] = row; v[out + 12] = show;
    }
  }
  cloth.detail = detail;
  cloth.last.set(cloth.shown);
}

// A pole behind the viewer can still cast a shadow in the picture.
// Cull only when the whole sweep misses the same frustum plane.
function outside(planes, a, r) {
  const light = frame.uLightDir.value;
  const reach = Math.min(350, Math.max(0, a[1] + r) / Math.max(.015, light.y));
  for (let i = 0; i < 6; i++) {
    const { normal: n, constant } = planes[i];
    const d = a[0] * n.x + a[1] * n.y + a[2] * n.z + constant + r;
    if (d < 0 && d < reach * n.dot(light)) return true;
  }
  return false;
}

export class Flags {
  constructor(e) {
    this.art = new Map();
    this.live = new Map();
    this.frustum = new THREE.Frustum();
    this.matrix = new THREE.Matrix4();
    const tFlags = this.tFlags = { value: null };
    const m = gMaterial({ name: 'flags', vert, frag, uniforms: { tFlags }, side: THREE.DoubleSide });
    const g = geometry(this.cap = 8);
    this.main = new THREE.Mesh(g, m.main);
    this.shadow = new THREE.Mesh(g, m.shadow);
    this.shadow.moves = true;
    for (const o of [this.main, this.shadow]) {
      o.frustumCulled = o.matrixAutoUpdate = o.visible = false;
      o.name = 'Flags';
    }
    e.opaque.add(this.main); e.casters.add(this.shadow);
  }
  layer(design) {
    const key = JSON.stringify(design), id = this.art.size;
    if (this.art.has(key)) return this.art.get(key);
    let t = this.tFlags.value;
    if (!t || t.image.depth <= id) {
      const depth = Math.max(4, id * 2), data = new Uint8Array(W * H * 4 * depth);
      if (t) { data.set(t.image.data); t.dispose(); }
      t = this.tFlags.value = new THREE.DataArrayTexture(data, W, H, depth);
      t.colorSpace = THREE.SRGBColorSpace;
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
      t.generateMipmaps = true; t.anisotropy = 4;
    }
    t.image.data.set(paint(design), W * H * 4 * id);
    t.needsUpdate = true;
    this.art.set(key, id);
    return id;
  }
  update(cam, pixels, permanent, list) {
    const eye = cam.position;
    this.frustum.setFromProjectionMatrix(this.matrix.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const time = frame.uTime.value, wind = frame.uWind.value;
    const len = Math.hypot(wind.x, wind.y), wx = len ? wind.x / len : 1, wz = len ? wind.y / len : 0;
    const strength = len ? wind.z : 0;
    let count = 0;
    const place = (q, visible) => {
      const { width, a, b } = q;
      const x = a[0] - eye.x, y = a[1] - eye.y, z = a[2] - eye.z;
      const dist = Math.sqrt(x * x + y * y + z * z);
      const px = width * pixels / Math.max(1, dist);
      if (px < 1 || visible <= 0) return;
      if (outside(this.frustum.planes, a, 1.65 * width + .5)) return;
      // Distance levels share the same eyelets and therefore a continuous pose.
      const key = q.key ??= a.map(x => Math.round(x * 100)).join(',') + '/' + width;
      let cloth = this.live.get(key);
      if (!cloth) {
        const height = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        const seed = q.seed + a[0] * .37 + a[2] * .51;
        const axis = [(b[0] - a[0]) / height, (b[1] - a[1]) / height, (b[2] - a[2]) / height];
        cloth = new Cloth(width, height, seed, wx, wz, strength * gust(a[0], a[2], time, wx, wz), axis);
        cloth.last = cloth.shown.slice();
        this.live.set(key, cloth);
      }
      if (cloth.used) return;
      cloth.used = true;
      cloth.advance(time, wx, wz, strength, gust, a[0], a[2]);
      if (time - cloth.seen > .1) cloth.last.set(cloth.shown);
      cloth.seen = time;
      const detail = THREE.MathUtils.smoothstep(px, 92, 210), slots = detail ? 4 : 1;
      let g = this.main.geometry;
      if (count + slots > this.cap) {
        const next = geometry(this.cap *= 2);
        next.attributes.position.data.array.set(g.attributes.position.data.array);
        g.dispose(); this.shadow.geometry = this.main.geometry = g = next;
      }
      write(g.attributes.position.data.array, count * POINTS * size, a, cloth,
        q.layer ??= this.layer(q.design), Math.min(visible, (px - 1) * .5), detail);
      count += slots;
    };
    for (const q of permanent) place(q, 1);
    if (list) for (const w of list) if (w.flags?.length) {
      for (const q of w.flags) place(q, q.lines ? Math.min(1, (w.near?.lines?.show ?? 0) + (w.far?.lines?.show ?? 0)) : 1);
    }
    for (const [key, cloth] of this.live) {
      if (!cloth.used && (time - cloth.seen > 1 || time < cloth.seen)) this.live.delete(key);
      else cloth.used = false;
    }
    this.main.visible = this.shadow.visible = count > 0;
    if (!count) return;
    const g = this.main.geometry, v = g.attributes.position.data;
    v.clearUpdateRanges(); v.addUpdateRange(0, count * POINTS * size); v.needsUpdate = true;
    g.setDrawRange(0, count * ACROSS * DOWN * 6);
  }
}
