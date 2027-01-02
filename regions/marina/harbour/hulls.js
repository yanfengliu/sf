// The hulls of the harbours. A boat points along -z, starboard is +x, the water is y = 0. Vertex tint 1 takes the boat's own colour
// (sail covers, canvas, on some the topsides), tint 0.5 only on one boat in five. Three levels: near (lines, fenders, winches), middle, far.
import { K, Geo } from '../../../src/world/assets/waterfront/geo.js';
import { hull, skin, deck, bulwark, panes, house, dinghy, STATIONS, mix } from '../../../src/world/assets/waterfront/hull.js';
import { model } from '../../../src/world/assets/waterfront/fleet.js';
import { HULLS } from './layout.js';
const W = '#dfded7', CREAM = '#e4ddc8', ALU = '#aeb2b1', STEEL = '#c3c7c8', DARK = '#1f2427', WIRE = '#50534f', TEAK = '#8a6a4a', ANTI = '#5a2b2b';
const line = (g, a, b, r0, r1 = r0, c = ALU, gl = 0.5) => g.line(...a, ...b, r0, r1, c, gl);
const stays = (g, list, r = 0.008) => { for (const [a, b] of list) line(g, a, b, r, r, WIRE, 0.15); };
// Stanchions and two wires around the deck edge, with a pulpit at the bow and a pushpit at the stern.
function rails(g, h, lod, ts = [0.03, 0.14, 0.3, 0.48, 0.66, 0.84, 0.98], H = 0.6, closed = true) {
  if (lod > 1) return; let was = [null, null];
  for (const t of lod ? [0.03, 0.4, 0.98] : ts) for (const [i, s] of [1, -1].entries()) { const y = h.sheer(t), q = [s * h.x(t, y) * 0.95, y + H, h.z(t, y)]; line(g, [q[0], y, q[2]], q, 0.013, 0.013, STEEL, 0.7); if (was[i]) { line(g, was[i], q, 0.007, 0.007, STEEL, 0.7); if (!lod) line(g, [was[i][0], was[i][1] - H / 2, was[i][2]], [q[0], q[1] - H / 2, q[2]], 0.005, 0.005, STEEL, 0.6); } was[i] = q; }
  if (closed && was[0]) line(g, was[0], was[1], 0.011, 0.011, STEEL, 0.7);
}
// Fat white fenders on short lines along both sides; the ones towards the finger keep the hull off it.
function fenders(g, xAt, yDeck, zs, c = '#e6e4dc') {
  const y = Math.min(0.72, Math.max(0.36, yDeck * 0.42));
  for (const s of [1, -1]) for (const z of zs) { const x = s * (xAt(z) + 0.14); g.use(c, K.PLAIN, 0.35).cyl(x, y - 0.2, z, x, y + 0.2, z, 0.12, 0.12, 8, 0); g.ball(x, y - 0.2, z, 0.12, 8, 0.1); g.ball(x, y + 0.2, z, 0.12, 8, 0.1); g.use('#26384f', K.PLAIN, 0.4).cyl(x, y + 0.28, z, x, y + 0.34, z, 0.05, 0.03, 6, 1); line(g, [x, y + 0.33, z], [x - s * 0.12, yDeck + 0.03, z], 0.007, 0.007, '#d8d2c0', 0.2); }
}
// A horseshoe buoy on a rail: open at the bottom, facing aft or (side) to the beam.
const buoy = (g, x, y, z, side = false) => { g.use('#d2622a', K.PLAIN, 0.5); for (let i = 0; i < 14; i++) { const P = t => side ? [x, y + Math.cos(t) * 0.22, z + Math.sin(t) * 0.22] : [x + Math.sin(t) * 0.22, y + Math.cos(t) * 0.22, z]; g.cyl(...P(-2.6 + i * 0.3714), ...P(-2.17 + i * 0.3714), 0.065, 0.065, 6, (i ? 0 : 1) | (i === 13 ? 2 : 0)); } };
// The crowned deck ends above the flat stern: closed with a sliver, so that nobody looks into the hull.
function decked(g, h, ts, y, o) { deck(g, h, ts, y, o); const Y = y(1), X = h.x(1, Y) - (o.w ?? 0.08), Z = h.z(1, Y); if (X > 0.15) g.use('#d9d7cf', K.PLAIN, 0.35).t(-X, Y, Z, X, Y, Z, 0, Y + (o.camber ?? 0.03) * X, Z); }
const outboard = (g, z, y, s = 1) => { // cowling, midsection, leg and gear case
  g.push(0, y + 0.43 * s, z + 0.2 * s, 0, 0, 0, 0.62 * s, 0.76 * s, 1.04 * s).use(DARK, K.PLAIN, 0.22).ball(0, 0, 0, 0.32, 9).pop(); g.use('#c3c7c8', K.PLAIN, 0.4).box(-0.1 * s, y + 0.1, z + 0.04, 0.1 * s, y + 0.22 * s, z + 0.27 * s, 63, 0.02); g.use(DARK, K.PLAIN, 0.4).box(-0.045, -0.3, z + 0.14, 0.045, y + 0.14, z + 0.25, 63); g.box(-0.13, -0.08, z + 0.08, 0.13, -0.06, z + 0.4, 63); };
const winch = (g, x, y, z) => { g.use(STEEL, K.METAL, 0.25, { thin: 0.12 }).cyl(x, y, z, x, y + 0.16, z, 0.09, 0.075, 8, 2); };
const wheel = (g, x, y, z, r = 0.42) => { const P = k => [x + Math.cos(k / 14 * 6.2832) * r, y + Math.sin(k / 14 * 6.2832) * r, z]; for (let i = 0; i < 14; i++) { line(g, P(i), P(i + 1), 0.016, 0.016, STEEL, 0.7); if (!(i % 2)) line(g, [x, y, z], P(i), 0.009, 0.009, STEEL, 0.7); } };
// The mainsail flaked on the boom under its cover: fat at the mast, lumpy, taller than wide, laced every metre or so.
function sock(g, lod, z0, z1, boomY) {
  const n = lod < 2 ? 5 : 1, seg = [9, 6, 4][lod], R = k => 0.2 - 0.09 * k + (n > 1 ? 0.008 * Math.sin(k * 29 + 1) : 0), Y = k => 0.16 - 0.1 * k + (n > 1 ? 0.012 * Math.sin(k * 17) : 0), Z = k => mix(z0, z1, k);
  g.push(0, boomY, 0, 0, 0, 0, 0.74, 1.2, 1).use(W, K.CLOTH, 0.9, { tint: 1 }); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n; g.cyl(0, Y(a), Z(a), 0, Y(b), Z(b), R(a), R(b), seg, (i ? 0 : 1) | (i === n - 1 ? 2 : 0)); }
  if (!lod) { g.use('#8d897e', K.PLAIN, 0.7); for (let k = 0.12; k < 0.95; k += 0.2) g.cyl(0, Y(k), Z(k) - 0.007, 0, Y(k), Z(k) + 0.007, R(k) + 0.006, R(k) + 0.006, seg, 0); g.use(W, K.CLOTH, 0.9, { tint: 1 }).cyl(0, 0.2, z0 - 0.12, 0, 0.82, z0 - 0.08, 0.17, 0.085, seg, 2); }
  g.pop();
}
// The jib rolled round the fore stay: a drum at the foot, fat below and thin above, close up in its coloured sun strip.
function furl(g, lod, foot, head) {
  const at = k => foot.map((v, i) => mix(v, head[i], k)), seg = (a, b, r0, r1, c = '#d9d6cc') => line(g, at(a), at(b), r0, r1, c, 0.15);
  seg(0.03, 0.3, 0.045, 0.078); seg(0.3, 0.62, 0.078, 0.056); seg(0.62, 0.92, 0.056, 0.03); if (lod < 2) seg(0.92, 1, 0.007, 0.007, WIRE);
  if (!lod) { g.use(DARK, K.PLAIN, 0.4).cyl(...at(0.012), ...at(0.03), 0.09, 0.09, 8, 3); g.use(W, K.CLOTH, 0.9, { tint: 1 }).cyl(...at(0.04), ...at(0.3), 0.05, 0.084, 7, 1); g.cyl(...at(0.3), ...at(0.58), 0.084, 0.064, 7, 2); }
}
// A canvas hood over the companionway, higher at its aft edge.
function dodger(g, z, y, w) {
  const rows = []; for (let i = 0; i <= 3; i++) { const k = i / 3, row = []; for (let j = 0; j <= 6; j++) { const a = Math.PI * (1 - j / 6); row.push(Math.cos(a) * w * (1 - 0.1 * k), y + Math.pow(Math.max(0, Math.sin(a)), 0.55) * (0.56 - 0.34 * k * k), z + 0.55 - 0.95 * k); } rows.push(row); }
  g.use(W, K.CLOTH, 0.9, { tint: 1 }).grid(rows);
}
// Mast with spreaders, shrouds, fore and back stay; boom with the mainsail under its cover; the jib rolled round the fore stay.
function rig(g, lod, { z, y0, top, boom, boomY, bow, stern, beam, spread = [0.5, 0.74], cover = true, jib = true, thick = 0.085 }) {
  line(g, [0, y0, z], [0, top, z + 0.06], thick, thick * 0.65, ALU, 0.6); line(g, [0, boomY, z + 0.08], [0, boomY - 0.08, z + boom], 0.055, 0.05, ALU, 0.6);
  if (cover) sock(g, lod, z + 0.1, z + boom - 0.1, boomY);
  const head = [0, top - 0.25, z + 0.06];
  if (jib) furl(g, lod, [0, bow[1] + 0.12, bow[2] + 0.1], head);
  if (lod > 1) return;
  stays(g, [[head, stern]]); const hs = spread.map(k => mix(y0, top, k));
  for (const [i, y] of hs.entries()) { const s = beam * (0.34 - i * 0.07); line(g, [-s, y, z + 0.18], [s, y, z + 0.18], 0.022, 0.022, ALU, 0.6); }
  for (const s of [1, -1]) { const chain = [s * beam * 0.47, y0 - 0.1, z + 0.25]; let p = chain; for (const [i, y] of hs.entries()) { const q = [s * beam * (0.34 - i * 0.07), y, z + 0.18]; stays(g, [[p, q]]); p = q; } stays(g, [[p, head]]); if (!lod) stays(g, [[[s * beam * 0.45, y0 - 0.1, z + 0.7], [0, hs[0] - 0.1, z + 0.05]]], 0.006); }
  if (!lod) { line(g, [0, top, z + 0.06], [0, top + 0.7, z + 0.06], 0.006, 0.004, DARK, 0.3); g.use('#e8e6de', K.PLAIN, 0.4).box(-0.05, top, z - 0.05, 0.05, top + 0.09, z + 0.17, 63); stays(g, [[[0, boomY + 0.05, z + boom - 0.2], [0, top - 0.6, z + 0.1]]], 0.004); }
}
const H_ = (L, B, H, o) => hull({ L, B, H, ...o });

// A sailing cruiser: coachroof with ports, cockpit coamings, wheel or tiller, spray hood; the big one with bimini and arch.
const SAIL = {
  yacht: { L: 13.4, B: 4.1, H: [1.62, 1.3, 1.38], hull: { low: 0.66, dip: 1.5, stem: 1.35, stern: 0.55, deck: { a: 0.5, p: 2.1, b: 0.62, q: 2, s: 0.8 }, water: { a: 0.52, p: 1.6, b: 0.56, q: 1.9, s: 0.45 }, flare: 1.15 }, anti: ANTI, tint: 1, deck: '#b59a74', plank: true, roof: 0.5, ports: 4, wheel: 0.48, big: true, mast: { z: -1.1, y0: 1.75, top: 17.4, boom: 5.0, boomY: 2.75, spread: [0.38, 0.66] }, rail: [0.03, 0.14, 0.3, 0.48, 0.66, 0.84, 0.98], railH: 0.6 },
  sloop: { L: 10.8, B: 3.4, H: [1.38, 1.08, 1.16], hull: { low: 0.66, dip: 1.5, stem: 1.1, stern: 0.45, deck: { a: 0.5, p: 2.1, b: 0.62, q: 2, s: 0.74 }, water: { a: 0.52, p: 1.6, b: 0.55, q: 1.9, s: 0.42 }, flare: 1.12 }, anti: '#27445c', tint: 0.5, deck: '#d3d0c6', roof: 0.44, ports: 3, wheel: 0.4, mast: { z: -0.9, y0: 1.5, top: 14.4, boom: 4.0, boomY: 2.4, spread: [0.36, 0.66] }, rail: [0.04, 0.2, 0.4, 0.6, 0.8, 0.97], railH: 0.56 },
  pocket: { L: 7.6, B: 2.6, H: [1.06, 0.78, 0.82], hull: { low: 0.66, dip: 1.5, stem: 0.8, stern: 0.25, deck: { a: 0.5, p: 2.1, b: 0.62, q: 2, s: 0.74 }, water: { a: 0.52, p: 1.6, b: 0.55, q: 1.9, s: 0.5 } }, anti: '#27445c', tint: 0.5, deck: '#d3d0c6', roof: 0.4, ports: 1, wheel: 0, mast: { z: -0.65, y0: 1.18, top: 10.4, boom: 2.9, boomY: 1.9, spread: [0.56], thick: 0.06 }, rail: [0.05, 0.25, 0.5, 0.75, 0.97], railH: 0.5 },
};
function sail(g, lod, p) {
  const { L, B, mast: m } = p, h = H_(L, B, p.H, p.hull), S = h.sheer, ts = STATIONS[lod], y = S(0.7), cz = L * 0.17;
  skin(g, h, ts, lod < 2 ? [[-0.24, 0.08, p.anti, { aux: 0.1 }], [0.08, 0.17, W, { aux: 0 }], [0.17, t => S(t) - 0.16, W, { tint: p.tint, aux: 0.08, rough: 0.24 }], [t => S(t) - 0.16, t => S(t) - 0.09, W, { tint: 1, aux: 0 }], [t => S(t) - 0.09, S, W, { aux: 0.04, rough: 0.28 }]] : [[-0.15, 0.14, '#4a4440'], [0.14, S, W, { tint: p.tint, aux: 0.08 }]]);
  decked(g, h, ts, S, { color: p.deck, kind: p.plank ? K.DECK : K.PLAIN, aux: 0.05, w: 0.02, camber: 0.05 }); if (lod < 2) bulwark(g, h, ts, t => S(t) + 0.05, { cap: p.plank ? TEAK : '#d9d7cf', w: 0.08, lip: 0.02, th: 0.04, kind: p.plank ? K.DECK : K.PLAIN });
  if (lod < 2) {
    house(g, { z0: -L * 0.22, z1: cz, w: B * 0.56, y0: y - 0.03, h: p.roof, rf: 0.6, rb: 0.03, rs: 0.14, taper: 0.5, win: lod ? null : [0, p.ports, 0], v0: 0.3, v1: 0.72, gap: 0.2, rc: '#dcd9cf', over: 0.01, crown: 0.05, u: 0.1 });
    for (const s of [1, -1]) { const x = s * B * 0.22; g.use('#dedbd1', K.PLAIN, 0.4).box(x - 0.11, y - 0.02, cz + 0.05, x + 0.11, y + 0.28, L * 0.42, 55, 0.05); if (p.plank) g.use(TEAK, K.DECK).box(x - 0.08, y + 0.28, cz + 0.1, x + 0.08, y + 0.3, L * 0.41, 63); }
    dodger(g, cz + 0.05, y + p.roof - 0.12, B * 0.2);
  } else g.use('#d9d7cf', K.PLAIN).box(-B * 0.25, y, -L * 0.2, B * 0.25, y + p.roof, cz, 55);
  if (!lod) {
    if (p.wheel) { g.use(W, K.PLAIN, 0.4).box(-0.09, y, L * 0.31, 0.09, y + 0.84, L * 0.31 + 0.22, 63, 0.03); wheel(g, 0, y + 0.84, L * 0.31 + 0.25, p.wheel); for (const s of [1, -1]) winch(g, s * B * 0.22, y + 0.3, L * 0.27); }
    else { line(g, [0, y + 0.3, L * 0.34], [0, y + 0.45, L * 0.48], 0.03, 0.045, TEAK, 0.4); outboard(g, L / 2 + 0.03, 0.5, 0.74); }
    winch(g, B * 0.17, y + p.roof, cz - 0.4); for (const x of [-B * 0.24, -B * 0.17]) { const t = S(1), Z = v => h.z(1, v) + 0.06; line(g, [x, 0.2, Z(0.2)], [x, t * 0.6, Z(t * 0.6)], 0.016, 0.016, STEEL, 0.7); line(g, [x, t * 0.6, Z(t * 0.6)], [x, t, Z(t)], 0.016, 0.016, STEEL, 0.7); line(g, [x, t, Z(t)], [x, t + 0.45, Z(t)], 0.016, 0.016, STEEL, 0.7); } for (const k of [0.24, 0.45, 0.66, 0.87]) { const v = S(1) * k; line(g, [-B * 0.24, v, h.z(1, v) + 0.06], [-B * 0.17, v, h.z(1, v) + 0.06], 0.014, 0.014, STEEL, 0.7); } buoy(g, B * 0.27, S(1) + 0.52, L / 2 - 0.22); fenders(g, z => h.x(h.t(z), 0.6), S(0.5), [-L * 0.18, L * 0.07, L * 0.3]);
  }
  if (p.big && lod < 2) { // bimini over the helm, an arch with a solar panel astern
    g.use(W, K.CLOTH, 0.9, { tint: 1 }).box(-1.25, 3.2, 2.7, 1.25, 3.3, 4.75, 63, 0.07); for (const s of [1, -1]) { for (const z of [2.85, 4.6]) line(g, [s * 1.2, 1.5, 3.7], [s * 1.2, 3.2, z], 0.016); line(g, [s * 1.6, 1.38, 5.9], [s * 1.35, 3.0, 6.0], 0.035, 0.035, STEEL, 0.7); }
    line(g, [-1.35, 3.0, 6.0], [1.35, 3.0, 6.0], 0.035, 0.035, STEEL, 0.7); g.use('#1b2533', K.GLASS, 0.15, { aux: 0.2 }).box(-1.1, 3.04, 5.7, 1.1, 3.08, 6.4, 63);
  }
  rails(g, h, lod, p.rail, p.railH); rig(g, lod, { ...m, bow: [0, S(0), -L / 2 + 0.1], stern: [0, S(1) + 0.1, L / 2 - 0.2], beam: B * 0.93 });
}
const T = {
  yacht: (g, lod) => sail(g, lod, SAIL.yacht),
  sloop: (g, lod) => sail(g, lod, SAIL.sloop),
  pocket: (g, lod) => sail(g, lod, SAIL.pocket),
  // Two masts, a bowsprit, a deckhouse with real windows and much varnished wood.
  ketch(g, lod) {
    const h = H_(12.2, 3.7, [1.72, 1.08, 1.5], { low: 0.62, dip: 2, stem: 1.5, stemPow: 0.9, stern: 0.9, deck: { a: 0.46, p: 2.2, b: 0.62, q: 2, s: 0.52 }, water: { a: 0.5, p: 1.6, b: 0.55, q: 1.9, s: 0.12 }, flare: 1.1 }), S = h.sheer, ts = STATIONS[lod];
    skin(g, h, ts, lod < 2 ? [[-0.25, 0.1, '#3d2a22', { aux: 0.2 }], [0.1, t => S(t) - 0.3, CREAM, { tint: 0.5, aux: 0.1, rough: 0.28 }], [t => S(t) - 0.3, t => S(t) - 0.2, TEAK, { kind: K.DECK, aux: 0.1 }], [t => S(t) - 0.2, S, CREAM, { tint: 0.5, aux: 0.08 }]] : [[-0.15, 0.12, '#3d2a22'], [0.12, S, CREAM, { tint: 0.5 }]]); deck(g, h, ts, t => S(t) - 0.04, { color: '#a8855c', kind: K.DECK, aux: 0.08, w: 0.05, camber: 0.05 }); if (lod < 2) bulwark(g, h, ts, t => S(t) + 0.14, { cap: TEAK, w: 0.14, th: 0.06, y0: t => S(t) - 0.05, inner: CREAM, kind: K.DECK });
    house(g, { z0: -1.1, z1: 2.1, w: 2.25, y0: 1.04, h: 1.12, rf: 0.12, rs: 0.08, taper: 0.8, win: lod > 1 ? null : [2, 3, 1], v0: 0.46, v1: 0.86, color: '#9a7350', rc: '#d9d5c6', over: 0.1, crown: 0.05 }); if (lod < 2) house(g, { z0: -3.3, z1: -1.2, w: 1.8, y0: 1.06, h: 0.42, rf: 0.25, taper: 0.7, win: lod ? null : [0, 2, 0], color: '#9a7350', rc: '#d9d5c6', v0: 0.3, v1: 0.75, over: 0.03, crown: 0.06, u: 0.16 });
    line(g, [0, 1.7, -5.6], [0, 2.1, -7.4], 0.085, 0.06, TEAK, 0.4); if (!lod) { stays(g, [[[0, 2.1, -7.35], [0, 0.15, -5.75]]], 0.012); wheel(g, 0, 2.0, 3.35, 0.4); g.use(TEAK, K.DECK).box(-0.12, 1.05, 3.4, 0.12, 2.0, 3.6, 63); for (const s of [1, -1]) { winch(g, s * 1.1, 1.3, 2.7); g.use(DARK, K.METAL, 0.5).box(s * 0.25 - 0.06, 1.75, -5.9, s * 0.25 + 0.06, 1.95, -5.5, 63); } }
    rails(g, h, lod, [0.04, 0.18, 0.36, 0.55, 0.75, 0.96], 0.62);
    rig(g, lod, { z: -2.0, y0: 1.4, top: 14.6, boom: 3.9, boomY: 2.65, bow: [0, 2.0, -7.5], stern: [0, 11, 3.9], beam: 3.5, spread: [0.55], thick: 0.1 });
    rig(g, lod, { z: 3.9, y0: 1.4, top: 10.8, boom: 2.3, boomY: 2.5, bow: [0, 11, -1.9], stern: [0, 1.6, 6.0], beam: 3.0, spread: [0.6], jib: false, thick: 0.07 });
    if (!lod) { stays(g, [[[0, 14.3, -1.94], [0, 10.6, 3.94]]]); fenders(g, z => h.x(h.t(z), 0.9), 1.25, [-2.4, 0.4, 2.9], '#d9d5c6'); }
  },
  // A trawler yacht: high bow, saloon, wheelhouse, flybridge under canvas, a radar mast and a tender on the stern.
  trawler(g, lod) {
    const h = H_(11.6, 4.1, [2.15, 1.32, 1.3], { low: 0.72, dip: 1.6, stem: 1.5, stemPow: 0.85, stern: 0.15, deck: { a: 0.44, p: 2.4, b: 0.78, q: 2, s: 0.9 }, water: { a: 0.52, p: 1.7, b: 0.68, q: 2, s: 0.8 }, flare: 1.3 }), S = h.sheer, ts = STATIONS[lod];
    skin(g, h, ts, lod < 2 ? [[-0.28, 0.1, '#24303a', { aux: 0.2 }], [0.1, t => S(t) - 0.34, W, { tint: 0.5, aux: 0.08, rough: 0.3 }], [t => S(t) - 0.34, t => S(t) - 0.24, TEAK, { kind: K.DECK }], [t => S(t) - 0.24, S, W, { aux: 0.05, rough: 0.3 }]] : [[-0.2, 0.12, '#24303a'], [0.12, S, W, { tint: 0.5 }]]); deck(g, h, ts, t => S(t) - 0.34, { color: '#c9c6bb', kind: K.PLAIN }); if (lod < 2) bulwark(g, h, ts, S, { cap: TEAK, w: 0.13, y0: t => S(t) - 0.36, inner: W, kind: K.DECK });
    house(g, { z0: -2.6, z1: 3.6, w: 3.15, y0: 0.95, h: 1.5, rf: 0.3, rs: 0.06, taper: 0.7, nose: 1.4, win: lod > 1 ? [0, 1, 0, 0] : [3, 4, 2, 1], v0: 0.45, v1: 0.86, rc: W, over: 0.18, crown: 0.015 }); house(g, { z0: -2.1, z1: 0.3, w: 2.5, y0: 2.5, h: 0.95, rf: 0.35, taper: 0.8, win: lod > 1 ? null : [3, 2, 1], v0: 0.3, v1: 0.82, rc: W, over: 0.14, visor: 0.2, crown: 0.02 });
    if (lod < 2) { g.use(W, K.CLOTH, 0.9, { tint: 1 }).box(-1.25, 4.5, -0.2, 1.25, 4.6, 2.6, 63, 0.06); for (const s of [1, -1]) for (const z of [0, 2.5]) line(g, [s * 1.2, 2.6, z], [s * 1.18, 4.5, z], 0.018); g.use('#dcd8cc', K.PLAIN).box(-0.8, 2.52, 0.5, 0.8, 3.1, 1.0, 55, 0.08); line(g, [0, 3.5, -1.0], [0, 5.9, -0.8], 0.06, 0.035, W, 0.4); line(g, [-0.7, 4.9, -0.9], [0.7, 4.9, -0.9], 0.025, 0.025, W, 0.4); g.use('#eceae2', K.PLAIN, 0.35).cyl(0, 5.05, -0.95, 0, 5.28, -0.95, 0.31, 0.27, 10, 2); g.use(TEAK, K.DECK).box(-1.6, 0.34, 5.75, 1.6, 0.44, 6.35, 63); }
    if (!lod) { dinghy(g, 0, 1.62, 5.6, 2.7, 1.3, { yaw: Math.PI / 2, cover: '#8a8f8e' }); for (const s of [1, -1]) line(g, [s * 0.9, 1.0, 5.2], [s * 0.9, 2.1, 5.75], 0.03, 0.03, STEEL, 0.6); for (const s of [1, -1]) buoy(g, s * 1.68, 1.9, 1.6, true); fenders(g, z => h.x(h.t(z), 0.9), 1.3, [-2.2, 0.8, 3.4]); }
    rails(g, h, lod, [0.02, 0.12, 0.24, 0.38, 0.55], 0.65, false);
  },
  // A fast motor cruiser: long low cabin, raked screen, an arch, a bathing platform.
  sport(g, lod) {
    const h = H_(9.6, 3.2, [1.35, 1.02, 0.92], { low: 0.8, dip: 1.4, stem: 1.9, stemPow: 0.8, stern: 0.08, deck: { a: 0.5, p: 2.2, b: 0.8, q: 2, s: 0.9 }, water: { a: 0.6, p: 1.7, b: 0.72, q: 2, s: 0.86 }, flare: 1.45 }), S = h.sheer, ts = STATIONS[lod];
    skin(g, h, ts, lod < 2 ? [[-0.25, 0.08, '#1d2c44', { aux: 0.05 }], [0.08, t => S(t) - 0.3, W, { tint: 0.5, aux: 0.04, rough: 0.22 }], [t => S(t) - 0.3, t => S(t) - 0.18, '#1d2c44', { tint: 1, aux: 0, rough: 0.22 }], [t => S(t) - 0.18, S, W, { aux: 0, rough: 0.22 }]] : [[-0.15, 0.1, '#1d2c44'], [0.1, S, W, { tint: 0.5, aux: 0.04 }]]); decked(g, h, ts, S, { color: '#dedbd2', kind: K.PLAIN, w: 0, camber: 0.07 });
    house(g, { z0: -2.6, z1: 0.9, w: 2.3, y0: 1.0, h: 0.46, rf: 1.3, rs: 0.2, taper: 0.45, win: lod ? null : [0, 2, 0], v0: 0.25, v1: 0.75, rc: W, over: 0.01, crown: 0.06, rough: 0.22 }); if (lod < 2) { panes(g, [1.05, 1.42, 0.7, -1.05, 1.42, 0.7, -0.88, 2.0, 1.25, 0.88, 2.0, 1.25], 3, { v0: 0.04, v1: 0.96, u0: 0.02, u1: 0.98, frame: lod ? null : '#c9ccca' }); g.use(W, K.PLAIN, 0.22); for (const s of [1, -1]) g.beam(s * 1.4, 1.0, 3.2, s * 1.15, 2.5, 3.7, 0.09, 0.34); g.box(-1.2, 2.44, 3.52, 1.2, 2.55, 3.92, 63, 0.04); g.use('#c9c4b6', K.CLOTH, 0.9, { tint: 1 }).box(-1.05, 1.05, 2.2, 1.05, 1.34, 3.0, 55, 0.08); g.use(TEAK, K.DECK).box(-1.35, 0.2, 4.75, 1.35, 0.3, 5.45, 63); }
    if (!lod) { line(g, [0, 2.55, 3.7], [0, 3.6, 4.0], 0.012, 0.007, W, 0.3); wheel(g, 0.55, 1.55, 1.55, 0.22); fenders(g, z => h.x(h.t(z), 0.7), 1.0, [-1.4, 1.2, 3.2], '#26384f'); }
    rails(g, h, lod, [0.02, 0.1, 0.22, 0.36, 0.5], 0.45, false);
  },
  // An open fishing boat with a console, a canvas top and one big outboard.
  console(g, lod) {
    const h = H_(6.2, 2.35, [1.02, 0.7, 0.66], { stem: 0.9, stern: 0.04, deck: { a: 0.46, p: 2.3, b: 0.8, q: 2, s: 0.92 }, water: { a: 0.54, p: 1.7, b: 0.75, q: 2, s: 0.85 }, flare: 1.25 }), S = h.sheer, ts = STATIONS[lod];
    skin(g, h, ts, [[-0.16, 0.07, '#2d3136', { aux: 0.2 }], [0.07, t => S(t) - 0.1, W, { tint: 0.5, aux: 0.15, rough: 0.3 }], [t => S(t) - 0.1, S, W, { aux: 0.1 }]]); deck(g, h, ts, t => t < 0.28 ? S(t) - 0.06 : 0.3, { color: '#c6c3b9', kind: K.PLAIN }); if (lod < 2) bulwark(g, h, ts, S, { cap: W, w: 0.14, y0: 0.3, inner: '#cfcdc4' });
    house(g, { z0: -0.35, z1: 0.45, w: 0.86, y0: 0.3, h: 0.86, rf: 0.2, rs: 0.05, taper: 0.8, color: W, rc: '#cfccc2', over: 0, crown: 0.02 });
    if (lod < 2) { g.use('#2b3d46', K.PLAIN, 0.08).q(0.36, 1.16, -0.12, -0.36, 1.16, -0.12, -0.3, 1.5, 0.05, 0.3, 1.5, 0.05); /* not glass: an open boat's screen has no lamp behind it */ for (const s of [1, -1]) line(g, [s * 0.36, 1.16, -0.12], [s * 0.3, 1.52, 0.05], 0.012, 0.012, STEEL, 0.7); line(g, [-0.3, 1.52, 0.05], [0.3, 1.52, 0.05], 0.012, 0.012, STEEL, 0.7);
      g.use(W, K.PLAIN, 0.4).box(-0.4, 0.3, 0.9, 0.4, 0.84, 1.24, 55, 0.04); g.use('#31527a', K.CLOTH, 0.85).box(-0.4, 0.84, 0.9, 0.4, 0.94, 1.24, 63, 0.04);
      for (const s of [1, -1]) for (const z of [-0.2, 0.75]) line(g, [s * 0.46, 0.32, z], [s * 0.58, 2.2, z * 1.4], 0.02, 0.02, STEEL, 0.7); g.use(W, K.CLOTH, 0.9, { tint: 1 }).box(-0.72, 2.2, -0.45, 0.72, 2.28, 1.2, 63, 0.05); }
    outboard(g, 3.1, 0.42, 1.05); rails(g, h, lod, [0.02, 0.12, 0.26], 0.28, false);
    if (!lod) { wheel(g, 0, 1.06, 0.58, 0.19); line(g, [0.4, 2.28, 1.1], [0.7, 4.0, 1.5], 0.009, 0.005, W, 0.3); line(g, [-0.4, 2.28, 1.1], [-0.7, 4.0, 1.5], 0.009, 0.005, W, 0.3); fenders(g, z => h.x(h.t(z), 0.5), 0.7, [-0.4, 1.8], '#26384f'); }
  },
  // Laid up under a canvas that is pulled down over both sides and tied.
  tarp(g, lod) {
    const h = H_(7.4, 2.55, [1.02, 0.76, 0.76], { stem: 0.8, stern: 0.15, deck: { a: 0.48, p: 2.2, b: 0.68, q: 2, s: 0.8 }, water: { a: 0.52, p: 1.6, b: 0.6, q: 2, s: 0.7 } }), S = h.sheer, ts = STATIONS[lod];
    skin(g, h, ts, [[-0.16, 0.08, '#3a3f45', { aux: 0.25 }], [0.08, S, W, { tint: 0.5, aux: 0.3 }]]);
    const ridge = t => S(t) + 0.12 + 0.62 * Math.sin(Math.PI * Math.min(1, t * 1.05)) - 0.07 * (Math.sin(t * 23) > 0.5 ? 1 : 0);
    g.use(W, K.CLOTH, 0.92, { tint: 1 }).grid(ts.map(t => { const s = S(t), X = h.x(t, s) + 0.035, Z = h.z(t, s), R = ridge(t), sag = 0.05 * Math.sin(t * 31); return [X, s - 0.2, Z, X, s + 0.02, Z, X * 0.62, mix(s, R, 0.62) - sag, Z, 0, R, Z, -X * 0.62, mix(s, R, 0.62) - sag, Z, -X, s + 0.02, Z, -X, s - 0.2, Z]; }));
    if (!lod) { for (const t of [0.15, 0.35, 0.55, 0.75, 0.9]) for (const s of [1, -1]) { const y = S(t), X = h.x(t, y) + 0.05, Z = h.z(t, y); line(g, [s * X, y - 0.18, Z], [s * X * 0.94, y - 0.52, Z + 0.1], 0.008, 0.008, '#c8b98e', 0.2); } fenders(g, z => h.x(h.t(z), 0.5), 0.76, [-1.1, 1.5]); }
    if (lod < 2) { line(g, [0, ridge(0.5) - 0.1, -3.2], [0, ridge(0.5) + 0.05, 3.2], 0.03, 0.03, ALU); outboard(g, 3.7, 0.45, 0.7); }
  },
  // A rowing dinghy with its oars laid in.
  dinghy(g, lod) {
    dinghy(g, 0, 0.16, 0, 3.2, 1.45, { color: '#e0ddd4', ts: STATIONS[lod ? 2 : 1] });
    if (lod < 2) { g.use(TEAK, K.DECK); for (const z of [-0.5, 0.35, 1.1]) g.box(-0.6, 0.48, z, 0.6, 0.52, z + 0.22, 63); g.use(W, K.PLAIN, 0.4, { tint: 1 }).box(-0.72, 0.6, -1.35, -0.66, 0.66, 1.4, 63); g.box(0.66, 0.6, -1.35, 0.72, 0.66, 1.4, 63); for (const s of [1, -1]) { line(g, [s * 0.35, 0.56, -1.2], [s * 0.2, 0.58, 1.3], 0.022, 0.022, TEAK, 0.3); g.use(TEAK, K.DECK).box(s * 0.35 - 0.07, 0.54, -1.5, s * 0.35 + 0.07, 0.57, -1.05, 63); } }
  },
};
// The wharf fleet's cruiser and skiff, with fenders of their own here.
const fromFleet = (type, half, y, zs) => lod => { const g = model(type, lod); if (!lod) fenders(g, z => half * (1 - (Math.abs(z) / zs[3]) ** 3 * 0.5), y, zs.slice(0, 3)); return g; };
const SHARED = { cruiser: fromFleet('cruiser', 1.9, 1.38, [-2.4, 0.8, 3.6, 8]), skiff: fromFleet('skiff', 1.06, 0.72, [-1.1, 0.5, 2.0, 4.6]) };
export const TYPES = Object.keys(HULLS);
export function build(type, lod) { if (SHARED[type]) return SHARED[type](lod); const g = new Geo(lod ? 768 : 3072); T[type](g, lod); return g; }
// Where a name goes on the stern: z, height, width (nominal size), and the colours a boat of the type is painted or covered in.
export const STERN = { sloop: [5.25, 0.7, 1.08, 0.39], cruiser: [5.95, 0.6, 2.2, 0.08], yacht: [6.52, 0.83, 1.38, 0.4], pocket: [3.72, 0.49, 0.84, 0.3], ketch: [5.75, 0.85, 1.05, 0.64], trawler: [5.74, 0.7, 2.3, 0.13], sport: [4.76, 0.46, 1.8, 0.09], skiff: [3.18, 0.4, 1.15, 0.05], console: [3.09, 0.4, 1.1, 0.05], tarp: [3.64, 0.45, 1.1, 0.19] };
const CANVAS = ['#263f66', '#263f66', '#2b5580', '#1f2f4a', '#8a7a5e', '#2f5a48', '#7a2d30', '#8e9294', '#c8c2b0', '#2a6f86', '#1f2f4a', '#263f66'];
const HULL = ['#1f2f4a', '#e2e0d8', '#e2e0d8', '#24402f', '#e2e0d8', '#7a2d30', '#dcd3bb', '#e2e0d8', '#1f2f4a', '#33607c'];
export const PALETTE = { yacht: HULL, ketch: ['#e4ddc8', '#dfded7', '#2f5a48', '#7a2d30', '#1f2f4a', '#8a7a5e'], tarp: ['#2b5580', '#2b5580', '#5d6a58', '#8e9294', '#b6aa8c', '#263f66'], dinghy: ['#2f5f8e', '#97342b', '#3c6b4c', '#d5d3ca', '#c8912f'] };
export const colour = (type, r) => { const p = PALETTE[type] ?? CANVAS; return p[Math.floor(r() * p.length)]; };
