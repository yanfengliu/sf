// A helper that works out near heads while the page goes on. In: { id, job, args }, out: { id, out } or { id, error }.
import { unpack } from '../../../pack.js';
import { relieves } from './pores.js';
import { zones } from './zones.js';
import { body, head } from './head.js';
import { lashes } from './lashes.js';
import { hairs, down, bearded, reader, BROW } from './hair.js';
import { CURL, TURNS } from './curls.js';
import { pack } from './strand.pack.js';
import { hairy, parts } from './mask.js';
import { traits, GROWN, HAIRS } from './who.js';
import { kept } from './keep.js';
const NEEDS = new Set(['P', 'N', 'wp', 'uv', 'kind', 'idx', 'thin', 'dir']); // the packed bodies, without what nobody here reads
const file = name => fetch('/world/folk/' + name).then(r => { if (!r.ok) throw new Error(name + ': ' + r.status); return r.arrayBuffer(); });
const people = kept(() => file('cast.bin').then(b => unpack(b, undefined, (it, key) => NEEDS.has(key))));
// Guests (../guests.js) have files of their own
const guests = kept(() => file('family.bin').then(b => unpack(b, undefined, (it, key) => NEEDS.has(key))));
const found = async ({ k, file, at }) => { if (!file) return [(await people())[k], (await wear())[k]]; return [(await guests())[at], (await worn())[at]]; };
// The picture of a head, for the places and colours of its hairs: the middle size, which the page has fetched already for the bodies (cast.js)
const heads = name => kept(() => file(name).then(b => unpack(b, undefined, (it, key) => key === 'headC' || key === 'headG')).then(L => L.map(q => ({ c: q.data.headC.array.slice(), g: q.data.headG.array.slice() })))), wear = heads('wear.bin'), worn = heads('family.wear.bin');
const dots = async a => { const m = await createImageBitmap(new Blob([a]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }), c = new OffscreenCanvas(m.width, m.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(m, 0, 0); m.close(); return g.getImageData(0, 0, c.width, c.height); };
const picture = async q => { const [c, g] = await Promise.all([dots(q.c), dots(q.g)]), n = c.width, skin = new Uint8Array(n * n); for (let i = 0; i < n * n; i++) skin[i] = g.data[(n * n + i) * 4]; return { n, c: c.data, skin }; };
// All single hairs of a head: lashes and brows first, all of them always drawn, then the hair of the head in no order, so that any number of them is spread evenly, and last the down, for whoever is very near
const mixed = L => L.sort((x, y) => x.own - y.own);
const grown = (b, who, pic, tuft) => { const L = GROWN ? lashes(b, who) : []; let H = [], D = []; if (HAIRS && pic) try { H = hairs(b, who, pic, tuft); D = down(b, who, pic); } catch (e) { console.error('[sf] hairs of', b.it.id, e); } const always = h => h.kind === BROW || h.kind === CURL, first = [...L, ...H.filter(always)], rest = mixed(H.filter(h => !always(h))); return [[...first, ...rest, ...mixed(D)], first.length, first.length + rest.length]; };
const JOBS = { relief: async () => relieves(), zones: async () => ({ data: zones() }), head: async q => { const { k } = q, [it, worn] = await found(q), b = body(it), pic = await picture(worn).catch(e => { console.error('[sf] picture of', it.id, e); return null; }), tuft = pic && hairy(b, pic), full = head(it, tuft), { at, no, ...h } = full, who = traits(it, k), [H, first, most] = grown(b, who, pic, tuft); return { ...h, part: pic ? parts(b.it, pic) : [0, 0, 0, 0], beard: !!(pic && !who.her && !who.child && bearded(reader(pic), who)), hair: { ...pack(H, b.P, full), first, most, rings: it.perm ? TURNS : 0 } }; } }, buffers = o => ArrayBuffer.isView(o) ? [o.buffer] : o && typeof o === 'object' ? [...new Set(Object.values(o).flatMap(buffers))] : [];
onmessage = async ({ data: { id, job, args } }) => { try { const out = await JOBS[job](args ?? {}); postMessage({ id, out }, buffers(out)); } catch (e) { postMessage({ id, error: String(e?.stack || e) }); } };
