// The small things in people's hands, all in one mesh at two levels of detail. Every copy keeps the matrix of the last frame, so that it blurs and settles like everything else that moves.
// Where a thing is follows from the finished pose (solve.js, things): a frame on a bone, or one beside the person.
import * as THREE from 'three';
import { Group, CopyData, COPIES, EXT, aim, sees } from '../../../../engine/batch.js'; import { gMaterial, FLAG } from '../../../../engine/materials.js'; import { ROW, exact } from '../pose.js'; import { SLOTS } from '../deform.js'; import { GOODS, PAINT, KIND } from './goods.js'; import { INROOM } from '../light.js';
const VERT = /* glsl */`${COPIES} uniform vec4 uAnchor[${SLOTS * 2}]; in vec3 position; in vec4 normal, aCol, aKind; out vec3 vAt; out vec4 vCol; flat out vec4 vKind; flat out vec4 vTint; flat out vec3 vL;
void main() { copyIn(); vL = vec3(-1.0); int k = int(listed() & 0xFFFFFu); vec4 own = texelFetch(tCopy, ivec2((k & 511) * 8 + 7, k >> 9), 0); if (iTint.r >= 2.0) { iTint.r -= 2.0; vL = own.rgb; } /* whoever holds it stands in a room and brings its light along */ vec4 p = vec4(position, 1.0); vec3 w = (instanceMatrix * p).xyz; vAt = position; vCol = aCol; vKind = aKind * 255.0; vTint = iTint; vec3 q = (iPrev * p).xyz, n = mat3(instanceMatrix) * normal.xyz; int s = int(own.a + 0.5) - 1; if (s >= 0) { vec3 a = uAnchor[s].xyz; emitRel(w + relTo(a), q + a, n); } else emit(w, q, n); /* what somebody near holds is counted from the same place as they are (deform.js) */ }`;
const FRAG = /* glsl */`in vec3 vAt; in vec4 vCol; flat in vec4 vKind; flat in vec4 vTint; flat in vec3 vL; ${INROOM}
void main() { vec3 N = normalize(vN), c = vCol.rgb * vCol.rgb, p = vAt, eye = -fromCam(); if (dot(N, eye) < 0.0) N = -N; if (abs(vTint.a) < 0.999) { float d = ign(gl_FragCoord.xy, uFrameNo); if (vTint.a >= 0.0 ? d > vTint.a : d < 1.0 + vTint.a) discard; }
  int k = int(vKind.x + 0.5); float r = vCol.a, m = vKind.y / 255.0, near = 1.0 - smoothstep(0.0006, 0.0030, length(fwidth(p))), flag = 0.0, aux = 0.0; c = mix(c, vTint.rgb, vKind.z / 255.0);
  if (k == ${KIND.WOOD}) { float g = vnoise3(p * vec3(240.0, 14.0, 240.0)); c *= 0.80 + 0.36 * mix(0.5, g, near); }
  else if (k == ${KIND.PRINT}) { vec2 q = p.xy; float l = fract(q.y * 190.0), w = hash12(vec2(floor(q.x * 330.0), floor(q.y * 190.0))), s = step(0.42, l) * step(0.24, w); c = mix(c, vec3(0.09), 0.62 * mix(0.33, s, near)); }
  else if (k == ${KIND.NEWS}) { vec2 q = p.xy; float col = fract(q.x * 17.0), pic = step(0.74, hash12(floor(vec2(q.x * 8.5, q.y * 9.0)) + 3.0)), l = fract(q.y * 260.0), s = step(0.45, l) * step(0.08, col) * step(0.20, hash12(floor(vec2(q.x * 300.0, q.y * 260.0)))); c = mix(c, vec3(0.10), pic > 0.5 ? 0.35 + 0.4 * vnoise3(p * 60.0) : 0.55 * mix(0.36, s, near)); }
  else if (k == ${KIND.KNIT}) { float a = sin(p.x * 900.0 + 1.6 * sin(p.y * 620.0)), b = sin(p.y * 1240.0); c *= 0.78 + 0.30 * mix(0.5, 0.5 + 0.5 * a * b, near); N = normalize(N + near * 0.25 * vec3(a, b, 0.0)); flag = ${FLAG.CLOTH}.0; }
  else if (k == ${KIND.CLOTH}) { c *= 0.90 + 0.16 * vnoise3(p * 46.0); flag = ${FLAG.CLOTH}.0; }
  else if (k == ${KIND.FOOD}) { float n = vnoise3(p * 130.0), q = vnoise3(p * 420.0 + 5.0); c *= 0.62 + 0.55 * n + 0.28 * (q - 0.5); r = mix(r, 0.35, step(0.62, n)); }
  else if (k == ${KIND.LEAF}) { c *= 0.7 + 0.6 * vnoise3(p * 60.0); }
  else if (k == ${KIND.GLASS}) { float g = 1.0 - abs(dot(N, normalize(eye))); if (ign(gl_FragCoord.xy, uFrameNo) > 0.14 + 0.62 * g * g) discard; }
  else if (k == ${KIND.KEYS}) { vec2 g = fract(p.xy * vec2(52.0, 52.0)); float e = smoothstep(0.02, 0.10, g.x) * smoothstep(0.98, 0.90, g.x) * smoothstep(0.02, 0.10, g.y) * smoothstep(0.98, 0.90, g.y); c *= mix(0.8, 0.35 + 0.75 * e, near); }
  else if (k == ${KIND.SCREEN}) { vec2 q = p.xz; float l = fract(q.y * 170.0), s = step(0.5, l) * step(0.3, hash12(floor(vec2(q.x * 240.0, q.y * 170.0)))) * step(fract(hash12(vec2(floor(q.y * 170.0), 3.0)) * 0.7) + 0.2, 1.0 - abs(q.x) * 6.5); c = mix(vec3(0.80, 0.82, 0.84), vec3(0.10, 0.14, 0.24), 0.8 * mix(0.3, s, near)); aux = 0.30; r = 0.2; }
  else if (k == ${KIND.NOTES}) { vec2 q = p.xy; float row = floor(q.y * 118.0), l = fract(q.y * 118.0), a = l - 0.45 - 0.22 * sin(q.x * 1900.0 + 3.0 * sin(q.x * 410.0 + row)), w = step(0.16, hash12(vec2(floor(q.x * 95.0 + 0.4 * sin(row)), row))) * step(abs(q.x), 0.078 + 0.012 * sin(row * 2.7)) * step(-0.045 + 0.03 * sin(row * 0.01), q.y) * step(q.y, 0.115), s = (1.0 - smoothstep(0.06, 0.16, abs(a))) * w; c = mix(c, vec3(0.03, 0.05, 0.20), 0.75 * mix(0.22 * w, s, near)); }
  else if (k == ${KIND.CARD}) { float i = floor(p.z / 0.0007 + 0.5), a = (i - 3.0) * 0.19, h = hash12(vec2(i, 7.0)); vec2 q = vec2(p.x * cos(a) - p.y * sin(a), p.x * sin(a) + p.y * cos(a) - 0.048), g = vec2(abs(q.x) - 0.0125, mod(q.y + 0.0095, 0.019) - 0.0095), d = abs(g); float pip = step(abs(q.y), 0.031 - 0.0095 * step(0.55, fract(h * 7.0))) * (h > 0.5 ? step(d.x + d.y * 0.8, 0.0056) : step(length(d), 0.0046)), idx = step(abs(abs(q.x) - 0.0265), 0.0018) * step(abs(abs(q.y) - 0.0365), 0.0032) * step(0.0, -q.x * q.y); c = mix(c, h > 0.5 ? vec3(0.50, 0.02, 0.02) : vec3(0.02), 0.85 * mix(0.16, max(pip, idx), near)); }
  else if (k == ${KIND.BACKS}) { vec2 g = abs(fract(p.xy * 160.0) - 0.5); c = mix(c, vec3(0.75), 0.5 * mix(0.35, step(0.62, g.x + g.y), near)); }
  if (vL.r >= 0.0) { inRoom(c, N, r, vL * fall(N), c * aux); return; } writeG(c, N, r, m, flag, aux, 1.0); }`;
export class Kit {
  constructor(engine, crowd) {
    const ids = Object.keys(GOODS), P = [], N = [], C = [], A = [], X = [], start = [], count = []; this.num = Object.fromEntries(ids.map((id, i) => [id, i])); this.reach = new Float32Array(ids.length); let nv = 0;
    ids.forEach((id, i) => { for (const fine of [true, false]) { const s = GOODS[id](fine); start.push(X.length); count.push(s.T.length); for (const t of s.T) X.push(t + nv); for (let v = 0; v < s.M.length; v++) { const m = PAINT[s.M[v]]; P.push(s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2]); N.push(...[0, 1, 2].map(c => Math.round(s.N[v * 3 + c] * 127)), 0); C.push(...m.c.map(x => Math.round(Math.sqrt(x) * 255)), Math.round(m.r * 255)); A.push(m.k ?? 0, Math.round((m.m ?? 0) * 255), Math.round((m.t ?? 0) * 255), 0); this.reach[i] = Math.max(this.reach[i], Math.hypot(s.P[v * 3], s.P[v * 3 + 1], s.P[v * 3 + 2])); } nv += s.M.length; } });
    const g = this.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N), 4, true)); g.setAttribute('aCol', new THREE.BufferAttribute(new Uint8Array(C), 4, true)); g.setAttribute('aKind', new THREE.BufferAttribute(new Uint8Array(A), 4, true)); g.setIndex(new THREE.BufferAttribute(new Uint32Array(X), 1)); this.triangles = X.length / 3;
    const mat = this.mat = gMaterial({ name: 'folk-goods', vert: VERT, frag: FRAG, side: THREE.DoubleSide, defines: { MOVING: 1 }, uniforms: { tCopy: { value: null }, tList: { value: null }, uAnchor: crowd.draw.shared?.uAnchor ?? { value: new Float32Array(SLOTS * 8) } } }); for (const m of [mat.main, mat.shadow]) m.vertexShader = EXT + m.vertexShader;
    Object.assign(this, { engine, crowd, room: 0, n: 0, start, count }); this.need(256); (engine.sets ??= []).push(this);
  }
  need(n) { // room for that many copies
    if (n <= this.room) return;
    const old = this.data;
    this.room = Math.max(n, this.room * 2);
    const data = new CopyData(this.room, true), part = new Uint16Array(this.room), far = new Float32Array(this.room), see = new Uint8Array(this.room), at = new Float32Array(this.room * 3); // at: where they are in the city
    // A later person can fill the table midway through flush. Earlier rows
    // already contain both poses and the draw choices for this frame.
    if (old) {
      data.a.set(old.a);
      part.set(this.part); far.set(this.far); see.set(this.see); at.set(this.at);
    }
    Object.assign(this, { data, part, far, see, at });
    if (old) {
      old.uniform.value.dispose();
      for (const g of [this.view, ...this.casts]) g.own.tCopy.value = data.uniform.value;
      return;
    }
    const own = () => ({ tCopy: { value: this.data.uniform.value } }), { engine, geo, mat, start, count } = this, make = (scene, m, name) => { const g = new Group(engine, scene, geo, m, { start, count }, { name, uniforms: own() }); g.moves = true; return g; }; this.view = make(engine.opaque, mat.main, 'folk-goods'); this.casts = engine.shadows.cams.map((_, i) => make(engine.casters, mat.shadow, 'folk-goods-shadow' + i));
  }
  // Once a frame, after everybody is posed.
  flush() {
    const { crowd, engine, num, reach } = this, out = crowd.draw.out, cam = engine.camera, e = cam.position, zoom = 2.1445 / cam.projectionMatrix.elements[5], frame = this.frame = (this.frame ?? 0) + 1; aim(cam); let n = 0;
    for (const p of crowd.draw.list) { if (!p.items || p.asleep || p.far > 70) continue; this.need(n + p.count); const a = this.data.a, F = p.place, light = crowd.draw.light?.(p) ?? null, near = p.slot >= 0 && !!crowd.draw.deformer, A = near ? crowd.draw.deformer.anchor : null, h = near ? p.slot * 4 : 0, E = near && exact(p, out), R = E || out, r0 = E ? 0 : p.row * ROW; let car = null; if (p.matrix) car = (typeof p.matrix === 'function' ? p.matrix() : p.matrix)?.elements; for (let j = 0; j < p.count; j++) {
      const t = p.items[j], m = t.m, o = n * 32, k = num[t.id]; if (k === undefined) continue; if (t.bone >= 0) { const q = r0 + t.bone * 12; for (let r = 0; r < 12; r += 4) { const x = R[q + r], y = R[q + r + 1], z = R[q + r + 2]; for (let c = 0; c < 4; c++) G[r + c] = x * m[c] + y * m[4 + c] + z * m[8 + c] + (c === 3 ? R[q + r + 3] : 0); } }
      else { const cy = F[3], sy = F[4]; for (let c = 0; c < 4; c++) { const x = m[c], y = m[4 + c], z = m[8 + c], w = c === 3 ? 1 : 0, X = cy * x + sy * z + w * F[0], Y = y + w * F[1], Z = -sy * x + cy * z + w * F[2]; if (car) for (let r = 0; r < 3; r++) G[r * 4 + c] = car[r] * X + car[4 + r] * Y + car[8 + r] * Z + w * car[12 + r]; else { G[c] = X; G[4 + c] = Y; G[8 + c] = Z; } } }
      if (near && t.was.BYTES_PER_ELEMENT < 8) t.was = Float64Array.from(t.was); const w = t.was; if (t.seen !== frame - 1) w.set(G); for (let i = 0; i < 12; i++) { const d = near && i % 4 === 3 ? A[h + (i >> 2)] : 0; a[o + i] = G[i] - d; a[o + 16 + i] = w[i] - d; w[i] = G[i]; } a[o + 31] = near ? p.slot + 1 : 0; t.seen = frame; const c = tone(t.tint, p.seed); a[o + 12] = c[0]; a[o + 13] = c[1]; a[o + 14] = c[2]; a[o + 15] = 1; if (light) { a[o + 12] += 2; const v = light === crowd.draw.visitor; a[o + 28] = v ? light.x : light[0]; a[o + 29] = v ? light.y : light[1]; a[o + 30] = v ? light.z : light[2]; } const x = G[3], y = G[7], z = G[11]; this.part[n] = k; this.at.set(P3(x, y, z), n * 3); this.far[n] = Math.hypot(x - e.x, y - e.y, z - e.z) * zoom / Math.max(.6, Math.min(2, reach[k] * 4)); this.see[n] = sees(x, y, z, reach[k] + .02) >= 0 ? 1 : 0; n++; } }
    this.n = n; if (n) this.data.send();
  }
  main() { const G = this.view; G.begin(); for (let i = 0; i < this.n; i++) if (this.see[i] && this.far[i] < 60) G.put(this.part[i] * 2 + (this.far[i] < 7 ? 0 : 1), i, 1); G.end(); }
  shadow(cam, eye) { const k = this.engine.shadows.cams.indexOf(cam); for (const g of this.casts) g.visible = false; const G = this.casts[k]; if (!G || cam.right - cam.left > 120) return; const a = this.at, near = this.engine.shadows.fine ? 7 : 5; /* in the maps for a picture from very near: as in the picture */ aim(cam); G.begin(); for (let i = 0; i < this.n; i++) { const o = i * 3, r = this.reach[this.part[i]]; if (this.far[i] < 30 && sees(a[o], a[o + 1], a[o + 2], r) >= 0) G.put(this.part[i] * 2 + (this.far[i] < near ? 0 : 1), i, 1); } G.end(); void eye; }
  movers() {}
}
const G = new Float64Array(12), Q3 = [0, 0, 0], P3 = (x, y, z) => { Q3[0] = x; Q3[1] = y; Q3[2] = z; return Q3; };
// Colours for whatever may differ from owner to owner. tint: 0 takes one by the person's number, 1.. a certain one, or [r, g, b].
const TONES = [[.33, .05, .05], [.05, .10, .28], [.10, .22, .12], [.55, .42, .16], [.62, .60, .55], [.06, .06, .07], [.30, .14, .30], [.10, .32, .36], [.62, .28, .10], [.45, .46, .48]]; const tone = (t, seed) => Array.isArray(t) ? t : TONES[t ? (t - 1) % TONES.length : (seed * 7 + 3) % TONES.length];
