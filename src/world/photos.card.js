// Packs a large picture into the graphics card's own block format on the card itself, but in a corner of its own and one tile at a time, so that the page goes on drawing undisturbed.
//   in: { bitmap } begins a picture, { next: true } asks for its next piece      out: { ready } once, then for every piece { parts: [{ l, x, y, w, h, data }], last } (l: which size, 0 the full one), or { error }
// Every tile gives its share of the two largest sizes and leaves a copy at a quarter of the size; from these the last piece makes all the smaller ones.
import { LINE } from '../engine/blocks.js';
const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' }), T2 = 0x0DE1, TILE = 1024, SMALL = 1536;
const FRAG = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tSrc; uniform ivec3 uAt; uniform ivec2 uTop; out uvec4 o; // uAt: corner in the target, which size; uTop: last pixel
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
void main() {
  ivec2 q = (ivec2(gl_FragCoord.xy) - uAt.xy) * 4; vec4 A[16], m = vec4(0.0); for (int i = 0; i < 16; i++) { A[i] = vec4(floor(enc(clamp(texelFetch(tSrc, min(q + ivec2(i & 3, i >> 2), uTop), uAt.z).rgb, 0.0, 1.0)) * 255.0 + 0.5), 255.0); m += A[i]; } m /= 16.0;
  ${LINE}
}`, VERT = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const frame = (t, l = 0) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, l); return f; }, texture = (F, w, h, n, filter = gl.LINEAR_MIPMAP_LINEAR) => { const t = gl.createTexture(); gl.bindTexture(T2, t); gl.texStorage2D(T2, n, F, w, h); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, filter === gl.NEAREST ? filter : gl.LINEAR); return t; }, sizes = (w, h) => Math.floor(Math.log2(Math.max(w, h))) + 1;
let prog, at, top, tile, tileF, out, outF, job = null;
// Packs regions [{ l, x, y, w, h, lod }] of the bound picture side by side in the target and fetches them without waiting for the card.
function pack(list, last) {
  gl.useProgram(prog); gl.bindFramebuffer(gl.FRAMEBUFFER, outF); let row = 0, bytes = 0; for (const p of list) { p.bw = Math.ceil(p.w / 4); p.bh = Math.ceil(p.h / 4); gl.viewport(0, row, p.bw, p.bh); gl.uniform3i(at, 0, row, p.lod); gl.uniform2i(top, p.w - 1, p.h - 1); gl.drawArrays(gl.TRIANGLES, 0, 3); p.row = row; p.o = bytes; row += p.bh; bytes += p.bw * p.bh * 16; }
  const B = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ); for (const p of list) gl.readPixels(0, p.row, p.bw, p.bh, gl.RGBA_INTEGER, gl.UNSIGNED_INT, p.o); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const F = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  const look = () => { if (gl.clientWaitSync(F, 0, 0) === gl.TIMEOUT_EXPIRED) { setTimeout(look, 1); return; } gl.deleteSync(F); const a = new Uint8Array(bytes); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(B); self.postMessage({ parts: list.map(({ l, x, y, w, h, o, bw, bh }) => ({ l, x, y, w, h, data: a.subarray(o, o + bw * bh * 16) })), last }, [a.buffer]); }; setTimeout(look, 0);
}
async function next() {
  const { b, W, H, small, smallF } = job, k = job.k++, across = Math.ceil(W / TILE), down = Math.ceil(H / TILE); if (k < across * down) {
    const x = k % across * TILE, y = Math.floor(k / across) * TILE, w = Math.min(TILE, W - x), h = Math.min(TILE, H - y), t = await createImageBitmap(b, x, y, w, h, { colorSpaceConversion: 'none' });
    gl.bindTexture(T2, tile); gl.texSubImage2D(T2, 0, 0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, t); t.close(); gl.generateMipmap(T2); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, tileF); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, smallF); gl.blitFramebuffer(0, 0, w / 4, h / 4, x / 4, y / 4, (x + w) / 4, (y + h) / 4, gl.COLOR_BUFFER_BIT, gl.NEAREST); pack([{ l: 0, lod: 0, x, y, w, h }, { l: 1, lod: 1, x: x / 2, y: y / 2, w: w / 2, h: h / 2 }], false); return;
  }
  b.close(); gl.bindTexture(T2, small); gl.generateMipmap(T2); pack(Array.from({ length: sizes(W / 4, H / 4) }, (_, i) => ({ l: i + 2, lod: i, x: 0, y: 0, w: Math.max(1, W / 4 >> i), h: Math.max(1, H / 4 >> i) })), true); gl.deleteFramebuffer(smallF); gl.deleteTexture(small); job = null;
}
self.onmessage = async ({ data: { bitmap: b } }) => { try { if (b) { const W = b.width, H = b.height; if (W % 4 || H % 4 || W > SMALL * 4 || H > SMALL * 4) throw new Error(`a picture of ${W} x ${H} cannot be packed`); const small = texture(gl.SRGB8_ALPHA8, W / 4, H / 4, sizes(W / 4, H / 4)); job = { b, W, H, k: 0, small, smallF: frame(small) }; } await next(); } catch (e) { self.postMessage({ error: String(e) }); } };
try {
  if (!gl) throw new Error('no graphics off the page'); gl.disable(gl.DITHER); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.bindVertexArray(gl.createVertexArray()); prog = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) { const h = gl.createShader(k); gl.shaderSource(h, s); gl.compileShader(h); gl.attachShader(prog, h); } gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'packing program');
  at = gl.getUniformLocation(prog, 'uAt'); top = gl.getUniformLocation(prog, 'uTop'); tile = texture(gl.SRGB8_ALPHA8, TILE, TILE, 3); tileF = frame(tile, 2); out = texture(gl.RGBA32UI, SMALL / 4, SMALL / 2 + 16, 1, gl.NEAREST); outF = frame(out); self.postMessage({ ready: true });
} catch (e) { self.postMessage({ ready: false, error: String(e) }); }
