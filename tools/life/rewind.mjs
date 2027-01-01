// Replay the real walking worker with local E2 pages. Run as a standalone
// Node script. Leave buses and cars out of this small clock and cache check.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';

const site = new URL('http://local.invalid/'), here = { x: -5124.9, z: -1351.99 }, H = 3600;
const world = new URL('../../public/world/', import.meta.url);
const info = JSON.parse(fs.readFileSync(new URL('life/about.json', world)));
const pages = new Map();
let epoch = 0, frame, answer, delayed;
for (const day of [179, 190]) info.days[day] = { sheets: ['E2'] };

async function local(file) {
  const url = new URL(file, site);
  assert.ok(url.origin === site.origin && url.pathname.startsWith('/world/'));
  const key = url.pathname.slice('/world/'.length);
  if (key === 'life/about.json') return new Response(JSON.stringify(info));
  if (key.startsWith('life/E2/')) pages.set(key, (pages.get(key) ?? 0) + 1);
  if (key === delayed?.key) await delayed.gate;
  const path = new URL(key, world);
  return fs.existsSync(path) ? new Response(fs.readFileSync(path)) : new Response(null, { status: 404 });
}

const send = data => globalThis.onmessage({ data });
const page = (day, T) => 'life/E2/' + day + '/' + Math.floor(T / H) + '.bin';
const count = (day, T) => pages.get(page(day, T)) ?? 0;
const jump = (day, T) => send({ jump: { ...here, day, T, epoch: ++epoch, off: 0 } });
async function settled(T) {
  for (let i = 0; i < 1000; i++) {
    frame = null;
    await send({ at: { ...here, T } });
    if (!frame.waiting) return;
    await wait(5);
  }
  assert.fail('walking pages still loading');
}
async function ask(q) {
  answer = null;
  await send({ ask: 1, ...q });
  return answer;
}
async function seen() {
  const { near } = await ask({ near: [here.x, here.z, 90] });
  assert.ok(near.length);
  const p = near[0], { where } = await ask({ where: p.id });
  assert.ok(p.slot >= 0 && where.slot === p.slot);
  const { tell } = await ask({ tell: p.id });
  assert.ok(tell.id === p.id && tell.who && tell.day.length);
  return near;
}

async function check(day, t) {
  const later = t + 3 * H;
  await jump(day, later);
  await settled(later);
  const clean = await seen();
  for (const T of [t + 2 * H, t + H, t]) {
    await jump(day, T);
    await settled(T);
    assert.equal(count(day, T), 1);
  }
  for (const T of [t + H, t]) {
    await jump(day, T);
    await seen(); // card and follow before another tick or any new page
    assert.equal(count(day, T), 1);
  }
  await jump(day, later);
  await settled(later);
  assert.equal(count(day, later), 2);
  const returned = await seen();
  // Slots can change after a jump, the people and positions must match.
  assert.ok(clean.length === returned.length && clean.every(({ id, x, z }, i) =>
    id === returned[i].id && x === returned[i].x && z === returned[i].z));

  const late = t + 4 * H;
  let release;
  delayed = { key: page(day, late), gate: new Promise(resolve => { release = resolve; }) };
  try {
    await jump(day, late);
    assert.equal(count(day, late), 1);
    await jump(day, later);
    await seen();
  } finally {
    release();
    delayed = null;
  }
  await settled(later);
  await jump(day, late);
  await settled(late);
  assert.equal(count(day, late), 2); // stale completion did not re-enter

  const edge = (Math.floor(t / H) + 1) * H;
  await jump(day, edge - 2);
  await settled(edge - 2);
  const before = await seen(), fetched = count(day, edge);
  for (let i = -9; i <= 2; i++) await settled(edge + i / 5);
  const after = await seen();
  assert.ok(fetched && count(day, edge) === fetched);
  assert.ok(before.some(p => after.some(q => p.id === q.id && p.slot === q.slot)));
}

// The page reads the helper's answers a few at a time. One that was still waiting when a film turned the clock back keeps nobody
// there until the old clock's moment comes round again. While the clock goes on they stay as long as they are meant to.
{
  const { dropLeaving, leave } = await import('../../src/world/life/residents.js');
  const F = { top: 3, clock: 1000, on: [1, 1, 1], a1: [1031, 1e300, 1e300], go(s, t) { if (this.on[s]) this.a1[s] = t; } };
  const waiting = { zero: 100, go: [1, 131, 2, 99.5] };
  dropLeaving(F, F.clock); leave(F, waiting, 1000, true, F.clock);
  assert.ok(F.a1.every(t => t < F.clock), 'somebody stays by the old clock: ' + F.a1);
  F.a1.fill(1e300); leave(F, waiting, 1000, false, F.clock);
  assert.deepEqual(F.a1.slice(1), [1031, 999.5]);
}

const keys = ['location', 'fetch', 'onmessage', 'postMessage'];
const previous = keys.map(key => Object.getOwnPropertyDescriptor(globalThis, key));
try {
  globalThis.location = site;
  globalThis.fetch = local;
  globalThis.onmessage = null;
  globalThis.postMessage = m => { if (m.ask) answer = m; else if (m.pieces) frame = m; };
  await import('../../src/world/life/near.worker.js');
  await send({ open: { reach: 90, most: 9000 } });
  await check(179, 9.5 * H);
  await check(190, 10.5 * H);
  console.log('Both days passed, including repeat jumps, cold return, late pages, hourly handoff, cards and follow.');
} finally {
  for (const [i, key] of keys.entries()) {
    if (previous[i]) Object.defineProperty(globalThis, key, previous[i]);
    else delete globalThis[key];
  }
}
