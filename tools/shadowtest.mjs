// node tools/shadowtest.mjs
// The depth representation must stay anchored in the world as a camera
// moves. A finer time step must not make a static shadow breathe.
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3, UnsignedShortType } from 'three';
import { Shadows, SHADOW, looks } from '../src/engine/shadows.js';

const size = 3072;
let target, copies = 0, near = 0, moving = 0;
const gl = {
  READ_FRAMEBUFFER: 1, DEPTH_BUFFER_BIT: 256, NEAREST: 9728,
  blitFramebuffer(x, y, u, v, a, b, m, n, mask, filter) {
    assert.equal(target, sh.rt);
    assert.equal(source, sh.kept);
    assert.deepEqual([u - x, v - y, m - a, n - b, mask, filter], [size, size, size, size, 256, 9728]);
    copies++;
  }
};
let source;
const r = {
  getContext: () => gl, properties: { get: t => ({ __webglFramebuffer: t }) },
  state: { bindFramebuffer(type, f) { assert.equal(type, gl.READ_FRAMEBUFFER); source = f; } },
  setRenderTarget(t) { target = t; },
  clear() {},
  render(scene, cam) {
    if (cam === sh.cams[0]) near++;
    if (scene.children === sh.movers) moving++;
  }
};
const sh = new Shadows(r, size), scene = { children: [{}, { moves: true }] };
for (const sheet of [sh.rt, sh.kept]) assert.equal(sheet.depthTexture.type, UnsignedShortType);
assert.equal(sh.rt.width * sh.rt.height + sh.kept.width * sh.kept.height, size * size * 7);
const cam = new PerspectiveCamera(), sun = new Vector3(4, 6, -2).normalize();
const sample = new Vector3(24.217, 4.18, -3.129), p = new Vector3();
let frames = 0;
for (const hz of [60, 120, 240]) {
  const first = [];
  for (let i = 0; i < hz; i++) {
    const t = i / hz;
    cam.position.set(2.1 * t, 1.68, -t);
    cam.rotation.y = t * .3;
    cam.updateMatrixWorld();
    sh.update(scene, cam, sun, i === 0, 2 * Math.log2(hz / 60) + t);
    frames++;
    for (const [c, v] of sh.uniforms.uShP.value.entries()) {
      const { near, far } = sh.cams[c];
      assert.equal(near, 0);
      assert.equal(far, v.y);
      // A fixed point can gain or lose whole depth steps only.
      const depth = p.copy(sample).applyMatrix4(sh.uniforms.uShM.value[c]).z;
      const steps = depth / v.y * 65535;
      first[c] ??= steps;
      const delta = steps - first[c];
      assert(Math.abs(delta - Math.round(delta)) < 1e-7);
    }
  }
}
assert.equal(near, frames);
assert.equal(copies, frames * 3);
assert.equal(moving, copies);
console.log(frames, 'frames,', copies, 'moving layers, stable depth at all four distances');

// A ridge a mile off lets the sun go within many metres, as its distance asks, in each of the three maps that know it; a post close by still darkens the wall behind it, also where the ridge stands before it in the map. Worked out by the shader itself, without a card.
{
  const { run } = await import('../src/world/assets/yards/glsl.mjs'), { COMMON } = await import('../src/engine/common.js');
  const n = 1024, half = n / 2, places = [[0, 0], [half, 0], [0, half], [half, half]], reach = [99, 2000, 2000, 4100], wide = [22, 84, 300, 1040], depth = 1700, high = 4 * Math.PI / 180, data = new Float32Array(n * n);
  // In the light of a sun four degrees high: a wall that looks at it, a ridge 1500 m before the wall that covers all below the middle of each map, a post 30 m before the wall from 10 to 18 m right of the middle.
  const wall = v => depth - v * Math.tan(high);
  for (let c = 0; c < 4; c++) for (let j = 0; j < half; j++) for (let i = 0; i < half; i++) {
    const u = ((i + .5) / half - .5) * wide[c], v = ((j + .5) / half - .5) * wide[c], d = v < 0 ? wall(v) - 1500 : u > 10 && u < 18 ? wall(v) - 30 : wall(v);
    data[(j + places[c][1]) * n + i + places[c][0]] = 1 - Math.min(d, reach[c]) / reach[c];
  }
  const shader = head => run(head + COMMON + SHADOW + 'uniform vec3 uP; uniform float uN; uniform int uC; out vec4 o; void main() { o = vec4(shadowAt(uC, uP, vec3(0.0), vec3(0.9976, 0.0698, 0.0), uN, 1.0)); }', {}), programs = { film: shader('#define SUN_AWAY\n'), visitor: shader('') };
  const light = (c, u, v, film) => {
    const shade = programs[film ? 'film' : 'visitor'];
    shade.set({ tShadow: { isTexture: true, image: { data, width: n, height: n }, magFilter: 1003, minFilter: 1003, wrapS: 1001, wrapT: 1001, format: 1028 }, uShM: wide.map(w => [[1 / w, 0, 0, 0], [0, 1 / w, 0, 0], [0, 0, 1, 0], [.5, .5, 0, 1]]), uShP: wide.map((w, c) => [w / half, reach[c], .5, 1]), uShC: Array(4).fill([.5, .5]), uShOn: 1, uLooks: looks(film ? 24 : 1).map(p => [p.x, p.y]), uEven: film ? 1 : 0, uSunWide: film ? .00465 : .0095 });
    let sum = 0; for (let k = 0; k < 24; k++) { shade.set({ uC: c, uP: [u, v, wall(v)], uN: (k + .5) / 24 }); sum += shade.run({ gl_FragCoord: [1, 1, 0, 1] }).o[0]; } return sum / 24;
  };
  for (const c of [1, 2, 3]) {
    const film = [-9, -3, 0, 3, 9].map(v => light(c, .3, v, true));
    for (const [i, want] of [0, .24, .5, .76, 1].entries()) assert(Math.abs(film[i] - want) < .05, `map ${c}: ${film.map(x => x.toFixed(2))}`);
    for (const v of [-9, -3, -1, 0, 1, 3, 9]) assert(light(c, 14, v, true) < .03, `light behind the post, map ${c}, ${v} m`);
    for (const v of [-3, 3]) assert.equal(light(c, .3, v, false), v > 0 ? 1 : 0);
  }
  console.log('a ridge 1500 m away lets the sun go within fourteen metres');
}
