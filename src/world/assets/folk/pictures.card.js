// Does what pictures.worker.js does, on the graphics card: for loading, when hundreds of pictures are wanted at once. The other one is slower, but never keeps the card from drawing.
//   in: { job, list: [bytes, ...], kind: 'rgb' | 'rgba' | 'xy' }, pictures of one size   out: { ready } once, then { job, size, levels: [Uint8Array, ...] }, each size of all pictures in a row, or { job, error }
// A picture goes up as it is and the card makes its smaller sizes. One draw then packs all sizes, one pixel for every block of 4 x 4, each size in rows of its own, so that they come back as unbroken runs of blocks.
import { LINE, packPrograms } from '../../../engine/blocks.js';
const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { antialias: false, depth: false, powerPreference: 'high-performance' }), T2 = 0x0DE1;
const HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; uniform sampler2D tSrc; uniform ivec3 uAt; // first row of this picture, blocks across, number of sizes
layout(location = 0) out uvec4 o; ivec2 q; int lod, side;
void place() { ivec2 p = ivec2(gl_FragCoord.xy); int W = uAt.y, row = p.y - uAt.x, b = W; lod = 0; for (int k = 0; k < 16; k++) { int n = (b * b + W - 1) / W; if (row < n) break; row -= n; lod++; b = max(1, b >> 1); } int i = row * W + p.x; if (lod >= uAt.z || i >= b * b) discard; q = ivec2(i % b, i / b) * 4; side = (W * 4) >> lod; }
`;
// Four numbers per pixel.
const COLOUR = HEAD + `uniform int uSoft;
vec3 enc(vec3 c) { return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-6)), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, c)); }
vec4 mean; vec4 px(int i) { vec4 c = texelFetch(tSrc, min(q + ivec2(i & 3, i >> 2), ivec2(side - 1)), lod); if (uSoft == 1) { float a = c.a; c.rgb = mix(mean.rgb, a > 0.0 ? c.rgb / a : mean.rgb, min(1.0, a * 2.8333)); } return vec4(floor(enc(clamp(c.rgb, 0.0, 1.0)) * 255.0 + 0.5), floor(c.a * 255.0 + 0.5)); } // what lies under clear parts takes the average colour, so that it does not bleed into the edges
void main() {
  place(); if (uSoft == 1) { mean = texelFetch(tSrc, ivec2(0), uAt.z - 1); mean.rgb /= max(mean.a, 1e-4); } vec4 A[16], m = vec4(0.0); for (int i = 0; i < 16; i++) { A[i] = px(i); m += A[i]; } m /= 16.0;
  ${LINE}
}`;
// Two numbers per pixel, each with two ends and six steps between (BC5). They arrive as two grey pictures, one below the other.
const PLAIN = HEAD + `uvec2 half5(int down) { float A[16], lo = 255.0, hi = 0.0; for (int i = 0; i < 16; i++) { A[i] = floor(texelFetch(tSrc, min(q + ivec2(i & 3, i >> 2), ivec2(side - 1)) + ivec2(0, down), lod).r * 255.0 + 0.5); lo = min(lo, A[i]); hi = max(hi, A[i]); } uint a = 0u, b = 0u; if (hi > lo) { float k = 7.0 / (hi - lo); for (int i = 0; i < 16; i++) { uint t = uint((hi - A[i]) * k + 0.5), s = t == 0u ? 0u : t == 7u ? 1u : t + 1u; if (i < 8) a |= s << (i * 3); else b |= s << ((i - 8) * 3); } } return uvec2(uint(hi) | uint(lo) << 8 | (a & 65535u) << 16, a >> 16 | b << 8); }
void main() { place(); o = uvec4(half5(0), half5(side)); }`;
const SOFT = `#version 300 es
precision highp float; uniform sampler2D tSrc; out vec4 o; void main() { vec4 c = texelFetch(tSrc, ivec2(gl_FragCoord.xy), 0); o = vec4(c.rgb * c.a, c.a); }`, VERT = `#version 300 es
void main() { gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0.0, 1.0); }`;
const program = p => ({ p, at: gl.getUniformLocation(p, 'uAt'), soft: gl.getUniformLocation(p, 'uSoft') });
const texture = (F, w, h, n) => { const t = gl.createTexture(); gl.bindTexture(T2, t); gl.texStorage2D(T2, n, F, w, h); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.LINEAR); return t; }, frame = t => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, T2, t, 0); return f; };
let colour, plain, soft; const sets = new Map();
// Room for a few pictures of one size at a time.
const setOf = S => { let s = sets.get(S); if (s) return s; const W = S / 4, n = Math.log2(S) + 1, rows = []; let r = 0; for (let l = 0, b = W; l < n; l++, b = Math.max(1, b >> 1)) { rows.push([r, b * b]); r += Math.ceil(b * b / W); } const few = S > 512 ? 1 : 24, t = texture(gl.RGBA32UI, W, r * few, 1); gl.texParameteri(T2, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(T2, gl.TEXTURE_MAG_FILTER, gl.NEAREST); s = { S, W, n, rows, high: r, few, out: frame(t) }; sets.set(S, s); return s; };
const keep = (s, k, make) => s[k] ??= make();
function pack({ job, kind, list }) {
  const S = list[0].width, s = setOf(S), { W, n, high } = s, N = list.length; if (N > s.few || list.some(b => b.width !== S)) throw new Error(`cannot pack ${N} pictures of ${list.map(b => b.width)}`); list.forEach((b, i) => {
    let t; gl.activeTexture(gl.TEXTURE0); if (kind === 'xy') t = keep(s, 'pair', () => texture(gl.RGBA8, S, S * 2, n + 1)); else t = keep(s, 'one', () => texture(gl.SRGB8_ALPHA8, S, S, n)); gl.bindTexture(T2, t); gl.texSubImage2D(T2, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close();
    if (kind === 'rgba') { const f = keep(s, 'softT', () => texture(gl.RGBA16F, S, S, n)); gl.bindFramebuffer(gl.FRAMEBUFFER, keep(s, 'softF', () => frame(f))); gl.viewport(0, 0, S, S); gl.disable(gl.SCISSOR_TEST); gl.useProgram(soft.p); gl.bindTexture(T2, t); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindTexture(T2, f); } gl.generateMipmap(T2);
    const p = kind === 'xy' ? plain : colour; gl.bindFramebuffer(gl.FRAMEBUFFER, s.out); gl.viewport(0, 0, W, high * s.few); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, i * high, W, high); gl.useProgram(p.p); gl.uniform3i(p.at, i * high, W, n); if (p.soft) gl.uniform1i(p.soft, kind === 'rgba' ? 1 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); });
  const bytes = W * high * N * 16, B = gl.createBuffer(); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.bufferData(gl.PIXEL_PACK_BUFFER, bytes, gl.STREAM_READ); gl.bindFramebuffer(gl.FRAMEBUFFER, s.out); gl.readPixels(0, 0, W, high * N, gl.RGBA_INTEGER, gl.UNSIGNED_INT, 0); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); const F = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
  const look = () => { const q = gl.clientWaitSync(F, 0, 0); if (q === gl.TIMEOUT_EXPIRED) { setTimeout(look, 1); return; } gl.deleteSync(F); const a = new Uint8Array(bytes); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, B); gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, a); gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null); gl.deleteBuffer(B); const levels = s.rows.map(([r, m]) => { if (N === 1) return a.subarray(r * W * 16, (r * W + m) * 16); const o = new Uint8Array(m * 16 * N); for (let i = 0; i < N; i++) { const f = (i * high + r) * W * 16; o.set(a.subarray(f, f + m * 16), i * m * 16); } return o; }); self.postMessage({ job, size: S, levels }, N === 1 ? [a.buffer] : levels.map(l => l.buffer)); }; setTimeout(look, 0);
}
self.onmessage = async ({ data: { job, list, kind } }) => { try { pack({ job, kind, list: await Promise.all(list.map(bytes => createImageBitmap(new Blob([bytes], { type: bytes[4] === 0x66 && bytes[5] === 0x74 ? 'image/avif' : 'image/webp' }), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }))) }); } catch (e) { self.postMessage({ job, error: String(e) }); } };
try { if (!gl) throw new Error('no graphics off the page'); if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) throw new Error('no float targets'); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.disable(gl.DITHER); gl.disable(gl.BLEND); gl.bindVertexArray(gl.createVertexArray()); [colour, plain, soft] = (await packPrograms(gl, VERT, COLOUR, PLAIN, SOFT)).map(program); self.postMessage({ ready: true }); } catch (e) { self.postMessage({ ready: false, error: String(e) }); }
