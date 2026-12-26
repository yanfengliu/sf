import { boulder } from '../../src/world/assets/landmarks/rocks.js'; import { CLIFF, CORNER, CRAG, ISLAND, SEALS } from './cliff.plan.js';

// The broken faces of the sandstone at Point Lobos: large rocks sunk deep into the smooth ground of the survey, one into the other, so that only their broken faces show. Colours after six photographs (regions/lands-end/notes.md): ochre and tan above, dark where the spray reaches, pale with the droppings of birds on the island.
const TAN = [0x857151, 0x8c7857, 0x7f6c4e, 0x90805f, 0x837053], GREY = [0x746a58, 0x7c715d, 0x6c6251], BIRDS = [0x857c69, 0x958c78, 0x746a57], SEA = [0x5d523f, 0x685b46, 0x544a39, 0x4c4437], WET = [0x3a332a, 0x423a2f, 0x342e27];
const of = (L, r) => L[Math.floor(r * 0.999 * L.length)];
const rocks = (G, P, near, size, deep, colour) => P.forEach(([x, z, y, r], i) => { const q = (r * 7.31 + i * 0.618) % 1, k = near ? 1 : 1.12, b = size * (0.6 + 0.35 * q); boulder(G, x, y - b * deep, z, size * (0.85 + 0.45 * r) * k, b * k, size * (0.8 + 0.5 * q) * k, { rot: r * 3.1, seed: i * 5 + 2, level: near ? 2 : 0, cuts: 14, dent: 0.3, col: colour(y, q), lying: false }); });

export const cliff = (ctx, near) => { const G = ctx.geo(); rocks(G, CLIFF, near, 2.9, 0.66, (y, q) => (y < 4.6 ? of(WET, q) : of(TAN, q))); rocks(G, CRAG, near, 3.6, 0.7, (y, q) => of(q < 0.7 ? TAN : GREY, (q * 3.7) % 1)); rocks(G, CORNER, near, 3.4, 0.62, (y, q) => (y < 5.5 + 3 * q ? of(WET, q) : of(GREY, q))); ctx.put('cliff', G); };
export const island = (ctx, near) => { const G = ctx.geo(); rocks(G, ISLAND, near, 2.9, 0.6, (y, q) => (y < 2.8 + 1.8 * q ? of(WET, q) : y < 6.5 ? of(SEA, q) : of(q < 0.6 ? BIRDS : SEA, (q * 5.3) % 1))); ctx.put('island', G); };
export const seals = (ctx, near) => { const G = ctx.geo(); rocks(G, SEALS, near, 4.3, 0.55, (y, q) => (y < 4 + 3 * q ? of(WET, q) : y < 10 ? of(SEA, q) : of(BIRDS, q))); ctx.put('seals', G); };
