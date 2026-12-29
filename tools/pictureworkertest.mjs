// node tools/pictureworkertest.mjs
import assert from 'node:assert/strict';
import { details } from '../src/world/assets/folk/cast.js';
import { Pictures } from '../src/world/assets/folk/pictures.js';
import { FolkDraw } from '../src/world/assets/folk/draw.js';
import { Photos } from '../src/world/photos.js';
import { naip } from '../src/world/city.js';

const own = new Set(), timers = new Map(), tick = () => new Promise(ok => setImmediate(ok));
const alarm = ms => { for (const [id, t] of timers) if (t.ms === ms) { timers.delete(id); t.f(); } };
let failure, loads;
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
      loads++; reply({ id: q.id, out: { width: 256 } }); return;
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
async function people(mode) {
  failure = mode;
  const p = new Pictures({ r: { getContext: () => ({ getExtension() {} }) } }), target = { info: { kind: 'rgb', block: true } };
  p.rush = true;
  const list = Array.from({ length: 25 }, (_, i) => Uint8Array.of(i));
  const work = p.fill(target, 12, list);
  await tick();
  if (mode === 'silent' || mode === 'stalled') { assert.equal(p.jobs.size, 2); alarm(30000); await tick(); }
  const rows = p.up.splice(0);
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
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {} } } });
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
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {} } } });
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
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {} } } });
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

async function frame(populated) {
  const calls = [], gl = { getExtension() {}, pixelStorei() {}, compressedTexSubImage3D() { calls.push('upload'); } };
  const pic = new Pictures({ r: { getContext: () => gl, state: { activeTexture() {}, bindTexture() {}, unbindTexture() {} } } });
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
  for (const k of entries) naip[k].value = { dispose() { disposed++; } };
  const released = [], room = Object.fromEntries(entries.map(k => [k.slice(1).toLowerCase(), k]));
  const photos = Object.assign(Object.create(Photos.prototype), {
    queue: [], F: 1, room, gl: { deleteTexture(t) { assert.ok(!released.includes(t)); released.push(t); } }, r: { state: { activeTexture() {}, bindTexture() {}, unbindTexture() {} } },
    plain(b) { assert.equal(b.width, 256); plain++; return {}; },
  });
  const wait = photos.all().then(() => { done = true; });
  for (let n = 0; !done && n < 20; n++) {
    await tick();
    if (photos.queue.length) assert.ok(![...timers.values()].some(q => q.ms === 30000));
    if (mode === 'silent' || mode === 'stalled') alarm(30000);
    photos.flush(8);
  }
  assert.ok(done, mode); await wait;
  assert.equal(loads, entries.length + +['next', 'crash', 'reply', 'partial', 'stalled'].includes(mode));
  assert.equal(plain, mode === 'none' ? 0 : entries.length - +(mode === 'partial'));
  assert.equal(released.length, plain);
  assert.equal(Object.keys(room).length, entries.length - plain);
  if (mode === 'partial') {
    assert.equal(room.hero, naip.tHero.value.sourceTexture);
    assert.ok(!released.includes(room.hero));
  }
  assert.equal(disposed, entries.length);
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
  await maps('next'); await maps('partial'); await maps('none');
  for (const kind of ['rgba', 'xy']) for (const block of [false, true]) await openingSheet(kind, block);
  for (const block of [false, true]) await detailGroups(block);
  for (const stop of [-1, 0, 2]) await bands(stop);
  await frame(false); await frame(true);
  assert.equal(own.size, 0); assert.equal(timers.size, 0);
} finally {
  Object.assign(globalThis, saved);
  for (const w of own) w.terminate();
}
console.log('Picture workers release failed jobs, recover their source images and accept retries.');
