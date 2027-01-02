import * as THREE from 'three';
import { Pass, linked, rt } from './common.js';
import { VIEW } from './renderer.js';
import { frame } from './materials.js';

// A picture added up from a few moments (shutter.js) shows whatever moves fast as so many separate ghosts, a parapet as a stair, a window as a comb. Film knows no moments: between two of them everything goes on moving.
// So before a moment is added, each spot of it is drawn out along its own way, half of it back towards the moment before and half on towards the next. The ways of all moments lie end to end, and 8 of them do for what would take hundreds. Whatever moves by less than a pixel stays exactly as it is.
// Where many moments lie close together that is not enough: a thin bright edge, a parapet in the sun or a wire, is drawn without half tones in each of them, and 32 of them meet a dot once or twice while the edge sweeps over twenty. Roofs seen from a fast flight had teeth. So each moment is drawn out over a third of the way of the whole picture (more), as long as that is no more than a dozen dots: the trace as a whole grows by a twentieth, and is three times as even.
//   smear.look(r, w, h, part, step, lens, more)   once for each moment. part: how much of the time since the last picture drawn lies between two moments (1, but for the first moment of a picture, before which the shutter was closed). step: how far the camera has gone across a wide lens since then, for that is blur and not movement. more: how many times the way from one moment to the next each of them is drawn out, at most
//   smear.draw(r, now) -> the moment drawn out; smear.twin(r, now) -> the same for a second version of it, which the lens wants
const TILE = 16, MOST = 0.12, FULL = 12, MANY = 64; // side of the squares in which the longest way is looked for; the longest way that is believed, in heights of the picture; how far close moments are drawn out at most, in dots; how many places along it are looked at, at most. One for each pixel of the way: then a thin bar counts the same wherever they fall, and no grain is left
export class Smear {
  constructor(engine) {
    this.e = engine; this.to = new THREE.Matrix4(); const u = this.u = { ...engine.view, tG: engine.g.tG, uBack: { value: new THREE.Matrix4() }, uGrain: { value: 0 }, uJit: engine.pTAA.uniforms.uJit, uStep: { value: new THREE.Vector2() }, uLens: { value: new THREE.Vector3() }, uPart: { value: 1 }, uMore: { value: 1 } };
    // The way of each spot from the last moment to this one in pixels, and how far away it is. What stands still moves with the camera alone, and that is known exactly (uBack: from a place seen from the camera to where the last picture had it). What the surface data say is rounded with the numbers of the city, which is a lot in a picture from very near (uGrain: how much, in metres). So they are asked only for what moves by itself, and that is where the two differ by more than that.
    this.pWay = new Pass(VIEW + `out vec4 o; uniform highp usampler2D tG; uniform mat4 uBack; uniform vec2 uJit, uStep; uniform vec3 uLens; uniform float uPart, uGrain, uMore; void main() {
      ivec2 p = ivec2(gl_FragCoord.xy); float d = texelFetch(tDepth, p, 0).r, Z = d <= 0.0 ? 6.0e4 : min(linZ(d), 6.0e4); vec2 at = gl_FragCoord.xy / uRes; vec4 q = uBack * vec4(d <= 0.0 ? rayAt(at - uJit * 0.5) : rayAt(at - uJit * 0.5) * Z, d <= 0.0 ? 0.0 : 1.0); vec2 v = q.w > 0.0 ? (at - (q.xy / q.w * 0.5 + 0.5)) * uRes : vec2(0.0);
      if (d > 0.0) { vec2 g = unpackHalf2x16(texelFetch(tG, p, 0).z) * uRes; if (distance(g, v) > 0.35 + uGrain * uProj.y * uRes.y * 0.5 / Z) v = g; }
      v = (v - uLens.x * (uLens.y - (d + uDz.y) / uDz.x) * uStep) * uPart; float l = length(v), most = ${MOST} * uRes.y, k = max(1.0, min(uMore, ${FULL}.0 / max(l, 1e-4))); v *= k; l *= k; o = vec4(l < 0.7 ? vec2(0.0) : l > most ? v * (most / l) : v, Z, 1.0); }`, u, { name: 'smear-way' });
    // The longest way in each square, and then the longest that reaches into it from others: first along the rows, then along the columns.
    this.pTile = new Pass(`out vec4 o; uniform sampler2D tIn; void main() { ivec2 q = ivec2(gl_FragCoord.xy) * ${TILE}, last = textureSize(tIn, 0) - 1; vec2 best = vec2(0.0); for (int i = 0; i < ${TILE * TILE / 4}; i++) { vec2 v = texelFetch(tIn, min(q + ivec2(i % ${TILE / 2}, i / ${TILE / 2}) * 2, last), 0).xy; if (dot(v, v) > dot(best, best)) best = v; } o = vec4(best, 0.0, 1.0); }`, { tIn: { value: null } }, { name: 'smear-tiles' });
    this.pReach = new Pass(`out vec4 o; uniform sampler2D tIn; uniform ivec2 uGo; uniform int uFar; void main() { ivec2 P = ivec2(gl_FragCoord.xy), last = textureSize(tIn, 0) - 1; vec2 best = vec2(0.0); for (int i = -uFar; i <= uFar; i++) { ivec2 q = P + uGo * i; if (min(q.x, q.y) < 0 || q.x > last.x || q.y > last.y) continue; vec2 v = texelFetch(tIn, q, 0).xy; if (dot(v, v) > dot(best, best) && abs(dot(v, vec2(uGo))) * 0.5 >= float(abs(i) - 1) * ${TILE}.0) best = v; } o = vec4(best, 0.0, 1.0); }`, { tIn: { value: null }, uGo: { value: new THREE.Vector2() }, uFar: { value: 1 } }, { name: 'smear-reach' });
    // For how much of the time does what lies along the way stand here? What is nearer than this spot covers it for that long (front). Of the rest it has as much as things as far away as itself leave no gap (same), and in the gap one sees what lies behind (back).
    this.pSmear = new Pass(`out vec4 o; uniform sampler2D tIn, tWay, tReach; uniform float uFrame;
      void main() {
        ivec2 P = ivec2(gl_FragCoord.xy), last = textureSize(tIn, 0) - 1; vec2 size = vec2(last + 1); vec3 c = texelFetch(tIn, P, 0).rgb; o = vec4(c, 1.0); vec2 far = texelFetch(tReach, P / ${TILE}, 0).xy; float L = length(far); if (L < 1.0) return;
        vec3 me = texelFetch(tWay, P, 0).xyz; vec2 own = me.xy; float l = length(own), Z = me.z, wild = ign(gl_FragCoord.xy, uFrame), j = l > ${MANY}.0 ? wild : 0.5 /* One place for each pixel of the way leaves no gap. Shifted by chance, leaves, hair and nets that are drawn as dots would come out too bright or too dark, for their dots stand where the same chance puts them */, stay = 1.0; vec4 front = vec4(0.0), same = vec4(0.0), back = vec4(0.0); vec3 s = c, b = c; bool alike = distance(own, far) < 0.25 * L; // alike: nothing here moves otherwise than this spot itself
        if (l >= 1.0) { float n = clamp(ceil(max(abs(own.x), abs(own.y))), 2.0, ${MANY}.0);
          for (float i = 0.0; i < n; i += 1.0) {
            vec2 e = own * ((i + j) / n - 0.5), at = gl_FragCoord.xy + e; ivec2 S = clamp(ivec2(floor(at)), ivec2(0), last); vec3 q = textureLod(tIn, at / size, 0.0).rgb, w = texelFetch(tWay, S, 0).xyz; float ls = length(w.xy), r = length(e), gap = (Z - w.z) / min(Z, w.z), near = smoothstep(0.02, 0.06, gap), behind = smoothstep(0.02, 0.06, -gap), here = sat(ls * 0.5 - r + 1.0) * l / (n * max(ls, 1.0));
            front += vec4(q, 1.0) * near * here; same += vec4(q, 1.0) * (1.0 - near - behind) * here; back += vec4(q, 1.0) * behind * (here + 0.01 / (1.0 + r)); }
          if (same.a > 1e-3) s = same.rgb / same.a; b = back.a > 1e-4 ? back.rgb / back.a : s; }
        if (!alike) { float n = clamp(ceil(max(abs(far.x), abs(far.y))), 2.0, ${MANY}.0), g = L > ${MANY}.0 ? wild : 0.5; front = vec4(0.0); // something else rushes through
          for (float i = 0.0; i < n; i += 1.0) {
            vec2 e = far * ((i + g) / n - 0.5), at = gl_FragCoord.xy + e; ivec2 S = clamp(ivec2(floor(at)), ivec2(0), last); vec3 w = texelFetch(tWay, S, 0).xyz; float ls = length(w.xy), near = smoothstep(0.02, 0.06, (Z - w.z) / w.z); if (near <= 0.0 || ls < 1.0) continue; float along = abs(dot(w.xy, far)) / (ls * L);
            front += vec4(textureLod(tIn, at / size, 0.0).rgb, 1.0) * near * along * along * sat(ls * 0.5 - length(e) + 1.0) * L / (n * ls); } }
        float f = min(front.a, 1.0); if (l >= 1.0) stay = sat(same.a / max(1.0 - f, 1e-3)); o = vec4(mix(mix(b, s, stay), front.rgb / max(front.a, 1e-4), f), 1.0); }`, { tIn: { value: null }, tWay: { value: null }, tReach: { value: null }, uFrame: engine.view.uFrame }, { name: 'smear' });
  }
  ready() { return linked(this.e.r, this.pWay, this.pTile, this.pReach, this.pSmear); }
  look(r, w, h, part, step = null, lens = null, more = 1) {
    const u = this.u, bw = Math.ceil(w / TILE), bh = Math.ceil(h / TILE), c = this.e.camera.position; if (this.way?.width !== w || this.way.height !== h) { this.free(); this.way = rt(w, h, { filter: THREE.NearestFilter }); this.out = rt(w, h); this.tiles = [0, 1, 2].map(() => rt(bw, bh, { filter: THREE.NearestFilter })); }
    u.uBack.value.multiplyMatrices(frame.uPrevVP.value, this.to.makeTranslation(c.x, c.y, c.z)); /* in 64 bits */ u.uGrain.value = 3 * 2 ** (Math.floor(Math.log2(Math.max(Math.abs(c.x), Math.abs(c.y), Math.abs(c.z), 1))) - 23); u.uPart.value = part; u.uMore.value = Math.max(1, more);
    u.uStep.value.set(step?.x ?? 0, step?.y ?? 0); if (lens) u.uLens.value.set(lens.wide / 2 * this.e.view.uProj.value.y * h / 2, 1 / lens.focus, 0); else u.uLens.value.set(0, 0, 0);
    this.pWay.render(r, this.way); const g = this.pReach.uniforms, [a, b, d] = this.tiles; g.uFar.value = Math.ceil(MOST * h / 2 / TILE) + 1; this.pTile.uniforms.tIn.value = this.way.texture; this.pTile.render(r, a); g.tIn.value = a.texture; g.uGo.value.set(1, 0); this.pReach.render(r, b); g.tIn.value = b.texture; g.uGo.value.set(0, 1); this.pReach.render(r, d);
    this.pSmear.uniforms.tWay.value = this.way.texture; this.pSmear.uniforms.tReach.value = d.texture;
  }
  draw(r, now, out = this.out) { this.pSmear.uniforms.tIn.value = now.texture; this.pSmear.render(r, out); return out; }
  twin(r, now) { return this.draw(r, now, this.other ??= rt(this.out.width, this.out.height)); }
  free() { for (const t of [this.way, this.out, this.other, ...this.tiles ?? []]) t?.dispose(); this.way = this.out = this.other = this.tiles = null; }
  dispose() { this.free(); for (const p of [this.pWay, this.pTile, this.pReach, this.pSmear]) { Pass.all.delete(p); p.material.dispose(); } }
}
