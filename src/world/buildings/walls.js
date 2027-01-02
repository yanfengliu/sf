// The walls near the lens. From across the street the picture that the house itself carries is enough (material.js); within some metres every brick, board and patch of plaster is drawn again on the same wall by a shader of its own kind, with relief that light can rake over, and further away it dissolves into the picture of the house.
// The houses round the camera are taken apart by a helper (walls/worker.js, walls/cut.js), one after the other, after the first picture. The page sends it the record of a house, so that it need not load and keep the city a second time. Nothing here casts a shadow: that is the house's own business. See docs/work/buildings.md.
import * as THREE from 'three';
import { frame } from '../../engine/materials.js';
import { aim, sees } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { NEAR, recordOf } from '../town/record.js';
import { away, wise } from './near.js';
import { lampOf, nightHour, windowLit } from './lights.js';
import { PANES, own } from './walls/touch.js';
import { brickMaterial } from './walls/brick.js';
import { plainMaterial } from './walls/plain.js';
import { trimMaterial } from './walls/trim.js';

const LAYOUT = { pos: ['position', 3, false], nor: ['aN', 4, true], tan: ['aT', 4, true], col: ['aCol', 4, true], tint: ['aTint', 4, true], uv: ['aUv', 4, false], run: ['aR', 4, false], sd: ['aSd', 4, false] };
// PIXEL: a house takes over where a pixel covers so many metres of its wall; LEAST, MOST: but not nearer or farther than this. AHEAD: it is asked for a little before that, so that it stands when it begins to show. KEEP: what has come stays a little longer than it takes to ask for it. PATIENCE: so long, in milliseconds, a film waits for a helper or a program that says nothing. LOOK: pictures between two looks around. PANE: brightness of a lit window as a whole, seven candela per square metre in the unit of the engine, for panes with no real room behind them; THRU: how much of the light of its room gets out, by what hangs in the window (bare, net, drapes, roller blind, slats, shutter).
const KINDS = { brick: brickMaterial, plain: plainMaterial, trim: trimMaterial }, PIXEL = 0.0085, LEAST = 8, MOST = 40, AHEAD = 1.1, KEEP = 1.3, PATIENCE = 60000, LOOK = 10, PANE = 7 * 5.72 / 33400, THRU = [0.85, 0.64, 0.60, 0.45, 0.46, 0], FAR = 9;

// A record as it can be sent. What a region adds by hand may hold functions; the helper asks the region for those itself.
const still = o => Object.fromEntries(Object.entries(o).filter(([, v]) => typeof v !== 'function')), sent = r => ({ ...still(r), ...(r.o2 ? { o2: still(r.o2) } : {}) });

// Metres from a place to a box.
const gap = (b, p) => Math.hypot(Math.max(b[0] - p.x, 0, p.x - b[3]), Math.max(b[1] - p.y, 0, p.y - b[4]), Math.max(b[2] - p.z, 0, p.z - b[5]));

export class Walls {
  constructor(sf, engine) {
    Object.assign(this, { sf, engine, homes: new Map(), jobs: new Map(), ready: [], next: 1, short: 0, since: 0 });
    this.view = new THREE.Group(); this.view.name = 'house-walls'; engine.opaque.add(this.view); const c = engine.opaque.children; c.unshift(c.splice(c.indexOf(this.view), 1)[0]); // first of all, so that the house's own picture behind it costs nothing
    engine.sets.push(this);
  }
  eye() { return this.sf.eye ?? this.engine.camera.position; }
  // How far a wall is drawn anew: as far as its bricks are larger than a few pixels, so a long lens reaches farther.
  far(cam = this.engine.camera) { return Math.max(LEAST, Math.min(MOST, PIXEL * this.engine.h / (2 * Math.tan(cam.fov * Math.PI / 360)))); }
  // A finished recording has time for more: engine.finer, so many times as far (../../app/film/plan.js). Its eye counts all distances as so many times shorter (near.js), so look() below asks for these houses by itself.
  reach(cam) { return this.far(cam) * (this.engine.finer ?? 1); }
  // Every house whose ball comes within R metres of the eye: its name, how far it is, what the helper needs.
  near(eye, R) {
    const out = [], { homes: H, town: T } = this.sf, gap = (b, q) => wise(eye) ? away(eye, b[q], b[q + 1], b[q + 2], b[q + 3]) : Math.hypot(b[q] - eye.x, b[q + 1] - eye.y, b[q + 2] - eye.z) - b[q + 3];
    if (H?.ball) for (let i = 0, b = H.ball, n = b.length; i < n; i += 4) { if (Math.abs(b[i] - eye.x) > R + b[i + 3] && !wise(eye)) continue; const d = gap(b, i); if (d < R) out.push(['h' + (i >> 2), Math.max(d, 0), i >> 2]); }
    if (T?.held) for (const q of T.held.values()) { if (T.gap(q.k, eye) > R) continue; for (let j = 0; j < q.house.length; j++) { const d = gap(q.ball, j * 4); if (d < R) out.push(['t' + q.house[j], Math.max(d, 0), q.house[j]]); } }
    return out;
  }
  record(key, i) { if (key[0] === 'h') return this.sf.homes.recs[i]; const T = this.sf.town, r = recordOf(T.T, i, T.ground, NEAR), s = T.shops?.get(i), l = T.strings?.get(i); if (s) r.shops = s; if (l) r.strings = l; return r; }
  // Asks for what is missing, nearest first, and lets go of what lies behind, also of what has come and was never put up. most: so many may be under way or wait here at once. short: how many houses are due and do not stand yet, whether they have been asked for or not.
  look(eye, most) {
    const R = this.far(), list = this.near(eye, R * KEEP), seen = new Set(); for (const [k] of list) seen.add(k); for (const [k, h] of this.homes) if (!seen.has(k) && !h.fixed) this.drop(k, h); this.ready = this.ready.filter(r => seen.has(r.key));
    const due = list.filter(([k, d]) => d < R * AHEAD && !this.homes.has(k)), want = due.filter(([k]) => !this.asked(k)).sort((a, b) => a[1] - b[1]); this.short = due.length;
    for (const [k, , i] of want) { if (this.jobs.size + this.ready.length >= most) break; try { this.ask(k, { r: sent(this.record(k, i)) }); } catch (e) { this.homes.set(k, { failed: true }); console.error('[sf] walls: ' + (e?.message ?? e)); } }
  }
  ask(key, what) {
    if (!this.worker) { this.worker = new Worker(new URL('./walls/worker.js', import.meta.url), { type: 'module' }); this.worker.onmessage = ({ data }) => this.hear(data); this.worker.onerror = e => { e.preventDefault(); console.error('[sf] walls: ' + (e.message || 'the helper failed')); for (const k of this.jobs.values()) this.homes.set(k, { failed: true }); this.jobs.clear(); this.worker.terminate(); this.worker = null; this.woken?.(); }; }
    const job = this.next++; this.worker.postMessage({ job, ...what }); this.jobs.set(job, key);
  }
  asked(key) { for (const k of this.jobs.values()) if (k === key) return true; return this.ready.some(r => r.key === key); }
  hear(d) { const key = this.jobs.get(d.job); this.jobs.delete(d.job); if (d.error) { console.error('[sf] walls: ' + d.error); this.homes.set(key, { failed: true }); } else this.ready.push({ key, w: d.w }); this.woken?.(); }
  put({ key, w }) {
    const h = { key, panes: w.panes, meshes: [], born: 0 }; for (const [k, p] of Object.entries(w.parts)) if (p) {
      const g = new THREE.BufferGeometry(); for (const [n, [name, size, norm]] of Object.entries(LAYOUT)) g.setAttribute(name, new THREE.BufferAttribute(p[n], size, norm)); g.setIndex(new THREE.BufferAttribute(p.idx.length && p.pos.length / 3 < 65536 ? new Uint16Array(p.idx) : p.idx, 1));
      const o = new THREE.Mesh(g, this.mat(k)); o.name = 'house-' + k; o.frustumCulled = false; o.matrixAutoUpdate = o.matrixWorldAutoUpdate = false; o.visible = false; o.userData = { box: p.box, mid: [0, 1, 2].map(q => (p.box[q] + p.box[q + 3]) / 2), r: Math.hypot(...[0, 1, 2].map(q => p.box[q + 3] - p.box[q])) / 2 };
      o.onBeforeRender = () => { if (own.uBorn.value !== h.born) own.uBorn.value = h.born; o.material.uniformsNeedUpdate = true; }; this.view.add(o); h.meshes.push(o); }
    const eye = this.engine.camera.position, R = this.reach(); if (this.engine.first || h.meshes.every(o => gap(o.userData.box, eye) > R)) h.born = 1; /* nobody sees it come */ this.homes.set(key, h); return h;
  }
  drop(key, h) { for (const o of h.meshes ?? []) { this.view.remove(o); o.geometry.dispose(); } this.homes.delete(key); }
  mats = {}; mat(k) { return (this.mats[k] ??= KINDS[k](this.engine)).main; }
  // A program is made ready when the first wall that needs it has come, not before.
  built = {}; done = new Set(); warm(k) { return this.built[k] ??= compiled(this.engine.r, this.mat(k)).then(() => { this.done.add(k); }); }
  all() { return Promise.all(Object.keys(KINDS).map(k => this.warm(k))); }

  // Where the light of the lamps, signs and shop windows round the lens comes from, all of it together: the bricks beside a joint keep it out of the joint. The more it comes from one side, the darker their shadow.
  rake(eye) {
    const list = this.engine.lamps?.small?.near ?? [], d = [0, 0, 0]; let all = 0; for (const q of list) { const v = [q.at[0] - eye.x, q.at[1] - eye.y, q.at[2] - eye.z], l2 = Math.max(0.3, v[0] ** 2 + v[1] ** 2 + v[2] ** 2), l = Math.sqrt(l2), face = Math.hypot(...q.dir) > 0.5 ? Math.max(0, -(q.dir[0] * v[0] + q.dir[1] * v[1] + q.dir[2] * v[2]) / l) : 1, w = (q.cd[0] * 0.2126 + q.cd[1] * 0.7152 + q.cd[2] * 0.0722) * face / l2; all += w; for (let k = 0; k < 3; k++) d[k] += v[k] / l * w; }
    const L = Math.hypot(...d); if (L > 0.02) own.uRake.value.set(d[0] / L, d[1] / L, d[2] / L, Math.min(1, L / all) * L / (L + 0.6)); // 0.6 lux: what the sky and the far street give a wall at night
  }
  // The real room behind a pane (../interiors/), if one stands there: the one that has a window with the same middle. Remembered as long as the house keeps these rooms.
  room(h, w) {
    const I = this.sf.inside, n = +h.key.slice(1), rooms = I?.houses?.get(h.key[0] === 'h' ? n : I.stock.first + n)?.rooms ?? null; if (w.rooms === rooms) return w.room; w.rooms = rooms; w.room = null; if (!rooms) return null;
    const x = w.p[0] + w.u[0] / 2, y = w.p[1] + w.h / 2, z = w.p[2] + w.u[2] / 2; let least = 0.7; for (const r of rooms.values()) for (const q of r.wins) { const d = Math.abs(q[0] - x) + Math.abs(q[1] - y) + Math.abs(q[2] - z); if (d < least) { least = d; w.room = r; } } return w.room;
  }
  // What a pane sends out, red, green, blue: where a real room lies behind it the light that its lamps throw on the window from inside, also when somebody has switched them; else that of a painted one, if a light is on there. null: it is dark.
  shine(h, w, hour) { const r = this.room(h, w), k = THRU[w.cover] ?? 0.6; if (r?.slot >= 0) { const c = this.sf.inside.lightAt(r, w.p[0] + w.u[0] / 2, w.p[1] + w.h / 2, w.p[2] + w.u[2] / 2).map(v => v * k); return c[0] + c[1] + c[2] > 0.02 * PANE ? c : null; } return w.lit ?? r?.on ?? windowLit(w.seed, hour, w.late) ? lampOf(w.seed).map(v => v * PANE) : null; }
  // The lit windows that count for the walls near the lens, the nearest ones. The farther away and the farther down the list, the weaker, so that none of them comes or goes in one step.
  light(cam) {
    const sun = frame.uSunDir.value; own.uWinN.value = 0; own.uRake.value.w = 0; if (frame.uNight.value <= 0) return; this.rake(cam.position); const eye = cam.position, hour = nightHour(sun), list = []; for (const h of this.homes.values()) for (const w of h.panes ?? []) { const x = Math.max(0, Math.min(1, ((eye.x - w.p[0]) * w.u[0] + (eye.z - w.p[2]) * w.u[2]) / (w.u[0] ** 2 + w.u[2] ** 2))), y = Math.max(w.p[1], Math.min(w.p[1] + w.h, eye.y)), d = Math.hypot(w.p[0] + w.u[0] * x - eye.x, y - eye.y, w.p[2] + w.u[2] * x - eye.z); if (d > FAR || w.cover === 5) continue; const c = this.shine(h, w, hour); if (c) list.push([d, w, c]); }
    list.sort((a, b) => a[0] - b[0]); const end = Math.min(FAR, list[PANES]?.[0] ?? FAR), n = Math.min(PANES, list.length); own.uWinN.value = n; const L = frame.uNight.value;
    for (let i = 0; i < n; i++) { const [d, w, c] = list[i]; own.uWinA.value[i].set(w.p[0] - eye.x, w.p[1] - eye.y, w.p[2] - eye.z, Math.min(1, (end - d) / (0.25 * end + 1e-3))); own.uWinB.value[i].set(w.u[0], 0, w.u[2], w.h); own.uWinC.value[i].set(c[0] * L, c[1] * L, c[2] * L, 0); }
  }
  // Puts up what has come, so many houses at most. One whose program is not ready waits; one without such walls needs none, it is only remembered.
  rush(most = Infinity) { this.ready = this.ready.filter(r => { const wait = Object.keys(r.w.parts).filter(k => r.w.parts[k] && !this.done.has(k)); for (const k of wait) this.warm(k); if (wait.length || most < 1) return true; most--; this.put(r); return false; }); }
  // Before every picture: one house at most.
  flush() {
    const e = this.engine; this.rush(1); if (e.frameNo % LOOK === 0) this.look(this.eye(), 1); for (const h of this.homes.values()) if (h.born < 1) h.born = e.first ? 1 : Math.min(1, h.born + (e.dt || 0) / 0.5);
  }
  main(cam) {
    const e = this.engine; if (!this.homes.size) return; const near = cam === e.camera, R = own.uReach.value = this.reach(cam), eye = cam.position; own.uKeen.value = 1 / (e.finer ?? 1); if (near) aim(cam); let any = false;
    for (const h of this.homes.values()) for (const o of h.meshes ?? []) { const { box, mid: m, r } = o.userData; o.visible = near && h.born > 0 && gap(box, eye) < R && sees(m[0], m[1], m[2], r) >= 0 && !e.opaque.roomMask?.hides(m[0], m[1], m[2], r); any ||= o.visible; }
    if (any) this.light(cam);
  }
  shadow() {}
  // For a film, which asks before every picture and lets no time pass meanwhile (../../app/film/clock.js): how many houses it has to wait for where the lens stands now, those not asked for yet, those the helper works on and those whose program is not ready.
  missing() { this.rush(); this.look(this.eye(), 6); if (!this.short) this.since = 0; else if (performance.now() - (this.since ||= performance.now()) > PATIENCE) return 0; return this.short; }
  // For stills, and before a film begins: everything around the eye is there.
  async settle(eye = this.eye()) { await this.all(); for (let k = 0; k < 400; k++) { this.rush(); this.look(eye, 4); if (!this.short) break; if (!this.ready.length) await new Promise(ok => { this.woken = ok; setTimeout(ok, 200); }); } for (const h of this.homes.values()) h.born = 1; }
}

// Called once the first picture stands. soft: somebody is looking around already.
export async function open(sf, soft) {
  if (sf.walls) return; const W = sf.walls = new Walls(sf, sf.engine), was = sf.settle; if (was) sf.settle = async first => { await was(first); await W.settle(); };
}
export const stage = async (sf, engine) => (await import('./walls/stage.js')).stage(sf, engine, open);
