// The residents, commuters and visitors on the page: everybody who is out near the camera, from the simulated day (src/life), on their way or where they stay, on foot or at the wheel.
// The helper (near.worker.js) works out who goes where in the next seconds, Distant draws those on foot, Rolling the cars. Turning the clock or the calendar dissolves one crowd into the next.
//   const R = await residents(sf, engine, crowd, foot);   R.update(dt, clock);   R.find(point) → card      foot(x, z): the ground under a foot
import { Play } from '../play/index.js'; 
import { Distant } from './distant.js';
import { LAWN, M, PIECE } from './styles.js';
import { Floors } from './floors.js'; import { boxOf } from '../sheets.js';

const BEAT = 0.2, MOST = 1400, HOUR = 3600, DAY = 86400; // seconds between questions to the helper; pieces taken in per frame
const WALL = 1.6; // metres: a leap of the ground that no curb, no step and no low garden wall explains
// The day whose people stand in for a date: every working day is the Tuesday, every free one the Saturday, as far as they have been worked out.
function dayFor(days, day, off) { const have = Object.keys(days).map(Number), pick = off ? [190, 176, 179] : [179, 180, 190]; return have.includes(day) ? day : pick.find(d => have.includes(d)) ?? have[0]; }
const weekday = day => (day + 5) % 7; // 0 Sunday; January 1 is a Saturday here

// The helper sends only gated entrances currently in use. Rows are
// [sill x, height, sill z, start, end] with absolute day times in seconds.
export class Guests {
  rows = null;
  cast = []; // doors through which somebody of a film goes: [x, y, z near the door, from, until], by the clock of the page
  shown = false;
  take(m, clock, epoch) {
    if (m.epoch !== epoch) return;
    this.rows = m.guests;
    this.offset = clock - m.zero;
  }
  update(sf, eye, clock) {
    if (!this.rows && !this.shown && !this.cast.length) return;
    const doors = sf.homes?.doors;
    if (!doors?.guest) return;
    let show = false;
    if (this.rows) {
      const t = clock - this.offset;
      for (const [x, y, z, a, b, inward] of this.rows) {
        if (a - t > 1.2 || t - b > 1.6) continue;
        if ((x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 > 80 * 80) continue;
        doors.guest(x, y, z, a - t, b - t, inward);
        show = true;
      }
    }
    for (const [x, y, z, a, b] of this.cast) {
      const d = a - clock > 1.2 || clock - b > 1.6 ? null : doors.near(x, y, z, 1.2)[0];
      if (d && doors.guest(d.x + d.n[0] * 0.35, d.y, d.z + d.n[1] * 0.35, a - clock, b - clock, !(d.out && d.gate))) show = true;
    }
    if ((show || this.shown) && doors.endGuests()) sf.inside?.hinges?.syncStreet?.();
    this.shown = show;
  }
}

// A still gets opaque people at the jump time. The worker also sends
// entrances and departures several seconds ahead. Keep those timestamps,
// including any warm fade already in progress when the camera settles.
export function settleSlots(F, clock) {
  for (let s = 0; s < F.top; s++) if (F.on[s]) {
    if (F.a1[s] <= clock) {
      if (F.many[s] > 1) F.dropQueue(s);
      if (F.pivots?.[s]) F.pivots[s] = null;
      F.on[s] = 0;
    } else if (F.a0[s] === clock) F.a0[s] = -9;
  }
}

// A film may set the city's clock back. Whoever had been told to go by the old clock would then stand still until that moment comes round again: they go at once.
export function dropLeaving(F, clock) { for (let s = 0; s < F.top; s++) if (F.on[s] && F.a1[s] < 1e300 && F.a1[s] > clock) F.a1[s] = clock - 9; }

// Whoever goes, as an answer m of the helper has it, whose times count from clock t0 on. old: the clock has been turned since. Such an answer may still wait to be read, and by the clock it means they would stay for half a minute more: they go at once too.
export function leave(F, m, t0, old, clock) { for (let i = 0; i < m.go.length; i += 2) { const t = m.go[i + 1] - m.zero + t0; F.go(m.go[i], old && t > clock ? clock - 9 : t); } }

export async function residents(sf, engine, crowd, under) {
  const visits = new Guests();
  let floors = null; const foot = (x, z) => { const y = floors ? floors.at(x, z) : NaN; return y === y ? y : under(x, z); }; // on Pier 39 the boards count
  const W = new Worker(new URL('./near.worker.js', import.meta.url), { type: 'module' }), F = Object.assign(new Distant(engine, crowd, { ground: foot }), { free: (x, z, y) => !sf.solids?.inside(x, z) && Math.abs(foot(x, z) - y) < 0.1 }), who = new Map(), epochs = new Map(), queue = [], asked = new Map(), C = sf.dress?.traffic?.roll, B = F.fleet = sf.dress?.traffic?.fleet ?? null, wheels = F.cars = C ?? null, Y = F.cycles = sf.dress?.traffic?.cycles ?? null, play = F.play = new Play(engine, foot), hyp = Math.hypot, early = []; let pack = null /* the dogs, fetched when the first one is about to be seen */, about = null, epoch = 0, base = null, last = -9, turned = -9, seen = [null, null], read = 0, number = 0; const cost = { pieces: 0, ms: 0 }; if (Y) Y.F = F;
  const signals = () => { const P = sf.dress?.things?.signals?.plan; if (!P) return null; const L = P.list; return { at: Float32Array.from(L.flatMap(c => [c.x, c.z])), d: Float32Array.from(L.flatMap(c => c.d)), round: Float32Array.from(L, c => c.round), a: Float32Array.from(L, c => c.slot[0]), b: Float32Array.from(L, c => c.slot[1]), ahead: Float32Array.from(L, c => c.ahead), from: Float32Array.from(L, c => c.from) }; };
  W.onmessage = ({ data: m }) => { if (m.about) { about = m.about; floors = new Floors(about.floors); return; } if (m.ask !== undefined) { asked.get(m.ask)?.(m.near ?? m.tell ?? m.where ?? null); asked.delete(m.ask); return; } if (m.cars) { if (m.epoch === epoch) { C?.take(m.cars, epochs.get(epoch)); B?.take(m.cars, epochs.get(epoch)); } return; } if (m.cycles) { if (m.epoch === epoch) Y?.take(m.cycles, epochs.get(epoch)); return; } queue.push(m); }; W.onerror = e => console.error('[sf] life helper', e.message);
  W.postMessage({ open: { reach: 1100, most: 9000, cars: 800, buses: !!B, cycles: !!Y, lights: signals() } });
  // Where the camera looks: nobody comes or goes there while one could see it. Looking down one sees all around.
  const look = () => { const e = engine.camera.matrixWorld.elements, h = hyp(e[8], e[10]); return h < 0.45 ? null : { x: -e[8] / h, z: -e[10] / h, zoom: engine.camera.projectionMatrix.elements[5] / 2.1445, wide: Math.cos(Math.min(3.1, Math.atan(1 / engine.camera.projectionMatrix.elements[0]) / h + 0.12)) }; }, at = clock => { const c = engine.camera.position; W.postMessage({ at: { T: base.T + clock - base.clock, x: c.x, z: c.z, look: look(), half: [C?.half ?? 0, B?.half ?? 0] } }); };
  // From the page's hour to seconds after four in the morning, and the day that began then.
  const moment = () => { const h = sf.time ?? 10.4, day = sf.day ?? 179, early = h < 4; return { T: ((h + 20) % 24) * HOUR, day: early ? day - 1 : day }; };
  const jump = clock => { const { T, day } = moment(), wd = weekday(day), d = dayFor(about.days, day, wd === 0 || wd === 6 || day === 185); if (d === undefined) return; const cam = engine.camera.position; base = { T, clock, day: d }; F.day = day; visits.rows = null; epochs.set(++epoch, clock); if (epochs.size > 6) epochs.delete(epoch - 6); W.postMessage({ jump: { day: d, T, x: cam.x, z: cam.z, off: clock - T, epoch } }); if (clock < last) dropLeaving(F, clock); play.away(); C?.away(clock); B?.away(clock); Y?.away(clock); last = clock; };
  // Heights: the helper knows the sills of doors, the ground is known here. A number below -9000 hides how far up to the sill somebody is.
  const level = (y, x, z) => { if (y === y && y > -9000) return y; const g = foot(x, z); if (y !== y) return g; const n = Math.round(-y - 10000), w = Math.floor(n / 1000), sill = n - w * 1000 - 100; return g + (sill - g) * w / 999; };
  // Where the ground leaps like a wall between the two ends of a step (a terrace whose stairs nobody has built), nobody climbs through the air: they walk up to its foot, fade and appear on top. distant.js shows every piece that way that is steeper than any stairs. Here: at which share of the way the leap is, and the heights before and behind it.
  const leap = (x0, y0, z0, x1, y1, z1, l) => { let a = 0, b = 1; while ((b - a) * l > 0.2) { if (Math.abs(y1 - y0) < WALL) return null; const m = (a + b) / 2, y = foot(x0 + (x1 - x0) * m, z0 + (z1 - z0) * m); if (Math.abs(y - y0) > Math.abs(y1 - y)) { b = m; y1 = y; } else { a = m; y0 = y; } } return Math.abs(y1 - y0) < WALL ? null : [(a + b) / 2, y0, y1]; };
  const over = (slot, x0, y0, z0, t0, x1, y1, z1, t1, dir) => {
    const l = hyp(x1 - x0, z1 - z0), w = l > 0.05 ? leap(x0, y0, z0, x1, y1, z1, l) : null; if (!w) return false; const k = Math.min(1, Math.min(0.9, Math.abs(w[2] - w[1]) / 1.5) / l), a = Math.max(0, Math.min(1 - k, w[0] - k / 2)), b = a + k, xa = x0 + (x1 - x0) * a, za = z0 + (z1 - z0) * a, ta = t0 + (t1 - t0) * a, xb = x0 + (x1 - x0) * b, zb = z0 + (z1 - z0) * b, tb = t0 + (t1 - t0) * b, ya = y0 + (w[1] - y0) * Math.min(1, a / w[0]), yb = w[2] + (y1 - w[2]) * Math.max(0, (b - w[0]) / (1 - w[0]));
    if (a > 0.001) F.piece(slot, M.walk, x0, y0, z0, t0, xa, ya, za, ta, dir); F.piece(slot, M.walk, xa, ya, za, ta, xb, yb, zb, tb, dir); if (b < 0.999) F.piece(slot, M.walk, xb, yb, zb, tb, x1, y1, z1, t1, dir); return true;
  };
  // A sheet's exact ground comes later than its people when somebody flies there: until then they stand on the coarse one.
  let shown = []; const coarse = (x, z) => Math.max(0.95, sf.coarse(x, z)), relay = () => { const L = sf.sheets?.here; if (!L || L.length === shown.length && L.every((s, i) => s === shown[i])) return; for (const s of L) if (!shown.includes(s)) F.relay(boxOf(s.name), coarse, foot); shown = L.slice(); };
  function walked(l, runs) { if (pack?.take) { pack.take(l, early.length ? [...early.splice(0), ...runs] : runs); return; } early.push(...runs); if (!pack && l.length && document.readyState === 'complete') { pack = {}; import('../play/dogs.js').then(q => { pack = F.pack = new q.Pack(engine, F, foot); }, err => console.error('[sf] dogs', err)); } }
  function take(m, most) { // returns how many pieces are left
    const t0 = epochs.get(m.epoch); if (t0 === undefined) return 0; const P = m.pieces; if (!read) {
      visits.take(m, t0, epoch);
      F.arrivals(m.come, m.zero, t0, about.bodies, who);
      if (m.balls?.length && m.epoch === epoch) play.take(m.balls, t0 - m.zero);
      if (m.dogs && m.epoch === epoch) walked(m.dogs, m.runs);
    }
    const end = Math.min(m.n, read + most); for (let i = read; i < end; i++) { const o = i * PIECE, slot = P[o], car = P[o + 11], x0 = P[o + 2], z0 = P[o + 3], x1 = P[o + 6], z1 = P[o + 7], near = car <= 0 && F.in[slot] <= 0 && Math.abs(F.ex[slot] - x0) < 0.04 && Math.abs(F.ez[slot] - z0) < 0.04, y0 = car > 0 ? P[o + 4] : near && F.end[slot] === F.end[slot] ? F.end[slot] : level(P[o + 4], x0, z0), y1 = car > 0 ? P[o + 8] : x0 === x1 && z0 === z1 ? y0 : level(P[o + 8], x1, z1); if (car === 0 && P[o + 1] === M.walk && Math.abs(y1 - y0) > WALL && P[o + 4] !== P[o + 4] && P[o + 8] !== P[o + 8] /* both on the ground, not up to a door */ && over(slot, x0, y0, z0, P[o + 5] + t0, x1, y1, z1, P[o + 9] + t0, P[o + 10])) continue; F.piece(slot, P[o + 1], x0, y0, z0, P[o + 5] + t0, x1, y1, z1, P[o + 9] + t0, P[o + 10], car === -LAWN ? -1000 - 1000 * Math.max(-0.4, Math.min(0.4, (foot(x1 + Math.sin(P[o + 10]) * 0.8, z1 + Math.cos(P[o + 10]) * 0.8) - foot(x1, z1)) / 0.8)) : car); }
    read = end; if (end < m.n) return m.n - end; leave(F, m, t0, m.epoch !== epoch, F.clock); return 0;
  }
  // The card of somebody: name and age on top, then who they are, what they are doing, why and with whom.
  const ask = m => new Promise(ok => { asked.set(++number, ok); W.postMessage({ ask: number, ...m }); }), called = t => t.split(/[,.] ?/, 2).join(', '), big = t => t && t[0].toUpperCase() + t.slice(1), stop = t => t && (/[.!?]$/.test(t) ? t : t + '.');
  const tell = async it => { const q = await ask({ tell: it.id }); if (!q || !q.who) return false; const name = q.title ?? called(q.who), rest = big(q.who.slice(q.title ? 0 : name.length).replace(/^[,. ]+/, '')), others = q.others.map(o => called(o.text)); it.title = name; it.text = [rest, stop(big(q.what)), stop(big(q.why)), others.length ? `With ${others.length > 4 ? others.slice(0, 3).join('; ') + ` and ${others.length - 3} more` : others.join('; ')}.` : ''].filter(Boolean).join('\n'); const s = sf.select; if (s?.item === it && s.card.children[1].textContent !== it.text) { s.card.children[0].textContent = it.title; s.card.children[1].textContent = it.text; s.size = [s.card.offsetWidth, s.card.offsetHeight]; } return true; };
  // The card of a car: what it is on top, then who drives it and where to.
  const card = (it, text) => { it.text = text; const s = sf.select; if (s?.item === it && s.card.children[1].textContent !== text) { s.card.children[1].textContent = text; s.size = [s.card.offsetWidth, s.card.offsetHeight]; } };
  const tellCar = async (it, had) => { const q = had ?? await ask({ car: [it.car.slot, it.car.key] }); if (!q || !q.who) return false; card(it, [big(q.who.replace(/^([^,]+), (\d+)[,.] ?/, '$1, $2. ').trim()), stop(big(q.what)), stop(big(q.why)), q.riders?.length ? `With ${q.riders.map(o => called(o.text)).join('; ')}.` : ''].filter(Boolean).join('\n')); return true; }; if (C) C.ask = tellCar;
  // The card of a bus: line and direction on top, then where it is, how many ride in it and who is at the wheel.
  const tellBus = async it => { const q = await ask({ car: [it.bus.slot, it.bus.key] }); if (!q?.bus) return q ? tellCar(it, q) : false; /* a truck */ const b = q.bus, late = b.late === null ? '' : b.late > 90 ? `, ${Math.round(b.late / 60)} minute${b.late < 150 ? '' : 's'} late` : ', on time'; card(it, [b.next ? `${b.stands ? 'Stands at' : b.last ? 'Last stop:' : 'Next stop:'} ${b.next}${late}.` : 'Out of service.', b.aboard === 1 ? 'One person rides in it.' : `${b.aboard || 'No'} people ride in it.`, q.who ? `At the wheel: ${q.who.trim()}` : '', `Bus number ${b.number}.`].filter(Boolean).join('\n')); return true; }; if (B) B.ask = tellBus;
  const R = {
    F, W, cost, tell, who, answers: ['where', 'parked'], /* what the helper can be asked besides tell, car and near */ get about() { return about; }, floor: (x, z) => floors ? floors.at(x, z) : NaN, get base() { return base; },
    // Everybody within r metres, from the helper: [{ id, d, x, z, slot, act, why, party, until }].
    near: (x, z, r, most) => ask({ near: [x, z, r], most }), cars: (x, z, r, most) => ask({ near: [x, z, r], most, wheels: true }), // [{ d, x, z, v, id, act, why, mates, model }]
    // Vehicles of a film among the traffic: [{ L, W, rail, from, step, rows }] (driving.js, invite), times by the clock of the page. []: none any more.
    // shows: those of them that are drawn like the city's own, bicycles with their riders and trucks: [{ made, wheel: it is a bicycle, who: the body of the rider, paint, blink, from, step, rows }] (driving.js, show).
    invite(list, shows = []) { W.postMessage({ cast: list, shows }); },
    // Front doors that somebody of a film goes through: [[x, y, z, from, until], …]. They open and shut like those the residents use.
    doors(list) { visits.cast = list; },
    // Places that a film keeps free of everybody here, [{ line: [[x, z], …], r, until }], and where its own people are and when, [[x, z, from, until], …] (kept.js), times by the clock of the page. All take their places anew, those who stood there somewhere else. []: none any more.
    keepFree(list, cast = []) { W.postMessage({ free: [list, cast] }); if (list.length || cast.length) turned = -9; },
    update(dt, clock) {
      const t0 = performance.now(); F.clock = play.clock = clock; F.dt = dt; relay(); if (about) { const h = sf.time, d = sf.day; if (h !== seen[0] || d !== seen[1]) { seen = [h, d]; turned = clock; if (!base) turned = -9; } if (turned !== null && clock - turned > 0.25) { turned = null; jump(clock); } if (base && (clock - last > BEAT || clock < last - 1)) { const T = base.T + clock - base.clock; if (clock < last - 1 || clock - last > 3) jump(clock); else { last = clock; at(clock); } if (T > DAY - 5) { base.T -= DAY; } } }
      let left = MOST; while (queue.length && left > 0) { const had = read, rest = take(queue[0], left); left -= read - had; if (rest) break; queue.shift(); read = 0; } visits.update(sf, engine.camera.position, clock); cost.pieces = queue.length; cost.ms += (performance.now() - t0 - cost.ms) * 0.05;
    },
    find(p) { const s = F.at(p); if (s < 0) return null; const y = F.y[s]; const id = who.get(s), it = { near: 0.05, title: ' ', text: '…', slot: s, id, asked: 0, top: [F.x[s], y + 2.1, F.z[s]], y0: y, y1: y + 2, round: [F.x[s], F.z[s], F.rides(s) ? 0.95 : 0.46], follow: o => { if (who.get(s) !== id || F.a1[s] < F.clock) return false; if (sf.select?.item === o && performance.now() - o.asked > 1000) { o.asked = performance.now(); tell(o); } o.round = [F.x[s], F.z[s], F.rides(s) ? 0.95 : 0.46]; o.y0 = F.y[s] + 0.04; o.y1 = F.y[s] + 1.9; o.top = [F.x[s], F.y[s] + 2.05, F.z[s]]; } }; return it; },
    // For stills: waits until everybody around has come and stands there wholly.
    async settle() {
      const t0 = performance.now();
      let calm = 0;
      while (performance.now() - t0 < 20000 && calm < 3) {
        if (about) {
          if (!base || turned !== null || sf.time !== seen[0] || sf.day !== seen[1]) {
            seen = [sf.time, sf.day];
            turned = null;
            jump(sf.clock);
          } else at(sf.clock);
        }
        await new Promise(r => setTimeout(r, 70));
        let got = null;
        while (queue.length) {
          got = queue[0];
          read = 0;
          take(got, 1e9);
          queue.shift();
          read = 0;
        }
        if (about && !Object.keys(about.days).length) break;
        // A quiet reply for the previous time does not confirm this view.
        calm = got && got.epoch === epoch && !got.waiting ? calm + 1 : 0;
      }
      visits.update(sf, engine.camera.position, sf.clock);
      relay(); C?.settle(); await B?.settle(); await Y?.settle(); await F.whole();
      settleSlots(F, sf.clock);
    },
  }; void M; return R;
}
