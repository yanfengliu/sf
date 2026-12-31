// Roofs of famous places. Their walls come from the landmarks (../landmarks/), which have no record of a house; here each roof has one like it, in the metres of that model, and so it is covered and furnished by the same rules as any other.
// o, a: place and turn of the model; y: the ground there, all heights below count from it. back: how far inside the outline the free surface ends (0: the outline is the inner face of the wall). laid: what covers the slopes. over: how far these reach beyond the walls, for all edges or for one. blind: nothing is put on this roof.
const box = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; // its edges in this order: low v, high u, high v, low u
const place = (id, { o, a, y, ring, e, us = [], vs = [], cell = [0], roof, ...more }) => ({ id, no: 0, st: 'A', o, a, y, ring, e, us, vs, cell, roof, g: ring.map(() => 0), h: Math.max(...roof.map(m => m.h ?? Math.min(...m.p.map(p => p[2])))), year: 1924, fl: 2, un: 0, use: 'RELIG', type: 54, area: 0, hero: 0, rd: 0, wall: null, style: 0, yard: 0, mood: 0, given: 1, ...more });
const top = roof => roof.map(m => ({ ...m }));

// Saints Peter and Paul on Washington Square, from the laser scan of 2023: the flat roof over the aisles behind its parapet, wider behind the bend of the walls, with the low nave and the room for the machines standing on it (wells: nothing is put there); the flat roof of that nave; the low one over the sacristy in the north-west, beside its taller part.
const PP = { o: [826.006, 7.813], a: 0.1668, y: 24 }, around = r => ({ k: 'o', r, back: 0 });
export const FAMOUS = [
  place('peter and paul, aisles', { ...PP, seed: 7431, ring: [[-15.34, -47.48], [15.34, -47.48], [15.34, -24.96], [14.19, -24.96], [14.19, -9.1], [-14.19, -9.1], [-14.19, -24.96], [-15.34, -24.96]], e: [around(1), around(1), around(1), around(1), { k: 'f', r: 2.4, back: 0 }, around(1), around(1), around(1)],
    us: [-9.36, -6.74, -3.44, 6.74], vs: [-42.04, -38.34], cell: [0, 2, 2, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0], roof: top([{ h: 21.25 }, { h: 23.36, well: 1 }, { h: 26.27, well: 1 }]), rc: [128, 125, 118] }),
  place('peter and paul, nave', { ...PP, seed: 7432, ring: [[-6.34, -37.94], [6.34, -37.94], [6.34, -8.9], [5.95, -8.9], [5.95, -0.95], [-5.95, -0.95], [-5.95, -8.9], [-6.34, -8.9]], e: [around(0.24), around(0.24), { k: 'f', r: 2.4, back: 0 }, { k: 'f', r: 2.4, back: 0 }, { k: 'f', r: 2.4, back: 0 }, { k: 'f', r: 2.4, back: 0 }, { k: 'f', r: 2.4, back: 0 }, around(0.24)],
    us: [-0.5, 0.5], vs: [-8.9], cell: [0, 0, 0, 0, 1, 0], roof: top([{ h: 23.36 }, { h: 26, well: 1 }]), rc: [131, 128, 121] }),
  place('peter and paul, sacristy', { ...PP, seed: 7433, ring: box(-25.84, -47.48, -15.74, -37.91), e: [around(0.8), { k: 'f', r: 2.4, back: 0 }, around(0.8), around(0.8)], us: [-19.12], vs: [-42.18], cell: [0, 1, 0, 0], roof: top([{ h: 12.47 }, { h: 16.53, well: 1 }]), rc: [112, 109, 104] }),
];
