// What a film asks of the rays: everything ready before the first picture of a shot. src/app/film/index.js loads this only for a film whose plan has the dial `rays`.
//   tracer = new Tracer(film, gather);   await tracer.at(q, s)   before each picture;   tracer.off()   when pictures of another kind follow;   tracer.dispose()
// For each shot the city round its way is caught once, with everything that stands still, and looked at from some places on that way. People, animals, traffic and leaves keep their shade from the shadow maps.
import { Rays } from '../rays.js';
import { opened } from './rooms.js';
import { glazed } from './glass.js';

const GONE = /^(jets|falls|water|sea|bay|surf|reeds|leash|landmark-beam|freeway-wire)/, MOVES = /^(residents|folk|dogs|birds|gulls|cats|rolling|play|moving stairs|flags|fleet)/, CUT = /leaf|impostor|hung|^net|scrub|linen/, REACH = [220, 140, 220], THIN = { LETTER: -1, NUMBER: -1, SCREEN: 2, BARS: 2, VEIL: 2 }; // of a house: letters are painted on, railings and nets let light through
const now = () => performance.now(), sec = ms => +(ms / 1000).toFixed(1), name = o => o.material?.name ?? '';

export class Tracer {
  constructor(film, gather) { Object.assign(this, { film, wait: gather, e: film.e, sf: film.sf, rays: new Rays(film.e), q: null, count: null }); }
  // Whoever moves by itself: the sets of the engine say so in what they throw as shade.
  moving() { const out = new Set(); for (const s of this.e.sets ?? []) { const all = Object.values(s).flat().filter(o => o?.isObject3D); if (s.moves === true || all.some(o => o.moves)) for (const o of all) out.add(o); } return out; }
  // Where the camera is in the course of the shot, at even times.
  way(q, s) { const f = this.film, c = this.e.camera, out = [], n = 24; for (let k = 0; k <= n; k++) { f.place(q, q.length * k / n); const p = c.position.toArray(), l = out.at(-1); if (!l || k === n || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 0.3) out.push(p); } f.place(q, s); return out; }
  async at(q, s) {
    if (this.q !== q) { this.off(); this.q = null; await this.gather(q, s); this.q = q; } if (this.rays.on) return; const t = now(), { e, rays } = this;
    this.count.rooms = await opened(e, true); this.count.glass = glazed(e, rays, true); await rays.ready(); rays.start(o => o.moves || CUT.test(name(o)) || MOVES.test(name(o))); this.count.seconds.shaders = sec(now() - t); console.log('[sf] rays ' + JSON.stringify({ ...this.count, names: undefined }));
  }
  async gather(q, s) {
    const { film: f, e, rays } = this, t0 = now(), way = this.way(q, s); f.watch(q, s); if (this.sf.eye) this.sf.eye.also = way.filter((_, i) => i % 3 === 0 || i === way.length - 1); await this.wait(this.sf); f.place(q, s);
    const t1 = now(), lo = [0, 1, 2].map(k => Math.min(...way.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...way.map(p => p[k]))), half = REACH.map((r, k) => r + (hi[k] - lo[k]) / 2), moves = this.moving(), names = {};
    const got = await rays.gather({ eye: way[way.length >> 1], middle: lo.map((v, k) => (v + hi[k]) / 2), half, fov: e.camera.fov, let: [0, 0.45, -0.5], sort: (what, mesh) => { if (GONE.test(what) || MOVES.test(what) || moves.has(mesh)) return { skip: true }; names[what] = (names[what] ?? 0) + 1; return { kind: CUT.test(what) ? 1 : 0, tell: THIN }; }, draw: cam => { e.opaque.roomMask = null; for (const x of e.sets) x.main(cam); e.r.render(e.opaque, cam); } });
    const t2 = now(), many = q.length > 8 ? 10 : 6, P = way.length <= many ? way : Array.from({ length: many }, (_, i) => way[Math.round(i * (way.length - 1) / (many - 1))]); rays.photos.take(P, rays.middle, { size: many > 6 ? 1024 : 2048, time: this.sf.clock, looks: 4 }); f.place(q, s);
    const S = this.film.size ?? [this.e.w, this.e.h], card = got.MB + P.length * 6 * rays.photos.rt.width ** 2 * 8 * 4 / 3 / 1e6 + S[0] * S[1] * 25 / 1e6; this.count = { ...got, card: Math.round(card), names, photos: `${P.length} x ${rays.photos.rt.width}`, seconds: { waited: sec(t1 - t0), tree: sec(t2 - t1), photos: sec(now() - t2) } };
  }
  off() { this.rays.off(); if (!this.count?.rooms) return; this.count.rooms = null; opened(this.e, false); glazed(this.e, this.rays, false); }
  dispose() { this.off(); this.q = null; this.rays.dispose(); }
}
