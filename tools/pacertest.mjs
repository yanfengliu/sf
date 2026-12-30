// Replay display callbacks and a measured workload. These are scheduling
// decisions, independent of how fast a particular GPU actually draws.
import assert from 'node:assert/strict';
import { Pacer } from '../src/app/pacer.js';

// A queued callback may predate registration. Each skipped refresh
// contributes its time to the next displayed picture exactly once.
const fresh = () => new Pacer({ r: { getContext: () => ({ getExtension: () => null }) } });
for (const hz of [60, 120, 240]) {
  const p = fresh(), start = p.drawn, period = 1000 / hz;
  assert.equal(p.advance(start - 1), 0);
  assert.equal(p.advance(start), 0);
  let elapsed = 0, now = start;
  for (let i = 0; i < hz * 5; i++) {
    const jitter = i ? (i % 5 - 2) * .02 : 0;
    now += period * (i && i % 17 === 0 ? 2 : 1) + jitter;
    const dt = p.advance(now);
    if (!i) assert.ok(Math.abs(dt - 1 / hz) < 1e-9);
    if (dt) {
      elapsed += dt;
      assert.ok(Math.abs(elapsed * 1000 - (now - start)) < 1e-6);
    }
    assert.equal(p.advance(now), 0);
    assert.equal(p.advance(now - .5), 0);
  }
  // Long suspension is bounded once. The next picture resumes normally.
  assert.equal(p.advance(now + 20000), .1);
  assert.ok(Math.abs(p.advance(now + 20000 + 1000 / 60) - 1 / 60) < 1e-9);
}
for (const delay of [25, 90, 180, 5000]) {
  const p = fresh();
  assert.ok(Math.abs(p.advance(p.drawn + delay) - Math.min(.1, delay / 1000)) < 1e-9);
}

function screen(hz, compute, cpu = 1) {
  let measured;
  const gl = {
    getExtension: () => compute ? {} : null,
    QUERY_RESULT_AVAILABLE: 1, QUERY_RESULT: 2, createQuery: () => ({}),
    beginQuery() {}, endQuery() {}, getParameter: () => false,
    getQueryParameter: (q, key) => key === 1 || measured * 1e6
  };
  const e = { r: { getContext: () => gl }, scale: 1, resize() {} };
  const p = new Pacer(e);
  let now = p.drawn, start = 0;
  function frame(d = 1000 / hz, cost = compute) {
    now += d;
    if (!p.advance(now)) return false;
    measured = cost * (.4 + .6 * e.scale ** 2);
    p.begin();
    p.cpu = cpu; p.t0 = performance.now() - cpu;
    p.end(now);
    return true;
  }
  for (let n = 0; n < 32 * hz; n++) {
    const d = 1000 / hz * (n && n % 137 === 0 ? 2 : 1);
    frame(d + (n % 3 - 1) * .016);
  }
  const every = p.every;
  for (let n = 1; n <= hz; n++) if (frame()) {
    if (start) assert.equal(n - start, every);
    start = n;
  }
  assert.ok(start && Math.abs(p.refresh - 1000 / hz) < .03);
  assert.ok(p.list.length <= 48 && p.deltas.length <= 90);
  return { p, frame };
}

for (const hz of [60, 120, 240]) {
  for (const load of [2, 6, 16]) {
    const { p } = screen(hz, load);
    assert.equal(p.every, load === 2 ? 1 : load === 6 ? Math.max(1, hz / 120) : hz / 60);
    if (load < 16) assert.equal(p.e.scale, 1);
    else assert.ok(p.e.scale >= .75 && p.e.scale < 1);
    console.log(hz, 'Hz,', load, 'ms native cost, divisor', p.every, 'scale', p.e.scale);
  }
}
assert.equal(screen(240, 10).p.every, 3); // 80 Hz
assert.equal(screen(120, 2, 10).p.every, 2); // CPU limit
assert.equal(screen(240, 0, 5).p.every, 2); // no timer extension
const reduced = screen(60, 22).p;
assert.equal(reduced.every, 1);
assert.ok(reduced.e.scale >= .55 && reduced.e.scale < 1);
const { p, frame } = screen(240, 16);
for (let i = 0; i < 12; i++) frame(1000 / 60);
assert.equal(p.every, 1);
for (let i = 0; i < 1280; i++) frame(1000 / 120);
assert.equal(p.every, 2);
for (let i = 0; i < 800; i++) frame(1000 / 120, 1.8);
assert.equal(p.every, 1);

// Drop callbacks inside a drawing interval. The next picture should
// still arrive at its usual time, including after switching screens.
for (const [hz, ms] of [[60, 16], [120, 16], [240, 6], [240, 10], [240, 16]]) {
  const { p, frame } = screen(hz, ms);
  const period = 1000 / hz, n = p.every;
  for (let i = 0; i <= n; i++) if (frame()) break;
  for (let lost = 0; lost < n; lost++) {
    for (let i = 0; i < n - lost - 1; i++) assert.equal(frame(), false);
    assert.equal(frame(period * (lost + 1) - .04), true);
    assert.equal(frame(period * (lost + 1) + .04), lost === n - 1);
    for (let i = lost + 1; i < n; i++) assert.equal(frame(), i === n - 1);
  }
  assert.equal(frame(800), true);
  for (let i = 1; i <= n; i++) assert.equal(frame(), i === n);
}

// Hold a 60 fps drawing rhythm while the browser drops intermediate
// callbacks. Each value counts refreshes. The game
// should keep drawing evenly after a stretch of double or triple intervals.
const patterns = [
  [120, [2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 2]],
  [240, [4, 3, 1, 4, 2, 2, 4, 3, 1, 4, 4, 4, 4, 4]],
  [240, [4, 2, 2, 4, 3, 1, 4, 4, 4, 2, 2, 4, 4, 4]]
];
for (const [hz, gaps] of patterns) {
  const n = hz / 60, period = 1000 / hz, { p, frame } = screen(hz, 16);
  for (let j = 0; j < n; j++) if (frame()) break;
  let elapsed = 0;
  for (let i = 0; i < 1200; i++) {
    const step = gaps[i % gaps.length];
    elapsed += step;
    assert.equal(frame(step * period + (i % 3 - 1) * .036), elapsed % n === 0);
    assert.equal(p.every, n);
    assert.ok(Math.abs(p.refresh - period) < .1);
  }
}

// Occasional short callbacks alone do not prove a faster screen.
for (const hz of [60, 120, 240]) {
  const period = 1000 / hz, { p, frame } = screen(hz, 16);
  for (let i = 0; i < 360; i++) {
    frame(period * (i % 39 === 0 ? .6 : i % 39 === 1 ? 1.4 : 1));
    assert.ok(Math.abs(p.refresh - period) < .1);
  }
}

// A busy turn can leave no consecutive refreshes in the history.
// Then a quiet street can immediately start delivering all of them.
for (const hz of [120, 240]) {
  const { p, frame } = screen(hz, 16);
  const period = 1000 / hz, n = hz / 60;
  for (let i = 0; i < n; i++) if (frame()) break;
  for (let i = 0; i < 300; i++) {
    assert.equal(frame(period * (n + i % 3)), true);
    assert.ok(Math.abs(p.refresh - period) < .1);
  }
  for (let i = 0; i < 40; i++) assert.equal(frame(1000 / 60), true);
  for (let i = 1; i <= 300; i++) assert.equal(frame(), i % n === 0);
}

// Common fractional rates and millisecond timestamp rounding. Alternate
// between displays without changing how fast a frame can be drawn.
for (const factor of [1, 1.001]) {
  const { p, frame } = screen(60, 16);
  let time = 0;
  for (const hz of [120, 240, 120, 60, 240, 60]) {
    const period = factor * 1000 / hz, n = hz / 60;
    let pictures = 0;
    for (let i = 0; i < 720; i++) {
      const last = Math.round(time);
      time += period;
      if (frame(Math.round(time) - last)) pictures++;
    }
    assert.equal(p.every, n);
    assert.ok(Math.abs(pictures - 720 / n) <= 1, hz + ' Hz drew ' + pictures);
  }
}

// A burst of very short callbacks can make the screen appear faster.
// The tab then falls back to single, slightly uneven ~60 Hz callbacks.
// Missing one of those means more than 30 ms between pictures.
for (const hz of [120, 240, 360, 1000 / 2.4]) {
  const { frame } = screen(hz, 16);
  const gaps = [15.35, 17.87, 16.25, 17.2, 15.75, 17.4];
  for (let i = 0; i < 240; i++) assert(frame(gaps[i % gaps.length]), hz + ' missed ' + i);
}
