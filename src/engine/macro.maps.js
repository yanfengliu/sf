import * as THREE from 'three';
import { depthSheet } from './common.js';
import { frame } from './materials.js';
import { SUN, nearby } from './macro.js';

// Draws the two fine maps of the sun's shade for a picture taken from very near, see macro.js.
const STEP = 1.6; // how much longer each step towards the sun is than the one before
const X = new THREE.Vector3(), Y = new THREE.Vector3(), L = new THREE.Vector3(), UP = new THREE.Vector3(), C = new THREE.Vector3(), O = new THREE.Vector3(), _m = new THREE.Matrix4(), { min, max, ceil, log, tan, round } = Math;
export class Macro {
  constructor(engine, size = 4096) {
    this.e = engine; this.size = size; this.u = engine.nearby ?? nearby(); this.k = 1; this.cams = [0, 1].map(() => { const c = new THREE.OrthographicCamera(); c._reversedDepth = true; return c; });
  }
  sheet() {
    if (this.rt) return this.rt; const T = THREE, n = this.size, t = this.rt = new T.WebGLRenderTarget(n * 2, n, { depthBuffer: true, format: T.RedFormat, type: T.UnsignedByteType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); t.scissorTest = true;
    t.depthTexture = new T.DepthTexture(n * 2, n, T.FloatType); t.depthTexture.minFilter = t.depthTexture.magFilter = T.NearestFilter; this.u.tFine.value = t.depthTexture; return t;
  }
  // The maps for the picture that is about to be drawn. turn: number of the moment within a finished picture; each lays the cells another way, so that together they have none. Without it they stay where they are in the city.
  draw({ x, y, z, r, k = 1 }, turn = null) {
    const { e, u } = this, a = (turn ?? 0) * 2.3999632, c = Math.cos(a), s = Math.sin(a), r0 = max(0.005, r), r1 = max(min(3, r0 * 8), r0 * 3), back = max(2, r0 * 3);
    L.copy(e.sky.light).normalize(); UP.set(0, 1, 0); if (Math.abs(L.y) > 0.99) UP.set(1, 0, 0); X.crossVectors(UP, L).normalize(); Y.crossVectors(L, X); if (turn !== null) { O.copy(X); X.multiplyScalar(c).addScaledVector(Y, s); Y.multiplyScalar(c).addScaledVector(O, -s); }
    u.uFineM.value.set(X.x, X.y, X.z, Y.x, Y.y, Y.z, L.x, L.y, L.z); frame.uBeam.value.set(L.x, L.y, L.z, 0);
    const g = e.r, clear = g.autoClear, S = e.shadows, was = S.cams[0], t = this.sheet(); g.autoClear = false; S.fine = true; depthSheet(g, t);
    // The sets know their places for the nearest of the ordinary maps. These take its place for a moment.
    try { for (const [i, R] of [r0, r1].entries()) { this.aim(i, C.set(x, y, z), R, back, k, turn); t.viewport.set(i * this.size, 0, this.size, this.size); t.scissor.copy(t.viewport); g.setRenderTarget(t); g.clear(true, true, false); S.cams[0] = this.cams[i]; this.from(this.cams[i]); S.draw(e.casters.children, 0); } }
    finally { S.cams[0] = was; S.fine = false; g.autoClear = clear; this.from(null); }
  }
  // Map i looks at a ball of radius R round C from the sun. back: how far in front of the ball it begins.
  aim(i, C, R, back, k, turn) {
    const { e, u, size } = this, cam = this.cams[i], top = R + back, high = top + R, half = R + high * SUN + R * 0.01, cell = 2 * half / size, range = high + R * 0.02, slide = (v, d) => C.addScaledVector(v, d);
    if (turn === null) { slide(X, round(C.dot(X) / cell) * cell - C.dot(X)); slide(Y, round(C.dot(Y) / cell) * cell - C.dot(Y)); } else { slide(X, (turn * 0.7548777 % 1 - 0.5) * cell); slide(Y, (turn * 0.5698403 % 1 - 0.5) * cell); }
    cam.left = cam.bottom = -half; cam.right = cam.top = half; cam.near = 0; cam.far = range; cam.position.copy(C).addScaledVector(L, top); cam.quaternion.setFromRotationMatrix(_m.makeBasis(X, Y, L)); cam.updateMatrixWorld(true); cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); cam.updateProjectionMatrix();
    frame.uFineAt.value.set(C.x, C.y, C.z, R); this.k = k; O.copy(e.camera.position).sub(C); u.uFineO.value[i].set(O.dot(X), O.dot(Y), O.dot(L), cell); u.uFineR.value[i].set(half, top, range, R); const first = cell / SUN, n = max(0, ceil(log(high / first) / log(STEP))); u.uFineB.value[i].set(n, n ? first : high, n ? (high / first) ** (1 / n) : 1, k);
  }
  // Corners are placed from the camera of the picture from now on, seen by the camera that draws; null: from the middle of the city again.
  from(cam) { const v = frame.uMacro.value; if (!cam) { v.set(0, 0, 0, 0); return; } if (cam === this.e.camera) { v.set(0, 0, 0, 1 + min(1, max(0, this.k * 5 - 4))); return; } O.copy(this.e.camera.position).applyMatrix4(cam.matrixWorldInverse); v.set(O.x, O.y, O.z, 1); }
  // How far the shade in corners reaches: the height of the picture where it is sharp.
  reach({ x, y, z }) { const c = this.e.camera; return 2 * tan(c.fov * Math.PI / 360) * max(0.005, c.position.distanceTo(C.set(x, y, z))); }
  dispose() { this.rt?.depthTexture.dispose(); this.rt?.dispose(); this.rt = null; this.u.tFine.value = null; }
}
