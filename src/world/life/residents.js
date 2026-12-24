// The residents, commuters and visitors on the page: everybody who is out near the camera, from the simulated day (src/life), on their way or where they stay, on foot or at the wheel.
// The helper (near.worker.js) works out who goes where in the next seconds, Distant draws those on foot, Rolling the cars. Turning the clock or the calendar dissolves one crowd into the next.
//   const R = await residents(sf, engine, crowd, foot);   R.update(dt, clock);   R.find(point) → card      foot(x, z): the ground under a foot
import { Distant } from './distant.js';
import { M, PIECE } from './styles.js';

const BEAT = 0.2, MOST = 1400, HOUR = 3600, DAY = 86400; // seconds between questions to the helper; pieces taken in per frame
// The day whose people stand in for a date: every working day is the Tuesday, every free one the Saturday, as far as they have been worked out.
function dayFor(days, day, off) { const have = Object.keys(days).map(Number), pick = off ? [190, 176, 179] : [179, 180, 190]; return have.includes(day) ? day : pick.find(d => have.includes(d)) ?? have[0]; }
const weekday = day => (day + 5) % 7; // 0 Sunday; January 1 is a Saturday here

export async function residents(sf, engine, crowd, foot) {
  const W = new Worker(new URL('./near.worker.js', import.meta.url), { type: 'module' }), F = new Distant(engine, crowd, { ground: foot }), who = new Map(), epochs = new Map(), queue = [], asked = new Map(), C = sf.dress?.traffic?.roll, rails = sf.dress?.traffic?.cable, hyp = Math.hypot; let about = null, epoch = 0, base = null, last = -9, turned = -9, seen = [null, null], read = 0, number = 0; const cost = { pieces: 0, ms: 0 };
  const signals = () => { const P = sf.dress?.things?.signals?.plan; if (!P) return null; const L = P.list; return { at: Float32Array.from(L.flatMap(c => [c.x, c.z])), d: Float32Array.from(L.flatMap(c => c.d)), round: Float32Array.from(L, c => c.round), a: Float32Array.from(L, c => c.slot[0]), b: Float32Array.from(L, c => c.slot[1]), ahead: Float32Array.from(L, c => c.ahead), from: Float32Array.from(L, c => c.from) }; };
  W.onmessage = ({ data: m }) => { if (m.about) { about = m.about; return; } if (m.ask !== undefined) { asked.get(m.ask)?.(m.near ?? m.tell ?? null); asked.delete(m.ask); return; } if (m.cars) { if (m.epoch === epoch) C?.take(m.cars, epochs.get(epoch)); return; } queue.push(m); }; W.onerror = e => console.error('[sf] life helper', e.message);
  W.postMessage({ open: { reach: 1100, most: 9000, cars: 800, lights: signals() } });
  // Where the camera looks: nobody comes or goes there while one could see it. Looking down one sees all around.
  const look = () => { const e = engine.camera.matrixWorld.elements, h = hyp(e[8], e[10]); return h < 0.45 ? null : { x: -e[8] / h, z: -e[10] / h, wide: Math.cos(Math.min(3.1, Math.atan(1 / engine.camera.projectionMatrix.elements[0]) / h + 0.12)) }; }, at = clock => { const c = engine.camera.position; W.postMessage({ at: { T: base.T + clock - base.clock, x: c.x, z: c.z, look: look(), rails: rails?.rails() ?? [] } }); };
  // From the page's hour to seconds after four in the morning, and the day that began then.
  const moment = () => { const h = sf.time ?? 10.4, day = sf.day ?? 179, early = h < 4; return { T: ((h + 20) % 24) * HOUR, day: early ? day - 1 : day }; };
  const jump = clock => { const { T, day } = moment(), wd = weekday(day), d = dayFor(about.days, day, wd === 0 || wd === 6 || day === 185); if (d === undefined) return; const cam = engine.camera.position; base = { T, clock, day: d }; epochs.set(++epoch, clock); if (epochs.size > 6) epochs.delete(epoch - 6); W.postMessage({ jump: { day: d, T, x: cam.x, z: cam.z, off: clock - T, epoch } }); C?.away(clock); last = clock; };
  // Heights: the helper knows the sills of doors, the ground is known here. A number below -9000 hides how far up to the sill somebody is.
  const level = (y, x, z) => { if (y === y && y > -9000) return y; const g = foot(x, z); if (y !== y) return g; const n = Math.round(-y - 10000), w = Math.floor(n / 1000), sill = n - w * 1000 - 100; return g + (sill - g) * w / 999; };
  function take(m, most) { // returns how many pieces are left
    const t0 = epochs.get(m.epoch); if (t0 === undefined) return 0; const P = m.pieces; if (!read) { for (let i = 0; i < m.come.length; i += 5) { const [slot, id, body, tall, t] = m.come.subarray(i, i + 5); F.come(slot, about.bodies ? crowd.A.by[about.bodies[body]].k : body, tall / 300 + 0.4, t - m.zero + t0); who.set(slot, id); } }
    const end = Math.min(m.n, read + most); for (let i = read; i < end; i++) { const o = i * PIECE, slot = P[o], x0 = P[o + 2], z0 = P[o + 3], x1 = P[o + 6], z1 = P[o + 7], near = Math.abs(F.ex[slot] - x0) < 0.04 && Math.abs(F.ez[slot] - z0) < 0.04, y0 = near && F.end[slot] === F.end[slot] ? F.end[slot] : level(P[o + 4], x0, z0), y1 = x0 === x1 && z0 === z1 ? y0 : level(P[o + 8], x1, z1); F.piece(slot, P[o + 1], x0, y0, z0, P[o + 5] + t0, x1, y1, z1, P[o + 9] + t0, P[o + 10]); }
    read = end; if (end < m.n) return m.n - end; for (let i = 0; i < m.go.length; i += 2) F.go(m.go[i], m.go[i + 1] - m.zero + t0); return 0;
  }
  // The card of somebody: name and age on top, then who they are, what they are doing, why and with whom.
  const ask = m => new Promise(ok => { asked.set(++number, ok); W.postMessage({ ask: number, ...m }); }), called = t => t.split(/[,.] ?/, 2).join(', '), big = t => t && t[0].toUpperCase() + t.slice(1), stop = t => t && (/[.!?]$/.test(t) ? t : t + '.');
  const tell = async it => { const q = await ask({ tell: it.id }); if (!q || !q.who) return false; const name = called(q.who), rest = big(q.who.slice(name.length).replace(/^[,. ]+/, '')), others = q.others.map(called); it.title = name; it.text = [rest, stop(big(q.what)), stop(big(q.why)), others.length ? `With ${others.length > 4 ? others.slice(0, 3).join('; ') + ` and ${others.length - 3} more` : others.join('; ')}.` : ''].filter(Boolean).join('\n'); const s = sf.select; if (s?.item === it && s.card.children[1].textContent !== it.text) { s.card.children[0].textContent = it.title; s.card.children[1].textContent = it.text; s.size = [s.card.offsetWidth, s.card.offsetHeight]; } return true; };
  // The card of a car: what it is on top, then who drives it and where to.
  const card = (it, text) => { it.text = text; const s = sf.select; if (s?.item === it && s.card.children[1].textContent !== text) { s.card.children[1].textContent = text; s.size = [s.card.offsetWidth, s.card.offsetHeight]; } };
  const tellCar = async it => { const q = await ask({ car: [it.car.slot, it.car.key] }); if (!q || !q.who) return false; card(it, [big(q.who.replace(/^([^,]+), (\d+)[,.] ?/, '$1, $2. ').trim()), stop(big(q.what)), stop(big(q.why)), q.others.length ? `With ${q.others.join('; ')}.` : ''].filter(Boolean).join('\n')); return true; }; if (C) C.ask = tellCar;
  const R = {
    F, W, cost, tell, who, get about() { return about; }, get base() { return base; },
    // Everybody within r metres, from the helper: [{ id, d, x, z, slot, act, why, party, until }].
    near: (x, z, r, most) => ask({ near: [x, z, r], most }), cars: (x, z, r, most) => ask({ near: [x, z, r], most, wheels: true }), // [{ d, x, z, v, id, act, why, mates, model }]
    update(dt, clock) {
      const t0 = performance.now(); F.clock = clock; F.dt = dt; if (about) { const h = sf.time, d = sf.day; if (h !== seen[0] || d !== seen[1]) { seen = [h, d]; turned = clock; if (!base) turned = -9; } if (turned !== null && clock - turned > 0.25) { turned = null; jump(clock); } if (base && (clock - last > BEAT || clock < last - 1)) { const T = base.T + clock - base.clock; if (clock < last - 1 || clock - last > 3) jump(clock); else { last = clock; at(clock); } if (T > DAY - 5) { base.T -= DAY; } } }
      let left = MOST; while (queue.length && left > 0) { const had = read, rest = take(queue[0], left); left -= read - had; if (rest) break; queue.shift(); read = 0; } cost.pieces = queue.length; cost.ms += (performance.now() - t0 - cost.ms) * 0.05;
    },
    find(p) { const s = F.at(p); if (s < 0) return null; const y = F.y[s]; const id = who.get(s), it = { near: 0.05, title: ' ', text: '…', slot: s, id, asked: 0, top: [F.x[s], y + 2.1, F.z[s]], y0: y, y1: y + 2, round: [F.x[s], F.z[s], 0.46], follow: o => { if (who.get(s) !== id || F.a1[s] < F.clock) return false; if (sf.select?.item === o && performance.now() - o.asked > 1000) { o.asked = performance.now(); tell(o); } o.round = [F.x[s], F.z[s], 0.46]; o.y0 = F.y[s] + 0.04; o.y1 = F.y[s] + 1.9; o.top = [F.x[s], F.y[s] + 2.05, F.z[s]]; } }; return it; },
    // For stills: waits until everybody around has come and stands there wholly.
    async settle() {
      const t0 = performance.now(); let calm = 0; while (performance.now() - t0 < 20000 && calm < 3) { if (about) { if (!base || turned !== null || sf.time !== seen[0] || sf.day !== seen[1]) { seen = [sf.time, sf.day]; turned = null; jump(sf.clock); } else at(sf.clock); } await new Promise(r => setTimeout(r, 70)); let got = null; while (queue.length) { got = queue[0]; read = 0; take(got, 1e9); queue.shift(); read = 0; } if (about && !Object.keys(about.days).length) break; calm = got && !got.waiting ? calm + 1 : 0; } F.sample(1e9); C?.settle(); for (let s = 0; s < F.top; s++) if (F.a1[s] < Infinity) F.on[s] = 0; else F.a0[s] = -9;
    },
  }; void M; return R;
}
