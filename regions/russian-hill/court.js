import { STY, shade } from '../../src/world/assets/landmarks/kit.js';
import { frame } from '../../src/world/assets/landmarks/parts.js';
import { layers, pieces } from '../golden-gate-park/garden.js';
import { COURT, courtBands } from './court.plan.js';
import { courtRails } from './court.edges.js';
import { beds } from './court.beds.js';

const P = frame(...COURT);
const brick = { sty: STY.brick, rough: 0.85 }, stone = { sty: STY.concrete, rough: 0.82 };
const iron = { sty: STY.metal, rough: 0.36 };
const BASE = 7.76, WALL = 0x935441, PAVE = 0xa55e46, NOSING = 0xc7a183;
const BLACK = 0x25282a;

function landing(G, band, i) {
  const [a, b, c, d, y] = band;
  // The projection on the right meets the western face of the octagon.
  const end = i === 1 ? 60.73 - 4.57 * Math.cos(Math.PI / 8) : b;
  G.use(WALL, brick);
  G.box(a, BASE, c, end, y - 0.095, d, 'bt');
  G.use(0x834c39, brick);
  G.box(a, y - 0.095, c, end, y, d, 'bt');
  G.use(PAVE, brick);
  G.quad(a, y, d, end, y, d, end, y, c, a, y, c, a, -d * 0.74, end, -c * 0.74);
}

// Turn the writer into each flight. +x points downhill, +z to the right.
// The stone carries down into a solid brick podium. Half treads at the ends
// keep the walk within half a riser of the smooth line through the nosings.
function flight(G, F, band) {
  const [a, b, c, d, top, bottom, n, dir] = band;
  const north = dir === 'north', run = north ? d - c : b - a, width = north ? b - a : d - c;
  const step = run / n, rise = (top - bottom) / n;
  const orient = g => north ? P(g, a, d, Math.PI / 2) : P(g, a, c);
  orient(G);
  if (F) orient(F);
  for (let j = 0; j <= n; j++) {
    const u = Math.max(0, (j - 0.5) * step), v = Math.min(run, (j + 0.5) * step);
    const y = top - j * rise;
    G.use(WALL, brick);
    G.wall(u, width, v, width, BASE, y, u, BASE, v, y);
    G.wall(v, 0, u, 0, BASE, y, -v, BASE, -u, y);
    G.use(shade(PAVE, [1, 1.05, 0.93, 1.01, 0.985][j % 5]), brick);
    G.quad(u, y, width, v, y, width, v, y, 0, u, y, 0, u, 0, v, width * 0.71);
    if (j === n) continue;
    G.use(0x894a35, brick);
    G.wall(v, width, v, 0, y - rise, y);
    if (!F) continue;
    F.use(NOSING, stone);
    F.box(v - 0.049, y - 0.026, 0.011, v + 0.004, y + 0.003, width - 0.011, 'lb');
    F.use(0x653b2e, brick);
    F.wall(v + 0.002, width, v + 0.002, 0, y - 0.047, y - 0.026);
  }
  P(G);
  if (F) P(F);
}

function rail(G, F, line) {
  const hand = (p, h) => [p[0], p[2] + h, p[1]];
  const post = ([x, z, y]) => {
    G.use(BLACK, iron);
    G.cyl(x, z, 0.031, y - 0.125, y + 0.972, F ? 10 : 6, false);
    if (!F) return;
    F.use(0x353638, iron);
    F.cyl(x, z, 0.075, y - 0.075, y + 0.034, 10);
    F.cyl(x, z, 0.045, y + 0.034, y + 0.092, 10);
  };
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], len = Math.hypot(a[0] - b[0], a[1] - b[1]);
    const spans = Math.ceil(len / 1.33);
    const at = t => a.map((p, k) => p + (b[k] - p) * t);
    G.use(0x333636, iron);
    G.tube(...hand(a, 0.97), ...hand(b, 0.97), 0.036, 0.036, F ? 10 : 6, true);
    G.use(BLACK, iron);
    G.beam(...hand(a, 0.132), ...hand(b, 0.132), 0.027, 0.031);
    for (let j = 0; j < spans; j++) {
      post(at(j / spans));
      if (!F) continue;
      F.use(BLACK, iron);
      const bars = Math.ceil(len / spans / 0.13);
      for (let k = 1; k < bars; k++) {
        const [x, z, y] = at((j + k / bars) / spans);
        F.box(x - 0.008, y + 0.141, z - 0.008, x + 0.008, y + 0.958, z + 0.008, 'bt');
      }
    }
  }
  post(line.at(-1));
}

export default function court(ctx, near) {
  const G = ctx.geo(), F = near ? ctx.geo() : null;
  P(G);
  if (F) P(F);
  courtBands.forEach((band, i) => {
    if (band[6]) flight(G, F, band);
    else landing(G, band, i);
  });
  for (const line of courtRails) rail(G, F, line);
  const T = layers(ctx, near);
  for (const g of [T.mean, T.dark, T.leaf]) if (g) P(g);
  beds(G, T);
  ctx.put('Flights, brickwork and original planter', G);
  if (F) ctx.put('Edgings and balusters', F);
  for (const [name, g, opts] of pieces(T, 0.108, 'Entrance plantings')) ctx.put(name, g, opts);
}
