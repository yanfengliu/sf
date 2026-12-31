import * as THREE from 'three';
import { Pass, linked, rt } from './common.js';

// A wide lens. In a picture of many moments the camera looks through another point of the lens each time, so what is out of focus becomes n sharp pictures side by side: a lamp as a handful of dots, an edge as a stair.
// So the lens is cut into n pieces of the same size without gaps (pieces), the camera stands in the middle of one of them, and whatever lies before or behind the focus is spread over the shape of that piece before the moment is added (Lens). All pieces together are the round lens again, with a clean edge, and 32 moments do for what would take thousands.
//   shutter.lens = { wide, focus }              metres: how wide the lens is open, how far away it is sharp. null: every moment stays as it is
//   for (const m of shutter.pieces(n)) ...      in this order. m: { t: when, 0 to 1 of the time the shutter is open; x, y: where the camera looks through a lens of radius 1 }

// -> [{ t, x, y, of: [radius from, to, angle from, to] }]. Rings as deep as their pieces are long. In an order that at no time favours one side of the lens or its rim: something that moves would otherwise draw a slanted disc.
export function pieces(n) {
  const rings = Math.max(1, Math.round(Math.sqrt(n / Math.PI))), P = []; let done = 0;
  for (let j = 0; j < rings; j++) {
    const c = j === rings - 1 ? n - done : Math.max(1, Math.round(n * (2 * j + 1) / rings ** 2)), a = Math.sqrt(done / n), b = Math.sqrt((done + c) / n), h = Math.PI / c, r = 2 / 3 * (b ** 3 - a ** 3) / (b * b - a * a) * Math.sin(h) / h, turn = j * 2.399963;
    for (let k = 0; k < c; k++) { const m = turn + (2 * k + 1) * h; P.push({ x: r * Math.cos(m), y: r * Math.sin(m), of: [a, b, m - h, m + h] }); } done += c;
  }
  const near = (p, q) => Math.exp(-((p.x - q.x) ** 2 + (p.y - q.y) ** 2) * 3), all = P.map(p => P.reduce((s, q) => s + near(p, q), 0)), out = [], full = P.map((p, i) => i * 1e-6), left = new Set(P.keys()), fade = Math.exp(-4 / n); // full: how much of the time just gone by was spent near this piece, by the measure of how many pieces lie there
  while (left.size) { let i = -1; for (const k of left) if (i < 0 || full[k] < full[i]) i = k; left.delete(i); for (const k of left) full[k] = full[k] * fade + near(P[k], P[i]) / all[k]; out.push({ t: (out.length + 0.5) / n, ...P[i] }); }
  return out;
}

const SIDE = 5; // a moment is looked up at SIDE by SIDE places for one pixel out of focus. They lie on an even grid that goes on from one piece of the lens to the next, and each takes in all that lies between it and its neighbours: no grain
const BLOCK = 8, SEGMENTS = 4; // glints are looked for in squares of so many pixels; the arc of a piece is drawn with so many corners
// How far a spot shifts in the picture, in pixels, while the camera moves across the lens by its radius: nothing in the focus, one way behind it, the other way before it.
const SHIFT = /* glsl */`uniform highp sampler2D tDepth; uniform vec2 uDz; uniform vec3 uLens; float shift(ivec2 p) { return uLens.x * (uLens.y - (texelFetch(tDepth, p, 0).r + uDz.y) / uDz.x); }`;
// Glints have been taken out of the picture and are drawn by themselves: what is left of a pixel
const LESS = /* glsl */`uniform sampler2D tLimit; vec3 less(vec3 c, ivec2 p) { return c * min(1.0, texelFetch(tLimit, p / ${BLOCK}, 0).r / max(lum(c), 1e-6)); }`;
export class Lens {
  constructor(engine) {
    this.e = engine; const { tDepth, uDz } = engine.view, u = this.u = { tDepth, uDz, uLens: { value: new THREE.Vector3() }, tLimit: { value: null }, tGlint: { value: null } };
    // A bright point much smaller than its disc: the sun in a drop, a lamp. It floats before or behind what lies around it, so its light cannot be found by looking about from there. In each square of the picture whatever is far brighter than its surroundings is added up, if one would see the disc it makes.
    // o0: that light (last number: 1, or 0 for nothing). o1: how bright what is left may be, how far the glint shifts, and where in the square its middle lies
    this.pGlint = new Pass(`${SHIFT} layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform sampler2D tIn; void main() {
      ivec2 q = ivec2(gl_FragCoord.xy) * ${BLOCK}, last = textureSize(tIn, 0) - 1, at = q; float part[4] = float[4](0.0, 0.0, 0.0, 0.0), best = 0.0; vec3 all = vec3(0.0); o0 = vec4(0.0); o1 = vec4(1.0e9, 0.0, 0.0, 1.0);
      for (int i = 0; i < ${BLOCK * BLOCK}; i++) { ivec2 d = ivec2(i % ${BLOCK}, i / ${BLOCK}), p = min(q + d, last); float l = min(lum(max(texelFetch(tIn, p, 0).rgb, vec3(0.0))), 6.0e4); if (d.y == 0 && d.x < ${BLOCK - 1}) part[0] += l; else if (d.x == ${BLOCK - 1} && d.y < ${BLOCK - 1}) part[1] += l; else if (d.y == ${BLOCK - 1} && d.x > 0) part[2] += l; else if (d.x == 0) part[3] += l; if (l > best) { best = l; at = p; } }
      vec2 mid = vec2(0.0); float calm = min(min(part[0], part[1]), min(part[2], part[3])) / ${BLOCK - 1}.0 + 1e-6, k = shift(at), most = calm * 6.0; if (best < most * 2.0 || abs(k) * uLens.z < 1.2) return; // calm: the surroundings without the glint, from the four sides of the square: it never lies on all of them
      for (int i = 0; i < ${BLOCK * BLOCK}; i++) { vec3 c = min(max(texelFetch(tIn, min(q + ivec2(i % ${BLOCK}, i / ${BLOCK}), last), 0).rgb, vec3(0.0)), vec3(6.0e4)); c *= max(0.0, 1.0 - most / max(lum(c), 1e-6)); all += c; mid += lum(c) * (vec2(i % ${BLOCK}, i / ${BLOCK}) + 0.5); }
      if (lum(all) < 0.02 * calm * PI * k * k) return; o0 = vec4(all, 1.0); o1 = vec4(most, k, mid / max(lum(all), 1e-6)); }`, { ...u, tIn: { value: null } }, { name: 'lens-glints' });
    // The moment at half its size and in ever smaller copies. What lies behind the focus is kept apart from the rest, or a blurred background would take colour from the sharp thing before it.
    this.pHalf = new Pass(`${SHIFT}${LESS} layout(location = 0) out vec4 o0; layout(location = 1) out vec4 o1; uniform sampler2D tIn; void main() { ivec2 q = ivec2(gl_FragCoord.xy) * 2, last = textureSize(tIn, 0) - 1; vec4 far = vec4(0.0); vec3 all = vec3(0.0); for (int i = 0; i < 4; i++) { ivec2 p = min(q + ivec2(i & 1, i >> 1), last); vec3 c = less(min(max(texelFetch(tIn, p, 0).rgb, vec3(0.0)), vec3(6.0e4)), p); all += c; far += vec4(c, 1.0) * sat(shift(p) * uLens.z * 2.0 - 0.5); } o0 = far * 0.25; o1 = vec4(all * 0.25, 1.0); }`, { ...u, tIn: { value: null } }, { name: 'lens-half' });
    this.pSpread = new Pass(`${SHIFT}${LESS} in vec2 vUv; out vec4 o; uniform sampler2D tNew, tRaw, tFar, tAll; uniform vec3 uTo[${SIDE * SIDE}]; // uTo: from the middle of the piece of the lens to the places in it, and how far that is
      void main() {
        ivec2 P = ivec2(gl_FragCoord.xy); vec3 c = max(texelFetch(tNew, P, 0).rgb, vec3(0.0)); vec2 size = vec2(textureSize(tNew, 0)); float k = shift(P), wide = abs(k) * uLens.z; o = vec4(c, 1.0); if (wide < 0.7) return; // wide: how many pixels the piece of the lens is across for this spot
        c = less(c, P); float gap = wide / ${SIDE}.0, lod = log2(gap) + 0.25; vec4 s = vec4(0.0);
        for (int i = 0; i < ${SIDE * SIDE}; i++) {
          vec2 q = gl_FragCoord.xy - uTo[i].xy * k; if (min(q.x, q.y) < 0.0 || q.x >= size.x || q.y >= size.y) continue; float kq = shift(ivec2(q)), w = 1.0;
          if (k > 0.0) w = kq > k * 0.9 ? 1.0 : kq * uLens.z < 0.5 ? 0.0 : step(uTo[i].z * k, kq * uLens.z * 0.75) * min(k * k / (kq * kq), 4.0); // something nearer than this spot: only as far as its own blur reaches
          s += gap < 2.0 ? vec4(less(max(texelFetch(tRaw, ivec2(q), 0).rgb, vec3(0.0)), ivec2(q)), 1.0) * w : (k > 0.0 ? textureLod(tFar, q / size, lod - 1.0) : textureLod(tAll, q / size, lod - 1.0)) * w;
        }
        if (s.a > 1e-3) c = mix(c, s.rgb / s.a, sat(wide / 0.7 - 1.0)); o = vec4(min(c, vec3(6.0e4)), 1.0);
      }`, { ...u, tNew: { value: null }, tRaw: { value: null }, tFar: { value: null }, tAll: { value: null }, uTo: { value: Array.from({ length: SIDE * SIDE }, () => new THREE.Vector3()) } }, { name: 'lens' });
    // Each glint in the shape of the piece of the lens, over all that lies as far away or farther. Where two pieces meet both fade over a few pixels: a glint is only known to the pixel, and a hard edge would leave a line. The rim of the lens itself stays sharp.
    const g = this.shape = new THREE.InstancedBufferGeometry(), at = [], ix = []; for (let i = 0; i <= SEGMENTS; i++) at.push(i / SEGMENTS, 0, 0, i / SEGMENTS, 1, 0); for (let i = 0; i < SEGMENTS; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e9);
    const D = this.uDisc = { ...u, uPiece: { value: new THREE.Vector4() }, uMid: { value: new THREE.Vector2() }, uSize: { value: new THREE.Vector4() } };
    this.discs = new THREE.RawShaderMaterial({ name: 'lens-discs', glslVersion: THREE.GLSL3, uniforms: D, depthTest: false, depthWrite: false, transparent: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation,
      vertexShader: `precision highp float; precision highp int; uniform sampler2D tGlint, tLimit; uniform vec4 uPiece, uSize; uniform vec2 uMid; uniform vec3 uLens; in vec3 position; flat out vec3 vLight, vAt; flat out float vSoft; void main() {
        ivec2 b = ivec2(gl_InstanceID % int(uSize.z), gl_InstanceID / int(uSize.z)); vec4 c = texelFetch(tGlint, b, 0); if (c.a < 0.5) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; } vec4 g = texelFetch(tLimit, b, 0); float k = g.g, px = 1.0 / abs(k); vSoft = clamp(abs(k) * uLens.z * 0.35, 1.0, 14.0);
        vLight = c.rgb * uSize.w / (k * k); vAt = vec3(vec2(b * ${BLOCK}) + g.ba, k); px *= max(1.0, vSoft * 0.6); float half_ = (uPiece.w - uPiece.z) * 0.5, r = position.y > 0.5 ? (uPiece.y + px) / cos(half_ / ${SEGMENTS}.0) : max(0.0, uPiece.x - px), t = mix(uPiece.z, uPiece.w, position.x) + (position.x - 0.5) * min(1.5, 2.0 * px / max(r, 0.02));
        gl_Position = vec4((vAt.xy + (r * vec2(cos(t), sin(t)) - uMid) * k) / uSize.xy * 2.0 - 1.0, 0.0, 1.0); }`,
      fragmentShader: `precision highp float; precision highp int; ${SHIFT} uniform vec4 uPiece; uniform vec2 uMid; flat in vec3 vLight, vAt; flat in float vSoft; out vec4 o; void main() {
        float k = vAt.z, kp = shift(ivec2(gl_FragCoord.xy)); if (kp < k - 0.1 * abs(k)) discard; vec2 e = (gl_FragCoord.xy - vAt.xy) / k + uMid; float r = length(e), px = abs(k), t = atan(e.y, e.x) - (uPiece.z + uPiece.w) * 0.5, half_ = (uPiece.w - uPiece.z) * 0.5; t = abs(t - 6.2831853 * round(t / 6.2831853));
        float w = clamp((uPiece.y - r) * px / (uPiece.y > 0.999 ? 1.0 : vSoft) + 0.5, 0.0, 1.0) * (uPiece.x > 0.0 ? clamp((r - uPiece.x) * px / vSoft + 0.5, 0.0, 1.0) : 1.0), arc = r * px; if (half_ < 3.14) w *= clamp((half_ - t) * arc / min(vSoft, max(half_ * arc * 1.8, 1e-3)) + 0.5, 0.0, 1.0); o = vec4(vLight * w, 0.0); }` });
    this.scene = new THREE.Scene(); const m = new THREE.Mesh(g, this.discs); m.frustumCulled = false; m.matrixAutoUpdate = this.scene.matrixWorldAutoUpdate = false; this.scene.add(m);
  }
  ready() { return linked(this.e.r, this.pGlint, this.pHalf, this.pSpread, this); }
  // now: the moment as it would be added, raw: the same before its edges were smoothed, which takes the strength out of small bright points. lens: { wide, focus }, piece: one of the n of pieces(n). -> what to add
  draw(r, now, raw, lens, piece, n) {
    const { width: w, height: h } = now, L = this.u.uLens.value; L.set(lens.wide / 2 * this.e.view.uProj.value.y * h / 2, 1 / lens.focus, Math.sqrt(Math.PI / n)); if (L.x * L.y * L.z < 0.5) return now; // the blur of what is infinitely far away; nearer things are sharp as well unless they almost touch the lens
    const bw = Math.ceil(w / BLOCK), bh = Math.ceil(h / BLOCK); if (this.out?.width !== w || this.out.height !== h) { this.free(); this.out = rt(w, h); this.half = rt(Math.ceil(w / 2), Math.ceil(h / 2), { mips: true, count: 2 }); this.found = rt(bw, bh, { type: THREE.FloatType, filter: THREE.NearestFilter, count: 2 }); }
    this.pGlint.uniforms.tIn.value = this.pHalf.uniforms.tIn.value = raw.texture; [this.u.tGlint.value, this.u.tLimit.value] = this.found.textures; this.pGlint.render(r, this.found); this.pHalf.render(r, this.half);
    const u = this.pSpread.uniforms; u.tNew.value = now.texture; u.tRaw.value = raw.texture; [u.tFar.value, u.tAll.value] = this.half.textures; const [a, b, from, to] = piece.of; u.uTo.value.forEach((v, i) => { const r = Math.sqrt(a * a + (b * b - a * a) * (i % SIDE + 0.5) / SIDE), t = from + (to - from) * (Math.floor(i / SIDE) + 0.5) / SIDE, x = r * Math.cos(t) - piece.x, y = r * Math.sin(t) - piece.y; v.set(x, y, Math.hypot(x, y)); }); this.pSpread.render(r, this.out);
    const d = this.uDisc; d.uPiece.value.set(a, b, from, to); d.uMid.value.set(piece.x, piece.y); d.uSize.value.set(w, h, bw, n / Math.PI); this.shape.instanceCount = bw * bh; r.render(this.scene, Pass.camera); return this.out;
  }
  free() { for (const t of [this.out, this.half, this.found]) t?.dispose(); this.out = this.half = this.found = null; }
  dispose() { this.free(); this.shape.dispose(); this.discs.dispose(); for (const p of [this.pGlint, this.pHalf, this.pSpread]) { Pass.all.delete(p); p.material.dispose(); } }
}
