// People at home: whoever the simulation says is at home (src/life) is seen in their room (../interiors), doing what they do there. Everything follows from the day and the clock of the city, so the same moment always shows the same, also right after a jump in time.
//   const home = athome(sf, engine, crowd)      once; it follows the rooms by itself as soon as there are any (sf.inside), and steps with the crowd
//   home.at(i)                  → [{ person, room, place, act, clip, heading, seat, x, y, z, from, until, … }]      who is at home in house i now, seen or not (athome/stays.js, line). i: number of the house as in sf.inside.houseAt(x, z)
//   await home.all(i)           → the same, once the rooms of that house stand and everybody in them who can be seen is there, in their pose
//   home.missing()              → how many people one would really make out in this very picture are still on their way, and how much of what shows only from near by of anybody in the city the lens comes close to: for a film, which asks before every picture (app/film/clock.js). See shows() and nearby() below
//   home.cast(i, homes)         people of a film instead of those who live there, for all day: [{ people: [{ age, sex, does, near }] }], see cast() below; null: those who live there again
//   home.act(i, t, eye)         what those people do besides at second t of their film: look at each other, laugh, lay down a card. See act() below; told anew before every picture
// Who is at home comes from public/world/life/home (athome/days.js); a helper (athome/helper.worker.js) plans the house and gives everybody their places. Here is decided who is drawn, how, and which lamps burn.
// Drawn by the crowd (../assets/folk): the nearest as everybody on the street, posed anew in every picture; the others from a few pictures of what they do that a second helper works out (athome/poser.worker.js), blended into each other.
// Nobody comes or goes before one's eyes: the panes of a house open only when its people are there (turn), and people come, go and change their place while nobody can see it. As long as somebody looks they stay where they are, and whoever has come home meanwhile is not there yet.
// Nobody is there without a pose either: whoever comes brings the first pictures of what they do along, and only then takes a place in the crowd. Nor without their light: it is measured at their place before anybody sees them (measure).
import { ROW } from '../assets/folk/pose.js'; import { missing as details } from '../assets/folk/near.js'; import { waits } from '../assets/folk/change.js'; import { POSES, shown } from '../assets/folk/poses.js';
import { zoomOf } from '../buildings/near.js'; import { glowOf, homesLit, nightHour } from '../buildings/lights.js'; import { place } from '../interiors/stock.js'; import { sheetAt } from '../sheets.js';
import { blend, turns } from './athome/blend.js'; import { carry, keep, pass } from '../assets/folk/act/between.js'; import { DO, WANTS } from './athome/doing.js'; import { leftOn } from './athome/lamps.js'; import { ahead, course } from './athome/lens.js'; import { shun } from '../assets/folk/face.js'; import { F, FIELDS, line, now } from './athome/stays.js';

const POURS = { pour: 'seed', tea: 'when' }; // poses whose kettle stands in the room (../interiors/close/brew.js), and which of their words says when the water runs
const CLOSE = 9, FEW = 10, REACH = 62, MOST = 160, LINGER = 3, PATIENCE = 8000, AT_ONCE = 6, GLANCE = .5, ANEW = 6, BIG = 9000, DOORS = 3, OFTEN = 200; // metres within which the crowd poses people itself, and how many at most; as far as people are drawn, and how many; seconds somebody stays who cannot be seen any more; milliseconds panes wait for people; pictures of so many people are asked for at a time, so that whoever comes nearer meanwhile need not wait long; seconds after a room has come into sight within which its people may still appear in it, and after the clock has been turned; cubic metres of a house that takes long to plan, as in ../interiors/index.js; through so many doors one after the other somebody inside a house may still look; milliseconds after which the light on people is measured again
// Whom a film waits for: whoever is taller in the picture than MADE_OUT of its height (20 of 1,080 lines; behind a window one sees about SEEN metres of somebody, so with a wide lens that is some 45 m). A lens that flies faster than FAST metres a second waits only for those it still has before it SOON seconds later. BATCH, MOVES: so many houses and movements are asked for at a time, so that the nearest never stand behind hundreds of others
const MADE_OUT = 20 / 1080, SEEN = .8, FAST = 40, SOON = .25, BATCH = 4, MOVES = 24;
// If the network is gone for a moment: how many times something is asked for before nobody waits for it any more, and after how many milliseconds the second time; then after four times as long, and so on (later). It is asked for again even when nobody waits
const TRIES = 3, PAUSE = 2000, later = n => performance.now() + PAUSE * 4 ** min(n - 1, 3);
const { hypot, abs, max, min, floor, sin, tan, PI } = Math, NOW = new Float32Array(ROW), PIC = new Float32Array(ROW), DAY = 86400, LYING = /^(bed|sofabed|pallet)$/, GROUND = /^(floor|tvfloor|play|open)$/, chance = (a, b) => { const v = Math.sin(a * 12.9 + b * 78.2) * 43758.5; return v - floor(v); };
// Poses nobody has made yet, and what comes closest to them where the usual stand-in would stand on a chair or a bed.
const STANDIN = { homework: 'write', piano: 'type', sofa: 'sleep', back: 'sleep', belly: 'sleep', sitguitar: 'sit', toys: 'toys' }, BODY = { sit: 'sit', lie: 'sleep', ground: 'legs', stand: 'idle' }, PAIR = { over: 'homework', homework: 'over' };
// What a place asks of the body. On the exact spot of a film ('spot') it is as the pose is that the film asks for: they stand, kneel or lie there, or sit if it says how high.
const bodyAt = e => { if (LYING.test(e.kind)) return 'lie'; const b = e.clip ? POSES[shown(e.clip)]?.body : null, spot = e.kind === 'spot'; return spot && b === 'lie' ? 'lie' : e.seat ? 'sit' : b === 'ground' && (spot || GROUND.test(e.kind)) ? 'ground' : 'stand'; }, sitting = e => e.seat > 0 && bodyAt(e) === 'sit';
// Were the panes of these rooms given their numbers for the people behind them (../buildings/lives.js)? Rooms planned before those came still have the old ones.
const MADE = new WeakMap(), made = (h, lives) => { if (!lives) return false; let m = MADE.get(h); if (m === undefined) { const own = new Set(lives); let all = 0, yes = 0; for (const r of h.rooms.values()) for (const [s] of r.votes ?? []) { all++; if (own.has(s)) yes++; } MADE.set(h, m = yes > .9 * all); } return m; };
export function poseAt(e) { const want = bodyAt(e); for (const n of [e.clip, STANDIN[e.clip]]) if (n && POSES[n]) { const m = shown(n); if (POSES[m].body === want) return m; } return BODY[want]; }
// What one of the pictures takes: how many there are and how far apart. Whoever lies or rests hardly moves.
const PICTURES = { sleep: [3, 3], together: [3, 3], curled: [3, 3], sofa: [8, 1.2], nod: [5, 1.6], rest: [6, 1.4], watch: [7, 1.2], read: [8, 1], paper: [8, 1], sitlisten: [8, 1], sittalk: [14, .5], sitphone: [8, .9], look: [8, 1], idle: [8, 1], crossed: [8, 1], pour: [24, .5], tea: [36, 1] }, USUAL = [16, .4], ROUND = new Set(['pour', 'tea']); // ROUND: goes round with the clock (../assets/folk/pour.js, act/tea.js), everything else there and back
const sent = r => (typeof r.o2?.traced === 'function' ? { ...r, o2: { ...r.o2, traced: true } } : r), nap = ms => new Promise(ok => setTimeout(ok, ms));

const ease = x => { const s = max(0, min(1, x)); return s * s * (3 - 2 * s); }, AFTER = .3, GLINT = 6; // AFTER: seconds of a film within which somebody has turned their head, as people do. GLINT: metres within which one sees what an eye mirrors

export function athome(sf, engine, crowd) {
  const H = sf.athome = new AtHome(sf, engine, crowd), step = crowd.update.bind(crowd), calm = crowd.settle.bind(crowd);
  crowd.update = (dt, clock) => { shun(course(sf.film, clock)); /* nobody in the city notices the lens of a film */ H.update(dt, clock); step(dt, clock); H.pose(dt, clock); }; crowd.settle = async first => { H.attach(); return calm(first); }; return crowd;
}

export class AtHome {
  constructor(sf, engine, crowd) { Object.assign(this, { sf, engine, crowd, it: null, houses: new Map(), casts: new Map(), sights: new Map(), casting: 0, base: null, T: 0, tick: 0, asks: 0, open: new Map(), helpers: [], broke: null, number: 0, present: [], wanted: [], calm: false, cost: { ms: 0, people: 0, near: 0 }, waitsFor: new Map(), v: [0, 0, 0], fast: false, strict: false, unasked: 0, gauge: null, gauging: false, gauged: -1e9 }); }

  // ---- the rooms
  // Follows the rooms once they are open. Three of their steps are extended here: panes open only when the people behind them are there; a visitor's own light wins over lamps that are off for want of people; and a still picture waits for the people as well.
  attach() {
    const it = this.sf.inside; if (!it?.open) return null; if (this.it === it) return it; this.it = it; this.gauges(); const { turn, settle, burn } = it;
    it.turn = (h, s, open) => { if (open && !this.calm && !this.there(h, s)) return; s.held = undefined; turn.call(it, h, s, open); };
    it.burn = r => { const { on } = r; if (on === false && r.guest) r.on = undefined; try { burn.call(it, r); } finally { r.on = on; } }; // whoever goes inside finds light as before, also where those who live there need none
    it.settle = async (...a) => { this.calm = true; try { await settle.apply(it, a); await this.settle(); it.light.settle(); this.measure(true); } finally { this.calm = false; } };
    return it;
  }
  // Are the people behind side s of house h there, so that its panes may open? After a while they open all the same. A film waits only for those one would make out, whatever the clock on the wall says.
  there(h, s) {
    s.held ??= performance.now(); if (this.fast || performance.now() - s.held > PATIENCE || !this.base) return true; const H = this.houses.get(h.i); if (!H?.ready || H.fresh) return false;
    const ids = new Set(s.rooms.map(r => r.id)), film = this.sf.film?.on; return H.people.every(q => !q.want || !ids.has(q.room) || this.stands(q) || film && !this.counts(q));
  }
  stands(q) { return !!q.p; }

  // Big blocks take seconds to plan and have a helper of their own, so that no other house waits for them.
  helper(r) {
    const k = r.area * r.h > BIG ? 1 : 0; if (this.helpers[k]) return this.helpers[k]; const w = this.helpers[k] = new Worker(new URL('./athome/helper.worker.js', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => this.got(data);
    w.onerror = e => { console.error('[sf] helper of people at home', e.message); w.terminate(); if (this.helpers[k] === w) this.helpers[k] = null; for (const [job, [i, of]] of [...this.open]) if (of === w) this.got({ i, job, failed: 'its helper is gone' }); }; return w;
  }
  get jobs() { return this.open.size; }
  // Has everything been tried to learn who lives there now, as a film would wait for it? Then nobody waits any more.
  given(H) { return H.lost?.n >= TRIES && H.lost.want === this.wish(H.i); }
  // Asks who lives in a house and where they are all day.
  ask(H, want) {
    const S = this.it.stock, i = H.i, known = S.known(i); if (known === undefined) return; const r = S.rec(i), own = i < S.first, m = own ? [r.o[0], 0, r.o[1]] : S.middle(i), c = this.casts.get(i);
    const w = this.helper(r), job = ++this.asks; if (H.asked) w.postMessage({ drop: i }); H.want = want; H.asked = true; H.job = job; this.open.set(job, [i, w]); w.postMessage({ i, job, r: sent(r), known, key: place(m[0], m[2]), sheet: own ? 'J3' : sheetAt(m[0], m[2]), day: this.base.day, cast: c?.homes ?? [], number: c?.number ?? 0 });
  }
  got(d) {
    this.open.delete(d.job); if (d.error) console.error('[sf] people of house', d.i, d.error); const H = this.houses.get(d.i); if (!H || H.job !== d.job) return; /* an answer to something older: what counts now is still on its way */ H.asked = false;
    if (d.failed) { const { want } = H, n = H.lost?.want === want ? H.lost.n + 1 : 1; console.error('[sf] people of house', d.i, d.failed, n < TRIES ? 'asked for again' : 'nobody waits for them any more'); H.lost = { want, n, again: later(n) }; H.want = null; if (n < TRIES) return; d = { i: d.i, rooms: [], left: 0 }; } else H.lost = null; this.dismiss(H.people);
    Object.assign(H, { ready: true, fresh: true, homes: d.homes ?? [], shops: new Set(d.shops), spare: d.spare ?? [], left: d.left, stays: d.stays, clips: d.clips, ons: d.ons, rooms: new Map(d.rooms.map(r => [r.id, r])), people: (d.people ?? []).map(({ p, ...q }) => this.somebody(H, p, q)), guests: d.guests ? { ...d.guests, on: new Map() } : null, planned: !!d.planned });
  }
  // strange: a body the city does not have (a file older than its people names it): they are not drawn, and nobody waits for them.
  somebody(H, id, q) { const x = somebody(H, id, q); x.strange = typeof q.look === 'string' && !this.crowd.A.by[q.look]; return x; }
  // Guests of a restaurant are somebody only while they are there: hundreds come and go in a day.
  come(H, T) {
    const { from, until, on, first, look, looks, tall, age, sex, home, p } = H.guests; for (let k = 0; k < from.length; k++) { const here = from[k] <= T && T < until[k], q = on.get(k); if (here && !q) { const x = this.somebody(H, p[k], { look: looks[look[k]], tall: tall[k], age: age[k], sex: sex[k], guest: true, home: home[k], mate: -1, first: first + k, n: 1 }); on.set(k, x); H.people.push(x); } else if (!here && q && !q.p) { on.delete(k); H.people.splice(H.people.indexOf(q), 1); this.dismiss([q]); } }
  }
  // Who does not belong to a house any more goes out of the crowd at once and does not come back, whatever is still on its way for them.
  dismiss(L) { for (const q of L) { this.leave(q); q.want = false; q.gone = true; } this.wanted = this.wanted.filter(q => !q.gone); }
  forget(H) { this.dismiss(H.people); this.houses.delete(H.i); for (const w of this.helpers) w?.postMessage({ drop: H.i }); }

  // ---- how far a film waits
  // How fast the lens flies, in metres a second of the film (or of the page). T: seconds from the picture before to this one. Whatever is faster than an aeroplane is a cut, not a flight.
  flight(T) {
    const p = this.engine.camera.position, w = this.was, now = this.sf.clock; if (w && w.clock === now && w.x === p.x && w.y === p.y && w.z === p.z) return; const v = w ? [(p.x - w.x) / T, (p.y - w.y) / T, (p.z - w.z) / T] : [0, 0, 0], s = hypot(...v);
    this.was = { x: p.x, y: p.y, z: p.z, clock: now }; this.v = s < 1200 ? v : [0, 0, 0]; this.fast = s < 1200 && s > FAST;
  }
  // Would somebody at this place be made out in this very picture: tall enough by the lens that is on, inside the picture, and before a fast lens a quarter of a second later still? Everybody else may come in later or not at all.
  shows(x, y, z) {
    const c = this.engine.camera, e = c.position, s = 2 * tan(c.fov * PI / 360) * MADE_OUT / SEEN, here = (a, b, d) => hypot(a - e.x, b - e.y, d - e.z) * s < 1 && this.crowd.draw.seen({ x: a, y: b - .5, z: d, H: 1 }, 1); return here(x, y, z) && (!this.fast || here(x - this.v[0] * SOON, y - this.v[1] * SOON, z - this.v[2] * SOON));
  }
  // The same for somebody of a house: they are at a window, and in a room with the lights out after dark nobody is seen.
  counts(q) { return !q.dim && this.shows(q.x, q.y, q.z); }
  // And for a house that is not worked out yet, so that nobody knows who is there: through its panes, or from within.
  matters(H) { const h = this.it.houses.get(H.i), b = this.it.stock.ball(H.i), e = this.engine.camera.position; return !!h?.sides && (h.in && hypot(b[0] - e.x, b[1] - e.y, b[2] - e.z) < b[3] + 1 || h.sides.some(s => (s.open || s.want) && s.wins.some(w => this.shows(w[0], w[1], w[2])))); }
  wish(i) { return this.base.day + ':' + (this.casts.get(i)?.number ?? 0); }

  // ---- every frame
  update(dt, clock) {
    const t0 = performance.now(), it = this.attach(), b = this.crowd.residents?.base; if (!it || !b) return; const jumped = b !== this.base; if (jumped) { if (b.day !== this.base?.day) for (const H of this.houses.values()) for (const q of H.people) this.leave(q); this.base = b; } this.T = (b.T + clock - b.clock + DAY) % DAY; this.clock = clock; if (!this.sf.film?.on) this.flight(max(dt, 1 / 240)); else if (++this.unasked > 400) this.fast = false; // a film that only plays on the screen waits for nobody
    const c = this.engine.camera, eye = this.eye = c.position, zoom = this.zoom = zoomOf(c.fov); this.tick++; if (jumped || this.tick % 6 === 0) this.plan(eye, zoom); let k = 0; for (const H of this.houses.values()) if (H.ready && (jumped || H.fresh || k++ % 6 === this.tick % 6)) this.look(H, eye, zoom, jumped);
    if (jumped || this.tick % 6 === 1) this.choose(); this.serve(this.calm ? 1e9 : 2); if (jumped) this.gauged = -1e9; if (!this.sf.film?.on || this.unasked > 400) this.measure(); /* a film that is drawn has it measured before every picture: missing() */ this.kettles(); this.heed(); this.cost.ms += (performance.now() - t0 - this.cost.ms) * .05;
  }
  // Which houses there are: new ones are asked about, first those that a film has people for, then those one looks into in this picture, then the nearest. Past a fast lens only the first two.
  plan(eye, zoom) {
    const it = this.it, todo = [], t = performance.now(); let wait = 0; for (const H of [...this.houses.values()]) if (!it.houses.has(H.i)) this.forget(H);
    for (const [i, h] of it.houses) { if (!h.rooms) continue; let H = this.houses.get(i); if (!H) this.houses.set(i, H = { i, ready: false, fresh: false, want: null, people: [], rooms: new Map(), lit: new Map(), homes: [], shops: new Set(), spare: [] }); const want = this.wish(i); if (H.want !== want) { if (H.lost?.want === want && t < H.lost.again) { if (H.lost.n < TRIES) wait++; continue; } const b = it.stock.ball(i), first = this.casts.has(i) ? 1e6 : this.matters(H) ? 1e5 : 0; if (first || !this.fast) todo.push([hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3] - first, H, want]); } }
    this.todo = todo.length + wait; todo.sort((a, b) => a[0] - b[0]); for (const [, H, want] of todo) { if (this.jobs >= (this.strict ? BATCH : this.calm ? 1e9 : 2)) break; this.ask(H, want); }
  }
  // One house: who is where now, who of them can be seen, and what light they need.
  look(H, eye, zoom, jumped) {
    const h = this.it.houses.get(H.i); if (!h?.rooms) return; const anew = jumped || H.fresh; H.fresh = false; if (H.guests) this.come(H, this.T); const A = H.stays, T = this.T, need = new Map(), state = new Map(), within = h.in || this.it.here?.i === H.i || this.it.expect?.i === H.i, light = (room, l) => { if (room < 0) return; const was = need.get(room) ?? 0; need.set(room, l === 3 || was === 3 ? (l === 2 || was === 2 ? 4 : 3) : was === 4 ? 4 : max(was, l)); }, inner = H.inner = within ? this.inner(H, h) : null;
    for (const q of H.people) {
      const s = q.now = now(H, q, T, q.now); let want = false, d = 1e9; q.room = -1; q.dim = true;
      if (s >= 0) {
        const o = s * FIELDS, room = q.room = A[o + F.ROOM], l = A[o + F.LIGHT]; light(room, l); state.set(q.home, max(state.get(q.home) ?? 1, l ? 2 : 1));
        if (A[o + F.CLIP] >= 0 && q.size > .45 && !q.strange) { const r = h.rooms.get(room), x = A[o + F.X], y = A[o + F.Y] + (A[o + F.SEAT] ? .3 : 1.1), z = A[o + F.Z]; if (r && r.slot >= 0) { q.x = x; q.y = y; q.z = z; q.dim = false; d = hypot(x - eye.x, y - eye.y, z - eye.z) / zoom; want = d < (within ? 24 : REACH) && (within && d < 24 && (!inner || inner.has(room)) || through(H.rooms.get(room), eye, x, y, z, .9)); } }
      }
      q.d = d; if (want) q.until = this.clock + LINGER; else if (!jumped && q.p && this.clock < q.until && q.until - this.clock <= LINGER && h.rooms.get(q.at.room)?.slot >= 0) want = true; q.want = want; if (q.p && q.now !== q.shown) this.move(q, jumped, eye); if (q.p) { if (q.now !== q.shown) { const l = A[q.shown * FIELDS + F.LIGHT]; light(q.at.room, l); if (l) state.set(q.home, 2); q.d = hypot(q.at.x - eye.x, q.at.y + 1 - eye.y, q.at.z - eye.z) / zoom; } /* still where they were */ this.shine(q, h.rooms.get(q.at.room)); } else if (s >= 0 && (!want || anew || !this.sees(q, A[s * FIELDS + F.ROOM], q.x, q.y, q.z, eye))) { q.free = this.clock + (anew ? ANEW : GLANCE); q.due = s; } // until when they may still appear there: a moment after their place was last out of sight
    }
    if (this.engine.sky.sun.y < -.05) for (const q of H.people) if (!need.get(q.room)) q.dim = true;
    h.brewing = H.people.some(q => q.p && POURS[q.pose] && q.at.kind === 'brew'); // the kettle stands while nobody makes coffee or tea
    if (this.engine.sky.sun.y < .02 && !this.casts.get(H.i)?.homes.some(h => h.shop === undefined)) leftOn(H.rooms.values(), new Set(H.homes), need, state, homesLit(nightHour(this.engine.sky.sun)), H.i, r => glowOf(h.rooms.get(r.id)?.votes), made(h, this.it.stock.rec(H.i)?.lives)); this.lamps(H, h, need, state); // in a film nothing burns that nobody has asked for
  }
  // Kettle and water belong to the room (../interiors/coffee.js), the hands to the crowd: both follow the same clock, which a film may set (sf.inside.pour).
  poured(q, on) { if (!POURS[q.pose] || q.at.kind !== 'brew') return on; const P = this.it.pour?.(q.H.i); return q.pose === 'tea' ? { ...on, when: P?.when ?? on?.when ?? null } : P ? { ...on, own: true, seed: P.seed } : { ...on, seed: 0 }; }
  kettles() { for (const q of this.present) { const tells = POURS[q.pose]; if (!tells || q.at.kind !== 'brew') continue; const on = this.poured(q, q.at.on); if (String(on[tells] ?? '') !== String(q.p.on?.[tells] ?? '')) { this.crowd.change(q.p, { clip: q.pose, on: { ...on } }); if (!q.near) this.solve(q); } } }
  // Who is drawn: the nearest of all who can be seen; the first of them by the crowd itself.
  choose() {
    const L = this.wanted; L.length = 0; for (const H of this.houses.values()) for (const q of H.people) { if (q.want) L.push(q); else if (q.p) { if (this.visible(q, q.at, this.eye)) L.push(q); else this.leave(q); } } L.sort((a, b) => a.d - b.d); let close = 0;
    /* people of a film who are never to be handed from the stored pictures to the crowd before one's eyes (live, see cast()) belong to the crowd from the first picture on */ L.forEach((q, k) => { if (k >= MOST && !(q.p && k < 1.25 * MOST && this.visible(q, q.at, this.eye))) { q.want = false; this.leave(q); return; } const near = close < FEW && (q.d < CLOSE * (q.near ? 1.15 : 1) || !!this.casts.get(q.H.i)?.live); if (near) close++; q.close = near; if (q.p && q.near !== near) this.turnTo(q, near); }); this.wanted = L.filter(q => q.want || q.p); this.cost.near = close; this.cost.people = this.wanted.length;
  }
  // Those who are still missing come as soon as the pictures of what they do are there, a few in a picture; the nearest are asked for first.
  serve(most) {
    if (this.calm) this.measure(true, true); const first = this.strict ? this.wanted.filter(q => !q.p && this.counts(q)) : this.wanted; for (const q of first.length || this.fast ? first : this.wanted) { if (most <= 0) break; if (q.p || !q.want || q.now < 0) continue; if (q.coming?.now !== q.now) { if (this.waitsFor.size < (this.strict ? MOVES : this.calm ? 1e9 : AT_ONCE) && !this.rests()) this.call(q); continue; } if (!q.coming.keys || !this.lights(q, q.coming.e) || this.taken(q) || !this.mayCome(q)) continue; this.enter(q); most--; }
  }
  // Nobody appears in a place one is looking at: only where it cannot be seen, or has just come into sight. A still picture and a film ask for everybody before anything is seen.
  mayCome(q) { return this.calm || this.strict || q.due === q.now && this.clock < q.free && q.free - this.clock <= ANEW || !this.visible(q, q.coming.e, this.eye); }
  // Asks for the pictures of what somebody does now, before they are seen there.
  call(q) { const e = line(q.H, q, q.now), c = q.coming = { now: q.now, e, pose: poseAt(e), keys: null, lost: false }; this.pictures(q, e, c.pose, (K, again) => { if (K) c.keys = K; else if (!again) c.lost = true; else if (q.coming === c) q.coming = null; }); }
  // Does somebody who has not left yet still have the place?
  taken(q) { const o = q.now * FIELDS, id = q.H.stays[o + F.PLACE]; return q.H.people.some(x => x !== q && x.p && x.at.place === id && x.at.kind !== 'bed'); }

  // ---- one person
  // Eyes that a film steers. Before the crowd poses them, so that it counts for this picture.
  heed() {
    for (const q of this.present) {
      const s = this.sights.get(q.H.i + '/' + q.look); if (!s && !q.sees) continue; q.sees = !!s; q.p.look = s ?? null; if (s && q.near) upwards(q.p);
      timed(q.p, s, this.clock);
    }
  }
  // Whoever leans over a child's homework points at a line of it, and the child looks up at them: each has to know the other (../assets/folk/act). Whoever was there first goes over to that.
  pair(q) {
    const other = PAIR[q.pose], o = other && this.present.find(o => o !== q && o.H === q.H && o.pose === other && o.at.room === q.at.room && !o.mate?.p && hypot(o.at.x - q.at.x, o.at.z - q.at.z) < 1); if (!o) return; q.mate = o; o.mate = q; if (o.p.body) this.crowd.change(o.p, { clip: o.pose, on: { ...o.p.on } }); const [a, b] = q.pose === 'over' ? [q, o] : [o, q]; a.p.on.to = b.p; b.p.on.by = a.p;
  }
  alone(q) { const o = q.mate; q.mate = null; if (!o || o.mate !== q) return; o.mate = null; if (o.p) { const { to, by, ...on } = o.p.on; this.crowd.change(o.p, { clip: o.pose, on }); } }
  seed(q) { return 11 + q.id % 99991; }
  enter(q) {
    const { e, pose, keys } = q.coming; Object.assign(q, { at: e, pose, keys, coming: null }); const C = this.crowd, dr = C.draw, sits = sitting(e), p = q.p = C.addStanding({ variant: q.look ?? this.seed(q), clip: q.pose, x: e.x, y: e.y, z: e.z, heading: e.heading, seed: this.seed(q), tall: q.size, age: q.age, ground: null, on: { ...this.poured(q, e.on) }, ...(sits ? { drop: e.seat } : {}) }); if (q.look) { p.keen = 1.6; if (p.b) p.b.blunt = .015; } /* made for the film: their hair grows strand by strand before one sees how it is painted (folk/cast.js, lines) */ q.shown = q.now; q.last = null; q.near = q.new = true; this.present.push(q); this.turnTo(q, q.close); q.mix = 1; q.last = null;
    dr.out.set(q.keys.rows.subarray(0, ROW), p.row * ROW); dr.fresh(p.row); this.shine(q, this.it.houses.get(q.H.i)?.rooms.get(e.room)); this.pair(q); return p; // the row may have been somebody else's
  }
  leave(q) { if (!q.p) return; q.coming = q.keys && { now: q.shown, e: q.at, pose: q.pose, keys: q.keys, lost: false }; /* should they be seen again in a moment */ this.alone(q); this.crowd.remove(q.p); const k = this.present.indexOf(q); if (k >= 0) this.present.splice(k, 1); q.p = q.at = null; q.near = false; q.shown = -1; }
  // Whose turn it is to pose them: the crowd's, or the pictures from the helper. Until those have come they stay as they were last seen.
  turnTo(q, near) { const S = this.crowd.stands, k = S.indexOf(q.p); if (near && k < 0) S.push(q.p); else if (!near && k >= 0) S.splice(k, 1); if (q.near !== near) { q.mix = 0; q.last = near ? null : this.crowd.draw.out.slice(q.p.row * ROW, (q.p.row + 1) * ROW); if (!near) keep(q.live ??= [], q.p); /* what they held in the crowd's last pose */ } q.near = near; if (!near && !q.keys) this.solve(q); }
  // The next thing of the day. In the same place they go over to it as one watches; to another place only while nobody can see them.
  move(q, jumped, eye) {
    const gone = q.now < 0 || q.H.stays[q.now * FIELDS + F.CLIP] < 0, seen = !jumped && this.visible(q, q.at, eye); if (gone) { if (!seen) this.leave(q); return; } const e = line(q.H, q, q.now);
    if (!jumped && e.place === q.at.place && e.kind === q.at.kind) { const clip = poseAt(e), sits = sitting(e); e.lit = q.at.lit; q.at = e; q.shown = q.now; if (clip !== q.pose) { this.alone(q); q.pose = clip; this.crowd.change(q.p, { clip, on: { ...this.poured(q, e.on) }, x: e.x, y: e.y, z: e.z, heading: e.heading, ...(sits ? { drop: e.seat } : {}) }); this.pair(q); if (q.near) q.keys = null; else this.solve(q); } return; }
    if (jumped) { this.leave(q); return; } if (seen || this.visible(q, e, eye) || this.taken(q)) return; if (q.coming?.now !== q.now) { this.call(q); return; } const c = q.coming; if (!c.keys || !this.lights(q, c.e)) return; this.leave(q); q.coming = c; if (q.want) this.enter(q);
  }
  // The rooms of a house one may look into from the one where one stands, and how many doors or stairs lie between: whoever is behind walls is not drawn and takes nobody's place among the near ones. null: one stands outside, or in a room that is not built yet.
  inner(H, h) {
    const me = this.it.here; if (me?.i !== H.i || !(me.slot >= 0)) return null; const far = new Map([[me.id, 0]]);
    for (const [id, n] of far) { const r = h.rooms.get(id); if (n === DOORS || !(r?.slot >= 0)) continue; for (const to of [...(r.doors ?? []).map(d => d.to), r.up, r.down]) if (h.rooms.has(to) && !far.has(to)) far.set(to, n + 1); } return far;
  }
  visible(q, e, eye) { return this.sees(q, e.room, e.x, e.y + (e.seat ? .3 : 1.1), e.z, eye); }
  // Does one see this spot of a house (y: at the height of the chest)? From outside through a pane that is open, from inside if there are not too many doors between.
  sees(q, room, x, y, z, eye) {
    const h = this.it.houses.get(q.H.i); if (!h || !h.in && !h.sides.some(s => s.open) || !this.crowd.draw.seen({ x, y: y - 1.2, z, H: 2 }, 1)) return false; const me = this.it.here;
    return h.in && me?.i === q.H.i ? (q.H.inner?.get(room) ?? (room === me.id ? 0 : 9)) <= DOORS || through(q.H.rooms.get(room), eye, x, y, z, .35) /* across a yard */ : h.in || through(q.H.rooms.get(room), eye, x, y, z, .35);
  }
  // The light at their place as it was last measured, the window or lamp their eyes mirror, and the room with the tables of its windows and lamps, by which a face close to the lens lights itself.
  shine(q, r) {
    if (!r || r.slot < 0) return; const e = q.at, pane = q.near && q.d < GLINT && q.p.head ? glint(this.it.light, r.slot, q.p.head, this.engine.plain, q.pane ??= { to: [0, 0, 0], half: [0, 0], shine: [0, 0, 0], across: [1, 0] }) : null, from = q.from ??= { room: r, of: this.it.light, here: null }; from.room = r; from.here = e.lit ?? null; this.crowd.lit(q.p, e.lit?.l ?? this.it.lightAt(r, ...this.headAt(q, e)), pane, from);
  }

  // ---- light
  // What a place in a room gets from its windows, its lamps and its walls only the graphics card knows (../assets/folk/face/light.js). It follows from the room, the place and the hour, not from how near the lens is or what the page has shown before: everybody has their light from there, far and near, and nobody is seen before it is known. lightAt() of the rooms is a guess, off by up to nine times beside a sunny window; it counts only where nothing can be measured at all.
  gauges() { this.gauge = null; import('../assets/folk/face/light.js').then(async m => { const g = new m.Gauge(this.engine, this.it.light); await g.ready; this.gauge = g; }).catch(e => { console.error('[sf] light on people at home', e); this.gauge = false; }); } // null: not built yet, false: cannot be had
  // Where it is measured: at their head, as their place has it, whatever they do there just now.
  headAt(q, e) { const H = (q.p?.H ?? this.crowd.variant(q.look ?? this.seed(q)).it.H * q.size) || 1.7; return [e.x, e.y + { lie: .2 / H, ground: .6, sit: .46, stand: .91 }[bodyAt(e)] * H, e.z]; }
  lineOf(q, e) { return this.it.houses.get(q.H.i)?.rooms.get(e.room)?.slot ?? -1; }
  // Is the light at a place known, for this hour and for the room as it stands there now?
  lights(q, e) { const l = e.lit; return this.gauge === false || !!l && l.base === this.base && l.line === this.lineOf(q, e) && abs(this.clock - l.clock) < 30; }
  // Has it measured for everybody who is there and for whoever is about to come. now: at once, for a still picture and for every picture of a film; else every OFTEN milliseconds and a few pictures late, those first for whom it is longest ago. come: only for those who are about to come
  measure(now = false, come = false) {
    const g = this.gauge, t = performance.now(), { base, clock } = this; if (!g || !now && this.gauging) return; const L = [], put = (q, e) => { const s = this.lineOf(q, e); if (s >= 0) L.push([e, [...this.headAt(q, e), s], q]); }; for (const q of this.wanted) { const e = (!q.p || q.coming?.now === q.now) && q.coming?.keys && q.coming.e; if (e && !this.lights(q, e)) put(q, e); } const first = L.length;
    if (!come && (now || t - this.gauged > OFTEN)) { for (const q of this.present) put(q, q.at); this.gauged = t; if (!now && L.length > g.rows) L.push(...L.splice(first).sort((a, b) => (a[0].lit?.t ?? 0) - (b[0].lit?.t ?? 0))); } if (!L.length) return;
    const keep = (K, R) => K.forEach(([e, p, q], i) => { const m = R[i]; e.lit = { line: p[3], l: m?.l ?? this.it.lightAt(this.it.houses.get(q.H.i)?.rooms.get(e.room), p[0], p[1], p[2]) ?? [0, 0, 0], from: m?.from ?? null, base, clock, t }; if (q.p && q.at === e) this.shine(q, this.it.houses.get(q.H.i)?.rooms.get(e.room)); });
    if (now) { for (let k = 0; k < L.length; k += g.rows) { const K = L.slice(k, k + g.rows); keep(K, g.now(K.map(l => l[1]))); } return; }
    const K = L.slice(0, g.rows); this.gauging = true; g.ask(K.map(l => l[1])).then(R => keep(K, R), () => {}).then(() => { this.gauging = false; });
  }
  // Asks for new pictures of somebody who is there: because they do something else now, or have gone further away.
  solve(q) { const mine = q.solving = {}; this.pictures(q, q.at, q.pose, (K, again) => { if (q.solving !== mine) return; if (!K) { if (again) q.solving = null; return; } if (!q.p) return; if (q.keys && !q.near) { q.mix = 0; keep(q.live ??= [], q.p); } q.keys = K; }); }
  pictures(q, e, pose, put) {
    const w = this.poser(), id = ++this.number, [n, step] = PICTURES[pose] ?? USUAL, v = this.crowd.variant(q.look ?? this.seed(q)), sits = sitting(e); this.waitsFor.set(id, put); w.postMessage({ id, look: v.id, tall: q.size, age: q.age, seed: this.seed(q), clip: pose, on: this.poured({ H: q.H, pose, at: e }, e.on), x: e.x, y: e.y, z: e.z, heading: e.heading, drop: sits ? e.seat : .45, n, step, at: 0 });
  }
  poser() {
    if (this.pw) return this.pw; const w = this.pw = new Worker(new URL('./athome/poser.worker.js', import.meta.url), { type: 'module' }), A = this.crowd.A;
    w.onerror = e => { console.error('[sf] helper of poses at home', e.message); w.terminate(); if (this.pw !== w) return; this.pw = null; const n = (this.broke?.n ?? 0) + 1, L = [...this.waitsFor.values()]; this.broke = { n, again: later(n) }; this.waitsFor.clear(); for (const put of L) put(null, n < TRIES); }; // the next one is made when somebody needs it
    w.onmessage = ({ data: d }) => { this.broke = null; const put = this.waitsFor.get(d.id); this.waitsFor.delete(d.id); if (d.error) console.error('[sf] pose at home', d.error); put?.(d.rows ? { rows: d.rows, turns: turns(d.rows, d.n, ROW), n: d.n, step: d.step, place: d.place, things: d.things.map(t => (t ? [A.things[t[0]], t[1]] : null)), items: d.items } : null); };
    w.postMessage({ open: { people: [...A.people, ...(A.guests ?? [])].map(({ k, it, id }) => ({ k, it, id })), things: A.things } }); return w;
  }

  // The helper of the poses has just broken: nobody asks for another one yet.
  rests() { return !!this.broke && performance.now() < this.broke.again; }

  // After the crowd: whoever is further away gets their pose from the pictures. Whoever comes nearer or goes further away passes over from the one to the other within half a second.
  pose(dt, clock) {
    if (!this.present.length) return; const t0 = performance.now(), dr = this.crowd.draw, out = dr.out, film = !!this.engine.shutter; for (const q of this.present) {
      const p = q.p, o = p.row * ROW, K = q.keys, late = q.near && waits(p); if (film && !late) { q.mix = 1; q.last = null; } /* a film lets the city stand nearly still: who passed over would be caught between two poses for a whole scene. A picture of it is also the same whatever was seen before it */ let part = 1; if (q.near && !late && (q.mix >= 1 || !K)) { q.new = false; q.last = null; continue; }
      if (!K) { if (!q.near) { dr.hold(p.row); if (!q.solving && !this.rests()) this.solve(q); } continue; } if (late) { q.mix = 0; if (p.was) p.was.seen = false; } /* nobody sees them stand about until the crowd has their pose: that lies under the stored pictures (../assets/folk/change.js), and from those they go over to it */ if (!q.new && !dr.seen(p, 1.5) && p.far > 5) { dr.hold(p.row); continue; }
      const round = ROUND.has(q.pose), u = clock / K.step + (round ? 0 : p.seed * .37), N = round ? K.n : 2 * (K.n - 1), v = ((u % N) + N) % N, w = round || v < K.n - 1 ? v : N - v, k = min(round ? K.n - 1 : K.n - 2, floor(w)), next = (k + 1) % K.n, f = w - k, a = k * ROW, b = next * ROW, R = K.rows, g = 1 - f;
      if (q.mix < 1) { if (q.near && !late) keep(q.live ??= [], p); /* what they hold in the crowd's pose of this moment */ q.mix = min(1, q.mix + max(dt, 1e-3) * 2); const m = q.mix * q.mix * (3 - 2 * q.mix), far = part = late ? 1 : q.near ? 1 - m : m, L = q.near ? NOW : q.last ??= out.slice(o, o + ROW); if (q.near) NOW.set(out.subarray(o, o + ROW)); if (K.turns[k]) blend(PIC, 0, R.subarray(a, a + ROW), R.subarray(b, b + ROW), f, p.v.it.bind); else for (let i = 0; i < ROW; i++) PIC[i] = R[a + i] * g + R[b + i] * f; blend(out, o, L, PIC, far, p.v.it.bind); if (q.mix >= 1) q.last = null; }
      else { if (K.turns[k]) blend(out, o, R.subarray(a, a + ROW), R.subarray(b, b + ROW), f, p.v.it.bind); else for (let i = 0; i < ROW; i++) out[o + i] = R[a + i] * g + R[b + i] * f; if (!q.near) q.last = null; }
      const j = f < .5 ? k : next, t = K.things[j]; p.thing = t?.[0] ?? null; p.thingMode = t?.[1] ?? 0; p.count = K.items[k].length || K.items[next].length ? carry(q.held ??= [], K.items[k], K.items[next], f) : 0; p.items = p.count ? q.held : null; if (K.place) p.place = K.place; if (part < 1 && q.live) pass(q.both ??= [], q.live, p, part); /* what they hold passes over as they do */ if (q.new) { q.new = false; dr.fresh(p.row); }
    } this.cost.ms += (performance.now() - t0) * .05;
  }

  // ---- lamps
  // What burns in a house after dark: all lamps where somebody works or eats, one where they rest or where one was left on, the television where they watch, none where they sleep. Rooms shared by the house and homes nobody is known to live in stay as they were, and get back what was switched there for people who are gone: the cast of a film, those of another day.
  // By day the rooms decide by their own light, and only hear who is there (../interiors/host.js): r.folk 2 somebody in this room needs light, 1 somebody of this home is up, 0 nobody is, or nobody lives there, unset where nothing is known of the house on this day; r.sleeps: somebody is asleep in it. The television runs by day as well when somebody watches.
  lamps(H, h, need, state) {
    const it = this.it, sun = this.engine.sky.sun, t = max(0, min(1, (.02 - sun.y) / .11)), night = t * t * (3 - 2 * t), lived = new Set(H.homes); for (const r of h.rooms.values()) {
      const shop = H.shops.has(r.home), known = lived.has(r.home), w = need.get(r.id), folk = shop || r.home < 0 || !H.homes.length ? undefined : !known ? 0 : w > 0 ? 2 : state.get(r.home) === 2 ? 1 : 0, sleeps = w === 0; if (r.folk !== folk || !!r.sleeps !== sleeps) { r.folk = folk; r.sleeps = sleeps; if (r.live) it.host?.live(r); }
      if (!known && !shop) { if (H.lit.delete(r.id) && (r.on !== undefined || r.tv !== undefined)) { r.on = r.tv = undefined; if (r.slot >= 0) it.burn(r); } continue; } const dark = night > .1 + .8 * chance(r.i, r.id), n = max(1, r.lamps), l = dark ? w ?? (shop ? -1 : 0) : -1, on = l < 0 ? undefined : l === 0 ? false : l === 2 || l === 4 ? true : r.screen && l === 3 ? .5 : n > 1 ? 1 / n : true, tv = w >= 3 ? 1 : l < 0 ? undefined : 0;
      if (r.on === on && r.tv === tv && H.lit.get(r.id) === r.slot) continue; H.lit.set(r.id, r.slot); r.on = on; r.tv = tv; if (r.slot >= 0) it.burn(r);
    }
  }

  // ---- for films, tests and still pictures
  at(i) { const H = this.houses.get(i); if (!H?.ready) return []; return H.people.map(q => { const s = now(H, q, this.T); return s < 0 ? null : line(H, q, s); }).filter(Boolean); }
  // Everything that can be done now for everybody who ought to be seen from here at this moment, without letting time pass → how many are still on their way, or -1 if there are no rooms yet. free: people may change their place before one's eyes, for nobody has seen anything yet. strict: only those count whom one would make out in this picture, and the others come after them (missing)
  round(free = false, strict = false) {
    const it = this.attach(), C = this.crowd, b = C.residents?.base; if (!it || !b) return -1; const { calm } = this, c = this.engine.camera, eye = this.eye = c.position, zoom = this.zoom = zoomOf(c.fov); free ||= b !== this.base; this.base = b; this.clock = this.sf.clock; this.T = (b.T + this.clock - b.clock + DAY) % DAY; this.calm = true; this.strict = strict; if (!strict) this.fast = false; C.draw.cull(c);
    try { this.plan(eye, zoom); for (const H of this.houses.values()) if (H.ready) this.look(H, eye, zoom, free); this.choose(); this.serve(1e9); } finally { this.calm = calm; this.strict = false; }
    let n = 0; if (!strict) n = this.todo + this.jobs; else for (const H of this.houses.values()) if ((H.asked || H.want !== this.wish(H.i)) && !this.given(H) && this.matters(H)) n++; for (const q of this.wanted) if (q.want && !q.p && !(q.coming?.now === q.now && q.coming.lost) && !this.taken(q) && (!strict || this.counts(q))) n++;
    for (const q of this.present) if (q.near && waits(q.p)) { if (!C.acts) { C.more(); if (!strict || this.counts(q)) n++; continue; } C.acts.ready(q.p); q.p.done = q.p.clip; if (free || q.new) q.p.was = null; } this.heed(); return n;
  }
  missing() { const f = this.sf.film; this.flight(1 / ((f?.on && f.F?.fps) || 60)); this.unasked = 0; const n = this.round(false, true); if (n <= 0) this.measure(true); return max(0, n) + (this.called ?? 0) + this.nearby(f); }
  // Whoever the lens of a film comes near to in this picture or in the next seconds, at home, on the street or in a car, has head, hands and pictures for that before the picture is taken, and keeps them (../assets/folk/near.js). While only the light of a film is measured, or the lens rushes past, it makes no difference.
  nearby(f) { const D = this.crowd.draw; if (!f?.on || !f.F?.at || f.metering || this.fast || !D.L?.slots) return 0; if (this.lens?.F !== f.F || this.lens.sec !== f.sec) this.lens = { F: f.F, sec: f.sec, ways: ahead(f) }; return details(D, this.engine.camera, this.lens.ways); }
  // Everybody in their place, as if they had been there all along: for a still picture and before a film begins.
  async settle(most = 40000) {
    for (const t0 = performance.now(); performance.now() - t0 < most;) { const n = this.round(true); if (n < 0) return false; if (!n) break; await nap(15); } for (const q of this.present) { q.mix = 1; q.p.was = null; } await this.crowd.draw.settle(this.engine.camera); this.measure(true); return true;
  }
  async all(i, { most = 30000 } = {}) {
    const good = () => { const H = this.houses.get(i), h = this.it?.houses.get(i); return !!H?.ready && !H.fresh && (H.want === this.wish(i) || this.given(H)) && !!h?.rooms && H.people.every(q => !q.want || this.stands(q)); }; for (const t0 = performance.now(); performance.now() - t0 < most;) { const was = this.calm; this.calm = true; try { await this.settle(2000); } finally { this.calm = was; } if (good()) return this.at(i); await nap(30); } return this.at(i);
  }
  // Somebody of a cast looks up from what they do to a place; while a film is on never to where its lens is (../assets/folk/face.js, shun). who: the name of their body; at: [x, y, z]; share: from 0 (their eyes stay on what lies before them) to 1 (eyes and head are on that place). Told anew for every picture, because a film may let the city stand nearly still meanwhile; null: they look where they like again
  eyes(i, who, at, share = 1, smile = .4) { if (at) this.sights.set(i + '/' + who, { v: 1, head: [...at], share, smile }); else this.sights.delete(i + '/' + who); }
  // What people of a film do besides, in the film's own seconds: in a city that it lets go by slowly nothing of it would be seen else. t: second of the film; eye: [x, y, z] of its lens, which nobody is told. The words stand beside the others in cast():
  //   turns: [[from, to, who], …] they look at somebody of the house (the name of a body), at whoever else is in the film (seen: name → [x, y, z] or null) or at a place [x, y, z]; laughs: [from, to]; dips: [from, to] they are asleep, chin on the chest and eyes shut, and then the head sinks still further;
  //   leans: [[from, to, ahead, side], …] they sit or stand so many degrees further ahead (less than 0: further back) and to their right (less than 0: left) than their pose has them, while their hands stay where they are
  //   cue: the second at which it happens that their pose is about: the card is half way down to the table. The whole course of their pose then runs by the seconds of the film. Each begins at from and is there AFTER seconds later; to may be left out
  act(i, t, eye, seen) { for (const w of this.casts.get(i)?.acts ?? []) { const k = i + '/' + w.look, s = sight(w, t, who => this.headOf(i, who) ?? seen?.(who)); if (s) this.sights.set(k, s); else this.sights.delete(k); } }
  // The same words for anybody else a film has put somewhere, on a roof for instance. p: what crowd.addStanding() gave; where: name → [x, y, z] of whoever they turn to. To be told anew for every picture, before the crowd poses them
  gaze(p, words, t, eye, where = () => null) { const s = sight(words, t, where); p.look = s; if (s) upwards(p); timed(p, s, this.sf.clock); }
  headOf(i, who) { const q = this.present.find(q => q.H.i === i && q.look === who); return q ? (q.near && q.p.head ? [...q.p.head] : [q.at.x, q.at.y + (q.at.seat ? .78 : 1.55), q.at.z]) : null; }
  // Looks that are not among those of the city (../assets/folk/guests.js) are sent for; a film waits until they are there (missing), and then they take their places. For whoever does not come somebody is found who suits.
  send(i, homes, away) {
    const C = this.crowd, cast = this.casts.get(i);
    C.invite([...new Set(away)]).catch(e => { console.error('[sf] guests at home', e); return away; }).then(left => { this.called--; this.pw?.postMessage({ more: (C.A.guests ?? []).map(({ k, it, id }) => ({ k, it, id })) }); if (this.casts.get(i) === cast) this.cast(i, homes.map(h => (h.people ? { ...h, people: h.people.map(x => (left.includes(x.look) ? { ...x, look: undefined } : x)) } : h))); });
  }
  // Puts people of a film into the homes of a house, for the whole day. homes: [{ home, people, live }]      home: number of the home in the plan; left out, the one nearest to the first `near` of its people; live: the crowd poses them anew in every picture however far they are, as long as they are few, so that nothing about them changes when the lens comes close
  //   people: [{ age, sex: 1 man, 2 woman, does, near, at, clip, look, tall, mate }]      does: a word of DOING (athome/doing.js) or a list [[from hour, to hour, word], …]; near: [x, y, z] a place in the world they keep close to, such as the window they are to be seen in;
  //   at: kind of place (athome/places.js) they should have, clip: the pose they should show there; look: name of the body (crowd.variants), left out: one that suits; tall: as in the files, 180 is as the body was made
  //   or exactly there: at: [x, y, z] of the world, y anywhere in the storey; faces: [x, y, z] what they are turned to; seat: how high they sit, left out: they stand, kneel or lie, as clip has it; clip and on: pose and its sizes as in ../assets/folk/poses.js; elsewhere on holds only what shall differ from the sizes of their place
  //   or guests in a restaurant, a café or a bar of the house: { shop: true, near: [x, y, z] close to its window, full: 0 to 1, how many of its seats are taken, seed } (athome/shops.js)
  cast(i, homes) {
    const away = (homes ?? []).flatMap(h => h.people ?? []).map(x => x.look).filter(n => typeof n === 'string' && !this.crowd.A.by[n]); if (away.length && this.crowd.invite) { this.called = (this.called ?? 0) + 1; setTimeout(() => this.send(i, homes, away)); } // after the lines below; a film waits from now on
    for (const k of [...this.sights.keys()]) if (k.startsWith(i + '/')) this.sights.delete(k); if (!homes) { this.casts.delete(i); return; } const A = this.crowd.A, used = new Set(), sexOf = s => (s === 1 || s === 'm' ? 'm' : 'f'), sec = h => ((h + 20) % 24) * 3600; const body = (x, n) => { const l = A.people.map(v => [abs(v.it.age - x.age) + (used.has(v.id) ? 9 : 0) + (v.it.child !== undefined && !!v.it.child !== x.age < 15 ? 40 : 0) + chance(n, v.k), v]).filter(q => q[1].it.sex === sexOf(x.sex)).sort((a, b) => a[0] - b[0]); return l[0][1].id; };
    const list = homes.map((h, j) => h.shop !== undefined ? { shop: h.shop, near: h.near, full: h.full, seed: h.seed ?? i * 7 + j, people: [], bodies: A.people.map(v => [v.id, v.it.sex, v.it.age, !!v.it.child]) } : ({ home: h.home, people: h.people.map((x, k) => { const look = x.look ?? body(x, i * 7 + j * 31 + k); used.add(look); const does = Array.isArray(x.does) ? x.does.map(([a, b, d]) => [sec(a), sec(b) || DAY, DO[d], x.group ?? 0]).sort((a, b) => a[0] - b[0]) : [[0, DAY, DO[x.does ?? 'rest'], x.group ?? 0]], first = Array.isArray(x.does) ? x.does[0][2] : x.does ?? 'rest'; return { p: 900000 + (i % 1000) * 100 + j * 10 + k, look, tall: x.tall ?? 180, age: x.age, sex: sexOf(x.sex) === 'm' ? 1 : 2, mate: x.mate ?? -1, guest: false, kin: true, near: x.near ?? null, stays: does, on: Array.isArray(x.at) ? null : x.on ?? null, ...(Array.isArray(x.at) ? { spot: { at: x.at, heading: x.faces ? Math.atan2(x.at[0] - x.faces[0], x.at[2] - x.faces[2]) : x.heading ?? 0, seat: x.seat ?? 0, clip: x.clip ?? WANTS[first][0][2][0], on: x.on ?? {} } } : x.at || x.clip ? { want: [[x.at ?? WANTS[first][0][0], -40, [x.clip ?? WANTS[first].find(w => w[0] === x.at)?.[2][0] ?? WANTS[first][0][2][0]]], ...WANTS[first]] } : {}) }; }) })); this.casts.set(i, { number: ++this.casting, homes: list, live: homes.some(h => h.live), acts: homes.flatMap((h, j) => (h.people ?? []).map((x, k) => ({ turns: x.turns, laughs: x.laughs, dips: x.dips, leans: x.leans, cue: x.cue, look: list[j].people[k].look }))).filter(x => x.sees || x.turns || x.laughs || x.dips || x.leans || x.cue !== undefined) });
  }
}

// One person of a house on the page. now, shown: the line of their day they are at and the one they are shown at, p: the same person in the crowd or null, at: where they stand there, d: how far away.
const somebody = (H, id, q) => ({ ...q, id, H, size: .4 + (q.tall ?? 180) / 300, now: -1, shown: -1, at: null, room: -1, p: null, keys: null, near: false, want: false, coming: null, d: 1e9, until: -9, mix: 1 });

// What the words of a film come to at its second t (see act()): where head and eyes go and by how much, how far they lean, laugh or let the head sink, and at which second of their pose they are. null: they do as they like
export function sight({ turns = [], laughs, dips, leans = [], cue }, t, where) {
  const on = s => (s ? ease(min(t - s[0], (s[1] ?? 1e9) - t) / AFTER) : 0), L = turns.map(([a, b, who]) => [a, b ?? 1e9, Array.isArray(who) ? who : where(who)]).filter(l => l[2]), all = [...L, laughs, dips, ...leans].filter(Boolean);
  if (cue === undefined && (!all.length || t < min(...all.map(s => s[0])) - 3 || t > max(...all.map(s => s[1] ?? 1e9)) + 3)) return null;
  const lean = [0, 0]; for (const [a, b, ahead, side = 0] of leans) { const v = on([a, b]) * PI / 180; lean[0] += ahead * v; lean[1] += side * v; } let w = 0; const head = [0, 0, 0]; for (const l of L) { const v = on(l) + 1e-6; w += v; for (let c = 0; c < 3; c++) head[c] += l[2][c] * v; } // from one to the next in a straight line
  return { v: 1, head: w ? head.map(c => c / w) : null, share: min(1, max(0, w - 1e-5)), smile: .4, laugh: on(laughs), dip: on(dips), doze: !!dips, lean, t, u: cue === undefined ? undefined : t - cue };
}
// Their pose runs by the seconds of the film. Acts that know their moment are told when it is to be.
function timed(p, s, clock) { if (s?.u === undefined) { p.phase = 0; if (p.on) delete p.on.at; } else if (p.on && p.body?.st?.key !== undefined) p.on.at = clock - s.u; else p.phase = moment(p.body) + s.u - clock - p.seed * 3.7; }

const LAUGH = { smileL: 1.15, smileR: 1.1, cheeks: .95, squint: .6, dimple: .3, jaw: .48, upperUp: .5, lowerDown: .15, browUpL: .34, browUpR: .3, browDown: -.16 }; // what a face does then, on top of what it does anyway (../assets/folk/face.js)
// Who eats or works has places of their own for the eyes (../assets/folk/act). This lays the look that a film asks for over them: head and eyes go there by its share, the eyes first, with a little of a smile.
function upwards(p) {
  const b = p.body; if (!b || b.upwards) return; const { def } = b; b.upwards = true;
  b.def = { ...def, at(me, S, st, t, time) { def.at(me, S, st, t, time); const l = me.p.look, h = st.at; if (l?.share === undefined) return; if (!S.look) S.see(h?.[0] ?? 0, h ? h[1] + .01 : me.lips - .25, h?.[2] ?? .8, .62, 1.6); S.free = l.share; S.smile = max(S.smile, l.smile * l.share); const k = l.laugh; if (k) { S.nod -= .2 * k; S.pitch -= .08 * k; S.bend += .022 * k * sin(27 * l.t); S.add = { ...S.add }; for (const n in LAUGH) S.add[n] = (S.add[n] ?? 0) + LAUGH[n] * k; } if (l.doze) { S.nod = min(.92, max(S.nod, .48) + .36 * l.dip); S.tilt += S.tilt < 0 ? -.08 : .08; S.bend += .03 + .05 * l.dip; S.shut = 1; } if (l.lean) { S.pitch += .6 * l.lean[0]; S.bend += .4 * l.lean[0]; S.roll += l.lean[1]; } } };
}

// What shines brightest around somebody in a room, as seen from their head h: by day a window, after dark a lamp. Their eyes mirror it (../assets/folk/draw.js). light: the table of the rooms (../interiors/light.js), sky: light of the hour. Fills pane, the same object in every picture: to: from the head to its middle, half: half its width and height, across: along its width, shine: how bright.
// What a window looks out on is only known to the graphics card; here it is sky down to 18 degrees above the horizon, then the houses opposite; a drawn curtain (clear) lets little of it through.
export function glint(light, slot, h, sky, pane) {
  const D = light.data, W = D.length / 4 / 1024, o = slot * W * 4, q = (i, c) => D[o + i * 4 + c], world = (x, z) => [q(1, 0) * x + q(1, 2) * z, q(1, 1) * x + q(1, 3) * z], sh = sky.uSH.value, sun = sky.uSunCol.value, up = max(sky.uSun.value.y, 0), lamps = light.u.uLampOn.value; let best = 0;
  const put = (e, x, y, z, w, u, a, s) => { if (e <= best) return; best = e; pane.to[0] = x; pane.to[1] = y; pane.to[2] = z; pane.half[0] = w; pane.half[1] = u; pane.across[0] = a[0]; pane.across[1] = a[1]; for (let c = 0; c < 3; c++) pane.shine[c] = s[c]; };
  for (let i = 0; i < D[o + 15]; i++) {
    const k = 6 + i * 5; if (q(k, 3) !== 0) continue; const [a, b] = world(q(k, 0), q(k, 2)), x = q(0, 0) + a - h[0], y = q(0, 1) + q(k, 1) - h[1], z = q(0, 2) + b - h[2], n = world(q(k + 2, 0), q(k + 2, 1)), far = -(x * n[0] + z * n[1]); if (far < .05) continue; const w = hypot(q(k + 1, 0), q(k + 1, 1)), u = q(k + 1, 2), d2 = x * x + y * y + z * z, open = min(1, max(0, (y + u - .32 * hypot(x, z)) / (2 * u))), clear = min(1, q(k + 2, 2) + .3 * q(k + 2, 3)), s = [0, 0, 0];
    for (let c = 0; c < 3; c++) { const v = m => sh[m].getComponent(c), S = max(0, v(0) * .886227 + (-v(2) * n[1] - v(3) * n[0]) * 1.023327 + v(7) * n[0] * n[1] * .858086 + v(6) * .247708 * (3 * n[1] * n[1] - 1) + v(8) * .429043 * n[0] * n[0]) / Math.PI, G = (sun.getComponent(c) * up + v(0) * .886) / Math.PI; s[c] = (S * open + G * .42 * (1 - open)) * clear; }
    put((s[0] + s[1] + s[2]) * 4 * w * u * far / Math.sqrt(d2) / d2, x, y, z, w, u, world(q(k + 1, 0) / w, q(k + 1, 1) / w), s);
  }
  for (let i = 0; i < D[o + 19]; i++) { const k = 36 + i * 2, m = q(k + 1, 3) * lamps; if (m <= 0) continue; const [a, b] = world(q(k, 0), q(k, 2)), x = q(0, 0) + a - h[0], y = q(0, 1) + q(k, 1) - h[1], z = q(0, 2) + b - h[2], r = q(k, 3), s = [0, 1, 2].map(c => q(k + 1, c) * m), v = min(.15, max(.05, r)); put((s[0] + s[1] + s[2]) * Math.PI * r * r / (x * x + y * y + z * z), x, y, z, v, v, [1, 0], s); }
  return best > 0 ? pane : null;
}

// Does the line from the eye to a place in room R go through one of its windows? more: so many metres to spare around the glass.
export function through(R, eye, x, y, z, more) {
  for (const w of R?.wins ?? []) { const a = (eye.x - w.x) * w.n[0] + (eye.z - w.z) * w.n[1], b = (x - w.x) * w.n[0] + (z - w.z) * w.n[1]; if (a < .02 || b > 0) continue; const t = a / (a - b), u = eye.x + (x - eye.x) * t - w.x, v = eye.z + (z - eye.z) * t - w.z; if (abs(v * w.n[0] - u * w.n[1]) < w.half + more && abs(eye.y + (y - eye.y) * t - w.y) < w.high + more) return true; } return false;
}
// The second in the course of somebody's pose (../assets/folk/act) that shows best what they do: the hand with a card half way down to the table. Acts that know it themselves say so in their plan (key) and are asked in heed(); where there is none, any will do.
function moment(b) {
  const E = b?.st?.card?.E ?? []; for (let k = 1; k + 2 < E.length; k++) if (E[k].rel && !E[k + 1].rel && E[k + 2].rel && E[k + 2].t - E[k + 1].t < .8) return E[k].t + .58; return 10;
}
