// Shadows in the light of the street lamps nearest to the camera. Lamps, houses, trees and parked cars stand still, so the picture a lamp has of its surroundings is taken once and kept; people and traffic are drawn into a copy of it whenever they are near.
// A lamp sees downwards and to its four sides: one square of SIDE x SIDE dots and four half ones, from the horizon down. All of them lie in one sheet.
import * as THREE from 'three';
import { frame } from './materials.js';
import { depthSheet } from './common.js';

export const SLOTS = 24, SIDE = 512; const ACROSS = 4, BW = SIDE * 2, BH = SIDE * 1.5, WIDE = 1.06, NEAR = 0.9, FAR = 46, REACH = 115, MOVERS = 75; // REACH: lamps further than this from the camera get no pictures. MOVERS: neither does what moves. WIDE: how much further than 45 degrees each side looks, so that soft edges find their neighbours
export const LAMP_SHADOW = /* glsl */`
uniform highp sampler2D tLampShade; uniform highp usampler2D tSlot; uniform float uSlot[${SLOTS}];
int slotOf(int i) { return int(texelFetch(tSlot, ivec2(i & 255, i >> 8), 0).r) - 1; }
// v: from the lamp to the lit point. size: radius of what shines. Returns the share of the lamp that can be seen from there.
float lampShade(int slot, vec3 v, vec3 N, float size, float noise) {
  float far = length(v), tx = far * ${(2 * WIDE / SIDE).toFixed(6)}, nl = clamp(-dot(N, v) / far, 0.0, 1.0); v += N * tx * (0.9 + 1.5 * sqrt(1.0 - nl * nl)); vec3 a = abs(v), q; int f;
  if (-v.y >= max(a.x, a.z)) { f = 0; q = vec3(v.x, -v.z, -v.y); } else if (a.x > a.z) { f = v.x > 0.0 ? 1 : 2; q = v.x > 0.0 ? vec3(v.z, v.y, v.x) : vec3(-v.z, v.y, -v.x); } else { f = v.z > 0.0 ? 3 : 4; q = v.z > 0.0 ? vec3(-v.x, v.y, v.z) : vec3(v.x, v.y, -v.z); }
  float over = f > 0 ? smoothstep(0.10, 0.45, q.y / q.z) : 0.0; if (over >= 1.0) return 1.0; ivec2 org = ivec2((slot & ${ACROSS - 1}) * ${BW}, (slot / ${ACROSS}) * ${BH}) + (f == 0 ? ivec2(0) : f == 1 ? ivec2(${SIDE}, 0) : f == 2 ? ivec2(${SIDE}, ${SIDE / 2}) : f == 3 ? ivec2(0, ${SIDE}) : ivec2(${SIDE}, ${SIDE})), top = ivec2(${SIDE - 1}, f == 0 ? ${SIDE - 1} : ${SIDE / 2 - 1});
  vec2 p = (q.xy / (q.z * ${WIDE.toFixed(2)}) * 0.5 + 0.5) * ${SIDE}.0; float z = q.z, bias = z * ${(2 * WIDE / SIDE * 0.6).toFixed(6)} + 0.012, unit = ${(SIDE / 2 / WIDE).toFixed(3)}, look = clamp(size * (z - ${NEAR.toFixed(2)}) / (${NEAR.toFixed(2)} * z) * 0.5, 0.004, 0.07) * unit, phi = noise * 6.2831853, sum = 0.0, n = 0.0;
  for (int i = 0; i < 5; i++) { float r = sqrt((float(i) + 0.5) / 5.0), t = float(i) * 2.399963 + phi; vec2 o = r * vec2(cos(t), sin(t)) * look; float d = ${(NEAR * FAR).toFixed(3)} / (texelFetch(tLampShade, org + clamp(ivec2(p + o), ivec2(0), top), 0).r * ${(FAR - NEAR).toFixed(3)} + ${NEAR.toFixed(3)}); if (d < z - bias && length(o) < size * (z - d) / (d * z) * unit + 1.6) { sum += d; n += 1.0; } }
  { float d = ${(NEAR * FAR).toFixed(3)} / (texelFetch(tLampShade, org + clamp(ivec2(p + fract(phi * vec2(2.83, 4.71) + 0.37) - 0.5), ivec2(0), top), 0).r * ${(FAR - NEAR).toFixed(3)} + ${NEAR.toFixed(3)}); if (d < z - bias) { sum += d; n += 1.0; } }
  if (n < 0.5) return 1.0; float d0 = sum / n, pen = clamp(size * (z - d0) / (d0 * z) * unit, 1.0, 24.0), lit = 0.0; // every look is moved by up to half a dot as well, the one straight at the lamp above too: on average the dots blend into each other instead of standing as squares
  for (int i = 0; i < 7; i++) { float r = sqrt((float(i) + 0.5) / 7.0), t = float(i) * 2.399963 + phi * 1.7 + 0.9; float d = ${(NEAR * FAR).toFixed(3)} / (texelFetch(tLampShade, org + clamp(ivec2(p + r * vec2(cos(t), sin(t)) * pen + fract(vec2(0.7548777, 0.5698403) * float(i) + phi * vec2(3.17, 5.31)) - 0.5), ivec2(0), top), 0).r * ${(FAR - NEAR).toFixed(3)} + ${NEAR.toFixed(3)}); lit += step(z - bias - (pen + 0.4) * z / unit * 0.3, d); }
  return mix(lit / 7.0, 1.0, over);
}
`;
const V = (x, y, z) => new THREE.Vector3(x, y, z), LOOK = [[V(0, -1, 0), V(0, 0, -1)], [V(1, 0, 0), V(0, 1, 0)], [V(-1, 0, 0), V(0, 1, 0)], [V(0, 0, 1), V(0, 1, 0)], [V(0, 0, -1), V(0, 1, 0)]].map(([f, u]) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(f, u), u, f.clone().negate())));
const PLACE = [[0, 0, SIDE], [SIDE, 0, SIDE / 2], [SIDE, SIDE / 2, SIDE / 2], [0, SIDE, SIDE / 2], [SIDE, SIDE, SIDE / 2]]; // where each view lies in the lamp's block, and how tall it is

export class LampShadows {
  // head: the table of lamps, eight numbers each, of which the first three say where the light is. whole: a still picture may take as long as it needs.
  constructor(engine, head, n) {
    const W = ACROSS * BW, H = SLOTS / ACROSS * BH, sheet = () => { const t = new THREE.WebGLRenderTarget(W, H, { depthBuffer: true, format: THREE.RedFormat, type: THREE.UnsignedByteType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }); t.depthTexture = new THREE.DepthTexture(W, H, THREE.UnsignedShortType); t.depthTexture.minFilter = t.depthTexture.magFilter = THREE.NearestFilter; t.scissorTest = true; return t; };
    const w = 256, h = Math.ceil(n / w), slots = this.slots = new THREE.DataTexture(new Uint8Array(w * h), w, h, THREE.RedIntegerFormat, THREE.UnsignedByteType); slots.internalFormat = 'R8UI'; slots.unpackAlignment = 1; slots.needsUpdate = true;
    Object.assign(this, { engine, head, n, sheet, still: null, live: null, whole: false, at: V(1e9, 0, 0), fwd: V(0, 0, 0), look: V(0, 0, 0), tick: 0, cut: REACH, wait: [], list: Array.from({ length: SLOTS }, (_, i) => ({ i, lamp: -1, done: 0, again: 5, v: 0, d: 1e9, from: 0, want: false, busy: 0 })), u: { tLampShade: { value: null }, tSlot: { value: slots }, uSlot: { value: new Float32Array(SLOTS) } } });
    const c = this.cam = engine.shadows.lamp; c.fov = 2 * Math.atan(WIDE) * 180 / Math.PI; c.aspect = 1; c.near = NEAR; c.far = FAR;
  }
  open() { const r = this.engine.r; this.still = this.sheet(); this.live = this.sheet(); depthSheet(r, this.still); depthSheet(r, this.live); this.u.tLampShade.value = this.live.depthTexture; }
  // The lamps that ought to have a place: the nearest ones to a spot a little ahead of the camera.
  choose(eye, ahead) {
    const { head, n, list } = this, x = eye.x + ahead.x * 14, y = eye.y, z = eye.z + ahead.z * 14, near = [], far = i => Math.hypot(head[i * 8] - x, head[i * 8 + 1] - y, head[i * 8 + 2] - z); for (let i = 0; i < n; i++) { const dx = head[i * 8] - x, dz = head[i * 8 + 2] - z; if (dx > REACH || dx < -REACH || dz > REACH || dz < -REACH) continue; const d = far(i); if (d < REACH) near.push([d, i]); } near.sort((a, b) => a[0] - b[0]);
    this.cut = near.length > SLOTS ? near[SLOTS][0] : REACH; const want = new Set(near.slice(0, SLOTS).map(q => q[1])); for (const s of list) if (s.lamp >= 0) { s.d = far(s.lamp); s.want = want.delete(s.lamp); } this.wait = near.filter(q => want.has(q[1]));
  }
  // Sets the lamp's eye to one of its five views.
  aim(s, f) { const c = this.cam, k = s.lamp * 8; c.position.set(this.head[k], this.head[k + 1], this.head[k + 2]); c.quaternion.copy(LOOK[f]); if (f) c.setViewOffset(SIDE, SIDE, 0, SIDE / 2, SIDE, SIDE / 2); else c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(true); c.matrixWorldInverse.copy(c.matrixWorld).invert(); frame.uBeam.value.set(c.position.x, c.position.y, c.position.z, 1); }
  place(s, f, to) { const [px, py, ph] = PLACE[f], x = (s.i % ACROSS) * BW + px, y = Math.floor(s.i / ACROSS) * BH + py; to.viewport.set(x, y, SIDE, ph); to.scissor.set(x, y, SIDE, ph); this.engine.r.setRenderTarget(to); return [x, y, x + SIDE, y + ph]; }
  // Draws one view of one lamp: first everything that stays where it is, then, into the copy, whatever moves.
  draw(moving) {
    const e = this.engine, r = e.r, c = this.cam, eye = e.camera.position, all = e.casters.children; for (const q of e.sets) if (moving ? q.moves : q.moves !== true) q.shadow(c, eye, moving ? 'moving' : 'still');
    const was = all.map(o => o.visible), old = r.autoClear; for (const o of all) if (!!o.moves !== moving) o.visible = false; r.autoClear = false; if (!moving) r.clear(true, true, false); r.render(e.casters, c); r.autoClear = old; all.forEach((o, i) => { o.visible = was[i]; });
  }
  copy(s, f) { const { r } = this.engine, gl = r.getContext(), q = this.place(s, f, this.live), fb = t => r.properties.get(t).__webglFramebuffer; r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(this.still)); gl.blitFramebuffer(...q, ...q, gl.DEPTH_BUFFER_BIT, gl.NEAREST); r.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(this.live)); }
  shoot(s, f) { this.aim(s, f); this.place(s, f, this.still); this.draw(false); this.copy(s, f); }
  // Once a frame before the picture is drawn. all: the view is new, so nothing has to fade.
  update(dt, all) {
    if (!this.still) this.open(); const e = this.engine, cam = e.camera, eye = cam.position, fwd = cam.getWorldDirection(this.look); this.tick++;
    if (all || eye.distanceToSquared(this.at) > 1 || fwd.distanceToSquared(this.fwd) > 0.01 || this.tick % 20 === 0) { this.at.copy(eye); this.fwd.copy(fwd); this.choose(eye, fwd); }
    let changed = false; const T = this.slots.image.data; for (const s of this.list) { if (s.lamp >= 0 && !s.want && (all || s.v <= 0)) { T[s.lamp] = 0; s.lamp = -1; changed = true; } if (s.lamp < 0 && this.wait.length) { const [d, i] = this.wait.shift(); Object.assign(s, { lamp: i, d, want: true, done: 0, again: 5, v: 0, from: d, busy: 0 }); T[i] = s.i + 1; changed = true; } } if (changed) this.slots.needsUpdate = true;
    // Nearest first, one view per frame. All five are taken again when the camera has come much closer, because trees then have finer leaves.
    let left = !all ? 1 : this.whole ? 1e9 : 40; const order = this.list.filter(s => s.lamp >= 0).sort((a, b) => a.d - b.d);
    for (const s of order) while (left > 0 && s.done < 5) { this.shoot(s, s.done++); left--; if (s.done === 5) s.from = s.d; }
    for (const s of order) { if (s.again >= 5 && s.from > 22 && s.d < s.from * 0.55) { s.again = 0; s.from = s.d; } while (left > 0 && s.done >= 5 && s.again < 5) { this.shoot(s, s.again++); left--; } }
    for (const s of this.list) { const q = Math.min(1, Math.max(0, (this.cut - s.d) / (this.cut * 0.2))), to = s.lamp >= 0 && s.want && s.done >= 5 ? q * q * (3 - 2 * q) : 0; s.v = all ? to : s.v + Math.max(-dt / 0.4, Math.min(dt / 0.4, to - s.v)); this.u.uSlot.value[s.i] = s.v; }
    this.movers(order);
  }
  // People and traffic near a lamp: each view that holds one of them starts from the kept picture and gets them drawn on top. A view they have left is put back once.
  movers(order) {
    const e = this.engine, eye = e.camera.position, all = this.moving ??= []; all.length = 0; for (const q of e.sets) q.movers?.((x, y, z, r) => { if (Math.hypot(x - eye.x, y - eye.y, z - eye.z) < MOVERS + r) all.push(x, y, z, r); });
    let left = this.whole ? 1e9 : 12; const n = order.length; for (let j = 0; j < n; j++) {
      const s = order[(j + (left < 1e9 && n ? this.tick % 3 : 0)) % n]; if (s.v <= 0 || s.done < 5) continue; const k = s.lamp * 8, X = this.head[k], Y = this.head[k + 1], Z = this.head[k + 2]; let has = 0; for (let i = 0; i < all.length; i += 4) { const dx = all[i] - X, dy = all[i + 1] - Y, dz = all[i + 2] - Z, r = all[i + 3], h = Math.hypot(dx, dz); if (h > 30 + r || dy > r) continue; if (h - r * 1.5 < -dy * WIDE) has |= 1; if (h + r * 1.5 > -dy * 0.94) { const a = Math.abs(dx), b = Math.abs(dz), m = r * 1.5; if (a * WIDE + m > b) has |= dx > -m ? 2 : 0; if (a * WIDE + m > b) has |= dx < m ? 4 : 0; if (b * WIDE + m > a) has |= dz > -m ? 8 : 0; if (b * WIDE + m > a) has |= dz < m ? 16 : 0; } }
      for (let f = 0; f < 5; f++) { const bit = 1 << f; if (!((has | s.busy) & bit) || left <= 0) continue; this.copy(s, f); if (has & bit) { this.aim(s, f); this.draw(true); s.busy |= bit; left--; } else s.busy &= ~bit; }
    }
  }
}
