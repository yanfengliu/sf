// Asset stage: one module on a plain street under the real sky and renderer. /stage.html?asset=cars&still=1
// Development only, not part of the built site. The module exports `async stage(sf, engine)`: it adds meshes to the engine and may set sf.views and sf.tick.
import * as THREE from 'three';
import { Engine } from './engine/renderer.js';
import { runtime } from './app/runtime.js';
import { gMaterial } from './engine/materials.js';

const sf = window.sf = { ready: false, THREE };
const Q = new URLSearchParams(location.search), still = Q.has('still'), name = Q.get('asset') || 'primitives';
const views = { front: { at: [0, 8], h: 1.6, look: [0, 1, 0], fov: 40 } };

const GROUND = /* glsl */`
void main() {
  vec2 p = vWorld.xz; float a = fbm(p * 0.7), g = vnoise(p * 90.0) * 0.5 + vnoise(p * 210.0) * 0.5;
  vec3 c = vec3(0.10, 0.098, 0.093) * (0.7 + 0.5 * a) * (0.75 + 0.5 * g);
  if (Q_WALK > 0.5 && p.y < -2.4) { // concrete sidewalk behind the asphalt
    vec2 q = abs(fract(p / 0.914) - 0.5); float j = smoothstep(0.485, 0.495, max(q.x, q.y));
    c = vec3(0.36, 0.35, 0.32) * (0.8 + 0.35 * a) * (0.93 + 0.1 * g) * (1.0 - 0.45 * j);
  }
  writeG(c, vec3(0, 1, 0), 0.9, 0.0, 0.0, 0.0, 1.0);
}`;

async function start() {
  const canvas = document.getElementById('c'), e = new Engine(canvas, { shadowSize: 3072 });
  runtime(sf, e, { views, still });
  const m = gMaterial({ name: 'stage', vert: 'in vec3 position; void main() { emit(position, position, vec3(0, 1, 0)); }', frag: GROUND, defines: { Q_WALK: Q.has('bare') ? '0.0' : '1.0' } });
  const g = new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2);
  for (const [scene, mat] of [[e.opaque, m.main], [e.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); }
  const mod = await import(/* @vite-ignore */ `/src/world/assets/${name}.js`);
  const t0 = performance.now(); await mod.stage(sf, e); console.log('[sf] stage built in', Math.round(performance.now() - t0), 'ms');
  Object.assign(views, sf.views || {}); sf.views = views; // later additions count too
  sf.setTime(+(Q.get('t') || 16.2)); sf.setView(Q.get('view') || Object.keys(sf.views || views)[0]);
  sf.step(2); sf.ready = true;
  if (still) return;
  const { Controls } = await import('./app/controls.js');
  sf.controls = new Controls(sf, canvas); sf.controls.speed = 3; let last = performance.now();
  const loop = n => { const dt = Math.min(0.1, (n - last) / 1000); last = n; sf.controls.update(dt); sf.step(1, dt); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
start().catch(err => { console.error(err); sf.failed = String(err.stack || err); });
