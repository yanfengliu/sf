// What is painted on parking lots and courts of a grown sheet, from its yard.bin: the lines between the stalls, the lines of the games. Off the main thread, after the streets (grow.js).
import { GROUND as M } from '../heights.js';
import { LIFT, PAINT } from './flat.js';
import earcut from 'earcut'; import { COURT, FINE, TURN } from './yards.js'; import { coats, within } from './outlines.js';
import { fields, pastEdge } from './fields.js';
export function lots(Y, { O, lay: street, box, PLACE }) {
  const lay = pastEdge(Y, street, PLACE.LOT);
  const [x0, z0] = box, ok = k => k === PLACE.LOT || k === PLACE.GREEN, line = (x, z, dx, dz, hl, hw, wear, seed) => { const P = (u, v) => [x + dx * u - dz * v, z + dz * u + dx * v, v, u], a = hl + 0.015, b = hw + 0.015; return lay.over([P(-a, -b), P(a, -b), P(a, b), P(-a, b)], ok, (q, nx, nz) => { const id = q.map(p => O.v(p[0], p[1] + LIFT.paint, p[2], nx, 1, nz, 0, p[3], p[4], hw, hl, M.PAINT, PAINT.ON_BRICK, wear, seed)); for (let i = 1; i < id.length - 1; i++) O.face(id[0], id[i], id[i + 1], nx, 1, nz); }); };
  // Coats: courts, playgrounds, pools with their true outlines, each a little above the ones it lies on.
  const C = coats(Y, box);
  C.forEach((c, n) => { const [mx, mz] = c.rings[0][0], under = C.slice(0, n).filter(q => within(q, mx, mz)).length, up = c.field ? 0.003 : LIFT.coat + 0.0008 * Math.min(2, under), flat = [], holes = [], at = []; for (const r of c.rings) { if (at.length) holes.push(at.length); for (const p of r) { at.push(p); flat.push(p[0], p[1]); } } const T = earcut(flat, holes); for (let i = 0; i < T.length; i += 3) { const [a, b, d] = [at[T[i]], at[T[i + 1]], at[T[i + 2]]], q = (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]) > 0 ? [a, b, d] : [a, d, b]; lay.over(q.map(p => [p[0], p[1], 0, 0]), ok, (v, nx, nz) => { const id = v.map(p => O.v(p[0], p[1] + up, p[2], nx, 1, nz, 0, 0, 0, 9, 0, M.LOT, 1, c.look, 128)); for (let k = 1; k < id.length - 1; k++) O.face(id[0], id[k], id[k + 1], nx, 1, nz); }); } });
  // The lines of these fields are fibres in the turf. A narrow coat
  // stays visible from the stands even when the street paint has worn off.
  if (Y.football) {
    const chalk = Y.ink[1];
    const panel = (points, look, lift = 0.0041) => {
      lay.over(points.map(p => [...p, 0, 0]), ok, (q, nx, nz) => {
        const id = q.map(p => O.v(p[0], p[1] + lift, p[2], nx, 1, nz, 0, 0, 0, 9, 0, M.LOT, 1, look, 128));
        for (let j = 1; j < id.length - 1; j++) O.face(id[0], id[j], id[j + 1], nx, 1, nz);
      });
    };
    fields(Y, C, (x, z, dx, dz, h, w) => {
      const p = (u, v) => [x + u * dx - v * dz, z + u * dz + v * dx];
      panel([p(-h, -w), p(h, -w), p(h, w), p(-h, w)], chalk, 0.0054);
    }, panel);
  }
  // Between two stalls lies one line.
  for (let i = 0; i < Y.sk.length / 4; i++) { const x = x0 + Y.sa[i * 3] / FINE, z = z0 + Y.sa[i * 3 + 1] / FINE, t = Y.sa[i * 3 + 2] / TURN, dx = Math.cos(t), dz = Math.sin(t), n = Y.sk[i * 4], w = Y.sk[i * 4 + 1] / 50, d = Y.sk[i * 4 + 2] / 25, wear = 60 + Y.sk[i * 4 + 3] * 0.6; for (let k = 0; k <= n; k++) line(x + dx * w * k - dz * d / 2, z + dz * w * k + dx * d / 2, -dz, dx, d / 2, 0.05, Math.min(235, wear + ((k * 73 + i * 31) % 40) - 20), (k * 37 + i * 11) & 255); }
  // Courts in their own frame: u along the length, v across.
  for (let i = 0; i < Y.ck.length; i++) {
    const cx = x0 + Y.ca[i * 5] / FINE, cz = z0 + Y.ca[i * 5 + 1] / FINE, t = Y.ca[i * 5 + 2] / TURN, dx = Math.cos(t), dz = Math.sin(t), L = Y.ca[i * 5 + 3] / FINE, B = Y.ca[i * 5 + 4] / FINE, code = Y.ck[i], wear = 40 + (i * 53) % 90; let hw = 0.025;
    const seg = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.02) return; const n = Math.ceil(l / 12), eu = (b[0] - a[0]) / l, ev = (b[1] - a[1]) / l; for (let k = 0; k < n; k++) { const s = (k + 0.5) / n, u = a[0] + (b[0] - a[0]) * s, v = a[1] + (b[1] - a[1]) * s; line(cx + dx * u - dz * v, cz + dz * u + dx * v, dx * eu - dz * ev, dz * eu + dx * ev, l / n / 2 + 0.01, hw, wear, i * 17 & 255); } }, rect = (u0, v0, u1, v1) => { seg([u0, v0], [u1, v0]); seg([u1, v0], [u1, v1]); seg([u1, v1], [u0, v1]); seg([u0, v1], [u0, v0]); }, arc = (u, v, r, a0, a1) => { const n = Math.max(6, Math.ceil(Math.abs(a1 - a0) * Math.sqrt(r) * 4)), P = k => { const a = a0 + (a1 - a0) * k / n; return [u + Math.cos(a) * r, v + Math.sin(a) * r]; }; for (let k = 0; k < n; k++) seg(P(k), P(k + 1)); }, H = L / 2, K = B / 2, PI = Math.PI;
    if (code === COURT.TENNIS || code === COURT.SINGLES) { const s = L / 23.77, in_ = code === COURT.SINGLES ? K : K - 1.37 * s, sv = 6.40 * s; rect(-H, -K, H, K); if (in_ < K) { seg([-H, -in_], [H, -in_]); seg([-H, in_], [H, in_]); } for (const e of [-1, 1]) { seg([e * sv, -in_], [e * sv, in_]); seg([e * H, 0], [e * (H - 0.12), 0]); } seg([-sv, 0], [sv, 0]); }
    else if (code === COURT.PICKLEBALL) { const s = L / 13.41; rect(-H, -K, H, K); for (const e of [-1, 1]) { seg([e * 2.13 * s, -K], [e * 2.13 * s, K]); seg([e * 2.13 * s, 0], [e * H, 0]); } }
    else if (code === COURT.VOLLEYBALL) { rect(-H, -K, H, K); seg([0, -K], [0, K]); for (const e of [-1, 1]) seg([e * L / 6, -K], [e * L / 6, K]); }
    else if (code === COURT.FOUR_SQUARE) { rect(-H, -K, H, K); seg([0, -K], [0, K]); seg([-H, 0], [H, 0]); }
    else if (code === COURT.SOCCER) { const s = Math.min(1, L / 100), pen = Math.min(16.5 * s, L * 0.2), wide = Math.min(20.15 * s, K * 0.72), r = 9.15 * s; hw = 0.05; rect(-H, -K, H, K); seg([0, -K], [0, K]); arc(0, 0, r, 0, 2 * PI); for (const e of [-1, 1]) { rect(e * H, -wide, e * (H - pen), wide); rect(e * H, -wide * 0.455, e * (H - pen / 3), wide * 0.455); const a = Math.acos(Math.min(1, pen / 3 / r)); arc(e * (H - pen * 2 / 3), 0, r, e > 0 ? PI - a : -a, e > 0 ? PI + a : a); } }
    else { // basketball, whole or half: u = 0 at the middle of the court, or of the half
      const s = B / 15.24, half = code === COURT.HALF, ends = half ? [-1] : [-1, 1]; rect(-H, -K, H, K); if (!half) { seg([0, -K], [0, K]); arc(0, 0, 1.83 * s, 0, 2 * PI); } else arc(H, 0, 1.83 * s, PI / 2, PI * 1.5);
      for (const e of ends) { const U = u => e * (H - u * s), hoop = 1.575, three = 6.02 * s, key = 5.79; seg([U(0), -2.44 * s], [U(key), -2.44 * s]); seg([U(key), -2.44 * s], [U(key), 2.44 * s]); seg([U(key), 2.44 * s], [U(0), 2.44 * s]); arc(U(key), 0, 1.83 * s, e > 0 ? PI / 2 : -PI / 2, e > 0 ? PI * 1.5 : PI / 2); arc(U(hoop), 0, three, e > 0 ? PI / 2 : -PI / 2, e > 0 ? PI * 1.5 : PI / 2); for (const w of [-1, 1]) seg([U(0), w * three], [U(hoop), w * three]); } }
  }
}
