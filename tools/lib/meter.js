import * as THREE from 'three';
import { Pass, rt } from '/src/engine/common.js';
import { VIEW, GBUF } from '/src/engine/renderer.js';

// Finds what changes in the picture without having moved. Loaded into the running page by tools/zoomtest.mjs.
// Every frame is carried over into the next one with the help of depth, in both directions. A surface that should have been seen a frame ago but was not has popped in,
// one that should be seen now but is not has popped out, and one that is there in both frames but has another colour has jumped. What was merely hidden or has come into view at the edge does not count.
const TILE = 32, FAR = 1e6, REEL = 200;
export class Meter {
  constructor(sf, { frames = 1200, shots = 800, wide = 960 } = {}) {
    const e = this.e = sf.engine, X = this.X = e.exposure; Object.assign(this, { sf, frames, n: 0, log: [], shots, on: false }); this.size();
    this.pDist = new Pass(VIEW + `in vec2 vUv; out vec4 o; void main() { float d = texelFetch(tDepth, ivec2(gl_FragCoord.xy), 0).r; vec3 r = rayAt(vUv); float L = length(r), t = d <= 0.0 ? 0.0 : linZ(d) * L, w = r.y < -1e-4 && uCam.y > 1.0 ? (uCam.y - 0.95) * L / -r.y : 0.0; t = t > 0.0 && w > 0.0 ? min(t, w) : max(t, w); o = vec4(t > 0.0 ? t : ${FAR}.0, 0, 0, 1); }`, { ...e.view }, { name: 'meter-dist' });
    const N = 12, u = this.u = { ...e.view, ...e.g, tDist: { value: null }, tWas: { value: null }, tCur: { value: null }, tHist: { value: null }, tExp: { value: null }, uKey: X.uKey, uEV: X.uEV, uAuto: X.uAuto, uAt: { value: new THREE.Vector2() }, uTile: { value: TILE }, uWasRot: { value: new THREE.Matrix3() }, uWasCam: { value: new THREE.Vector3() }, uWasProj: { value: new THREE.Vector4() } };
    this.pTile = new Pass(VIEW + GBUF + /* glsl */`
      layout(location = 0) out vec4 o; layout(location = 1) out vec4 p; uniform sampler2D tDist, tWas, tCur, tHist, tExp; uniform vec4 uKey, uWasProj; uniform float uEV, uAuto; uniform vec2 uAt; uniform float uTile; uniform mat3 uWasRot; uniform vec3 uWasCam;
      vec2 into(vec3 P, vec3 c, mat3 R, vec4 pr) { vec3 q = transpose(R) * (P - c); if (q.z > -0.05) return vec2(-1.0); return (q.xy / -q.z * pr.xy - pr.zw) * 0.5 + 0.5; }
      vec3 dir(vec2 uv, mat3 R, vec4 pr) { return normalize(R * vec3((uv * 2.0 - 1.0 + pr.zw) / pr.xy, -1.0)); }
      bool within(vec2 h) { vec2 m = 2.0 / uRes; return h.x > m.x && h.y > m.y && h.x < 1.0 - m.x && h.y < 1.0 - m.y; }
      vec2 span(sampler2D t, vec2 h) { ivec2 q = ivec2(h * uRes); float a = 1e9, b = 0.0; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { float d = texelFetch(t, q + ivec2(x, y), 0).r; a = min(a, d); b = max(b, d); } return vec2(a, b); }
      void main() {
        float ev = uEV; if (uAuto > 0.5) { float m = texelFetch(tExp, ivec2(0), 0).r - uKey.x; ev += clamp(uKey.w - uKey.x - m * (m < 0.0 ? uKey.y : uKey.z), -5.0, 9.0); } float E = exp2(ev) * 1.35;
        #define SEE(c) pow((c) * E / ((c) * E + 0.45), vec3(0.4545))
        vec2 base = floor(gl_FragCoord.xy - uAt) * uTile; ivec2 lim = ivec2(uRes); float n = 0.0, fresh = 0.0, gone = 0.0, jump = 0.0, big = 0.0, at = 0.0, na = 0.0, kind = 0.0, dist = 0.0;
        for (int j = 0; j < ${N}; j++) for (int i = 0; i < ${N}; i++) {
          ivec2 q = ivec2(base + (vec2(i, j) + 0.5) * uTile / ${N}.0); if (q.x >= lim.x || q.y >= lim.y) continue; n += 1.0; vec2 uv = (vec2(q) + 0.5) / uRes; float d = texelFetch(tDist, q, 0).r; dist += log2(d); float bad = 0.0;
          if (d < 9e5) {
            vec3 P = uCam + dir(uv, mat3(uCamRot), uProj) * d; vec2 h = into(P, uWasCam, uWasRot, uWasProj);
            if (within(h)) { float want = distance(P, uWasCam); vec2 was = span(tWas, h);
              if (was.x > want * 1.02 + 0.12) { fresh += 1.0; bad = 1.0; }
              else if (was.y > want * 0.98 - 0.12 && (gAt(uv).x >> 24) != 5u) {
                vec2 a = uv - uProj.zw * 0.5, b = into(uCam + dir(uv, mat3(uCamRot), vec4(uProj.xy, 0.0, 0.0)) * d, uWasCam, uWasRot, vec4(uWasProj.xy, 0.0, 0.0)); vec3 mn = vec3(1e9), mx = vec3(-1e9);
                for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec3 c = SEE(max(textureLod(tCur, uv + vec2(x, y) / uRes, 0.0).rgb, vec3(0))); mn = min(mn, c); mx = max(mx, c); }
                vec3 z = SEE(max(textureLod(tHist, b, 0.0).rgb, vec3(0))), g = abs(z - clamp(z, mn, mx)); float v = max(g.r, max(g.g, g.b)); jump += v; if (v > 0.07) { big += 1.0; bad = 1.0; }
              } } }
          if (bad > 0.0) { at += log2(d); na += 1.0; kind = float(gAt(uv).x >> 24); }
          float w = texelFetch(tWas, q, 0).r; if (w < 9e5) { vec3 P = uWasCam + dir(uv, uWasRot, uWasProj) * w; vec2 h = into(P, uCam, mat3(uCamRot), uProj); if (within(h)) { float want = distance(P, uCam); if (span(tDist, h).x > want * 1.02 + 0.12) { gone += 1.0; at += log2(w); na += 1.0; } } }
        }
        o = vec4(fresh, gone, jump, big) / max(n, 1.0); p = vec4(na > 0.0 ? at / na : dist / max(n, 1.0), kind, dist / max(n, 1.0), n);
      }`, u, { name: 'meter-tile' });
    // The pictures themselves, at half size, for looking at what was found.
    const gl = this.gl = e.r.getContext(); this.pw = wide; this.ph = Math.round(wide * e.outH / e.outW); this.fbo = gl.createFramebuffer(); const old = gl.getParameter(gl.TEXTURE_BINDING_2D_ARRAY); this.films = Array.from({ length: Math.ceil(shots / REEL) }, () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D_ARRAY, t); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, this.pw, this.ph, REEL); return t; }); gl.bindTexture(gl.TEXTURE_2D_ARRAY, old); this.gone = gl.getError();
    const render = e.render; e.render = (dt, time) => { const first = e.first; render.call(e, dt, time); if (this.on) this.after(first); };
  }
  // Tiles are a fixed share of the picture, whatever resolution it is drawn at.
  size() { const e = this.e; this.W = e.w; this.H = e.h; this.nx = Math.ceil(e.outW / TILE); this.ny = Math.ceil(e.outH / TILE); this.dist?.forEach(t => t.dispose()); const f = { type: THREE.FloatType, filter: THREE.NearestFilter }; this.dist = [0, 1].map(() => rt(e.w, e.h, { ...f, format: THREE.RedFormat })); this.fresh = true; if (!this.atlas) { this.cols = Math.floor(4096 / this.nx); this.atlas = rt(this.cols * this.nx, Math.ceil(this.frames / this.cols) * this.ny, { ...f, count: 2 }); this.atlas.scissorTest = true; } }
  // plain: note only when each frame came, and leave the picture alone, so that the meter costs nothing.
  start() { this.n = 0; this.log = []; this.fresh = true; this.on = true; }
  after(first) {
    const e = this.e, r = e.r, v = e.view, u = this.u, i = this.n; if (i >= this.frames) { this.on = false; return; } const now = performance.now(), c = e.camera, resized = e.w !== this.W || e.h !== this.H; if (this.plain) { this.log.push({ t: now, ok: false, first, resized: false, scale: e.scale, p: c.position.toArray(), q: [0, 0, 0, 1], fov: c.fov, ...(this.note?.() ?? {}) }); this.n++; return; } if (resized) this.size();
    const cur = this.dist[i & 1], was = this.dist[(i + 1) & 1]; this.pDist.render(r, cur);
    const [x, y] = [i % this.cols * this.nx, Math.floor(i / this.cols) * this.ny]; this.atlas.viewport.set(x, y, this.nx, this.ny); this.atlas.scissor.set(x, y, this.nx, this.ny); u.uAt.value.set(x, y);
    const ok = !this.fresh; if (ok) { u.tDist.value = cur.texture; u.tWas.value = was.texture; u.tCur.value = e.hist[e.frameNo & 1].texture; u.tHist.value = e.hist[(e.frameNo + 1) & 1].texture; u.tExp.value = e.exp[e.frameNo & 1].texture; u.uTile.value = TILE * e.w / e.outW; this.pTile.render(r, this.atlas); } this.fresh = false;
    u.uWasRot.value.setFromMatrix4(c.matrixWorld); u.uWasCam.value.copy(c.position); u.uWasProj.value.copy(v.uProj.value); r.setRenderTarget(null);
    if (i < this.shots) { const gl = this.gl, sc = gl.isEnabled(gl.SCISSOR_TEST); if (sc) gl.disable(gl.SCISSOR_TEST); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fbo); gl.framebufferTextureLayer(gl.DRAW_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.films[Math.floor(i / REEL)], 0, i % REEL); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); gl.blitFramebuffer(0, 0, e.outW, e.outH, 0, 0, this.pw, this.ph, gl.COLOR_BUFFER_BIT, gl.LINEAR); gl.bindFramebuffer(gl.FRAMEBUFFER, null); if (sc) gl.enable(gl.SCISSOR_TEST); }
    const q = c.quaternion; this.log.push({ t: now, ok, first, resized, scale: e.scale, p: c.position.toArray(), q: [q.x, q.y, q.z, q.w], fov: c.fov, ...(this.note?.() ?? {}) }); this.n++;
  }
  // Everything measured, as plain arrays: for each frame nx * ny tiles of [new, gone, colour, strong colour] and [distance, kind].
  read() {
    const r = this.e.r, { nx, ny, cols } = this, rows = Math.ceil(this.n / cols), W = cols * nx, H = rows * ny, a = new Float32Array(W * H * 4), b = new Float32Array(W * H * 4), buf = []; r.readRenderTargetPixels(this.atlas, 0, 0, W, H, a, 0, 0); r.readRenderTargetPixels(this.atlas, 0, 0, W, H, b, 0, 1);
    for (let i = 0; i < this.n; i++) { const o = new Float32Array(nx * ny * 6), x0 = i % cols * nx, y0 = Math.floor(i / cols) * ny; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const s = ((y0 + y) * W + x0 + x) * 4, d = (y * nx + x) * 6; o[d] = a[s]; o[d + 1] = a[s + 1]; o[d + 2] = a[s + 2]; o[d + 3] = a[s + 3]; o[d + 4] = 2 ** b[s]; o[d + 5] = b[s + 1]; } buf.push(o); }
    return { nx, ny, tiles: buf, log: this.log };
  }
  picture(i) { const gl = this.gl, px = new Uint8Array(this.pw * this.ph * 4); if (i < 0 || i >= Math.min(this.n, this.shots)) return null; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fbo); gl.framebufferTextureLayer(gl.READ_FRAMEBUFFER, gl.COLOR_ATTACHMENT0, this.films[Math.floor(i / REEL)], 0, i % REEL); gl.readPixels(0, 0, this.pw, this.ph, gl.RGBA, gl.UNSIGNED_BYTE, px); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null); return px; }
  // What stands out in time: a tile that changes much more in one frame than in the frames around it. Neighbouring tiles make one event.
  find() {
    const { nx, ny, tiles, log } = this.read(), n = tiles.length, K = nx * ny, pop = Array.from({ length: n }, () => new Float32Array(K)), kindOf = Array.from({ length: n }, () => new Uint8Array(K)), near = []; const mid = a => { a.sort((x, y) => x - y); return a[a.length >> 1] || 0; };
    for (let k = 0; k < K; k++) for (let i = 1; i < n; i++) {
      if (!log[i].ok) continue; const o = tiles[i], d = k * 6, g = o[d] + o[d + 1], c = o[d + 3] + 3 * Math.max(0, o[d + 2] - 0.01); if (g < 0.1 && c < 0.1) continue; const G = [], C = []; for (let j = Math.max(1, i - 10); j <= Math.min(n - 1, i + 10); j++) if (Math.abs(j - i) > 1 && log[j].ok) { const q = tiles[j]; G.push(q[d] + q[d + 1]); C.push(q[d + 3] + 3 * Math.max(0, q[d + 2] - 0.01)); }
      const a = Math.max(0, g - 1.5 * mid(G) - 0.1), b = Math.max(0, c - 1.5 * mid(C) - 0.1); if (a + b <= 0) continue; pop[i][k] = Math.min(1, a + b); kindOf[i][k] = a > b ? (o[d] > o[d + 1] ? 1 : 2) : 3;
    } void near;
    const sum = pop.map(p => p.reduce((a, b) => a + b, 0) / K * 100), events = [];
    for (let i = 1; i < n; i++) { const p = pop[i], seen = new Uint8Array(K); for (let k = 0; k < K; k++) { if (!p[k] || seen[k]) continue; const st = [k], all = []; seen[k] = 1; while (st.length) { const q = st.pop(); all.push(q); const x = q % nx, y = q / nx | 0; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const X = x + a, Y = y + b; if (X < 0 || Y < 0 || X >= nx || Y >= ny) continue; const m = Y * nx + X; if (p[m] && !seen[m]) { seen[m] = 1; st.push(m); } } }
      let area = 0, x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, dist = [], num = [0, 0, 0, 0], flags = {}, wx = 0, wy = 0; for (const q of all) { const w = p[q], x = q % nx, y = q / nx | 0; area += w; wx += w * x; wy += w * y; x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); dist.push(tiles[i][q * 6 + 4]); num[kindOf[i][q]] += w; const f = tiles[i][q * 6 + 5]; flags[f] = (flags[f] || 0) + w; } dist.sort((a, b) => a - b);
      events.push({ frame: i, area: +(area / K * 100).toFixed(3), tiles: all.length, box: [x0, y0, x1, y1], at: [wx / area / nx, 1 - wy / area / ny], dist: Math.round(dist[dist.length >> 1]), what: ['', 'new', 'gone', 'colour'][num.indexOf(Math.max(...num))], flag: +Object.entries(flags).sort((a, b) => b[1] - a[1])[0][0] }); } }
    events.sort((a, b) => b.area - a.area); const raw = [0, 1, 2, 3].map(c => { let v = 0; for (const o of tiles) for (let k = 0; k < K; k++) v += o[k * 6 + c]; return +(v / n / K * 100).toFixed(3); }); { let v = 0; for (const o of tiles) for (let k = 0; k < K; k++) v += Math.log2(o[k * 6 + 4] || 1); raw.push(+(v / n / K).toFixed(2)); } return { nx, ny, raw, err: this.gl.getError(), sum: sum.map(v => +v.toFixed(3)), events, log };
  }
}
