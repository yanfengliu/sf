import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';

// Reduce a mesh { P: positions, T: triangles } to about `tris` triangles. `attrs` are [values, size, weight] that should survive too, `lock` marks points that may not move.
export async function simplify(m, tris, attrs = [], { error = 0.05, lock = null, flags = [] } = {}) {
  await MeshoptSimplifier.ready; const n = m.P.length / 3, S = attrs.reduce((s, a) => s + a[1], 0), A = new Float32Array(n * Math.max(1, S)), W = []; let o = 0; for (const [d, s, w] of attrs) { for (let v = 0; v < n; v++) for (let c = 0; c < s; c++) A[v * S + o + c] = d[v * s + c]; o += s; for (let c = 0; c < s; c++) W.push(w); }
  if (!S) { const [i, e] = MeshoptSimplifier.simplify(Uint32Array.from(m.T), Float32Array.from(m.P), 3, Math.min(m.T.length, Math.round(tris) * 3), error, flags); return { T: Int32Array.from(i), error: e }; }
  const [idx, err] = MeshoptSimplifier.simplifyWithAttributes(Uint32Array.from(m.T), Float32Array.from(m.P), 3, A, S, W, lock, Math.min(m.T.length, Math.round(tris) * 3), error, flags); return { T: Int32Array.from(idx), error: err };
}
