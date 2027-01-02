// Builds the tree of boxes away from the page. In: T, nine numbers a triangle, and kind; out: the nodes, and the triangles as the card wants them (trace.js).
import { tree, boxes } from './tree.js';
export function grow({ T, kind, n, let: through = [], level = false }) {
  const B = new Float32Array(n * 6); for (let t = 0, i = 0, o = 0; t < n; t++, i += 9, o += 6) for (let k = 0; k < 3; k++) { const a = T[i + k], b = T[i + 3 + k], c = T[i + 6 + k]; B[o + k] = Math.min(a, b, c); B[o + 3 + k] = Math.max(a, b, c); }
  const t = tree(B, n, { level }), tri = new Float32Array(n * 12); for (let i = 0, o = 0; i < n; i++, o += 12) { const q = t.order[i], a = q * 9, k = kind[q]; for (let j = 0; j < 3; j++) { tri[o + j] = T[a + j]; tri[o + 4 + j] = T[a + 3 + j] - T[a + j]; tri[o + 8 + j] = T[a + 6 + j] - T[a + j]; } tri[o + 3] = through[k] ?? 0; tri[o + 7] = k; }
  return { nodes: t.nodes, tri, n, count: t.n, levels: t.levels, order: level ? t.order : null };
}
void boxes; if (typeof self !== 'undefined' && typeof window === 'undefined') self.onmessage = e => { try { const r = grow(e.data); self.postMessage(r, [r.nodes.buffer, r.tri.buffer]); } catch (err) { self.postMessage({ failed: String(err.stack || err) }); } };
