// The steam over the coffee costs nothing in a picture it is not in, and its block of air (43 MB in a film) goes back to the graphics card. node tools/bake/interiors/check-steam.mjs
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Brew } from '../../../src/world/interiors/close/brew.js';

// The set as it stands in the page, with passes that only count how often they are drawn and into what.
const drawn = [], alive = new Set(), pass = name => ({ render: (_, t) => { drawn.push(name); if (t && name !== 'light' && !alive.has(t)) { alive.add(t); t.addEventListener('dispose', () => alive.delete(t)); } } }), val = v => ({ value: v });
const engine = { r: { setRenderTarget() {} }, dt: 0.016, shutter: { n: 16, i: 0, dt: 0.001 }, sky: { light: new THREE.Vector3(0, 1, 0) } }, b = new Brew(engine, { data: new Float32Array(4096) });
Object.assign(b, { on: true, room: { slot: 0, h: {}, parts: [{ lod: 0 }] }, list: [{ steam: true }], flows: [{}, {}], O: new THREE.Matrix4(), u: { uAt: val(new THREE.Vector3()), uFade: val(1) }, pass: pass('light'), fillAir: pass('air'), litAir: pass('sun'), clouds: {}, tiny: {} });
b.air = { uCells: val(new THREE.Vector3()), uCellsS: val(new THREE.Vector3()), uSource: val([0, 1, 2].map(() => new THREE.Vector4())), uHeat: val(0), uClock: val(0), tWay: val(null), tLit: val(null), uSteps: val(0) }; b.now = { level: { y: 1, dome: 0, wide: 0.04 }, s: { now: { tip: [0, 1.2, 0] } } };
const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.02, 1000), look = (from, at) => { cam.position.set(...from); cam.lookAt(...at); cam.updateMatrixWorld(); drawn.length = 0; b.main(cam); return drawn.filter(n => n !== 'light').length; };

assert.equal(look([0.4, 0.1, 0.4], [0, 0, 0]), 2, 'in the picture: air and sun are worked out once each'); assert.equal(alive.size, 2); assert.equal(b.list[0].visible, true);
assert.equal(look([0.4, 0.1, 0.4], [0.8, 0.1, 0.8]), 0, 'the steam is computed with the coffee behind the camera'); assert.equal(b.list[0].visible, false);
assert.equal(look([0.4, 0.1, 0.4], [0.9, 0.1, -0.3]), 0, 'the steam is computed with the coffee beside the picture'); assert.equal(look([0, 0.05, 0.03], [0, 0.05, -1]), 2, 'a lens in the middle of the steam');
for (let i = 0; i < 300; i++) look([0.4, 0.1, 0.4], [0.8, 0.1, 0.8]); assert.equal(alive.size, 0, 'targets stay although nobody looks'); look([0.4, 0.1, 0.4], [0, 0, 0]); assert.equal(alive.size, 2);
engine.shutter = null; look([0.4, 0.1, 0.4], [0, 0, 0]); assert.equal(alive.size, 2, 'targets of the film stay beside the small ones'); b.gone(); assert.equal(alive.size, 0, `${alive.size} targets stay on the card after gone()`); assert.equal(look([0.4, 0.1, 0.4], [0, 0, 0]), 0);
console.log('Steam only where it is seen, and its targets go back: passed.');
