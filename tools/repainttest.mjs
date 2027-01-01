// node tools/repainttest.mjs — what a region says about yards and parks (regions/<region>/ground.js: yards) lands where it says and nowhere else. Needs the baked city for its second half and says so when it is missing.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { made, without } from '../src/world/ground/made.js';
import { repaint } from '../src/world/ground/repaint.js';
import { coats } from '../src/world/ground/outlines.js';
import { FINE, H, SOFT, STONE, W, growing } from '../src/world/ground/yards.js';
import { boxOf } from '../src/world/sheets.js';
import { unpack } from './bake/pack.mjs';

const wrong = [], hand = v => made([{ region: 'test', value: v }], (at, what) => wrong.push(`${at}: ${what}`));
// A small sheet of our own: bare asphalt, a house in the middle, one court with its paint on top.
const box = [0, 0, W, H], fresh = () => { const id = new Uint8Array(W * H).fill(1), op = [], on = [], ok = [], ring = (l, k) => { for (const [x, z] of l) op.push(x * FINE, z * FINE); on.push(l.length); ok.push(k); };
  for (let j = 40; j < 60; j++) id.fill(0, j * W + 40, j * W + 60); const four = (x0, z0, x1, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; ring(four(10, 10, 30, 30), 1); ring(four(12, 12, 14, 14), 0); ring(four(70, 70, 90, 100), 1);
  return { id, tone: new Uint8Array(W / 4 * H / 4).fill(90), hard: Uint8Array.of(6, 100, 100, 100, 0, 0), soft: new Uint8Array(0), op: Uint16Array.from(op), on: Uint16Array.from(on), ok: Uint8Array.from(ok), ca: Float32Array.of(80 * FINE, 85 * FINE, 0, 20 * FINE, 10 * FINE), ck: Uint8Array.of(0) }; };
{ // no word, no change
  const a = fresh(), b = fresh(); assert.equal(repaint(a, undefined, box), a); assert.equal(repaint(a, [], box), a); assert.deepEqual(a, b); assert.equal(repaint(null, [1], box), null);
}
{ // a lawn round the house: the house stays, the light of the old photograph goes, grass may grow
  const L = hand({ yards: [{ ring: [[20, 20], [80, 20], [80, 80], [20, 80]], pave: 'lawn' }, { ring: [[50, 20], [52, 20], [52, 80], [50, 80]], pave: { stone: 'concrete', colour: '#b0a898', shape: 2, turn: 90 } }] }).all.yards;
  assert.deepEqual(L.map(l => l.look), [[STONE.names.indexOf('lawn'), 74, 86, 48, 0, 0], [0, 176, 168, 152, 2, 128]]); const Y = repaint(fresh(), L, box), at = (x, z) => Y.id[z * W + x];
  assert.equal(at(50, 50), 0, 'the house keeps its ground'); assert.equal(at(30, 30), SOFT, 'lawn'); assert.equal(at(51, 30), 2, 'path over the lawn'); assert.equal(at(19, 30), 1, 'outside nothing changes'); assert.equal(at(80, 30), 1); assert.equal(Y.tone[7 * W / 4 + 7], 128); assert.equal(Y.tone[2 * W / 4 + 2], 90);
  assert.deepEqual([...Y.hard.slice(6)], [0, 176, 168, 152, 2, 128]); assert.deepEqual([...Y.soft], [11, 74, 86, 48, 0, 0]); assert.equal(Y.on.length, 3, 'outlined surfaces stay unless one says bare');
}
{ // bare: takes the paint in there away, its hole with it, but not the court
  const Y = repaint(fresh(), [{ box: [0, 0, 200, 200], ring: [[0, 0], [200, 0], [200, 200], [0, 200]], bare: true, look: null }], box), c = coats(Y, box); assert.equal(c.length, 1); assert.equal(c[0].x0, 70);
}
{ // water: a lawn goes green, stone stays as it is; grown: a look goes only where something grows; paths: their asphalt is as light as somebody says, and nobody else's
  const all = [[0, 0], [200, 0], [200, 200], [0, 200]], L = hand({ yards: [{ ring: [[20, 20], [80, 20], [80, 80], [20, 80]], pave: { stone: 'lawn', colour: '#8a7b50' } }, { ring: all, water: 1, paths: 1.5 }, { ring: [[10, 25], [90, 25], [90, 35], [10, 35]], pave: { stone: 'lawn', colour: '#123456' }, grown: true }] }).all.yards, Y = repaint(fresh(), L, box), of = (x, z) => { const k = Y.id[z * W + x]; return k < SOFT ? k : [...Y.soft.slice((k - SOFT) * 6 + 1, (k - SOFT) * 6 + 4)]; };
  assert.deepEqual(of(30, 70), [86, 102, 66], 'watered'); assert.deepEqual(of(30, 30), [0x12, 0x34, 0x56], 'over the lawn'); assert.equal(of(15, 30), 1, 'nothing grows there'); assert.equal(of(10, 90), 1);
  const D = { pp: Float32Array.of(10, 10, 20, 10, 30, 10, 300, 300, 310, 300), pn: Uint8Array.of(3, 2), pa: Uint8Array.of(1, 0, 19, 0, 1, 0, 19, 0) }, E = without(D, { drop: [], yards: L }); assert.deepEqual([...E.pa], [1, 0, 19, 192, 1, 0, 19, 0]); assert.equal(D.pa[3], 0);
}
{ // mistakes are told, not drawn
  wrong.length = 0; hand({ yards: [{ ring: [[0, 0], [1, 1]] , pave: 'lawn' }, { ring: [[0, 0], [1, 1], [1, 0]], pave: 'marble' }, { ring: [[0, 0], [1, 1], [1, 0]] }, { ring: [[0, 0], [1, 1], [1, 0]], pave: { stone: 'lawn', colour: 'green' } }] }); assert.equal(wrong.length, 4, wrong.join('\n'));
}
const baked = n => new URL(`../public/world/sheets/${n}/yard.bin`, import.meta.url);
if (!existsSync(baked('K3'))) console.log('ok: painted yards; the baked city is not here, so the real sheets were not looked at');
else {
  const regions = []; for (const r of ['north-beach']) regions.push({ region: r, value: (await import(`../regions/${r}/ground.js`)).default }); wrong.length = 0; const M = made(regions, (at, what) => wrong.push(`${at}: ${what}`)), say = []; assert.deepEqual(wrong, []);
  for (const n of ['J3', 'K3', 'H4']) {
    const b = await readFile(baked(n)), raw = async () => { const [it] = await unpack(b), o = {}; for (const [k, d] of Object.entries(it.data)) o[k] = (d.array ?? d).slice(); return o; }, A = await raw(), B = await raw(), box = boxOf(n), list = M.of(n)?.yards ?? [], Y = repaint(B, list, box);
    assert.equal(Y, B); let changed = 0, out = 0; const sx = (box[2] - box[0]) / W, sz = (box[3] - box[1]) / H, inside = (x, z) => list.some(l => x > l.box[0] && x < l.box[2] && z > l.box[1] && z < l.box[3]);
    for (let o = 0; o < A.id.length; o++) if (A.id[o] !== Y.id[o]) { changed++; if (!A.id[o] || !Y.id[o] || !inside(box[0] + (o % W + 0.5) * sx, box[1] + ((o / W | 0) + 0.5) * sz)) out++; }
    assert.equal(out, 0, `${n}: ground changed outside of what the region painted`); if (!list.length) { for (const k of Object.keys(A)) assert.deepEqual(Y[k], A[k], `${n}: ${k} changed without a word of a region`); assert.equal(changed, 0); }
    assert.equal(Y.ck?.length, A.ck?.length); assert.ok(Y.hard.length / 6 < SOFT && Y.soft.length / 6 <= 254 - SOFT, `${n}: too many looks`); growing(Y, box); say.push(`${n} ${list.length} painted places, ${changed} spots, ${coats(A, box).length - coats(Y, box).length} surfaces taken away`);
  }
  console.log(`ok: painted yards; ${say.join('; ')}`);
}
