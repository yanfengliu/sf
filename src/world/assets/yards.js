// Washing lines in the back yards, and the steam and smoke over the roofs and streets (yards/steam.js). What hangs where: yards/hang.js and the list of places in public/world/yards.bin (yards/place.mjs). How the cloth moves was worked out beforehand (yards/bake.mjs) and is played back from the city's clock.
// Seen alone: /stage.html?asset=yards (steam and smoke: &steam). In the city src/world/later.js opens it once the first picture stands and calls update(hour, day, eye) before every picture.
import * as THREE from 'three';
import { Group, aim, merge, release, sees } from '../../engine/batch.js';
import { compiled } from '../../engine/common.js';
import { frame, gMaterial } from '../../engine/materials.js';
import { gust } from './garden/small/air.js';
import { edges, lap, sewn } from './yards/cuts.js';
import { PIECE, PINS, clothMaterial, surface, woven } from './yards/draw.js';
import { RAIL, VERTS, disc, gearMaterial, loop, peg, pulley, spreader, stick } from './yards/gear.js';
import { FIRST, WEAVE, basket, cutOf, make, out } from './yards/hang.js';
import { guard } from './yards/guard.js';
import { ROWS, Pose } from './yards/pose.js';
import { SAMPLES, hangs } from './yards/rope.js';
import { Steam } from './yards/steam.js';
import { Things, boxes, home, stuff } from './yards/things.js';

export const RANGE = 230; // metres: further off nobody can tell what hangs there
const LINES = 40, PIECES = 512, PARTS = [3, 1, 0.5, 0.25], STEPS = [0.0026, 0.010, 0.030], CLOSE = 0.0011, SHADE = 110, CALM = 0.8; // parts: see woven() in draw.js; steps: from so many metres to a pixel on the next one does; close: nearer than that a stripe would be seen to run round a fold in short straight lines, the mesh is twice as fine; SHADE: so near, a line outside the picture is drawn if its shadow may fall into it; CALM: so many pixels a spot of cloth may be off, at worst
const table = (w, h, format) => { const t = new THREE.DataTexture(new Float32Array(w * h * (format === THREE.RGFormat ? 2 : 4)), w, h, format, THREE.FloatType); t.needsUpdate = true; return t; }, grade = (q, was, steps) => { let k = steps.findIndex(s => q < s); if (k < 0) k = steps.length; if (was !== undefined && k !== was && Math.abs(k - was) === 1 && Math.abs(q / steps[Math.min(k, was)] - 1) < 0.1) return was; return k; };
export class Yards {
  constructor(engine) { this.e = engine; this.moves = true; this.places = [...FIRST]; this.loads = new Map(); this.on = false; this.at = new THREE.Vector3(); this.clear(); guard(this, 'washing', ['wash', 'flush', 'main', 'shadow']); }
  // No line hangs, and nothing of them is drawn, until the next update puts them up again
  clear() {
    this.lines = []; this.free = Array.from({ length: PIECES }, (_, i) => PIECES - 1 - i); this.rows = Array.from({ length: LINES }, (_, i) => LINES - 1 - i); this.pose?.clear(); this.at.x = 1e9; this.waits = false; this.short = 0;
    for (const g of [this.view, ...this.casts ?? [], ...[...this.fine?.values() ?? []].flat()]) if (g) g.visible = false; for (const list of Object.values(this.sets ?? {})) for (const m of list) { m.n = 0; m.done(); if (m.l) m.l[1].visible = false; }
  }
  // soft: somebody is looking around already, see pose.js. ground: (x, z) -> how high the ground is there, for what stands in the yards; without it nothing stands there. roofs: () -> the blocks of roofs that lie there now, whose flues and fans steam. now: () -> hour and day of the city, for missing(). url: another file than the city's public/world/yards.bin. Without that file, or with one for another version of the page, no washing hangs, which is told; steam and things come all the same. False when nothing came at all
  async open(url, { soft = false, ground, roofs, now } = {}) {
    const e = this.e, pose = this.pose = new Pose(e); this.roofs = roofs; this.now = now; const there = await pose.open(url, soft); if (there) await this.cloth(soft); else console.error(`[sf] washing: public/world/yards.bin ${pose.why}. No washing hangs, only the roofs steam, and nothing stands in most yards`);
    // Steam: what the file lists, and what comes with the roofs. Whoever else builds pipes and hoods adds theirs with steam.add(list) and takes them away with steam.remove()
    const s = new Steam(e), from = pose.steam ?? []; await s.open(soft).then(() => { s.add(from); this.steam = s; }, err => console.error('[sf] steam', err));
    // What stands in the yards: bins, bicycles, tubs, a sandbox (yards/things.js)
    if (ground) { const t = new Things(e, ground); await t.open().then(() => { t.add(home()); t.add(boxes(from)); t.add(stuff(pose.stuff)); this.things = t; }, err => console.error('[sf] things in the yards', err)); } return this.on || !!this.steam || !!this.things;
  }
  // Everything that is needed to draw washing, once the file with the cloth is there
  async cloth(soft) {
    const e = this.e, pose = this.pose; if (pose.places) this.places.push(...pose.places);
    this.pieces = table(PIECE, PIECES, THREE.RGBAFormat); this.ropes = table(SAMPLES, LINES * 2, THREE.RGBAFormat); this.px = { value: 0.001 };
    // The nets of all kinds of pieces in one small table
    let n = 0; this.first = {}; const names = [...pose.items.keys()]; for (const k of names) { this.first[k] = n; n += cutOf(k).nets.length; } this.nets = table(n, 3, THREE.RGBAFormat);
    for (const k of names) { const cut = cutOf(k), from = pose.items.get(k).from, twin = new Map(cut.layers?.flatMap(([a, b]) => [[a, 2], [b, 1]]) ?? []), held = new Set(cut.pegs.map(p => p.g)); for (const [a, b] of cut.layers ?? []) if (held.has(a)) held.add(b); cut.held = held; cut.nets.forEach((g, i) => { const o = (this.first[k] + i) * 4, d = this.nets.image.data, w = n * 4; d.set([from[i], g.nu, g.nv, held.has(i) ? twin.get(i) ?? 1 : 0], o); d.set(edges(k, g), o + w); d.set([g.front ? (g.front > 0 ? 1 : 2) : 0, 1, g.front ? 0.10 : 0.03, sewn(k, g)], o + w * 2); }); }
    const u = { uHalf: pose.half, tPose: { value: pose.texture }, tPiece: { value: this.pieces }, tRope: { value: this.ropes }, tNet: { value: this.nets }, uPx: this.px, uFar: { value: RANGE } }, mat = this.mat = { cloth: clothMaterial(e, u), pegs: gearMaterial('washing-pegs', VERTS.PEG, u), rope: gearMaterial('washing-rope', VERTS.ROPE, u), wheel: gearMaterial('washing-wheel', VERTS.WHEEL, u), spread: gearMaterial('washing-spread', VERTS.SPREAD, u) };
    await compiled(e.r, ...Object.values(mat).flatMap(m => [m.main, m.shadow]));
    // The cloth: all pieces in three grades in one buffer and one call, the finest grade of a piece in a buffer of its own once somebody comes that near
    const list = []; for (const k of names) { for (const g of [1, 2, 3]) list.push(this.net(k, g)); if (soft) await new Promise(ok => setTimeout(ok)); } const parts = merge(list), group = (scene, m, name) => { const g = new Group(e, scene, parts.geo, m, parts, { name }); g.moves = true; return g; }; this.kinds = new Map(names.map((k, i) => [k, i * 3])); this.view = group(e.opaque, mat.cloth.main, 'washing'); this.casts = [0, 1, 2].map(i => group(e.casters, mat.cloth.shadow, 'washing-shadow' + i)); release(parts.geo); this.fine = new Map(); this.loom = new Map();
    const ends = [['iEnd', 3]], lines = [['iLine', 1]], pegs = [['iPeg', 4], ['iKind', 4]]; this.sets = { peg: [this.add(peg(), mat.pegs, pegs, 512), this.add(stick(), mat.pegs, pegs, 1024)], rope: [this.add(loop(), mat.rope, lines, LINES, 1), this.add(loop(56, 4, 4), mat.rope, lines, LINES)], wheel: [this.add(pulley(), mat.wheel, ends, LINES * 2), this.add(disc(), mat.wheel, ends, LINES * 2)], spread: [this.add(spreader(), mat.spread, [['iSpread', 2]], LINES * 2)] };
    (e.sets ??= []).push(this); this.on = true;
  }
  net(name, grade) { const cut = cutOf(name); return surface(cut, this.first[name], PARTS[grade], i => cut.held.has(i) ? lap(name) : 0); }
  // A mesh for many things alike, in the picture and in the shadows. attrs: what each of them brings; far: the last of the shadow maps fine enough for them
  add(geo, mat, attrs, most, far = 0) {
    for (const [k, size] of attrs) { const a = new THREE.InstancedBufferAttribute(new Float32Array(size * most), size); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); } geo.instanceCount = 0; const s = { geo, attrs, most, far, n: 0, l: [[this.e.opaque, mat.main], [this.e.casters, mat.shadow]].map(([scene, m]) => { const o = new THREE.Mesh(geo, m); o.name = m.name; o.frustumCulled = false; o.matrixAutoUpdate = false; o.moves = true; o.visible = false; scene.add(o); return o; }) };
    s.put = (...v) => { if (s.n >= most) return; let q = 0; for (const [k, size] of attrs) { const a = geo.attributes[k].array; for (let i = 0; i < size; i++) a[s.n * size + i] = v[q++]; } s.n++; }; s.done = () => { if (s.n) for (const [k] of attrs) { const a = geo.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, s.n * a.itemSize); a.needsUpdate = true; } geo.instanceCount = s.n; s.l[0].visible = s.n > 0; s.n = 0; }; return s;
  }
  // The fine mesh of one kind of piece for the picture and for the maps of the shade, or the one for somebody who stands right before it (close). A few rows are woven with every picture, unless there is time (now); until it is done the next coarser one does
  finest(name, now, close = false) {
    const key = close ? name + ', close' : name, had = this.fine.get(key); if (had || this.built && !now) return had; this.built = true; const cut = cutOf(name), rows = this.loom.get(key) ?? woven(cut, this.first[name], close ? [cut.w > 1.2 ? 5 : 6, 6] : PARTS[0], i => cut.held.has(i) ? lap(name) : 0), t = performance.now(); let r; do r = rows.next(); while (!r.done && (now || performance.now() - t < 2)); if (!r.done) { this.loom.set(key, rows); return; } this.loom.delete(key);
    const geo = r.value, two = [[this.e.opaque, 'main'], [this.e.casters, 'shadow']].map(([scene, what]) => { const g = new Group(this.e, scene, geo, this.mat.cloth[what], { start: [0], count: [geo.index.count] }, { name: `washing-${what} ${key}` }); g.moves = true; return g; }); release(geo); this.fine.set(key, two); return two;
  }
  // What hangs on a line on that day, and how much room it takes: rows for its cloth, numbers for its pieces and for itself
  load(place, day) { const key = place.load ? 0 : day, had = this.loads.get(place); if (had?.key === key) return had; const load = place.load ?? basket(place.seed * 17 + day, Math.hypot(place.b[0] - place.a[0], place.b[2] - place.a[2]) - 0.7), q = { key, load, rows: load.reduce((s, [name]) => s + this.pose.rowsOf(name), 0), n: load.length + 1 }; this.loads.set(place, q); return q; }
  // Puts up one line with everything that hangs on it on that day: the whole of it, or nothing (null) when there is no room for all
  hang(place, day = 179, bare = false) {
    const load = bare ? [] : this.load(place, day).load; if (!this.rows.length || this.free.length <= load.length) return null; const W = frame.uWind.value, spec = { ...place, load }, l = make(spec, [W.x, W.y], place.seed), slots = l.pieces.map(() => null); l.start ??= (place.seed * 7.31) % 24; l.gain ??= 0.75 + 0.3 * ((place.seed * 0.618) % 1);
    for (const [i, p] of l.pieces.entries()) if (!(slots[i] = this.pose.take(p.name, l.start - p.late, l.gain))) { for (const s of slots) if (s) this.pose.give(s); this.moved(); return null; }
    const d = this.pieces.image.data, row = l.row = this.rows.pop(), line = o => { d.fill(0, o, o + PIECE * 4); d.set([0, row, 0, 1, ...l.a, l.L, ...l.e, ...l.side, l.dy / l.L, l.n * 0.37 + 0.11, 0, 0], o); };
    l.t = [NaN, NaN]; l.lean = new Float64Array(l.pieces.length); l.id = this.free.pop(); line(l.id * PIECE * 4);
    for (const [i, p] of l.pieces.entries()) { p.slot = slots[i]; p.id = this.free.pop(); const o = p.id * PIECE * 4, k = p.look, c = p.cut, deep = c.deep ??= Math.max(...c.nets.map(g => g.p((g.nu - 1) / 2, g.nv - 1)[1])); line(o); p.part = this.kinds.get(p.name); p.x = l.a[0] + l.e[0] * p.s; p.y = l.a[1] - 0.2 - deep * p.size * 0.45; p.z = l.a[2] + l.e[1] * p.s; p.r = 0.4 + 0.6 * Math.hypot(c.w, deep) * p.size; const pins = l.pegs.filter(q => q.piece === p.i).slice(0, PINS).map(q => q.s); d.set([p.slot.row, row, p.s, p.turn], o); d.set([l.dy / l.L, p.seed, k.sheer, k.weave ?? WEAVE[c.fabric] ?? 0, ...k.tone, k.print, ...k.more, k.pitch, c.w / 2, 1 - (c.slack ?? 0), lap(p.name), c.over ?? 0, p.size, k.wet ?? 0, k.third ?? 0, pins.length, ...pins], o + 12); }
    l.by = new Map(l.pieces.map(p => [p.i, p])); l.mid = new THREE.Vector3((l.a[0] + l.b[0]) / 2, (l.a[1] + l.b[1]) / 2 - 0.8, (l.a[2] + l.b[2]) / 2); l.r = l.L / 2 + 2; l.bare = bare; l.place = place; l.day = day; this.pieces.needsUpdate = true; this.lines.push(l); this.moved(); return l;
  }
  drop(l) { for (const p of l.pieces) { this.pose.give(p.slot); this.free.push(p.id); } this.free.push(l.id); this.rows.push(l.row); this.lines.splice(this.lines.indexOf(l), 1); }
  // The cloth of all pieces may have moved in its table to make room (Pose.pack): their new rows
  moved() { if (this.packs === this.pose.packs) return; this.packs = this.pose.packs; const d = this.pieces.image.data; for (const l of this.lines) for (const p of l.pieces) d[p.id * PIECE * 4] = p.slot.row; this.pieces.needsUpdate = true; }
  // Which lines hang around a place: the nearest ones, as many as there is room for. Washing is put up and taken in only where nobody looks, unless the clock leaps. all: however many that are, else two with a picture. -> how many should hang and do not
  choose(hour, day, eye, leap, all = leap) {
    this.waits = false; const far = p => Math.hypot((p.a[0] + p.b[0]) / 2 - eye.x, (p.a[1] + p.b[1]) / 2 - eye.y, (p.a[2] + p.b[2]) / 2 - eye.z), want = []; for (const p of this.places) { const d = far(p); if (d < RANGE) want.push([d, p, !out(p, day, hour)]); } want.sort((a, b) => a[0] - b[0]);
    let fit = 0, rows = 0, n = 0; for (; fit < Math.min(want.length, LINES - 2); fit++) { const q = want[fit][2] ? null : this.load(want[fit][1], day); rows += q?.rows ?? 0; n += q?.n ?? 1; if (rows > ROWS || n > PIECES) break; } const tight = fit < want.length, keep = new Set(want.slice(0, fit).map(w => w[1])), tidy = () => { for (const l of [...this.lines]) if (!keep.has(l.place)) this.drop(l); };
    if (leap || tight) tidy(); else for (const l of [...this.lines]) if (!keep.has(l.place) && far(l.place) > RANGE + 6) this.drop(l); const there = new Map(this.lines.map(l => [l.place, l])); let put = 0, short = 0;
    for (const [d, p, bare] of want.slice(0, fit)) { const has = there.get(p), stale = has && (has.bare !== bare || !bare && has.day !== day && !p.load); if (has && !stale) continue; if (!leap && has && d < 140 && sees(has.mid.x, has.mid.y, has.mid.z, has.r) >= 0) { this.waits = true; continue; } if (!all && put++ > 1) { this.waits = true; break; } if (has) this.drop(has); if (!this.hang(p, day, bare)) { tidy(); if (!this.hang(p, day, bare)) short++; } } return short;
  }
  // Before every picture. Washing, steam and things stand each behind their own guard: one that goes wrong for good leaves the others as they are. hour, day: of the city; eye: where the camera is or will be in a moment; all: build everything at once (a still picture, the start of a film); whole: put up all that is missing, though the washing one sees stays as it is
  update(hour = 12, day = 179, eye = this.e.camera.position, all = false, whole = all) {
    const c = this.e.camera, leap = all || Math.abs(hour - (this.hour ?? -9)) > 0.05 || day !== this.day || this.at.distanceToSquared(eye) > 3600; /* the camera is suddenly somewhere else: everything there at once */ this.hour = hour; this.day = day; this.built = false;
    c.updateMatrixWorld(); aim(c); if (this.steam) { this.steam.follow(this.roofs?.(), leap || whole); this.steam.update(hour, day, eye); } this.things?.update(eye, whole); if (this.on) this.wash(hour, day, eye, leap, whole);
  }
  // The washing alone
  wash(hour, day, eye, leap, whole) {
    const e = this.e, c = e.camera, px = this.px.value = 2 * Math.tan(c.fov * Math.PI / 360) / (e.h ?? 1080);
    if (leap || whole || this.at.distanceToSquared(eye) > 9 || this.waits) { this.at.copy(eye); this.short = this.choose(hour, day, eye, leap, leap || whole); }
    // How finely each of them is drawn. Outside the picture it may still throw a shadow into it: then its ball is moved away from the sun, as far as the shadow can reach
    const at = c.position, S = this.sets, sun = e.sky.light, reach = sun.y > 0.02 ? Math.min(70, 15 / sun.y) : 0;
    for (const l of this.lines) {
      const { x, y, z } = l.mid, near = Math.max(0.3, l.mid.distanceTo(at) - l.L / 2), q = near * px, view = l.view = sees(x, y, z, l.r) >= 0; let show = view; for (let t = 4, w = 4; !show && near < SHADE && t - w < reach; t += w * 1.5, w *= 2) show = sees(x - sun.x * t, y - sun.y * t, z - sun.z * t, l.r + w) >= 0; l.show = show; if (!show) { for (const p of l.pieces) p.slot.seen = false; continue; }
      if (view || near < 25) {
        l.fine = grade(q, l.fine, [0.005]); S.rope[l.fine].put(l.id); const g = l.wheels = grade(q, l.wheels, [0.007, 0.03]); if (g < 2) { S.wheel[g].put(l.id, 0, l.held[0]); S.wheel[g].put(l.id, 1, l.held[1]); if (!g) for (const s of l.spacers) S.spread[0].put(l.id, s); }
        const h = l.pins = grade(q, l.pins, [0.004, 0.014]); if (h < 2) { for (const w of l.pegs) { const p = l.by.get(w.piece); S.peg[h].put(p.id, this.first[p.name] + w.peg.g, w.peg.u, w.s, w.kind < 0.62 ? 0 : 1, w.tone, (w.kind * 37 % 1 - 0.5) * 0.16, (w.tone * 53 % 1 - 0.5) * 0.14); } for (const w of l.loose) S.peg[h].put(l.id, -1, 0, w.s, w.kind < 0.62 ? 0 : 1, w.tone, (w.kind * 37 % 1 - 0.5) * 0.3, (w.tone * 53 % 1 - 0.5) * 0.9); }
      }
      for (const p of l.pieces) { const d = Math.max(0.3, Math.hypot(p.x - at.x, p.y - at.y, p.z - at.z) - 0.7), k = p.grade = grade(d * px, p.grade, STEPS); p.close = view && !k && d * px < CLOSE * (p.close ? 1.1 : 1); p.near = view && !k ? p.close && this.finest(p.name, leap || whole, true) || this.finest(p.name, leap || whole) : null; p.slot.seen = true; p.slot.use = this.pose.enough(p.slot.it, view ? d * px * CALM : Math.max(0.03, d * px * 2)); }
    }
    for (const list of Object.values(S)) for (const m of list) m.done();
  }
  // For a film or a still picture, which ask before a picture and let no time pass meanwhile (app/film/clock.js): puts up whatever belongs around the camera where it stands now, washing, steam and things. -> how many lines should hang there and do not: 0 when all is there
  missing() { const [hour, day] = this.now?.() ?? [this.hour, this.day]; this.update(hour, day, this.e.camera.position, false, true); return this.on ? this.short : 0; }
  // All that hangs near a place, at once: before a still picture or a film
  async settle(hour, day, eye) { this.update(hour, day, eye, true); }
  // With every picture before anything is drawn: the ropes, then the cloth, for the second of this picture and that of the one before
  flush() {
    if (!this.on || !this.lines.length) return; const now = frame.uTime.value, was = frame.uPrevTime.value, P = this.pose, W = frame.uWind.value, w = SAMPLES * 4; P.turn(now, was); let some = false;
    for (const l of this.lines) if (l.show) for (const late of [0, 1]) { const h = late ^ P.half.value, t = late ? was : now; if (l.t[h] === t) continue; l.t[h] = t; const g = Math.min(1.12, 0.5 + 0.47 * gust(l.mid.x, l.mid.z, t, W) * W.z), o = (l.row * 2 + h) * w; for (const p of l.pieces) l.lean[p.i] = P.share(p.slot, late, t, g); hangs(l, i => l.lean[i], this.ropes.image.data, o); this.ropes.addUpdateRange(o, w); some = true; }
    if (some) this.ropes.needsUpdate = true; P.flush();
  }
  // What the camera sees of the cloth
  main() { if (!this.on) return; const G = this.view; G.begin(); for (const [g] of this.fine.values()) g.begin(); for (const l of this.lines) if (l.view) for (const p of l.pieces) if (p.near) p.near[0].put(0, p.id, 1); else G.put(p.part + Math.max(1, p.grade) - 1, p.id, 1); G.end(); for (const [g] of this.fine.values()) g.end(); }
  // What a shadow map shows: the nearest one everything, the next one cloth and ropes, the third cloth, the last one and the street lamps nothing. A finer mesh than its cells would be wasted. Into the maps for pictures from very near (engine/macro.js) goes the very mesh one sees
  shadow(cam) {
    if (!this.on) return; const c = this.e.shadows.cams.indexOf(cam), G = this.casts[c]; const near = this.e.shadows.fine; for (const g of this.casts) g.visible = false; for (const [, g] of this.fine.values()) { g.begin(); if (!near) g.end(); } for (const list of Object.values(this.sets)) for (const m of list) m.l[1].visible = c >= 0 && c <= m.far && m.geo.instanceCount > 0; if (!G) return;
    aim(cam); G.begin(); for (const l of this.lines) if (l.show) for (const p of l.pieces) if (sees(p.x, p.y, p.z, p.r) >= 0) if (near && p.near) p.near[1].put(0, p.id, 1); else G.put(p.part + Math.max(c + 1, p.grade) - 1, p.id, 1); G.end(); if (near) for (const [, g] of this.fine.values()) g.end();
  }
}

// The yard of the film alone: its two lines between plain walls where the houses stand, so that sun and shade fall as they do there. Metres of the city, seen from YARD.
const YARD = [-273, 41.4, -77], HOUSES = [[54.9, [[-256.4, -74.6], [-266.8, -72.86], [-269.32, -88.09], [-257, -90]]], [53.5, [[-279.1, -72.97], [-296.9, -70.03], [-298.8, -81.5], [-281.01, -84.49]]], [51.1, [[-269.83, -82.74], [-277.35, -81.5], [-281, -103.5], [-273.5, -104.7]]], [49.4, [[-280.85, -67.69], [-281.6, -72.24], [-294.43, -70.12], [-293.1, -62.1]]]];
export async function stage(sf, engine) {
  const Q = new URLSearchParams(location.search); if (Q.has('steam')) return (await import('./yards/steam.js')).stage(sf, engine); if (Q.has('things')) return (await import('./yards/things.js')).stage(sf, engine); const y = sf.yards = new Yards(engine), file = Q.get('washing') || undefined; await y.open(file); if (!y.on) throw Error('no washing');
  const local = p => [p[0] - YARD[0], p[1] - YARD[1], p[2] - YARD[2]]; y.places = FIRST.map(l => ({ ...l, a: local(l.a), b: local(l.b) })); sf.tick = () => y.update(sf.time, sf.day, engine.camera.position, true); y.update(8.65, 179, engine.camera.position, true);
  const P = [], N = [], I = []; for (const [top, ring] of HOUSES) { const h = top - YARD[1], q = ring.map(([x, z]) => [x - YARD[0], z - YARD[2]]), n = q.length; q.forEach((a, k) => { const b = q[(k + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]), m = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], o = P.length / 3; P.push(a[0], 0, a[1], b[0], 0, b[1], b[0], h, b[1], a[0], h, a[1]); for (let v = 0; v < 4; v++) N.push(m[0], 0, m[1]); I.push(o, o + 1, o + 2, o, o + 2, o + 3); }); const o = P.length / 3; for (const a of q) { P.push(a[0], h, a[1]); N.push(0, 1, 0); } I.push(o, o + 1, o + 2, o, o + 2, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(N), 3)); g.setIndex(I); const m = gMaterial({ name: 'yard-walls', side: THREE.DoubleSide, vert: 'in vec3 position, normal; void main() { emit(position, position, normal); }', frag: 'void main() { vec3 N = normalize(vN); if (dot(N, vWorld - uCam) > 0.0) N = -N; writeG(vec3(0.44, 0.42, 0.37) * (0.9 + 0.2 * fbm(vWorld.xz * 0.8 + vWorld.y * 0.6)), N, 0.9, 0.0, 0.0, 0.0, 1.0); }' });
  for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); }
  { /* the top rails of the fire escape, so that the wheels hang from something */ const rail = (y) => { const a = local([-278.64, y, -76.03]), b = local([-279.13, y, -78.98]), d = new THREE.Vector3(b[0] - a[0], 0, b[2] - a[2]), g = new THREE.CylinderGeometry(RAIL, RAIL, d.length(), 8).rotateX(Math.PI / 2).rotateY(Math.atan2(d.x, d.z)).translate((a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2); for (const [scene, mat] of [[engine.opaque, m.main], [engine.casters, m.shadow]]) { const o = new THREE.Mesh(g, mat); o.frustumCulled = false; scene.add(o); } }; rail(51.20); rail(48.18); }
  const at = (p, look, fov = 45.7) => { const a = local(p), b = local(look); return { at: [a[0], a[2]], y: a[1], look: b, fov }; }; sf.views = { over: at([-262.5, 56.5, -81.4], [-281.41, 47.2, -70.45]), film: at([-266.5, 55, -79.7], [-281.41, 47.2, -70.45]), past: at([-269.4, 54, -78.5], [-281.41, 47.2, -70.45]), near: at([-272.4, 51.9, -76.2], [-279.5, 48.6, -77.9]), side: at([-273, 49.6, -71.5], [-273, 49.2, -78], 60), back: at([-274, 52, -84], [-272.8, 49.6, -78], 55), pegs: at([-270.6, 51.35, -77.6], [-271.7, 50.6, -78.35], 40) };
}
