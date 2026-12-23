// Draws the map for clear.js from the finished scene: every piece of sidewalk is looked at in a slab from shin to head height, straight down and from four sides at 45 degrees, so that upright walls show as well.
// Needs a page without traffic and people:  ?still=1&skip=traffic,people   (tools/prepare.mjs)
import * as THREE from 'three';
import { GROUND } from './heights.js';
import { AREA } from './clear.js';
import { frame } from '../engine/materials.js';

const TILE = 6, N = 144, LOW = -0.7, HIGH = 1.95, SHIN = 0.28, BLOCK = 80, WALKED = new Set([GROUND.WALK, GROUND.DRIVE, GROUND.STAIR]), VIEWS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

export async function scan(sf, say = () => {}) {
  const e = sf.engine, r = e.r, { box, res } = AREA, W = Math.round((box[2] - box[0]) / res), H = Math.round((box[3] - box[1]) / res), hits = new Uint8Array(W * H), T = THREE; sf.dress.trees.lib.lodScale = 40;
  const gb = new T.WebGLRenderTarget(N, N, { format: T.RGBAIntegerFormat, type: T.UnsignedIntType, internalFormat: 'RGBA32UI', minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false, depthBuffer: true, colorSpace: T.NoColorSpace }); gb.depthTexture = new T.DepthTexture(N, N, T.FloatType); gb.depthTexture.minFilter = gb.depthTexture.magFilter = T.NearestFilter;
  const flat = new T.WebGLRenderTarget(N, N, { type: T.FloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter, depthBuffer: false }), copy = new T.RawShaderMaterial({ glslVersion: T.GLSL3, depthTest: false, depthWrite: false, vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: 'precision highp float; uniform highp sampler2D tD; out vec4 o; void main() { o = vec4(texelFetch(tD, ivec2(gl_FragCoord.xy), 0).r); }', uniforms: { tD: { value: gb.depthTexture } } });
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const sheet = new T.Mesh(geo, copy), room = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); sheet.frustumCulled = false; room.add(sheet); const buf = new Float32Array(N * N * 4);
  const cam = new T.PerspectiveCamera(50, 1, 0.1, 100); cam.matrixWorldAutoUpdate = false; cam._reversedDepth = true; const total = new T.Matrix4(), move = new T.Matrix4();
  const blocks = new Map(); let tiles = 0; for (let k = 0; k * TILE < box[3] - box[1]; k++) for (let i = 0; i * TILE < box[2] - box[0]; i++) { const x = box[0] + i * TILE, z = box[1] + k * TILE; let any = false; for (let a = 0.25; a < TILE && !any; a += 0.5) for (let b = 0.25; b < TILE && !any; b += 0.5) any = WALKED.has(sf.grid.kind(x + a, z + b)); if (!any) continue; const q = Math.floor(z / BLOCK) * 1000 + Math.floor(x / BLOCK); if (!blocks.has(q)) blocks.set(q, []); blocks.get(q).push([x, z]); tiles++; }
  let done = 0; for (const list of blocks.values()) {
    const mx = list.reduce((s, t) => s + t[0], 0) / list.length + 2, mz = list.reduce((s, t) => s + t[1], 0) / list.length + 2; e.camera.position.set(mx, sf.groundAt(mx, mz) + 3, mz); await sf.homes.settle(e.camera.position, 1.5); await sf.town.settle(e.camera.position, 1.5); for (const s of e.sets) s.flush?.(); e.settle();
    for (const [x, z] of list) {
      // The plane that fits the walked ground of this tile best.
      const P = []; for (let a = 0.25; a < TILE; a += 0.5) for (let b = 0.25; b < TILE; b += 0.5) if (WALKED.has(sf.grid.kind(x + a, z + b))) P.push([a - TILE / 2, sf.groundAt(x + a, z + b), b - TILE / 2]); const m = P.length, A = [0, 0, 0, 0, 0, 0, 0, 0, 0]; for (const [a, y, b] of P) { A[0] += a; A[1] += b; A[2] += y; A[3] += a * a; A[4] += a * b; A[5] += b * b; A[6] += a * y; A[7] += b * y; }
      const xx = A[3] - A[0] * A[0] / m + 0.5, xz = A[4] - A[0] * A[1] / m, zz = A[5] - A[1] * A[1] / m + 0.5, xy = A[6] - A[0] * A[2] / m, zy = A[7] - A[1] * A[2] / m, det = xx * zz - xz * xz, gx = (xy * zz - zy * xz) / det, gz = (zy * xx - xy * xz) / det, cx = x + TILE / 2, cz = z + TILE / 2, y0 = (A[2] - gx * A[0] - gz * A[1]) / m, hw = -y0 + gx * cx + gz * cz, s = 2 / TILE, R = 1 / (HIGH - LOW);
      cam.position.set(cx, y0 + 4, cz); cam.matrixWorld.makeTranslation(cx, y0 + 4, cz); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); frame.uCam.value.copy(cam.position);
      for (const [kx, kz] of VIEWS) {
        total.set(s * (1 - kx * gx), s * kx, -s * kx * gz, s * (kx * hw - cx), s * kz * gx, -s * kz, s * (kz * gz - 1), s * (cz - kz * hw), -gx * R, R, -gz * R, (hw - LOW) * R, 0, 0, 0, 1); cam.projectionMatrix.multiplyMatrices(total, move.makeTranslation(cx, y0 + 4, cz)); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        for (const q of e.sets) q.main?.(cam); r.setRenderTarget(gb); r.setClearColor(0, 0); r.clear(true, true, false); r.render(e.opaque, cam); r.setRenderTarget(flat); r.render(room, eye); r.readRenderTargetPixels(flat, 0, 0, N, N, buf);
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = buf[(j * N + i) * 4]; if (d <= 0) continue; const h = LOW + d / R, px = cx + ((i + 0.5) / N - 0.5) * TILE - kx * h, pz = cz - ((j + 0.5) / N - 0.5) * TILE - kz * h, y = y0 + gx * (px - cx) + gz * (pz - cz) + h, a = Math.floor((px - box[0]) / res), b = Math.floor((pz - box[1]) / res); if (a < 0 || b < 0 || a >= W || b >= H) continue; const g = sf.groundAt(px, pz); if (y - g > SHIN && y - g < 1.9) { const o = b * W + a; if (hits[o] < 255) hits[o]++; } }
      }
      if (++done % 300 === 0) say(`${done} of ${tiles}`);
    }
    await new Promise(q => setTimeout(q, 0));
  }
  r.setRenderTarget(null); return { W, H, tiles, a: hits.map(v => v > 2 ? 1 : 0), hits };
}
