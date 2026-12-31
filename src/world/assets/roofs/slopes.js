// The slopes of a roof: what covers them, piece by piece in the planes that the house itself has built, the caps along ridges and hips, the overhang with its corners, and the gutter along the eaves. No three.js.
// skin.js puts these pieces beside those of the level parts; cover.js draws them. A slope is a plane [a, b, c]: height = c + a u + b v; where several meet, the lowest counts.
import earcut from 'earcut';
import { inPoly } from '../../buildings/geo.js';
import { roofLine } from '../../buildings/levels.js';
import { pitchOf } from '../../buildings/parts.js';

export const LAID = { TABS: 8, THICK: 9, SLATE: 10, SHAKE: 11, TILE: 12 }; // shingles of three tabs; thick ones in two layers; slates; split cedar; tiles of clay
export const PIECE = { SLOPE: 5, CAP: 6, TROUGH: 7, GUTTER: 8, FASCIA: 9 }; // the covering itself; the caps on ridge and hip; the gutter from above and from outside; the board behind it where the house leaves a corner open
const clip = (p, a, b, c) => { const o = []; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length], d = a * q[0] + b * q[1] + c, e = a * r[0] + b * r[1] + c; if (d <= 1e-7) o.push(q); if (d < -1e-7 && e > 1e-7 || d > 1e-7 && e < -1e-7) { const t = d / (d - e); o.push([q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t]); } } return o; };
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[i], r = p[(i + 1) % p.length]; s += q[0] * r[1] - r[0] * q[1]; } return Math.abs(s / 2); };
const chance = (s, k) => { const x = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };

// F: the Floor of a house, church: is it one. -> null for a house without slopes, else { planes: [{ p, laid, col, top }], quads: [[u, v, y, plane, along u, along v, across u, across v, rise across, piece, rise along, three corners?]], eaves }
export function slopesOf(r, F, church = false) {
  if (!r.roof.some(m => m.p)) return null; const { roof, st } = F, { eu, ev, nu } = roof, nv = ev.length - 1, T = st.type !== undefined, { tiled, col } = r.laid ? { tiled: r.laid === LAID.TILE, col: r.slope } : pitchOf(r.rc ?? [150, 150, 150], st, r), year = r.year ?? 1920, x = chance(r.seed, 41), steep = Math.max(...r.roof.flatMap(m => (m.p ?? []).map(q => Math.hypot(q[0], q[1]))));
  const laid = r.laid ?? (tiled ? LAID.TILE : church && steep > 0.8 ? (x < 0.75 ? LAID.SLATE : LAID.THICK) : year < 1932 && steep > 0.5 && x < 0.13 ? LAID.SHAKE : steep > 0.95 && x > 0.93 ? LAID.SLATE : x < 0.55 ? LAID.THICK : LAID.TABS);
  const planes = [], quads = [], index = new Map(), at = (q, u, v) => q[2] + q[0] * u + q[1] * v, planeOf = (k, z) => { const id = k * 64 + z; let i = index.get(id); if (i === undefined) { i = planes.length; index.set(id, i); planes.push({ p: r.roof[k].p[z], laid, col, top: -1e9 }); } return i; };
  const lowest = (k, u, v) => { let z = 0; const p = r.roof[k].p; for (let i = 1; i < p.length; i++) if (at(p[i], u, v) < at(p[z], u, v)) z = i; return z; };
  // A convex piece of a plane, cut into parallelograms and triangles.
  const lay = (s, i) => { const q = planes[i].p, up = Math.hypot(q[0], q[1]) || 1, l = Math.hypot(up, 1), P = s.map(([u, v]) => [u, v, at(q, u, v)]); for (const [u, v] of s) planes[i].top = Math.max(planes[i].top, (u * q[0] + v * q[1]) / up * l); const tri = (a, b, c, whole) => quads.push([a[0], a[1], a[2], i, b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1], c[2] - a[2], PIECE.SLOPE, b[2] - a[2], whole ? 0 : 1]); if (P.length === 4 && Math.hypot(P[0][0] + P[2][0] - P[1][0] - P[3][0], P[0][1] + P[2][1] - P[1][1] - P[3][1]) < 0.004) tri(P[0], P[1], P[3], true); else for (let j = 1; j + 1 < P.length; j++) if (area([s[0], s[j], s[j + 1]]) > 1e-3) tri(P[0], P[j], P[j + 1]); };
  // ---- the planes, cell by cell, inside the outline
  const tris = []; { const v = [], hol = []; for (const p of r.ring) v.push(p[0], p[1]); for (const h of r.holes ?? []) { hol.push(v.length / 2); for (const p of h) v.push(p[0], p[1]); } const ix = earcut(v, hol); for (let i = 0; i < ix.length; i += 3) tris.push([0, 1, 2].map(k => [v[ix[i + k] * 2], v[ix[i + k] * 2 + 1]])); }
  const rings = [r.ring, ...(r.holes ?? [])], inside = (u, v) => F.inside(u, v), used = new Uint8Array(nu * nv), kind = q => { const c = Math.max(0, r.cell[q]); return r.roof[c].p ? c : -1; }, ridges = [];
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const k = kind(j * nu + i); if (k < 0 || used[j * nu + i]) continue; let a = i + 1; while (a < nu && kind(j * nu + a) === k && !used[j * nu + a]) a++; let b = j + 1; for (; b < nv; b++) { let all = true; for (let q = i; q < a; q++) if (kind(b * nu + q) !== k || used[b * nu + q]) { all = false; break; } if (!all) break; } for (let z = j; z < b; z++) for (let q = i; q < a; q++) used[z * nu + q] = 1;
    const box = [[eu[i], ev[j]], [eu[a], ev[j]], [eu[a], ev[b]], [eu[i], ev[b]]], p = r.roof[k].p;
    p.forEach((q, z) => {
      let s = box; const cuts = []; p.forEach((w, y) => { if (y === z || s.length < 3) return; const e = [q[0] - w[0], q[1] - w[1], q[2] - w[2]]; s = clip(s, ...e); cuts.push([y, e]); }); if (s.length < 3 || area(s) < 0.02) return; const n = planeOf(k, z);
      for (const [y, e] of cuts) if (y > z) { const on = s.filter(([u, v]) => Math.abs(e[0] * u + e[1] * v + e[2]) < 1e-4 * (1 + Math.hypot(e[0], e[1]))); if (on.length >= 2) { const [A, B] = [on[0], on.at(-1)]; if (Math.hypot(A[0] - B[0], A[1] - B[1]) > 0.3) ridges.push([A, B, n, planeOf(k, y)]); } }
      // Wholly inside the outline it stays in one piece, else it is cut along the outline.
      const corners = s.every(([u, v], c) => { const w = s[(c + 1) % s.length]; return inside(u, v) && inside((u + w[0]) / 2, (v + w[1]) / 2); }) && !rings.some(R => R.some(([u, v]) => inPoly(s, u, v))); if (corners) return lay(s, n);
      for (const t of tris) { let c = t; const turn = Math.sign((s[1][0] - s[0][0]) * (s[2][1] - s[0][1]) - (s[1][1] - s[0][1]) * (s[2][0] - s[0][0])) || 1; for (let m = 0; m < s.length && c.length > 2; m++) { const A = s[m], B = s[(m + 1) % s.length], N = [(B[1] - A[1]) * turn, -(B[0] - A[0]) * turn]; if (Math.hypot(...N) > 1e-6) c = clip(c, N[0], N[1], -(N[0] * A[0] + N[1] * A[1])); } if (c.length > 2 && area(c) > 2e-3) lay(c, n); }
    });
  }
  // ---- the overhang, as the house draws it, and the gutter that hangs along it
  const eaves = [], ends = [], rings0 = r.ring, N = rings0.length, wet = r.wet ?? chance(r.seed, 43) < 0.86;
  for (let i = 0; i < N; i++) {
    const a = rings0[i], b = rings0[(i + 1) % N], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.06) continue; const t = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [t[1], -t[0]], k = r.e[i]?.k, P = (s, d) => [a[0] + t[0] * s + n[0] * d, a[1] + t[1] * s + n[1] * d], pr = roofLine(r, roof, a, b);
    for (let j = 0; j + 1 < pr.length; j++) {
      const [s0, h0, f0] = pr[j], [s1, h1, f1] = pr[j + 1]; if (s1 - s0 < 0.02 || Math.abs(h1 - h0) > 0.35 && s1 - s0 < 0.3 || f0 && f1) continue;
      const m = (s0 + s1) / 2, q0 = P(m, -0.15), q1 = P(m, -0.45), y0 = roof.at(...q0), slope = Math.max(-1.6, Math.min(1.6, (y0 - roof.at(...q1)) / 0.3)), rake = T && !!st.gable && k === 'f' && Math.abs(h1 - h0) > 0.2 * (s1 - s0), ov = k === 'p' ? 0.02 : r.e[i]?.over ?? r.over ?? (rake || Math.abs(slope) > 0.12 ? 0.38 : 0.2), d = slope * ov, c = Math.max(0, F.cell(...q0)); if (!r.roof[c].p) continue; const id = planeOf(c, lowest(c, ...q0)), in0 = 0.02 - slope * 0.12;
      const strip = (d0, y, d1, z) => { const o = P(s0, d0), e = P(s1, d0), f = P(s0, d1); quads.push([o[0], o[1], h0 + y, id, e[0] - o[0], e[1] - o[1], f[0] - o[0], f[1] - o[1], z - y, PIECE.SLOPE, h1 - h0, 0]); }; strip(-0.12, in0, ov, d); if (k !== 'p') strip(-0.5, -slope * 0.5, -0.12, in0); // a gentle rise up to the overhang, which the house has laid two centimetres higher
      const eave = { i, a, t, n, s0, s1, h0, h1, d, ov, slope, id, k, L, falls: slope < -0.12 && Math.abs(h1 - h0) < 0.02 * (s1 - s0) + 0.02 }; eaves.push(eave);
    }
  }
  // Where two overhangs meet round a corner the house leaves a notch: it is filled in the planes of both.
  const reach = new Map(); for (const A of eaves) { if (A.s1 < A.L - 0.03 || A.ov < 0.1) continue; const B = eaves.find(e => e.i === (A.i + 1) % N && e.s0 < 0.03 && e.ov > 0.1); if (!B || Math.abs(A.h1 - B.h0) > 0.12) continue; const dot = A.n[0] * B.n[0] + A.n[1] * B.n[1], out = A.t[0] * B.t[1] - A.t[1] * B.t[0]; if (out < 0.2 || dot < -0.5) continue;
    const c = [A.a[0] + A.t[0] * A.L, A.a[1] + A.t[1] * A.L], G = 1 - dot * dot, x0 = (A.ov - B.ov * dot) / G, x1 = (B.ov - A.ov * dot) / G, M = [c[0] + A.n[0] * x0 + B.n[0] * x1, c[1] + A.n[1] * x0 + B.n[1] * x1], y = A.h1; reach.set(A, { ...(reach.get(A) ?? {}), end: M }); reach.set(B, { ...(reach.get(B) ?? {}), start: M });
    for (const [e, h] of [[A, A.h1], [B, B.h0]]) { const q = planes[e.id].p, E = [c[0] + e.n[0] * e.ov, c[1] + e.n[1] * e.ov], yE = h + e.d, yM = yE + q[0] * (M[0] - E[0]) + q[1] * (M[1] - E[1]); quads.push([c[0], c[1], y, e.id, E[0] - c[0], E[1] - c[1], M[0] - c[0], M[1] - c[1], yM - y, PIECE.SLOPE, yE - y, 1]); quads.push([E[0], E[1], yE - 0.15, e.id, M[0] - E[0], M[1] - E[1], 0, 0, 0.15, PIECE.FASCIA, yM - yE, 0]); }
  }
  if (wet) for (const e of eaves) { if (!e.falls || e.k === 'p' || e.s1 - e.s0 < 0.8) continue; const o = [e.a[0] + e.t[0] * e.s0 + e.n[0] * e.ov, e.a[1] + e.t[1] * e.s0 + e.n[1] * e.ov], f = [e.a[0] + e.t[0] * e.s1 + e.n[0] * e.ov, e.a[1] + e.t[1] * e.s1 + e.n[1] * e.ov], y = e.h0 + e.d, W = 0.115, R = reach.get(e), more = p => Math.max(0, Math.min(0.6, Math.abs((p[0] - f[0]) * e.t[0] + (p[1] - f[1]) * e.t[1]))), less = p => Math.max(0, Math.min(0.6, Math.abs((p[0] - o[0]) * e.t[0] + (p[1] - o[1]) * e.t[1]))), x1 = R?.end ? more(R.end) : 0, x0 = R?.start ? less(R.start) : 0; o[0] -= e.t[0] * x0; o[1] -= e.t[1] * x0; f[0] += e.t[0] * x1; f[1] += e.t[1] * x1; const S = [f[0] - o[0], f[1] - o[1]], n = e.n;
    quads.push([o[0] - n[0] * 0.004, o[1] - n[1] * 0.004, y - 0.042, e.id, S[0], S[1], n[0] * W, n[1] * W, 0, PIECE.TROUGH, e.h1 - e.h0, 0]); quads.push([o[0] + n[0] * W, o[1] + n[1] * W, y - 0.115, e.id, S[0], S[1], n[0] * 0.012, n[1] * 0.012, 0.108, PIECE.GUTTER, e.h1 - e.h0, 0]); for (const [c, on] of [[o, !R?.start], [f, !R?.end]]) if (on) quads.push([c[0], c[1], y - 0.115, e.id, n[0] * W, n[1] * W, 0, 0, 0.108, PIECE.GUTTER, 0, 0]);
  }
  // ---- caps on ridges and hips: a row of bent pieces, each lapping over the next, a palm's breadth down on either side
  const wide = tiled ? 0.125 : 0.15, thick = tiled ? 0.05 : 0.016; for (const [A, B, m, n] of ridges) {
    const L = Math.hypot(B[0] - A[0], B[1] - A[1]), t = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], cut = [0, L]; for (const R of rings) for (let i = 0; i < R.length; i++) { const p = R[i], q = R[(i + 1) % R.length], e = [q[0] - p[0], q[1] - p[1]], D = t[0] * e[1] - t[1] * e[0]; if (Math.abs(D) < 1e-6) continue; const s = ((p[0] - A[0]) * e[1] - (p[1] - A[1]) * e[0]) / D, w = ((p[0] - A[0]) * t[1] - (p[1] - A[1]) * t[0]) / D; if (w >= -1e-6 && w <= 1 + 1e-6 && s > 0 && s < L) cut.push(s); } cut.sort((a, b) => a - b);
    for (let i = 0; i + 1 < cut.length; i++) { let s0 = cut[i], s1 = cut[i + 1]; if (s1 - s0 < 0.25) continue; const mid = (s0 + s1) / 2; if (!inside(A[0] + t[0] * mid, A[1] + t[1] * mid)) continue;
      // It runs on to the edge of the overhang.
      for (const end of [0, 1]) { const s = end ? s1 : s0, p = [A[0] + t[0] * s, A[1] + t[1] * s]; let far = 0; for (const e of eaves) { const dx = p[0] - e.a[0], dy = p[1] - e.a[1], al = dx * e.t[0] + dy * e.t[1], off = dx * e.n[0] + dy * e.n[1]; if (Math.abs(off) > 0.05 || al < e.s0 - 0.05 || al > e.s1 + 0.05) continue; const g = (t[0] * e.n[0] + t[1] * e.n[1]) * (end ? 1 : -1); if (g > 0.2) far = far ? Math.min(far, e.ov / g) : e.ov / g; } far = Math.min(far, 0.62); if (end) s1 += far; else s0 -= far; }
      const p = planes[m].p, o = [A[0] + t[0] * s0, A[1] + t[1] * s0], l = s1 - s0, y = at(p, ...o), rise = (p[0] * t[0] + p[1] * t[1]) * l, flip = rise < -0.02; for (const id of [m, n]) { const q = planes[id].p; let c = [-t[1], t[0]]; const other = planes[id === m ? n : m].p; if (at(q, o[0] + c[0], o[1] + c[1]) > at(other, o[0] + c[0], o[1] + c[1])) c = [t[1], -t[0]]; const g = q[0] * c[0] + q[1] * c[1], w = wide / Math.hypot(1, g), base = flip ? [o[0] + t[0] * l, o[1] + t[1] * l, y + rise] : [o[0], o[1], y], sg = flip ? -1 : 1; quads.push([base[0], base[1], base[2] + thick * 1.25, id, t[0] * l * sg, t[1] * l * sg, c[0] * w, c[1] * w, g * w - thick * 0.6, PIECE.CAP, Math.abs(rise), 0]); } } // from its low end upwards
  }
  return quads.length ? { planes, quads, eaves, laid } : null;
}
