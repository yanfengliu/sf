// The church kit: towers with open belfries, spires and caps, domes on drums, gable fronts with rose windows and deep doors, buttresses, crosses.
// A church is a few measured numbers (churches.js); the shapes are worked out here. Axes of a church: u, v as the house rules have them (tools/trace.mjs), heights in metres above its foot.
import { STY, CELL, plain, win } from '../../src/world/assets/landmarks/styles.js';
import { ccw, ngon, offset, shade } from '../../src/world/assets/landmarks/mesh.js';
import { hoop, pinnacle } from '../../src/world/assets/landmarks/parts.js';
import { pierce, pane, hood } from '../../src/world/assets/landmarks/kit.js';

const PI = Math.PI;
const ASHLAR = { joint: [0.92, 0.41, 0.012, 0.22], weather: [0.13, 0.22, 0.12, 0] }, BRICK = { joint: [0.215, 0.076, 0.011, 0.3], weather: [0.16, 0.14, 0.2, 0] }, STUCCO = { weather: [0.14, 0.26, 0.12, 0] };
plain('silAshlar', 'stone', ASHLAR);
plain('silRubble', 'stone', { joint: [0.42, 0.27, 0.028, 0.4], weather: [0.2, 0.2, 0.14, 0] });
plain('silSlate', 'stone', { joint: [0.25, 0.19, 0.008, 0.3], weather: [0.14, 0.1, 0.09, 0] });
plain('silLead', 'concrete', { joint: [0.23, 0.31, 0.018, 0.6], weather: [0, 0, 0, 0] }); // leaded church glass, dark from outside
const KINDS = { S: { kind: 'stone', ...ASHLAR }, B: { kind: 'brick', ...BRICK }, P: { kind: 'concrete', ...STUCCO } };
const SHAPES = {
  Tall: { cell: [3.5, 9], open: [0.35, 0.2, 0.65, 0.85], depth: 0.38, panes: [2, 9], bar: [0.05, 0.04], glass: '#262d44', frame: '#8f897c', arch: 0.075, lit: -0.35 },
  Pair: { cell: [3.1, 7.5], open: [0.27, 0.22, 0.73, 0.79], depth: 0.32, panes: [2, 6], bar: [0.09, 0.05], glass: '#2b303d', frame: '#a8a192', arch: 0.125, lit: -0.35 },
  Small: { cell: [3.0, 4.2], open: [0.31, 0.22, 0.69, 0.8], depth: 0.25, panes: [2, 3], bar: [0.06, 0.05], glass: '#232a31', frame: '#c9c2b2', arch: 0.12, lit: -0.4 },
};
for (const [s, shape] of Object.entries(SHAPES)) for (const [k, kind] of Object.entries(KINDS)) win('sil' + s + k, { ...shape, ...kind, blinds: 0, tilt: 0.02, rough: 0.2, shine: 0.14 });

const MAT = { ashlar: ['silAshlar', 'S'], rubble: ['silRubble', 'S'], brick: ['brick', 'B'], stucco: ['concrete', 'P'] };
export const ROOF = { slate: [0x4c5256, 'silSlate'], green: [0x5b675f, 'silSlate'], tile: [0x97563c, 'tile'], copper: [0x6f9080, 'seamed'], lead: [0x727977, 'seamed'], flat: [0x6e6b64, 'roof'] };
export const GLASS = 0x27304a, LOUVRE = 0x2a2825, CROSS = 0xd9d3c4;
const TURN = { '+v': 0, '-v': PI, '+u': PI / 2, '-u': -PI / 2 };

export const rectP = (u0, u1, v0, v1) => ccw([[u0, v0], [u1, v0], [u1, v1], [u0, v1]]);
export const square = (u, v, h) => rectP(u - h, u + h, v - h, v + h);
export const oct = (u, v, r, n = 8) => ccw(ngon(u, v, r, n, PI / n));
// The part of an outline inside a box, so that no mass of a church reaches past its own walls in the map.
export function clip(P, u0, u1, v0, v1) {
  for (const [k, lim, s] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    const out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[k] - lim) * s, db = (b[k] - lim) * s; if (da >= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } P = out;
  }
  const Q = P.filter((p, i) => Math.hypot(p[0] - P[(i + 1) % P.length][0], p[1] - P[(i + 1) % P.length][1]) > 0.05);
  return Q.length > 2 ? ccw(Q) : [];
}

export class Church {
  constructor(ctx, near, c) {
    this.ctx = ctx; this.near = near; this.c = c; this.cs = Math.cos(c.a); this.sn = Math.sin(c.a);
    this.G = ctx.geo(0, 1 << 14); this.F = ctx.geo(0, 1 << 12); this.X = ctx.geo(0, 1 << 10); this.home();
  }
  W(u, v) { return [this.c.o[0] + u * this.cs + v * this.sn, this.c.o[1] - u * this.sn + v * this.cs]; }
  home(g) { for (const q of g ? [g] : [this.G, this.F, this.X]) q.at(this.c.o[0], this.c.y, this.c.o[1], this.c.a); return g; }
  // The writer g on a wall plane: x along it, y up from the foot, z out of it towards `side`.
  face(u, v, side, g = this.G) { const [x, z] = this.W(u, v); return g.at(x, this.c.y, z, this.c.a + TURN[side]); }
  done(name = 'church') { this.ctx.put(name, this.G); if (this.F.m) this.ctx.put(name + ' fine', this.F, { feature: 0.18 }); if (this.X.m) this.ctx.put(name + ' crosses', this.X, { feature: 0.24 }); }

  walls(P, y0, y1, col, mat, shape, g = this.G) {
    if (P.length < 3) return; const [pn, k] = MAT[mat];
    if (!shape) { g.use(col, { sty: STY[pn] }); g.prism(P, y0, y1, { cap: false }); return; }
    const name = 'sil' + shape + k; g.use(col, { sty: STY[name], seed: Math.round(Math.abs(y1 * 7 + P[0][0] * 13)) & 255 }); g.prism(P, y0, y1, { cell: CELL[name], floors: shape === 'Small' ? 0 : 1, min: 0.8, blank: STY[pn], cap: false });
  }
  // A moulding round an outline: `out` proud and h high, its lower face sloped back.
  cornice(P, y, out, h, col, g = this.G) { if (P.length < 3) return; g.use(col, { sty: STY.silAshlar }); g.sweep(P, y, [[0.01, 0], [out * 0.55, h * 0.34], [out, h * 0.42], [out, h * 0.96], [0, h]]); }
  // Walls of a body of the church: a base course a little proud, windows of one tier, a cornice at the eaves.
  body(P, eave, col, mat, shape = 'Tall', trim = col, { base = true, cap = null, lo = null } = {}) {
    if (P.length < 3) return; const G = this.G;
    if (base) { const B = offset(P, 0.09); this.walls(B, -1.2, 1.05, shade(col, 0.84), mat); G.ring(B, P, 1.05); }
    const y0 = base ? 1.05 : -1.2; if (lo != null && lo > y0) this.walls(P, y0, lo, col, mat); this.walls(P, Math.max(y0, lo ?? y0), eave, col, mat, shape); this.cornice(P, eave - 0.32, 0.24, 0.36, trim);
    if (cap != null) { G.use(cap, { sty: STY.roof }); G.cap2(P, eave + 0.01); }
  }
  flat(P, y, col = ROOF.flat[0]) { if (P.length < 3) return; this.G.use(col, { sty: STY.roof }); this.G.cap2(P, y); }
  nave(u0, u1, v0, v1, eave, ridge, along, roof, col, mat, shape = 'Tall', trim = col, opt = {}) { this.body(rectP(u0, u1, v0, v1), eave, col, mat, shape, trim, opt); this.gable([u0, u1], [v0, v1], eave, ridge, along, roof, col, mat); }
  gable([u0, u1], [v0, v1], eave, ridge, along, [rc, rs], col, mat, over = 0.4) {
    let P = rectP(u0, u1, v0, v1); if ((Math.abs(P[1][0] - P[0][0]) > 1e-6) !== (along === 'u')) P = [...P.slice(1), P[0]];
    this.G.use(rc, { sty: STY[rs] }); this.G.gable(P, eave, ridge - eave, { over, thick: 0.22, wall: col, wallSty: STY[MAT[mat][0]] });
    const F = this.F; F.use(shade(rc, 0.8), { sty: STY.seamed }); // the ridge tiles
    if (along === 'u') F.beam(u0 - over, ridge + 0.04, (v0 + v1) / 2, u1 + over, ridge + 0.04, (v0 + v1) / 2, 0.3, 0.14); else F.beam((u0 + u1) / 2, ridge + 0.04, v0 - over, (u0 + u1) / 2, ridge + 0.04, v1 + over, 0.3, 0.14);
  }
  // A roof of one slope over an aisle: low at its outer side, high where it meets the nave, which lies towards `to` ('+v' or '-v').
  lean(u0, u1, v0, v1, low, high, to, [rc, rs], col, mat) {
    const G = this.G, o = to === '+v' ? v0 : v1, i = to === '+v' ? v1 : v0, k = to === '+v' ? -1 : 1, e = o + k * 0.35, l = low - 0.1;
    G.use(rc, { sty: STY[rs] });
    if (to === '+v') G.quad(u1, l, e, u0, l, e, u0, high, i, u1, high, i); else G.quad(u0, l, e, u1, l, e, u1, high, i, u0, high, i);
    G.use(col, { sty: STY[MAT[mat][0]] });
    if (to === '+v') { G.tri(u0, low, o, u0, low, i, u0, high, i); G.tri(u1, low, i, u1, low, o, u1, high, i); } else { G.tri(u0, low, o, u0, high, i, u0, low, i); G.tri(u1, low, i, u1, high, i, u1, low, o); }
  }
  apse(u, v, r, to, eave, ridge, col, mat, [rc, rs], shape = 'Tall', n = 5) {
    const A = { '+u': 0, '+v': PI / 2, '-u': PI, '-v': -PI / 2 }[to], P = []; for (let i = 0; i <= n; i++) { const t = A - PI / 2 + PI * i / n; P.push([u + r * Math.cos(t), v + r * Math.sin(t)]); }
    const Q = ccw(P); this.body(Q, eave, col, mat, shape); this.G.use(rc, { sty: STY[rs] }); this.G.pyramid(offset(Q, 0.35), eave - 0.05, u, ridge, v);
  }

  // A cross with a ball under it, facing the front of the church.
  cross(u, y, v, h = 2.2, side = this.c.front, col = CROSS) {
    const X = this.face(u, v, side, this.X), t = Math.max(0.15, h * 0.085); X.use(col, { sty: STY.smooth, rough: 0.5 });
    X.box(-t / 2, y, -t / 2, t / 2, y + h, t / 2, ''); X.box(-h * 0.3, y + h * 0.64 - t / 2, -t / 2, -t / 2, y + h * 0.64 + t / 2, t / 2, ''); X.box(t / 2, y + h * 0.64 - t / 2, -t / 2, h * 0.3, y + h * 0.64 + t / 2, t / 2, '');
    X.lathe(0, 0, [[0, y - t], [t * 1.5, y + t * 0.5], [0, y + t * 2]], 6); this.home(this.X);
  }
  // Belfry openings, one face of a tower or drum at a time (the writer stands on the face): deep arches with louvres in them.
  belfry(g, w, y0, y1, col, sty, { n = 2, point = 0, depth = 0.65, trim = col, ow = null } = {}) {
    const W = w / 2, pier = Math.max(0.45, w * 0.12), bay = (w - pier * 2) / n, o = ow ?? bay * 0.68, rise = point ? o * 0.85 : o / 2, sill = y0 + 0.5, spring = Math.max(sill + 0.6, y1 - 0.75 - rise);
    const holes = Array.from({ length: n }, (_, i) => ({ x: -W + pier + bay * (i + 0.5), w: o, sill, spring, rise, point, depth, seg: this.near ? 10 : 4, back: pane(STY.louvre, LOUVRE) }));
    g.use(col, { sty }); pierce(g, -W, W, y0, y1, 0, holes, { depth });
    if (!this.near) return;
    const F = this.F.at(g.ox, g.oy, g.oz, Math.atan2(g.s, g.c));
    for (const h of holes) {
      F.use(trim, { sty: STY.silAshlar }); hood(F, h.x, spring, o + 0.36, rise + 0.18, 0, { t: 0.18, d: 0.14, point, seg: 10 }); F.box(h.x - o / 2 - 0.1, sill - 0.16, -0.05, h.x + o / 2 + 0.1, sill, 0.14);
      F.use(0x4a4238, { sty: STY.timber }); for (let y = sill + 0.22; y < spring + rise * 0.45; y += 0.4) F.quad(h.x - o / 2, y, -0.18, h.x + o / 2, y, -0.18, h.x + o / 2, y + 0.26, -0.48, h.x - o / 2, y + 0.26, -0.48);
      if (o > 1.5) { F.use(trim, { sty: STY.silAshlar }); F.box(h.x - 0.08, sill, -0.3, h.x + 0.08, spring + rise * 0.6, -0.12); }
    }
    this.home(this.F);
  }
  eachFace(u, v, h, fn, g = this.G) { for (const [side, du, dv] of [['+u', 1, 0], ['-u', -1, 0], ['+v', 0, 1], ['-v', 0, -1]]) fn(this.face(u + du * h, v + dv * h, side, g), side, du, dv); this.home(g); }

  // A square tower. b0 to b1 the belfry, `top` what crowns it, apex the highest point as the laser has it.
  tower({ u, v, w, col, mat = 'ashlar', trim = col, b0, b1, apex, top = 'pyramid', roof = ROOF.slate, open = {}, corner = false, from = -1.2, door = null, clock = false }) {
    const G = this.G, h = w / 2, P = square(u, v, h), [pn] = MAT[mat], sty = STY[pn];
    if (from < 0) { const B = square(u, v, h + 0.1); this.walls(B, -1.2, 1.05, shade(col, 0.84), mat); G.ring(B, P, 1.05); }
    const y0 = from < 0 ? 1.05 : from;
    // the shaft: on the side of the door a deep doorway and a tall window, slits elsewhere
    this.eachFace(u, v, h, (g, side) => {
      g.use(col, { sty });
      if (side === door) {
        const dw = Math.min(3, w * 0.42), dr = dw * (open.point ? 0.75 : 0.5), ds = y0 + 3.2, wy = Math.max(ds + dw / 2 + 1.6, b0 * 0.36), ws = Math.max(wy + 2, b0 * 0.72);
        pierce(g, -h, h, y0, b0, 0, [{ x: 0, w: dw, sill: y0, spring: ds, rise: dr, point: open.point ?? 0, depth: 0.75, seg: this.near ? 10 : 4, back: pane(STY.timber, this.c.door ?? 0x4a2d20, { nx: 2 }) }, { x: 0, w: dw, sill: wy, spring: ws, rise: dr, point: open.point ?? 0, depth: 0.45, seg: this.near ? 10 : 4, back: pane(STY.silLead, GLASS, { ex: 5 }) }]);
        if (this.near) { g.use(trim, { sty: STY.silAshlar }); hood(g, 0, ds, dw + 0.5, dr + 0.25, 0, { t: 0.28, d: 0.24, point: open.point ?? 0 }); hood(g, 0, ws, dw + 0.3, dr + 0.15, 0, { t: 0.2, d: 0.16, point: open.point ?? 0 });
        g.use(0x9d988d, { sty: STY.concrete }); for (let k = 0; k < 6; k++) g.box(-dw / 2 - 0.4 - k * 0.05, -1.2, k * 0.3 - 0.05, dw / 2 + 0.4 + k * 0.05, y0 - k * y0 / 6, (k + 1) * 0.3, 'bk'); }
      } else {
        g.wall(-h, 0, h, 0, y0, b0);
        const slits = [b0 * 0.42, b0 * 0.7].filter(y => y > 3 && y + 2.2 < b0);
        for (const y of slits) { g.use(GLASS, { sty: STY.silLead, rough: 0.25 }); g.quad(-0.32, y, 0.025, 0.32, y, 0.025, 0.32, y + 1.7, 0.025, -0.32, y + 1.7, 0.025); g.use(trim, { sty: STY.silAshlar }); g.box(-0.52, y - 0.2, 0, 0.52, y, 0.18); g.box(-0.48, y + 1.7, 0, 0.48, y + 1.96, 0.14); }
      }
      if (clock) { g.use(CROSS, { sty: STY.smooth }); hoop(g, 0, b0 - 1.9, [[1.15, 0.02], [1.05, 0.12], [0, 0.1]], this.near ? 20 : 8); g.use(0x22201c, { sty: STY.dark }); g.box(-0.05, b0 - 1.95, 0.11, 0.05, b0 - 1.05, 0.15); g.box(-0.05, b0 - 1.95, 0.11, 0.62, b0 - 1.85, 0.15); }
    });
    this.cornice(P, b0 - 0.28, 0.2, 0.3, trim);
    this.eachFace(u, v, h, g => this.belfry(g, w, b0, b1, col, sty, { trim, ...open }));
    this.cornice(P, b1 - 0.1, 0.36, 0.5, trim);
    // corners: clasping buttresses that step in as they rise
    if (corner) this.eachFace(u, v, h, g => { for (const s of [-1, 1]) { const x = s * (h - 0.45); g.use(col, { sty }); g.box(x - 0.42, -1.2, -0.05, x + 0.42, b0 * 0.52, 0.36, 'bk'); this.wedge(g, x - 0.42, x + 0.42, b0 * 0.52, b0 * 0.52 + 0.7, 0.36, 0.2); g.box(x - 0.34, b0 * 0.52, -0.05, x + 0.34, b1, 0.2, 'bk'); this.wedge(g, x - 0.34, x + 0.34, b1, b1 + 0.5, 0.2, 0); } });
    this.crown({ u, v, w, col, trim, mat, y: b1 + 0.4, apex, top, roof, open });
  }
  wedge(g, x0, x1, y0, y1, d0, d1) { g.quad(x0, y0, d0, x1, y0, d0, x1, y1, d1, x0, y1, d1); g.tri(x1, y0, d0, x1, y0, 0, x1, y1, d1); g.tri(x0, y0, 0, x0, y0, d0, x0, y1, d1); }

  crown({ u, v, w, col, trim, mat, y, apex, top, roof: [rc, rs], open }) {
    const G = this.G, h = w / 2, P = square(u, v, h), sty = STY[MAT[mat][0]], cr = Math.min(2.6, Math.max(0.9, w * 0.26));
    const parapet = (hh, teeth) => { const Q = square(u, v, h + 0.05), I = square(u, v, h - 0.3); G.use(col, { sty }); G.prism(Q, y, y + hh, { cap: false }); G.ring(Q, I, y + hh); G.prism(I.slice().reverse(), y, y + hh, { cap: false }); this.flat(I, y + 0.1); if (teeth) { G.use(trim, { sty }); G.teeth(Q, y + hh, 0.55, 0.6, 0.3, 0.45, { inset: 0.15 }); } };
    const corners = (r, y0, y1, y2) => { for (const [i, j] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) pinnacle(G, u + i * (h - r), v + j * (h - r), y0, y1, y2, r, trim, { open: this.near, fin: 0.35 }); };
    if (top === 'pinnacles') { parapet(1.3, true); corners(w * 0.085, y, y + 2.4, apex - 0.35); return; }
    if (top === 'crenel') { parapet(1.0, true); corners(w * 0.07, y, y + 1.4, apex - 0.3); return; }
    if (top === 'spire') {
      const Q = oct(u, v, h * 1.02); G.use(rc, { sty: STY[rs] }); G.pyramid(Q, y, u, apex - cr, v); this.flat(P, y + 0.02);
      corners(w * 0.1, y - 0.4, y + 1.8, y + (apex - y) * 0.3);
      this.eachFace(u, v, h * 0.7, g => { g.use(trim, { sty: STY.silAshlar }); g.tri(-0.7, y + 0.6, 0.1, 0.7, y + 0.6, 0.1, 0, y + 3.2, -0.3); g.use(LOUVRE, { sty: STY.louvre }); g.quad(-0.28, y + 0.9, 0.13, 0.28, y + 0.9, 0.13, 0.28, y + 1.8, -0.02, -0.28, y + 1.8, -0.02); });
      this.cross(u, apex - cr, v, cr); return;
    }
    if (top === 'pyramid' || top === 'tile') {
      const Q = top === 'tile' ? oct(u, v, h * 1.08) : square(u, v, h + 0.35); G.use(rc, { sty: STY[rs] });
      if (top === 'tile') { const M = oct(u, v, h * 0.62), m = y + (apex - cr - y) * 0.5; this.flat(P, y); G.use(rc, { sty: STY[rs] }); G.loft(Q, y, M, m); G.pyramid(M, m, u, apex - cr, v); corners(w * 0.08, y - 0.6, y + 0.8, y + 2); } else { G.pyramid(Q, y - 0.1, u, apex - cr, v); this.flat(P, y - 0.11); }
      this.cross(u, apex - cr, v, cr); return;
    }
    if (top === 'lantern' || top === 'cupola') { // an eight-sided stage with openings, then a cap
      parapet(0.7, false); const r = h * (open.lr ?? (top === 'lantern' ? 0.62 : 0.7)), ys = y + (apex - y) * (open.ys ?? (top === 'lantern' ? 0.46 : 0.42)), Q = oct(u, v, r);
      for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, [x, z] = this.W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); G.at(x, this.c.y, z, this.c.a + Math.atan2(nx, nz)); this.belfry(G, L, y, ys, col, sty, { n: 1, point: open.point ?? 0, depth: 0.3, trim }); }
      this.home(G); this.cornice(Q, ys - 0.15, 0.3, 0.4, trim); corners(w * 0.07, y, y + 1.6, y + 3.2);
      if (top === 'lantern') { G.use(rc, { sty: STY[rs] }); G.pyramid(oct(u, v, r * 1.12), ys + 0.25, u, apex - cr, v); this.flat(Q, ys + 0.24); }
      else this.bulb(u, v, ys + 0.25, r * 1.05, apex - cr - ys - 0.25, rc, rs);
      this.cross(u, apex - cr, v, cr); return;
    }
    parapet(0.9, false);
  }
  bulb(u, v, y, r, h, col, sty, onion = 0) {
    const n = onion ? 8 : this.near ? 10 : 5, prof = []; for (let i = 0; i <= n; i++) { const t = i / n; prof.push([Math.max(0.05, r * (onion ? Math.sin(PI * (0.22 + 0.78 * t)) * (1 + onion * (1 - t)) * (1 - t * t * 0.35) * 1.18 : Math.cos(t * PI / 2 * 0.97))), y + h * (onion ? t : Math.sin(t * PI / 2))]); }
    this.G.use(col, { sty: STY[sty] }); this.G.lathe(u, v, prof, onion ? 14 : this.near ? 20 : 10, { smooth: true });
  }

  // A drum with windows, its cornice, a ribbed dome and a lantern.
  dome({ u, v, r, y0, drum, rise, col, trim, mat = 'ashlar', roof: [rc, rs], sides = 8, lantern = 2.4, ribs = true }) {
    const P = oct(u, v, r, sides); this.walls(P, y0 - 0.8, y0 + drum, col, mat, 'Pair'); this.cornice(P, y0 + drum - 0.5, 0.5, 0.65, trim); this.flat(P, y0 + drum + 0.1);
    const y = y0 + drum + 0.1, R = r * 0.95; this.bulb(u, v, y, R, rise, rc, rs);
    if (ribs) { const F = this.F; F.use(shade(rc, 1.18), { sty: STY.seamed }); for (let k = 0; k < sides; k++) { const a = k / sides * PI * 2 + PI / sides; let p = null; for (let i = 0; i <= 8; i++) { const t = i / 8 * PI / 2 * 0.9, q = [u + (R * Math.cos(t * 0.97) + 0.06) * Math.cos(a), y + rise * Math.sin(t), v + (R * Math.cos(t * 0.97) + 0.06) * Math.sin(a)]; if (p) F.beam(...p, ...q, 0.22, 0.18); p = q; } } }
    const Q = oct(u, v, r * 0.17), t = y + rise - 0.25; this.walls(Q, t, t + lantern * 0.62, col, mat, 'Small'); this.cornice(Q, t + lantern * 0.55, 0.22, 0.28, trim);
    for (let i = 0; i < Q.length; i++) { const a = Q[i], b = Q[(i + 1) % Q.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L, [x, z] = this.W((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); this.G.at(x, this.c.y, z, this.c.a + Math.atan2(nx, nz)).use(LOUVRE, { sty: STY.louvre }); this.G.quad(-L * 0.28, t + 0.15, 0.03, L * 0.28, t + 0.15, 0.03, L * 0.28, t + lantern * 0.46, 0.03, -L * 0.28, t + lantern * 0.46, 0.03); }
    this.home(this.G); this.G.use(rc, { sty: STY[rs] }); this.G.pyramid(oct(u, v, r * 0.22), t + lantern * 0.8, u, t + lantern * 1.35, v); this.cross(u, t + lantern * 1.3, v, 1.3);
  }

  // The front of a nave: a wall in the plane at (u, v) facing `side`, w wide, with a gable from eave to ridge, doors with steps, windows and a rose.
  front({ side = this.c.front, u, v, w, eave, ridge, col, mat = 'stucco', trim = col, doors = [], windows = [], rose = null, coping = true, cross = true }) {
    const g = this.face(u, v, side), W = w / 2, [pn] = MAT[mat], top = x => eave + Math.max(0, ridge - eave) * (1 - Math.abs(x) / W);
    const seg = this.near ? 10 : 4, low = doors.map(d => ({ seg, depth: 0.8, back: pane(STY.timber, this.c.door ?? 0x4a2d20, { nx: 2 }), rise: d.w / 2, point: 0, ...d })), high = windows.map(q => ({ seg, depth: 0.5, back: pane(STY.silLead, GLASS, { nx: 1, ny: 1, ex: 5 }), rise: q.w / 2, point: 0, ...q })), holes = [...low, ...high];
    const row = (y0, T, H, peak) => { g.use(col, { sty: STY[pn] }); if (peak && !H.some(o => Math.abs(o.x) < o.w / 2)) { pierce(g, -W, 0, y0, T, 0, H.filter(o => o.x < 0)); g.use(col, { sty: STY[pn] }); pierce(g, 0, W, y0, T, 0, H.filter(o => o.x > 0)); } else pierce(g, -W, W, y0, T, 0, H); };
    if (low.length && high.length) { const m = (Math.max(...low.map(d => d.spring + d.rise)) + Math.min(...high.map(q => q.sill))) / 2; row(-1.2, m, low, false); row(m, top, high, ridge > eave); } else row(-1.2, top, holes, ridge > eave);
    g.use(col, { sty: STY[pn] }); if (ridge > eave) g.tri(W, eave, -0.5, -W, eave, -0.5, 0, ridge, -0.5);
    // the wall has a thickness: its top and sides
    g.use(trim, { sty: STY.silAshlar }); g.quad(W, -1.2, 0, W, -1.2, -1, W, eave, -1, W, eave, 0); g.quad(-W, -1.2, -1, -W, -1.2, 0, -W, eave, 0, -W, eave, -1);
    if (coping) { for (const s of [-1, 1]) g.beam(s * (W + 0.2), eave - 0.05, -0.18, 0, ridge + 0.28, -0.18, 0.34, 0.72, 0, 0, 1); g.box(-W - 0.35, eave - 0.45, -0.55, -W + 0.55, eave + 0.35, 0.28); g.box(W - 0.55, eave - 0.45, -0.55, W + 0.35, eave + 0.35, 0.28); }
    else { g.box(-W - 0.1, eave - 0.1, -0.55, W + 0.1, eave + 0.2, 0.18); }
    for (const d of holes) {
      const p = d.point ?? 0; if (this.near) { g.use(trim, { sty: STY.silAshlar }); hood(g, d.x, d.spring, d.w + 0.55, d.rise + 0.27, 0, { t: 0.3, d: 0.22, point: p, seg: 12 }); }
      if (d.steps != null) { // steps down to the pavement
        const n = Math.max(1, Math.round((d.sill - d.steps) / 0.17)); g.use(0x9d988d, { sty: STY.concrete }); for (let k = 0; k < n; k++) g.box(d.x - d.w / 2 - 0.4 - k * 0.04, -1.2, k * 0.3 - 0.05, d.x + d.w / 2 + 0.4 + k * 0.04, d.sill - k * (d.sill - d.steps) / n, (k + 1) * 0.3, 'bk');
      }
      if (this.near) { const F = this.face(u, v, side, this.F); F.use(trim, { sty: STY.silAshlar }); if (d.sill < 4) F.box(d.x - d.w / 2, d.spring - 0.12, -d.depth, d.x + d.w / 2, d.spring + 0.1, -d.depth + 0.16); else { F.box(d.x - 0.08, d.sill, -d.depth, d.x + 0.08, d.spring + d.rise * 0.9, -d.depth + 0.14); F.box(d.x - d.w / 2, d.spring - 0.08, -d.depth, d.x + d.w / 2, d.spring + 0.08, -d.depth + 0.14); hood(F, d.x, d.spring, d.w * 0.5, d.rise * 0.6, -d.depth + 0.02, { t: 0.12, d: 0.1, point: p, stops: [0, 0] }); } this.face(u, v, side); }
    }
    if (rose) this.rose(g, rose.x ?? 0, rose.y, rose.r, trim, rose.z ?? 0, { side, u, v });
    this.home(); if (cross) this.cross(u, ridge + 0.4, v, Math.min(2.4, w * 0.16), side);
  }
  // A rose window: a deep ring of stone, coloured wedges of glass, spokes and an inner ring.
  rose(g, x, y, r, trim, z, at) {
    const n = this.near ? 24 : 12, C = [0x2b3c6e, 0x6e2430, 0x2b3c6e, 0x8a6a2a, 0x24544a, 0x2b3c6e];
    g.use(trim, { sty: STY.silAshlar }); hoop(g, x, y, [[r + 0.5, z], [r + 0.38, z + 0.3], [r + 0.12, z + 0.3], [r + 0.02, z + 0.14], [r - 0.04, z + 0.06]], n);
    for (let i = 0; i < n; i++) { const a = i / n * PI * 2, b = (i + 1) / n * PI * 2; g.use(C[(i >> (this.near ? 1 : 0)) % 6], { sty: STY.glass, ex: 8 }); g.tri(x, y, z + 0.06, x + r * Math.cos(a), y + r * Math.sin(a), z + 0.06, x + r * Math.cos(b), y + r * Math.sin(b), z + 0.06); }
    g.use(trim, { sty: STY.silAshlar }); hoop(g, x, y, [[r * 0.34, z + 0.07], [r * 0.31, z + 0.18], [r * 0.24, z + 0.18], [r * 0.21, z + 0.07]], 12);
    const m = this.near ? 12 : 6; for (let k = 0; k < m; k++) { const a = k / m * PI * 2, c = Math.cos(a), s = Math.sin(a); g.beam(x + c * r * 0.3, y + s * r * 0.3, z + 0.12, x + c * r, y + s * r, z + 0.12, 0.12, 0.12, 0, 0, 1); }
    if (this.near) { const F = this.face(at.u, at.v, at.side, this.F); F.use(trim, { sty: STY.silAshlar }); for (let k = 0; k < m; k++) { const a = (k + 0.5) / m * PI * 2; hoop(F, x + r * 0.72 * Math.cos(a), y + r * 0.72 * Math.sin(a), [[r * 0.19, z + 0.07], [r * 0.16, z + 0.14], [r * 0.13, z + 0.07]], 8); } this.home(this.F); }
  }
  // Stepped buttresses along a wall that faces `side`, from (u0, v0) to (u1, v1).
  buttresses([u0, v0], [u1, v1], side, n, h, col, d = 0.8) {
    for (let i = 0; i < n; i++) { const t = n > 1 ? i / (n - 1) : 0.5, g = this.face(u0 + (u1 - u0) * t, v0 + (v1 - v0) * t, side); g.use(col, { sty: STY.silAshlar });
      g.box(-0.4, -1.2, -0.1, 0.4, h * 0.56, d, 'bk'); this.wedge(g, -0.4, 0.4, h * 0.56, h * 0.56 + 0.8, d, d * 0.55); g.box(-0.34, h * 0.56, -0.1, 0.34, h, d * 0.55, 'bk'); this.wedge(g, -0.34, 0.34, h, h + 0.9, d * 0.55, 0); }
    this.home();
  }
}
