import * as THREE from 'three';
import { crown } from './finders.js';

// The way the wheel moves the camera: along one path, down which it finds its way back.
// Going in, the path is the straight line to whatever is under the cursor. Going out it leads away from there, but never through anything: it rises over the houses and trees behind the camera first
// and then draws back at an even angle, while the view tips down just far enough to keep the place in the picture. Turning the wheel the other way follows the same path home, to the same spot and the same view.
// `l` counts how far along the path the camera is, in logarithms of the distance to the goal: the same turn of the wheel always changes the size of things by the same share. Down in a street, where the goal may be far off, the height counts instead.
const { clamp } = THREE.MathUtils, DEG = Math.PI / 180, BASE = 25 * DEG, STEEP = 90 * DEG, TOP = 5200, MARGIN = 3.5, ROOM = 2.2, LOW = 2.6, BEHIND = 200, CLOSE = 0.7;
const smooth = t => t * t * t * (t * (t * 6 - 15) + 10);
export class Zoom {
  constructor(sf) { Object.assign(this, { sf, l: 0, goal: 0, v: 0, path: null }); }
  get busy() { return this.path && (Math.abs(this.goal - this.l) > 2e-4 || Math.abs(this.v) > 2e-3); }
  // What stands within a few metres of a line that leads away from the camera: the highest point for every metre (`T`), and the ground there (`G`). If the camera stands under trees also how far their crowns reach (`out`) and how low they hang (`low`).
  ridge(x0, z0, y0, bx, bz) {
    let out = 0, low = 1e9; const T = new Float32Array(BEHIND + 1).fill(-1e9), G = new Float32Array(BEHIND + 1), sf = this.sf, F = sf.dress?.trees?.forest;
    for (let r = 0; r <= BEHIND; r++) { const x = x0 + bx * r, z = z0 + bz * r; G[r] = sf.groundAt(x, z); if (r) for (const s of [-1.6, 0, 1.6]) T[r] = Math.max(T[r], sf.solids?.inside(x - bz * s, z + bx * s)?.top ?? -1e9); }
    if (F?.n) { const { step, trim } = F.columns, C = 48, x1 = x0 + bx * BEHIND, z1 = z0 + bz * BEHIND; for (let a = Math.max(0, Math.floor((Math.min(x0, x1) - 8) / C) - F.cx0); a <= Math.floor((Math.max(x0, x1) + 8) / C) - F.cx0; a++) for (let b = Math.max(0, Math.floor((Math.min(z0, z1) - 8) / C) - F.cz0); b <= Math.floor((Math.max(z0, z1) + 8) / C) - F.cz0; b++) { const k = F.key(a, b); for (let i = F.start[k], e = F.start[k + 1]; i < e; i++) {
      const dx = F.C[i * 4] - x0, dz = F.C[i * 4 + 2] - z0, along = dx * bx + dz * bz, off = Math.abs(dx * bz - dz * bx); if (Math.abs(along) > BEHIND + 20 || off > 15) continue; const c = crown(F, i), R = c.R + 0.4, half = Math.sqrt(R * R - off * off); if (!(off < R) || along + half < 0 || along - half > BEHIND) continue;
      if (along - half < 0.5) { const base = c.y + Math.max(c.cy - c.ry, Math.floor(F.D[i * step + trim] * 0.25 + 0.5) * 0.1); if (base > y0 + 0.2) { out = Math.max(out, along + half); low = Math.min(low, base); } continue; }
      const top = c.y + c.H; for (let r = Math.max(0, Math.floor(along - half)); r <= Math.min(BEHIND, Math.ceil(along + half)); r++) T[r] = Math.max(T[r], top); } } }
    for (let r = 0; r <= out + 1; r++) if (Math.max(T[r], G[r]) > low - 1) out = 0; return { T, G, out, low }; // no way out below the leaves
  }
  // eye: where the camera is, ray: direction to the goal, d: distance to it.
  lay(eye, ray, d, view) {
    const h = Math.hypot(ray.x, ray.z), b = h > 0.12 ? [-ray.x / h, -ray.z / h] : [-view.x / Math.hypot(view.x, view.z), -view.z / Math.hypot(view.x, view.z)], el = Math.asin(clamp(-ray.y, -1, 1)), level = el > 0.02, D = level ? d : Math.min(d, 60);
    // In the upright plane through the goal: r metres back from here, y up. The goal lies ahead at -gr; when the cursor points at the sky or up a wall the path turns about the ground ahead instead.
    const y0 = eye.y, g0 = this.sf.groundAt(eye.x, eye.z), gr = level ? D * Math.cos(el) : D, gy = level ? y0 - D * Math.sin(el) : Math.min(y0 - 0.5, g0), { T, G, out, low } = this.ridge(eye.x, eye.z, eye.y, ...b), L = [0], RR = [0], Y = [y0]; let r = 0, y = y0, l = 0, th = Math.max(el, 0);
    for (let n = 0; n < 1400 && y < TOP && r < 14000; n++) {
      const far = Math.max(5, Math.min(Math.hypot(r + gr, y - gy), 10 + 2.4 * Math.max(0, y - g0))), step = Math.max(0.2, far * 0.018); let need = Math.max(el, BASE); if (r < BEHIND && y < g0 + 160) for (let q = Math.max(0, Math.ceil(r - 2)); q <= BEHIND; q++) { const up = T[q] + MARGIN - y, hill = G[q] + LOW - y; if (up > 0) need = Math.max(need, Math.atan2(up, Math.max(0, q - r - ROOM))); if (hill > 0) need = Math.max(need, Math.atan2(hill, Math.max(0, q - r) + 1.5)); } // straight up where a wall is right behind need = Math.min(need, Math.max(STEEP, el)); if (r < out) { need = Math.min(need, Math.atan2(Math.max(0, low - 0.5 - y), out - r)); th = Math.min(th, need); } // first out from under the crown
      th += (need - th) * (1 - Math.exp(-step / (far * (need > th ? 0.035 : 0.30)))); r += Math.cos(th) * step; y += Math.sin(th) * step; l += step / far; L.push(l); RR.push(r); Y.push(y);
    }
    // How far the view tips: at the far end the goal is back under the cursor, on the way there it may sink out of the picture while the camera rises.
    const at = i => -Math.atan2(Y[i] - gy, RR[i] + gr), P = L.map((v, i) => { const w = smooth(clamp(v / 2.6, 0, 1)), full = Math.min(0, Math.max(at(i), -38 * DEG) + (level ? el : 0)); return el > BASE ? Math.min(0, at(i) + el) : full * w; });
    this.path = { eye: eye.clone(), ray: ray.clone(), d, b, L, R: RR, Y, P, end: l }; this.l = 0; this.goal = 0; return this.path;
  }
  // Position (into `out`) and extra pitch at l.
  at(l, out) {
    const p = this.path; if (l <= 0) { out.copy(p.eye).addScaledVector(p.ray, p.d * (1 - Math.exp(l))); return 0; }
    const L = p.L; let a = 0, b = L.length - 1; while (b - a > 1) { const m = a + b >> 1; if (L[m] <= l) a = m; else b = m; } const t = clamp((l - L[a]) / (L[b] - L[a] || 1), 0, 1), r = p.R[a] + (p.R[b] - p.R[a]) * t; out.set(p.eye.x + p.b[0] * r, p.Y[a] + (p.Y[b] - p.Y[a]) * t, p.eye.z + p.b[1] * r); return p.P[a] + (p.P[b] - p.P[a]) * t;
  }
  turn(n) { const p = this.path; this.goal = clamp(this.goal + n, Math.min(0, Math.log(CLOSE / p.d)), p.end); }
  // Moves along the path like a mass on a damped spring: soft at the start, soft at the end, one flowing motion while the wheel keeps turning. Returns the extra pitch since the last frame; `move` gets the way travelled.
  update(dt, move) {
    move.set(0, 0, 0); if (!this.path) return 0; if (!this.busy) { this.v = 0; return 0; } const w = 11, x = this.l - this.goal, e = Math.exp(-w * dt), t = (this.v + w * x) * dt, was = _a, p0 = this.at(this.l, was); this.v = (this.v - w * t) * e; this.l = this.goal + (x + t) * e; if (Math.abs(this.l - this.goal) < 2e-4 && Math.abs(this.v) < 2e-3) { this.l = this.goal; this.v = 0; }
    const p1 = this.at(this.l, move); move.sub(was); return p1 - p0;
  }
  drop() { this.path = null; this.v = 0; this.goal = this.l = 0; }
}
const _a = new THREE.Vector3();
