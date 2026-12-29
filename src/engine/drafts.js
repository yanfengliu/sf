import * as THREE from 'three';
import { compiled } from './common.js';
// A shader that takes the graphics driver long to build would hold up the first picture. Such a shader puts what can wait between #ifndef LITE and #endif and mixes it in by uFull (0 to 1).
// On a first visit it is built in this light version. Once the picture stands, the whole one is built beside it and takes its place, and its details come in softly within a second.
// Every material whose pixel shader mentions LITE takes part by itself (gMaterial in materials.js).
const SOFTLY = 0.8, waiting = [], coming = []; let light = false;
export const drafts = {
  begin() { light = true; }, // before the first material is made
  add(m) { if (!light) return; m.defines.LITE = 1; m.uniforms.uFull.value = 0; waiting.push(m); },
  // Resolves when every shader is whole. at once: without the soft change.
  async finish(engine, atOnce = false) {
    light = false; if (!engine.sets.includes(soft)) engine.sets.push(soft); soft.engine = engine;
    await Promise.all(waiting.splice(0).map(async m => {
      const { LITE, ...defines } = m.defines, { vertexShader, fragmentShader } = m.userData.fullSource ?? m, whole = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, defines, side: m.side }); whole.name = m.name; await compiled(engine.r, whole);
      m.defines = defines; m.needsUpdate = true; m.userData.whole = whole; /* keeps the program until the material has been drawn with it */ m.userData.other?.(); /* the one that drew the other half of the pixels until now (world/streets.js) */ if (atOnce) m.uniforms.uFull.value = 1; else coming.push(m.uniforms.uFull);
    }));
  },
};
const soft = { flush() { if (!coming.length) return; const dt = this.engine.dt || 0; for (let i = coming.length; i--;) { const u = coming[i]; if ((u.value = Math.min(1, u.value + dt / SOFTLY)) === 1) coming.splice(i, 1); } }, main() {}, shadow() {} };
