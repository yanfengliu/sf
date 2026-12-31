// Roof: canvas-covered barrel vault, clerestory, eaves, bell, route boards and the small hardware up there.
// Two real patterns are modelled. 'B' (cars 4, 9, 23, 24, 25): short tall clerestory with an eyebrow hood and the bell in front of it. 'A' (cars 1, 3, 10, 13, 19): long low clerestory with the bell on top.
import { D, F, PI, face, plate, rect, slab, ribbon, sheet, roofY, roofX, roofEdge, eaveDrop, rnd, vary, tone, lerp, clamp, rivet, noise2, ROOF_X } from './util.js';

export const TYPES = {
  B: { zF: -2.555, zR: 2.04, rF: -2.865, rR: 2.30, crown: 3.305, drop: 0.185, hw: 0.828, bays: 5, low: [2.835, 2.962], high: [3.015, 3.135], bell: [0, 3.08, -3.06, 2.985] },
  A: { zF: -3.40, zR: 2.93, rF: -3.565, rR: 3.17, crown: 3.13, drop: 0.095, hw: 0.815, bays: 7, low: [2.80, 2.888], high: [2.918, 2.995], bell: [0.13, 3.30, -3.0, 3.115] },
};
export const roofType = n => ([1, 3, 5, 10, 13, 14, 16, 19, 21].includes(+n) ? 'A' : 'B');
export const clY = (T, x) => T.crown - T.drop * (Math.abs(x) / T.hw) ** 2.45;
const TH = 0.03, W = 0.62; // clerestory roof thickness and wall half width
export const eyebrow = (x, s) => (s > 0 ? 2.815 : 2.768) + (s > 0 ? 0.205 : 0.165) * (1 - Math.min(1, Math.abs(x) / 0.56) ** 3);

// Painted canvas. The hood over the front is clean ochre; behind it dust greys the slopes and rain streaks run towards the eaves.
// The upper deck has weathered to beige in lengthwise streaks and only its rim still shows the paint.
const OCHRE = '#c08b42', DUST = '#b3a496', dirty = (c, k) => c.map((v, i) => (i < 3 ? Math.round(v * (1 - k)) : v));
export const canvas = (x, z) => { const a = Math.abs(x), n = noise2(x * 2.3 + 7, z * 1.9), f = noise2(x * 8 + 3, z * 7.1), run = noise2(z * 10, a * 1.3 + 4), e = clamp((a - 0.72) / 0.45), end = clamp((Math.abs(z) - 3.3) / 0.9), back = clamp((z + 3.4) / 2.4); return dirty(tone(OCHRE, 0.90 + 0.12 * n + 0.07 * f, DUST, clamp(0.03 + 0.30 * back * (0.45 + n) + 0.10 * end * f)), 0.16 * e * run * run + 0.4 * Math.max(0, run - 0.72)); };
export const deck = T => (x, z) => { const a = Math.abs(x), n = noise2(x * 2.1 + 31, z * 1.3), f = noise2(x * 9 + 5, z * 6.3), lane = noise2(x * 6.5 + 2, z * 0.45), rim = Math.max(clamp((a - T.hw + 0.11) / 0.07), clamp((T.rF + 0.11 - z) / 0.07), clamp((z - T.rR + 0.11) / 0.07)); return dirty(tone(OCHRE, 0.92 + 0.10 * n + 0.06 * f, DUST, clamp(0.55 + 0.30 * (n - 0.5) + 0.40 * (lane - 0.5)) * (1 - 0.85 * rim)), 0.10 * f * lane); };
export const onRoof = (x, z) => [clamp((z + 4.24) / 8.48), clamp((x + 1.16) / 2.32)], onDeck = T => (x, z) => [clamp((T.rR - z) / (T.rR - T.rF)), clamp(0.5 + x / (2 * T.hw))]; // where the stains of the canvas decal land
const range = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => lerp(a, b, i / n));

function skin(m, T, L) {
  m.use({ ...F.canvas, decal: L.canvas }); const front = [-4.235, -4.2345, -4.231, -4.222, -4.205, -4.18, -4.14, -4.09, -4.04, -4, -3.88, -3.74, -3.6, -3.45, -3.3, -3.15, -3].filter(z => z < T.zF + 0.01).concat(T.zF + 0.03), rear = [T.zR - 0.03, ...[3, 3.15, 3.3, 3.5, 3.62, 3.74, 3.85, 3.95, 4.03, 4.09, 4.13, 4.155, 4.17, 4.177, 4.18].filter(z => z > T.zR)];
  const look = { colour: canvas, uv: onRoof }; sheet(m, front, 20, roofX, roofY, look); sheet(m, rear, 20, roofX, roofY, look);
  const mid = range(T.zF + 0.03, T.zR - 0.03, Math.round((T.zR - T.zF) / 0.12)); m.mirrorX(() => sheet(m, mid, 6, roofX, roofY, { x0: W - 0.02, ...look }));
  m.use(F.canvas); for (let z = -3.1; z < 3.2; z += 0.914) m.mirrorX((_, sd) => { const x0 = z > T.zF && z < T.zR ? W + 0.03 : 0, x1 = roofX(z) - 0.01; for (let i = 0; i < 6; i++) { const a = lerp(x0, x1, i / 6), b = lerp(x0, x1, (i + 1) / 6), P = (x, d) => { m.s.c = tone('#a97b41', 0.94 + 0.1 * noise2(x * 5, z), '#7b7061', 0.2); return m.vert([x, roofY(x, z + d) + 0.0022, z + d], [0.12, 1, 0]); }, k = [P(a, 0.014), P(b, 0.014), P(b, -0.014), P(a, -0.014)]; m.face(k[0], k[1], k[2]); m.face(k[0], k[2], k[3]); } }); // laps between the canvas widths
  // Eaves: maroon roll over a white bead, all the way round
  const e = roofEdge(0); m.use(F.maroon).sweep([[-0.035, 0.002], [-0.004, 0.004], [0.009, -0.002], [0.0155, -0.011], [0.0168, -0.0205], [-0.035, -0.0205]], e, { loop: true, caps: false }); m.use(F.white).sweep([[-0.035, -0.021], [0.0166, -0.021], [0.0155, -0.031], [0.009, -0.040], [-0.004, -0.0445], [-0.035, -0.0445]], e, { loop: true, caps: false });
  // Seam covers where the front hood meets the side slopes, and drip rails along the edge
  m.use(F.canvas); m.mirrorX(() => { const p = range(0, 1, 7).map(t => { const x = lerp(0.93, 0.61, t), z = lerp(-4.13, T.zF < -3 ? -3.42 : -3.2, t); return [x, roofY(x, z) + 0.004, z]; }); m.sweep([[-0.013, -0.01], [0.013, -0.01], [0.011, 0.012], [-0.011, 0.012]], p); const q = range(3.3, -3.75, 12).map(z => [1.05, roofY(1.05, z) + 0.002, z]); m.sweep([[-0.008, -0.01], [0.008, -0.01], [0.006, 0.013], [-0.006, 0.013]], q); });
}

// Ceilings: narrow varnished boards running lengthwise with carlines across them. bare: not those of the open part, which ceiling.js makes.
function ceilings(m, T, bare) {
  const P = 0.075, off = 0.047, zones = [[-4.11, -0.85, F.ceil], [-0.75, 2.97, { ...F.inside, color: '#9a6a3c' }], [3.07, 4.1, F.ceil]].slice(bare ? 1 : 0);
  const endF = x => -4 - 0.235 * (1 - Math.min(1, (Math.abs(x) + 0.012) / ROOF_X) ** 3) ** (1 / 3), endR = x => 3.5 + 0.68 * (1 - Math.min(1, (Math.abs(x) + 0.012) / ROOF_X) ** 3.2) ** (1 / 3.2), y = (x, z) => roofY(x, z) - off; // plan outline of the roof
  for (const [z0, z1, fin] of zones) for (let i = -15; i <= 15; i++) {
    const x = i * P, a = x - P / 2, b = x + P / 2, g = 0.0022, open = Math.abs(x) < W - 0.03, runs = open ? [[z0, Math.min(z1, T.zF + 0.02)], [Math.max(z0, T.zR - 0.02), z1]] : [[z0, z1]];
    for (const [p, q] of runs) { if (q - p < 0.02) continue; const A = [Math.max(p, endF(a)), Math.min(q, endR(a))], B = [Math.max(p, endF(b)), Math.min(q, endR(b))], bent = Math.max(0, Math.min(q, -3) - p) + Math.max(0, q - Math.max(p, 3)), n = bent > 0.1 ? Math.ceil(bent / 0.17) + 1 : 1, t = p < -3 && q > -2.9 ? range(0, 1, n).map(k => k * ((-3 - p) / (q - p))).concat(1) : q > 3 && p < 2.9 ? [0].concat(range(0, 1, n).map(k => lerp((3 - p) / (q - p), 1, k))) : range(0, 1, n);
      const f = vary(fin, i * 7 + z0 * 13, 0.10), joint = { ...f, color: '#4a2e19' }; for (let k = 0; k < t.length - 1; k++) { const [s0, s1] = [lerp(...A, t[k]), lerp(...B, t[k])], [e0, e1] = [lerp(...A, t[k + 1]), lerp(...B, t[k + 1])]; for (const [p, q, h] of [[a, a + g, joint], [a + g, b - g, f], [b - g, b, joint]]) { m.use(h); m.quad([p, y(p, s0), s0], [q, y(q, s1), s1], [q, y(q, e1), e1], [p, y(p, e0), e0]); } } } // joints are painted: real gaps this fine only shimmer
  }
  m.use(F.ceilDark); for (const [z0, z1] of [[-4.11, T.zF], [T.zR, 4.1]]) sheet(m, range(z0, z1, 14), 12, z => Math.max(0.02, roofX(z) - 0.012), (x, z) => roofY(x, z) - off + 0.012, { down: true }); m.mirrorX(() => sheet(m, range(T.zF, T.zR, 2), 5, z => 1.17, (x, z) => roofY(x, z) - off + 0.012, { down: true, x0: W }));
  const arc = (z, a, b, n) => range(a, b, n).map(x => [x, roofY(x, z) - off - 0.013, z]); const sec = [[-0.015, -0.015], [0.015, -0.015], [0.015, 0.015], [-0.015, 0.015]];
  for (let z = -3.95; z < 4.1; z += 0.345) { if (bare && z < -0.8 || Math.abs(z + 0.8) < 0.09 || Math.abs(z - 3.02) < 0.09) continue; const lim = Math.min(z > 3 ? 1.13 : 1.02, roofX(z) - 0.05); m.use(z > -0.8 && z < 3 ? { ...F.inside, color: '#7f522b' } : F.rib); if (z > T.zF - 0.02 && z < T.zR + 0.02) m.mirrorX(() => m.sweep(sec, arc(z, W + 0.01, lim, 4), { caps: false })); else m.sweep(sec, arc(z, -lim, lim, 12), { caps: false }); }
}

function clerestory(m, T, L) {
  const top = x => clY(T, x), n = T.bays, pitch = (T.zR - T.zF) / n, wallTop = top(W) - TH + 0.006;
  // Side walls: framed lights, a long one below and a pair of small ones above in every bay
  for (const s of ['R', 'L']) face(m, s, U => {
    const holes = [], panes = []; for (let i = 0; i < n; i++) { const z0 = T.zF + i * pitch + (i ? 0.043 : 0.08), z1 = T.zF + (i + 1) * pitch - (i < n - 1 ? 0.043 : 0.08), zm = (z0 + z1) / 2, add = (a, b, [y0, y1], tilt) => { holes.push(rect(U(a), y0, U(b), y1)); panes.push([U(a), U(b), y0, y1, tilt]); }; add(z0, z1, T.low, 0); add(z0, zm - 0.026, T.high, (i * 3 + (s === 'R' ? 1 : 0)) % 5 === 1 ? 0.45 : 0); add(zm + 0.026, z1, T.high, 0); }
    m.use(F.tan); plate(m, rect(U(T.zF), 2.735, U(T.zR), wallTop), W - 0.036, W, holes, 0.004);
    for (const [a, b, y0, y1, tilt] of panes) { const u0 = Math.min(a, b), u1 = Math.max(a, b), w = W - 0.016; if (!tilt) { m.use(F.frost).quad([u0 - 0.004, y0 - 0.004, w], [u1 + 0.004, y0 - 0.004, w], [u1 + 0.004, y1 + 0.004, w], [u0 - 0.004, y1 + 0.004, w]); m.use({ color: '#b9b49a', kind: 'LIGHT', aux: 0.012 }).quad([u1 + 0.004, y0 - 0.004, w - 0.006], [u0 - 0.004, y0 - 0.004, w - 0.006], [u0 - 0.004, y1 + 0.004, w - 0.006], [u1 + 0.004, y1 + 0.004, w - 0.006]); } else m.at({ p: [(u0 + u1) / 2, y0 + 0.004, W - 0.022], r: [-tilt, 0, 0] }, () => { const hw = (u1 - u0) / 2 - 0.004, h = y1 - y0 - 0.008; m.use(F.tanDark); plate(m, rect(-hw, 0, hw, h), -0.008, 0.008, [rect(-hw + 0.02, 0.016, hw - 0.02, h - 0.016)], 0.002); m.use(F.frost).quad([-hw + 0.016, 0.012, 0], [hw - 0.016, 0.012, 0], [hw - 0.016, h - 0.012, 0], [-hw + 0.016, h - 0.012, 0]); }); }
    m.use(F.tanDark); const a = Math.min(U(T.zF), U(T.zR)), b = Math.max(U(T.zF), U(T.zR)); m.box(b - a + 0.02, 0.022, 0.016, { at: [(a + b) / 2, (T.low[1] + T.high[0]) / 2, W + 0.006], bevel: 0.004 }); m.use(F.canvas); m.box(b - a + 0.05, 0.04, 0.022, { at: [(a + b) / 2, 2.785, W + 0.01], bevel: 0.006 }); // rail and base flashing
  });
  // End walls
  const B = T.bays === 5, bend = x => 2.80 + 0.235 * (1 - (Math.abs(x) / 0.62) ** 2.1); // arched rail across the lower half of the end walls
  for (const [f, z] of [['F', -T.zF], ['B', T.zR]]) face(m, f, () => {
    const arc = (a, b, k, d) => range(a, b, k).map(x => [x, top(x) - d]), out = [[-W, 2.735], [W, 2.735], ...arc(W, -W, 14, TH - 0.006)], holes = [], light = (a, b, y0, d) => { const h = [[a, y0], [b, y0], ...arc(b, a, 6, d)]; holes.push(h); return h; }, low = s => { const h = [[s * 0.565, 2.998], [s * 0.336, 2.998], ...range(0.365, 0.54, 5).map(x => [s * x, bend(x) + 0.028]), [s * 0.565, 2.868]]; holes.push(h); return s > 0 ? h : [h[0], ...h.slice(1).reverse()]; };
    const L = B ? [light(0.045, 0.54, 3.055, TH + 0.04), light(-0.54, -0.045, 3.055, TH + 0.04), low(1), low(-1)] : [light(-0.40, 0.40, 2.886, TH + 0.068)];
    m.use(F.tan); plate(m, out, z - 0.036, z, holes, 0.004); L.forEach((h, i) => { m.use(i > 1 ? F.frost : F.darkGlass); m.at({ p: [0, 0, z - 0.016] }, () => m.polygon(h, [0, 0, 1])); });
    m.use(F.tanDark); if (B) { m.box(1.16, 0.022, 0.014, { at: [0, 3.026, z + 0.006], bevel: 0.004 }); m.sweep([[-0.007, -0.011], [0.007, -0.011], [0.007, 0.011], [-0.007, 0.011]], range(-0.575, 0.575, 18).map(x => [x, bend(x) + 0.012, z + 0.006]), {}); if (f === 'B') { m.use(F.darkGlass); m.at({ p: [0, 0, z + 0.0015] }, () => m.polygon([[-0.44, 2.83], [0.44, 2.83], ...range(0.44, -0.44, 12).map(x => [x, bend(x) - 0.012])], [0, 0, 1])); } } else { const h = [[-0.40, 2.886], [0.40, 2.886], ...arc(0.40, -0.40, 8, TH + 0.068)]; ribbon(m, h, 0.018, z + 0.0055, true); for (const x of [-0.575, -0.50, 0.50, 0.575]) m.box(0.014, 0.235, 0.012, { at: [x, 2.905, z + 0.004], bevel: 0.003 }); }
    m.use(F.tan); m.mirrorX(() => m.box(0.05, wallTop - 2.74, 0.02, { at: [W - 0.02, (wallTop + 2.74) / 2, z + 0.005], bevel: 0.004 }));
  });
  // Roof with a drooping edge, board soffit and rounded rim
  m.use({ ...F.canvas, decal: L.canvas }); sheet(m, [T.rF, T.rF + 0.04, ...range(T.rF + 0.11, T.rR - 0.11, Math.round((T.rR - T.rF) / 0.12)), T.rR - 0.04, T.rR], 20, () => T.hw, top, { colour: deck(T), uv: onDeck(T) }); m.use(F.canvas);
  for (let z = T.rF + 0.62; z < T.rR - 0.2; z += 0.914) { const row = range(-T.hw + 0.005, T.hw - 0.005, 16); for (let i = 0; i < 16; i++) { const P = (x, d) => { m.s.c = tone('#a97b41', 0.95 + 0.1 * noise2(x * 5, z), '#8d8072', Math.abs(x) > T.hw - 0.09 ? 0.1 : 0.6); return m.vert([x, top(x) + 0.0022, z + d], [(top(x - 0.01) - top(x + 0.01)) / 0.02, 1, 0]); }, k = [P(row[i], 0.014), P(row[i + 1], 0.014), P(row[i + 1], -0.014), P(row[i], -0.014)]; m.face(k[0], k[1], k[2]); m.face(k[0], k[2], k[3]); } }
  const under = x => top(x) - TH, soffit = { ...F.tan, color: '#c4751a', rough: 0.7, metal: 0.35 }; for (let i = -8; i <= 8; i++) { const a = i * 0.072 - 0.0345, b = a + 0.069; m.use(vary(F.ceil, i * 3 + 71, 0.09)); m.quad([a, under(a), T.zF + 0.01], [b, under(b), T.zF + 0.01], [b, under(b), T.zR - 0.01], [a, under(a), T.zR - 0.01]); }
  m.use(F.ceilDark); sheet(m, [T.zF, T.zR], 10, () => W, x => under(x) + 0.003, { down: true }); m.use(soffit); for (const [p, q] of [[T.rF, T.zF], [T.zR, T.rR]]) sheet(m, [p, q], 18, () => T.hw - 0.004, under, { down: true }); m.mirrorX(() => sheet(m, [T.zF, T.zR], 4, () => T.hw - 0.004, under, { down: true, x0: W - 0.03 }));
  m.use(F.ceilDark); m.mirrorX(() => { for (let x = W + 0.035; x < T.hw - 0.03; x += 0.047) m.quad([x, under(x) - 0.0012, T.rF + 0.03], [x + 0.005, under(x + 0.005) - 0.0012, T.rF + 0.03], [x + 0.005, under(x + 0.005) - 0.0012, T.rR - 0.03], [x, under(x) - 0.0012, T.rR - 0.03], [0, -1, 0]); }); // board joints
  const h = T.hw, c = 0.035, rim = [...range(T.rR - c, T.rF + c, 6).map(z => [h, z]), [h - c * 0.3, T.rF + c * 0.3], ...range(h - c, -h + c, 20).map(x => [x, T.rF]), [-h + c * 0.3, T.rF + c * 0.3], ...range(T.rF + c, T.rR - c, 6).map(z => [-h, z]), [-h + c * 0.3, T.rR - c * 0.3], ...range(-h + c, h - c, 20).map(x => [x, T.rR]), [h - c * 0.3, T.rR - c * 0.3]].map(([x, z]) => [x, top(x), z]);
  m.use(F.tan).sweep([[-0.03, 0.003], [0.003, 0.003], [0.0095, -0.003], [0.0105, -0.021], [0.006, -0.029], [-0.003, -0.033], [-0.03, -0.033]], rim, { loop: true, caps: false });
  m.use(F.rib); for (const z of range(T.zF + 0.2, T.zR - 0.2, n * 2)) m.sweep([[-0.013, -0.011], [0.013, -0.011], [0.013, 0.012], [-0.013, 0.012]], range(-W + 0.04, W - 0.04, 8).map(x => [x, top(x) - TH - 0.012, z]), { caps: false });
}

// Low hood on the roof. The front one runs from the clerestory wall and has a dark lens under its lip; the rear one stands alone and is boarded up.
function brow(m, z0, z1) {
  const s = Math.sign(z1 - z0), zs = s > 0 ? range(z0, z1, 3) : range(z1, z0, 3), H = x => eyebrow(x, s); m.use(F.canvas); sheet(m, zs, 20, () => 0.562, H, { colour: canvas });
  const p = range(-0.562, 0.562, 24).map(x => [x, H(x) + 0.002, z1]); if (s < 0) p.reverse(); m.use(F.tan).sweep([[-0.03, 0.004], [0.010, 0.004], [0.014, -0.001], [0.014, -0.019], [0.010, -0.024], [-0.03, -0.024]], p);
  const face = (z, k, f) => { m.use(f); for (let i = 0; i < 20; i++) { const a = lerp(-0.555, 0.555, i / 20), b = lerp(-0.555, 0.555, (i + 1) / 20), y = x => Math.max(H(x) - 0.004, roofY(x, z) - 0.01), g = x => roofY(x, z) - 0.02, q = [[a, g(a), z], [b, g(b), z], [b, y(b), z], [a, y(a), z]]; if (k < 0) q.reverse(); m.quad(...q, [0, 0, k]); } }; face(z1 - s * 0.03, s, s > 0 ? { ...F.tan, color: '#9c642c' } : F.darkGlass); if (s > 0) face(z0, -1, F.canvas);
}

function bell(m, [x, y, z, base]) {
  m.at({ p: [x, y, z] }, () => {
    m.use(F.bronze).revolve([[0.128, 0.0], [0.1325, 0], [0.1325, 0], [0.1318, 0.010], [0.1275, 0.026], [0.118, 0.044], [0.103, 0.061], [0.083, 0.0745], [0.06, 0.0835], [0.034, 0.088], [0.0, 0.0895]], 36); m.revolve([[0, 0.084], [0.034, 0.0825], [0.06, 0.078], [0.081, 0.069], [0.1, 0.056], [0.1135, 0.041], [0.1225, 0.024], [0.128, 0]], 28);
    m.use(F.iron).revolve([[0, 0.088], [0.017, 0.088], [0.017, 0.088], [0.017, 0.096], [0.017, 0.096], [0.011, 0.098], [0.015, 0.106], [0.0145, 0.114], [0.009, 0.121], [0, 0.123]], 12); const d = base - y; m.revolve([[0.04, d], [0.04, d], [0.04, d + 0.01], [0.04, d + 0.01], [0.018, d + 0.016], [0.0125, d + 0.035], [0.0125, -0.02], [0.02, -0.01], [0.02, 0.0], [0.011, 0.01], [0.011, 0.086]], 14);
    m.rod([0.02, d + 0.01, 0.06], [0.03, 0.022, 0.092], 0.005, 6); m.sphere(0.013, 10, { at: [0.031, 0.03, 0.093] }); m.rod([0.02, d + 0.03, 0.055], [0, d + 0.03, 0], 0.004, 6);
  });
}

function routeBoards(m, L, T) {
  const z0 = 1.755, z1 = -1.865, yc = 2.772, h = 0.158, w = 1.2115; for (const s of ['R', 'L']) face(m, s, U => {
    const a = Math.min(U(z0), U(z1)), b = Math.max(U(z0), U(z1)), rear = U(z0), front = U(z1), dr = Math.sign(rear - front); m.use(F.maroonDark); m.box(b - a, h, 0.02, { at: [(a + b) / 2, yc, w - 0.0105], bevel: 0.004 }); m.use({ ...F.board, decal: L.route }).quad([a + 0.004, yc - h / 2 + 0.004, w], [b - 0.004, yc - h / 2 + 0.004, w], [b - 0.004, yc + h / 2 - 0.004, w], [a + 0.004, yc + h / 2 - 0.004, w], [0, 0, 1]);
    // The board turns end over end: a strap and forked stand at the rear, a crank box on a post at the front
    const plateAt = (u, wd) => { m.use(F.tan); m.box(wd, 0.132, 0.026, { at: [u, yc, w - 0.0045], bevel: 0.004 }); m.use(F.steel); for (const y of [-0.042, 0.042]) rivet(m, u, yc + y, w + 0.0085, 0.0085, 0.005, 8); };
    plateAt(front - dr * 0.075, 0.145); plateAt(rear + dr * 0.012, 0.04); m.use(F.tan); const Yr = roofY(1.12, z0), Yf = roofY(1.12, -2.1), g = front - dr * 0.25;
    m.box(0.21, 0.022, 0.12, { at: [rear + dr * 0.02, Yr + 0.008, 1.115], bevel: 0.005 }); for (const k of [0.045, 0.085]) m.box(0.026, 0.20, 0.03, { at: [rear + dr * k, yc - 0.035, 1.165], bevel: 0.005 }); m.rod([rear + dr * 0.02, yc, 1.17], [rear + dr * 0.10, yc, 1.17], 0.011, 8);
    m.box(0.19, 0.022, 0.13, { at: [g, Yf + 0.008, 1.115], bevel: 0.005 }); m.box(0.05, 0.10, 0.05, { at: [g, Yf + 0.06, 1.13], bevel: 0.006 }); m.box(0.125, 0.105, 0.105, { at: [g, yc - 0.004, 1.145], bevel: 0.009, segs: 2 }); m.box(0.05, 0.04, 0.02, { at: [g - dr * 0.01, yc + 0.01, 1.2], bevel: 0.004 }); m.rod([g - dr * 0.02, yc - 0.01, 1.10], [g - dr * 0.02, yc + 0.035, W + 0.012], 0.011, 8);
    // Mid support: a flat arm from the roof to the back of the board
    for (const z of [0.35, -1.28]) { const u = U(z), y = roofY(1.1, z); m.box(0.24, 0.016, 0.07, { at: [u, y + 0.012, 1.12], bevel: 0.004 }); m.box(0.03, 0.075, 0.018, { at: [u, y + 0.05, 1.182], bevel: 0.004 }); }
  });
}

export function roof(m, L, type, bare = false) {
  const T = TYPES[type]; skin(m, T, L); ceilings(m, T, bare); clerestory(m, T, L); if (type === 'B') { brow(m, T.zF, -3.42); brow(m, 2.48, 3.07); m.use(F.canvas); m.box(0.39, 0.03, 0.54, { at: [0, 2.965, -2.98], bevel: 0.006 }); m.use(F.tan); for (const z of [-2.76, -3.2]) m.box(0.34, 0.03, 0.03, { at: [0, 2.94, z], bevel: 0.004 }); }
  bell(m, T.bell); if (type === 'A') { m.use(F.tan); m.box(0.16, 0.018, 0.16, { at: [T.bell[0], clY(T, 0.05) + 0.004, T.bell[2]], bevel: 0.004 }); } routeBoards(m, L, T);
  // Marker globes at the four corners, amber ahead and red behind, on short black stems
  for (const [x, z, c] of [[1.0, -4.02, '#b9501c'], [0.9, 3.95, '#a5161d']]) m.mirrorX(() => { const y = roofY(x, z); m.use(F.iron); m.cyl(0.026, 0.02, 0.018, 12, { at: [x, y - 0.004, z] }); m.cyl(0.0165, 0.0135, 0.052, 12, { at: [x, y + 0.012, z] }); m.cyl(0.02, 0.022, 0.012, 12, { at: [x, y + 0.06, z] }); if (type === 'B') m.use({ color: c, kind: 'LIGHT', aux: 0.012 }).sphere(0.034, 16, { at: [x, y + 0.099, z] }); else { const s = Math.sign(z); m.cyl(0.0255, 0.0255, 0.05, 14, { at: [x, y + 0.05, z], caps: false }); m.sphere(0.0255, 14, { at: [x, y + 0.10, z] }); m.at({ p: [x, y + 0.086, z + s * 0.022], r: [s * PI / 2, 0, 0] }, () => m.use({ color: c, kind: 'LIGHT', aux: 0.014 }).revolve([[0.0175, 0], [0.0175, 0.006], [0.011, 0.012], [0, 0.0135]], 14)); } });
  // Grab handles and flag socket
  m.use(F.canvas); m.mirrorX(() => { const z = -4.06; m.tube([[0.48, roofY(0.48, z), z], [0.48, roofY(0.48, z) + 0.035, z - 0.01], [0.50, roofY(0.5, z) + 0.045, z - 0.012], [0.58, roofY(0.58, z) + 0.045, z - 0.012], [0.60, roofY(0.6, z) + 0.035, z - 0.01], [0.60, roofY(0.6, z), z]], 0.006, 6); });
  // Stick flag in its socket, streaming back from the pole
  const fx = 1.075, fz = -3.33, fy = roofY(fx, fz); m.use(F.canvas); m.box(0.07, 0.014, 0.08, { at: [fx, fy + 0.004, fz], bevel: 0.003 }); m.cyl(0.017, 0.014, 0.085, 10, { at: [fx, fy, fz] }); m.use(F.tan).rod([fx, fy + 0.05, fz], [fx, fy + 0.47, fz + 0.045], 0.0062, 8); m.use(F.brass).sphere(0.010, 8, { at: [fx, fy + 0.474, fz + 0.045] });
  m.use({ color: '#d8d4cc', kind: 'FABRIC', decal: L.flag }); const fl = (u, v) => { const k = 0.02 + u * 0.43, wv = Math.sin(u * 8.2 - v * 1.5 + 0.4) * 0.034 * u ** 0.7, sag = 0.10 * u ** 1.6 * (1.15 - 0.25 * v) + 0.012 * Math.sin(u * 9 + 1) * u, y = 0.16 + v * 0.285; return [fx - 0.11 * u + wv, fy + y - sag, fz + 0.045 * y / 0.47 + k * (0.93 + 0.05 * v)]; }; m.patch(fl, 22, 6);
  { const x = 0.9, z = 2.81, y = roofY(x, z); m.use(F.iron).cyl(0.026, 0.022, 0.012, 14, { at: [x, y - 0.002, z] }); m.cyl(0.0205, 0.0195, 0.09, 14, { at: [x, y, z], bevel: 0.005 }); } // radio aerial
  // Milk-glass lamp under the rear platform ceiling
  { const x = 0.60, z = 3.29, y = roofY(x, z) - 0.05; m.at({ p: [x, y, z], r: [PI, 0, -0.17] }, () => { m.use(F.white).cyl(0.128, 0.12, 0.014, 26, { bevel: 0.004 }); m.use({ color: '#d8d5ca', kind: 'PLAIN', rough: 0.25 }).revolve([[0.102, 0.013], [0.101, 0.03], [0.09, 0.052], [0.065, 0.07], [0.034, 0.079], [0, 0.082]], 26); }); }
}
