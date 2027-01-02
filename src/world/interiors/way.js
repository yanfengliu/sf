// A film's way through houses: which rooms its lens will see, whether they stand, and when it is no use to wait any longer (along() and there() in index.js).
export const FADE = 0.45, ROOMY = 760; // seconds a dissolve takes; rooms behind all open walls together: the table of light has 1,024 lines, so a wall of a tower with more rooms than are left keeps its painted panes
const STEP = 1.5, FINE = 0.3, BESIDE = 3, PASS = 12, DEEP = 9; // metres: between the places from which levels are measured, and between those at which a room is looked for; how near the lens passes a house outside that belongs to its way, the nearest one at each place; how near it passes a window of such a house that counts; how far one looks through a second open door
const STILL = 2000, LONG = 20000; // milliseconds after which nobody waits any longer: nothing has moved and nothing is under way; nothing has moved although something is said to be under way
const { min, max, ceil, hypot } = Math, apart = (a, b) => hypot(a[0] - b.x, a[1] - b.y, a[2] - b.z), front = (w, p) => (p.x - w[0]) * w[3] + (p.z - w[2]) * w[4];

export class Way {
  // points: places [x, y, z] of the world in order. stock: the houses (stock.js)
  constructor(points, stock) {
    Object.assign(this, { houses: new Set(), at: [], fine: [], shy: new Set(), known: new Map(), stood: false, gave: false, sign: null, since: 0 }); const P = points.map(p => (Array.isArray(p) ? { x: p[0], y: p[1], z: p[2] } : { x: p.x, y: p.y, z: p.z }));
    for (const [step, list] of [[STEP, this.at], [FINE, this.fine]]) P.forEach((p, k) => { const q = P[k + 1] ?? p, n = max(1, ceil(hypot(q.x - p.x, q.y - p.y, q.z - p.z) / step)); for (let j = 0; j < n; j++) list.push({ x: p.x + (q.x - p.x) * j / n, y: p.y + (q.y - p.y) * j / n, z: p.z + (q.z - p.z) * j / n }); });
    this.at = this.at.filter(p => { const i = stock.at(p.x, p.z, BESIDE), b = i < 0 ? null : stock.ball(i); if (!b || apart(b, p) >= b[3] + BESIDE) return false; this.houses.add(i); return true; });
  }
  // How far a ball is from this way. from: another place that counts as well
  off(b, from = null) { let d = from ? apart(b, from) : 1e9; for (const p of this.at) d = min(d, apart(b, p)); return d - b[3]; }
  // Do the panes of side s of a house have to be real ones for the lens?
  opens(s) { return s.rooms.length <= ROOMY && s.rooms.some(r => r.film); }
  // Marks the rooms of house h that the lens sees (r.film), and how soon each room is due (r.due: 2 seen, 1 behind the same panes as one that is seen, 0 not at all): those it goes through, those one looks into from there through open doors, and those behind windows it passes outside. Which doors stand open is known only once a room has been built, so this is asked again and again.
  mark(h, it) {
    let k = this.known.get(h); if (!k) {
      this.known.set(h, k = { through: new Set(), past: new Set() }); const windowed = [...h.rooms.values()].filter(r => r.wins.length);
      for (const p of this.fine) { const r = it.within(h, p); if (r) k.through.add(r); else for (const o of windowed) if (!k.past.has(o) && o.wins.some(w => apart(w, p) < PASS && front(w, p) > 0.1)) k.past.add(o); }
    }
    const seen = new Set([...k.through, ...k.past]); let from = [...k.through]; for (const second of [false, true]) { const next = []; for (const r of from) for (const o of it.through(r)) if (!seen.has(o) && (!second || this.off(o.parts[0].ball) < DEEP)) { seen.add(o); next.push(o); } from = next; } for (const r of h.rooms.values()) r.film = seen.has(r); const open = h.sides.map(s => this.opens(s)); for (const r of h.rooms.values()) r.due = r.film ? 2 : r.sides.some(k => open[k]) ? 1 : 0;
  }
  // Does this way lead through room r of house h (2), or at least through the home that it belongs to (1)? Lamps burn there as for a guest all the time (guest() in index.js). 0: neither, or not known before the house is planned
  enters(h, r) { const k = this.known.get(h); if (!k) return 0; if (k.through.has(r)) return 2; if (!(r.home >= 0)) return 0; for (const o of k.through) if (o.home === r.home) return 1; return 0; }
  // What the lens will see and what is not there yet, in words. busy: something of it is being made just now; sign: changes whenever anything of it gets on
  missing(it) {
    const list = [], sign = [], waits = new Set(it.queue.map(q => q[0])), eye = it.engine.camera.position; let busy = !!it.making; if (busy) { list.push('the shaders of a home arranged by hand'); sign.push(it.time); } const short = p => it.old(p) || p.lod !== max(0, it.want(p, eye)); if (!it.close.whole()) { list.push('something that hangs outside'); busy = true; }
    const making = r => { for (const p of r.parts) { sign.push(p.lod); if (p.asked >= 0 || short(p) && !waits.has(p) && r.h.w.jobs > 0) busy = true; } sign.push(r.live ? 1 : 0, r.slot < 0 ? -1 : min(99, it.light.rounds[r.slot])); };
    for (const i of this.houses) {
      const h = it.houses.get(i); if (!h?.rooms) { list.push(`house ${i}`); sign.push(i); busy ||= h ? h.w.line.includes(h.plan) : it.jobs > 0 || it.stock.known(i) === undefined; continue; } this.mark(h, it); /* every time: a room that has just come may have opened the view into the next one, and what a room needs has to be known before one can say that it has it */ const sides = new Set();
      for (const r of h.rooms.values()) {
        if (!r.film || r.dead) continue; for (const k of r.sides) sides.add(h.sides[k]); const why = r.slot < 0 ? (r.parts.some(p => waits.has(p)) ? 'no place left for it' : 'not built') : r.parts.some(p => short(p) || p.asked >= 0 || it.busy(p)) ? 'not in full detail' : !r.live || !it.light.lit[r.slot] || !it.light.calm(r.slot) ? 'not lit' : !it.close.there(r) ? 'without what is seen from close by' : ''; if (!why) continue;
        list.push(`room ${r.id} (${r.name}) of house ${i}: ${why}`); making(r); if (why.startsWith('without')) busy = true;
      }
      for (const s of sides) if (!(s.open && it.time >= s.since + FADE) && s.rooms.some(r => !r.dead)) { const late = s.rooms.filter(r => !r.live && !r.dead); list.push(`the panes on side ${s.k} of house ${i}${late.length ? `, which wait for rooms ${late.map(r => r.id).join(', ')}` : ''}`); sign.push(s.open ? 1 : 0); for (const r of late) making(r); }
    }
    return { list, busy, sign: sign.join() };
  }
  // Does all of it stand? Where nothing gets on any more the answer is yes as well, because a film had better go on than wait in vain; what is missing is said once.
  whole(it, now) {
    const { list, busy, sign } = this.missing(it); if (!list.length) return (this.stood = true); if (this.gave) return true; if (sign !== this.sign) { this.sign = sign; this.since = now; return false; } if (now - this.since < (busy ? LONG : STILL)) return false;
    this.gave = this.stood = true; console.warn('[sf] the rooms on the way of the film stand, except for ' + list.join('; ')); return true;
  }
}
