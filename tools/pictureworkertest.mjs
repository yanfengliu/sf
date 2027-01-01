// node tools/pictureworkertest.mjs
import assert from 'node:assert/strict';
import { details, closeUp } from '../src/world/assets/folk/cast.js';
import { Pictures } from '../src/world/assets/folk/pictures.js';
import { FolkDraw } from '../src/world/assets/folk/draw.js';
import { PHOTOS } from '../src/world/places.js';
import { Photos } from '../src/world/photos.js';
import { naip } from '../src/world/city.js';

const own = new Set(), timers = new Map(), tick = () => new Promise(ok => setImmediate(ok));
const alarm = ms => { for (const [id, t] of timers) if (t.ms === ms) { timers.delete(id); t.f(); } };
let failure, loads, firstReply;
class Helper extends EventTarget {
  constructor(url) {
    super();
    this.kind = url.pathname.split('/').pop(); this.responses = [];
    if (failure === 'construction' && this.kind.includes('.card.')) throw new Error('missing module');
    own.add(this);
    if (this.kind.includes('.card.')) queueMicrotask(() => {
      if (failure === 'silent') return;
      if (failure === 'startup') this.onerror({ message: failure });
      else this.onmessage({ data: { ready: failure !== 'unsupported' } });
    });
  }
  terminate() { assert.ok(own.delete(this), 'worker released once'); }
  postMessage(q, transfer) {
    assert.ok(own.has(this));
    const reply = data => queueMicrotask(() => this.onmessage?.({ data }));
    if (this.kind === 'load.worker.js') {
      if (q.name.endsWith('.big')) {
        const k = Number(q.name.slice(5, -4)), img = { array: Uint8Array.of(k) };
        const ready = () => reply({ id: q.id, out: [{ data: { bodyC: img, headC: img, bodyN: img, headN: img, hair: img } }] });
        if (k === 0) firstReply = ready; else ready();
        return;
      }
      if (q.job === 'photos') {
        const out = Object.fromEntries(Object.keys(PHOTOS).map(k => [k, { preview: k }]));
        reply({ id: q.id, out }); return;
      }
      loads++; reply({ id: q.id, out: failure === 'missing' && q.name === 'naip_bay.avif' ? null : { width: 256 } }); return;
    }
    if (this.kind === 'pictures.worker.js') {
      const { bytes, job } = structuredClone(q, { transfer });
      if (failure === 'cpu') queueMicrotask(() => this.onerror({ message: 'decode error' }));
      else reply({ job, levels: [bytes] });
      return;
    }
    if (failure === 'send') throw new Error('send failed');
    if (this.kind === 'photos.card.js') {
      if (q.bitmap) { q.bitmap.width = 0; this.map = (this.map ?? 0) + 1; } // transferred
      if (failure === 'stalled') return;
      if (failure === 'next' && q.next) throw new Error('failed tile');
      if (failure === 'crash') queueMicrotask(() => this.onerror({ message: failure }));
      else if (failure === 'reply' || failure === 'partial' && this.map === 2) reply({ error: 'bad tile' });
      else reply({ last: !!q.next, parts: [] });
      return;
    }
    this.responses.push(structuredClone(q, { transfer }));
    if (failure === 'hold' || failure === 'stalled') return;
    if (failure === 'crash') {
      if (this.responses.length === 2) queueMicrotask(() => this.dispatchEvent(new Event('messageerror')));
    } else reply({ job: q.job, ...(failure === 'reply' ? { error: 'bad layer' } : { levels: [this.responses.at(-1).list[0]] }) });
  }
}

const slots = name => [...own].filter(w => w.kind === name);
async function fallback(p) {
  const rows = [];
  while (p.up.length) { rows.push(...p.up.splice(0)); p.feed(); await tick(); }
  return rows;
}

async function people(mode) {
  failure = mode;
  const p = new Pictures({ r: { getContext: () => ({ getExtension() {} }) } }), target = { info: { kind: 'rgb', block: true } };
  p.rush = true;
  const list = Array.from({ length: 25 }, (_, i) => Uint8Array.of(i));
  const work = p.fill(target, 12, list);
  await tick();
  if (mode === 'silent' || mode === 'stalled') { assert.equal(p.jobs.size, 2); alarm(30000); await tick(); }
  const rows = await fallback(p);
  assert.equal(rows.length, 25);
  for (const r of rows) { assert.equal(r.levels[0][0], r.z - 12); r.ok(); }
  await work;
  assert.equal(p.jobs.size, 0);
  assert.equal(p.queue.length, 0);
  alarm(5000);
  assert.equal(slots('pictures.card.js').length, 0);
  failure = 'none'; p.rush = true;
  const retry = p.put(target, 0, list[0]);
  await tick();
  assert.equal(slots('pictures.card.js').length, 1);
  p.up.shift().ok(); await retry;
  failure = 'hold';
  const active = p.put(target, 0, list[0]);
  await tick(); alarm(5000);
  const next = slots('pictures.card.js')[0], sent = next.responses.at(-1);
  assert.equal(p.jobs.size, 1);
  next.onmessage({ data: { job: sent.job, levels: sent.list } });
  p.up.shift().ok(); await active;
  assert.equal(p.jobs.size, 0);
  alarm(5000);
  assert.equal(slots('pictures.card.js').length, 0);
  failure = 'cpu'; p.rush = false;
  await assert.rejects(p.put(target, 0, list[0]), /decode error/);
  assert.equal(p.jobs.size, 0);
  assert.ok(p.pool.every(w => own.has(w) && !w.busy));
  failure = 'none';
  const recovered = p.put(target, 0, list[1]);
  await tick(); p.up.shift().ok(); await recovered;
  for (const w of p.pool) w.terminate();
}

// A first sheet writes every layer of the smaller levels at once. A
// partial block there first makes some drivers upload each layer separately.
async function openingSheet(kind, compressed) {
  const writes = [], write = (_, level, x, y, z, w, h, n) => writes.push([level, w, n]);
  const gl = {
    getExtension(name) { return compressed && name.includes('compression') ? {} : null; },
    createTexture() { return {}; }, texStorage3D() {}, texParameteri() {}, pixelStorei() {},
    compressedTexSubImage3D: write, texSubImage3D: write
  };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  const array = pic.array(16, 3, kind, 4);
  assert.deepEqual(writes.map(a => a[0]), compressed ? [1, 0] : [4, 3, 2, 1, 0]);
  writes.length = 0;
  const levels = [4, 2, 1].map(w => new Uint8Array(3 * (compressed ? 16 : w * w * 4)));
  const done = pic.hand(array, 0, 3, job => pic.got({ job, size: 4, levels }));
  pic.flush(true); await done;
  assert.deepEqual(writes, [[2, 4, 3], [3, 2, 3], [4, 1, 3]]);
  writes.length = 0;
  pic.array(16, 3, kind); // individual layers may arrive in any order
  assert.deepEqual(writes.map(a => a[0]), [4, 3, 2, 1, 0]);
}

// A large texture may be bound by the character material before any
// detail has arrived. It should still refer to its small counterpart.
async function detailGroups(compressed) {
  const created = [], touched = [];
  const gl = {
    getExtension(name) { return compressed && name.includes('compression') ? {} : null; },
    createTexture() { return {}; }, texParameteri() {}, pixelStorei() {},
    texStorage3D(target, levels, format, w, h, n) { created.push([w, n]); },
    compressedTexSubImage3D(t, l) { touched.push(l); }, texSubImage3D(t, l) { touched.push(l); }
  };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  const small = { C: pic.array(512, 3, 'rgba'), N: pic.array(512, 4, 'xy') };
  const { groups, H } = details(pic, small);
  assert.equal(H.info.layers, 14);
  assert.equal(created.length, 2);
  let end = 0;
  for (const group of groups) {
    assert.equal(group.first, end);
    assert.equal(group.C.info.layers, group.N.info.layers);
    end += group.C.info.layers / 2; assert.equal(group.end, end);
    for (const k of ['C', 'N']) assert.equal(group[k].sourceTexture, small[k].sourceTexture);
    pic.approach(group, H); pic.approach(group, H);
    for (let i = 0; i < 30 && pic.opening.length; i++) {
      touched.length = 0; pic.flush();
      assert(touched.length <= 3);
      for (const k of ['C', 'N']) {
        const a = group[k];
        assert.equal(a.sourceTexture, a.info.next == null ? a.info.t : small[k].sourceTexture);
      }
    }
    assert.equal(pic.opening.length, 0);
  }
  assert.equal(end, 14);
  assert.equal(created.length, 3 + 2 * groups.length);
  assert.equal(H.sourceTexture, H.info.t);
  const late = pic.array(2048, 2, 'rgb', 0, small.C);
  const done = pic.hand(late, 0, 1, job => pic.got({ job, size: 4, levels: [new Uint8Array(compressed ? 16 : 64)] }));
  pic.flush(true); await done;
  assert.equal(late.sourceTexture, late.info.t);
}

// A small mip may precede a band of large rows. Finish a layer once,
// without making a half-complete picture available or clearing it again.
async function bands(stop) {
  const rows = new Uint16Array(12);
  let count = 0;
  const gl = {
    getExtension(name) { return name.includes('compression') ? {} : null; },
    createTexture() { return {}; }, texParameteri() {}, texStorage3D() {}, pixelStorei() {},
    compressedTexSubImage3D(t, l, x, y, z, w, h, n, f, part) {
      count++;
      if (!part[0]) { assert.equal(rows[l], 0); return; } // preliminary block
      assert.equal(part[0], l + 1); assert.equal(w, 2048 >> l);
      assert.equal(y, rows[l]); assert.equal(part.byteOffset, y * w);
      rows[l] += h;
    }
  };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  const small = { sourceTexture: {} }, a = pic.array(2048, 4, 'rgb', 0, small);
  pic.opening = [a];
  const levels = Array.from(rows, (_, l) => new Uint8Array(Math.max(4, 2048 >> l) ** 2).fill(l + 1));
  const done = pic.hand(a, 0, 1, job => pic.got({ job, size: 2048, levels }));
  for (let i = 0; pic.busy; i++) {
    assert(i < 8); assert.equal(a.sourceTexture, small.sourceTexture);
    count = 0; pic.flush(i === stop);
    if (i === stop) assert.equal(pic.busy, 0); else assert(count <= 4);
  }
  await done; pic.flush(true);
  assert.equal(a.sourceTexture, a.info.t);
  assert.deepEqual(Array.from(rows), Array.from(rows, (_, l) => 2048 >> l));
}

// The first close-up may arrive while hundreds of smaller layers are
// waiting. Keep the older upload moving and let that person through.
async function pending(mode) {
  failure = 'hold';
  const out = [], detail = [], gl = { getExtension() {}, pixelStorei() {}, compressedTexSubImage3D(...a) { out.push(a[4]); if (a[4] === 9) detail.push([a[3], a[6]]); } };
  const p = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  p.rush = true;
  const start = (id, size) => p.put({ info: { size, kind: 'rgb', block: true } }, id, Uint8Array.of(id), id === 9);
  const batch = Array.from({ length: 9 }, (_, i) => start(i, 512));
  await tick();
  const card = slots('pictures.card.js')[0];
  assert.equal(card.responses.length, 4);
  const answer = i => {
    const { job, list } = card.responses[i], size = list[0][0] >= 9 ? 1024 : 512;
    card.onmessage({ data: { job, size, levels: [new Uint8Array(size * size)] } });
  };
  batch.push(start(9, 1024));
  await tick();
  assert.equal(card.responses.length, 5);
  if (mode === 'fail') {
    alarm(30000); await tick();
    const rows = await fallback(p); assert.equal(rows.length, 10);
    for (const row of rows) { assert.equal(row.levels[0][0], row.z); row.ok(); }
  } else {
    answer(0); assert.equal(card.responses[4].list[0][0], 9);
    for (const i of [1, 2, 3, 4]) answer(i);
    assert.equal(card.responses.length, 5);
    batch.push(start(10, 1024)); await tick();
    assert.equal(card.responses.length, 5);
    alarm(5000); alarm(30000); assert.ok(own.has(card));
    p.flush(false);
    assert.deepEqual(out, [0, 9]);
    p.flush(true);
    assert.equal(card.responses.length, 9);
    for (const i of [5, 6, 7, 8]) answer(i);
    assert.equal(card.responses.length, 9);
    p.flush(true); answer(9); answer(10); p.flush(true);
    assert.deepEqual(out, [0, 9, 9, 1, 2, 3, 4, 5, 6, 7, 8, 10]);
    assert.deepEqual(detail, [[0, 1016], [1016, 8]]);
    alarm(5000);
  }
  assert.equal(p.busy, 0); await Promise.all(batch);
  assert.equal(slots('pictures.card.js').length, 0);
  for (const w of p.pool) w.terminate();
}

// Even when the leading fetch or one of its replies is the last to
// arrive, only that outfit can pass the waiting ordinary batches.
async function overlap(count) {
  failure = 'hold';
  const make = size => ({ info: { size, block: true, kind: 'rgb' } });
  const gl = { getExtension() {}, compressedTexSubImage3D() {}, pixelStorei() {} };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  const group = { first: 0, end: count, C: make(2048), N: make(2048), started: true };
  const L = { pic, big: { groups: [group], H: make(1024) }, rush: true, slots: Array.from({ length: count }, () => ({ k: -1 })), items: Array.from({ length: count }, (_, id) => ({ id })) };
  pic.rush = true;
  const ordinary = Array.from({ length: 9 }, (_, i) => pic.put(make(512), i, Uint8Array.of(255)));
  for (let i = 0; i < count; i++) closeUp(L, i, 1, true);
  await tick();
  const card = slots('pictures.card.js')[0], sent = card.responses;
  assert.equal(sent.length, 4);
  firstReply(); firstReply = null; await tick();
  assert.equal(sent.length, 9);
  assert.deepEqual(sent.slice(4).map(q => q.list[0][0]), [0, 0, 0, 0, 0]);
  const answer = ({ job }) => card.onmessage({ data: { job, size: pic.jobs.get(job).array.info.size, levels: [new Uint8Array(16)] } });
  let cursor = 0;
  while (cursor < sent.length) {
    const limit = sent.length;
    assert(limit - cursor <= (cursor ? 3 : 9));
    while (cursor < limit) { if (cursor !== 8) answer(sent[cursor]); cursor++; }
    pic.flush(true); await tick();
  }
  assert.equal(sent.length, 9 + 5 * count);
  assert(sent.slice(9, 14).every(q => q.list[0][0] === 255));
  assert.equal(pic.busy, 1); assert(L.slots[0].busy);
  answer(sent[8]); pic.flush(true); await tick();
  assert(L.slots.every(s => !s.busy && s.t0 !== undefined));
  assert.equal(pic.busy, 0); await Promise.all(ordinary);
  alarm(5000); alarm(8000);
}

async function frame(populated) {
  const calls = [], gl = { getExtension() {}, pixelStorei() {}, compressedTexSubImage3D() { calls.push('upload'); } };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } });
  const done = pic.hand({ info: { size: 4, block: true } }, 0, 1, job => pic.got({ job, size: 4, levels: [new Uint8Array(16)] }));
  const draw = { L: { pic }, engine: {}, list: populated ? [{}] : [], deform() { calls.push('draw'); } };
  FolkDraw.prototype.flush.call(draw);
  assert.deepEqual(calls, populated ? ['upload', 'draw'] : ['upload']);
  assert.equal(pic.busy, 0); await done;
}

async function maps(mode) {
  failure = mode; loads = 0;
  let plain = 0, disposed = 0, done = false;
  const entries = Object.keys(naip).filter(k => k.startsWith('t'));
  const released = new Set(), made = [];
  const gl = {
    getExtension(k) { if (mode !== 'plain' && k.includes('bptc')) return { COMPRESSED_SRGB_ALPHA_BPTC_UNORM_EXT: 1 }; },
    createTexture() { return {}; }, texParameteri() {}, compressedTexSubImage2D() {},
    texStorage2D(t, size, format, w, h) {
      made.push([w, h]);
      if ((mode === 'early' && made.length === 1) || (mode === 'late' && made.length === 2)) throw new Error('allocation');
    },
    deleteTexture(t) { assert.ok(!released.has(t)); released.add(t); }
  };
  const photos = new Photos({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {}, pixelStorei() {} } } }, b => {
    if (!b.preview) { assert.equal(b.width, 256); plain++; }
    return { preview: b.preview, dispose() { disposed++; } };
  });
  await photos.opened;
  assert.deepEqual(made, mode === 'plain' ? [] : [PHOTOS.city]);
  for (const k of entries) assert.equal(naip[k].value.preview, k.slice(1).toLowerCase());
  const wait = photos.sharpen().then(() => { done = true; });
  for (let n = 0; !done && n < 20; n++) {
    await tick();
    if (photos.queue.length) assert.ok(![...timers.values()].some(q => q.ms === 30000));
    if (mode === 'silent' || mode === 'stalled') alarm(30000);
    photos.flush(8);
  }
  assert.ok(done, mode); await wait;
  assert.equal(loads, entries.length + +['next', 'crash', 'reply', 'partial', 'stalled'].includes(mode));
  const visible = entries.length - +(mode === 'missing');
  assert.equal(plain, mode === 'none' || mode === 'missing' ? 0 : entries.length - +(mode === 'partial'));
  assert.equal(released.size, made.length - Object.keys(photos.room).length);
  assert.equal(Object.keys(photos.room).length, visible - plain);
  for (const k of entries) {
    const name = k.slice(1).toLowerCase(), t = photos.room[name];
    if (t) { assert.equal(t, naip[k].value.sourceTexture); assert.ok(!released.has(t)); }
  }
  if (mode === 'missing') assert.equal(naip.tBay.value.preview, 'bay');
  assert.equal(disposed, visible);
  assert.equal(photos.queue.length, 0);
  assert.equal(slots('photos.card.js').length, 0);
  alarm(8000);
}

const saved = { Worker: globalThis.Worker, setTimeout, clearTimeout };
try {
  globalThis.Worker = Helper;
  globalThis.setTimeout = (f, ms) => { const id = {}; timers.set(id, { f, ms }); return id; };
  globalThis.clearTimeout = id => timers.delete(id);
  for (const mode of ['construction', 'unsupported', 'startup', 'silent', 'stalled', 'crash', 'send', 'reply']) {
    await people(mode); await maps(mode);
  }
  await maps('early'); await maps('late'); await maps('next'); await maps('partial'); await maps('plain'); await maps('missing'); await maps('none');
  for (const kind of ['rgba', 'xy']) for (const block of [false, true]) await openingSheet(kind, block);
  for (const block of [false, true]) await detailGroups(block);
  for (const stop of [-1, 0, 2]) await bands(stop);
  await pending('fail'); await pending('ok');
  for (const n of [2, 6, 14]) await overlap(n);
  await frame(false); await frame(true);
  assert.equal(own.size, 0); assert.equal(timers.size, 0);
} finally {
  Object.assign(globalThis, saved);
  for (const w of own) w.terminate();
}
console.log('Picture workers release failed jobs, recover their source images and accept retries.');
