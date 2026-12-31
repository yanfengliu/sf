import { Fine } from './fine.js';
import { Buf } from './mesh.js';
import { Shape } from './body.js';
import { LINED } from './model.js';
import { inner } from './inner.js';
import { palette, steeringWheel, dashboard, column, consoleBox, pedals } from './cockpit.js';
import { doors, frames, roof, floor, panes } from './trim.js';
import { frontSeat, rearBench } from './seats.js';
import { hardware, plain } from './belts.js';
import { ambient } from './ambient.js';
const LEAST = { least: 0.09 };
export function cabin(o, build, down) {
  const sh = o.shape ??= new Shape(o), K = inner(o, sh), C = palette(K.tone, K.trim), b = build(o, 0, { wheels: false, bare: true }), w = steeringWheel(C), f = new Fine(), L = new Buf(); L.add(b.lining); L.mirror(b.lining); f.take(L, m => m === LINED ? C.lining : C.trim);
  const T = {}, part = (n, make) => { const t = f.tris, q = performance.now(); make(); T[n] = [f.tris - t, Math.round(performance.now() - q)]; }; part('dash', () => dashboard(f, C, K)); part('column', () => column(f, C, K)); part('console', () => consoleBox(f, C, K)); part('pedals', () => pedals(f, C, K)); part('doors', () => doors(f, C, K)); part('frames', () => frames(f, C, K)); part('roof', () => roof(f, C, K)); part('floor', () => floor(f, C, K)); const G = new Buf(); G.add(b.glass); part('panes', () => panes(f, C, K, G, down)); let front = null, bench = null, belts = null; const own = new Fine(); /* the seat of whoever drives: it is pushed to where they need it (staged.js) */ part('seats', () => { for (const [s, g] of [[-1, own], [1, f]]) g.at([1, 0, 0, s * K.px, 0, 1, 0, 0, 0, 0, 1, 0], () => { front = frontSeat(g, C, K, s); }); }); T.seats[0] += own.tris; part('bench', () => { if (K.bench) bench = rearBench(f, C, K, ...K.bench); }); part('belts', () => { belts = hardware(f, C, K, { front, bench }); });
  let light = null, dim = null, far = null; part('light', () => { const q = (m, through) => ({ P: m.P, I: m.I.subarray(0, m.ni), through }), x = o.W / 2 + 0.02; far = ambient([-x, K.floor - 0.12, K.zs - 0.10, x, o.H + 0.02, K.bench ? K.bench[0] + 0.55 : K.seat[0] + 0.75], 0.05, [q(b.solid, 0), q(G, 0.86), { P: f.P, I: f.I.subarray(0, f.i) }, { P: own.P, I: own.I.subarray(0, own.i) }]); light = far.list(f, LEAST); f.bright(light); dim = own.bright(far.list(own, LEAST)); });
  // Belts: a mesh for the seat with somebody in it and one for the empty seat, and how light it is along the straps that worn.js lays.
  for (const [id, h] of Object.entries(belts)) { for (const k of ['worn', 'idle']) { T.belts[0] += h[k].tris / 2; h[k] = h[k].out(far.list(h[k], LEAST)); } const x = h.outer.p[0], G = h.ring.p, U = h.tongue.p, mid = [(x + U[0]) / 2, U[1] + (id.startsWith('back') ? 0.36 : 0.42), G[2] - 0.30], day = (p, n) => LEAST.least + (1 - LEAST.least) * far.at(...p, ...n), s = Math.SQRT1_2; h.light = [[day(G, [0, s, -s]), day([mid[0] + (x - mid[0]) * 0.4, mid[1] + 0.10, mid[2] + 0.12], [0, 1, 0]), day(mid, [0, s, -s]), day([(mid[0] + U[0]) / 2, (mid[1] + U[1]) / 2, mid[2]], [0, s, -s]), day(U, [0, s, -s])], [day(U, [0, s, -s]), day([mid[0], U[1] + 0.12, mid[2]], [0, 1, 0]), day(h.outer.p, [0, 1, 0])]]; }
  return { belts, strap: plain(C).out(), body: b.solid, glass: G, inside: f.out(light), seat: own.out(dim), wheel: w.out(), rim: { at: K.wheel, tilt: K.tilt }, lining: K.roof(-K.px, K.seat[0] - 0.02)[1] /* how high the roof is above whoever drives */, tris: { ...T, body: b.solid.tris, inside: f.tris + own.tris, wheel: w.tris } };
}
