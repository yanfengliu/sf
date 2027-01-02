// What a San Francisco house of a given age, size and use looks like. Everything is drawn from the building's own seed, so it never changes between visits.
import { MAT, clamp, rng } from './geo.js';
import { shade } from './parts.js';
import { chinatown } from './china.js';
import { quarter } from './shops.js';
import { dressed } from './skyline.js';
import { knownAt } from './known.js';
import { aloft } from './towers.js';
import { ACCENTS, DOORS as FRONTDOORS, PAINTS, TILES, TYPES, WHITES as OFFWHITES, paintAt } from './types.js';

const hex = s => [0, 2, 4].map(i => parseInt(s.slice(i, i + 2), 16));
const pick = (R, list) => list[Math.floor(R() * list.length)];
const weighted = (R, o) => { const e = Object.entries(o), t = e.reduce((a, [, w]) => a + w, 0); let x = R() * t; for (const [k, w] of e) if ((x -= w) < 0) return k; return e[0][0]; };
const PAINT = { // body colours by era, in the proportions seen across Telegraph and Russian Hill: a good third white, then creams and greys, a little yellow, pink and blue, a few very dark
  old: 'F4F3EE F4F3EE EFEEE8 EDEBE4 F1EDE0 EFE9D8 E9E0C8 E8DEC4 E8D6A2 DBC7A0 D8CDB4 D6D2C6 C6BFAC BFC6C9 B2BDC6 A3ACAC CDD0C8 BFC7B0 E6CDBE DDBCAA A8705E 7E5248 76838E 525B64 5E554D DCD9CF E4E4DF C9C7BE'.split(' '),
  marina: 'F5F4EF F5F4EF F2F0EA F0EADA EFE7D6 EBE0C6 EADCC0 E8D6AE E6CF9A E1C8A8 E6D0BE DDBCA8 EEE2D8 D8DACB CAD2CE BCC7D0 DAD6CC C9C3B6 ADA598 ECE9E0 D2AE88 E2E2DC'.split(' '),
  mid: 'EDEBE4 E9E7E0 DAD4C6 C9C1AF BBB2A2 A99E8E 918A7D D8C9A8 CDB996 C2C6C4 A2A7A5 807B73 E0D7C4 C0A287 6E6055 DDD9CE'.split(' '),
  modern: 'F0EFEB F0EFEB DCDAD4 B9B6AE 8B8D8C 5B5E60 3B3E41 2E3033 C2AA88 D4D7D8 77838A E6E3DA'.split(' '),
};
const WHITES = ['F3F0E7', 'EFE9DA', 'F6F4EE', 'EAE3D2', 'E6E2D8'], SASH = ['F1EEE5', 'F1EEE5', 'EDE6D5', '2E3230', '3B2F28', '4A5250', '26302C', '5B2E26'], ACCENT = ['2F6F68', '8E3A2C', '39505E', '6B2F2A', '2F4F3C', '7A5A3A', '4A4F5C', '96513A', '3E3A36'], DOORS = ['3A2A20', '5A3A25', '7A5233', '26302E', '6B1F1C', '1F2C3A', 'E8E2D4', '2A2A2A', '8A6A44'];

export function styleOf(r) {
  if (r.base) return aloft(styleOf(r.base)); // a tower on a house
  if (r.type !== undefined && !r.o2?.kind) { const k = knownAt(r.o[0], r.o[1])?.set; return typed(r, k ? { ...k, ...r.o2 } : r.o2 || {}); } // records of the city have met known.js already (town/record.js), those of the first area (buildings.bin) have not
  const R = rng(r.seed * 7919 + 13), o = r.o2 || {}, year = o.year || r.year || (r.area > 420 ? 1927 : [1908, 1912, 1924, 1937, 1955][Math.floor(R() * 5)]), big = r.area > 430 || r.un >= 9 || (r.tall ?? r.h) > 17.5;
  let kind = o.kind || (big ? (year < 1945 ? 'apartment' : year < 1985 ? 'slab' : 'modern') : year < 1922 ? 'edwardian' : year < 1945 ? 'marina' : year < 1983 ? 'mid' : 'modern'); if (!o.kind && kind === 'edwardian' && R() < 0.16) kind = 'marina';
  const st = { kind, year, big, R, seed: r.seed }, white = hex(pick(R, WHITES)); const old = kind === 'edwardian', pal = old ? PAINT.old : kind === 'marina' || kind === 'apartment' ? PAINT.marina : kind === 'modern' ? PAINT.modern : PAINT.mid;
  st.wallCol = o.wall ? hex(o.wall) : shade(hex(pick(R, pal)), 0.94 + R() * 0.08); st.trimCol = o.trim ? hex(o.trim) : R() < 0.78 ? white : shade(st.wallCol, 0.8 + R() * 0.12); st.sash = o.sash ? hex(o.sash) : hex(pick(R, SASH));
  st.sideCol = o.side ? hex(o.side) : R() < 0.72 ? shade(st.wallCol, 0.97) : shade(hex(pick(R, PAINT.mid)), 0.95); st.doorCol = o.door ? hex(o.door) : hex(pick(R, DOORS)); st.doorKind = Math.floor(R() * 4); st.stepCol = R() < 0.5 ? [188, 182, 170] : [150, 98, 78];
  st.garKind = Math.floor(R() * 5); st.garCol = R() < 0.62 ? shade(st.trimCol, 0.94) : R() < 0.5 ? shade(st.wallCol, 0.9) : hex(pick(R, ['6B4A30', '7F5A3A', '4B3A2E', '3A3C3E'])); st.garTrim = kind !== 'modern'; st.porchCol = shade(st.wallCol, 1.02); st.baseCol = R() < 0.75 ? st.wallCol : shade(st.wallCol, 0.86); st.belt = true; st.railCol = R() < 0.75 ? [32, 33, 35] : shade(st.trimCol, 0.95);
  const W = st.win = { trimCol: st.trimCol, sashCol: st.sash, depth: 0.08, nx: 1, ny: 1, lx: 1, ly: 1, head: 1, sill: true, trim: 0.11 };
  if (old) {
    st.wallMat = R() < 0.62 ? MAT.SIDING : MAT.STUCCO; st.board = 1 + Math.floor(R() * 3); st.fh = 3.25; st.gh = 2.85; st.winW = 0.84; st.winH = 1.78; st.sillH = 0.72; st.gap = 0.95; st.op = 'dh'; W.trim = 0.12 + R() * 0.04; W.head = R() < 0.6 ? 2 : 1; W.nx = R() < 0.25 ? 2 : 1; st.cornice = weighted(R, { bracket: 5, dentil: 4, plain: 2 }); st.parapet = 0.25; st.entryTrim = R() < 0.7; st.entryArch = !st.entryTrim && R() < 0.5; st.bay = 'angled'; st.corner = st.wallMat === MAT.SIDING; st.baseMat = R() < 0.6 ? MAT.STUCCO : st.wallMat;
    if (!o.trim && R() < 0.5) { const a = hex(pick(R, ACCENT)); W.sashCol = st.sash = a; W.trim = 0.075; W.trimCol = a; W.head = 1; W.revealCol = a; st.accent = a; if (R() < 0.45) st.garCol = a; }
  } else if (kind === 'marina') {
    st.wallMat = MAT.STUCCO; st.fh = 3.0; st.gh = 2.7; st.winW = 0.78; st.winH = 1.5; st.sillH = 0.82; st.gap = 0.8; st.op = R() < 0.55 ? 'cas' : 'dh'; const div = R(); W.nx = div < 0.65 ? 2 : 1; W.ny = div < 0.65 ? (st.op === 'cas' ? 4 : 2) : 1; W.trim = R() < 0.5 ? 0 : 0.09; W.depth = W.trim ? 0.07 : 0.13; W.revealMat = W.trim ? MAT.TRIM : MAT.STUCCO; W.revealCol = W.trim ? st.trimCol : st.wallCol; st.big = 'tri'; st.cornice = weighted(R, { tile: 5, step: 3, mold: 3 }); st.parapet = 0.55; st.entryArch = R() < 0.6; st.baseMat = MAT.STUCCO; st.balconet = R() < 0.4; st.tileCol = hex(pick(R, ['A5573A', 'B06544', '96492F', '8C5A44']));
  } else if (kind === 'apartment') {
    const brick = o.brick ?? R() < 0.3; st.wallMat = brick ? MAT.BRICK : MAT.STUCCO; if (brick) { st.wallCol = o.wall ? st.wallCol : hex(pick(R, ['87513F', '96604B', 'A67660', '7A4B3D', 'B58F75', 'A08672'])); st.sideCol = shade(st.wallCol, 0.95); st.baseCol = hex('CFC5B0'); } st.fh = 2.95; st.gh = 3.5; st.winW = 0.92; st.winH = 1.62; st.sillH = 0.78; st.gap = 1.7; st.pair = R() < 0.55; st.op = 'dh'; W.trim = brick ? 0 : 0.1; W.depth = 0.12; W.revealMat = brick ? MAT.BRICK : MAT.TRIM; W.revealCol = brick ? st.wallCol : st.trimCol; W.nx = R() < 0.4 ? 3 : 1; st.cornice = weighted(R, { bracket: 3, dentil: 4, mold: 3, tile: 1 }); st.parapet = 0.7; st.entryArch = R() < 0.4; st.entryTrim = !st.entryArch; st.baseMat = MAT.STONE; st.escape = r.un >= 4 && R() < 0.62; st.tileCol = hex('A5573A'); st.bay = 'angled';
  } else if (kind === 'mid' || kind === 'slab') {
    st.wallMat = kind === 'slab' && R() < 0.45 ? MAT.CONCRETE : MAT.STUCCO; st.fh = 2.72; st.gh = 2.55; st.winW = 1.9; st.winH = 1.28; st.sillH = 0.92; st.gap = 1.5; st.op = 'sl'; W.trim = 0; W.depth = 0.06; W.sashCol = st.sash = R() < 0.6 ? [196, 198, 198] : hex(pick(R, ['4A4038', '2E2E2E', 'F0EEE6'])); W.revealMat = MAT.STUCCO; W.revealCol = st.wallCol; W.stile = 0.05; st.cornice = weighted(R, { coping: 6, eave: 3 }); st.parapet = 0.22; st.balcony = o.balcony || (R() < (kind === 'slab' ? 0.7 : 0.35) ? pick(R, ['bars', 'bars', 'solid']) : null); st.baseMat = R() < 0.35 ? MAT.STONE : MAT.STUCCO; st.belt = false; st.garTrim = false;
  } else {
    st.wallMat = weighted(R, { [MAT.STUCCO]: 6, [MAT.WOOD]: 2, [MAT.SIDING]: 1.5, [MAT.CONCRETE]: 1.5 }) * 1; if (st.wallMat === MAT.WOOD) st.wallCol = o.wall ? st.wallCol : hex(pick(R, ['8A5F3E', '9C7049', '6F4F38'])); st.fh = 3.0; st.gh = 2.75; st.winW = 2.2; st.winH = 2.0; st.sillH = 0.45; st.gap = 0.9; st.op = 'fx'; W.trim = 0; W.depth = 0.1; W.sashCol = st.sash = hex(pick(R, ['2A2C2E', '34383A', '55585A', 'C9CACA'])); W.revealMat = MAT.METAL; W.revealCol = st.sash; W.mull = 1.25; st.cornice = 'coping'; st.parapet = 0.3; st.balcony = R() < 0.55 ? 'glass' : null; st.baseMat = R() < 0.3 ? MAT.CONCRETE : st.wallMat; st.belt = false;
  }
  override(st, W, o);
  st.sideMat = o.sideMat ?? st.sideMat0 ?? (old ? (R() < 0.75 ? MAT.SIDING : MAT.STUCCO) : st.wallMat === MAT.WOOD || st.wallMat === MAT.BRICK ? MAT.STUCCO : st.wallMat); return plastered(st, r, o);
}
// What a region says about a house of its own goes last.
function override(st, W, o) {
  for (const k of ['wallMat', 'op', 'hang', 'winW', 'winH', 'sillH', 'gap', 'fh', 'gh', 'cornice', 'parapet', 'balcony', 'escape', 'entryArch', 'bays', 'board', 'late', 'balconet', 'glazed', 'sideBoard', 'yardEnd', 'tiers', 'arch', 'slits', 'pair']) if (o[k] !== undefined) st[k] = o[k]; if (o.iron) st.iron = hex(o.iron); if (o.brick && (st.type !== undefined || o.brick === 'painted')) { st.wallMat = MAT.BRICK; st.board = o.brick === 'painted' ? 6 : 1; } if (o.win) Object.assign(W, o.win); if (o.tileCol) st.tileCol = hex(o.tileCol); if (o.gar) st.garCol = hex(o.gar); if (o.roof) st.roofCol = hex(o.roof); if (o.timber) st.timber = hex(o.timber); if (o.pergola) st.pergola = hex(o.pergola); W.sashCol = st.sash; if (o.trim) { W.trimCol = st.trimCol; if (W.revealMat !== MAT.STUCCO) W.revealCol = st.trimCol; } if (o.kind && o.wallMat !== undefined) st.sideMat0 = o.wallMat;
}

// ---- Houses whose kind the bake knows (types.js). r.mood: 1 where paint is refined, 2 where it is bold; r.yard: metres before the front door.
const mess = (a, b) => ((Math.imul(a + 4096, 0x9E3779B1) ^ Math.imul(b + 4096, 0x85EBCA6B)) >>> 0) / 4294967296;
// Which colour of a run a house wears. Along a street the place in the run moves on by 0.6 of it with every lot, so neighbours never wear the same, and the other side of the street starts elsewhere.
export function toneOf(r, run) { const [x, z] = r.o, a = Math.floor(x / 160), b = Math.floor(z / 160), u = x - (a + 0.5) * 160, v = z - (b + 0.5) * 160, c = Math.cos(r.a), s = Math.sin(r.a), q = mess(a, b) + (u * c - v * s) / 12.33 + (u * s + v * c) / 61 + (0.8 * c + 0.6 * s > 0 ? 0 : 0.37); return paintAt(run, q - Math.floor(q)); }
// The colour of a list nearest to one measured from the air (r.wall: lightness, red against green, yellow against blue).
const LAB = new Map(), lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4, labOf = h => { let p = LAB.get(h); if (!p) { const [r, g, b] = hex(h).map(lin), f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116, x = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.9505), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); LAB.set(h, p = [116 * y - 16, 500 * (x - y), 200 * (y - z)]); } return p; };
export const nearest = (w, list) => { let best = list[0], d = 1e9; for (const h of list) { const p = labOf(h), e = ((p[0] - w[0]) * 0.8) ** 2 + (p[1] - w[1]) ** 2 + (p[2] - w[2]) ** 2; if (e < d) { d = e; best = h; } } return best; };
const WOODS = [...new Set([...PAINTS.wood, ...PAINTS.fine, ...PAINTS.bold])], SHAKES = [...PAINTS.shingles, ...PAINTS.wood], bricky = r => r.o[0] > -350 && r.o[0] < 2500 && r.o[1] > 250 && r.o[1] < 3100; // where red brick is common: downtown, Nob Hill, the Tenderloin, SoMa
// Walls towards the neighbours are plain: the colour of the front, else what is left over or cheap, cement, buff, pale grey. Towers and slabs stand free and are the same all round.
const SIDES = ['CFC8BA', 'BFB9AC', 'D9D4C8', 'A8A294', 'C9BFA9', 'E2DED3', 'B7A98F', '9C988E', 'C4B7A6', 'B4B2AA', 'D8CDB0', '8F8A7D'];
// A wall of boards or shingles on studs is thin: the sash stands five centimetres behind it, not ten as in plaster or brick, and the frame round it is nailed on from outside.
const WOODEN = [MAT.SIDING, MAT.SHINGLE, MAT.WOOD], THIN = 0.055;
// Nothing higher than six storeys stands on studs: where its style would give a tall house boards or shingles it has plaster. What somebody set by hand stays.
const LAPPED = [MAT.SIDING, MAT.SHINGLE], plastered = (st, r, o = {}) => { if ((r.tall ?? r.h) <= 22) return st; if (LAPPED.includes(st.wallMat)) { st.wallMat = MAT.STUCCO; st.board = 1; st.corner = false; } for (const k of ['sideMat', 'baseMat']) if (LAPPED.includes(st[k]) && o[k] === undefined) st[k] = MAT.STUCCO; return st; };
// Metres from end to end of the walls on the main street; u runs along it.
const wideOf = r => { let a = 1e9, b = -1e9; r.ring.forEach((p, i) => { const q = r.ring[(i + 1) % r.ring.length]; if (r.e[i].k === 'f' && Math.abs(q[0] - p[0]) > Math.abs(q[1] - p[1])) { a = Math.min(a, p[0], q[0]); b = Math.max(b, p[0], q[0]); } }); return b > a ? b - a : 7.6; };
function typed(r, o) {
  const t = TYPES[r.type] ?? TYPES[15], R = rng(r.seed * 7919 + 13), year = o.year || r.year || t.year, W = { depth: 0.08, nx: 1, ny: 1, lx: 1, ly: 1, head: 1, sill: true, trim: 0.11 }, one = l => l[Math.floor(R() * l.length)], some = l => hex(one(l));
  const st = { type: r.type, kind: t.kind, year, R, seed: r.seed, win: W, yard: r.yard ?? 0, low: clamp(0.8 + 0.28 * (r.yard ?? 0), 0.8, 1.6), op: 'dh', winW: 0.9, winH: 1.5, sillH: 0.75, gap: 1, fh: 3, gh: 2.7, cornice: 'coping', parapet: 0.4, board: 1, belt: true, bays: 0, garTrim: true, porch: 'recess', stoop: 0.5 };
  const mood = R(), wood = mood < (r.mood === 2 ? 0.18 : 0.04) ? 'bold' : mood > (r.mood === 1 ? 0.45 : 0.88) ? 'fine' : 'wood', run = PAINTS[t.paint === 'wood' || t.paint === 'shingles' && mood > 0.45 ? wood : t.paint], may = t.paint === 'wood' ? WOODS : t.paint === 'shingles' ? SHAKES : PAINTS[t.paint]; st.wallCol = shade(hex(r.wall ? nearest(r.wall, may) : toneOf(r, run)), 0.95 + 0.07 * R());
  // own: a colour out of a list, the one nearest to what the camera saw if it saw this front. red: whether a house of a brick kind is of red brick: as seen from the air, else with the chance it has downtown or elsewhere.
  const own = l => { const c = one(l); return hex(r.wall ? nearest(r.wall, l) : c); }, red = (here, there) => { const q = R(); return r.wall ? r.wall[1] > 7 && r.wall[2] > 3 && r.wall[0] < 74 : q < (bricky(r) ? here : there); };
  t.make({ st, W, R, one, own, red, hex: some, dim: k => shade(st.wallCol, k), y: year, year, r, wide: wideOf(r), yard: st.yard }); if (quarter(r.o[0], r.o[1]) === 'china') chinatown(st, r);
  if (st.upper) { st.baseMat ??= st.wallMat; st.baseCol ??= st.wallCol; st.sideMat ??= st.wallMat; st.sideCol ??= shade(st.wallCol, 0.97); st.wallMat = st.upper.mat; st.board = st.upper.board; st.wallCol = st.upper.col; } st.trimCol ??= some(OFFWHITES); st.sash ??= st.trimCol; st.accent ??= some(ACCENTS); st.tileCol ??= some(TILES); st.doorCol = R() < 0.18 ? st.accent : some(FRONTDOORS); st.doorKind = Math.floor(R() * 4); st.stepCol = one([[188, 182, 170], [150, 98, 78], [172, 168, 160], [134, 84, 70], [196, 190, 178]]);
  st.garCol ??= shade(st.trimCol, 0.94); st.garKind = Math.floor(R() * 5); st.baseMat ??= st.wallMat; st.baseCol ??= st.baseMat === st.wallMat || R() < 0.6 ? st.wallCol : shade(st.wallCol, 0.88); st.porchCol = shade(st.wallCol, 1.02); st.railCol = R() < 0.72 ? [32, 33, 35] : shade(st.trimCol, 0.95);
  st.sideMat ??= st.kind === 'edwardian' ? (R() < 0.78 ? MAT.SIDING : MAT.STUCCO) : st.wallMat === MAT.WOOD || st.wallMat === MAT.BRICK ? MAT.STUCCO : st.wallMat; if (!st.sideCol) { const own = R() < 0.66, other = own ? null : shade(some(SIDES), 0.95); st.sideCol = own || (r.tall ?? r.h) > 22 && st.sideMat === st.wallMat ? shade(st.wallCol, 0.97) : other; } plastered(st, r);
  if (o.trim) st.trimCol = hex(o.trim); W.trimCol = st.trimCol; override(st, W, o); if (o.wall) st.wallCol = hex(o.wall); if (o.side) st.sideCol = hex(o.side); if (o.door) st.doorCol = hex(o.door); if (o.sash) W.sashCol = st.sash = hex(o.sash); if (o.trim) W.trimCol = st.trimCol = hex(o.trim); if (o.sideMat !== undefined) st.sideMat = o.sideMat; if (o.look) dressed(st, W, o.look); if ((o.look ?? o.tops)?.hat) st.roofCol = hex((o.look ?? o.tops).hat.col);
  if (W.trim > 0 && WOODEN.includes(st.wallMat) && o.win?.depth === undefined) W.depth = Math.min(W.depth, THIN);
  if (W.trim > 0 && st.wallMat === MAT.SIDING && st.board < 4 && !st.corner && !st.quoin) st.corner = st.bare = true; // boards end at a post on every corner; panels below the windows of a bay (house.js) are for those who had them drawn
  W.revealCol ??= (W.revealMat ?? MAT.TRIM) === MAT.TRIM ? st.trimCol : st.wallCol; st.round ??= !!st.glazed; st.coat = st.glazed ? st.wallCol : st.late && st.kind !== 'apartment' ? [63, 72, 76] : null; return st; // coat: the colour of coated glass; the far version counts the same way
}

// A side wall that rises over the neighbour's roof: about half of them have a few windows up there. Used by the detailed houses and by the light ones, so both agree.
export const sideLights = (r, i, over, length) => over > 4 && length > 3.5 && !!r.o2?.look && !r.o2.look.side || over > 2.6 && length > 3.5 && ((r.seed ^ Math.imul(i + 1, 0x9E3779B1)) >>> 0) % 100 < (over > 7 ? 94 : 58);
