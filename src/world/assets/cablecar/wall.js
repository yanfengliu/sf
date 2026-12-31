// The front wall of the cabin for a lens in the open part: enamelled boards with gilt lines, two windows with sashes of oak in white frames, the lining of the doorway, and everywhere the marks of hands and shoulders. body.js has it for the street; the glass, the inner face and the blue apron below are still that one's.
//   wall(f, C)     adds it to the Fine mesh f, in the metres of the car; it looks forward, to -z
import { D, prof, roofY, arch, basket, stepped } from './util.js';
import { steps, move, turnX, turnY, turnZ, chain, clamp, smooth, bell, dense, oblong } from '../cars/fine.js';
import { board, cutout, screw, rivet, H } from './pieces.js';

const { PI, hypot, max } = Math, DOOR = 0.32, WIN = [0.42, 1.10, 1.572, 2.374], UP = turnZ(H), top = x => roofY(x, D.cabF) - 0.047, side = y => prof(y) - 0.002;
export const FACE = D.cabF - 0.0012, FRONT = chain(move(0, 0, FACE), turnY(PI)); // just before the corner posts of the cabin; u to the left of the car, v up, w out of the wall
// A line with what lies to the left of it: [x, y, nx, ny]. A corner stands there twice, so that it stays sharp.
export function ways(P, ring = true) {
  const n = P.length, o = []; for (let i = 0; i < n; i++) { const p = P[i], a = ring || i ? P[(i + n - 1) % n] : null, b = ring || i < n - 1 ? P[(i + 1) % n] : null, to = (q, r) => { const l = hypot(r[0] - q[0], r[1] - q[1]) || 1; return [(r[0] - q[0]) / l, (r[1] - q[1]) / l]; }, u = a ? to(a, p) : to(p, b), v = b ? to(p, b) : u, c = max(0.3, (1 + u[0] * v[0] + u[1] * v[1]) / 2), x = -(u[1] + v[1]) / 2 / c, y = (u[0] + v[0]) / 2 / c; o.push([p[0], p[1], x, y]); if (u[0] * v[0] + u[1] * v[1] < 0.85) o.push([p[0], p[1], x, y]); } return ring ? [...o, o[0]] : o;
}
const closed = (P, d) => dense([...P, P[0]], d).slice(0, -1), flank = (P, s) => s > 0 ? P : P.map(([x, y]) => [-x, y]).reverse();
const line = (f, P, sec, ring, wear, off = 0) => f.trim(ways(P, ring), sec, ([x, y, nx, ny], [e, d]) => [x + nx * e, y + ny * e, d], { toward: [0, 1.7, 4], wear, loc: (i, j, a, b) => [a + off, b, 0] });
const GILT = w => [[-w / 2, 0.0000], [-w / 2 + 0.0003, 0.00022], [w / 2 - 0.0003, 0.00022], [w / 2, 0.0000]];

function boards(f, C) {
  const X = [DOOR, 0.345, 0.375, WIN[0], ...steps(WIN[0], WIN[1], 9).slice(1), side(WIN[2])], bare = (x, y) => clamp(0.16 + 0.55 * bell(Math.abs(x) - DOOR - 0.045, 0.030) * smooth(1.0, 1.25, y) * (1 - smooth(1.75, 2.05, y)) + 0.42 * smooth(1.34, 0.98, y));
  f.now = C.maroon; for (const s of [-1, 1]) {
    const put = (U, V, at) => f.sheet(U, V, (a, b) => { const [x, y] = at(a, b); return [s * x, y, 0]; }, { toward: [0, 1.7, 5], loc: (a, b) => { const [x, y] = at(a, b); return [x + (s > 0 ? 5.3 : 0), y, 0]; }, wear: (a, b) => bare(...at(a, b)) }), same = (x, y) => [x, y];
    put(X, steps(D.belt, WIN[2], 8), (x, y) => [DOOR + (x - DOOR) * (side(y) - DOOR) / (side(WIN[2]) - DOOR), y]); put(X.slice(0, 4), steps(WIN[2], WIN[3], 11), same); put([WIN[1], side(2)], steps(WIN[2], WIN[3], 11), same); put(X, steps(0, 1, 5), (x, t) => [x, WIN[3] + (top(x) - WIN[3]) * t]);
    f.at(move(s * 0.713, D.belt + 0.002, 0.0035), () => board(f, 0.700, 0.017, 0.011, { r: 0.0052, seg: 5, no: 201 + s, worn: (x, y, z, e) => 0.25 + 0.5 * e }));
  }
  f.sheet(basket(DOOR, 0, 2.42, 2.66, 14).slice(2), steps(0, 1, 3), ([x, y], t) => [x, y + (top(x) - y) * t, 0], { toward: [0, 1.7, 5], loc: ([x, y], t) => [x + 9, y + (top(x) - y) * t, 0], wear: 0.12 });
  // Above it the clerestory runs on into the cabin: a rail of oak lies on the edge there
  f.now = C.oak; f.trim(steps(-0.578, 0.578, 18), [[0, -0.034], [0.0058, -0.0325], [0.0085, -0.0285], [0.0085, -0.0045], [0.0072, -0.0010], [0.0112, 0.0018], [0.0126, 0.0055], [0.0116, 0.0090], [0.0080, 0.0108], [-0.0500, 0.0112], [-0.0570, 0.0095], [-0.0585, 0.0055], [-0.0570, 0.0010], [-0.0535, -0.0020], [-0.0535, -0.0340]], (x, [w, y]) => [x, top(x) + y, w], { toward: [0, 9, 3], wear: 0.3, loc: (i, j, a, b) => [a + 2, b, 0.05] });
}
function lines(f, C) {
  for (const s of [-1, 1]) { const o = s * 3 + 4; f.now = C.maroon; line(f, flank(closed(oblong(0.640, 0.500, 0.004, 1).map(([x, y]) => [x + 0.724, y + 1.262]), 0.06), s), [[-0.0062, 0], [-0.0056, 0.0026], [-0.0036, 0.0044], [-0.0010, 0.0051], [0.0016, 0.0046], [0.0032, 0.0030], [0.0040, 0.0012], [0.0052, 0.0006], [0.0060, 0]], true, 0.42, o); f.now = C.gilt; line(f, flank(closed(stepped(0.428, 1.036, 1.020, 1.488, 0.040, 0.040, 0.011, 5), 0.08), s), GILT(0.0052), true, 0.3, o); line(f, flank(closed(stepped(0.4385, 1.0465, 1.0095, 1.4775, 0.038, 0.038, 0.010, 5), 0.08), s), GILT(0.0013), true, 0.3, o); }
  const y = 2.455, head = basket(0.392, y, 2.462, 2.725, 14).slice(2); f.now = C.gilt; line(f, dense([[1.10, y], [0.392, y], ...head.slice(1, -1), [-0.392, y], [-1.10, y]], 0.09), GILT(0.0062), false, 0.3);
  f.now = C.maroon; for (const s of [-1, 1]) for (let i = 0; i < 9; i++) if (s > 0 || i !== 4) f.at(move(s * (0.44 + 0.08 * i), 2.4145, 0), () => rivet(f, 0.0056, 0.55)); // the builder's plate hangs in place of one
}
function windows(f, C) {
  const [u0, u1, v0, v1] = WIN, a = u0 + 0.0424, b = u1 - 0.0424, y0 = v0 + 0.0324, y1 = v1 - 0.0684, g0 = a + 0.0556, g1 = b - 0.0556, gy = v0 + 0.095, gt = v1 - 0.105, spring = 2.236, mid = -0.0110;
  for (const s of [-1, 1]) {
    f.now = C.enamel; f.at(move(0, 0, -0.0125), () => f.slab(closed([[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([x, y]) => [s * x, y]), 0.055), 0.0265, { r: 0.0042, back: 0, seg: 4, holes: [closed(arch(u0 + 0.040, u1 - 0.040, v0 + 0.030, v1 - 0.066, 0.055, 18).map(([x, y]) => [s * x, y]), 0.055)] }));
    line(f, flank(closed(arch(u0 + 0.040, u1 - 0.040, v0 + 0.030, v1 - 0.066, 0.055, 18), 0.055), s), [[-0.0135, 0.0138], [-0.0128, 0.0154], [-0.0110, 0.0166], [-0.0088, 0.0170], [-0.0064, 0.0164], [-0.0048, 0.0150], [-0.0042, 0.0138]], true, 0.55, 2 + s); // a bead round the opening
    for (const [x, y] of [[u0 + 0.018, v0 + 0.05], [u0 + 0.018, (v0 + v1) / 2], [u0 + 0.018, v1 - 0.05], [u1 - 0.018, v0 + 0.05], [u1 - 0.018, (v0 + v1) / 2], [u1 - 0.018, v1 - 0.05]]) f.at(move(s * x, y, 0.0137), () => screw(f, 0.0044, { turn: x * 37 + y * 11, sides: 10, high: 0.25 }));
    // The sash: two stiles, a rail below, the arched one above; they stop the glass with a small moulding
    const w = g0 - a, worn = (x, y, z, e) => e * 0.6; f.now = C.oak; for (const [i, x] of [a + w / 2, b - w / 2].entries()) f.at(chain(move(s * x, (y0 + spring) / 2, mid), UP), () => board(f, spring - y0 - 0.0002, w, 0.026, { r: 0.0026, no: 211 + i + s * 4, worn })); f.at(move(s * (g0 + g1) / 2, (y0 + gy) / 2, mid), () => board(f, g1 - g0 - 0.0003, gy - y0, 0.026, { r: 0.0026, no: 213 + s * 4, worn: (x, y, z, e) => e * 0.6 + 0.25 * bell(x, 0.10) }));
    f.at(move(0, 0, mid - 0.013), () => cutout(f, [[a, spring], [g0, spring], ...arch(g0, g1, 0, gt, 0.045, 18).slice(2).reverse(), [g1, spring], [b, spring], ...arch(a, b, 0, y1, 0.055, 18).slice(2)].map(([x, y]) => [s * x, y]), 0.026, { r: 0.0026, no: 214 + s * 4 }));
    line(f, flank(closed(arch(g0, g1, gy, gt, 0.045, 18), 0.055), s), [[-0.0022, 0.0021], [0.0006, 0.0017], [0.0014, 0.0004], [0.0024, -0.0002], [0.0052, -0.0012], [0.0072, -0.0034], [0.0080, -0.0062], [0.0082, -0.0112]], true, 0.3, 6 + s);
    // Brass: a lift to raise it by, and the two bolts that hold it up
    f.at(move(s * (g0 + g1) / 2, y0 + 0.029, 0.0019), () => { f.now = C.brass; f.slab(oblong(0.074, 0.024, 0.0050, 6), 0.0018, { r: 0.0006, back: 0 }); f.tube(steps(-1, 1, 16).map(t => [t * 0.022, -0.0015 - 0.0028 * (1 - t * t), 0.0022 + 0.0125 * (1 - t ** 4) ** 0.6]), [0.0016, 0.0042], { up: [0, 0, 1], sides: 14, wear: 0.95 }); for (const k of [-1, 1]) f.at(move(k * 0.0305, 0, 0.0016), () => screw(f, 0.0032, { sides: 8, turn: k * 0.8 })); });
    for (const x of [a + w / 2, b - w / 2]) f.at(chain(move(s * x, 1.905, 0.0019), turnX(H)), () => { f.now = C.brass; f.lathe([[0.0125, -0.0003], [0.0125, 0.0012], [0.0112, 0.0022], [0.0062, 0.0026], [0.0054, 0.0052], [0.0058, 0.0082], [0.0084, 0.0098], [0.0092, 0.0118], [0.0088, 0.0140], [0.0066, 0.0154], [0.0030, 0.0158], [0, 0.0159]], 32, { wear: j => j > 6 ? 0.95 : 0.35 }); });
  }
}
// The doorway: a casing on the wall and the lining behind it in one piece, rubbed where people hold on to it
function door(f, C) {
  const P = basket(DOOR + 0.0003, 0.7355, 2.42, 2.6603, 16), way = ways(dense([P[1], ...P.slice(2), P[0]], 0.075), false), S = [[0.0440, -0.0002], [0.0440, 0.0086], [0.0432, 0.0104], [0.0414, 0.0112], [0.0336, 0.0114], [0.0318, 0.0120], [0.0306, 0.0136], [0.0276, 0.0150], [0.0120, 0.0152], [0.0060, 0.0145], [0.0022, 0.0118], [0.0004, 0.0072], [0, 0.0020], [0, -0.0350], [0, -0.0740], [0.0020, -0.0760], [0.0200, -0.0765]], edge = [0.2, 0.5, 0.6, 0.4, 0.25, 0.5, 0.6, 0.55, 0.45, 0.8, 1, 0.9, 0.5, 0.3, 0.8, 0.6, 0.2];
  f.now = C.maroon; f.sheet(way, S, ([x, y, nx, ny], [e, d]) => [x - nx * e, y - ny * e, d], { toward: [0, 1.6, 1.2], wear: ([, y], s, i, j) => edge[j] * (0.42 + 0.58 * smooth(0.95, 1.2, y) * (1 - smooth(1.8, 2.1, y))), loc: (p, s, a, b) => [a, b, 0] });
  // A brass handle to pull oneself through by
  f.at(move(0.3925, 0, 0), () => { f.now = C.brass; f.tube([[0, 1.150, 0.004], [0, 1.150, 0.022], [0, 1.156, 0.034], [0, 1.170, 0.040], ...steps(1.20, 1.47, 8).map(y => [0, y, 0.0415]), [0, 1.500, 0.040], [0, 1.514, 0.034], [0, 1.520, 0.022], [0, 1.520, 0.004]], 0.0072, { sides: 24, caps: 'none', up: [1, 0, 0], wear: 0.9 }); for (const y of [1.150, 1.520]) f.at(chain(move(0, y, 0), turnX(H)), () => { f.lathe([[0.0185, -0.0003], [0.0185, 0.0024], [0.0176, 0.0034], [0.0098, 0.0042], [0.0084, 0.0066]], 36, { wear: () => 0.4 }); for (const k of [-1, 1]) f.at(chain(move(0, 0.0033, k * 0.0136), turnX(-H)), () => screw(f, 0.0028, { sides: 8, turn: k + y })); }); });
}
export function wall(f, C) { f.at(FRONT, () => { boards(f, C); lines(f, C); windows(f, C); door(f, C); }); return f; }
