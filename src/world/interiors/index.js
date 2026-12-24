import { compiled } from '../../engine/common.js';
import { Pages } from '../../engine/batch.js';
import { ballOf } from '../buildings/near.js';
import { LAYOUT } from './pen.js';
import { TABLE } from './cell.js';
import { Light } from './light.js';
import { roomMaterial } from './material.js';

// The insides of houses near the camera, room by room, in three levels of detail. Helpers plan and build them; here they are chosen, sent to the graphics card a few at a time, and lit.
// Level 0: this close, or in the house one stands in. 1: across the street. 2: as far as NEAR, only rooms with a window towards the eye. Beyond that the panes show painted rooms (house material).
const NEAR = [9, 25, 62], KEEP = 1.14, SEND = 25000; // metres; vertices sent per frame, about a megabyte
const FIELDS = ['position', 'aN', 'aCol', 'aUv', 'aSd', 'aVis'];

const BUSY = /shop|office|class|club|library|museum|assembly|galley/; // rooms with their lamps on by day
export class Interiors {
  // recs: records of houses. known: what the city says about the homes in each (same order). panes(i, on): asks the owner of the houses to show or hide the painted panes of house i.
  constructor(engine, recs, { known = [], helpers = 3, panes = null, range = NEAR } = {}) {
    Object.assign(this, { engine, recs, known, panes, range, houses: new Map(), queue: [], tick: 0, jobs: 0, most: 3, ball: recs.map(ballOf), night: false }); this.light = new Light(engine); this.mat = roomMaterial(engine, this.light); const L = this.light;
    this.ready = compiled(engine.r, this.mat.main, this.mat.shadow, L.pOut, L.pAir, L.pBack).then(() => { this.pages = new Pages(engine, this.mat, LAYOUT, { verts: 1 << 18, slots: 512, name: 'rooms' }); this.open = true; });
    this.helpers = Array.from({ length: helpers }, () => { const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); w.jobs = 0; w.onmessage = ({ data }) => { w.jobs--; this.jobs--; this.got(data); }; w.onerror = e => console.error('room helper: ' + e.message); return w; });
  }
  ask(w, m) { w.jobs++; this.jobs++; w.postMessage(m); }
  got(d) {
    const h = this.houses.get(d.i); if (d.error) console.error('rooms of house', d.i, d.id ?? '', d.error); if (!h) return; if (d.rooms) { h.rooms = new Map(d.rooms.map(r => [r.id, { ...r, i: d.i, lod: -1, asked: -1, h: null, slot: -1, lamps: 0, on: undefined }])); return; } if (d.id === undefined) { h.rooms = new Map(); return; }
    const r = h.rooms.get(d.id); if (!r) return; r.asked = -1; if (!d.c) { r.dead = true; return; } this.queue.push([r, d.c]);
  }
  // Which level a room should have, seen from the eye; -1: none.
  want(r, eye) {
    if (r.dead) return -1; const b = r.ball, d = Math.max(0, Math.hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3] * 0.85), k = l => this.range[l] * (r.lod >= 0 && r.lod <= l ? KEEP : 1); if (d < k(0)) return 0; if (d > k(2)) return -1; if (!r.wins.some(w => (eye.x - w[0]) * w[3] + (eye.z - w[2]) * w[4] > -0.5)) return -1; return d < k(1) ? 1 : 2;
  }
  // Puts a finished room on the card. Its line in the tables of light is made with the first level that arrives.
  put(r, c) {
    if (r.slot < 0) { r.slot = this.light.take(c.table); if (r.slot < 0) return false; r.doors = c.doors; r.lamps = c.lamps; r.glass = c.glass; this.join(r); this.burn(r); }
    const seen = c.lampSeen, a = new Uint16Array(c.n * 2); for (let i = 0; i < c.n; i++) { a[i * 2] = r.slot; a[i * 2 + 1] = seen[i]; } const g = { aRoom: a, index: c.index }; for (const f of FIELDS) g[f] = c[f]; const old = r.h; r.h = this.pages.put(g, c.n, c.ball); if (old) this.pages.drop(old); r.lod = c.lod; return true;
  }
  // Doors: tells the table which line the room behind each one has, both ways.
  join(r) { const H = this.houses.get(r.i).rooms; for (const d of r.doors) this.light.link(r.slot, d.light, H.get(d.to)?.slot ?? -1); for (const o of H.values()) if (o !== r && o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, r.slot); }
  drop(r) { if (r.h) this.pages.drop(r.h); r.h = null; r.lod = -1; if (r.slot >= 0) { const s = r.slot; r.slot = -1; for (const o of this.houses.get(r.i).rooms.values()) if (o.slot >= 0) for (const d of o.doors) if (d.to === r.id) this.light.link(o.slot, d.light, -1); this.light.give(s); } }
  // Lamps: halls and stairs that people share always burn, shops and offices by day; at home by night in about half of the rooms, until the simulation says better through lamps(). Whoever comes near a room without a window finds the light on.
  burn(r) { const v = Math.sin(r.i * 12.9 + r.id * 78.2) * 43758.5, chance = v - Math.floor(v), on = r.on ?? ((r.shared ? this.night || !/store|laundry|garage/.test(r.name) : BUSY.test(r.name) ? !this.night || /restaurant|bar|grocery/.test(r.trade ?? '') || chance < 0.3 : this.night && chance < 0.5) || r.guest); for (let k = 0; k < Math.min(r.lamps, TABLE.LAMPS); k++) this.light.lamp(r.slot, k, on ? 1 : 0); }
  // Switches the lamps of a room, or of a whole home, on or off. id: room, or null with home: number of the home.
  lamps(i, { id = null, home = null }, on) { for (const r of this.houses.get(i)?.rooms?.values() ?? []) if (id === r.id || (id === null && r.home === home)) { r.on = on; if (r.slot >= 0) this.burn(r); } }
  plan(eye) {
    const todo = [], far = this.range[2] * KEEP; this.recs.forEach((rec, i) => {
      const b = this.ball[i], d = Math.hypot(b[0] - eye.x, b[1] - eye.y, b[2] - eye.z) - b[3], h = this.houses.get(i); if (d > far + 10) { if (h) { for (const r of h.rooms?.values() ?? []) this.drop(r); h.w.postMessage({ i, drop: 1 }); this.houses.delete(i); } return; } if (!h && d < far) todo.push([1e3 + d, i, null]); if (!h?.rooms) return;
      for (const r of h.rooms.values()) { const l = this.want(r, eye); if (l === r.lod || r.asked >= 0) continue; if (l < 0) { if (!r.h || !this.pages.busy(r.h)) this.drop(r); continue; } if (this.queue.some(q => q[0] === r)) continue; todo.push([l * 1e2 + Math.hypot(r.ball[0] - eye.x, r.ball[1] - eye.y, r.ball[2] - eye.z), i, r, l]); } });
    todo.sort((a, b) => a[0] - b[0]); for (const [, i, r, l] of todo) { const w = r ? this.houses.get(i).w : this.helpers[i % this.helpers.length]; if (w.jobs >= this.most) continue; if (r) { r.asked = l; this.ask(w, { i, id: r.id, lod: l }); } else { this.houses.set(i, { i, w, rooms: null }); this.ask(w, { i, r: this.recs[i], known: this.known[i] }); } }
  }
  take(eye, most) { let v = 0; for (let k = 0; k < this.queue.length && v < most; k++) { const [r, c] = this.queue[k]; if (this.want(r, eye) !== c.lod || !this.houses.has(r.i)) { this.queue.splice(k--, 1); continue; } if (r.h && this.pages.busy(r.h)) continue; if (!this.put(r, c)) break; this.queue.splice(k--, 1); v += c.n; } return v; }
  // The camera as a guest: lamps go on in dark rooms of the home it is in, and off again when it leaves.
  guest(eye) { const q = this.at(eye), me = q ? q.i + ':' + (q.home < 0 ? 'r' + q.id : q.home) : ''; if (me === this.here) return; this.here = me; for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) { const on = !!q && r.i === q.i && !r.wins.length && (r === q || (q.home >= 0 && r.home === q.home)); if (on !== !!r.guest) { r.guest = on; if (r.slot >= 0) this.burn(r); } } }
  update(eye) { if (!this.open) return; this.dusk(); if (this.tick % 10 === 0) this.guest(eye); this.take(eye, SEND); if (++this.tick % 6 === 0) this.plan(eye); this.light.update(); }
  dusk() { const n = this.engine.sky.sun.y < 0.04; if (n === this.night) return; this.night = n; for (const h of this.houses.values()) for (const r of h.rooms?.values() ?? []) if (r.slot >= 0) this.burn(r); }
  // The room a point is in, or null.
  at(p) {
    for (const [i, h] of this.houses) { const b = this.ball[i]; if (Math.hypot(b[0] - p.x, b[1] - p.y, b[2] - p.z) > b[3] + 1) continue; for (const r of h.rooms?.values() ?? []) { if (r.slot < 0 || Math.abs(p.y - r.ball[1]) > r.ball[3]) continue; const D = this.light.data, o = r.slot * TABLE.W * 4, y = p.y - D[o + 1]; if (y < -0.05 || y > D[o + 3]) continue; const dx = p.x - D[o], dz = p.z - D[o + 2], x = dx * D[o + 4] + dz * D[o + 5], z = dx * D[o + 6] + dz * D[o + 7]; let inside = false; for (let e = 0, q = o + TABLE.EDGE * 4; e < D[o + 23]; e++, q += 4) if ((D[q + 1] > z) !== (D[q + 3] > z) && x < (D[q + 2] - D[q]) * (z - D[q + 1]) / (D[q + 3] - D[q + 1]) + D[q]) inside = !inside; if (inside) return r; } }
    return null;
  }
  // How a camera in this room sets itself: { key: as engine.exposure.uKey but x, contrast: for engine.picture, softer than outdoors so that dim corners stay readable, colour: strength of colours, wb: gains for red, green, blue }. White balance takes back part of the tint that floors, walls and lamps give the light.
  camera(r) {
    const D = this.light.data, o = r.slot * TABLE.W * 4, q = i => [D[o + i * 4], D[o + i * 4 + 1], D[o + i * 4 + 2]], w = D[o + 10], d = D[o + 11], A = w * d, S = 2 * (w + d) * D[o + 3], fl = q(3), wl = q(4), ce = q(5), sky = this.engine.sky, day = (sky.sh[0].y * 0.886 + sky.sunCol.y * Math.max(sky.sun.y, 0)) / Math.PI; let win = 0, sees = false; const lamp = [0, 0, 0];
    for (let i = 0; i < D[o + 15]; i++) { const k = TABLE.LIGHT + i * 5, a = D[o + k * 4 + 3], f = 4 * Math.hypot(D[o + k * 4 + 4], D[o + k * 4 + 5]) * D[o + k * 4 + 6]; sees ||= a !== 1; win += f * (a === 0 ? 0.35 : a === 1 ? 0.03 : 0.05) * (D[o + k * 4 + 10] + D[o + k * 4 + 11]) * day; } for (let i = 0; i < D[o + 19]; i++) { const k = TABLE.LAMP + i * 2, on = D[o + k * 4 + 7] * this.light.u.uLampOn.value * 4 * D[o + k * 4 + 3] ** 2; for (let c = 0; c < 3; c++) lamp[c] += D[o + k * 4 + 4 + c] * on; }
    const t = [0, 1, 2].map(c => { const m = (fl[c] * A + ce[c] * A + wl[c] * S) / (2 * A + S); return (win * (sees ? 1 : m * m * 3) + lamp[c]) * (0.4 + m / (1 - m)); }), l = 0.2126 * t[0] + 0.7152 * t[1] + 0.0722 * t[2]; return { key: [0.9, 0.7, -1.75], contrast: 1.5, colour: 0.84, wb: t.map(v => (l / Math.max(v, 1e-9)) ** 0.68) };
  }
  // Everything the view needs, now: for still pictures.
  async settle(eye, rounds = 28) { await this.ready; const was = this.most; this.most = 1e9; this.dusk(); for (let n = 0; n < 8; n++) { this.plan(eye); if (!this.jobs && !this.queue.length) break; while (this.jobs || this.queue.length) { this.engine.finish?.(); if (!this.take(eye, 1e9)) await new Promise(ok => setTimeout(ok, 5)); } } this.most = was; this.engine.finish?.(); this.light.settle(rounds); }
}
