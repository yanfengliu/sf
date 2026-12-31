import * as THREE from 'three';

// Chance numbers for vnoise(): 256 x 256 of them, then they repeat; each spot of the picture holds the four corners of its square. Shaders with the define NOISE and this uniform look them up in one go,
// the others work them out, four sums each time. A wall or a street asks for noise dozens of times, and the driver copies the function into every place: with the picture such a shader is built in little more than half the time. gMaterial sees to it by itself.
export const tNoise = { value: (() => {
  const W = 256, n = W * W, h = new Uint8Array(n), a = new Uint8Array(n * 4); let s = 0x9E3779B9; for (let i = 0; i < n; i++) { s = Math.imul(s ^ s >>> 15, 0x2C1B3C6D) + i | 0; let t = s ^ s >>> 13; t = Math.imul(t, 0x297A2D39); h[i] = (t ^ t >>> 16) & 255; }
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const o = (y * W + x) * 4, r = (x + 1) % W, u = ((y + 1) % W) * W; a[o] = h[y * W + x]; a[o + 1] = h[y * W + r]; a[o + 2] = h[u + x]; a[o + 3] = h[u + r]; }
  const t = new THREE.DataTexture(a, W, W, THREE.RGBAFormat, THREE.UnsignedByteType); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t; })() };

// GLSL shared by every pass. World is metres, y up. Radiance is relative to a solar irradiance of 1 at the top of the atmosphere.
export const COMMON = /* glsl */`
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DArray; precision highp samplerCube;
#define PI 3.141592653589793
#define sat(x) clamp(x, 0.0, 1.0)
vec2 octEnc(vec3 n) { n /= abs(n.x) + abs(n.y) + abs(n.z); return n.z >= 0.0 ? n.xy : (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); }
vec3 octDec(vec2 e) { vec3 n = vec3(e, 1.0 - abs(e.x) - abs(e.y)); if (n.z < 0.0) n.xy = (1.0 - abs(n.yx)) * vec2(n.x >= 0.0 ? 1.0 : -1.0, n.y >= 0.0 ? 1.0 : -1.0); return normalize(n); }
float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float hash12(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 hash22(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
float hash13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 hash33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
#ifdef NOISE
uniform sampler2D tNoise;
float vnoise(vec2 p) { vec2 i = floor(p), f = p - i; f *= f * (3.0 - 2.0 * f); vec4 c = texelFetch(tNoise, ivec2(i) & 255, 0); c.xy = mix(c.xz, c.yw, f.x); return mix(c.x, c.y, f.y); }
#else
float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1, 0)), f.x), mix(hash12(i + vec2(0, 1)), hash12(i + vec2(1, 1)), f.x), f.y); }
#endif
float vnoise3(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hash13(i), hash13(i + vec3(1,0,0)), f.x), mix(hash13(i + vec3(0,1,0)), hash13(i + vec3(1,1,0)), f.x), f.y), mix(mix(hash13(i + vec3(0,0,1)), hash13(i + vec3(1,0,1)), f.x), mix(hash13(i + vec3(0,1,1)), hash13(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * vnoise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 17.1; a *= 0.5; } return s; }
// Interleaved gradient noise, animated so temporal accumulation averages it away.
float ign(vec2 p, float f) { p += 5.588238 * mod(f, 64.0); return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
`;

export const SHLIGHT = /* glsl */`
uniform vec3 uSH[9];
// Cosine-convolved sky irradiance, already divided by pi so it multiplies albedo directly.
vec3 skyIrr(vec3 n) { vec3 e = uSH[0] * 0.282095 * 3.141593 + (uSH[1] * n.y + uSH[2] * n.z + uSH[3] * n.x) * 0.488603 * 2.094395 + (uSH[4] * n.x * n.y + uSH[5] * n.y * n.z + uSH[7] * n.x * n.z) * 1.092548 * 0.785398 + uSH[6] * 0.315392 * (3.0 * n.z * n.z - 1.0) * 0.785398 + uSH[8] * 0.546274 * (n.x * n.x - n.y * n.y) * 0.785398; return max(e, vec3(0.0)) / PI; }
`;

// How much brighter than life pictures of the night are kept, see materials.js. Several pieces of a shader may ask for it.
export const GAIN = '#ifndef GAINED\n#define GAINED\nuniform float uGain;\n#endif\n';

export const VERT_FS = /* glsl */`
precision highp float; in vec3 position; out vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

const tri = new THREE.BufferGeometry();
tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
tri.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 10);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

export class Pass {
  constructor(frag, uniforms = {}, opt = {}) {
    this.uniforms = {}; for (const k in uniforms) this.uniforms[k] = uniforms[k] && uniforms[k].isShared ? uniforms[k] : (uniforms[k] && Object.prototype.hasOwnProperty.call(uniforms[k], 'value') ? uniforms[k] : { value: uniforms[k] });
    this.material = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT_FS, fragmentShader: COMMON + frag, uniforms: this.uniforms, depthTest: false, depthWrite: false, blending: opt.blending ?? THREE.NoBlending, transparent: !!opt.blending, defines: opt.defines || {} });
    this.material.name = opt.name || 'pass';
    Pass.all.add(this); this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false; const m = new THREE.Mesh(tri, this.material); m.frustumCulled = false; m.matrixAutoUpdate = false; this.scene.add(m);
  }
  static all = new Set();
  static camera = cam;
  render(r, target, layer = 0, mip = 0) { r.setRenderTarget(target, layer, mip); r.render(this.scene, cam); }
}
// Resolves when the driver has finished the shaders of these passes and materials. Drawing with one any earlier stops the page, for seconds on a first visit when a whole city is waiting to be compiled.
const begun = (r, list) => { const mats = new Set(); for (const x of list) { let s = x.scene; if (!s) { s = new THREE.Scene(); s.add(new THREE.Mesh(tri, x)); } for (const m of r.compile(s, cam)) mats.add(m); } return [...mats]; };
export const compiled = (r, ...list) => built(r, begun(r, list));
// The same for shaders without which the picture would be black: throws with the name of the first that the driver has refused, and with what it says about it.
export async function linked(r, ...list) {
  const mats = begun(r, list), gl = r.getContext(); await built(r, mats); if (gl.isContextLost?.()) return;
  for (const m of mats) { const p = r.properties.get(m).currentProgram; if (p?.program && !gl.getProgramParameter(p.program, gl.LINK_STATUS)) throw new Error(`The shader ${m.name} does not work: ${[gl.getProgramInfoLog(p.program), gl.getShaderInfoLog(p.vertexShader), gl.getShaderInfoLog(p.fragmentShader)].map(s => s?.trim()).filter(Boolean).join(' / ').slice(0, 1200)}`); }
}
// Resolves when the programs of these materials are ready. Asks about one at a time, the one that was asked for last first: the driver works roughly in order, so the others are mostly done by then.
// Every question stops the page until the driver has worked off all it was given before (a quarter of a second while the city loads), so a fence is sent first and the question follows when that has come back.
export async function built(r, mats) {
  await reached(r);
  for (let i = mats.length; i--;) for (;;) {
    const p = r.properties.get(mats[i]).currentProgram;
    if (!p || (!r.getContext().isContextLost?.() && p.isReady())) break;
    await reached(r);
  }
}
function reached(r) {
  const gl = r.getContext();
  return new Promise((ok, no) => {
    const { properties } = r;
    const s = gl.isContextLost?.() ? null : gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    if (s === null) {
      if (!gl.isContextLost()) throw new Error('Could not check shader readiness');
      setTimeout(ok, 50); // the restored renderer may have replaced the programs
      return;
    }
    const fail = error => { gl.deleteSync(s); no(error); };
    const look = () => {
      // Three replaces its properties when the context returns. Objects
      // from the previous context can no longer be polled or deleted.
      if (r.properties !== properties) { ok(); return; }
      try {
        if (!gl.isContextLost?.() && gl.getSyncParameter(s, gl.SYNC_STATUS) !== gl.SIGNALED) { setTimeout(look, 10); return; }
      } catch (error) { fail(error); return; }
      gl.deleteSync(s); ok();
    };
    try { gl.flush(); } catch (error) { fail(error); return; }
    setTimeout(look, 10);
  });
}

export function rt(w, h, { type = THREE.HalfFloatType, format = THREE.RGBAFormat, filter = THREE.LinearFilter, wrap = THREE.ClampToEdgeWrapping, mips = false, count = 1, depth = false } = {}) {
  return new THREE.WebGLRenderTarget(Math.max(1, w | 0), Math.max(1, h | 0), { type, format, minFilter: mips ? THREE.LinearMipmapLinearFilter : filter, magFilter: filter, wrapS: wrap, wrapT: wrap, generateMipmaps: mips, count, depthBuffer: depth, stencilBuffer: false, colorSpace: THREE.NoColorSpace });
}

// Shadow passes sample depth only. WebGL2 can omit the color attachment,
// but a regular WebGLRenderTarget always allocates one. Let three.js own the
// depth texture and use its external framebuffer path for these fixed sheets.
export function depthSheet(r, target) {
  const props = r.properties.get(target);
  if (props.__webglFramebuffer !== undefined) return;
  const gl = r.getContext(), state = r.state, depth = target.depthTexture;
  const draw = state.getBoundFramebuffer(gl.DRAW_FRAMEBUFFER), read = state.getBoundFramebuffer(gl.READ_FRAMEBUFFER);
  try {
    const fb = r.setRenderTargetFramebuffer && gl.createFramebuffer();
    if (!fb) { r.initRenderTarget(target); return; }
    depth.needsUpdate = true;
    r.initTexture(depth);
    const handle = r.properties.get(depth).__webglTexture;
    if (!handle) { gl.deleteFramebuffer(fb); r.initRenderTarget(target); return; }
    state.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, handle, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    r.setRenderTargetFramebuffer(target, fb);
    const release = () => {
      target.removeEventListener('dispose', release);
      r.domElement.removeEventListener('webglcontextlost', release);
      gl.deleteFramebuffer(fb);
      r.properties.remove(target);
      depth.dispose();
    };
    target.addEventListener('dispose', release);
    // Retire the texture's old disposal listener before a restored context
    // assigns the same sheet new storage.
    r.domElement.addEventListener('webglcontextlost', release);
  } finally {
    state.bindFramebuffer(gl.FRAMEBUFFER, draw);
    if (read !== draw) state.bindFramebuffer(gl.READ_FRAMEBUFFER, read);
  }
}
