// Which kind of house stands where: facts about one building -> a number of src/world/buildings/types.js. Used by types.mjs.
// What decides, in this order: a tall building's own record, public use, trade, then for homes the year, the quarter, how many live there and the roof the laser scan shows over the street.
// Shares within a quarter are estimates from free photographs; the roll says nothing about style. A chance number that depends only on the place picks among them, so a new bake gives the same house again.
import { T } from '../../../src/world/buildings/types.js';

const set = t => new Set(t.split('|')), has = (s, f) => s.has(f.q);
// Quarters as the roll names them.
const NOE = 'Noe Valley|Eureka Valley/Dolores Heights|Duboce Triangle|Glen Park|Corona Heights', MISSION = 'Inner Mission|Mission Dolores|Bernal Heights|Potrero Hill|Central Waterfront/Dogpatch', WEST = 'Alamo Square|Hayes Valley|Western Addition|North Panhandle|Lower Pacific Heights|Pacific Heights|Haight Ashbury|Cow Hollow';
const OLD = set([NOE, MISSION, WEST].join('|')), NORTH = set('North Beach|Telegraph Hill|Russian Hill|Nob Hill|North Waterfront'), CORE = set('Downtown|Union Square|Financial District North|Financial District South|Tenderloin|Yerba Buena|Van Ness/ Civic Center|South Beach'), SOMA = set('South of Market|South Beach|Yerba Buena|Mission Bay|Central Waterfront/Dogpatch|Financial District South');
const PARKS = set('St. Francis Wood|Forest Hill|Forest Hill Extension|Sea Cliff|Balboa Terrace|Ingleside Terrace|Westwood Park|Westwood Highlands|Monterey Heights|Sherwood Forest|Mount Davidson Manor|Presidio Heights|Lakeside|West Portal|Clarendon Heights|Jordan Park/Laurel Heights|Lake Street|Golden Gate Heights|Buena Vista Park/Ashbury Heights'), BUNGALOWS = set('Westwood Park|Ingleside Terrace|Mount Davidson Manor|Sunnyside|Ingleside');
const RICH = set('Pacific Heights|Presidio Heights|Sea Cliff|St. Francis Wood|Cow Hollow|Russian Hill|Buena Vista Park/Ashbury Heights|Lake Street'), REFINED = set('Pacific Heights|Noe Valley|Cow Hollow|Russian Hill|Presidio Heights|Alamo Square|Cole Valley/Parnassus Heights|Eureka Valley/Dolores Heights|Lower Pacific Heights|Lake Street|Glen Park'), BOLD = set('Inner Mission|Haight Ashbury|Bernal Heights|Potrero Hill|Duboce Triangle|Hayes Valley|Mission Dolores|North Panhandle|Corona Heights|Western Addition');
// How many old wooden fronts have been stuccoed over since.
const WORN = { 'Inner Mission': 0.16, 'Bernal Heights': 0.26, Excelsior: 0.4, Bayview: 0.42, Portola: 0.36, 'Visitacion Valley': 0.4, 'Potrero Hill': 0.2, 'Noe Valley': 0.12, 'South of Market': 0.3, 'Outer Mission': 0.4, 'Croker Amazon': 0.4, Oceanview: 0.45, Ingleside: 0.4, 'Ingleside Heights': 0.45, 'Merced Heights': 0.4, 'Silver Terrace': 0.35, Sunnyside: 0.3, 'Mission Terrace': 0.3, 'Hunters Point': 0.4, 'Glen Park': 0.18, 'Central Richmond': 0.2, 'Outer Richmond': 0.25, 'Inner Richmond': 0.14, 'Inner Sunset': 0.14, 'Outer Sunset': 0.3, Parkside: 0.3, 'Outer Parkside': 0.3 };
const BRICKS = { Tenderloin: 0.45, 'Nob Hill': 0.35, 'Financial District North': 0.55, 'Union Square': 0.45, Downtown: 0.4, 'Pacific Heights': 0.25, 'Van Ness/ Civic Center': 0.35, 'South of Market': 0.35, 'Lower Pacific Heights': 0.2, 'Russian Hill': 0.18 };

// [kind, weight, kind, weight, …] -> one of them
const pick = (u, l) => { let s = 0; for (let i = 1; i < l.length; i += 2) s += Math.max(0, l[i]); let v = u * s; for (let i = 0; i < l.length; i += 2) if ((v -= Math.max(0, l[i + 1])) < 0) return l[i]; return l[0]; };
export const moodOf = f => has(REFINED, f) ? 1 : has(BOLD, f) ? 2 : 0;
// Did the fire of 1906 go over this place? East of Van Ness Avenue down to Townsend Street, and the Mission as far as 20th Street. The tops of Telegraph and Russian Hill were spared.
export const burnt = (x, z) => x * 0.986564 + z * 0.163374 > -441 && z < 4780 && !(z > 3650 && x > 1500) && !(z > 3500 && x < -620) && Math.hypot(x - 1150, z + 60) > 130 && Math.hypot(x - 420, z - 400) > 110;

// f: { x, z, A area, w main front, W, D size, h height, fl storeys, n homes, y year (0 unknown), c class, u use, q quarter, rf roof over the street (f flat, g gable, s slope to the street, k other), sd share of walls against neighbours, sh shops, ar floor areas { culture, medical, office, shops, industry, hotel, lodging }, bb build, ok and on kind and name on the open map, pn public building, no: no street front, tall: { name, year, front, use } }
// u(k): chance number k of this place. row: like it, but spread evenly over the houses of a street, so that neighbours differ.
export function kindOf(f, u, row) {
  const { h, fl, A, w, c, y, n } = f, name = `${f.on ?? ''} ${f.pn ?? ''}`, k = f.ok ?? '', use = f.u ?? '', homes = /RES/.test(use) || /^(D|Z|F|TIC|DA|DD|TH|PD|CO|LZ|TIA|DF|FA|DBM|ZBM|RH)$/.test(c ?? '') || !use && (!c || /^(A|A5|A15|AC|CO|OA|OA5|OA15|A5G|AG)$/.test(c));
  if (f.no && h < 4.4 && A < 70) return T.SHED; // garages and sheds in the yards
  if (f.tall || h > 34 || fl > 10) return high(f, u);
  // ---- Public buildings
  if (/church|cathedral|chapel|synagogue|temple|mosque|religious/.test(k) || /\b(Church|Cathedral|Chapel|Temple|Synagogue|Iglesia)\b/.test(name)) return A > 110 ? T.CHURCH : homes ? old(f, u, row) : T.CHURCH;
  if (/^(school|college|university|kindergarten)$/.test(k) || /^(E|EG|ECG|EC)$/.test(c ?? '') || /School|Academy|Elementary/.test(name) && !homes) return y > 1985 && A > 600 ? pick(u(1), [T.CLINIC, 0.5, T.CONDO_NEW, 0.5]) : A > 260 ? (y > 1956 ? pick(u(1), [T.CLINIC, 0.65, T.SCHOOL, 0.35]) : T.SCHOOL) : y > 1945 ? T.SHED : T.STUCCO_SHOPS;
  if (/hospital|clinic/.test(k) || /^(N1|N2|N1G|N2G|OMD)$/.test(c ?? '') && A > 300) return y && y < 1940 ? T.CIVIC : T.CLINIC;
  if (/museum|library|civic|government|public|courthouse|townhall|fire_station|theatre/.test(k) || /^(LIBG|OG|POLG|FIRG|CONG|GG|UG|PI)$/.test(c ?? '') || f.pn && !homes) { if (/FIRG/.test(c ?? '') || /fire_station/.test(k) || /Fire|Engine/.test(name)) return y > 1955 ? T.CLINIC : T.STUCCO_SHOPS; if (/Transportation|Port|Works|Utilities/.test(f.pa ?? '')) return trade(f, u); return A > 240 ? (y && y > 1950 ? T.CLINIC : T.CIVIC) : T.STUCCO_SHOPS; }
  if (/^Pier\b/.test(f.on ?? '') || f.pier) return T.PIER;
  if (!homes || f.trade) return trade(f, u, row);
  if (/^(A|A5|A15|AC|CO|TIA|OA|OA5|OA15|A5G|AG)$/.test(c ?? '') || n > 4 || fl > 4 && A > 250 || A * fl > 1100) return flatsOf(f, u, row);
  return y && y < 1916 ? old(f, u, row) : y < 1946 ? between(f, u, row) : after(f, u, row);
}

// Offices and laboratories since the nineties that are no towers: plates of concrete, brick-coloured or metal panels with strips and single windows more often than glass alone (seen from Potrero Hill).
const today = x => pick(x, [T.OFFICE_GLASS, 0.28, T.OFFICE_PRECAST, 0.32, T.OFFICE_GRANITE, 0.25, T.OFFICE_MID, 0.15]);
// ---- Towers
function high(f, u) {
  const t = f.tall, y = t?.year || f.y || 1970, front = (t?.front ?? '').toLowerCase(), home = t ? /(?<!without )resid|hotel/i.test(t.use ?? '') : /RES|COMH/.test(f.u ?? '') || f.n > 8, dark = /555 California|Maritime|Alcoa|Crown Zellerbach/.test(t?.name ?? ''); if (dark) return T.OFFICE_DARK;
  if (home) return y < 1948 ? (/COMH/.test(f.u ?? '') && f.h < 40 ? T.HOTEL : T.TOWER_OLD) : y < 1992 ? T.TOWER_60S : /glass/.test(front) || !t && u(2) < 0.65 ? T.TOWER_NEW : pick(u(2), [T.TOWER_NEW, 0.5, T.CONDO_NEW, f.h < 50 ? 0.5 : 0]);
  if (y < 1926) return T.OFFICE_EARLY; if (y < 1948) return T.OFFICE_DECO; if (/glass/.test(front) && !/stone|granit|precast|panel/.test(front)) return y < 1978 ? pick(u(2), [T.OFFICE_MID, 0.6, T.OFFICE_DARK, 0.4]) : T.OFFICE_GLASS;
  if (/granit|garnit|stone|marble|ceramic/.test(front)) return y > 1976 ? T.OFFICE_GRANITE : T.OFFICE_PRECAST; if (/alumin/.test(front)) return T.OFFICE_MID; if (/concrete|gfrc/.test(front)) return y < 1978 ? pick(u(2), [T.OFFICE_PRECAST, 0.7, T.OFFICE_DARK, 0.15, T.OFFICE_MID, 0.15]) : y < 1998 ? pick(u(2), [T.OFFICE_GRANITE, 0.55, T.OFFICE_PRECAST, 0.45]) : T.OFFICE_GLASS;
  return y < 1968 ? T.OFFICE_MID : y < 1980 ? pick(u(2), [T.OFFICE_PRECAST, 0.6, T.OFFICE_DARK, 0.4]) : y < 1996 ? T.OFFICE_GRANITE : T.OFFICE_GLASS;
}

// ---- Shops, offices, hotels, industry
function trade(f, u, row = u) {
  const { h, fl, A } = f, c = f.c ?? '', y = f.y || 1925, use = f.u ?? '', core = has(CORE, f), ar = f.ar ?? {}, over = f.n > 0 || ar.homes > 0;
  if (/^(H|H1|H2|HC|HG|M|MG|RH|RH1|RHG)$/.test(c) || use === 'COMH') return /^M/.test(c) || y > 1946 && fl < 5 ? T.DINGBAT : y > 1946 ? T.APT_SLAB : fl < 3 ? T.STUCCO_SHOPS : T.HOTEL;
  if (/^(G|GC|GZ|PL|PLG|PZ)$/.test(c)) return y < 1950 ? (A > 260 && fl > 1 ? T.LOFT : T.SHOP_ROW) : A > 500 && fl > 2 ? T.PARKING : T.SHED;
  if (/^(I|IW|IX|IXG|IG|IZ|IDC|W)$/.test(c) || use === 'IND' || ar.industry > 0.6 * A * Math.max(1, fl)) { if (f.bb === 'masonry' && y < 1945 || y < 1916 && has(SOMA, f) && u(3) < 0.75) return T.WAREHOUSE; if (y < 1948 && fl > 2 && A > 260) return u(3) < 0.75 ? T.LOFT : T.WAREHOUSE; if (y < 1936 && has(SOMA, f) && u(3) < 0.4) return T.WAREHOUSE; return y > 1990 && fl > 2 ? today(u(4)) : T.SHED; }
  if (/^(O|OZ|OCH|OCL|OCM|OAL|OAH|OBM|OBH|O35|OMD|B|BZ|OC)$/.test(c) || use === 'COMO') { if (fl < 3 && A < 700) return y < 1945 ? (c[0] === 'B' ? T.CIVIC : y < 1918 && over ? T.FLATS_SHOPS : T.STUCCO_SHOPS) : T.SHOPS_MODERN; return y < 1926 ? (f.bb === 'masonry' && !core && u(4) < 0.6 ? T.WAREHOUSE : T.OFFICE_EARLY) : y < 1947 ? T.OFFICE_DECO : y < 1968 ? T.OFFICE_MID : y < 1980 ? T.OFFICE_PRECAST : y < 1997 ? pick(u(4), [T.OFFICE_GRANITE, 0.5, T.OFFICE_PRECAST, 0.3, T.OFFICE_MID, 0.2]) : today(u(4)); }
  if (/^(U|T|TS)$/.test(c)) return y < 1945 && A > 240 ? (u(4) < 0.4 ? T.CIVIC : T.STUCCO_SHOPS) : y < 1945 ? T.STUCCO_SHOPS : T.SHOPS_MODERN;
  if (/^S$/.test(c)) return T.SHED;
  // shops, with or without flats above them
  if (fl > 3 && core || fl > 4) return y < 1926 ? T.OFFICE_EARLY : y < 1947 ? T.OFFICE_DECO : y < 1968 ? T.OFFICE_MID : y < 1997 ? T.OFFICE_PRECAST : over ? T.CONDO_NEW : today(u(4));
  if (h < 6.6 || fl < 2) return A > 1500 && y > 1955 ? T.BIG_STORE : y < 1950 ? T.SHOP_ROW : T.SHOPS_MODERN; if (A > 1800 && y > 1960) return T.BIG_STORE;
  if (y < 1919) return core && fl > 2 && f.bb === 'masonry' ? T.OFFICE_EARLY : T.FLATS_SHOPS; if (y < 1948) return T.STUCCO_SHOPS; if (y > 1988 && over && fl > 2) return y > 2004 ? T.CONDO_NEW : T.CONDO_90S; return T.SHOPS_MODERN;
}

// ---- Apartment houses
function flatsOf(f, u, row) {
  const { fl, A, w, q, n, h } = f, y = f.y || 1922, brick = f.bb === 'masonry' ? 0.8 : f.bb === 'concrete' || f.bb === 'steel' ? 0.4 : (BRICKS[q] ?? 0.05) * (fl > 3 ? 1 : 0.4);
  if (q === 'Stonestown' || q === 'Lakeside') return y < 1960 && fl < 5 ? T.GARDEN : fl > 6 ? T.TOWER_60S : T.APT_SLAB;
  if (y < 1916) return w < 10.4 && fl < 5 && n < 9 ? old(f, u, row) : u(5) < brick ? T.APT_BRICK : T.APT_STUCCO;
  if (y < 1930) return w < 10.4 && fl < 4 && n < 8 ? T.MARINA_FLATS : u(5) < brick ? T.APT_BRICK : T.APT_STUCCO;
  if (y < 1947) return w < 10.4 && fl < 4 ? T.MARINA_FLATS : pick(u(5), [T.APT_DECO, 0.62, T.APT_STUCCO, 0.38 - brick * 0.3, T.APT_BRICK, brick * 0.3]);
  if (y < 1980) return f.sd < 0.05 && fl < 4 && A > 300 ? T.GARDEN : fl > 4 || A > 1200 ? T.APT_SLAB : T.DINGBAT;
  if (f.c === 'LZ' || has(SOMA, f) && y > 1987 && y < 2004 && fl < 6 && u(5) < 0.6) return T.LIVEWORK; return y < 2003 ? T.CONDO_90S : T.CONDO_NEW;
}

// ---- Homes before 1916. "1900" in the roll stands for "old, year unknown".
function old(f, u, row) {
  const { q, y, w, h, fl, A, n, rf, sd } = f, fire = burnt(f.x, f.z), gable = rf === 'g', low = h < 6.9 || fl < 3 && w < 8, flats = n > 1, chance = u(6);
  if (chance < (WORN[q] ?? 0.08) * (y > 1905 ? 0.6 : 1)) return T.STRIPPED;
  if (has(RICH, f) && n < 3 && A > 230 && h > 8 && sd < 0.25) return u(7) < 0.7 ? T.MANSION : T.SHINGLED;
  if (sd < 0.12 && has(PARKS, f) && !has(OLD, f) && y > 1905) return pick(row(1), [T.SHINGLED, 0.3, T.EDWARD_HOUSE, 0.3, T.TUDOR, gable ? 0.25 : 0.05, T.COLONIAL, 0.2, T.VILLA, 0.1]);
  const romeo = n > 2 && w > 6.7 && w < 10.5 && fl > 2 ? (has(NORTH, f) ? 0.3 : fire ? 0.12 : 0.07) : 0;
  if (fire || y > 1905) { if (low && !flats) return gable ? T.COTTAGE : pick(row(1), [T.COTTAGE, 0.55, T.EDWARD_HOUSE, 0.45]); if (flats || !gable && rf !== 'k') return pick(row(1), [T.EDWARD_FLATS, flats ? 0.8 : 0.52, T.ROMEO, romeo, T.EDWARD_HOUSE, flats ? 0.03 : 0.34, T.SHINGLED, has(RICH, f) || q === 'Cole Valley/Parnassus Heights' || q === 'Inner Richmond' ? 0.13 : 0.03, T.QUEEN_ANNE, gable && y < 1910 ? 0.3 : 0]); return pick(row(1), [T.EDWARD_HOUSE, 0.6, T.QUEEN_ANNE, gable && y < 1911 ? 0.5 : 0.05, T.SHINGLED, 0.12]); }
  if (low && !flats || h < 6) return y < 1886 && !gable ? pick(row(1), [T.ITALIANATE, 0.55, T.COTTAGE, 0.45]) : gable ? pick(row(1), [T.COTTAGE, 0.8, T.QUEEN_ANNE, 0.2]) : pick(row(1), [T.COTTAGE, 0.52, T.ITALIANATE, 0.26, T.STICK, 0.22]);
  if (gable) return y < 1887 ? pick(row(1), [T.STICK, 0.5, T.QUEEN_ANNE, 0.2, T.ITALIANATE, 0.3]) : pick(row(1), [T.QUEEN_ANNE, 0.86, T.EDWARD_HOUSE, 0.09, T.SHINGLED, 0.05]);
  const mix = y < 1885 ? [T.ITALIANATE, 0.82, T.STICK, 0.18] : y < 1892 ? [T.ITALIANATE, 0.27, T.STICK, 0.6, T.QUEEN_ANNE, 0.13] : y < 1900 ? [T.ITALIANATE, 0.12, T.STICK, 0.45, T.QUEEN_ANNE, 0.25, T.EDWARD_FLATS, 0.18] : y === 1900 ? [T.ITALIANATE, 0.33, T.STICK, 0.31, T.QUEEN_ANNE, 0.09, T.EDWARD_FLATS, flats ? 0.34 : 0.2, T.EDWARD_HOUSE, flats ? 0 : 0.08] : [T.EDWARD_FLATS, flats ? 0.72 : 0.45, T.QUEEN_ANNE, 0.15, T.STICK, 0.1, T.EDWARD_HOUSE, flats ? 0.03 : 0.25]; return pick(row(1), [...mix, T.ROMEO, romeo]);
}

// ---- Homes from 1916 to 1945
function between(f, u, row) {
  const { q, w, h, fl, A, n, rf, sd } = f, y = f.y || 1926, gable = rf === 'g', strip = rf === 's', v = row(2);
  if (n > 1 && (n > 2 || fl > 2 || w > 8.5)) return y < 1920 && w < 9.5 && u(6) < 0.45 ? T.EDWARD_FLATS : T.MARINA_FLATS;
  if (has(RICH, f) && A > 230 && h > 8 && sd < 0.3) return u(7) < 0.5 ? T.MANSION : pick(v, [T.VILLA, 0.45, T.TUDOR, gable ? 0.35 : 0.12, T.COLONIAL, 0.25]);
  if (sd < 0.14 && w > 8 || has(PARKS, f) && sd < 0.22) return pick(v, [T.BUNGALOW, (has(BUNGALOWS, f) ? 0.55 : 0.06) * (h < 8 ? 1 : 0.2) * (y < 1930 ? 1 : 0.3), T.VILLA, gable ? 0.2 : 0.45, T.TUDOR, gable ? 0.5 : 0.13, T.COLONIAL, y > 1932 ? 0.28 : 0.17, T.SHINGLED, y < 1924 ? 0.1 : 0, T.SUNSET_FRENCH, y > 1932 ? 0.08 : 0]);
  if (y < 1925) return pick(v, [T.BUNGALOW, gable ? 0.55 : has(BUNGALOWS, f) ? 0.4 : 0.22, T.SUNSET_PLAIN, gable ? 0.1 : 0.42, T.SUNSET_SPANISH, strip ? 0.4 : 0.16, T.EDWARD_HOUSE, y < 1920 ? 0.2 : 0.06, T.SUNSET_TUDOR, gable ? 0.25 : 0.03, T.STRIPPED, 0.05]);
  if (y < 1932) return pick(v, [T.SUNSET_SPANISH, strip ? 0.62 : gable ? 0.25 : 0.34, T.SUNSET_PLAIN, strip ? 0.12 : gable ? 0.08 : 0.36, T.SUNSET_TUDOR, gable ? 0.6 : 0.14, T.SUNSET_FRENCH, strip ? 0.14 : 0.06, T.BUNGALOW, gable ? 0.12 : 0.05, T.SUNSET_MODERNE, 0.03]);
  if (y < 1938) return pick(v, [T.SUNSET_SPANISH, strip ? 0.36 : 0.29, T.SUNSET_FRENCH, strip ? 0.42 : gable ? 0.12 : 0.18, T.SUNSET_TUDOR, gable ? 0.62 : 0.17, T.SUNSET_MODERNE, strip || gable ? 0.04 : 0.09, T.SUNSET_PLAIN, strip ? 0.08 : 0.25]);
  return pick(v, [T.SUNSET_MODERNE, strip || gable ? 0.08 : 0.14, T.SUNSET_FRENCH, strip ? 0.45 : 0.22, T.SUNSET_PLAIN, strip ? 0.12 : 0.34, T.SUNSET_SPANISH, strip ? 0.2 : 0.16, T.SUNSET_TUDOR, gable ? 0.45 : 0.1, T.POSTWAR_ROW, y > 1940 ? 0.22 : 0.05]);
}

// ---- Homes since the war
function after(f, u, row) {
  const { w, fl, A, n, sd, rf } = f, y = f.y, v = row(3);
  if (f.c === 'LZ') return T.LIVEWORK;
  if (y < 1976) return n > 2 ? T.DINGBAT : n > 1 && fl > 2 ? pick(v, [T.DINGBAT, 0.45, T.POSTWAR_ROW, 0.55]) : sd < 0.1 && w > 9 ? T.POSTWAR_HOUSE : pick(v, [T.POSTWAR_ROW, y < 1964 ? 0.86 : 0.5, T.POSTWAR_HOUSE, y < 1964 ? 0.14 : 0.5]);
  if (y < 1996) return n > 2 || fl > 3 ? T.CONDO_90S : pick(v, [T.POSTWAR_HOUSE, y < 1985 ? 0.65 : 0.3, T.CONDO_90S, 0.4, T.MODERN_HOUSE, y < 1985 ? 0.05 : 0.2]);
  return n > 2 ? (y < 2004 ? T.CONDO_90S : T.CONDO_NEW) : has(SOMA, f) && y < 2004 ? T.LIVEWORK : pick(v, [T.MODERN_HOUSE, y > 2004 ? 0.85 : 0.5, T.CONDO_90S, y > 2004 ? 0.05 : 0.5]);
}
