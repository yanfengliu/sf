// What a film asks of the rays: everything ready before the first picture of a shot. src/app/film/index.js loads this only for a film whose plan has the dial `rays`.
//   tracer = new Tracer(film, gather);   await tracer.at(q, s)   before each picture;   tracer.off()   when pictures of another kind follow;   tracer.dispose()
// A film without cuts may have several stretches with rays, far from each other. Between 0 and 1 the dial says how many of the moments of a picture have them, so they come and go without a step.
// For each stretch the city round its way is caught once, with everything that stands still, and looked at from some places on that way. People, animals, traffic and leaves keep their shade from the shadow maps.
import { Rays } from '../rays.js';

const GONE = /^(jets|falls|water|sea|bay|surf|reeds|leash|landmark-beam|freeway-wire)/, MOVES = /^(residents|folk|dogs|birds|gulls|cats|rolling|play|moving stairs|flags|fleet)/, CUT = /leaf|impostor|hung|^net|scrub|linen/, REACH = [220, 140, 220], COARSE = 0.25, THIN = { LETTER: -1, NUMBER: -1, SHUT: -1, SCREEN: 2, BARS: 2, VEIL: 2 }; // COARSE: how much nearer trees give up their single leaves and thick stems than in a picture: for light and mirror images that is plenty, and a film that wants them fine up to a hundred metres has nine million triangles in the trees alone. THIN, of houses and rooms: letters are painted on, railings and nets let light through, and SHUT stands in a doorway only while the room behind it is not there yet
const now = () => performance.now(), sec = ms => +(ms / 1000).toFixed(1), name = o => o.material?.name ?? '';

export class Tracer {
  constructor(film, gather) { Object.assign(this, { film, wait: gather, e: film.e, sf: film.sf, rays: new Rays(film.e), q: null, span: [0, 0], share: 1, blind: false, count: null, turn: 0, fading: { main() {}, shadow() {}, flush: () => this.fade() } }); (this.e.sets ??= []).push(this.fading); }
  dial(q, t) { return q.dial.rays(t) ?? this.film.F.rays; }
  // From when to when, round second s, the dial is on without a break.
  stretch(q, s) { const on = t => this.dial(q, t) > 0, d = 0.25; let a = s, b = s; while (a > 0 && on(Math.max(0, a - d))) a = Math.max(0, a - d); while (b < q.length && on(Math.min(q.length, b + d))) b = Math.min(q.length, b + d); return [a, b]; }
  // The engine asks this at the start of every moment: when enough moments of this picture have had their rays, the others go without.
  fade() { const f = this.e.shutter; if (this.share < 1 && this.rays.on && f?.raw && f.i >= Math.round(this.share * f.n)) { this.rays.off(); this.shut(); } }
  // Whoever moves by itself: the sets of the engine say so in what they throw as shade.
  moving() { const out = new Set(); for (const s of this.e.sets ?? []) { const all = Object.values(s).flat().filter(o => o?.isObject3D); if (s.moves === true || all.some(o => o.moves)) for (const o of all) out.add(o); } return out; }
  // Where the camera is in the course of the stretch, at even times: [seconds, place]. Only while the dial is on: a way that leaves the house and climbs over the roofs would have its middle somewhere in the air.
  way(q, s) { const f = this.film, c = this.e.camera, [a, b] = this.span, out = [], n = 48; for (let k = 0; k <= n; k++) { const t = a + (b - a) * k / n; f.place(q, t); const p = c.position.toArray(), l = out.at(-1)?.p; if (!l || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 0.3) out.push({ t, p }); } f.place(q, s); return out; }
  async at(q, s) {
    const { e, rays } = this, fit = () => rays.fit(this.sf.inside?.light), here = this.q === q && s > this.span[0] - 0.3 && s < this.span[1] + 0.3; this.share = this.dial(q, s); if (here && this.blind) return; if (here && rays.on) { await fit(); return; } // on its way a shot may come upon rooms and panes that were not there before
    this.off(); const mine = this.turn, still = () => this.turn === mine, t0 = now(); let go = null; if (!here) { this.q = null; this.blind = false; this.span = this.stretch(q, s); go = await this.gather(q, s, still); if (!still()) return; if (this.blind) { this.q = q; return; } }
    const t1 = now(); await Promise.all([fit(), rays.ready()]); if (!still()) return this.shut(); rays.start(o => o.moves || CUT.test(name(o)) || MOVES.test(name(o))); if (!go) return;
    const t2 = now(), { P, size } = go; await rays.photos.take(P.map(w => w.p), rays.middle, { rounds: [[512, 1], [512, 1], [512, 2], [size, 4]], time: this.sf.clock, before: async i => { await go.to(P[i].t); if (still()) await fit(); else throw new Error('another shot'); } }).catch(err => { if (still()) throw err; }); if (!still()) return; await go.to(s); if (!still()) return; await fit(); if (!still()) return; this.q = q;
    const S = this.film.size ?? [e.w, e.h], c = this.count; Object.assign(c, { card: Math.round(c.MB + P.length * 6 * rays.photos.rt.width ** 2 * 8 * 4 / 3 / 1e6 + S[0] * S[1] * 25 / 1e6), photos: `${P.length} x ${rays.photos.rt.width}`, changed: [...rays.changed] }); Object.assign(c.seconds, { shaders: sec(t2 - t1), photos: sec(now() - t2), all: sec(now() - t0) }); console.log('[sf] rays ' + JSON.stringify(c));
  }
  // Everything that stands still goes into the tree. -> which places the pictures all round are taken from, and how the camera gets there
  async gather(q, s) {
    const { film: f, e, rays } = this, t0 = now(), way = this.way(q, s), all = way.map(w => w.p), to = t => { f.place(q, t); f.watch(q, t); if (this.sf.eye) this.sf.eye.also = all.filter((_, i) => i % 3 === 0 || i === all.length - 1); return this.wait(this.sf).then(there => { e.finish?.(); return there; }); }; await to(s); // finish: what has just arrived dissolves into view, and for that moment the rougher room it takes the place of is still there. With both in the tree the walls of one lay inside the other and were black
    const t1 = now(), lo = [0, 1, 2].map(k => Math.min(...all.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p[k]))), half = REACH.map((r, k) => r + (hi[k] - lo[k]) / 2), moves = this.moving(), names = {};
    const got = await rays.gather({ eye: all[all.length >> 1], middle: lo.map((v, k) => (v + hi[k]) / 2), half, fov: e.camera.fov, let: [0, 0.45, -0.5], sort: (what, mesh) => { if (GONE.test(what) || MOVES.test(what) || moves.has(mesh)) return { skip: true }; const how = { kind: CUT.test(what) ? 1 : 0, tell: THIN, n: 0 }; (names[what] ??= []).push(how); return how; }, draw: cam => this.coarse(() => { e.opaque.roomMask = null; for (const x of e.sets) x.main(cam); e.r.render(e.opaque, cam); }) });
    const most = Object.entries(names).map(([k, L]) => [k, Math.round(L.reduce((n, h) => n + h.n, 0) / 1000)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 14), many = this.span[1] - this.span[0] > 8 ? 10 : 6, P = way.length <= many ? way : Array.from({ length: many }, (_, i) => way[Math.round(i * (way.length - 1) / (many - 1))]);
    this.blind = got.box.some((h, k) => h < (hi[k] - lo[k]) / 2 + [6, 3, 6][k]); if (this.blind) console.error(`[sf] rays: no room for what stands round this way (${got.box.join(' x ')} m), so these pictures are made without rays`); // black walls would be worse
    this.count = { ...got, thousands: Object.fromEntries(most), seconds: { waited: sec(t1 - t0), tree: sec(now() - t1) } }; return { P, to, size: many > 6 ? 1024 : 1536 };
  }
  // Trees as they are seen from farther away; the next picture sets them up anew.
  coarse(draw) { const { e } = this, L = [...new Set(e.sets.map(x => x.lib).filter(l => l?.lodScale))], was = L.map(l => l.lodScale), { finer } = e; try { e.finer = 1; for (const l of L) l.lodScale *= COARSE; draw(); } finally { e.finer = finer; L.forEach((l, i) => l.lodScale = was[i]); } }
  // Everything back as it was: rooms and panes get their own texts again.
  shut() { this.rays.unfit(); }
  off() { this.turn++; this.rays.off(); this.shut(); }
  dispose() { this.off(); this.q = null; const S = this.e.sets, i = S.indexOf(this.fading); if (i >= 0) S.splice(i, 1); this.rays.dispose(); }
}
