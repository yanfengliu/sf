// Plan of the detailed area: which surface covers each spot, and the outlines everything else is built from.
import fs from 'node:fs';
import path from 'node:path';
import { RAW, WORK, toLocal } from '../data/lib.mjs';
import { EXT, HERO, ClassGrid, Segments, area2, bbox, dist, inBox, inPoly, resample, round } from './lib.mjs';
import * as T from './crooked-trace.mjs';
import { amendBlocks, amendGround } from './home-streets.mjs';

export const CLS = { ROAD: 0, WALK: 1, LOT: 2, BRICK: 3, BED: 4, DRIVE: 5, STAIR: 6, CAP: 7 /* flat top of a wall, streets.mjs only */ };

// The part of an edge between two x positions, with new points exactly there, so neighbours share their corner.
const cutEdge = (edge, from, to) => { const o = [], on = (a, b, x) => { const t = (x - a[0]) / (b[0] - a[0]); return [x, a[1] + (b[1] - a[1]) * t]; }; edge.forEach((p, i) => { const a = edge[i - 1]; if (a) for (const x of a[0] < p[0] ? [from, to] : [to, from]) if ((a[0] - x) * (p[0] - x) < -1e-9) o.push(on(a, p, x)); if (p[0] >= from - 1e-6 && p[0] <= to + 1e-6) o.push(p); }); return o.filter((p, i) => !i || dist(p, o[i - 1]) > 0.04 || p[0] === from || p[0] === to); };
const nearest = (p, q) => { let b = 0; for (let i = 1; i < p.length; i++) if (dist(p[i], q) < dist(p[b], q)) b = i; return b; };
const xz = p => p.map(q => [q[0], q[1]]);

// Replace the part of a line that runs from near A to near B with a better trace.
function splice(line, A, B, trace) {
  const i = nearest(line, A), k = nearest(line, B);
  return i < k ? [...line.slice(0, i), ...trace, ...line.slice(k + 1)] : [...line.slice(0, k), ...trace.slice().reverse(), ...line.slice(i + 1)];
}
const find = (curbs, a, b) => {
  const l = curbs.find(c => !c.closed && dist(c.p[0], a) < 2 && dist(c.p.at(-1), b) < 2);
  if (!l) throw new Error('curb line not found near ' + a);
  l.used = true; return xz(l.p);
};

export function crooked() {
  const north = round(T.north, 1), south = round(T.south, 1), ring = [...north, ...cutEdge(south, T.southFrom, 127.3).reverse()];
  const edgeOf = b => b.side ? cutEdge(b.side === 'north' ? north : south, b.from, b.to) : [];
  const shape = b => {
    const edge = edgeOf(b), own = edge.length ? [edge.at(-1), ...b.ring, edge[0]] : b.ring;
    const soft = edge.length ? round(own, 1).slice(1, -1) : round(own, 1, true);
    return { ...b, edge, back: soft, ring: [...edge, ...soft] };
  };
  return { north, south, ring, paved: T.paved, beds: T.beds.map(shape), drives: T.drives.map(shape), walks: T.walks.map(w => ({ ...w, p: round(w.p, 2) })), posts: T.posts };
}

export function layout({ log = console.log, setbacks = true } = {}) {
  const curbs = JSON.parse(fs.readFileSync(path.join(WORK, 'curbs.json'))), X = crooked();
  // Montclair Terrace cuts into the north block; the crooked block itself separates north from south.
  const mW = round(T.montclairWest, 2), mE = round(T.montclairEast, 2), nW = round(T.cornerNW, 2), nE = round(T.cornerNE, 2), sW = round(T.cornerSW, 2), sE = round(T.cornerSE, 2);
  const westBlock = splice(find(curbs, [41.2, -159.3], [42.4, -146.2]), nW[0], mW.at(-1), [...nW, ...cutEdge(X.north, 2.36, mW[0][0]), ...mW]);
  const eastBlock = splice(find(curbs, [47.4, -147.1], [44.4, -159.9]), mE.at(-1), nE.at(-1), [...mE.slice().reverse(), ...cutEdge(X.north, mE[0][0], 125.9), ...nE]);
  const southA = find(curbs, [128.6, -67.4], [134.9, -25.6]), southB = find(curbs, [135.6, -20.4], [4.3, -46.4]);
  const iE = nearest(southA, sE.at(-1)), iW = nearest(southB, sW.at(-1));
  const southBlock = [...sE, ...southA.slice(iE + 1), ...southB.slice(0, iW), ...sW.slice().reverse(), ...cutEdge(X.south, 1.8, 126.8)];

  let blocks = [];
  const add = (p, tag = {}) => { if (p.length < 4) return; if (area2(p) < 0) p = p.slice().reverse(); blocks.push({ p, box: bbox(p), ...tag }); };
  add([...westBlock, ...eastBlock], { crooked: true, name: 'north' });
  add(southBlock, { crooked: true, name: 'south' });
  // Everything else is one curb line per block. Pairs of open lines are the two sides of a block cut by an alley.
  for (const l of curbs) if (!l.used) add(xz(l.p), { island: l.island, open: !l.closed, snapped: l.snapped });
  blocks = amendBlocks(blocks, { log }); // streets on two levels, never built, or drawn beside their place
  log('blocks', blocks.length, 'open', blocks.filter(b => b.open).length);

  const parcels = [];
  for (const f of fs.readdirSync(path.join(RAW, 'datasf/parcels'))) for (const r of JSON.parse(fs.readFileSync(path.join(RAW, 'datasf/parcels', f)))) {
    if (!r.shape) continue;
    const polys = r.shape.type === 'MultiPolygon' ? r.shape.coordinates : [r.shape.coordinates];
    for (const pg of polys) {
      const rings = pg.map(g => g.slice(0, -1).map(c => { const q = toLocal(c[0], c[1]); return [q[0] - 0.85, q[1] - 0.8]; }));
      if (rings[0].some(q => inBox(EXT, q[0], q[1]))) parcels.push({ blklot: r.blklot, map: r.mapblklot, no: +r.from_address_num || null, street: r.street_name, zoning: r.zoning_code, rings });
    }
  }
  const uniq = new Map(); for (const p of parcels) { const k = p.map + p.rings[0][0].map(v => v.toFixed(1)); if (!uniq.has(k)) uniq.set(k, p); }
  log('parcels', parcels.length, 'distinct shapes', uniq.size);

  const cls = new ClassGrid(EXT, 0.25);
  for (const b of blocks) cls.fill([b.p], CLS.WALK);
  for (const p of uniq.values()) cls.fill(p.rings, CLS.LOT, v => v === CLS.WALK);
  // Open ground with no curb around it (piers, beach, parking lots by the water) is not street. Only keep road near a mapped centreline and sidewalk near a curb.
  const near = new Segments(8), S = streetLines(); for (const r of S.roads) near.line(r.p, false, r.kind === 'service' ? 5 : 13);
  const curbNear = new Segments(8); for (const b of blocks) curbNear.line(b.p, !b.open);
  for (let k = 0; k < cls.H; k += 4) for (let i = 0; i < cls.W; i += 4) {
    const x = EXT[0] + (i + 2) * 0.25, z = EXT[1] + (k + 2) * 0.25; let to = -1;
    const c = cls.at(x, z); if (c === CLS.ROAD) { const n = near.near(x, z, 26); if (n.d > (n.tag ?? 0) + 8) to = CLS.LOT; } else if (c === CLS.WALK && curbNear.near(x, z, 9).d > 7.5) to = CLS.LOT;
    if (to >= 0) for (let b = 0; b < 4; b++) for (let a = 0; a < 4; a++) { const o = (k + b) * cls.W + i + a; if (cls.v[o] === c) cls.v[o] = to; }
  }
  amendGround(cls, CLS, (x, z, max) => curbNear.near(x, z, max).d); specks(cls, 40);
  // Paving stops at the walls, hedges and banks the scan shows, not at the lot line behind them (setback.mjs).
  const back = path.join(WORK, 'setbacks.json'), edges = setbacks && fs.existsSync(back) ? JSON.parse(fs.readFileSync(back)) : []; for (const e of edges) cls.fill([e.ring], CLS.LOT, v => v === CLS.WALK);
  // Inside the crooked block's right of way nothing is a plain sidewalk.
  cls.fill([X.ring], CLS.BRICK);
  for (const d of X.drives) cls.fill([d.ring], CLS.DRIVE, v => v !== CLS.BRICK);
  for (const b of X.beds) cls.fill([b.ring], CLS.BED, v => v !== CLS.BRICK);
  return { curbs, blocks, parcels: [...uniq.values()], cls, X, S, setbacks: edges, lines: { mW, mE, nW, nE, sW, sE } };
}

// Scraps of roadway that no car could reach belong to the lots.
function specks(cls, least) {
  const { W, H, v, res } = cls, seen = new Uint8Array(W * H); for (let o = 0; o < v.length; o++) { if (v[o] !== CLS.ROAD || seen[o]) continue; const part = [o]; seen[o] = 1; for (let q = 0; q < part.length; q++) { const c = part[q], i = c % W; for (const n of [i ? c - 1 : -1, i < W - 1 ? c + 1 : -1, c - W, c + W]) if (n >= 0 && n < v.length && v[n] === CLS.ROAD && !seen[n]) { seen[n] = 1; part.push(n); } } if (part.length * res * res < least) for (const c of part) v[c] = CLS.LOT; }
}

export function streetLines() {
  const o = JSON.parse(fs.readFileSync(path.join(WORK, 'osm/hero.json')));
  const keep = /^(residential|tertiary|secondary|primary|trunk|unclassified|service)$/;
  const roads = o.ways.filter(w => keep.test(w.t.highway || '') && w.p.some(p => inBox(EXT, p[0], p[1]))).map(w => ({ id: w.id, name: w.t.name || '', kind: w.t.highway, oneway: w.t.oneway === 'yes', lanes: +w.t.lanes || 0, p: w.p, t: w.t }));
  const steps = o.ways.filter(w => w.t.highway === 'steps' && w.p.some(p => inBox(EXT, p[0], p[1]))).map(w => ({ id: w.id, p: w.p, t: w.t }));
  const crossings = o.ways.filter(w => w.t.footway === 'crossing' && w.p.some(p => inBox(EXT, p[0], p[1]))).map(w => ({ id: w.id, p: w.p, mark: w.t['crossing:markings'] || w.t.crossing || '', t: w.t }));
  const nodes = o.nodes.filter(n => inBox(EXT, n.p[0], n.p[1]));
  const tracks = o.ways.filter(w => /tram|light_rail|cable/.test((w.t.railway || '') + (w.t['railway:traffic_mode'] || '')) && w.p.some(p => inBox(EXT, p[0], p[1]))).map(w => ({ id: w.id, p: w.p, t: w.t }));
  return { osm: o, roads, steps, crossings, nodes, tracks };
}
export { EXT, HERO, inPoly, resample };
