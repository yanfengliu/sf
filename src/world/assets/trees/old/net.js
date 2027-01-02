// From the distance of form.js to triangles: a corner in every small cube the skin runs through, placed where it runs (surface nets). Only blocks of cubes the skin can reach are looked at, so a tree of eight metres goes down to some millimetres.
//   net(form, size, { light, S }) -> { pos, nor, dat, uv, idx }     size: width of a cube in metres
// The corners carry what the program of the far bark wants to know (BARK_V in shaders.js): normal and 1, light, share and time of the sway, thickness; and burl and cut of form.js.
const B = 8, N1 = B + 1, LOW = -0.30, sat = x => x < 0 ? 0 : x > 1 ? 1 : x;
const key = (i, j, k) => (i + 1024) + (j + 1024) * 2048 + (k + 1024) * 4194304;

export function net(form, size, { light = null, S }) {
  const wide = size * B, half = wide * Math.sqrt(3) / 2, blocks = new Map(), seen = new Set();
  const claim = (a, b, r) => { const e = r + 0.05, lo = [0, 1, 2].map(c => Math.floor((Math.min(a[c], b[c]) - e) / wide)), hi = [0, 1, 2].map(c => Math.floor((Math.max(a[c], b[c]) + e) / wide)); for (let x = lo[0]; x <= hi[0]; x++) for (let y = Math.max(lo[1], Math.floor(LOW / wide)); y <= hi[1]; y++) for (let z = lo[2]; z <= hi[2]; z++) seen.add(key(x, y, z)); };
  for (const s of form.seg) claim(s.a, [s.a[0] + s.d[0], s.a[1] + s.d[1], s.a[2] + s.d[2]], Math.max(s.ra, s.rb)); for (const w of form.warts) claim(w.p, w.p, w.r); for (const w of form.stubs) claim(w.p, w.p, w.r + w.l);
  const V = new Float32Array(N1 * N1 * N1), P = [], I = []; let n = 0;
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (const k of seen) {
    const bx = k % 2048 - 1024, by = Math.floor(k / 2048) % 2048 - 1024, bz = Math.floor(k / 4194304) - 1024, x0 = bx * wide, y0 = by * wide, z0 = bz * wide, mid = form.dist(x0 + wide / 2, y0 + wide / 2, z0 + wide / 2);
    if (mid < 0.9 ? Math.abs(mid) > half * 1.5 + 0.05 : !near(form, x0, y0, z0, wide)) continue;
    let lo = false, hi = false; for (let c = 0, e = 0; c < N1; c++) for (let b = 0; b < N1; b++) for (let a = 0; a < N1; a++, e++) { const d = V[e] = form.dist(x0 + a * size, y0 + b * size, z0 + c * size); if (d < 0) lo = true; else hi = true; } if (!lo || !hi) continue;
    const ids = new Int32Array(B * B * B).fill(-1), turn = new Uint8Array(B * B * B); blocks.set(k, { ids, turn, bx, by, bz });
    for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
      const e = a + b * N1 + c * N1 * N1, v = [V[e], V[e + 1], V[e + N1], V[e + N1 + 1], V[e + N1 * N1], V[e + N1 * N1 + 1], V[e + N1 * N1 + N1], V[e + N1 * N1 + N1 + 1]]; let m = 0; for (let q = 0; q < 8; q++) if (v[q] < 0) m |= 1 << q; if (m === 0 || m === 255) continue;
      let x = 0, y = 0, z = 0, t = 0; for (const [p, q] of E) { if ((v[p] < 0) === (v[q] < 0)) continue; const f = v[p] / (v[p] - v[q]); x += (p & 1) + ((q & 1) - (p & 1)) * f; y += (p >> 1 & 1) + ((q >> 1 & 1) - (p >> 1 & 1)) * f; z += (p >> 2) + ((q >> 2) - (p >> 2)) * f; t++; }
      const o = a + b * B + c * B * B; ids[o] = n++; P.push(x0 + (a + x / t) * size, y0 + (b + y / t) * size, z0 + (c + z / t) * size); const s = v[0] < 0; turn[o] = (s !== v[1] < 0 ? (s ? 1 : 2) : 0) | (s !== v[2] < 0 ? (s ? 4 : 8) : 0) | (s !== v[4] < 0 ? (s ? 16 : 32) : 0);
    }
  }
  const id = (q, a, b, c) => { let { bx, by, bz } = q; if (a < 0) { a += B; bx--; } if (b < 0) { b += B; by--; } if (c < 0) { c += B; bz--; } const o = bx === q.bx && by === q.by && bz === q.bz ? q : blocks.get(key(bx, by, bz)); return o ? o.ids[a + b * B + c * B * B] : -1; };
  const quad = (a, b, c, d, out) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (out) I.push(a, c, b, a, d, c); else I.push(a, b, c, a, c, d); };
  for (const q of blocks.values()) for (let c = 0; c < B; c++) for (let b = 0; b < B; b++) for (let a = 0; a < B; a++) {
    const t = q.turn[a + b * B + c * B * B]; if (!t) continue; const here = id(q, a, b, c);
    if (t & 3) quad(here, id(q, a, b - 1, c), id(q, a, b - 1, c - 1), id(q, a, b, c - 1), t & 2); // an edge along x
    if (t & 12) quad(here, id(q, a, b, c - 1), id(q, a - 1, b, c - 1), id(q, a - 1, b, c), t & 8);
    if (t & 48) quad(here, id(q, a - 1, b, c), id(q, a - 1, b - 1, c), id(q, a, b - 1, c), t & 32);
  }
  const pos = new Float32Array(P), nor = new Int8Array(n * 4), dat = new Uint8Array(n * 4), uv = new Uint8Array(n * 4), e = Math.min(0.003, size * 0.6);
  for (let i = 0; i < n; i++) {
    const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2], a = form.dist(x + e, y - e, z - e), b = form.dist(x - e, y - e, z + e), c = form.dist(x - e, y + e, z - e), d = form.dist(x + e, y + e, z + e); let u = a - b - c + d, v = -a - b + c + d, w = -a + b - c + d; const l = Math.hypot(u, v, w) || 1; u /= l; v /= l; w /= l;
    let shut = 0; for (const [s, k] of [[0.008, 0.30], [0.022, 0.32], [0.055, 0.30]]) shut += k * sat((s - form.dist(x + u * s, y + v * s, z + w * s)) / s); // how deep in a cleft: the sky it does not see
    const q = form.what(x, y, z), nd = S.n[q.node], p = S.n[nd.par] ?? nd, sky = light ? light.at([x, y, z], 0.4).ao : 1;
    nor.set([u, v, w].map(t => Math.round(t * 127)), i * 4); nor[i * 4 + 3] = 127; dat.set([sky * (1 - 0.85 * shut), p.w + (nd.w - p.w) * q.t, (nd.limb * 0.618034) % 1, Math.min(1, q.thick / 0.09)].map(t => Math.round(sat(t) * 255)), i * 4); uv.set([q.burl, q.cut, shut, 0].map(t => Math.round(sat(t) * 255)), i * 4);
  }
  return { pos, nor, dat, uv, idx: new Uint32Array(I), n };
}
// Whether any wood lies in a block whose middle knows of none.
function near(form, x, y, z, w) { for (const a of [0, 1]) for (const b of [0, 1]) for (const c of [0, 1]) if (form.dist(x + a * w, y + b * w, z + c * w) < 0.9) return true; return false; }
