// Wheel of the buses, 305/70 R 22.5 on polished aluminium. In front the dome of the disc stands out of the rim, behind the same wheel sits the other way round as the outer one of twins, a deep dish.
// So one mesh serves both axles: towards +x the front face, towards -x the dish. Read from photographs of 8806: ten nuts on a circle of 335 mm, bore 281 mm, face 6 cm outside the rim.
import { spin, face, clamp, Buf } from './mesh.js';
import { L } from './look.js';

export const WHEEL = { front: 1.103, rear: 1.146, twin: 0.335 }; // x of the middle of the tyre; twin: distance to the inner one
const TWO = Math.PI * 2;
// What differs between vehicles: half the section of the tyre [x, radius] from the rim to the tread, surfaces of the rim in front and behind, nuts, and whether orange tags show if a nut turns.
const MUNI = { tyre: [[0.1245, 0.3005], [0.148, 0.405], [0.1335, 0.477], [0.108, 0.490]], rim: L.polish, dish: L.dish, nut: L.nut, hub: L.hub, tags: true };
export const COACH = { tyre: [[0.1265, 0.3005], [0.155, 0.412], [0.140, 0.500], [0.113, 0.514]], rim: L.polish, dish: L.dish, nut: L.steel, hub: L.polish2, tags: false }, RED = { ...COACH, rim: L.redW, dish: L.redWD, nut: L.nut, hub: L.silverW };
// The disc: x over radius, seen from its front; `t` its thickness.
const DISC = [[0.140, 0.183], [0.190, 0.183], [0.203, 0.174], [0.272, 0.094]], discX = r => { let i = 0; while (i < DISC.length - 2 && r > DISC[i + 1][0]) i++; const [a, b] = [DISC[i], DISC[i + 1]]; return a[1] + (b[1] - a[1]) * clamp((r - a[0]) / (b[0] - a[0])); };
const HOLES = 10, HR = 0.2395;
// Conical part of the disc between two radii with ten round openings; s +1 its front, -1 its back.
function cone(b, s, r0, r1, m, off, n = 7) {
  const k = (discX(r0) - discX(r1)) / (r1 - r0), l = Math.hypot(1, k); b.use(m); const put = (z, y) => { const r = Math.hypot(z, y); return b.v(discX(r) + off, y, z, s / l, s * k * y / r / l, s * k * z / r / l); };
  for (let i = 0; i < HOLES; i++) { const w0 = (i - 0.5) / HOLES * TWO, d = TWO / HOLES / 2, O = [], H = []; for (let j = 0; j <= 2; j++) O.push([Math.sin(w0 + d * j) * r1, Math.cos(w0 + d * j) * r1]); for (let j = 2; j >= 0; j--) O.push([Math.sin(w0 + d * j) * r0, Math.cos(w0 + d * j) * r0]);
    const c = [Math.sin(w0 + d) * HR, Math.cos(w0 + d) * HR], e = [Math.sin(w0 + d), Math.cos(w0 + d)]; for (let j = 0; j < n; j++) { const a = j / n * TWO + Math.PI / n, u = Math.cos(a) * 0.0212, v = Math.sin(a) * 0.0308; H.push([c[0] + e[0] * u + e[1] * v, c[1] + e[1] * u - e[0] * v]); }
    // triangles between the outline of the sector and the opening: always the shorter way across
    const A = O.map(p => put(...p)), B = H.map(p => put(...p)), ang = p => Math.atan2((p[0] - c[0]) * e[1] - (p[1] - c[1]) * e[0], (p[0] - c[0]) * e[0] + (p[1] - c[1]) * e[1]), so = O.map((p, j) => [ang(p), j]).sort((x, y) => x[0] - y[0]), sh = H.map((p, j) => [ang(p), j]).sort((x, y) => x[0] - y[0]); let p = 0, q = 0; const no = so.length, nh = sh.length, AO = j => so[j % no][0] + (j >= no ? TWO : 0), AH = j => sh[j % nh][0] + (j >= nh ? TWO : 0);
    while (p < no || q < nh) { const a = A[so[p % no][1]], h = B[sh[q % nh][1]]; if (q >= nh || (p < no && AO(p + 1) < AH(q + 1))) { face(b, a, A[so[(p + 1) % no][1]], h); p++; } else { face(b, a, B[sh[(q + 1) % nh][1]], h); q++; } } }
}
function nuts(b, s, x, h, m, seg, tags) {
  for (let i = 0; i < 10; i++) { const w = (i + 0.5) / 10 * TWO, y = Math.cos(w) * 0.1675, z = Math.sin(w) * 0.1675, top = b.use(m) && b.v(x + s * h, y, z, s, 0, 0), T = [], A = [], B = []; for (let j = 0; j < seg; j++) { const a = j / seg * TWO + i, c = Math.cos(a), d = Math.sin(a), r = 0.0185; T.push(b.v(x + s * h, y + c * r * 0.86, z + d * r * 0.86, s, c * 0.3, d * 0.3)); A.push(b.v(x + s * h, y + c * r * 0.86, z + d * r * 0.86, s * 0.4, c, d)); B.push(b.v(x, y + c * r, z + d * r, 0, c, d)); } for (let j = 0; j < seg; j++) { const k = (j + 1) % seg; face(b, top, T[j], T[k]); face(b, A[j], B[j], B[k]); face(b, A[j], B[k], A[k]); }
    if (tags) { b.use(L.tag); const g = i % 2 ? 1 : -1, ty = -Math.sin(w) * g, tz = Math.cos(w) * g, ry = Math.cos(w), rz = Math.sin(w), P = [[0.050, 0], [0.012, 0.0255], [-0.019, 0.018], [-0.0265, 0], [-0.019, -0.018], [0.012, -0.0255]].map(([u, v]) => b.v(x + s * h * 0.42, y + ty * u + ry * v, z + tz * u + rz * v, s, 0, 0)); for (let j = 1; j < 5; j++) face(b, P[0], P[j], P[j + 1]); } }
}
// From twenty-five metres on: the ten openings are a dark ring, the nuts a band of colour.
function middle(at, b, st) {
  const [T0, T1, , T3] = st.tyre; at([[-T0[0], T0[1]], [-T1[0], T1[1]], [-T3[0] - 0.004, T3[1]], [T3[0] + 0.004, T3[1]], T1, T0], L.tyre, 14, [L.tyreD, L.tyre, L.tyre, L.tyre, L.tyre, L.tyreD]); const o = discX(0.262), i = discX(0.218);
  at([[0.1255, 0.2965], [0.094, 0.272], [o, 0.262]], st.rim); at([[o, 0.262], [i, 0.218]], L.wheelHole); at([[i, 0.218], [0.183, 0.190], [0.183, 0.1405]], st.rim); at([[0.183, 0.1405], [0.125, 0.122], [0.141, 0.085], [0.141, 0]], st.hub, 8); at([[0.205, 0.180], [0.205, 0.155]], st.tags ? L.tag2 : st.nut, 8);
  at([[-0.094, 0.272], [-0.1255, 0.2965]], st.rim); at([[0.085, 0.262], [-0.094, 0.272]], st.dish); at([[0.160, 0.190], [0.085, 0.262]], L.wheelHole, 10); at([[0.045, 0], [0.045, 0.128], [0.160, 0.190]], L.hubR, 8); return b;
}
export function wheel(lod, slim, st = MUNI) {
  if (lod === 3) return null; const b = new Buf(2048, 6144), seg = [[29, 30, 24][slim], 14, 9][lod], rim = [32, 32, 28][slim], at = (P, m, n = seg, mats = null) => { b.use(m); spin(b, P, n, { mats }); }, back = P => P.slice().reverse().map(([x, r]) => [-x, r]);
  const red = st.rim !== L.polish; if (lod === 2) { const R = st.tyre[3]; at([[-0.130, 0.300], [-R[0] - 0.004, R[1]], [R[0] + 0.004, R[1]], [0.130, 0.300]], L.tyre); at([[0.130, 0.300], [0.172, 0.18], [0.150, 0]], red ? st.rim : L.wheelFar, 7); at([[0.05, 0], [-0.128, 0.300]], red ? st.dish : L.wheelFarR, 7); return b; }
  if (lod) return middle(at, b, st);
  at([...st.tyre.map(([x, r]) => [-x, r]), ...st.tyre.slice().reverse()], L.tyre, seg, [L.tyreD, L.tyre, L.tyre, L.tyre, L.tyre, L.tyre, L.tyre, L.tyreD]);
  at([[0.1215, 0.3020], [0.1258, 0.2945], [0.094, 0.2720]], st.rim, rim);
  // front face: dome, flat ring with the nuts, bore with the end of the axle
  cone(b, 1, 0.203, 0.272, st.rim, 0); at([[0.174, 0.203], [0.183, 0.190], [0.183, 0.1405], [0.150, 0.1385]], st.rim, slim ? 14 : 16); at([[0.149, 0.1475], [0.112, 0.128], [0.112, 0.096], [0.142, 0.090], [0.143, 0]], st.hub, slim ? 10 : 12); nuts(b, 1, 0.183, 0.034, st.nut, 5, st.tags);
  for (let i = 0; i < 8 && !slim; i++) { const w = i / 8 * TWO; b.use(L.steel); spin(b, [[0.112, 0.0105], [0.123, 0]], 5, { y: Math.cos(w) * 0.111, z: Math.sin(w) * 0.111 }); }
  // seen from behind: rim, barrel with its step, back of the disc, the rear axle's flange
  at([[-0.1035, 0.2790], [-0.1255, 0.2935], [-0.1215, 0.3020]], st.rim, rim); at([[0.071, 0.2660], [-0.0305, 0.2630], [-0.1025, 0.2762], [-0.1035, 0.2795]], st.dish, slim ? 16 : 18); cone(b, -1, 0.203, 0.266, st.dish, -0.030); at([[0.166, 0.140], [0.166, 0.196], [0.144, 0.203]], st.dish, 14); at([[0.043, 0], [0.043, 0.115], [0.166, 0.140]], L.hubR, 12); nuts(b, -1, 0.166, 0.034, st.nut, 4, st.tags);
  at([[discX(0.268) - 0.015, 0.268], [discX(0.206) - 0.015, 0.206]], L.dark, slim ? 13 : 16); // dark behind the openings, inside the thickness of the disc
  return b;
}
// Inner tyre of the twins: stands still in the body, nobody sees it turn.
export function twin(b, sg, z, y, lod, X = WHEEL.rear, R = 0.490) { b.use(L.tyre); const n = lod ? 8 : b.slim ? 11 : 14, x = sg * (X - WHEEL.twin); spin(b, [[-0.148, 0.40], [-0.115, R], [0.115, R], [0.148, 0.40]].slice(...(sg > 0 ? [0, 3] : [1])), n, { x, y, z }); }
