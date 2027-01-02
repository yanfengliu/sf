// Which covering a roof has, and the chance numbers that both of its versions draw from: the near one (skin.js, cover.js) and the one seen from far away (../../town/massing.js, above.js). So sheets, patches and pools stay where they are while one comes closer.
// Small and without three.js: the town asks here before the first picture, long before the plans of the roofs are loaded.
import { rng } from '../../buildings/geo.js';

export const COAT = { GRAVEL: 0, SHEET: 1, WHITE: 2, SILVER: 3, FOIL: 4, SMOOTH: 5 }; // gravel in tar; rolled sheets with a mineral face; white coating; aluminium paint; white foil with welded seams; smooth black sheets
export const SORT = { WOOD: 0, ROW: 1, FLATS: 2, CONDO: 3, SHOP: 4, OFFICE: 5, WORKS: 6, PUBLIC: 7 };
const OF = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 3, 1, 1, 1, 1, 2, 3, 0, 2, 2, 2, 2, 2, 2, 2, 3, 3, 3, 2, 2, 3, 4, 4, 4, 4, 5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 6, 4, 7, 7, 7, 7, 6];
export const sortOf = r => r.type !== undefined ? OF[r.type] ?? 1 : /^COM/.test(r.use ?? '') ? SORT.SHOP : (r.un ?? 1) > 8 ? SORT.FLATS : (r.year ?? 1920) > 1965 ? SORT.CONDO : (r.year ?? 1920) > 1924 && (r.un ?? 1) < 2 ? SORT.ROW : SORT.WOOD;
// Chinatown between Bush and Broadway, Powell and Kearny, whose roofs are lived on.
const within = (P, x, z) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) if ((P[i][1] > z) !== (P[j][1] > z) && x < (P[j][0] - P[i][0]) * (z - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0]) c = !c; return c; };
const CHINA = [[735, 505], [1180, 430], [1330, 1215], [925, 1290]]; export const chinatown = r => within(CHINA, r.o[0], r.o[1]);
// The sort of a house as its roof shows it: in Chinatown people live over the shops.
export const kindOf = r => { const k = sortOf(r); return (k === SORT.SHOP || k === SORT.OFFICE) && (r.year ?? 1915) < 1942 && Math.min(40, r.fl ?? 2) > 2 && chinatown(r) && rng(r.seed * 13 + 7)() < 0.62 ? SORT.FLATS : k; };
export const light = c => 0.2126 * (c[0] / 255) ** 2.2 + 0.7152 * (c[1] / 255) ** 2.2 + 0.0722 * (c[2] / 255) ** 2.2, chance = (s, k) => { const x = Math.sin(s * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x); };
// The tone of the main level with what the house lays there: 0 gravel, 1 sheets, 2 paint (the same rule as in ../../buildings/house.js). typed: has the house a type?
export const mainOf = (r, typed) => { const rc = r.rc ?? [150, 150, 150], l = light(rc); return [...rc.slice(0, 3), l > (typed ? 0.33 : 0.44) ? 2 : l < 0.085 || (r.seed * 0.618034) % 1 < (typed ? 0.62 : 0.42) ? 1 : 0]; };
// m: tone of a level and what the house lays there; k: number of the level.
export const coatOf = (r, m, k, home = kindOf(r) < 4) => {
  const c = m.slice(0, 3), l = light(c), x = chance(r.seed + k * 7, 5), grey = Math.max(...c) - Math.min(...c) < 22;
  if (m[3] === 2) return (r.year ?? 1920) > 1985 && x < 0.45 || x < 0.08 ? COAT.FOIL : grey && l < 0.62 && x < 0.42 ? COAT.SILVER : COAT.WHITE; if (m[3] === 1) return l < 0.07 && x < 0.5 ? COAT.SMOOTH : COAT.SHEET; return home && x < 0.62 ? COAT.SHEET : COAT.GRAVEL;
};
// Chance numbers of a house in few bits, as the far version can carry them: where the sheets begin (s; every further level moves it on by the golden section), a number of the house (h), its age (old), which hollows it has (waves).
export const traitsOf = r => ({ s: Math.round(chance(r.seed, 17) * 1023), h: Math.round(chance(r.seed, 23) * 255), old: Math.round(chance(r.seed, 3) * 15), waves: r.seed % 1021 });
export const startOf = (s, i) => (s / 1023 + i * 0.381966) % 1;
// Which way a roof falls: mostly away from the street. n: from the street front into the house. The first two chances of the row that plan.js draws for the drain.
export const fallOf = (r, n) => { const D = rng(r.seed * 37 + 5), fd = D(), fs = D() < 0.5 ? 1 : -1; return fd < 0.7 ? n : [n[1] * fs, -n[0] * fs]; };
