// Passes from one pose of a body to another one. Every bone turns there on its own and stays on the joint of the bone before it; mixing the numbers of two poses alone would make an arm shorter while it swings.
//   blend(out, o, A, B, f, bind)      out from number o on: the pose a share f of the way from A to B (rows as in ../../assets/folk/pose.js: [R | t] of every bone); bind: where the joints are in the body at rest (p.v.it.bind)
//   turns(rows, n, size)              of n pictures of a movement one after the other (and round to the first): 1 where an arm turns so far to the next one that numbers alone will not do
// Bones that only help another one (half-way joints, spread-out twist, what a hand holds) stay on the joint of that one and take their turn against it on the way: each on its own they would go straight from place to place while the joint swings round, and sleeve and skin with them.
import { B as BONE, COUNT, PARENT } from '../../assets/folk/rig.js'; import { STAND } from '../../assets/folk/pose.js';
const { sqrt } = Math, JA = new Float64Array(COUNT * 3), JB = new Float64Array(COUNT * 3), J = new Float64Array(COUNT * 3), R = new Float64Array(COUNT * 9), ORDER = [1, 0, 2]; // the long axis of a bone counts most
const HOST = new Int16Array(COUNT).fill(-1), XA = new Float64Array(9), XB = new Float64Array(9), X = new Float64Array(9); for (const [i, j] of STAND) HOST[i] = j;
const joint = (M, k, bind, n, i, to) => { const x = bind[n * 3], y = bind[n * 3 + 1], z = bind[n * 3 + 2]; for (let r = 0; r < 3; r++) to[i * 3 + r] = M[k + r * 4] * x + M[k + r * 4 + 1] * y + M[k + r * 4 + 2] * z + M[k + r * 4 + 3]; };
// The turn of bone i in pose M; that of a helper against the bone it helps.
const turned = (M, k, h, to) => { if (h < 0) { for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) to[r * 3 + c] = M[k + r * 4 + c]; return; } const g = h * 12, s = 1 / (M[g] ** 2 + M[g + 4] ** 2 + M[g + 8] ** 2 || 1); for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) to[r * 3 + c] = (M[g + r] * M[k + c] + M[g + 4 + r] * M[k + 4 + c] + M[g + 8 + r] * M[k + 8 + c]) * s; };

const ARMS = ['armL', 'foreL', 'armR', 'foreR'].map(n => BONE[n] * 12), FAR = .87; // cosine of 30 degrees: half way an arm is 3 % shorter there
export function turns(rows, n, size) { const out = new Uint8Array(n); for (let k = 0; k < n; k++) { const a = k * size, b = (k + 1) % n * size; for (const i of ARMS) for (let c = 0; c < 3; c++) { let d = 0, l = 0; for (let r = 0; r < 12; r += 4) { d += rows[a + i + r + c] * rows[b + i + r + c]; l += rows[a + i + r + c] ** 2; } if (d < FAR * l) out[k] = 1; } } return out; }

export function blend(out, o, A, B, f, bind) {
  const g = 1 - f; for (let i = 0; i < COUNT; i++) {
    const k = i * 12, m = i * 9, h = HOST[i], p = h < 0 ? PARENT[i] : h, at = h < 0 ? i : h; joint(A, k, bind, at, i, JA); joint(B, k, bind, at, i, JB); turned(A, k, h, XA); turned(B, k, h, XB); let bad = false;
    // the turn: in between, then square again, as long as it was
    for (let n = 0; n < 3; n++) { const c = ORDER[n]; let x = XA[c] * g + XB[c] * f, y = XA[3 + c] * g + XB[3 + c] * f, z = XA[6 + c] * g + XB[6 + c] * f; const size = sqrt(XB[c] ** 2 + XB[3 + c] ** 2 + XB[6 + c] ** 2); for (let q = 0; q < n; q++) { const e = ORDER[q], s = X[e] ** 2 + X[3 + e] ** 2 + X[6 + e] ** 2, d = (x * X[e] + y * X[3 + e] + z * X[6 + e]) / (s || 1); x -= X[e] * d; y -= X[3 + e] * d; z -= X[6 + e] * d; } const l = sqrt(x * x + y * y + z * z); if (!(l > size * .1)) { bad = true; break; } const s = size / l; X[c] = x * s; X[3 + c] = y * s; X[6 + c] = z * s; }
    const W = bad ? (f < .5 ? XA : XB) : X; // turned right round: no way in between
    if (h < 0) for (let n = 0; n < 9; n++) R[m + n] = W[n]; else for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[m + r * 3 + c] = R[h * 9 + r * 3] * W[c] + R[h * 9 + r * 3 + 1] * W[3 + c] + R[h * 9 + r * 3 + 2] * W[6 + c];
    // the place: where the joint sits on the bone before it, seen from that bone
    if (p < 0) for (let c = 0; c < 3; c++) J[i * 3 + c] = JA[i * 3 + c] * g + JB[i * 3 + c] * f;
    else {
      const a = p * 12, b = p * 9; let u = 0, v = 0, w = 0; for (let n = 0; n < 2; n++) { const M = n ? B : A, Q = n ? JB : JA, h = n ? f : g, x = Q[i * 3] - Q[p * 3], y = Q[i * 3 + 1] - Q[p * 3 + 1], z = Q[i * 3 + 2] - Q[p * 3 + 2], s = h / (M[a] ** 2 + M[a + 4] ** 2 + M[a + 8] ** 2 || 1); u += (M[a] * x + M[a + 4] * y + M[a + 8] * z) * s; v += (M[a + 1] * x + M[a + 5] * y + M[a + 9] * z) * s; w += (M[a + 2] * x + M[a + 6] * y + M[a + 10] * z) * s; }
      for (let r = 0; r < 3; r++) J[i * 3 + r] = J[p * 3 + r] + R[b + r * 3] * u + R[b + r * 3 + 1] * v + R[b + r * 3 + 2] * w;
    }
    for (let r = 0; r < 3; r++) { let t = J[i * 3 + r]; for (let c = 0; c < 3; c++) { const v = R[m + r * 3 + c]; out[o + k + r * 4 + c] = v; t -= v * bind[at * 3 + c]; } out[o + k + r * 4 + 3] = t; }
  }
}
