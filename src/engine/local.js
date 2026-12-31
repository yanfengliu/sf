import * as THREE from 'three';
import { Pass, linked, rt } from './common.js';

// Brightness by region, the way a grader holds a window and lifts a corner of the room in the same picture.
//   engine.exposure.uLocal.value.set(hold, lift)     0 to 1 each. hold: how much of what lies above the middle of the picture is brought down, lift: how much of what lies below is brought up. 0 0: nothing of this file is drawn or compiled
//   await engine.readyLocal()                        beforehand, while nobody looks: fetches this file, which nobody else loads, and has the shaders for it built. Pictures drawn before that stay as they are
// The middle is what the last pass makes a middle grey of, by whatever means it was set. Only the smooth layer of the picture is moved: brightness in stops, averaged over about a fifteenth of its width among places that are nearly as bright. A window frame therefore never gets anything of the window's share and no edge has a halo, while the grain of a wall or the leaves in the window keep their contrast.
// The layer is a grid of ACROSS tiles by as many as fit, with BINS steps of brightness one above the other: every place of a small picture in stops adds itself to the tiles and steps around it, the grid is blurred, and each pixel reads it at its own place and brightness. It is worked out afresh from every finished picture, so nothing in it can lag or pump.
const ACROSS = 36, BINS = 32, WIDE = 8, STEP = 0.75, LOW = -16, FINE = 6; // the steps lie in WIDE columns side by side, from LOW stops upwards; the small picture has FINE places to a tile
const GRID = /* glsl */`uniform vec2 uG; const vec2 SHEET = vec2(${WIDE}.0, ${BINS / WIDE}.0); vec2 corner(float b) { return vec2(mod(b, ${WIDE}.0), floor(b / ${WIDE}.0)) * uG; } `;
// Goes into the last pass (renderer.js). c: a colour of the scene, ev: how many stops it will be raised by. -> how many stops to add for this place
const LOCAL = GRID + /* glsl */`uniform sampler2D tGrid; uniform vec2 uLocal;
      float local(vec3 c, float ev) {
        float L = log2(max(lum(c), 1.6e-5)), z = clamp((L - ${LOW}.0) / ${STEP} - 0.5, 0.0, ${BINS - 1}.0), b = floor(z); vec2 p = clamp(vUv * uG, vec2(0.5), uG - 0.5), s = mix(textureLod(tGrid, (corner(b) + p) / (uG * SHEET), 0.0).rg, textureLod(tGrid, (corner(min(b + 1.0, ${BINS - 1}.0)) + p) / (uG * SHEET), 0.0).rg, z - b);
        float base = (s.x + 1e-3 * L) / (s.y + 1e-3), d = base + ev + 2.474, k = d > 0.0 ? uLocal.x : uLocal.y; // 2.474: a middle grey of 0.18
        return k * (0.15 * (L - base) - sign(d) * (sqrt(d * d + 0.25) - 0.5)); }`;

export class Local {
  constructor(engine, final) {
    this.e = engine; const G = this.u = { uG: { value: new THREE.Vector2(ACROSS, 20) }, tGrid: { value: null }, uLocal: engine.exposure.uLocal };
    this.pLog = new Pass(`in vec2 vUv; out vec4 o; uniform sampler2D tIn; uniform vec2 uCell; uniform int uN; void main() { float s = 0.0; for (int y = 0; y < uN; y++) for (int x = 0; x < uN; x++) s += log2(max(lum(textureLod(tIn, vUv + ((vec2(x, y) + 0.5) / float(uN) - 0.5) * uCell, 0.0).rgb), 1.6e-5)); o = vec4(s / float(uN * uN)); }`, { tIn: { value: null }, uCell: { value: new THREE.Vector2() }, uN: { value: 4 } }, { name: 'local-stops' });
    this.pFill = new Pass(`${GRID} out vec4 o; uniform sampler2D tIn; void main() { vec2 q = floor(gl_FragCoord.xy), t = mod(q, uG); float b = floor(q.x / uG.x) + floor(q.y / uG.y) * ${WIDE}.0, mid = ${LOW}.0 + (b + 0.5) * ${STEP}; ivec2 last = textureSize(tIn, 0) - 1, from = ivec2(t) * ${FINE} - ${FINE / 2}; vec2 s = vec2(0.0); for (int y = 0; y < ${FINE * 2}; y++) for (int x = 0; x < ${FINE * 2}; x++) { ivec2 i = from + ivec2(x, y); if (min(i.x, i.y) < 0 || i.x > last.x || i.y > last.y) continue; float L = texelFetch(tIn, i, 0).r; vec2 k = 1.0 - abs(vec2(x, y) + 0.5 - ${FINE}.0) / ${FINE}.0; float w = k.x * k.y * max(0.0, 1.0 - abs(L - mid) / ${STEP}); s += vec2(L, 1.0) * w; } o = vec4(s / ${FINE * FINE}.0, 0.0, 1.0); }`, { uG: G.uG, tIn: { value: null } }, { name: 'local-fill' });
    this.pBlur = new Pass(`${GRID} out vec4 o; uniform sampler2D tIn; uniform float uUp; void main() { vec2 q = floor(gl_FragCoord.xy), t = mod(q, uG), s = vec2(0.0); float b = floor(q.x / uG.x) + floor(q.y / uG.y) * ${WIDE}.0; for (int z = -1; z <= 1; z++) { float c = b + float(z), wz = z == 0 ? 0.5 : 0.25; if (uUp > 0.5) { if (z != 0) continue; wz = 1.0; } if (c < 0.0 || c > ${BINS - 1}.0) continue; for (int i = -2; i <= 2; i++) { vec2 p = t + (uUp > 0.5 ? vec2(0, i) : vec2(i, 0)); if (min(p.x, p.y) < 0.0 || p.x >= uG.x || p.y >= uG.y) continue; s += texelFetch(tIn, ivec2(corner(c) + p), 0).rg * wz * (i == 0 ? 0.375 : abs(i) == 1 ? 0.25 : 0.0625); } } o = vec4(s, 0.0, 1.0); }`, { uG: G.uG, tIn: { value: null }, uUp: { value: 0 } }, { name: 'local-blur' });
    this.pass = final(this.u, LOCAL);
  }
  ready() { return linked(this.e.r, this.pLog, this.pFill, this.pBlur, this.pass); }
  measure(r, tex, w, h) {
    const x = ACROSS, y = Math.max(4, Math.round(x * h / w)); if (this.tiles !== y) { this.free(); this.tiles = y; this.u.uG.value.set(x, y); this.small = rt(x * FINE, y * FINE, { filter: THREE.NearestFilter }); this.grid = [0, 1].map(() => rt(x * WIDE, y * BINS / WIDE)); }
    const a = this.pLog.uniforms, px = w / (x * FINE); a.tIn.value = tex; a.uCell.value.set(1 / (x * FINE), 1 / (y * FINE)); a.uN.value = Math.min(10, Math.max(1, Math.ceil(px / 2))); this.pLog.render(r, this.small); // every place is seen, two by two
    this.pFill.uniforms.tIn.value = this.small.texture; this.pFill.render(r, this.grid[0]); const b = this.pBlur.uniforms; for (const up of [0, 1]) { b.tIn.value = this.grid[up].texture; b.uUp.value = up; this.pBlur.render(r, this.grid[1 - up]); } this.u.tGrid.value = this.grid[0].texture;
  }
  free() { this.small?.dispose(); for (const t of this.grid ?? []) t.dispose(); this.grid = this.small = this.tiles = null; }
}
