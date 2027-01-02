// What a film asks of the rays: everything ready before the first picture of a shot. src/app/film/index.js loads this only for a film whose plan has the dial `rays`.
//   tracer = new Tracer(film, gather);   await tracer.at(q, s)   before each picture;   tracer.off()   when pictures of another kind follow;   tracer.dispose()
// For each shot the city round its way is caught once, with everything that stands still, and looked at from some places on that way. People, animals, traffic and leaves keep their shade from the shadow maps.
import { Rays } from '../rays.js';
import { opened } from './rooms.js';
import { glazed } from './glass.js';
import { TABLE } from '../../world/interiors/cell.table.js';

const GONE = /^(jets|falls|water|sea|bay|surf|reeds|leash|landmark-beam|freeway-wire)/, MOVES = /^(residents|folk|dogs|birds|gulls|cats|rolling|play|moving stairs|flags|fleet)/, CUT = /leaf|impostor|hung|^net|scrub|linen/, REACH = [220, 140, 220], THIN = { LETTER: -1, NUMBER: -1, SCREEN: 2, BARS: 2, VEIL: 2 }; // of a house: letters are painted on, railings and nets let light through
const now = () => performance.now(), sec = ms => +(ms / 1000).toFixed(1), name = o => o.material?.name ?? '';

// The windows of the rooms that are open now, the nearest first, out of the table the rooms are lit from (src/world/interiors/cell.table.js).
export function windows(light, eye) {
  const out = []; for (const s of light?.live ?? []) { const D = light.data, o = s * TABLE.W * 4, [x0, y0, z0] = D.subarray(o), [a, b, c, d] = D.subarray(o + 4), way = (x, z) => [a * x + c * z, 0, b * x + d * z]; for (let i = 0; i < Math.min(TABLE.LIGHTS, Math.round(D[o + 15])); i++) { const q = o + (TABLE.LIGHT + i * 5) * 4; if (D[q + 3] > 0.5 && D[q + 3] < 1.5 || D[q + 3] > 2.5) continue; /* an open door, a light shaft */ const m = way(D[q], D[q + 2]); out.push({ at: [x0 + m[0], y0 + D[q + 1], z0 + m[2]], wide: way(D[q + 4], D[q + 5]), high: D[q + 6], into: way(D[q + 8], D[q + 9]) }); } }
  return out.map(w => [Math.hypot(w.at[0] - eye.x, w.at[1] - eye.y, w.at[2] - eye.z), w]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
}

export class Tracer {
  constructor(film, gather) { Object.assign(this, { film, wait: gather, e: film.e, sf: film.sf, rays: new Rays(film.e), q: null, count: null, turn: 0, open: false }); }
  // Whoever moves by itself: the sets of the engine say so in what they throw as shade.
  moving() { const out = new Set(); for (const s of this.e.sets ?? []) { const all = Object.values(s).flat().filter(o => o?.isObject3D); if (s.moves === true || all.some(o => o.moves)) for (const o of all) out.add(o); } return out; }
  // Where the camera is in the course of the shot, at even times: [seconds, place].
  way(q, s) { const f = this.film, c = this.e.camera, out = [], n = 24; for (let k = 0; k <= n; k++) { const t = q.length * k / n; f.place(q, t); const p = c.position.toArray(), l = out.at(-1)?.p; if (!l || k === n || Math.hypot(p[0] - l[0], p[1] - l[1], p[2] - l[2]) > 0.3) out.push({ t, p }); } f.place(q, s); return out; }
  async at(q, s) {
    const { e, rays } = this, fit = () => { rays.windows(windows(this.sf.inside?.light, e.camera.position)); return [opened(e, true, rays), glazed(e, rays, true)]; }; if (this.q === q && rays.on) { fit(); return; } // on its way a shot may come upon rooms and panes that were not there before
    this.off(); const mine = this.turn, still = () => this.turn === mine, t0 = now(); let go = null; if (this.q !== q) { this.q = null; go = await this.gather(q, s, still); if (!still()) return; }
    const t1 = now(), [rooms, glass] = fit(); this.open = true; await rays.ready(); if (!still()) return this.shut(); rays.start(o => o.moves || CUT.test(name(o)) || MOVES.test(name(o))); if (!go) return;
    const t2 = now(), { P, size } = go; await rays.photos.take(P.map(w => w.p), rays.middle, { rounds: [[512, 1], [512, 2], [size, 4]], time: this.sf.clock, before: async i => { await go.to(P[i].t); if (still()) fit(); else throw new Error('another shot'); } }).catch(err => { if (still()) throw err; }); if (!still()) return; await go.to(s); if (!still()) return; fit(); this.q = q;
    const S = this.film.size ?? [e.w, e.h], c = this.count; Object.assign(c, { card: Math.round(c.MB + P.length * 6 * rays.photos.rt.width ** 2 * 8 * 4 / 3 / 1e6 + S[0] * S[1] * 25 / 1e6), photos: `${P.length} x ${rays.photos.rt.width}`, rooms, glass }); Object.assign(c.seconds, { shaders: sec(t2 - t1), photos: sec(now() - t2), all: sec(now() - t0) }); console.log('[sf] rays ' + JSON.stringify(c));
  }
  // Everything that stands still goes into the tree. -> which places the pictures all round are taken from, and how the camera gets there
  async gather(q, s) {
    const { film: f, e, rays } = this, t0 = now(), way = this.way(q, s), all = way.map(w => w.p), to = t => { f.place(q, t); f.watch(q, t); if (this.sf.eye) this.sf.eye.also = all.filter((_, i) => i % 3 === 0 || i === all.length - 1); return this.wait(this.sf); }; await to(s);
    const t1 = now(), lo = [0, 1, 2].map(k => Math.min(...all.map(p => p[k]))), hi = [0, 1, 2].map(k => Math.max(...all.map(p => p[k]))), half = REACH.map((r, k) => r + (hi[k] - lo[k]) / 2), moves = this.moving(), names = {};
    const got = await rays.gather({ eye: all[all.length >> 1], middle: lo.map((v, k) => (v + hi[k]) / 2), half, fov: e.camera.fov, let: [0, 0.45, -0.5], sort: (what, mesh) => { if (GONE.test(what) || MOVES.test(what) || moves.has(mesh)) return { skip: true }; const how = { kind: CUT.test(what) ? 1 : 0, tell: THIN, n: 0 }; (names[what] ??= []).push(how); return how; }, draw: cam => { e.opaque.roomMask = null; for (const x of e.sets) x.main(cam); e.r.render(e.opaque, cam); } });
    const most = Object.entries(names).map(([k, L]) => [k, Math.round(L.reduce((n, h) => n + h.n, 0) / 1000)]).filter(([, n]) => n).sort((a, b) => b[1] - a[1]).slice(0, 14), many = q.length > 8 ? 10 : 6, P = way.length <= many ? way : Array.from({ length: many }, (_, i) => way[Math.round(i * (way.length - 1) / (many - 1))]);
    this.count = { ...got, thousands: Object.fromEntries(most), seconds: { waited: sec(t1 - t0), tree: sec(now() - t1) } }; return { P, to, size: many > 6 ? 1024 : 1536 };
  }
  // Everything back as it was: rooms and panes get their own texts again.
  shut() { opened(this.e, false); glazed(this.e, this.rays, false); this.open = false; }
  off() { this.turn++; this.rays.off(); if (this.open) this.shut(); }
  dispose() { this.off(); this.q = null; this.rays.dispose(); }
}
