// Roofs of famous places. Their walls come from the landmarks (../landmarks/), which have no record of a house; here each roof has one like it, in the metres of that model, and so it is covered and furnished by the same rules as any other.
// o, a: place and turn of the model; y: the ground there, all heights below count from it. back: how far inside the outline the free surface ends (0: the outline is the inner face of the wall). laid: what covers the slopes. over: how far these reach beyond the walls, for all edges or for one. blind: nothing is put on this roof.
import { LAID } from './slopes.js';

const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; // its edges in this order: low v, high u, high v, low u
const place = (id, { o, a, y, ring, e, us = [], vs = [], cell = [0], roof, ...more }) => ({ id, no: 0, st: 'A', o, a, y, ring, e, us, vs, cell, roof, g: ring.map(() => 0), h: Math.max(...roof.map(m => m.h ?? Math.min(...m.p.map(p => p[2])))), year: 1924, fl: 2, un: 0, use: 'RELIG', type: 54, area: 0, hero: 0, rd: 0, wall: null, style: 0, yard: 0, mood: 0, given: 1, ...more });
const top = roof => roof.map(m => ({ ...m }));

// Saints Peter and Paul on Washington Square: the flat roofs over the aisles behind their parapets, the long roof of the nave between them, and the low one over the sacristy in the north-west.
const PP = { o: [824.27, 8.105], a: 0.1668, y: 24 }, K = 3.1 / 6.5;
export const FAMOUS = [
  place('peter and paul, aisles', { ...PP, seed: 7431, ring: box(-16.19, -48.05, 16.19, -10.6), e: [{ k: 'o', r: 1.1, back: 0 }, { k: 'o', r: 1.1, back: 0 }, { k: 'f', r: 2.4, back: 0 }, { k: 'o', r: 1.1, back: 0 }], us: [-6.5, 6.5], vs: [-47.6], cell: [0, 0, 0, 0, 1, 0], roof: top([{ h: 21.3 }, { h: 25.4, well: 1 }]), rc: [128, 125, 118] }),
  place('peter and paul, nave', { ...PP, seed: 7432, ring: box(-6.5, -47.6, 6.5, -1.5), e: [{ k: 'o' }, { k: 'o' }, { k: 'f', over: 0 }, { k: 'o' }], roof: [{ p: [[K, 0, 28.5], [-K, 0, 28.5]] }], laid: LAID.SLATE, over: 0.45, wet: 1, slope: [96, 101, 106] }),
  place('peter and paul, sacristy', { ...PP, seed: 7433, ring: box(-25.24, -48.05, -16.41, -38.24), e: [{ k: 'o', r: 0.4, back: 0 }, { k: 'f', r: 2.4, back: 0 }, { k: 'o', r: 0.4, back: 0 }, { k: 'o', r: 0.4, back: 0 }], roof: [{ h: 16.6 }], rc: [112, 109, 104] }),
];
