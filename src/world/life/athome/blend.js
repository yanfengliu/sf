// Passes from one pose of a body to another one. Every bone turns there on its own and stays on the joint of the bone before it; mixing the numbers of two poses alone would make an arm shorter while it swings.
//   blend(out, o, A, B, f, bind)      out from number o on: the pose a share f of the way from A to B (rows as in ../../assets/folk/pose.js: [R | t] of every bone); bind: where the joints are in the body at rest (p.v.it.bind)
//   turns(rows, n, size)              of n pictures of a movement one after the other (and round to the first): 1 where an arm turns so far to the next one that numbers alone will not do
import { B as BONE, COUNT, PARENT } from '../../assets/folk/rig.js';
const { sqrt } = Math, JA = new Float64Array(COUNT * 3), JB = new Float64Array(COUNT * 3), J = new Float64Array(COUNT * 3), R = new Float64Array(COUNT * 9), ORDER = [1, 0, 2]; // the long axis of a bone counts most
const joint = (M, k, bind, i, to) => { const x = bind[i * 3], y = bind[i * 3 + 1], z = bind[i * 3 + 2]; for (let r = 0; r < 3; r++) to[i * 3 + r] = M[k + r * 4] * x + M[k + r * 4 + 1] * y + M[k + r * 4 + 2] * z + M[k + r * 4 + 3]; };

const ARMS = ['armL', 'foreL', 'armR', 'foreR'].map(n => BONE[n] * 12), FAR = .87; // cosine of 30 degrees: half way an arm is 3 % shorter there
export function turns(rows, n, size) { const out = new Uint8Array(n); for (let k = 0; k < n; k++) { const a = k * size, b = (k + 1) % n * size; for (const i of ARMS) for (let c = 0; c < 3; c++) { let d = 0, l = 0; for (let r = 0; r < 12; r += 4) { d += rows[a + i + r + c] * rows[b + i + r + c]; l += rows[a + i + r + c] ** 2; } if (d < FAR * l) out[k] = 1; } } return out; }

export function blend(out, o, A, B, f, bind) {
  const g = 1 - f; for (let i = 0; i < COUNT; i++) {
    const k = i * 12, m = i * 9, p = PARENT[i]; joint(A, k, bind, i, JA); joint(B, k, bind, i, JB); let bad = false;
    // the turn: in between, then square again, as long as it was
    for (let n = 0; n < 3; n++) { const c = ORDER[n]; let x = A[k + c] * g + B[k + c] * f, y = A[k + 4 + c] * g + B[k + 4 + c] * f, z = A[k + 8 + c] * g + B[k + 8 + c] * f; const size = sqrt(B[k + c] ** 2 + B[k + 4 + c] ** 2 + B[k + 8 + c] ** 2); for (let q = 0; q < n; q++) { const e = ORDER[q], s = R[m + e] ** 2 + R[m + 3 + e] ** 2 + R[m + 6 + e] ** 2, d = (x * R[m + e] + y * R[m + 3 + e] + z * R[m + 6 + e]) / (s || 1); x -= R[m + e] * d; y -= R[m + 3 + e] * d; z -= R[m + 6 + e] * d; } const l = sqrt(x * x + y * y + z * z); if (!(l > size * .1)) { bad = true; break; } const s = size / l; R[m + c] = x * s; R[m + 3 + c] = y * s; R[m + 6 + c] = z * s; }
    if (bad) { const M = f < .5 ? A : B; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) R[m + r * 3 + c] = M[k + r * 4 + c]; } // turned right round: no way in between
    // the place: where the joint sits on the bone before it, seen from that bone
    if (p < 0) for (let c = 0; c < 3; c++) J[i * 3 + c] = JA[i * 3 + c] * g + JB[i * 3 + c] * f;
    else {
      const a = p * 12, b = p * 9; let u = 0, v = 0, w = 0; for (let n = 0; n < 2; n++) { const M = n ? B : A, Q = n ? JB : JA, h = n ? f : g, x = Q[i * 3] - Q[p * 3], y = Q[i * 3 + 1] - Q[p * 3 + 1], z = Q[i * 3 + 2] - Q[p * 3 + 2], s = h / (M[a] ** 2 + M[a + 4] ** 2 + M[a + 8] ** 2 || 1); u += (M[a] * x + M[a + 4] * y + M[a + 8] * z) * s; v += (M[a + 1] * x + M[a + 5] * y + M[a + 9] * z) * s; w += (M[a + 2] * x + M[a + 6] * y + M[a + 10] * z) * s; }
      for (let r = 0; r < 3; r++) J[i * 3 + r] = J[p * 3 + r] + R[b + r * 3] * u + R[b + r * 3 + 1] * v + R[b + r * 3 + 2] * w;
    }
    for (let r = 0; r < 3; r++) { let t = J[i * 3 + r]; for (let c = 0; c < 3; c++) { const v = R[m + r * 3 + c]; out[o + k + r * 4 + c] = v; t -= v * bind[i * 3 + c]; } out[o + k + r * 4 + 3] = t; }
  }
}
