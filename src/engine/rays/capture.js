// Every triangle of the city as it is really drawn, from the card itself: all the ways in which corners find their place (copies, skins, wind, leaves set up in the vertex shader) stay where they are written.
// three.js draws the scenes as always, with a camera that looks straight down on a box; whatever it is about to draw is caught at the last moment and sent through the same vertex shader once more, as points whose places the card writes down (transform feedback). gl_Position then is the place in the box.
// WebGL allows that only for corners in the order of their numbers, so the numbers of the triangles are read once from the card and put to them here.
import * as THREE from 'three';

const TAG = 'uCaught', { abs, max, min } = Math;
export const RINGS = 256; // in so many steps the box may become smaller
// Between two levels of detail both are drawn, each in its share of the pixels (fadeOf in engine/batch.js). Here only the one that shows more of itself counts, or the walls of one would lie inside the other.
const FADE = 'float fadeOf(uint e) { return float(int(e >> 20) - 2047) / 2047.0; }';
export const settled = s => !s.includes(FADE) ? s : s.replace(FADE, () => 'float gFade = 1.0; float fadeOf(uint e) { return gFade = float(int(e >> 20) - 2047) / 2047.0; }').replace(/\bvoid\s+main\s*\(\s*\)/g, 'void main0()') + '\nvoid main() { main0(); if (gFade < 0.5 && (gFade > 0.0 || gFade <= -0.5)) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); }\n';
export class Capture {
  constructor(r, room = 1 << 24) { Object.assign(this, { r, gl: r.getContext(), twins: new Map(), parts: new WeakMap(), room, used: 0, list: [], skipped: new Map() }); }

  // A program of the same vertex shader that writes gl_Position down. Attributes keep their places, so what three.js has bound fits it.
  twin(P) {
    let t = this.twins.get(P); if (t !== undefined) return t; const gl = this.gl, v = gl.getAttachedShaders(P).find(s => gl.getShaderParameter(s, gl.SHADER_TYPE) === gl.VERTEX_SHADER); let src = settled(gl.getShaderSource(v));
    const at = Math.max(src.indexOf('\n') + 1, ...[...src.matchAll(/^\s*#extension[^\n]*\n/gm)].map(m => m.index + m[0].length)); src = src.slice(0, at) + `uniform highp int ${TAG};\n` + src.slice(at).replace(/\bgl_DrawID\b/g, TAG);
    const make = (kind, s) => { const o = gl.createShader(kind); gl.shaderSource(o, s); gl.compileShader(o); return o; }, T = gl.createProgram(), a = make(gl.VERTEX_SHADER, src), b = make(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; void main() {}'); gl.attachShader(T, a); gl.attachShader(T, b);
    for (let i = 0, n = gl.getProgramParameter(P, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const { name } = gl.getActiveAttrib(P, i), l = gl.getAttribLocation(P, name); if (l >= 0) gl.bindAttribLocation(T, l, name); }
    const names = /\bflat out (?:highp )?int vMat;/.test(src) ? Object.fromEntries([...src.matchAll(/\bconst int (\w+) = (\d+);/g)].map(m => [m[1], +m[2]])) : null; // houses and rooms say for each corner what it is made of
    gl.transformFeedbackVaryings(T, names ? ['gl_Position', 'vMat'] : ['gl_Position'], gl.INTERLEAVED_ATTRIBS); gl.linkProgram(T);
    if (!gl.getProgramParameter(T, gl.LINK_STATUS)) { console.warn('[rays] no twin for', this.what, gl.getProgramInfoLog(T), gl.getShaderInfoLog(a)); this.twins.set(P, null); return null; }
    gl.deleteShader(a); gl.deleteShader(b); t = { T, draw: gl.getUniformLocation(T, TAG), set: [], names, wide: names ? 5 : 4 };
    for (let i = 0, n = gl.getProgramParameter(T, gl.ACTIVE_UNIFORMS); i < n; i++) { const u = gl.getActiveUniform(T, i); if (u.name === TAG || u.name.startsWith('gl_')) continue; for (let k = 0; k < u.size; k++) { const name = u.size > 1 ? u.name.replace(/\[0\]$/, '') + `[${k}]` : u.name, from = gl.getUniformLocation(P, name), to = gl.getUniformLocation(T, name); if (from && to) t.set.push([from, to, u.type]); } }
    this.twins.set(P, t); return t;
  }
  copy(P, t) {
    const gl = this.gl; for (const [from, to, type] of t.set) { const v = gl.getUniform(P, from);
      switch (type) { case gl.FLOAT: gl.uniform1f(to, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(to, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(to, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(to, v); break; case gl.FLOAT_MAT3: gl.uniformMatrix3fv(to, false, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(to, false, v); break;
        case gl.INT_VEC2: gl.uniform2iv(to, v); break; case gl.INT_VEC3: gl.uniform3iv(to, v); break; case gl.INT_VEC4: gl.uniform4iv(to, v); break; case gl.UNSIGNED_INT: gl.uniform1ui(to, v); break; case gl.UNSIGNED_INT_VEC2: gl.uniform2uiv(to, v); break; case gl.UNSIGNED_INT_VEC4: gl.uniform4uiv(to, v); break; default: gl.uniform1i(to, v); } }
  }
  // The corners a stretch of the index buffer names: from which to which, and its triangles counted from there.
  part(buffer, type, at, count) {
    let m = this.parts.get(buffer); if (!m) this.parts.set(buffer, m = new Map()); const key = at + ' ' + count; let p = m.get(key); if (p) return p; const gl = this.gl, A = new (type === gl.UNSIGNED_INT ? Uint32Array : type === gl.UNSIGNED_SHORT ? Uint16Array : Uint8Array)(count); gl.getBufferSubData(gl.ELEMENT_ARRAY_BUFFER, at, A);
    let lo = Infinity, hi = -1; for (let i = 0; i < count; i++) { const v = A[i]; if (v < lo) lo = v; if (v > hi) hi = v; } const ix = hi - lo < 65536 ? new Uint16Array(count) : new Uint32Array(count); for (let i = 0; i < count; i++) ix[i] = A[i] - lo; m.set(key, p = { first: lo, n: hi - lo + 1, ix }); return p;
  }
  caught(mode, type, starts, counts, copies, n, flat) {
    const gl = this.gl, how = this.sort?.(this.what, this.mesh) ?? {}; if (how.skip || mode !== gl.TRIANGLES) { if (mode !== gl.TRIANGLES) this.skipped.set(this.what, 'lines'); return; } const P = gl.getParameter(gl.CURRENT_PROGRAM), t = this.twin(P); if (!t) return;
    const ib = flat ? null : gl.getParameter(gl.ELEMENT_ARRAY_BUFFER_BINDING), jobs = []; for (let i = 0; i < n; i++) { const c = copies ? copies[i] : 1; if (c > 0 && counts[i] > 0) jobs.push([i, c, flat ? { first: starts[i], n: counts[i], ix: null } : this.part(ib, type, starts[i], counts[i])]); } if (!jobs.length) return;
    gl.useProgram(t.T); this.copy(P, t); const wide = t.wide, tell = t.names && how.tell ? new Map(Object.entries(how.tell).map(([k, v]) => [t.names[k], v])) : null;
    for (const [i, c, p] of jobs) { const need = p.n * c * wide; if (this.used + need > this.room) { this.empty(); if (need > this.room) { this.room = need; gl.deleteBuffer(this.buf); this.buf = null; } } this.open();
      gl.uniform1i(t.draw, i); gl.bindBufferRange(gl.TRANSFORM_FEEDBACK_BUFFER, 0, this.buf, this.used * 4, need * 4); gl.beginTransformFeedback(gl.POINTS); gl.drawArraysInstanced(gl.POINTS, p.first, p.n, c); gl.endTransformFeedback(); this.list.push([this.used, p, c, how, wide, tell]); this.used += need; }
    this.close(); gl.useProgram(P);
  }
  open() { const gl = this.gl; if (this.on) return; this.tf ??= gl.createTransformFeedback(); if (!this.buf) { this.buf = gl.createBuffer(); gl.bindBuffer(gl.COPY_WRITE_BUFFER, this.buf); gl.bufferData(gl.COPY_WRITE_BUFFER, this.room * 4, gl.DYNAMIC_READ); gl.bindBuffer(gl.COPY_WRITE_BUFFER, null); } gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, this.tf); gl.enable(gl.RASTERIZER_DISCARD); this.on = true; }
  close() { const gl = this.gl; if (!this.on) return; gl.bindBufferBase(gl.TRANSFORM_FEEDBACK_BUFFER, 0, null); gl.bindBuffer(gl.TRANSFORM_FEEDBACK_BUFFER, null); gl.bindTransformFeedback(gl.TRANSFORM_FEEDBACK, null); gl.disable(gl.RASTERIZER_DISCARD); this.on = false; }
  // What the card has written down becomes triangles: nine numbers each, counted from the middle of the box.
  empty() {
    const gl = this.gl; this.close(); if (!this.used) return; const F = this.read && this.read.length >= this.used ? this.read : this.read = new Float32Array(Math.max(this.used, 1 << 20)), W = new Int32Array(F.buffer); gl.bindBuffer(gl.COPY_READ_BUFFER, this.buf); gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, F, 0, this.used); gl.bindBuffer(gl.COPY_READ_BUFFER, null); const [hx, hy, hz] = this.half, E = this.cam.projectionMatrix.elements, kz = 1 / E[10], oz = -E[14] / E[10], sz = kz / hz, mz = oz / hz; // depth may run the other way round (reversed), so it is taken back by the camera's own numbers
    for (const [at, p, copies, how, wide, tell] of this.list) { const ix = p.ix, n = ix ? ix.length : p.n, keep = how.keep, who = how.no ??= this.hows.push(how) - 1; this.hold(n / 3 * copies); const l = this.lim, R = this.rings;
      for (let c = 0; c < copies; c++) { const o = c * p.n; for (let i = 0; i + 2 < n; i += 3) {
        const a = at + (o + (ix ? ix[i] : i)) * wide, b = at + (o + (ix ? ix[i + 1] : i + 1)) * wide, d = at + (o + (ix ? ix[i + 2] : i + 2)) * wide, own = tell?.get(W[a + 4]); if (own < 0) continue; const ax = F[a], ay = F[a + 1], az = F[a + 2], bx = F[b], by = F[b + 1], bz = F[b + 2], cx = F[d], cy = F[d + 1], cz = F[d + 2];
        const m = min(max(abs(ax), abs(ay), abs(az * sz + mz)), max(abs(bx), abs(by), abs(bz * sz + mz)), max(abs(cx), abs(cy), abs(cz * sz + mz))); if (!(m < l)) { this.out++; continue; } // not in the box; whatever a shader drops it puts at (2, 2, 2)
        if (ax === 2 && ay === 2 || bx === 2 && by === 2 || cx === 2 && cy === 2) continue; const T = this.T, k = this.n * 9; T[k] = ax * hx; T[k + 1] = ay * hy; T[k + 2] = az * kz + oz; T[k + 3] = bx * hx; T[k + 4] = by * hy; T[k + 5] = bz * kz + oz; T[k + 6] = cx * hx; T[k + 7] = cy * hy; T[k + 8] = cz * kz + oz; if (keep && !keep((T[k] + T[k + 3] + T[k + 6]) / 3, (T[k + 1] + T[k + 4] + T[k + 7]) / 3, (T[k + 2] + T[k + 5] + T[k + 8]) / 3)) continue; R[m * RINGS | 0]++; this.who[this.n] = who; this.kind[this.n++] = own ?? how.kind ?? 0; } } if (this.n > this.most * 1.25) this.squeeze(); }
    this.list = []; this.used = 0;
  }
  hold(more) { if ((this.n + more) * 9 <= this.T.length) return; const n = Math.ceil((this.n + more) * 1.5) + 1000, T = new Float32Array(n * 9), K = new Uint16Array(n), W = new Uint16Array(n); T.set(this.T.subarray(0, this.n * 9)); K.set(this.kind.subarray(0, this.n)); W.set(this.who.subarray(0, this.n)); this.T = T; this.kind = K; this.who = W; }
  // More triangles than wanted: the box becomes as small as it has to be, and what lies outside it now is thrown away.
  squeeze() { const { T, kind, who, rings: R, half } = this; let b = 1, sum = R[0]; while (b < RINGS && sum + R[b] <= this.most) sum += R[b++]; if (b / RINGS >= this.lim) return; const l = this.lim = b / RINGS, w = half.map(v => 1 / v); let k = 0; for (let i = 0; i < this.n; i++) { const o = i * 9, far = c => max(abs(T[o + c] * w[0]), abs(T[o + c + 1] * w[1]), abs(T[o + c + 2] * w[2])); if (min(far(0), far(3), far(6)) >= l) continue; if (k < i) { T.copyWithin(k * 9, o, o + 9); kind[k] = kind[i]; who[k] = who[i]; } k++; } this.n = k; R.fill(0, b); }


  // draw(camera): renders whatever is wanted with the camera it is given. middle: of the box, half: half its size. sort(name, mesh): { skip, kind, keep(x, y, z), tell } for a material; tell: { LETTER: -1, SCREEN: 1 } gives parts of a house or a room a kind of their own by what they are made of, -1 leaves them out. What it returned is given back with n: how many triangles were kept. most: of triangles; the box becomes smaller until no more are in it, and its size comes back as half. eye: where the lens stands; what turns towards it or is finer near it does so from there.
  take({ middle, half, eye, fov = 45, sort, draw, most = Infinity }) {
    const r = this.r, gl = this.gl, ext = r.extensions.get('WEBGL_multi_draw'), cam = new THREE.OrthographicCamera(-half[0], half[0], half[1], -half[1], -half[2], half[2]); Object.assign(this, { half, sort, most, lim: 1, rings: new Uint32Array(RINGS), hows: [], T: new Float32Array(9 * 65536), kind: new Uint16Array(65536), who: new Uint16Array(65536), n: 0, out: 0 });
    // Right is east, up is up, and it looks north from the middle: a place of the city then is clip space times half, and nothing else. position only says where the lens is.
    cam.matrixWorld.makeTranslation(...middle); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix(); cam.matrixAutoUpdate = cam.matrixWorldAutoUpdate = false; cam.position.copy(eye); cam.fov = fov; cam.aspect = 1; this.cam = cam;
    const many = ext.multiDrawElementsWEBGL, direct = r.renderBufferDirect, target = this.target ??= new THREE.WebGLRenderTarget(1, 1), was = r.getRenderTarget();
    gl.drawElements = (m, c, t, at) => this.caught(m, t, [at], [c], null, 1); gl.drawElementsInstanced = (m, c, t, at, k) => this.caught(m, t, [at], [c], [k], 1); gl.drawArrays = (m, at, c) => this.caught(m, 0, [at], [c], null, 1, true); gl.drawArraysInstanced = function (m, at, c, k) { if (m === gl.POINTS) return Object.getPrototypeOf(gl).drawArraysInstanced.call(gl, m, at, c, k); self.caught(m, 0, [at], [c], [k], 1, true); }; const self = this;
    ext.multiDrawElementsWEBGL = (m, counts, a, t, starts, b, n) => this.caught(m, t, starts, counts, starts.copies ?? null, n);
    r.renderBufferDirect = (c, s, g, material, mesh, group) => { this.what = material.name; this.mesh = mesh; return direct.call(r, c, s, g, material, mesh, group); };
    try { r.setRenderTarget(target); draw(cam); this.empty(); } finally { this.close(); for (const k of ['drawElements', 'drawElementsInstanced', 'drawArrays', 'drawArraysInstanced']) delete gl[k]; ext.multiDrawElementsWEBGL = many; r.renderBufferDirect = direct; r.setRenderTarget(was); }
    if (this.n > most) this.squeeze(); const n = this.hows.map(() => 0); for (let i = 0; i < this.n; i++) n[this.who[i]]++; this.hows.forEach((h, i) => { h.n = n[i]; delete h.no; }); this.who = null;
    return { T: this.T, kind: this.kind, n: this.n, half: half.map(v => v * this.lim) };
  }
  dispose() { const gl = this.gl; for (const t of this.twins.values()) if (t) gl.deleteProgram(t.T); this.twins.clear(); if (this.buf) gl.deleteBuffer(this.buf); if (this.tf) gl.deleteTransformFeedback(this.tf); this.target?.dispose(); this.buf = this.tf = this.read = this.T = this.kind = null; }
}
