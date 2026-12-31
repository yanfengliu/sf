// The two straps of a belt on whoever wears it, laid anew for every picture (belts.js) and drawn as one piece of the car.
//   const w = new Worn(engine, { mat, strap, belt, skin, crowd, person, shift })
//     mat     closeMaterial(sheet, true);  strap: the straight one of closeup.js;  belt: what of the car belongs to this seat;  skin: the body of this person (skins() of closeup.js)
//     person  from crowd.addPassenger;  shift: () => [x, y, z], how far the seat, and with it the lower ends of the belt, has been moved
//   w.set(matrix, dt), w.fade(a), w.remove() as with every Part
// It is done in flush(): by then everybody has their pose for this picture, and shadows come after it.
import * as THREE from 'three';
import { Part } from './part.js';
import { lay, PLACES, STEP } from './belts.js';

const LONG = (PLACES - 1) * STEP, along = (L, t) => { const x = Math.min(1, Math.max(0, t)) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(x)); return L[i] + (L[i + 1] - L[i]) * (x - i); };
function pair(strap, light) {
  const P = Object.fromEntries(strap.parts.map(([k, a, size, norm]) => [k, { a, size, norm }])), n = P.position.a.length / 3, m = strap.index.length, g = new THREE.BufferGeometry(), I = new Uint16Array(m * 2); for (let i = 0; i < m; i++) { I[i] = strap.index[i]; I[m + i] = strap.index[i] + n; } g.setIndex(new THREE.BufferAttribute(I, 1));
  for (const [k, { a, size, norm }] of Object.entries(P)) { const b = new a.constructor(n * size * 2); b.set(a); b.set(a, n * size); if (k === 'aCol') for (let i = 0; i < n * 2; i++) b[i * 4 + 3] = Math.round(b[i * 4 + 3] * along(light[i < n ? 0 : 1], P.position.a[i % n * 3] / LONG)); g.setAttribute(k, new THREE.BufferAttribute(b, size, norm)); }
  g.setAttribute('before', new THREE.BufferAttribute(new Float32Array(n * 6), 3)); for (const k of ['position', 'normal', 'aLoc', 'before']) g.attributes[k].setUsage(THREE.DynamicDrawUsage); return { g, n, X: P.position.a, N: P.normal.a, S: P.aLoc.a };
}
export class Worn extends Part {
  constructor(engine, { mat, strap, belt, skin, crowd, person, shift = null }) {
    const { g, n, X, N, S } = pair(strap, belt.light), at = belt.ring.p, low = belt.outer.p; g.boundingSphere = new THREE.Sphere(new THREE.Vector3((at[0] + belt.tongue.p[0]) / 2, (at[1] + low[1]) / 2, (at[2] + low[2]) / 2 - 0.15), 0.75); super(engine, g, { mat });
    Object.assign(this, { g, n, X, N, S, belt, skin, crowd, person, shift, inv: new THREE.Matrix4(), begun: false }); this.entry.flush = () => this.bend();
  }
  set(M, dt) { super.set(M, dt); this.jump = dt === 0; }
  // The lower ends go with the seat.
  ends() { const d = this.shift?.(); if (!d) return this.belt; if (this.d !== d) { this.d = d; const by = e => ({ ...e, p: e.p.map((v, k) => v + d[k]) }); this.moved = { ...this.belt, tongue: by(this.belt.tongue), outer: by(this.belt.outer) }; } return this.moved; }
  bend() {
    if (this.first || !this.solid.visible) return; const { M: out, o } = this.crowd.draw.pose(this.person); if (!(Math.abs(out[o]) + Math.abs(out[o + 1]) + Math.abs(out[o + 2]) > 0.5)) { this.solid.visible = this.shade.visible = false; return; } // nobody there yet
    const L = lay(this.ends(), this.skin, out, o, this.inv.copy(this.now).invert().elements), { g, n, X, N, S } = this, P = g.attributes.position.array, Q = g.attributes.normal.array, B = g.attributes.before.array, U = g.attributes.aLoc.array; B.set(P);
    for (let q = 0, v = 0; q < 2; q++) { const { C, A, N: O, L: all } = L[q], T = O.map((m, i) => { const a = A[i]; return [m[1] * a[2] - m[2] * a[1], m[2] * a[0] - m[0] * a[2], m[0] * a[1] - m[1] * a[0]]; }), k = all / LONG;
      for (let i = 0; i < n; i++, v++) { const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], j = Math.round(x / STEP), c = C[j], a = A[j], m = O[j], t = T[j], nx = N[i * 4], ny = N[i * 4 + 1], nz = N[i * 4 + 2]; for (let r = 0; r < 3; r++) { P[v * 3 + r] = c[r] + a[r] * z + m[r] * y; Q[v * 4 + r] = t[r] * nx + m[r] * ny + a[r] * nz; } U[v * 3] = q ? S[i * 3] * k : (S[i * 3] - LONG) * k; } } // the weave is counted from the tongue: the strap does not stretch, it runs out of its reel
    if (!this.begun || this.jump) B.set(P); this.begun = true; for (const k of ['position', 'normal', 'before', 'aLoc']) g.attributes[k].needsUpdate = true;
  }
  remove() { super.remove(); this.g.dispose(); }
}
