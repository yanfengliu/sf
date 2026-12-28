// A round must cover the whole sky and ground once, even after a change of sun.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Bounce } from '../src/engine/bounce.js';

const rounds = [], r = {
  setRenderTarget(t) { this.target = t; },
  setClearColor() {},
  clear() { assert.equal(this.target, b.work); rounds.push([]); },
  render(scene) {
    const pass = scene.children[0].material;
    if (pass !== b.pProbe.material) return;
    const { uFrom, uRays, uAgain, tD } = pass.uniforms;
    assert.equal(this.target, b.work);
    assert.equal(tD.value.image.width, 96);
    assert.equal(uRays.value, 12);
    rounds.at(-1).push([uFrom.value, uAgain.value]);
  }
};
const white = { value: new THREE.Vector3(1, 1, 1) };
const plain = { uSun: white, uSunCol: white, uSH: { value: [white.value] } };
const engine = { r, skyU: plain, plain, sky: { update() {} }, afar: { levels: [{ h: {} }, { h: {} }] } };
const b = new Bounce(engine, { box: [0, 0, 40, 48] });
const round = again => Array.from({ length: 8 }, (_, i) => [i * 12, again]);
b.ready = true;
b.relight(1);
assert.deepEqual(rounds, [round(0)]);
b.advance();
b.relight();
for (let i = 0; i < 24; i++) b.advance();
assert.deepEqual(rounds, [round(0), [[0, 1]], round(1), round(1), round(2)]);
assert.equal(b.job, null);
rounds.length = 0;
b.relight(3);
assert.deepEqual(rounds, [round(1), round(1), round(2)]);
assert.equal(b.job, null);
assert.equal(r.target, null);
console.log('All 96 light directions per round, including a restart and a still.');
