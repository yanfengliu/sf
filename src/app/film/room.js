import * as THREE from 'three';
import { frame } from '../../engine/materials.js';
// How much room the lens has to everything that is drawn: walls, famous buildings, trees, wires, cars, people. Six small pictures round the lens hold nothing but distances, so nobody has to know what stands there. Glass is left out.
//   const r = new Room(sf), { far, at } = r.around(sf.engine.camera.position)      far: metres to the nearest thing, at: where that is
//   await along(sf, film, { from, to, fps })      a whole film, moment by moment: [[second, x, y, z, metres, x, y, z of the nearest thing, metres to the left, right, above, below], …]      tools/film/look.mjs room
const N = 48, NEAR = 0.02, FAR = 400, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], neg = v => v.map(c => -c), FACES = [[X, Y, Z], [neg(X), Y, neg(Z)], [neg(Z), Y, X], [Z, Y, neg(X)], [X, neg(Z), Y], [X, Z, neg(Y)]]; // right, up and back of each of the six

export class Room {
  constructor(sf) {
    const T = THREE, one = { minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, colorSpace: T.NoColorSpace }; this.sf = sf; this.cam = new T.PerspectiveCamera(90, 1, NEAR, FAR); this.cam.matrixWorldAutoUpdate = false; this.cam._reversedDepth = true; this.cam.projectionMatrix.set(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, NEAR / (FAR - NEAR), FAR * NEAR / (FAR - NEAR), 0, 0, -1, 0); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    this.gb = new T.WebGLRenderTarget(N, N, { ...one, format: T.RGBAIntegerFormat, type: T.UnsignedIntType, internalFormat: 'RGBA32UI', depthBuffer: true }); this.gb.depthTexture = new T.DepthTexture(N, N, T.FloatType); this.gb.depthTexture.minFilter = this.gb.depthTexture.magFilter = T.NearestFilter; this.all = new T.WebGLRenderTarget(6 * N, N, { ...one, type: T.FloatType, depthBuffer: false });
    this.copy = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; uniform highp sampler2D tD; uniform int uX; out vec4 o; void main() { o = vec4(texelFetch(tD, ivec2(gl_FragCoord.xy) - ivec2(uX, 0), 0).r); }', uniforms: { tD: { value: this.gb.depthTexture }, uX: { value: 0 } } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const m = new T.Mesh(g, this.copy); m.frustumCulled = false; this.sheet = new T.Scene(); this.sheet.add(m); this.eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.px = new Float32Array(6 * N * N * 4);
  }
  around({ x, y, z }) {
    const { sf, cam, gb, all, px } = this, e = sf.engine, r = e.r, was = frame.uCam.value.clone(), clear = r.autoClear, v = a => new THREE.Vector3(...a); r.autoClear = false; frame.uCam.value.set(x, y, z);
    FACES.forEach(([a, b, c], k) => {
      cam.matrixWorld.makeBasis(v(a), v(b), v(c)).setPosition(x, y, z); cam.position.set(x, y, z); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); for (const q of e.sets) q.main?.(cam); r.setRenderTarget(gb); r.setClearColor(0, 0); r.clear(true, true, false); r.render(e.opaque, cam);
      this.copy.uniforms.uX.value = k * N; all.viewport.set(k * N, 0, N, N); all.scissor.copy(all.viewport); all.scissorTest = true; r.setRenderTarget(all); r.render(this.sheet, this.eye);
    });
    r.readRenderTargetPixels(all, 0, 0, 6 * N, N, px); r.setRenderTarget(null); r.autoClear = clear; frame.uCam.value.copy(was); let best = Infinity, at = null;
    for (let k = 0; k < 6; k++) for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = px[(j * 6 * N + k * N + i) * 4]; if (d <= 0) continue; const s = FAR * NEAR / (d * (FAR - NEAR) + NEAR), u = (i + 0.5) / N * 2 - 1, w = (j + 0.5) / N * 2 - 1, l = s * Math.sqrt(1 + u * u + w * w); if (l < best) { best = l; const [a, b, c] = FACES[k]; at = [x, y, z].map((o, n) => o + s * (u * a[n] + w * b[n] - c[n])); } }
    return { far: best, at };
  }
  // After around(): metres to what lies in one direction of the world
  toward(d) { let best = 0, k = 0; FACES.forEach(([, , c], i) => { const s = -(c[0] * d[0] + c[1] * d[1] + c[2] * d[2]); if (s > best) { best = s; k = i; } }); const [a, b] = FACES[k], on = v => Math.min(N - 1, Math.floor(((v[0] * d[0] + v[1] * d[1] + v[2] * d[2]) / best + 1) / 2 * N)), q = this.px[(on(b) * 6 * N + k * N + on(a)) * 4]; return q > 0 ? FAR * NEAR / (q * (FAR - NEAR) + NEAR) * Math.hypot(...d) / best : FAR; }
  // After around(): metres to the left, to the right, above and below of a lens that looks along h (the world's x, z), measured square to its way over what stands a little before and behind it
  sides(h) { const L = Math.hypot(...h) || 1, f = [h[0] / L, 0, h[1] / L], least = d => { let m = FAR; for (let a = -40; a <= 40; a += 8) { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); m = Math.min(m, c * this.toward(d.map((v, i) => v * c + f[i] * s))); } return m; }; return [[f[2], 0, -f[0]], [-f[2], 0, f[0]], [0, 1, 0], [0, -1, 0]].map(least); }
  dispose() { this.gb.depthTexture.dispose(); this.gb.dispose(); this.all.dispose(); this.copy.dispose(); }
}

// Flies through the film as its prototype does, but waits for everything that belongs close to the lens, and measures at every moment.
export async function along(sf, film, { from = 0, to = Infinity, fps = 30, wait = 3000 } = {}) {
  const f = await sf.cinema(), rows = [], r = new Room(sf), put = v => +v.toFixed(3); f.load(film); try { await f.record({ size: [320, 180], fps, samples: 1, from, to, quick: wait, each: () => { const p = sf.engine.camera.position, { far, at } = r.around(p); const m = sf.engine.camera.matrixWorld.elements; rows.push([put(f.t), put(p.x), put(p.y), put(p.z), put(far), ...(at ?? [0, 0, 0]).map(put), ...r.sides([-m[8], -m[10]]).map(put)]); } }); } finally { r.dispose(); } return rows;
}
