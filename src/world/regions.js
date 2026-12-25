// What people working on a region add by hand: regions/<region>/houses.js, landmarks.js, trees.js … (regions/README.md says what goes into each file).
// A missing file means nothing to add. A broken one is reported and left out, so it never stops the city.
import { GONE } from './assets/landmarks/replaced.js';
const FILES = {
  houses: import.meta.glob('../../regions/*/houses.js'),
  landmarks: import.meta.glob('../../regions/*/landmarks.js'),
  famous: import.meta.glob('../../regions/*/famous.js'),
  trees: import.meta.glob('../../regions/*/trees.js'),
  ground: import.meta.glob('../../regions/*/ground.js'),
};
export const having = kind => Object.keys(FILES[kind]).sort().map(f => f.split('/').at(-2)); // the regions that have a file of this kind
const got = {}, warned = new Set(); export const warn = (where, e) => { const s = `${where}: ${e?.message ?? e}`; if (!warned.has(s)) { warned.add(s); console.error('[regions]', s, e?.stack ?? ''); } };
// Every file of one kind -> [{ region, value }], value being what the file exports by default.
export const collect = kind => got[kind] ??= Promise.all(Object.entries(FILES[kind]).sort().map(async ([file, open]) => { const region = file.split('/').at(-2); try { const value = (await open()).default; if (value) return { region, value }; } catch (e) { warn(`${region}/${kind}.js`, e); } return null; })).then(l => l.filter(Boolean));

const S = 64, key = (x, z) => Math.floor(x / S) * 4096 + Math.floor(z / S);
const inside = (r, u, v) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > v) !== (r[j][1] > v) && u < (r[j][0] - r[i][0]) * (v - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
// -> mark(record): changes a house record where a region has something to say about it. An entry belongs to the house whose outline contains `at`.
export async function handmade() {
  const cells = new Map(), used = new Set(); let n = 0; const put = (at, e) => { const k = key(...at); (cells.get(k) ?? cells.set(k, []).get(k)).push(e); n++; }; for (const at of GONE) put(at, { at, gone: true, where: 'landmarks/replaced.js' }); for (const { region, value } of await collect('famous')) for (const e of value) for (const at of e.over ?? []) put(at, { at, gone: true, where: `${region}/famous.js, ${e.id}` }); for (const { region, value } of await collect('houses')) { if (!Array.isArray(value)) { warn(`${region}/houses.js`, 'must export a list'); continue; } value.forEach((e, i) => { if (!Number.isFinite(e?.at?.[0]) || !Number.isFinite(e.at[1])) return warn(`${region}/houses.js`, `entry ${i} has no place (at: [x, z])`); put(e.at, { ...e, region, where: `${region}/houses.js, ${e.name ?? 'entry ' + i}` }); }); }
  const mark = r => {
    if (!n) return r; let R = 0; for (const p of r.ring) R = Math.max(R, Math.hypot(p[0], p[1])); const [X, Z] = r.o, c = Math.cos(r.a), s = Math.sin(r.a);
    for (let a = Math.floor((X - R) / S); a <= Math.floor((X + R) / S); a++) for (let b = Math.floor((Z - R) / S); b <= Math.floor((Z + R) / S); b++) for (const e of cells.get(a * 4096 + b) ?? []) {
      const dx = e.at[0] - X, dz = e.at[1] - Z; if (!inside(r.ring, dx * c - dz * s, dx * s + dz * c)) continue; used.add(e); r.hand = e.where; if (e.name) r.name = e.name; if (e.gone) r.gone = true;
      if (e.record) Object.assign(r, e.record); if (e.set) r.o2 = { ...r.o2, ...e.set }; if (e.build) { const f = e.build; r.o2 = { ...r.o2, traced: (q, lod) => { try { return f(q, lod); } catch (err) { warn(e.where, err); return null; } } }; }
    } return r;
  }; mark.count = n; mark.used = used; return mark;
}
// The same for the detailed blocks of Russian Hill and for everybody who reads a record on the page.
let one = null; export const marker = () => one ??= handmade().catch(e => { warn('houses', e); return r => r; });

// Trees by hand: takes out those near the places in `drop` ([x, z, radius]) and puts in those in `add` ({ species, at: [x, z], h, r, y?, street?, pit? }). F: the entry of trees.bin.
// Nobody else's trees change: a tree's shape follows from its number, so what is taken out keeps its place in the list and what is new goes to the end (from number `own` on; those take their looks from their place).
// A tree of the city within half a crown of one planted here is the same tree, or stands in its way: it goes too. Where a crown is cut back beside a wall is in trees.bin for these as well, by their places (tools/bake/trees/clear.mjs).
export const TWIN = t => Math.max(1, 0.5 * (t.r ?? (t.h ?? 8) * 0.32));
export async function plant(F, coarse, groundAt) {
  const all = await collect('trees'), D = F.data, P = D.at.array, n = F.n, add = []; let kind = D.kind.array;
  for (const { region, value } of all) for (const t of value.add ?? []) if (Array.isArray(t.at) && F.species.includes(t.species)) add.push(t); else warn(`${region}/trees.js`, `no such tree: ${t.species} at ${t.at}. There are ${F.species.join(', ')}`);
  // Circles in which trees go: a coarse map says where there are any, so the 600,000 others cost a glance each.
  const drops = [...all.flatMap(({ value }) => value.drop ?? []), ...add.map(t => [...t.at, TWIN(t)])]; if (drops.length) {
    const C = 64, X = -16384, Z = -16384, W = 512, map = new Uint8Array(W * W), near = new Map(); for (const d of drops) for (let k = Math.floor((d[1] - d[2] - Z) / C); k <= Math.floor((d[1] + d[2] - Z) / C); k++) for (let j = Math.floor((d[0] - d[2] - X) / C); j <= Math.floor((d[0] + d[2] - X) / C); j++) { const c = k * W + j; if (!(c >= 0 && c < W * W)) continue; map[c] = 1; if (near.has(c)) near.get(c).push(d); else near.set(c, [d]); }
    for (let i = 0; i < n; i++) { const x = P[i * 2], z = P[i * 2 + 1], c = Math.floor((z - Z) / C) * W + Math.floor((x - X) / C); if (map[c] !== 1) continue; for (const [a, b, r] of near.get(c)) if ((x - a) ** 2 + (z - b) ** 2 < r * r) { if (kind === D.kind.array) kind = kind.slice(); kind[i * 4] = 255; kind[i * 4 + 2] = 0; break; } }
  }
  if (!add.length) return kind === D.kind.array ? F : { ...F, data: { ...D, kind: { ...D.kind, array: kind } } };
  const more = (c, size, fill, from = c.array) => { const a = new c.array.constructor((n + add.length) * size); a.set(from); add.forEach((t, j) => a.set(fill(t), (n + j) * size)); return { ...c, array: a }; };
  const knives = new Map(), mark = (x, z) => Math.round(x * 16) + ',' + Math.round(z * 16); if (D.handAt) for (let i = 0, c = 0, A = D.handAt.array, m = D.handCuts.array; i < m.length; c += m[i++]) knives.set(mark(A[i * 2], A[i * 2 + 1]), D.handCut.array.subarray(c * 3, (c + m[i]) * 3)); const cut = add.map(t => knives.get(mark(...t.at)) ?? []), old = D.cut?.array, all3 = old ? new Uint8Array(old.length + cut.reduce((a, c) => a + c.length, 0)) : null; if (old) { all3.set(old); let o = old.length; for (const c of cut) { all3.set(c, o); o += c.length; } }
  return { ...F, n: n + add.length, own: n, data: { ...D, ...(old ? { cuts: more({ array: D.cuts.array }, 1, t => [cut[add.indexOf(t)].length / 3]), cut: { ...D.cut, array: all3 } } : {}), at: more(D.at, 2, t => t.at), size: more(D.size, 2, t => [t.h ?? 8, t.r ?? (t.h ?? 8) * 0.32]), kind: more(D.kind, 4, t => [F.species.indexOf(t.species), t.street ? 0 : 1, Math.round((t.pit ?? 0) * 50), 0], kind), ...(D.rise ? { rise: more(D.rise, 1, t => [Math.round(((t.y ?? groundAt(...t.at)) - coarse(...t.at)) * 100)]) } : {}) } };
}
