// What a ray sees where it ends: pictures of the place taken all round from a few spots before a shot begins, with all textures and the light of the engine, and how far away everything in them is. A place a ray has hit is looked up in the picture that sees it.
// For light that bounces these pictures are blurred; in a mirror they are sharp.
import * as THREE from 'three';
import { Pass } from '../common.js';
import { VIEW } from '../renderer.js';

export const MOST = 12; // pictures all round that one shader can look through
const WAYS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], RIGHT = [[0, 0, 1], [0, 0, -1], [-1, 0, 0], [1, 0, 0], [-1, 0, 0], [1, 0, 0]], UP = [[0, 1, 0], [0, 1, 0], [0, 0, -1], [0, 0, -1], [0, 1, 0], [0, 1, 0]];
// uPhoto: where they were taken, from uAt; w: 1 if there is one. Fourth number of a picture: how far away, 60000 for the sky.
export const PHOTOS = /* glsl */`
uniform highp sampler2DArray tPhoto; uniform vec4 uPhoto[${MOST}]; uniform int uPhotos;
vec3 leaf3(vec3 v, out float far) { // a way out of the middle of a picture all round: which of its six sides, and where on it
  vec3 a = abs(v), R, U; float f; if (a.x >= a.y && a.x >= a.z) { f = v.x > 0.0 ? 0.0 : 1.0; far = a.x; R = vec3(0.0, 0.0, sign(v.x)); U = vec3(0.0, 1.0, 0.0); } else if (a.y >= a.z) { f = v.y > 0.0 ? 2.0 : 3.0; far = a.y; R = vec3(-sign(v.y), 0.0, 0.0); U = vec3(0.0, 0.0, -1.0); } else { f = v.z > 0.0 ? 4.0 : 5.0; far = a.z; R = vec3(-sign(v.z), 0.0, 0.0); U = vec3(0.0, 1.0, 0.0); }
  return vec3(vec2(dot(v, R), dot(v, U)) / far * 0.5 + 0.5, f); }
// The light that comes from place p (from uAt), lod: how blurred. w: how sure it is, 1 when a picture sees the place itself, less when only something near it.
vec4 seenAt(vec3 p, float lod) {
  float best = 1e9, sure = 0.0; vec3 at = vec3(0.5, 0.5, 0.0), c; float size = float(textureSize(tPhoto, 0).x);
  for (int i = 0; i < uPhotos; i++) { vec3 v = p - uPhoto[i].xyz; float l = length(v), f; vec3 q = leaf3(v, f); q.z += float(i) * 6.0; float s = texelFetch(tPhoto, ivec3(clamp(q.xy * size, vec2(0.0), vec2(size - 1.0)), int(q.z)), 0).a, off = abs(s - l) / l, ok = step(off, 0.012 + 0.03 / l + 3.0 / size), w = ok > 0.5 ? l * 1e-3 : 1.0 + off; if (w < best) { best = w; at = q; sure = ok > 0.5 ? 1.0 : max(1.0 - off * 3.0, 0.0); } }
  return vec4(textureLod(tPhoto, at, lod).rgb, sure); }
// The light from far away in direction d, as the nearest picture sees it; w 0: something near stands there.
vec4 beyond(vec3 p, vec3 d, float far, float lod) {
  float best = 1e9; int k = 0; for (int i = 0; i < uPhotos; i++) { float l = distance(p, uPhoto[i].xyz); if (l < best) { best = l; k = i; } } float f, t = 60000.0; vec3 q, v = d; float size = float(textureSize(tPhoto, 0).x); vec4 s; for (int i = 0; i < 4; i++) { q = leaf3(v, f); q.z += float(k) * 6.0; s = texelFetch(tPhoto, ivec3(clamp(q.xy * size, vec2(0.0), vec2(size - 1.0)), int(q.z)), 0); if (s.a > 50000.0 || lod > 1.0) break; t = max(t > 50000.0 ? s.a : t + s.a - length(v), far); v = p + d * t - uPhoto[k].xyz; } return vec4(textureLod(tPhoto, q, lod).rgb, step(far, s.a)); }
`;

export class Photos {
  constructor(engine) { this.e = engine; this.u = { tPhoto: { value: null }, uPhoto: { value: Array.from({ length: MOST }, () => new THREE.Vector4()) }, uPhotos: { value: 0 } }; this.keep = new Pass(VIEW + /* glsl */`uniform sampler2D tIn; uniform float uShare; in vec2 vUv; out vec4 o; void main() { ivec2 p = ivec2(gl_FragCoord.xy); float d = texelFetch(tDepth, p, 0).r; o = vec4(min(texelFetch(tIn, p, 0).rgb, vec3(6.0)) * uShare /* white walls in the sun reach 4; the sun itself is asked for by rays of its own: met by chance it would leave white spots */, d > 0.0 ? min(linZ(d) * length(rayAt(vUv)), 60000.0) : 60000.0); }`, { ...engine.view, tIn: { value: null }, uShare: { value: 1 } }, { name: 'rays photo', blending: THREE.CustomBlending }); Object.assign(this.keep.material, { transparent: true, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.ZeroFactor }); // light adds up over several looks, each moved by a part of a pixel; distance is that of the last one
    Pass.all?.delete?.(this.keep); }
  // places: [[x, y, z], ...] in the city. middle: uAt. before(camera): called before each side, so that whoever chooses what to draw does so for this camera.
  take(places, middle, { size = 768, time = 0, looks = 4, before } = {}) {
    const e = this.e, r = e.r, cam = e.camera, was = { p: cam.position.clone(), q: cam.quaternion.clone(), fov: cam.fov, zoom: cam.zoom, aspect: cam.aspect, w: e.cssW, h: e.cssH, dpr: e.dpr, jitter: e.jitter, shutter: e.shutter }, n = Math.min(places.length, MOST), T = THREE;
    const gl = r.getContext(), works = () => { while (gl.getError()); r.setRenderTarget(this.rt, n * 6 - 1); gl.clearColor(1, 1, 1, 1); gl.clear(gl.COLOR_BUFFER_BIT); const px = new Uint16Array(4); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.HALF_FLOAT, px); r.setRenderTarget(null); return !gl.getError() && px[3] === 0x3c00; };
    for (; !this.rt || this.rt.width !== size || this.rt.depth !== n * 6; size = this.fits = works() ? size : size * 3 >> 2) { if (size < 500) throw new Error('no room on the card for the pictures the rays look into'); this.rt?.dispose(); this.rt = new T.WebGLArrayRenderTarget(size, size, n * 6, { format: T.RGBAFormat, type: T.HalfFloatType, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, generateMipmaps: false, depthBuffer: false, colorSpace: T.NoColorSpace }); this.u.tPhoto.value = this.rt.texture; } // the card says nothing when it refuses an array as large as this: one is tried before it is trusted
    e.shutter = null; e.jitter = looks > 1; e.resize(size, size, 1); const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
    try {
      for (let i = 0; i < n; i++) { cam.position.set(...places[i]); this.u.uPhoto.value[i].set(places[i][0] - middle[0], places[i][1] - middle[1], places[i][2] - middle[2], 1);
        for (let f = 0; f < 6; f++) {
          X.set(...RIGHT[f]); Y.set(...UP[f]); Z.set(...WAYS[f]).negate(); cam.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); cam.fov = was.fov; cam.aspect = 1; cam.zoom = Math.tan(was.fov * Math.PI / 360) /* as wide as a side of a cube, and as finely drawn as the picture of the shot */; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); before?.(cam);
          e.reset(); r.setRenderTarget(this.rt, i * 6 + f); r.setClearColor(0, 0); r.clear(true, false, false); this.keep.uniforms.uShare.value = 1 / looks; for (let k = 0; k < looks; k++) { e.render(1 / 60, time); this.keep.uniforms.tIn.value = e.hdr.texture; this.keep.render(r, this.rt, i * 6 + f); } } }
      this.u.uPhotos.value = n; const t = r.properties.get(this.rt.texture).__webglTexture, unit = gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); gl.bindTexture(gl.TEXTURE_2D_ARRAY, unit);
    } finally { cam.position.copy(was.p); cam.quaternion.copy(was.q); cam.fov = was.fov; cam.zoom = was.zoom; e.shutter = was.shutter; e.jitter = was.jitter; e.resize(was.w, was.h, was.dpr); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); e.reset(); }
  }
  dispose() { this.rt?.dispose(); this.rt = null; this.u.uPhotos.value = 0; }
}
